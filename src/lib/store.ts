import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { getEntrySource } from './sources';
import type {
  Character,
  AbilityKey,
  CharacterFeature,
  SpellEntry,
  InventoryItem,
  GlossaryTerm,
  Library,
  LibraryCategory,
  CharacterAction,
  ClassEntry,
  SubclassEntry,
  SourceType,
  BackgroundEntry,
  ResourceCost,
  WeaponAmmo,
  CharacterCompanion,
  CreatureEntry,
} from './types';
import { SEED_CREATURES_2024, evalCreatureNumericFormula } from './creaturesSeed';
import {
  SEED_CLASSES,
  SEED_SPECIES,
  SEED_BACKGROUNDS,
  SEED_SPELLS,
  SEED_ITEMS,
  SEED_FEATURES,
  SEED_BASIC_ACTIONS,
  SEED_GLOSSARY,
  getToolChoicesForCategory,
} from './srd';
import { deriveCharacter, hpMax, evalFormula, evalFeatureMaxUses, evalClassResourceMax, computeRecharge, SKILLS, isSpellSourceOrphaned } from './rules';
import { codexStorage, STORAGE_KEY } from './storage';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Matches an ammoType label (e.g. "Arrows", "Bolts", "Bullets") against an existing non-weapon inventory item. */
export const findMatchingAmmoItem = (
  inventory: InventoryItem[],
  ammoType: string,
): InventoryItem | undefined => {
  const needle = ammoType.trim().toLowerCase();
  if (!needle) return undefined;
  const nonWeapons = inventory.filter((i) => !i.weapon);
  return (
    nonWeapons.find((i) => i.name.trim().toLowerCase() === needle) ??
    nonWeapons.find((i) => {
      const n = i.name.trim().toLowerCase();
      return n.includes(needle) || needle.includes(n);
    })
  );
};

/**
 * Ensures a weapon with `ammo` is linked to a real InventoryItem in `inventory`.
 * Links to an existing matching ammo stack if present; otherwise creates one in inventory and links it.
 */
const appendWeaponWithLinkedAmmo = (
  inventory: InventoryItem[],
  weaponItem: InventoryItem,
): InventoryItem[] => {
  const ammo = weaponItem.weapon?.ammo;
  if (!ammo) return [...inventory, weaponItem];
  if (ammo.ammoItemId && inventory.some((i) => i.id === ammo.ammoItemId)) {
    return [...inventory, weaponItem];
  }
  const existing = findMatchingAmmoItem(inventory, ammo.ammoType);
  if (existing) {
    return [
      ...inventory,
      {
        ...weaponItem,
        weapon: {
          ...weaponItem.weapon!,
          ammo: { ...ammo, ammoItemId: existing.id },
        },
      },
    ];
  }
  const ammoId = uid();
  const ammoName = ammo.ammoType.trim() || 'Ammunition';
  const newAmmoItem: InventoryItem = {
    id: ammoId,
    name: ammoName,
    qty: Math.max(0, ammo.reserve ?? 20),
    weight: 0.05,
    description: `Ammunition for ${weaponItem.name}.`,
  };
  return [
    ...inventory,
    {
      ...weaponItem,
      weapon: {
        ...weaponItem.weapon!,
        ammo: { ...ammo, ammoItemId: ammoId },
      },
    },
    newAmmoItem,
  ];
};

export const emptyLibrary = (): Library => ({
  classes: clone(SEED_CLASSES),
  species: clone(SEED_SPECIES),
  backgrounds: clone(SEED_BACKGROUNDS),
  features: clone(SEED_FEATURES),
  spells: clone(SEED_SPELLS),
  items: clone(SEED_ITEMS),
  basicActions: clone(SEED_BASIC_ACTIONS),
  glossary: clone(SEED_GLOSSARY),
  creatures: clone(SEED_CREATURES_2024),
});

const mergeById = <T extends { id: string; name?: string }>(existing: T[] | undefined, seeds: T[]): T[] => {
  const list = Array.isArray(existing) ? [...existing] : [];
  const haveIds = new Set(list.map((x) => x.id));
  for (const s of seeds) {
    if (!haveIds.has(s.id)) {
      list.push(clone(s));
      haveIds.add(s.id);
    }
  }
  return list;
};

/**
 * Overrides any existing spell whose `id` or case-insensitive `name` matches a seed spell,
 * appends all seed spells, and preserves any user-created custom spells not in `seeds`.
 */
const upsertSeedSpells = (existing: SpellEntry[] | undefined, seeds: SpellEntry[]): SpellEntry[] => {
  const seedById = new Set(seeds.map((s) => s.id));
  const seedByName = new Set(seeds.map((s) => s.name.trim().toLowerCase()));
  const customOnly = (Array.isArray(existing) ? existing : []).filter(
    (e) => e && !seedById.has(e.id) && !seedByName.has((e.name ?? '').trim().toLowerCase()),
  );
  return [...clone(seeds), ...customOnly].sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Merges 2024 PHB seed classes and their default 2024 subclasses into the library,
 * updating built-in class features and built-in subclasses while preserving any
 * custom classes or custom subclasses created by the user.
 */
const upsertSeedClasses = (existing: ClassEntry[] | undefined, seeds: ClassEntry[]): ClassEntry[] => {
  const list = Array.isArray(existing) ? existing : [];
  const seedById = new Map(seeds.map((s) => [s.id, s]));
  const result: ClassEntry[] = [];

  for (const seed of seeds) {
    const cur = list.find((c) => c.id === seed.id);
    if (!cur) {
      result.push(clone(seed));
      continue;
    }
    const seedSubIds = new Set(seed.subclasses.map((sb) => sb.id));
    const seedSubNames = new Set(seed.subclasses.map((sb) => sb.name.trim().toLowerCase()));
    const customSubs = (cur.subclasses ?? []).filter(
      (sb) => sb && !seedSubIds.has(sb.id) && !seedSubNames.has((sb.name ?? '').trim().toLowerCase()),
    );
    result.push({
      ...clone(seed),
      subclasses: [...clone(seed.subclasses), ...clone(customSubs)],
    });
  }

  for (const c of list) {
    if (c && !seedById.has(c.id)) {
      result.push(clone(c));
    }
  }

  return result;
};

/**
 * Merges 2024 PHB seed feats/features into the library, updating built-in feats
 * (including their ability-choice and spell grants) while preserving user-created entries.
 */
const upsertSeedFeatures = (existing: CharacterFeature[] | undefined, seeds: CharacterFeature[]): CharacterFeature[] => {
  const seedById = new Set(seeds.map((s) => s.id));
  const seedByName = new Set(seeds.map((s) => s.name.trim().toLowerCase()));
  const customOnly = (Array.isArray(existing) ? existing : []).filter(
    (e) => e && !seedById.has(e.id) && !seedByName.has((e.name ?? '').trim().toLowerCase()),
  );
  return [...clone(seeds), ...customOnly];
};

/**
 * Materializes spells granted by active features and equipped/attuned items into `c.spells`
 * with `linkedSource` metadata. Never removes existing spells when a source is lost,
 * unequipped, unattuned, or switched — leaving them on `c.spells` so `isSpellSourceOrphaned`
 * marks them red and deletable in the Grimoire.
 */
export function syncCharacterSpells(c: Character, library: Library): Character {
  const spells: SpellEntry[] = [...(c.spells ?? [])];
  const libSpells = library.spells ?? [];

  const activeSources: Array<{
    kind: 'feature' | 'item';
    id: string;
    name: string;
    sourceType: SourceType;
    grants: NonNullable<CharacterFeature['grants']>;
  }> = [];

  for (const f of c.features ?? []) {
    if (!f.grants?.length) continue;
    activeSources.push({
      kind: 'feature',
      id: f.id,
      name: f.name,
      sourceType: f.source ?? 'feat',
      grants: f.grants,
    });
  }

  for (const it of c.inventory ?? []) {
    if (!it.grants?.length) continue;
    if (it.equipped === false) continue;
    if (it.attunable && !it.attuned) continue;
    activeSources.push({
      kind: 'item',
      id: it.id,
      name: it.name,
      sourceType: 'item',
      grants: it.grants,
    });
  }

  let changed = false;

  for (const src of activeSources) {
    const effLvl = src.sourceType === 'class' ? (c.level ?? 1) : Math.max(1, c.level ?? 1);
    for (const g of src.grants) {
      if ((g.level ?? 1) > effLvl) continue;
      const targetSpellId =
        g.kind === 'spell'
          ? g.librarySpellId
          : g.kind === 'spell-choice'
          ? g.chosenSpellId
          : undefined;
      if (!targetSpellId) continue;

      const tmpl = libSpells.find(
        (s) => s.id === targetSpellId || s.name.toLowerCase() === targetSpellId.toLowerCase(),
      );
      if (!tmpl) continue;

      const existingIdx = spells.findIndex(
        (sp) =>
          sp.linkedSource?.kind === src.kind &&
          sp.linkedSource?.id === src.id &&
          sp.linkedSource?.grantId === g.id &&
          (sp.linkedSource?.librarySpellId === tmpl.id ||
            sp.name.toLowerCase() === tmpl.name.toLowerCase()),
      );

      if (existingIdx >= 0) {
        const cur = spells[existingIdx];
        if (
          cur.linkedSource?.name !== src.name ||
          cur.linkedSource?.librarySpellId !== tmpl.id
        ) {
          spells[existingIdx] = {
            ...cur,
            sourceLabel: cur.sourceLabel ?? src.name,
            linkedSource: {
              ...cur.linkedSource!,
              name: src.name,
              librarySpellId: tmpl.id,
            },
          };
          changed = true;
        }
      } else {
        // Avoid creating a duplicate spell card if the character already has an active (non-orphaned) copy of this spell
        const activeSameNameIdx = spells.findIndex(
          (sp) =>
            sp.name.trim().toLowerCase() === tmpl.name.trim().toLowerCase() &&
            !isSpellSourceOrphaned(sp, c).orphaned,
        );
        if (activeSameNameIdx >= 0) {
          const cur = spells[activeSameNameIdx];
          if ((g.alwaysPrepared ?? true) && (!cur.alwaysPrepared || !cur.prepared)) {
            spells[activeSameNameIdx] = {
              ...cur,
              alwaysPrepared: true,
              prepared: true,
            };
            changed = true;
          }
        } else {
          spells.push({
            ...clone(tmpl),
            id: `linked-${src.kind}-${src.id}-${g.id}-${tmpl.id}-${uid()}`,
            source: src.sourceType,
            sourceLabel: src.name,
            alwaysPrepared: g.alwaysPrepared ?? true,
            prepared: true,
            linkedSource: {
              kind: src.kind,
              id: src.id,
              name: src.name,
              grantId: g.id,
              librarySpellId: tmpl.id,
            },
          });
          changed = true;
        }
      }
    }
  }

  return changed ? { ...c, spells } : c;
}

export function applyFeatureProficiencyGrants(
  c: Character,
  featuresToApply: CharacterFeature[],
): Character {
  let changed = false;
  const profs = {
    armor: [...(c.proficiencies?.armor ?? [])],
    weapons: [...(c.proficiencies?.weapons ?? [])],
    tools: [...(c.proficiencies?.tools ?? [])],
    languages: [...(c.proficiencies?.languages ?? [])],
  };
  const nextSaves = [...(c.proficientSaves ?? [])];
  const nextSkills = { ...(c.skills ?? {}) };

  const addUniqueStr = (arr: string[], item: string) => {
    const trimmed = item.trim();
    if (!trimmed) return;
    if (!arr.some((x) => x.trim().toLowerCase() === trimmed.toLowerCase())) {
      arr.push(trimmed);
      changed = true;
    }
  };

  for (const f of featuresToApply) {
    const pg = f.proficiencyGrants;
    if (pg) {
      for (const a of pg.armor ?? []) addUniqueStr(profs.armor, a);
      for (const w of pg.weapons ?? []) addUniqueStr(profs.weapons, w);
      for (const t of pg.tools ?? []) addUniqueStr(profs.tools, t);
      for (const st of pg.savingThrows ?? []) {
        if (!nextSaves.includes(st)) {
          nextSaves.push(st);
          changed = true;
        }
      }
      if (pg.allSkills) {
        for (const sk of SKILLS) {
          if (nextSkills[sk.id] !== 'prof' && nextSkills[sk.id] !== 'expert') {
            nextSkills[sk.id] = 'prof';
            changed = true;
          }
        }
      }
    }
    if (f.options && f.chosenOptionIds?.length) {
      for (const optId of f.chosenOptionIds) {
        const opt = f.options.find((o) => o.id === optId);
        if (!opt) continue;
        for (const a of opt.armorProficiencies ?? []) addUniqueStr(profs.armor, a);
        for (const w of opt.weaponProficiencies ?? []) addUniqueStr(profs.weapons, w);
        for (const t of opt.toolProficiencies ?? []) addUniqueStr(profs.tools, t);
        for (const st of opt.savingThrowProficiencies ?? []) {
          if (!nextSaves.includes(st)) {
            nextSaves.push(st);
            changed = true;
          }
        }
      }
    }
  }

  if (!changed) return c;
  return {
    ...c,
    proficiencies: profs,
    proficientSaves: nextSaves,
    skills: nextSkills,
  };
}

/**
 * Pure helper that synchronizes a character's `auto: true` features from the
 * Codex Library (`classes`, `species`, `backgrounds`) based on the character's
 * current `classId`, `subclassId`, `species`, `background`, and `level`.
 * Preserves used charges and spell-choice selections.
 */
export function syncCharacterFeatures(c: Character, library: Library): Character {
  const cls = library.classes?.find((cl) => cl.id === c.classId);
  const sub = c.subclassId ? cls?.subclasses?.find((sb) => sb.id === c.subclassId) : undefined;
  const sp = library.species?.find((s) => s.name.toLowerCase() === (c.species ?? '').trim().toLowerCase());
  const bg = library.backgrounds?.find((b) => b.name.toLowerCase() === (c.background ?? '').trim().toLowerCase());

  const expected: Array<{ libF: CharacterFeature; ref: string; source: SourceType; defaultLabel?: string }> = [];

  const nonClassLevel = Math.max(1, c.level);
  for (const f of cls?.features ?? []) {
    if ((f.level ?? 1) <= c.level) {
      expected.push({ libF: f, ref: `class:${c.classId}:${f.id}`, source: 'class', defaultLabel: cls?.name });
    }
  }
  for (const f of sub?.features ?? []) {
    if ((f.level ?? 1) <= c.level) {
      expected.push({ libF: f, ref: `subclass:${sub!.id}:${f.id}`, source: 'class', defaultLabel: sub?.name });
    }
  }
  for (const f of sp?.features ?? []) {
    if ((f.level ?? 1) <= nonClassLevel) {
      expected.push({ libF: f, ref: `species:${sp!.id}:${f.id}`, source: 'species', defaultLabel: sp?.name });
    }
  }
  for (const f of bg?.features ?? []) {
    if ((f.level ?? 1) <= nonClassLevel) {
      expected.push({ libF: f, ref: `background:${bg!.id}:${f.id}`, source: 'background', defaultLabel: bg?.name });
    }
  }

  const existing = c.features ?? [];
  const rawKeptNonAuto = existing.filter((f) => !f.auto);
  const libFeats = library.features ?? SEED_FEATURES;
  const keptNonAuto: CharacterFeature[] = rawKeptNonAuto.map((cf) => {
    const cfNameLower = (cf.name ?? '').trim().toLowerCase();
    const seedFeat =
      SEED_FEATURES.find(
        (sf) => sf.id === cf.id || sf.name.trim().toLowerCase() === cfNameLower,
      ) ??
      libFeats.find(
        (sf) => sf.id === cf.id || (sf.name ?? '').trim().toLowerCase() === cfNameLower,
      );
    if (!seedFeat) return cf;

    const prevGrants = cf.grants ?? [];
    const prevById = new Map(prevGrants.map((g) => [g.id, g]));
    const seedGrantIds = new Set((seedFeat.grants ?? []).map((sg) => sg.id));

    const mergedSeedGrants = (seedFeat.grants ?? []).map((sg) => {
      const prev = prevById.get(sg.id);
      if (!prev) return clone(sg);
      return {
        ...clone(sg),
        ...(prev.uses ? { uses: prev.uses } : {}),
        ...(sg.kind === 'ability-choice' && prev.kind === 'ability-choice'
          ? { chosenAbility: prev.chosenAbility }
          : {}),
        ...(sg.kind === 'spell-choice' && prev.kind === 'spell-choice'
          ? { chosenSpellId: prev.chosenSpellId }
          : {}),
        ...(sg.kind === 'skill-proficiency' && prev.kind === 'skill-proficiency'
          ? { chosenSkillId: prev.chosenSkillId }
          : {}),
      };
    });

    // Also keep any user-added custom grants on this feat that aren't part of the seed
    const customExtraGrants = prevGrants.filter((pg) => !seedGrantIds.has(pg.id));
    const combinedGrants = [...mergedSeedGrants, ...customExtraGrants];

    return {
      ...cf,
      description: cf.localOverride ? cf.description : (seedFeat.description || cf.description),
      sourceLabel: cf.sourceLabel ?? seedFeat.sourceLabel,
      usesFormula: cf.usesFormula ?? seedFeat.usesFormula,
      reset: cf.reset && cf.reset !== 'none' ? cf.reset : seedFeat.reset,
      options: seedFeat.options ? clone(seedFeat.options) : cf.options,
      optionPrompt: seedFeat.optionPrompt ?? cf.optionPrompt,
      optionChoicesCount: seedFeat.optionChoicesCount ?? cf.optionChoicesCount,
      proficiencyGrants: seedFeat.proficiencyGrants
        ? clone(seedFeat.proficiencyGrants)
        : cf.proficiencyGrants,
      grants: cf.localOverride ? (cf.grants ?? combinedGrants) : (combinedGrants.length > 0 ? combinedGrants : cf.grants),
    };
  });
  const existingAutoByRef = new Map(
    existing.filter((f) => f.auto && f.sourceRef).map((f) => [f.sourceRef!, f]),
  );

  const autoNext: CharacterFeature[] = expected.map(({ libF, ref, source, defaultLabel }) => {
    const prev = existingAutoByRef.get(ref);
    const chosenOptionIds = prev?.chosenOptionIds ?? libF.chosenOptionIds;
    const optionSpellLinks = prev?.optionSpellLinks ?? libF.optionSpellLinks;
    const prevGrantUsed = new Map(
      (prev?.grants ?? []).map((g) => [g.id, g.uses?.used ?? 0]),
    );
    const prevGrantChoice = new Map(
      (prev?.grants ?? [])
        .filter((g) => g.kind === 'spell-choice')
        .map((g) => [g.id, (g as { chosenSpellId?: string }).chosenSpellId]),
    );
    const prevAbilityChoice = new Map(
      (prev?.grants ?? [])
        .filter((g) => g.kind === 'ability-choice')
        .map((g) => [g.id, (g as { chosenAbility?: AbilityKey }).chosenAbility]),
    );
    const prevSkillChoice = new Map(
      (prev?.grants ?? [])
        .filter((g) => g.kind === 'skill-proficiency')
        .map((g) => [g.id, (g as { chosenSkillId?: string }).chosenSkillId]),
    );

    const activeOptionGrants =
      libF.options && chosenOptionIds?.length
        ? libF.options
            .filter((o) => chosenOptionIds.includes(o.id))
            .flatMap((o) => o.grants ?? [])
        : [];
    const combinedRawGrants = [...(libF.grants ?? []), ...activeOptionGrants];

    const grants =
      prev?.localOverride && prev.grants
        ? prev.grants
        : combinedRawGrants.length > 0
        ? combinedRawGrants.map((g) => {
            let next: typeof g = g;
            if (g.uses) {
              next = { ...g, uses: { ...g.uses, used: prevGrantUsed.get(g.id) ?? g.uses.used ?? 0 } } as typeof g;
            }
            if (g.kind === 'spell-choice' && prevGrantChoice.has(g.id)) {
              next = { ...(next as typeof g & { kind: 'spell-choice' }), chosenSpellId: prevGrantChoice.get(g.id) };
            }
            if (g.kind === 'ability-choice' && prevAbilityChoice.has(g.id)) {
              next = { ...(next as typeof g & { kind: 'ability-choice' }), chosenAbility: prevAbilityChoice.get(g.id) };
            }
            if (g.kind === 'skill-proficiency' && prevSkillChoice.has(g.id)) {
              next = { ...(next as typeof g & { kind: 'skill-proficiency' }), chosenSkillId: prevSkillChoice.get(g.id) };
            }
            return next;
          })
        : undefined;
    return {
      ...libF,
      ...(prev?.localOverride
        ? {
            name: prev.name,
            description: prev.description,
            usesFormula: prev.usesFormula,
            reset: prev.reset,
            rechargeFormula: prev.rechargeFormula,
            localOverride: true,
          }
        : {}),
      grants,
      chosenOptionIds,
      optionSpellLinks,
      id: prev?.id ?? `auto-${ref}`,
      source,
      sourceLabel: (prev?.localOverride ? prev.sourceLabel : undefined) ?? libF.sourceLabel ?? defaultLabel,
      used: prev?.used ?? 0,
      auto: true,
      sourceRef: ref,
    };
  });

  const allFeatures = [...autoNext, ...keptNonAuto];
  const withProfs = applyFeatureProficiencyGrants(
    {
      ...c,
      features: allFeatures,
    },
    allFeatures,
  );
  return syncCharacterSpells(withProfs, library);
}

export function applyBackgroundEquipmentAndTools(
  base: {
    inventory?: InventoryItem[];
    currency?: Character['currency'];
    proficiencies?: Character['proficiencies'];
  },
  bg: BackgroundEntry | undefined,
  equipmentChoice: 'A' | 'B',
  chosenTool?: string,
): {
  inventory: InventoryItem[];
  currency: NonNullable<Character['currency']>;
  proficiencies: NonNullable<Character['proficiencies']>;
  backgroundEquipmentChoice: 'A' | 'B';
  backgroundToolChoice?: string;
} {
  const keptInventory = (base.inventory ?? []).filter((it) => !it.fromBackground);
  const prevCurrency = base.currency ?? {};
  const prevProfs = base.proficiencies ?? {};
  const existingTools = [...(prevProfs.tools ?? [])];

  if (!bg) {
    return {
      inventory: keptInventory,
      currency: { ...prevCurrency, gp: prevCurrency.gp ?? 0 },
      proficiencies: { ...prevProfs, tools: existingTools },
      backgroundEquipmentChoice: equipmentChoice,
      backgroundToolChoice: chosenTool,
    };
  }

  const defaultToolForCategory = bg.toolChoiceCategory
    ? getToolChoicesForCategory(bg.toolChoiceCategory)[0]
    : undefined;
  const resolvedTool = bg.toolChoiceCategory
    ? chosenTool?.trim() || defaultToolForCategory
    : bg.toolProficiency?.trim();

  if (
    resolvedTool &&
    !existingTools.some((t) => t.trim().toLowerCase() === resolvedTool.toLowerCase())
  ) {
    existingTools.push(resolvedTool);
  }

  const nextInventory: InventoryItem[] = [...keptInventory];
  let gp = prevCurrency.gp ?? 0;

  if (equipmentChoice === 'A' && bg.equipmentOptionA) {
    gp = bg.equipmentOptionA.gp;
    for (const tmpl of bg.equipmentOptionA.items) {
      let itemName = tmpl.name;
      if (tmpl.useChosenTool) {
        const fallback = tmpl.toolChoiceCategory
          ? getToolChoicesForCategory(tmpl.toolChoiceCategory)[0]
          : defaultToolForCategory;
        itemName = chosenTool?.trim() || fallback || tmpl.name;
      }
      nextInventory.push({
        id: `bg-eq-${uid()}`,
        name: itemName,
        qty: tmpl.qty,
        weight: tmpl.weight,
        notes: tmpl.notes,
        description: tmpl.description,
        weapon: tmpl.weapon ? clone(tmpl.weapon) : undefined,
        usesFormula: tmpl.usesFormula,
        reset: tmpl.reset,
        equipped: Boolean(tmpl.weapon),
        fromBackground: true,
      });
    }
  } else {
    gp = bg.equipmentOptionB?.gp ?? 50;
  }

  return {
    inventory: nextInventory,
    currency: {
      ...prevCurrency,
      gp,
    },
    proficiencies: {
      ...prevProfs,
      tools: existingTools,
    },
    backgroundEquipmentChoice: equipmentChoice,
    backgroundToolChoice: chosenTool?.trim() || defaultToolForCategory || undefined,
  };
}

export const newCharacter = (name = 'New Adventurer'): Character => {
  const cls = SEED_CLASSES.find((c) => c.id === 'fighter') ?? SEED_CLASSES[0];
  const abilities = { str: 15, dex: 14, con: 13, int: 10, wis: 12, cha: 8 };
  const max = hpMax(cls, 1, abilities);
  return {
    id: uid(),
    name,
    classId: cls.id,
    level: 1,
    species: 'Human',
    background: 'Soldier',
    abilities,
    proficientSaves: cls.saves,
    skills: {},
    hpCurrent: max,
    hpTemp: 0,
    hitDiceUsed: 0,
    ac: 16,
    speed: 30,
    inspiration: false,
    exhaustion: 0,
    concentration: { active: false },
    deathSaves: { successes: 0, failures: 0 },
    spellSlotsUsed: {},
    pactSlotsUsed: 0,
    features: [],
    spells: [],
    inventory: [],
    actions: [],
    notes: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
};

interface AppState {
  characters: Record<string, Character>;
  library: Library;
  // Global Character Sheet Edit Mode (top-right "Edit" tick)
  sheetEditMode: boolean;
  editSaveToLibrary: boolean;
  setSheetEditMode: (enabled: boolean) => void;
  setEditSaveToLibrary: (saveToLibrary: boolean) => void;
  saveFeatureEdit: (
    characterId: string,
    featureId: string,
    patch: Partial<CharacterFeature>,
    saveToLibrary: boolean,
  ) => void;
  saveSpellEdit: (
    characterId: string,
    spellId: string,
    patch: Partial<SpellEntry>,
    saveToLibrary: boolean,
  ) => void;
  saveItemEdit: (
    characterId: string,
    itemId: string,
    patch: Partial<InventoryItem>,
    saveToLibrary: boolean,
  ) => void;
  saveBasicActionEdit: (
    characterId: string,
    basicActionId: string,
    patch: { name?: string; meta?: string; description?: string },
    saveToLibrary: boolean,
  ) => void;
  saveGrantedActionEdit: (
    characterId: string,
    grantRef: { kind: 'feature' | 'item'; sourceId: string; grantId: string },
    patch: { name?: string; description?: string; range?: string; damageDice?: string },
    saveToLibrary: boolean,
  ) => void;
  // character mutations
  addCharacter: (c?: Character) => string;
  deleteCharacter: (id: string) => void;
  updateCharacter: (id: string, patch: Partial<Character>) => void;
  setAbility: (id: string, key: AbilityKey, value: number) => void;
  toggleSaveProficiency: (id: string, key: AbilityKey) => void;
  setSkill: (id: string, skillId: string, val: 'none' | 'prof' | 'expert') => void;
  // resources
  setHp: (id: string, current: number, temp?: number) => void;
  setSpellSlotUsed: (id: string, slotLevel: number, used: number) => void;
  setPactSlotUsed: (id: string, used: number) => void;
  setFeatureUsed: (id: string, featureId: string, used: number) => void;
  setClassResourceUsed: (id: string, resourceId: string, used: number) => void;
  setSpecialResourceUsed: (
    id: string,
    target: { kind: 'class-resource' | 'feature'; id: string },
    used: number,
  ) => void;
  setItemUsed: (id: string, itemId: string, used: number) => void;
  setGrantUsed: (id: string, source: { kind: 'feature' | 'item'; sourceId: string; grantId: string }, used: number) => void;
  setSpellFreeUsed: (id: string, spellId: string, used: number) => void;
  // features / spells / inventory / actions
  addFeature: (id: string, f: Omit<CharacterFeature, 'id'>) => string;
  removeFeature: (id: string, fid: string) => void;
  updateFeature: (id: string, fid: string, patch: Partial<CharacterFeature>) => void;
  setFeatureOptions: (id: string, fid: string, chosenOptionIds: string[]) => void;
  setFeatureOptionSpellLink: (id: string, fid: string, optionId: string, spellName: string | undefined) => void;
  addSpell: (id: string, s: Omit<SpellEntry, 'id'>) => string;
  removeSpell: (id: string, sid: string) => void;
  updateSpell: (id: string, sid: string, patch: Partial<SpellEntry>) => void;
  addWeapon: (id: string, w: { name?: string; ability?: AbilityKey; damageDice?: string; damageType?: string; proficient?: boolean; addAbilityToDamage?: boolean; masteryId?: string; bonus?: number; rangeNormal?: number; rangeLong?: number; resourceCost?: ResourceCost; ammo?: WeaponAmmo; notes?: string; description?: string; weight?: number; attunable?: boolean; grants?: CharacterFeature['grants'] }) => string;
  removeWeapon: (id: string, wid: string) => void;
  updateWeapon: (id: string, wid: string, patch: { name?: string; notes?: string; ability?: AbilityKey; damageDice?: string; damageType?: string; proficient?: boolean; addAbilityToDamage?: boolean; masteryId?: string; bonus?: number; resourceCost?: ResourceCost; ammo?: WeaponAmmo }) => void;
  fireWeaponAmmo: (id: string, itemId: string, shots?: number) => void;
  reloadWeaponAmmo: (id: string, itemId: string) => void;
  recoverWeaponAmmo: (id: string, itemId: string) => number;
  adjustWeaponAmmoReserve: (id: string, itemId: string, delta: number) => void;
  createAndLinkAmmoItem: (id: string, weaponItemId: string, name: string, qty: number) => string;
  addInventory: (id: string, i: Omit<InventoryItem, 'id'>) => string;
  removeInventory: (id: string, iid: string) => void;
  updateInventory: (id: string, iid: string, patch: Partial<InventoryItem>) => void;
  addAction: (id: string, a: Omit<CharacterAction, 'id'>) => string;
  removeAction: (id: string, aid: string) => void;
  updateAction: (id: string, aid: string, patch: Partial<CharacterAction>) => void;
  // companions & wild shape
  addCompanion: (id: string, companion: Omit<CharacterCompanion, 'id'>) => string;
  updateCompanion: (id: string, compId: string, patch: Partial<CharacterCompanion>) => void;
  removeCompanion: (id: string, compId: string) => void;
  addCompanionFromLibrary: (
    id: string,
    creatureId: string,
    mode?: 'companion' | 'wildshape',
  ) => string | undefined;
  // rests
  shortRest: (id: string, hitDiceSpent: { rolled: number; count: number }) => void;
  longRest: (id: string) => void;
  // library CRUD
  addLibraryEntry: <K extends LibraryCategory>(category: K, entry: Omit<NonNullable<Library[K]>[number], 'id'> & { id?: string }) => string;
  updateLibraryEntry: <K extends LibraryCategory>(category: K, id: string, patch: Partial<NonNullable<Library[K]>[number]>) => void;
  removeLibraryEntry: (category: LibraryCategory, id: string) => void;
  copyFromLibrary: (
    characterId: string,
    category: 'spells' | 'features' | 'weapons' | 'items',
    libraryEntryId: string,
    overridePatch?: Record<string, any>,
  ) => void;
  resetGlossary: () => void;
  resetLibraryCategory: (category: LibraryCategory) => void;
  // class library
  addClass: (entry?: Partial<ClassEntry>) => string;
  updateClass: (id: string, patch: Partial<ClassEntry>) => void;
  removeClass: (id: string) => void;
  resetClasses: () => void;
  addSubclass: (classId: string, name?: string) => string;
  updateSubclass: (classId: string, subId: string, patch: Partial<SubclassEntry>) => void;
  removeSubclass: (classId: string, subId: string) => void;
  addClassFeature: (classId: string, subId: string | null, feature?: Partial<CharacterFeature>) => string;
  updateClassFeature: (classId: string, subId: string | null, fid: string, patch: Partial<CharacterFeature>) => void;
  removeClassFeature: (classId: string, subId: string | null, fid: string) => void;
  // io & cross-device sync
  importCharacters: (data: Character[]) => void;
  importBundle: (
    raw: any,
    mode: 'merge' | 'replace',
  ) => { charactersImported: number; libraryEntriesAdded: number };
}

const touch = (c: Character): Character => ({ ...c, updatedAt: Date.now() });

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      characters: {},
      library: emptyLibrary(),
      sheetEditMode: false,
      editSaveToLibrary: false,

      setSheetEditMode: (enabled) => set({ sheetEditMode: enabled }),
      setEditSaveToLibrary: (saveToLibrary) => set({ editSaveToLibrary: saveToLibrary }),

      saveFeatureEdit: (characterId, featureId, patch, saveToLibrary) =>
        set((s) => {
          const cur = s.characters[characterId];
          if (!cur) return s;
          const targetFeat = cur.features.find((f) => f.id === featureId);
          if (!targetFeat) return s;

          const updatedFeat: CharacterFeature = {
            ...targetFeat,
            ...patch,
            localOverride: !saveToLibrary ? true : false,
          };

          let nextLib = s.library;
          if (saveToLibrary) {
            const ref = targetFeat.sourceRef;
            if (ref && ref.startsWith('class:')) {
              const [, clsId, libFid] = ref.split(':');
              nextLib = {
                ...nextLib,
                classes: nextLib.classes.map((cl) =>
                  cl.id !== clsId
                    ? cl
                    : {
                        ...cl,
                        features: cl.features.map((f) =>
                          f.id === libFid ? { ...f, ...patch } : f,
                        ),
                      },
                ),
              };
            } else if (ref && ref.startsWith('subclass:')) {
              const [, subId, libFid] = ref.split(':');
              nextLib = {
                ...nextLib,
                classes: nextLib.classes.map((cl) => ({
                  ...cl,
                  subclasses: cl.subclasses.map((sb) =>
                    sb.id !== subId
                      ? sb
                      : {
                          ...sb,
                          features: sb.features.map((f) =>
                            f.id === libFid ? { ...f, ...patch } : f,
                          ),
                        },
                  ),
                })),
              };
            } else if (ref && ref.startsWith('species:')) {
              const [, spId, libFid] = ref.split(':');
              nextLib = {
                ...nextLib,
                species: nextLib.species.map((sp) =>
                  sp.id !== spId
                    ? sp
                    : {
                        ...sp,
                        features: sp.features.map((f) =>
                          f.id === libFid ? { ...f, ...patch } : f,
                        ),
                      },
                ),
              };
            } else if (ref && ref.startsWith('background:')) {
              const [, bgId, libFid] = ref.split(':');
              nextLib = {
                ...nextLib,
                backgrounds: nextLib.backgrounds.map((bg) =>
                  bg.id !== bgId
                    ? bg
                    : {
                        ...bg,
                        features: bg.features.map((f) =>
                          f.id === libFid ? { ...f, ...patch } : f,
                        ),
                      },
                ),
              };
            } else {
              // Non-auto feat/feature: update or add in library.features
              const fLower = updatedFeat.name.trim().toLowerCase();
              const list = [...(nextLib.features ?? [])];
              const idx = list.findIndex(
                (ef) =>
                  ef.id === updatedFeat.id ||
                  (ef.name ?? '').trim().toLowerCase() === fLower,
              );
              const { auto: _a, sourceRef: _sr, localOverride: _lo, used: _u, ...cleanLibFeat } =
                updatedFeat;
              if (idx >= 0) {
                list[idx] = { ...list[idx], ...cleanLibFeat, id: list[idx].id };
              } else {
                list.push({ ...cleanLibFeat, id: updatedFeat.id });
              }
              nextLib = { ...nextLib, features: list };
            }
          }

          const nextChar = syncCharacterSpells(
            {
              ...cur,
              features: cur.features.map((f) => (f.id === featureId ? updatedFeat : f)),
            },
            nextLib,
          );
          return {
            library: nextLib,
            characters: {
              ...s.characters,
              [characterId]: touch(nextChar),
            },
          };
        }),

      saveSpellEdit: (characterId, spellId, patch, saveToLibrary) =>
        set((s) => {
          const cur = s.characters[characterId];
          if (!cur) return s;
          let targetSpell = cur.spells.find((sp) => sp.id === spellId);
          let nextSpells = cur.spells.map((sp) =>
            sp.id === spellId ? { ...sp, ...patch } : sp,
          );

          // If spellId was an un-materialized `granted:...` spell, materialize or find by name
          if (!targetSpell && patch) {
            const byName = cur.spells.find(
              (sp) =>
                patch.name &&
                sp.name.trim().toLowerCase() === patch.name.trim().toLowerCase(),
            );
            if (byName) {
              targetSpell = byName;
              nextSpells = cur.spells.map((sp) =>
                sp.id === byName.id ? { ...sp, ...patch } : sp,
              );
            }
          }

          const updatedSpell = targetSpell ? { ...targetSpell, ...patch } : undefined;
          let nextLib = s.library;
          if (saveToLibrary && updatedSpell) {
            const list = [...(nextLib.spells ?? [])];
            const libId = updatedSpell.linkedSource?.librarySpellId ?? updatedSpell.id;
            const sLower = updatedSpell.name.trim().toLowerCase();
            const idx = list.findIndex(
              (es) =>
                es.id === libId || (es.name ?? '').trim().toLowerCase() === sLower,
            );
            const {
              prepared: _p,
              linkedSource: _ls,
              source: _src,
              sourceLabel: _sl,
              freeUses: _fu,
              ...cleanSpell
            } = updatedSpell;
            if (idx >= 0) {
              list[idx] = { ...list[idx], ...cleanSpell, id: list[idx].id };
            } else {
              list.push({ ...cleanSpell, id: uid() });
            }
            nextLib = { ...nextLib, spells: list };
          }

          return {
            library: nextLib,
            characters: {
              ...s.characters,
              [characterId]: touch({ ...cur, spells: nextSpells }),
            },
          };
        }),

      saveItemEdit: (characterId, itemId, patch, saveToLibrary) =>
        set((s) => {
          const cur = s.characters[characterId];
          if (!cur) return s;
          const targetItem = cur.inventory.find((i) => i.id === itemId);
          if (!targetItem) return s;
          const updatedItem: InventoryItem = { ...targetItem, ...patch };

          let nextLib = s.library;
          if (saveToLibrary) {
            const list = [...(nextLib.items ?? [])];
            const iLower = updatedItem.name.trim().toLowerCase();
            const idx = list.findIndex(
              (ei) =>
                ei.id === updatedItem.id ||
                (ei.name ?? '').trim().toLowerCase() === iLower,
            );
            const { fromBackground: _fb, used: _u, ...cleanItem } = updatedItem;
            if (idx >= 0) {
              list[idx] = { ...list[idx], ...cleanItem, id: list[idx].id, qty: 1 };
            } else {
              list.push({ ...cleanItem, id: uid(), qty: 1 });
            }
            nextLib = { ...nextLib, items: list };
          }

          const nextChar = syncCharacterSpells(
            {
              ...cur,
              inventory: cur.inventory.map((i) => (i.id === itemId ? updatedItem : i)),
            },
            nextLib,
          );
          return {
            library: nextLib,
            characters: {
              ...s.characters,
              [characterId]: touch(nextChar),
            },
          };
        }),

      saveBasicActionEdit: (characterId, basicActionId, patch, saveToLibrary) =>
        set((s) => {
          const cur = s.characters[characterId];
          if (!cur) return s;
          let nextLib = s.library;
          const nextOverrides = { ...(cur.basicActionOverrides ?? {}) };

          if (saveToLibrary) {
            delete nextOverrides[basicActionId];
            nextLib = {
              ...nextLib,
              basicActions: (nextLib.basicActions ?? []).map((ba) =>
                ba.id === basicActionId ? { ...ba, ...patch } : ba,
              ),
            };
          } else {
            nextOverrides[basicActionId] = {
              ...(nextOverrides[basicActionId] ?? {}),
              ...patch,
            };
          }

          return {
            library: nextLib,
            characters: {
              ...s.characters,
              [characterId]: touch({
                ...cur,
                basicActionOverrides:
                  Object.keys(nextOverrides).length > 0 ? nextOverrides : undefined,
              }),
            },
          };
        }),

      saveGrantedActionEdit: (characterId, grantRef, patch, saveToLibrary) => {
        const s = get();
        const cur = s.characters[characterId];
        if (!cur) return;
        if (grantRef.kind === 'feature') {
          const feat = cur.features.find((f) => f.id === grantRef.sourceId);
          if (!feat) return;
          const nextGrants = (feat.grants ?? []).map((g) =>
            g.id === grantRef.grantId && g.kind === 'inline-action'
              ? { ...g, action: { ...g.action, ...patch } }
              : g,
          );
          s.saveFeatureEdit(characterId, feat.id, { grants: nextGrants }, saveToLibrary);
        } else {
          const item = cur.inventory.find((i) => i.id === grantRef.sourceId);
          if (!item) return;
          const nextGrants = (item.grants ?? []).map((g) =>
            g.id === grantRef.grantId && g.kind === 'inline-action'
              ? { ...g, action: { ...g.action, ...patch } }
              : g,
          );
          s.saveItemEdit(characterId, item.id, { grants: nextGrants }, saveToLibrary);
        }
      },

      addCharacter: (c) => {
        const s = get();
        const raw = c ?? newCharacter();
        const synced = syncCharacterFeatures(raw, s.library);
        set((state) => ({ characters: { ...state.characters, [synced.id]: synced } }));
        return synced.id;
      },

      deleteCharacter: (id) =>
        set((s) => {
          const next = { ...s.characters };
          delete next[id];
          return { characters: next };
        }),

      updateCharacter: (id, patch) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const classChanged = patch.classId !== undefined && patch.classId !== cur.classId;
          const effectivePatch: Partial<Character> =
            classChanged && patch.subclassId === undefined
              ? { ...patch, subclassId: undefined }
              : patch;
          let updated = touch({ ...cur, ...effectivePatch });
          if (
            patch.level !== undefined ||
            patch.classId !== undefined ||
            patch.subclassId !== undefined ||
            patch.species !== undefined ||
            patch.background !== undefined
          ) {
            updated = syncCharacterFeatures(updated, s.library);
          }
          if (patch.level !== undefined || classChanged) {
            const maxHd = Math.max(1, updated.level);
            if (updated.hitDiceUsed > maxHd) {
              updated = { ...updated, hitDiceUsed: maxHd };
            }
            if (patch.level !== undefined && patch.level < cur.level) {
              const cls =
                s.library.classes.find((c) => c.id === updated.classId) ??
                SEED_CLASSES.find((c) => c.id === updated.classId);
              const newMaxHp = deriveCharacter(updated, cls, s.library).hpMax;
              if (updated.hpCurrent > newMaxHp) {
                updated = { ...updated, hpCurrent: newMaxHp };
              }
            }
          }
          return { characters: { ...s.characters, [id]: updated } };
        }),

      setAbility: (id, key, value) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, abilities: { ...cur.abilities, [key]: value } }),
            },
          };
        }),

      toggleSaveProficiency: (id, key) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const has = cur.proficientSaves.includes(key);
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                proficientSaves: has
                  ? cur.proficientSaves.filter((k) => k !== key)
                  : [...cur.proficientSaves, key],
              }),
            },
          };
        }),

      setSkill: (id, skillId, val) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const skills = { ...cur.skills, [skillId]: val };
          if (val === 'none') delete skills[skillId];
          return { characters: { ...s.characters, [id]: touch({ ...cur, skills }) } };
        }),

      setHp: (id, current, temp) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, hpCurrent: current, hpTemp: temp ?? cur.hpTemp }),
            },
          };
        }),

      setSpellSlotUsed: (id, slotLevel, used) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                spellSlotsUsed: { ...cur.spellSlotsUsed, [slotLevel]: Math.max(0, used) },
              }),
            },
          };
        }),

      setPactSlotUsed: (id, used) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return { characters: { ...s.characters, [id]: touch({ ...cur, pactSlotsUsed: Math.max(0, used) }) } };
        }),

      setFeatureUsed: (id, featureId, used) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const nextUsed = Math.max(0, used);
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                features: cur.features.map((f) => {
                  if (f.id !== featureId) return f;
                  const grantsWithUses = (f.grants ?? []).filter((g) => g.uses?.formula);
                  const shouldSyncGrant =
                    grantsWithUses.length === 1 &&
                    f.usesFormula &&
                    grantsWithUses[0].uses?.formula === f.usesFormula;
                  return {
                    ...f,
                    used: nextUsed,
                    grants: shouldSyncGrant
                      ? f.grants?.map((g) =>
                          g.id === grantsWithUses[0].id
                            ? ({ ...g, uses: { ...(g.uses ?? {}), used: nextUsed } } as typeof g)
                            : g,
                        )
                      : f.grants,
                  };
                }),
              }),
            },
          };
        }),

      setItemUsed: (id, itemId, used) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const nextUsed = Math.max(0, used);
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                inventory: cur.inventory.map((i) => {
                  if (i.id !== itemId) return i;
                  const grantsWithUses = (i.grants ?? []).filter((g) => g.uses?.formula);
                  const shouldSyncGrant =
                    grantsWithUses.length === 1 &&
                    i.usesFormula &&
                    grantsWithUses[0].uses?.formula === i.usesFormula;
                  return {
                    ...i,
                    used: nextUsed,
                    grants: shouldSyncGrant
                      ? i.grants?.map((g) =>
                          g.id === grantsWithUses[0].id
                            ? ({ ...g, uses: { ...(g.uses ?? {}), used: nextUsed } } as typeof g)
                            : g,
                        )
                      : i.grants,
                  };
                }),
              }),
            },
          };
        }),

      setGrantUsed: (id, { kind, sourceId, grantId }, used) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const nextUsed = Math.max(0, used);
          const patchGrants = (grants: NonNullable<CharacterFeature['grants']>) =>
            grants.map((g) =>
              g.id !== grantId
                ? g
                : ({ ...g, uses: { ...(g.uses ?? {}), used: nextUsed } } as typeof g),
            );
          if (kind === 'feature') {
            return {
              characters: {
                ...s.characters,
                [id]: touch({
                  ...cur,
                  features: cur.features.map((f) => {
                    if (f.id !== sourceId || !f.grants) return f;
                    const nextGrants = patchGrants(f.grants);
                    const grantsWithUses = nextGrants.filter((g) => g.uses?.formula);
                    const shouldSyncFeature =
                      grantsWithUses.length === 1 &&
                      grantsWithUses[0].id === grantId &&
                      f.usesFormula &&
                      grantsWithUses[0].uses?.formula === f.usesFormula;
                    return {
                      ...f,
                      ...(shouldSyncFeature ? { used: nextUsed } : {}),
                      grants: nextGrants,
                    };
                  }),
                }),
              },
            };
          }
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                inventory: cur.inventory.map((i) => {
                  if (i.id !== sourceId || !i.grants) return i;
                  const nextGrants = patchGrants(i.grants);
                  const grantsWithUses = nextGrants.filter((g) => g.uses?.formula);
                  const shouldSyncItem =
                    grantsWithUses.length === 1 &&
                    grantsWithUses[0].id === grantId &&
                    i.usesFormula &&
                    grantsWithUses[0].uses?.formula === i.usesFormula;
                  return {
                    ...i,
                    ...(shouldSyncItem ? { used: nextUsed } : {}),
                    grants: nextGrants,
                  };
                }),
              }),
            },
          };
        }),

      setSpellFreeUsed: (id, spellId, used) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const nextUsed = Math.max(0, used);
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                spells: cur.spells.map((sp) =>
                  sp.id === spellId && sp.freeUses
                    ? { ...sp, freeUses: { ...sp.freeUses, used: nextUsed } }
                    : sp,
                ),
              }),
            },
          };
        }),

      setClassResourceUsed: (id, resourceId, used) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const nextUsed = Math.max(0, used);
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                classResourcesUsed: {
                  ...(cur.classResourcesUsed ?? {}),
                  [resourceId]: nextUsed,
                },
              }),
            },
          };
        }),

      setSpecialResourceUsed: (id, target, used) => {
        if (target.kind === 'class-resource') {
          get().setClassResourceUsed(id, target.id, used);
        } else {
          get().setFeatureUsed(id, target.id, used);
        }
      },

      addFeature: (id, f) => {
        const fid = uid();
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const newFeat: CharacterFeature = { ...f, id: fid };
          const withProfs = applyFeatureProficiencyGrants(
            { ...cur, features: [...cur.features, newFeat] },
            [newFeat],
          );
          const updated = syncCharacterSpells(withProfs, s.library);
          return {
            characters: {
              ...s.characters,
              [id]: touch(updated),
            },
          };
        });
        return fid;
      },

      removeFeature: (id, fid) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, features: cur.features.filter((f) => f.id !== fid) }),
            },
          };
        }),

      updateFeature: (id, fid, patch) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const updated = syncCharacterSpells(
            {
              ...cur,
              features: cur.features.map((f) => (f.id === fid ? { ...f, ...patch } : f)),
            },
            s.library,
          );
          return {
            characters: {
              ...s.characters,
              [id]: touch(updated),
            },
          };
        }),

      setFeatureOptions: (id, fid, chosenOptionIds) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const target = cur.features.find((f) => f.id === fid);
          if (!target) return s;

          // Skill proficiencies/expertises on chosen options are derived dynamically in `resolveGrants` & `deriveCharacter`
          // with the strict non-stacking rule. Armor, weapon & tool proficiencies are added to `proficiencies`.
          const nextTools = [...(cur.proficiencies?.tools ?? [])];
          const nextArmor = [...(cur.proficiencies?.armor ?? [])];
          const nextWeapons = [...(cur.proficiencies?.weapons ?? [])];
          let profsChanged = false;
          const addUniq = (arr: string[], raw: string) => {
            const trimmed = raw.trim();
            if (trimmed && !arr.some((x) => x.trim().toLowerCase() === trimmed.toLowerCase())) {
              arr.push(trimmed);
              profsChanged = true;
            }
          };
          for (const optId of chosenOptionIds) {
            const opt = target.options?.find((o) => o.id === optId);
            if (!opt) continue;
            for (const tool of opt.toolProficiencies ?? []) addUniq(nextTools, tool);
            for (const armor of opt.armorProficiencies ?? []) addUniq(nextArmor, armor);
            for (const weapon of opt.weaponProficiencies ?? []) addUniq(nextWeapons, weapon);
          }

          // For non-auto features with options, also merge selected option grants into f.grants
          const allOptionGrantIds = new Set(
            (target.options ?? []).flatMap((o) => (o.grants ?? []).map((g) => g.id)),
          );
          const baseGrants = (target.grants ?? []).filter((g) => !allOptionGrantIds.has(g.id));
          const prevGrantById = new Map((target.grants ?? []).map((g) => [g.id, g]));
          const selectedOptGrants = (target.options ?? [])
            .filter((o) => chosenOptionIds.includes(o.id))
            .flatMap((o) => o.grants ?? [])
            .map((g) => prevGrantById.get(g.id) ?? g);
          const nextGrants = [...baseGrants, ...selectedOptGrants];

          const nextChar: Character = {
            ...cur,
            proficiencies: profsChanged
              ? {
                  ...(cur.proficiencies ?? {}),
                  armor: nextArmor,
                  weapons: nextWeapons,
                  tools: nextTools,
                }
              : cur.proficiencies,
            features: cur.features.map((f) =>
              f.id === fid
                ? {
                    ...f,
                    chosenOptionIds,
                    grants: nextGrants.length > 0 ? nextGrants : undefined,
                  }
                : f,
            ),
          };

          const synced = syncCharacterFeatures(nextChar, s.library);
          return {
            characters: {
              ...s.characters,
              [id]: touch(synced),
            },
          };
        }),

      setFeatureOptionSpellLink: (id, fid, optionId, spellName) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const nextFeatures = cur.features.map((f) => {
            if (f.id !== fid) return f;
            const nextLinks = { ...(f.optionSpellLinks ?? {}) };
            if (spellName && spellName.trim()) {
              nextLinks[optionId] = spellName.trim();
            } else {
              delete nextLinks[optionId];
            }
            return {
              ...f,
              optionSpellLinks: Object.keys(nextLinks).length > 0 ? nextLinks : undefined,
            };
          });
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, features: nextFeatures }),
            },
          };
        }),

      addSpell: (id, sp) => {
        const sid = uid();
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, spells: [...cur.spells, { ...sp, id: sid }] }),
            },
          };
        });
        return sid;
      },

      removeSpell: (id, sid) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const target = cur.spells.find((sp) => sp.id === sid);
          const link = target?.linkedSource;
          let features = cur.features;
          let inventory = cur.inventory;
          if (link?.grantId) {
            if (link.kind === 'feature') {
              features = cur.features.map((f) =>
                f.id !== link.id || !f.grants
                  ? f
                  : {
                      ...f,
                      grants: f.grants.map((g) =>
                        g.id === link.grantId && g.kind === 'spell-choice' && (!link.librarySpellId || g.chosenSpellId === link.librarySpellId)
                          ? { ...g, chosenSpellId: undefined }
                          : g,
                      ),
                    },
              );
            } else if (link.kind === 'item') {
              inventory = cur.inventory.map((i) =>
                i.id !== link.id || !i.grants
                  ? i
                  : {
                      ...i,
                      grants: i.grants.map((g) =>
                        g.id === link.grantId && g.kind === 'spell-choice' && (!link.librarySpellId || g.chosenSpellId === link.librarySpellId)
                          ? { ...g, chosenSpellId: undefined }
                          : g,
                      ),
                    },
              );
            }
          }
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                features,
                inventory,
                spells: cur.spells.filter((sp) => sp.id !== sid),
              }),
            },
          };
        }),

      updateSpell: (id, sid, patch) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                spells: cur.spells.map((sp) => (sp.id === sid ? { ...sp, ...patch } : sp)),
              }),
            },
          };
        }),

      addWeapon: (id, w) => {
        const wid = uid();
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const { name, notes, description, weight, attunable, grants, ...stats } = w;
          const item: InventoryItem = {
            id: wid,
            name: name ?? 'New Weapon',
            qty: 1,
            equipped: true,
            notes,
            description,
            weight,
            attunable,
            grants,
            weapon: {
              ability: stats.ability ?? 'str',
              damageDice: stats.damageDice ?? '1d6',
              damageType: stats.damageType ?? 'slashing',
              proficient: stats.proficient ?? true,
              addAbilityToDamage: stats.addAbilityToDamage,
              masteryId: stats.masteryId,
              bonus: stats.bonus,
              resourceCost: stats.resourceCost,
              ammo: stats.ammo,
            },
          };
          const updated = syncCharacterSpells(
            { ...cur, inventory: appendWeaponWithLinkedAmmo(cur.inventory, item) },
            s.library,
          );
          return {
            characters: {
              ...s.characters,
              [id]: touch(updated),
            },
          };
        });
        return wid;
      },

      removeWeapon: (id, wid) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, inventory: cur.inventory.filter((i) => i.id !== wid) }),
            },
          };
        }),

      updateWeapon: (id, wid, patch) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const { name, notes, ...rest } = patch;
          const itemPatch: Partial<InventoryItem> = {};
          if (name !== undefined) itemPatch.name = name;
          if (notes !== undefined) itemPatch.notes = notes;
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                inventory: cur.inventory.map((i) => {
                  if (i.id !== wid) return i;
                  return {
                    ...i,
                    ...itemPatch,
                    weapon: { ...(i.weapon ?? { ability: 'str', damageDice: '1d6', damageType: 'slashing' }), ...rest },
                  };
                }),
              }),
            },
          };
        }),

      fireWeaponAmmo: (id, itemId, shots = 1) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const target = cur.inventory.find((i) => i.id === itemId);
          const ammo = target?.weapon?.ammo;
          if (!target || !target.weapon || !ammo) return s;
          const n = Math.max(1, Math.floor(shots));
          const linkedItem = ammo.ammoItemId
            ? cur.inventory.find((i) => i.id === ammo.ammoItemId)
            : undefined;

          if (ammo.mode === 'quiver') {
            const avail = linkedItem ? linkedItem.qty : Math.max(0, ammo.reserve ?? 0);
            const spent = Math.min(avail, n);
            if (spent <= 0) return s;
            const nextSpent =
              ammo.recoverable !== false ? (ammo.spentSinceRecover ?? 0) + spent : 0;
            const nextInv = cur.inventory.map((it) => {
              if (linkedItem && it.id === linkedItem.id) {
                return { ...it, qty: Math.max(0, it.qty - spent) };
              }
              if (it.id === itemId && it.weapon?.ammo) {
                return {
                  ...it,
                  weapon: {
                    ...it.weapon,
                    ammo: {
                      ...it.weapon.ammo,
                      reserve: linkedItem ? it.weapon.ammo.reserve : Math.max(0, avail - spent),
                      spentSinceRecover: nextSpent,
                    },
                  },
                };
              }
              return it;
            });
            return { characters: { ...s.characters, [id]: touch({ ...cur, inventory: nextInv }) } };
          }

          // 'loading' or 'magazine' mode — consumes loaded rounds
          const loaded = Math.max(0, ammo.loaded ?? 0);
          const spent = Math.min(loaded, n);
          if (spent <= 0) return s;
          const nextSpent = ammo.recoverable ? (ammo.spentSinceRecover ?? 0) + spent : 0;
          const nextInv = cur.inventory.map((it) =>
            it.id === itemId && it.weapon?.ammo
              ? {
                  ...it,
                  weapon: {
                    ...it.weapon,
                    ammo: {
                      ...it.weapon.ammo,
                      loaded: Math.max(0, loaded - spent),
                      spentSinceRecover: nextSpent,
                    },
                  },
                }
              : it,
          );
          return { characters: { ...s.characters, [id]: touch({ ...cur, inventory: nextInv }) } };
        }),

      reloadWeaponAmmo: (id, itemId) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const target = cur.inventory.find((i) => i.id === itemId);
          const ammo = target?.weapon?.ammo;
          if (!target || !target.weapon || !ammo || ammo.mode === 'quiver') return s;
          const cap = ammo.mode === 'loading' ? 1 : Math.max(1, ammo.capacity ?? 6);
          const loaded = Math.max(0, Math.min(cap, ammo.loaded ?? 0));
          const needed = cap - loaded;
          if (needed <= 0) return s;
          const linkedItem = ammo.ammoItemId
            ? cur.inventory.find((i) => i.id === ammo.ammoItemId)
            : undefined;
          const avail = linkedItem ? linkedItem.qty : Math.max(0, ammo.reserve ?? 0);
          const toLoad = Math.min(needed, avail);
          if (toLoad <= 0) return s;
          const nextInv = cur.inventory.map((it) => {
            if (linkedItem && it.id === linkedItem.id) {
              return { ...it, qty: Math.max(0, it.qty - toLoad) };
            }
            if (it.id === itemId && it.weapon?.ammo) {
              return {
                ...it,
                weapon: {
                  ...it.weapon,
                  ammo: {
                    ...it.weapon.ammo,
                    loaded: loaded + toLoad,
                    reserve: linkedItem ? it.weapon.ammo.reserve : Math.max(0, avail - toLoad),
                  },
                },
              };
            }
            return it;
          });
          return { characters: { ...s.characters, [id]: touch({ ...cur, inventory: nextInv }) } };
        }),

      recoverWeaponAmmo: (id, itemId) => {
        let recovered = 0;
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const target = cur.inventory.find((i) => i.id === itemId);
          const ammo = target?.weapon?.ammo;
          if (!target || !target.weapon || !ammo) return s;
          const spent = ammo.spentSinceRecover ?? 0;
          recovered = Math.floor(spent / 2);
          if (spent <= 0) return s;
          const linkedItem = ammo.ammoItemId
            ? cur.inventory.find((i) => i.id === ammo.ammoItemId)
            : undefined;
          const nextInv = cur.inventory.map((it) => {
            if (linkedItem && it.id === linkedItem.id) {
              return { ...it, qty: it.qty + recovered };
            }
            if (it.id === itemId && it.weapon?.ammo) {
              return {
                ...it,
                weapon: {
                  ...it.weapon,
                  ammo: {
                    ...it.weapon.ammo,
                    reserve: linkedItem
                      ? it.weapon.ammo.reserve
                      : Math.max(0, (it.weapon.ammo.reserve ?? 0) + recovered),
                    spentSinceRecover: 0,
                  },
                },
              };
            }
            return it;
          });
          return { characters: { ...s.characters, [id]: touch({ ...cur, inventory: nextInv }) } };
        });
        return recovered;
      },

      adjustWeaponAmmoReserve: (id, itemId, delta) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur || !delta) return s;
          const target = cur.inventory.find((i) => i.id === itemId);
          const ammo = target?.weapon?.ammo;
          if (!target || !target.weapon || !ammo) return s;
          const linkedItem = ammo.ammoItemId
            ? cur.inventory.find((i) => i.id === ammo.ammoItemId)
            : undefined;
          const nextInv = cur.inventory.map((it) => {
            if (linkedItem && it.id === linkedItem.id) {
              return { ...it, qty: Math.max(0, it.qty + delta) };
            }
            if (!linkedItem && it.id === itemId && it.weapon?.ammo) {
              return {
                ...it,
                weapon: {
                  ...it.weapon,
                  ammo: {
                    ...it.weapon.ammo,
                    reserve: Math.max(0, (it.weapon.ammo.reserve ?? 0) + delta),
                  },
                },
              };
            }
            return it;
          });
          return { characters: { ...s.characters, [id]: touch({ ...cur, inventory: nextInv }) } };
        }),

      createAndLinkAmmoItem: (id, weaponItemId, name, qty) => {
        const ammoId = uid();
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const target = cur.inventory.find((i) => i.id === weaponItemId);
          if (!target?.weapon?.ammo) return s;
          const newAmmoItem: InventoryItem = {
            id: ammoId,
            name: name.trim() || target.weapon.ammo.ammoType || 'Ammunition',
            qty: Math.max(0, Math.floor(qty)),
            weight: 0.05,
            description: `Ammunition for ${target.name}.`,
          };
          const nextInv = [
            ...cur.inventory.map((it) =>
              it.id === weaponItemId && it.weapon?.ammo
                ? {
                    ...it,
                    weapon: {
                      ...it.weapon,
                      ammo: {
                        ...it.weapon.ammo,
                        ammoType: newAmmoItem.name,
                        ammoItemId: ammoId,
                      },
                    },
                  }
                : it,
            ),
            newAmmoItem,
          ];
          return { characters: { ...s.characters, [id]: touch({ ...cur, inventory: nextInv }) } };
        });
        return ammoId;
      },

      addInventory: (id, i) => {
        const iid = uid();
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const updated = syncCharacterSpells(
            { ...cur, inventory: [...cur.inventory, { ...i, id: iid }] },
            s.library,
          );
          return {
            characters: {
              ...s.characters,
              [id]: touch(updated),
            },
          };
        });
        return iid;
      },

      removeInventory: (id, iid) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, inventory: cur.inventory.filter((i) => i.id !== iid) }),
            },
          };
        }),

      updateInventory: (id, iid, patch) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const updated = syncCharacterSpells(
            {
              ...cur,
              inventory: cur.inventory.map((i) => (i.id === iid ? { ...i, ...patch } : i)),
            },
            s.library,
          );
          return {
            characters: {
              ...s.characters,
              [id]: touch(updated),
            },
          };
        }),

      addAction: (id, a) => {
        const aid = uid();
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, actions: [...(cur.actions ?? []), { ...a, id: aid }] }),
            },
          };
        });
        return aid;
      },

      removeAction: (id, aid) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, actions: (cur.actions ?? []).filter((a) => a.id !== aid) }),
            },
          };
        }),

      updateAction: (id, aid, patch) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                actions: (cur.actions ?? []).map((a) => (a.id === aid ? { ...a, ...patch } : a)),
              }),
            },
          };
        }),

      shortRest: (id, { rolled, count }) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const cls = s.library.classes.find((c) => c.id === cur.classId) ?? SEED_CLASSES.find((c) => c.id === cur.classId);
          const derived = deriveCharacter(cur, cls, s.library);
          const ctx = { pb: derived.pb, level: cur.level, abilities: derived.effectiveAbilities };
          // Features with reset === 'short' recharge fully (or by rechargeFormula).
          // Features with reset === 'long' AND an explicit rechargeFormula (like Rage, Channel Divinity, Wild Shape, Second Wind, Psionic Dice)
          // regain that partial amount (e.g. 1 use) on a Short Rest and ALL uses on a Long Rest.
          // Bardic Inspiration at Level 5+ (Font of Inspiration) also recharges on a Short Rest.
          const rechargeFeatureOnShort = (f: CharacterFeature): CharacterFeature => {
            const refId = f.sourceRef ? f.sourceRef.split(':')[2] : undefined;
            const fid = refId || f.id;
            const isFontOfInspiration =
              (fid === 'bard-inspiration' || f.name.trim().toLowerCase() === 'bardic inspiration') &&
              cur.level >= 5;
            const hasPartialShortRecharge =
              f.reset === 'long' && Boolean(f.rechargeFormula && f.rechargeFormula.trim());
            if (f.reset !== 'short' && !isFontOfInspiration && !hasPartialShortRecharge) return f;
            const max = evalFeatureMaxUses(f, ctx);
            if (max <= 0) return { ...f, used: 0 };
            const restore = isFontOfInspiration ? max : computeRecharge(f.rechargeFormula, max, ctx);
            const used = Math.max(0, Math.min(max, (f.used ?? 0) - restore));
            return { ...f, used };
          };
          const rechargeItemOnShort = (entity: InventoryItem): InventoryItem => {
            const hasPartial = entity.reset === 'long' && Boolean(entity.rechargeFormula && entity.rechargeFormula.trim());
            if (entity.reset !== 'short' && !hasPartial) return entity;
            const max = entity.usesFormula ? evalFormula(entity.usesFormula, ctx) : 0;
            if (max <= 0) return { ...entity, used: 0 };
            const restore = computeRecharge(entity.rechargeFormula, max, ctx);
            const used = Math.max(0, Math.min(max, (entity.used ?? 0) - restore));
            return { ...entity, used };
          };
          const rechargeGrantsOnShort = (grants: NonNullable<CharacterFeature['grants']> | undefined) => {
            if (!grants?.length) return grants;
            return grants.map((g) => {
              const u = g.uses;
              if (!u) return g;
              const hasPartial = u.reset === 'long' && Boolean(u.rechargeFormula && u.rechargeFormula.trim());
              if (u.reset !== 'short' && !hasPartial) return g;
              const max = u.formula ? evalFormula(u.formula, ctx) : 0;
              if (max <= 0) return { ...g, uses: { ...u, used: 0 } } as typeof g;
              const restore = computeRecharge(u.rechargeFormula, max, ctx);
              const used = Math.max(0, Math.min(max, (u.used ?? 0) - restore));
              return { ...g, uses: { ...u, used } } as typeof g;
            });
          };
          const maxHp = derived.hpMax;
          const newHpCurrent = Math.min(maxHp, cur.hpCurrent + Math.max(0, rolled));
          const hasTireless = cur.features.some(
            (f) =>
              (f.level ?? 1) <= cur.level &&
              (f.id === 'ranger-tireless' ||
                f.sourceRef?.endsWith(':ranger-tireless') ||
                f.name.trim().toLowerCase() === 'tireless'),
          );
          const nextClassResUsed = { ...(cur.classResourcesUsed ?? {}) };
          for (const res of cls?.resources ?? []) {
            const hasPartial = res.reset === 'long' && Boolean(res.rechargeFormula && res.rechargeFormula.trim());
            if (res.reset !== 'short' && !hasPartial) continue;
            const maxVal = evalClassResourceMax(res, ctx);
            if (maxVal <= 0) {
              nextClassResUsed[res.id] = 0;
              continue;
            }
            const restore = computeRecharge(res.rechargeFormula, maxVal, ctx);
            nextClassResUsed[res.id] = Math.max(0, Math.min(maxVal, (nextClassResUsed[res.id] ?? 0) - restore));
          }
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                hpCurrent: newHpCurrent,
                hitDiceUsed: Math.min(Math.max(1, cur.level), cur.hitDiceUsed + count),
                exhaustion: hasTireless ? Math.max(0, cur.exhaustion - 1) : cur.exhaustion,
                classResourcesUsed: nextClassResUsed,
                features: cur.features.map((f) => {
                  const r = rechargeFeatureOnShort(f);
                  return { ...r, grants: rechargeGrantsOnShort(f.grants) };
                }),
                inventory: cur.inventory.map((i) => {
                  const r = rechargeItemOnShort(i);
                  return { ...r, grants: rechargeGrantsOnShort(i.grants) };
                }),
                spells: cur.spells.map((sp) => {
                  const u = sp.freeUses;
                  if (!u || u.reset !== 'short') return sp;
                  const max = u.formula ? evalFormula(u.formula, ctx) : 0;
                  if (max <= 0) return { ...sp, freeUses: { ...u, used: 0 } };
                  const restore = computeRecharge(u.rechargeFormula, max, ctx);
                  const used = Math.max(0, Math.min(max, (u.used ?? 0) - restore));
                  return { ...sp, freeUses: { ...u, used } };
                }),
                pactSlotsUsed: 0,
              }),
            },
          };
        }),

      longRest: (id) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const cls = s.library.classes.find((c) => c.id === cur.classId) ?? SEED_CLASSES.find((c) => c.id === cur.classId);
          const derived = deriveCharacter(cur, cls, s.library);
          const max = derived.hpMax;
          const recover = Math.max(1, Math.floor(Math.max(1, cur.level) / 2));
          const ctx = { pb: derived.pb, level: cur.level, abilities: derived.effectiveAbilities };
          // On a Long Rest, all 'short' and 'long' rest features/grants restore ALL uses (used = 0).
          // 'dawn' items use their rechargeFormula (e.g. 1d6+1 charges at dawn).
          const rechargeFeatureOnLong = (f: CharacterFeature): CharacterFeature => {
            if (f.reset === 'short' || f.reset === 'long') {
              return { ...f, used: 0 };
            }
            if (f.reset === 'dawn') {
              const m = evalFeatureMaxUses(f, ctx);
              if (m <= 0) return { ...f, used: 0 };
              const restore = computeRecharge(f.rechargeFormula, m, ctx);
              return { ...f, used: Math.max(0, Math.min(m, (f.used ?? 0) - restore)) };
            }
            return f;
          };
          const rechargeItemOnLong = (i: InventoryItem): InventoryItem => {
            if (i.reset === 'short' || i.reset === 'long') {
              return { ...i, used: 0 };
            }
            if (i.reset === 'dawn') {
              const m = i.usesFormula ? evalFormula(i.usesFormula, ctx) : 0;
              if (m <= 0) return { ...i, used: 0 };
              const restore = computeRecharge(i.rechargeFormula, m, ctx);
              return { ...i, used: Math.max(0, Math.min(m, (i.used ?? 0) - restore)) };
            }
            return i;
          };
          const rechargeGrantsLong = (grants: NonNullable<CharacterFeature['grants']> | undefined) => {
            if (!grants?.length) return grants;
            return grants.map((g) => {
              const u = g.uses;
              if (!u) return g;
              if (u.reset === 'short' || u.reset === 'long') {
                return { ...g, uses: { ...u, used: 0 } } as typeof g;
              }
              if (u.reset === 'dawn') {
                const m = u.formula ? evalFormula(u.formula, ctx) : 0;
                if (m <= 0) return { ...g, uses: { ...u, used: 0 } } as typeof g;
                const restore = computeRecharge(u.rechargeFormula, m, ctx);
                const used = Math.max(0, Math.min(m, (u.used ?? 0) - restore));
                return { ...g, uses: { ...u, used } } as typeof g;
              }
              return g;
            });
          };
          const hasHumanResourceful =
            (cur.species ?? '').trim().toLowerCase() === 'human' ||
            cur.features.some(
              (f) =>
                f.id === 'hum-resourceful' ||
                f.sourceRef?.endsWith(':hum-resourceful') ||
                f.name.trim().toLowerCase() === 'resourceful',
            );
          const nextClassResUsedLong = { ...(cur.classResourcesUsed ?? {}) };
          for (const res of cls?.resources ?? []) {
            if (res.reset === 'short' || res.reset === 'long') {
              nextClassResUsedLong[res.id] = 0;
            } else if (res.reset === 'dawn') {
              const maxVal = evalClassResourceMax(res, ctx);
              if (maxVal <= 0) {
                nextClassResUsedLong[res.id] = 0;
              } else {
                const restore = computeRecharge(res.rechargeFormula, maxVal, ctx);
                nextClassResUsedLong[res.id] = Math.max(
                  0,
                  Math.min(maxVal, (nextClassResUsedLong[res.id] ?? 0) - restore),
                );
              }
            }
          }
          const sub = cls?.subclasses?.find((sb) => sb.id === cur.subclassId);
          const compSpellAbility: 'int' | 'wis' | 'cha' =
            cls?.primaryAbility.find((a): a is 'int' | 'wis' | 'cha' => a === 'int' || a === 'wis' || a === 'cha') ??
            (sub?.caster === 'third' ? 'int' : 'wis');
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                hpCurrent: max,
                hpTemp: 0,
                hitDiceUsed: Math.max(0, cur.hitDiceUsed - recover),
                spellSlotsUsed: {},
                pactSlotsUsed: 0,
                classResourcesUsed: nextClassResUsedLong,
                exhaustion: Math.max(0, cur.exhaustion - 1),
                inspiration: hasHumanResourceful ? true : cur.inspiration,
                features: cur.features.map((f) => {
                  const r = rechargeFeatureOnLong(f);
                  return { ...r, grants: rechargeGrantsLong(f.grants) };
                }),
                inventory: cur.inventory.map((i) => {
                  const r = rechargeItemOnLong(i);
                  return { ...r, grants: rechargeGrantsLong(i.grants) };
                }),
                spells: cur.spells.map((sp) => {
                  const u = sp.freeUses;
                  if (!u || (u.reset !== 'short' && u.reset !== 'long')) return sp;
                  return { ...sp, freeUses: { ...u, used: 0 } };
                }),
                companions: cur.companions?.map((comp) => {
                  const compMaxHp = Math.max(
                    1,
                    evalCreatureNumericFormula(comp.statblock.hpFormula, comp.statblock.hpMax, {
                      character: cur,
                      derived,
                      spellAbility: compSpellAbility,
                      castSlotLevel: comp.castSlotLevel,
                    }),
                  );
                  return { ...comp, hpCurrent: compMaxHp, tempHp: 0 };
                }),
                concentration: { active: false },
                deathSaves: { successes: 0, failures: 0 },
              }),
            },
          };
        }),

      importCharacters: (chars) =>
        set((s) => {
          const next = { ...s.characters };
          chars.forEach((c) => {
            const id = c.id || uid();
            next[id] = syncCharacterFeatures({ ...c, id }, s.library);
          });
          return { characters: next };
        }),

      importBundle: (raw, mode) => {
        const s = get();
        let charactersImported = 0;
        let libraryEntriesAdded = 0;

        // Extract incoming characters
        let incomingChars: Record<string, Character> = {};
        if (Array.isArray(raw)) {
          raw.forEach((c: Character) => {
            if (c && c.name) incomingChars[c.id || uid()] = c;
          });
        } else if (raw?.character && raw.character.name) {
          const c = raw.character as Character;
          incomingChars[c.id || uid()] = c;
        } else if (raw?.characters && typeof raw.characters === 'object') {
          if (Array.isArray(raw.characters)) {
            raw.characters.forEach((c: Character) => {
              if (c && c.name) incomingChars[c.id || uid()] = c;
            });
          } else {
            incomingChars = raw.characters as Record<string, Character>;
          }
        }

        const incomingLib: Partial<Library> | undefined = raw?.library;

        let nextLib: Library =
          mode === 'replace' && incomingLib
            ? {
                classes: clone(incomingLib.classes ?? SEED_CLASSES),
                species: clone(incomingLib.species ?? SEED_SPECIES),
                backgrounds: clone(incomingLib.backgrounds ?? SEED_BACKGROUNDS),
                features: clone(incomingLib.features ?? SEED_FEATURES),
                spells: clone(incomingLib.spells ?? SEED_SPELLS),
                items: clone(incomingLib.items ?? SEED_ITEMS),
                basicActions: clone(incomingLib.basicActions ?? SEED_BASIC_ACTIONS),
                glossary: clone(incomingLib.glossary ?? SEED_GLOSSARY),
                creatures: clone(incomingLib.creatures ?? SEED_CREATURES_2024),
              }
            : clone(s.library);

        if (mode === 'merge' && incomingLib) {
          const categories: LibraryCategory[] = [
            'classes',
            'species',
            'backgrounds',
            'features',
            'spells',
            'items',
            'basicActions',
            'glossary',
            'creatures',
          ];
          for (const cat of categories) {
            const incList = incomingLib[cat] as any[] | undefined;
            if (!Array.isArray(incList)) continue;
            const curList = (nextLib[cat] as any[]) ?? [];
            const byId = new Map(curList.map((e, idx) => [e.id, idx]));
            const byNameAndSource = new Map(
              curList.map((e, idx) => [
                `${(e.name ?? '').trim().toLowerCase()}::${getEntrySource(e, cat).toLowerCase()}`,
                idx,
              ]),
            );
            for (const entry of incList) {
              if (!entry || !entry.name) continue;
              const nameSourceKey = `${(entry.name ?? '').trim().toLowerCase()}::${getEntrySource(entry, cat).toLowerCase()}`;
              const existingIdx = byId.get(entry.id) ?? byNameAndSource.get(nameSourceKey);
              if (existingIdx === undefined) {
                const newIdx = curList.length;
                curList.push(clone(entry));
                if (entry.id) byId.set(entry.id, newIdx);
                byNameAndSource.set(nameSourceKey, newIdx);
                libraryEntriesAdded++;
              } else {
                // Merge in updated non-builtin or richer entry (same id OR same name + sourcePack)
                curList[existingIdx] = { ...curList[existingIdx], ...clone(entry) };
              }
            }
            (nextLib as any)[cat] = curList;
          }
        } else if (mode === 'replace' && incomingLib) {
          libraryEntriesAdded = Object.values(incomingLib).reduce(
            (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
            0,
          );
        }

        const nextChars: Record<string, Character> =
          mode === 'replace' && Object.keys(incomingChars).length > 0
            ? {}
            : { ...s.characters };

        for (const [k, ch] of Object.entries(incomingChars)) {
          if (!ch || !ch.name) continue;
          const id = ch.id || k || uid();
          nextChars[id] = syncCharacterFeatures({ ...ch, id }, nextLib);
          charactersImported++;
        }

        // Re-sync all existing characters against the updated library
        for (const id of Object.keys(nextChars)) {
          nextChars[id] = syncCharacterFeatures(nextChars[id], nextLib);
        }

        set({ characters: nextChars, library: nextLib });
        return { charactersImported, libraryEntriesAdded };
      },

      // ----- Library CRUD ----------------------------------------------
      addLibraryEntry: (category, entry) => {
        let resolvedId = (entry as any).id || uid();
        const incomingWithId = { ...(entry as any), id: resolvedId };
        const incomingSource = getEntrySource(incomingWithId, category).toLowerCase();
        set((s) => {
          const list = ((s.library[category] as any[]) ?? []).slice();
          // Only overwrite if same id OR same (name + sourcePack) so different Source Packs (e.g. 2014 5e vs 2024 SRD) coexist cleanly
          const existingIdx = list.findIndex(
            (e) =>
              e.id === resolvedId ||
              (e.name &&
                incomingWithId.name &&
                e.name.trim().toLowerCase() === incomingWithId.name.trim().toLowerCase() &&
                getEntrySource(e, category).toLowerCase() === incomingSource),
          );
          if (existingIdx >= 0) {
            resolvedId = list[existingIdx].id;
            list[existingIdx] = { ...list[existingIdx], ...incomingWithId, id: resolvedId };
          } else {
            list.push(incomingWithId);
          }
          const nextLib = { ...s.library, [category]: list } as Library;
          return { library: nextLib };
        });
        return resolvedId;
      },

      updateLibraryEntry: (category, id, patch) =>
        set((s) => {
          const list = ((s.library[category] as any[]) ?? []).map((e) =>
            e.id === id ? { ...e, ...(patch as any) } : e,
          );
          const nextLib = { ...s.library, [category]: list } as Library;
          if (category === 'species' || category === 'backgrounds') {
            const nextChars: Record<string, Character> = {};
            for (const [cid, ch] of Object.entries(s.characters)) {
              nextChars[cid] = syncCharacterFeatures(ch, nextLib);
            }
            return { library: nextLib, characters: nextChars };
          }
          return { library: nextLib };
        }),

      removeLibraryEntry: (category, id) =>
        set((s) => {
          const list = ((s.library[category] as any[]) ?? []).filter((e) => e.id !== id);
          const nextLib = { ...s.library, [category]: list } as Library;
          return { library: nextLib };
        }),

      copyFromLibrary: (characterId, category, libraryEntryId, overridePatch) =>
        set((s) => {
          const cur = s.characters[characterId];
          if (!cur) return s;
          const sourceCat: LibraryCategory = category === 'weapons' ? 'items' : category;
          const tmpl = ((s.library[sourceCat] as any[]) ?? []).find((e) => e.id === libraryEntryId);
          if (!tmpl) return s;
          const copy = { ...clone(tmpl), ...(overridePatch ?? {}), id: uid() };
          let next = { ...cur } as Character;
          if (category === 'spells') next.spells = [...cur.spells, copy as SpellEntry];
          if (category === 'features') {
            const newFeat = copy as CharacterFeature;
            next.features = [...cur.features, newFeat];
            next = applyFeatureProficiencyGrants(next, [newFeat]);
          }
          if (category === 'weapons' || category === 'items') {
            const item = (category === 'weapons' ? { ...copy, equipped: true } : copy) as InventoryItem;
            next.inventory = appendWeaponWithLinkedAmmo(cur.inventory, item);
          }
          next = syncCharacterSpells(next, s.library);
          return { characters: { ...s.characters, [characterId]: touch(next) } };
        }),

      resetGlossary: () =>
        set((s) => ({
          library: { ...s.library, glossary: mergeById(s.library.glossary, SEED_GLOSSARY) },
        })),

      resetLibraryCategory: (category) =>
        set((s) => {
          if (category === 'glossary') {
            return { library: { ...s.library, glossary: mergeById(s.library.glossary, SEED_GLOSSARY) } };
          }
          if (category === 'classes') {
            const nextClasses = upsertSeedClasses(s.library.classes, SEED_CLASSES);
            const nextLib = { ...s.library, classes: nextClasses };
            const nextChars: Record<string, Character> = {};
            for (const [cid, ch] of Object.entries(s.characters)) {
              nextChars[cid] = syncCharacterFeatures(ch, nextLib);
            }
            return { library: nextLib, characters: nextChars };
          }
          if (category === 'species') {
            return { library: { ...s.library, species: mergeById(s.library.species, SEED_SPECIES) } };
          }
          if (category === 'backgrounds') {
            return { library: { ...s.library, backgrounds: mergeById(s.library.backgrounds, SEED_BACKGROUNDS) } };
          }
          if (category === 'spells') {
            return { library: { ...s.library, spells: upsertSeedSpells(s.library.spells, SEED_SPELLS) } };
          }
          if (category === 'features') {
            return { library: { ...s.library, features: upsertSeedFeatures(s.library.features, SEED_FEATURES) } };
          }
          if (category === 'items') {
            return { library: { ...s.library, items: mergeById(s.library.items, SEED_ITEMS) } };
          }
          if (category === 'basicActions') {
            return { library: { ...s.library, basicActions: mergeById(s.library.basicActions, SEED_BASIC_ACTIONS) } };
          }
          if (category === 'creatures') {
            return { library: { ...s.library, creatures: mergeById(s.library.creatures, SEED_CREATURES_2024) } };
          }
          return s;
        }),

      // ----- Companions & Wild Shape -----------------------------------
      addCompanion: (id, companion) => {
        const compId = uid();
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const next: CharacterCompanion = { ...clone(companion), id: compId };
          const existing = (cur.companions ?? []).map((comp) =>
            next.mode === 'wildshape' && next.active && comp.mode === 'wildshape' && comp.active
              ? { ...comp, active: false }
              : comp,
          );
          return {
            characters: {
              ...s.characters,
              [id]: touch({ ...cur, companions: [...existing, next] }),
            },
          };
        });
        return compId;
      },

      updateCompanion: (id, compId, patch) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          const target = (cur.companions ?? []).find((comp) => comp.id === compId);
          if (!target) return s;
          const updatedTarget = { ...target, ...patch };
          const activatingWildShape = updatedTarget.mode === 'wildshape' && updatedTarget.active;
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                companions: (cur.companions ?? []).map((comp) => {
                  if (comp.id === compId) return updatedTarget;
                  if (activatingWildShape && comp.mode === 'wildshape' && comp.active) {
                    return { ...comp, active: false };
                  }
                  return comp;
                }),
              }),
            },
          };
        }),

      removeCompanion: (id, compId) =>
        set((s) => {
          const cur = s.characters[id];
          if (!cur) return s;
          return {
            characters: {
              ...s.characters,
              [id]: touch({
                ...cur,
                companions: (cur.companions ?? []).filter((comp) => comp.id !== compId),
              }),
            },
          };
        }),

      addCompanionFromLibrary: (id, creatureId, mode = 'companion') => {
        const state = get();
        const cur = state.characters[id];
        const tpl = (state.library.creatures ?? []).find((cr: CreatureEntry) => cr.id === creatureId);
        if (!cur || !tpl) return undefined;
        const cls = state.library.classes.find((cl) => cl.id === cur.classId);
        const derived = deriveCharacter(cur, cls, state.library);
        const sub = cls?.subclasses?.find((sb) => sb.id === cur.subclassId);
        const compSpellAbility: 'int' | 'wis' | 'cha' =
          cls?.primaryAbility.find((a): a is 'int' | 'wis' | 'cha' => a === 'int' || a === 'wis' || a === 'cha') ??
          (sub?.caster === 'third' ? 'int' : 'wis');
        const maxHp = Math.max(
          1,
          evalCreatureNumericFormula(tpl.hpFormula, tpl.hpMax, {
            character: cur,
            derived,
            spellAbility: compSpellAbility,
          }),
        );
        const newId = get().addCompanion(id, {
          libraryCreatureId: tpl.id,
          customName: '',
          mode,
          active: true,
          statblock: clone(tpl),
          hpCurrent: maxHp,
          tempHp: 0,
          conditions: [],
          notes: tpl.notes ?? '',
        });
        if (mode === 'wildshape' && cur.classId === 'druid') {
          const wsTempHp = cur.subclassId === 'druid-moon' ? cur.level * 3 : cur.level;
          if (wsTempHp > 0) {
            get().updateCharacter(id, { hpTemp: Math.max(cur.hpTemp ?? 0, wsTempHp) });
          }
        }
        return newId;
      },

      // ----- Class library ---------------------------------------------
      addClass: (entry) => {
        const id = entry?.id || uid();
        const newClass: ClassEntry = {
          id,
          name: entry?.name ?? 'New Class',
          hitDie: entry?.hitDie ?? 8,
          caster: entry?.caster ?? 'none',
          primaryAbility: entry?.primaryAbility ?? ['str'],
          saves: entry?.saves ?? ['str', 'con'],
          builtin: false,
          ...(entry?.sourcePack ? { sourcePack: entry.sourcePack } : {}),
          ...(entry?.hitDieByLevel?.length ? { hitDieByLevel: entry.hitDieByLevel } : {}),
          ...(entry?.resources?.length ? { resources: entry.resources } : {}),
          ...(entry?.customTrackers?.length ? { customTrackers: entry.customTrackers } : {}),
          features: entry?.features ?? [],
          subclasses: entry?.subclasses ?? [],
        };
        set((s) => ({ library: { ...s.library, classes: [...s.library.classes, newClass] } }));
        return id;
      },

      updateClass: (id, patch) =>
        set((s) => {
          const nextLib = {
            ...s.library,
            classes: s.library.classes.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          };
          const nextChars: Record<string, Character> = {};
          for (const [cid, ch] of Object.entries(s.characters)) {
            nextChars[cid] = syncCharacterFeatures(ch, nextLib);
          }
          return { library: nextLib, characters: nextChars };
        }),

      removeClass: (id) =>
        set((s) => ({
          library: { ...s.library, classes: s.library.classes.filter((c) => c.id !== id) },
        })),

      resetClasses: () => get().resetLibraryCategory('classes'),

      addSubclass: (classId, name) => {
        const subId = uid();
        set((s) => {
          const nextLib = {
            ...s.library,
            classes: s.library.classes.map((c) =>
              c.id === classId
                ? { ...c, subclasses: [...c.subclasses, { id: subId, name: name ?? 'New Subclass', features: [] }] }
                : c,
            ),
          };
          return { library: nextLib };
        });
        return subId;
      },

      updateSubclass: (classId, subId, patch) =>
        set((s) => {
          const nextLib = {
            ...s.library,
            classes: s.library.classes.map((c) =>
              c.id === classId
                ? { ...c, subclasses: c.subclasses.map((sb) => (sb.id === subId ? { ...sb, ...patch } : sb)) }
                : c,
            ),
          };
          const nextChars: Record<string, Character> = {};
          for (const [cid, ch] of Object.entries(s.characters)) {
            nextChars[cid] = syncCharacterFeatures(ch, nextLib);
          }
          return { library: nextLib, characters: nextChars };
        }),

      removeSubclass: (classId, subId) =>
        set((s) => {
          const nextLib = {
            ...s.library,
            classes: s.library.classes.map((c) =>
              c.id === classId ? { ...c, subclasses: c.subclasses.filter((sb) => sb.id !== subId) } : c,
            ),
          };
          const nextChars: Record<string, Character> = {};
          for (const [cid, ch] of Object.entries(s.characters)) {
            nextChars[cid] = syncCharacterFeatures(ch, nextLib);
          }
          return { library: nextLib, characters: nextChars };
        }),

      addClassFeature: (classId, subId, feature) => {
        const fid = uid();
        const f: CharacterFeature = {
          name: 'New Feature',
          source: 'class',
          description: '',
          reset: 'none',
          level: 1,
          ...feature,
          id: fid,
        };
        set((s) => {
          const nextLib = {
            ...s.library,
            classes: s.library.classes.map((c) => {
              if (c.id !== classId) return c;
              if (subId === null) return { ...c, features: [...c.features, f] };
              return {
                ...c,
                subclasses: c.subclasses.map((sb) =>
                  sb.id === subId ? { ...sb, features: [...sb.features, f] } : sb,
                ),
              };
            }),
          };
          const nextChars: Record<string, Character> = {};
          for (const [cid, ch] of Object.entries(s.characters)) {
            nextChars[cid] = syncCharacterFeatures(ch, nextLib);
          }
          return { library: nextLib, characters: nextChars };
        });
        return fid;
      },

      updateClassFeature: (classId, subId, fid, patch) =>
        set((s) => {
          const nextLib = {
            ...s.library,
            classes: s.library.classes.map((c) => {
              if (c.id !== classId) return c;
              if (subId === null) {
                return { ...c, features: c.features.map((f) => (f.id === fid ? { ...f, ...patch } : f)) };
              }
              return {
                ...c,
                subclasses: c.subclasses.map((sb) =>
                  sb.id === subId
                    ? { ...sb, features: sb.features.map((f) => (f.id === fid ? { ...f, ...patch } : f)) }
                    : sb,
                ),
              };
            }),
          };
          const nextChars: Record<string, Character> = {};
          for (const [cid, ch] of Object.entries(s.characters)) {
            nextChars[cid] = syncCharacterFeatures(ch, nextLib);
          }
          return { library: nextLib, characters: nextChars };
        }),

      removeClassFeature: (classId, subId, fid) =>
        set((s) => {
          const nextLib = {
            ...s.library,
            classes: s.library.classes.map((c) => {
              if (c.id !== classId) return c;
              if (subId === null) return { ...c, features: c.features.filter((f) => f.id !== fid) };
              return {
                ...c,
                subclasses: c.subclasses.map((sb) =>
                  sb.id === subId ? { ...sb, features: sb.features.filter((f) => f.id !== fid) } : sb,
                ),
              };
            }),
          };
          const nextChars: Record<string, Character> = {};
          for (const [cid, ch] of Object.entries(s.characters)) {
            nextChars[cid] = syncCharacterFeatures(ch, nextLib);
          }
          return { library: nextLib, characters: nextChars };
        }),
    }),
    {
      name: STORAGE_KEY,
      version: 20,
      storage: createJSONStorage(() => codexStorage),
      partialize: (state) => ({
        characters: state.characters,
        library: state.library,
        editSaveToLibrary: state.editSaveToLibrary,
      }),
      merge: (persistedState: any, currentState) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return currentState;
        }
        const rawLib: Partial<Library> = persistedState.library ?? {};
        const mergedLib: Library = {
          classes: mergeById(rawLib.classes, SEED_CLASSES),
          species: mergeById(rawLib.species, SEED_SPECIES),
          backgrounds: mergeById(rawLib.backgrounds, SEED_BACKGROUNDS),
          features: mergeById(rawLib.features, SEED_FEATURES),
          spells: mergeById(rawLib.spells, SEED_SPELLS),
          items: mergeById(rawLib.items, SEED_ITEMS),
          basicActions: mergeById(rawLib.basicActions, SEED_BASIC_ACTIONS),
          glossary: mergeById(rawLib.glossary, SEED_GLOSSARY),
          creatures: mergeById(rawLib.creatures, SEED_CREATURES_2024),
        };
        const rawChars = persistedState.characters ?? {};
        const syncedChars: Record<string, Character> = {};
        for (const cid of Object.keys(rawChars)) {
          const ch = rawChars[cid];
          if (ch && ch.name) {
            syncedChars[cid] = syncCharacterFeatures(ch, mergedLib);
          }
        }
        return {
          ...currentState,
          ...persistedState,
          sheetEditMode: false,
          library: mergedLib,
          characters: syncedChars,
        };
      },
      migrate: (persisted: any, fromVersion) => {
        if (!persisted) return persisted;
        persisted.library = persisted.library ?? emptyLibrary();
        const lib = persisted.library;

        // Fold any legacy custom glossary entries into glossary
        if (Array.isArray(lib.custom) && lib.custom.length > 0) {
          lib.glossary = lib.glossary ?? [];
          const haveG = new Set(lib.glossary.map((g: GlossaryTerm) => g.id));
          for (const c of lib.custom) {
            if (c && c.name && !haveG.has(c.id)) {
              lib.glossary.push({
                id: c.id,
                name: c.name,
                description: c.category ? `*${c.category}.* ${c.description ?? ''}` : (c.description ?? ''),
                aliases: c.aliases,
              });
            }
          }
        }
        delete lib.custom;
        delete lib.actions;
        delete lib.weapons;

        if (fromVersion < 8) {
          lib.glossary = mergeById(lib.glossary, SEED_GLOSSARY);
          lib.spells = mergeById(lib.spells, SEED_SPELLS);
          lib.features = mergeById(lib.features, SEED_FEATURES);
          lib.items = mergeById(lib.items, SEED_ITEMS).map((it) => {
            if (!it.weapon || it.weapon.rangeNormal !== undefined) return it;
            const seed = SEED_ITEMS.find(
              (s) =>
                s.id === it.id ||
                s.name.trim().toLowerCase() === it.name.trim().toLowerCase(),
            );
            if (!seed?.weapon?.rangeNormal) return it;
            return {
              ...it,
              weapon: {
                ...it.weapon,
                rangeNormal: seed.weapon.rangeNormal,
                rangeLong: it.weapon.rangeLong ?? seed.weapon.rangeLong,
              },
            };
          });
          lib.species = mergeById(lib.species, SEED_SPECIES);
          lib.backgrounds = mergeById(lib.backgrounds, SEED_BACKGROUNDS);
          lib.basicActions = mergeById(lib.basicActions, SEED_BASIC_ACTIONS);
        }

        if (fromVersion < 10) {
          lib.spells = upsertSeedSpells(lib.spells, SEED_SPELLS);
        }

        if (fromVersion < 20) {
          // Ensure all 12 2024 classes, all 48 default 2024 subclasses, all 10 2024 PHB species (with full PDF traits, lineages, ancestries & actions), 2024 PHB backgrounds, and 2024 PHB feats are up to date
          lib.glossary = mergeById(lib.glossary, SEED_GLOSSARY);
          lib.classes = upsertSeedClasses(lib.classes, SEED_CLASSES);
          lib.features = upsertSeedFeatures(lib.features, SEED_FEATURES);
          lib.species = mergeById(lib.species, SEED_SPECIES).map((sp: any) => {
            const seed = SEED_SPECIES.find(
              (ss) => ss.id === sp.id || ss.name.toLowerCase() === (sp.name ?? '').trim().toLowerCase(),
            );
            if (seed) {
              return {
                ...clone(seed),
                id: sp.id ?? seed.id,
              };
            }
            return sp;
          });
          lib.backgrounds = mergeById(lib.backgrounds, SEED_BACKGROUNDS).map((b: any) => {
            const seed = SEED_BACKGROUNDS.find(
              (sb) => sb.id === b.id || sb.name.toLowerCase() === (b.name ?? '').trim().toLowerCase(),
            );
            if (seed) {
              return {
                ...clone(seed),
                id: b.id ?? seed.id,
              };
            }
            return b;
          });
          lib.items = mergeById(lib.items, SEED_ITEMS).map((it) => {
            if (!it.weapon || it.weapon.rangeNormal !== undefined) return it;
            const seed = SEED_ITEMS.find(
              (s) =>
                s.id === it.id ||
                s.name.trim().toLowerCase() === it.name.trim().toLowerCase(),
            );
            if (!seed?.weapon?.rangeNormal) return it;
            return {
              ...it,
              weapon: {
                ...it.weapon,
                rangeNormal: seed.weapon.rangeNormal,
                rangeLong: it.weapon.rangeLong ?? seed.weapon.rangeLong,
              },
            };
          });

          if (persisted.characters && typeof persisted.characters === 'object') {
            for (const cid of Object.keys(persisted.characters)) {
              const ch: Character = persisted.characters[cid];
              if (ch && ch.name) {
                // Upgrade any existing feats on the character that match a 2024 seed feat so they get options, inline-action grants, proficiencyGrants, and ability-choice grants while preserving chosen values
                const upgradedFeatures = (ch.features ?? []).map((cf) => {
                  if (cf.auto) return cf;
                  const seedFeat = SEED_FEATURES.find(
                    (sf) =>
                      sf.id === cf.id ||
                      sf.name.trim().toLowerCase() === (cf.name ?? '').trim().toLowerCase(),
                  );
                  if (!seedFeat) return cf;
                  const prevGrants = cf.grants ?? [];
                  const prevById = new Map(prevGrants.map((g) => [g.id, g]));
                  const mergedGrants = (seedFeat.grants ?? []).map((sg) => {
                    const prev = prevById.get(sg.id);
                    if (!prev) return clone(sg);
                    return {
                      ...clone(sg),
                      ...(prev.uses ? { uses: prev.uses } : {}),
                      ...(sg.kind === 'ability-choice' && prev.kind === 'ability-choice'
                        ? { chosenAbility: prev.chosenAbility }
                        : {}),
                      ...(sg.kind === 'spell-choice' && prev.kind === 'spell-choice'
                        ? { chosenSpellId: prev.chosenSpellId }
                        : {}),
                    };
                  });
                  return {
                    ...cf,
                    usesFormula: cf.usesFormula ?? seedFeat.usesFormula,
                    reset: cf.reset && cf.reset !== 'none' ? cf.reset : seedFeat.reset,
                    options: seedFeat.options ? clone(seedFeat.options) : cf.options,
                    optionPrompt: seedFeat.optionPrompt ?? cf.optionPrompt,
                    optionChoicesCount: seedFeat.optionChoicesCount ?? cf.optionChoicesCount,
                    proficiencyGrants: seedFeat.proficiencyGrants
                      ? clone(seedFeat.proficiencyGrants)
                      : cf.proficiencyGrants,
                    grants: mergedGrants.length > 0 ? mergedGrants : cf.grants,
                  };
                });
                const upgradedInventory = (ch.inventory ?? []).map((it) => {
                  if (!it.weapon || it.weapon.rangeNormal !== undefined) return it;
                  const seed = SEED_ITEMS.find(
                    (s) => s.name.trim().toLowerCase() === it.name.trim().toLowerCase(),
                  );
                  if (!seed?.weapon?.rangeNormal) return it;
                  return {
                    ...it,
                    weapon: {
                      ...it.weapon,
                      rangeNormal: seed.weapon.rangeNormal,
                      rangeLong: it.weapon.rangeLong ?? seed.weapon.rangeLong,
                    },
                  };
                });
                persisted.characters[cid] = syncCharacterFeatures(
                  { ...ch, features: upgradedFeatures, inventory: upgradedInventory },
                  lib,
                );
              }
            }
          }
        }

        return persisted;
      },
    },
  ),
);

export const exportAllJson = () => {
  const s = useAppStore.getState();
  return JSON.stringify(
    {
      format: 'dnd2024-codex',
      version: 3,
      scope: 'full',
      exportedAt: new Date().toISOString(),
      characters: s.characters,
      library: s.library,
    },
    null,
    2,
  );
};

export const exportLibraryJson = () => {
  const s = useAppStore.getState();
  return JSON.stringify(
    {
      format: 'dnd2024-codex',
      version: 3,
      scope: 'library',
      exportedAt: new Date().toISOString(),
      library: s.library,
    },
    null,
    2,
  );
};

/**
 * Exports a single character ALONG WITH its relevant class, species, and
 * background entries from the Library so if the character uses homebrew
 * origins, importing on another device brings them along seamlessly!
 */
export const exportCharacterJson = (id: string) => {
  const s = useAppStore.getState();
  const c = s.characters[id];
  if (!c) return null;
  const cls = s.library.classes.find((x) => x.id === c.classId);
  const sp = s.library.species.find((x) => x.name.toLowerCase() === (c.species ?? '').trim().toLowerCase());
  const bg = s.library.backgrounds.find((x) => x.name.toLowerCase() === (c.background ?? '').trim().toLowerCase());
  return JSON.stringify(
    {
      format: 'dnd2024-codex',
      version: 3,
      scope: 'character',
      exportedAt: new Date().toISOString(),
      character: c,
      characters: { [c.id]: c },
      library: {
        ...(cls ? { classes: [cls] } : {}),
        ...(sp ? { species: [sp] } : {}),
        ...(bg ? { backgrounds: [bg] } : {}),
      },
    },
    null,
    2,
  );
};

export const downloadJson = (filename: string, json: string) => {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
