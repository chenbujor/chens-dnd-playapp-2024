// Grants resolver — converts feature/item `grants` into actions, spells, and bonus deltas
// applied automatically to the character.

import type {
  Character, Library, CharacterAction, SpellEntry, Grant, AbilityKey, GrantUses, CustomDiceUpgradeMode,
} from './types';
import { SEED_FEATS_2024 } from './featsSeed';

type BonusDelta = NonNullable<Character['bonuses']>;

/** Identifies where on the character a grant lives, so UI can mutate its `uses.used`. */
export interface GrantSourceRef {
  kind: 'feature' | 'item';
  sourceId: string;   // feature.id or item.id on the character
  grantId: string;    // grant.id within that feature/item
}

export interface SkillProficiencyGrantEntry {
  skillId: string;
  tier: 'prof' | 'expert' | 'prof-or-expert';
  sourceName: string;
}

export interface CustomStatBonusEntry {
  statName: string;
  value: number;
  sourceName: string;
}

export interface CustomDiceUpgradeEntry {
  diceName: string;
  mode: CustomDiceUpgradeMode;
  dice?: string;
  amount?: number;
  sourceName: string;
}

export interface ResolvedGrants {
  actions: (CharacterAction & { grantedBy: string; grantUses?: GrantUses; grantRef?: GrantSourceRef })[];
  spells:  (SpellEntry & { grantedBy: string; grantUses?: GrantUses; grantRef?: GrantSourceRef })[];
  bonusDelta: BonusDelta;
  abilityFloors: Partial<Record<AbilityKey, number>>;
  skillGrants: SkillProficiencyGrantEntry[];
  customStatBonuses: CustomStatBonusEntry[];
  customDiceUpgrades: CustomDiceUpgradeEntry[];
  contributions: {
    abilities: Partial<Record<AbilityKey, number>>;
    saves:     Partial<Record<AbilityKey, number>>;
    skills:    Record<string, number>;
    scalar:    Record<string, number>;
  };
}

const empty = (): ResolvedGrants => ({
  actions: [],
  spells: [],
  bonusDelta: {},
  abilityFloors: {},
  skillGrants: [],
  customStatBonuses: [],
  customDiceUpgrades: [],
  contributions: { abilities: {}, saves: {}, skills: {}, scalar: {} },
});

const addToScalar = (b: BonusDelta, key: keyof BonusDelta, v: number) => {
  if (typeof (b as any)[key] === 'number' || (b as any)[key] === undefined) {
    (b as any)[key] = ((b as any)[key] ?? 0) + v;
  }
};

const applyGrants = (
  grants: Grant[],
  source: { id: string; name: string; kind: 'feature' | 'item' },
  lib: Library,
  out: ResolvedGrants,
  characterLevel: number,
) => {
  for (const g of grants) {
    if ((g.level ?? 1) > characterLevel) continue;
    if (g.maxLevel !== undefined && characterLevel > g.maxLevel) continue;
    const ref: GrantSourceRef = { kind: source.kind, sourceId: source.id, grantId: g.id };
    if (g.kind === 'inline-action') {
      out.actions.push({
        ...g.action,
        id: `granted:${source.id}:${g.id}`,
        grantedBy: source.name,
        grantUses: g.uses,
        grantRef: ref,
      });
    } else if (g.kind === 'spell') {
      const tmpl = lib.spells.find((s) => s.id === g.librarySpellId);
      if (!tmpl) continue;
      out.spells.push({
        ...tmpl,
        id: `granted:${source.id}:${g.id}`,
        alwaysPrepared: g.alwaysPrepared ?? true,
        grantedBy: source.name,
        grantUses: g.uses,
        grantRef: ref,
      });
    } else if (g.kind === 'spell-choice') {
      if (!g.chosenSpellId) continue;
      const tmpl = lib.spells.find((s) => s.id === g.chosenSpellId);
      if (!tmpl) continue;
      out.spells.push({
        ...tmpl,
        id: `granted:${source.id}:${g.id}`,
        alwaysPrepared: g.alwaysPrepared ?? true,
        grantedBy: source.name,
        grantUses: g.uses,
        grantRef: ref,
      });
    } else if (g.kind === 'bonus') {
      const t = g.target;
      const isAlertPbGrant =
        g.id === 'g-feat-alert' ||
        g.id === 'g-crim-alert' ||
        g.id === 'g-guard-alert' ||
        g.id === 'g-hum-alert';
      const isMonkUnarmoredMovement = g.id === 'g-monk-move' || g.id === 'g-monk-um-spd';
      const pb = 2 + Math.floor((Math.max(1, Math.min(20, characterLevel)) - 1) / 4);
      const monkSpeedBonus =
        characterLevel >= 18
          ? 30
          : characterLevel >= 14
          ? 25
          : characterLevel >= 10
          ? 20
          : characterLevel >= 6
          ? 15
          : 10;
      const v = isAlertPbGrant
        ? pb
        : isMonkUnarmoredMovement
        ? monkSpeedBonus
        : g.value || 0;
      if (!v) continue;
      if (t.type === 'ability') {
        out.bonusDelta.abilities = out.bonusDelta.abilities ?? {};
        out.bonusDelta.abilities[t.key] = (out.bonusDelta.abilities[t.key] ?? 0) + v;
        out.contributions.abilities[t.key] = (out.contributions.abilities[t.key] ?? 0) + v;
      } else if (t.type === 'save') {
        out.bonusDelta.saves = out.bonusDelta.saves ?? {};
        out.bonusDelta.saves[t.key] = (out.bonusDelta.saves[t.key] ?? 0) + v;
        out.contributions.saves[t.key] = (out.contributions.saves[t.key] ?? 0) + v;
      } else if (t.type === 'skill') {
        out.bonusDelta.skills = out.bonusDelta.skills ?? {};
        out.bonusDelta.skills[t.skillId] = (out.bonusDelta.skills[t.skillId] ?? 0) + v;
        out.contributions.skills[t.skillId] = (out.contributions.skills[t.skillId] ?? 0) + v;
      } else if (t.type === 'custom-stat') {
        if (t.statName?.trim()) {
          out.customStatBonuses.push({
            statName: t.statName.trim(),
            value: v,
            sourceName: source.name,
          });
        }
      } else {
        addToScalar(out.bonusDelta, t.key as keyof BonusDelta, v);
        out.contributions.scalar[t.key] = (out.contributions.scalar[t.key] ?? 0) + v;
      }
    } else if (g.kind === 'custom-dice-upgrade') {
      if (g.diceName?.trim()) {
        out.customDiceUpgrades.push({
          diceName: g.diceName.trim(),
          mode: g.mode,
          dice: g.dice,
          amount: g.amount,
          sourceName: source.name,
        });
      }
    } else if (g.kind === 'ability-choice') {
      if (!g.chosenAbility) continue;
      const v = g.value || 1;
      out.bonusDelta.abilities = out.bonusDelta.abilities ?? {};
      out.bonusDelta.abilities[g.chosenAbility] = (out.bonusDelta.abilities[g.chosenAbility] ?? 0) + v;
      out.contributions.abilities[g.chosenAbility] = (out.contributions.abilities[g.chosenAbility] ?? 0) + v;
    } else if (g.kind === 'ability-floor') {
      if (!g.ability || typeof g.minValue !== 'number') continue;
      out.abilityFloors[g.ability] = Math.max(out.abilityFloors[g.ability] ?? 0, g.minValue);
    } else if (g.kind === 'skill-proficiency') {
      const targetSkillId = g.skillId || g.chosenSkillId;
      if (!targetSkillId) continue;
      out.skillGrants.push({
        skillId: targetSkillId,
        tier: g.tier,
        sourceName: source.name,
      });
    }
  }
};

export const resolveGrants = (c: Character, lib: Library): ResolvedGrants => {
  const out = empty();

  const lvl = Math.max(1, c.level ?? 1);
  const charCls = (lib.classes ?? []).find((cl) => cl.id === c.classId);
  const charSub = c.subclassId
    ? (charCls?.subclasses ?? []).find((sb) => sb.id === c.subclassId)
    : undefined;
  const classFeaturesPool = [
    ...(charCls?.features ?? []),
    ...(charSub?.features ?? []),
  ];

  for (const f of c.features ?? []) {
    if ((f.level ?? 1) > lvl) continue;
    const fNameLower = (f.name ?? '').trim().toLowerCase();
    const isTough =
      f.id === 'feat-tough' ||
      f.id === 'bg-f-farmer' ||
      f.sourceRef?.endsWith(':bg-f-farmer') ||
      fNameLower === 'tough' ||
      fNameLower === 'origin feat: tough' ||
      (f.chosenOptionIds ?? []).includes('hum-of-tough');
    const isDwarvenToughness =
      f.id === 'dwf-toughness' ||
      f.sourceRef?.endsWith(':dwf-toughness') ||
      fNameLower === 'dwarven toughness';
    const isDraconicResilience =
      f.id === 'sorcerer-dr-resilience' ||
      f.sourceRef?.endsWith(':sorcerer-dr-resilience') ||
      fNameLower === 'draconic resilience';
    const hasExplicitHpGrant = (f.grants ?? []).some(
      (g) => g.kind === 'bonus' && g.target.type === 'scalar' && g.target.key === 'hpMax',
    );
    if (isTough && !hasExplicitHpGrant) {
      const toughBonus = 2 * lvl;
      addToScalar(out.bonusDelta, 'hpMax', toughBonus);
      out.contributions.scalar['hpMax'] = (out.contributions.scalar['hpMax'] ?? 0) + toughBonus;
    }
    if (isDwarvenToughness && !hasExplicitHpGrant) {
      const dwfBonus = 1 * lvl;
      addToScalar(out.bonusDelta, 'hpMax', dwfBonus);
      out.contributions.scalar['hpMax'] = (out.contributions.scalar['hpMax'] ?? 0) + dwfBonus;
    }
    if (isDraconicResilience && !hasExplicitHpGrant) {
      const dracBonus = 1 * lvl;
      addToScalar(out.bonusDelta, 'hpMax', dracBonus);
      out.contributions.scalar['hpMax'] = (out.contributions.scalar['hpMax'] ?? 0) + dracBonus;
    }

    // Merge in any grants from the matching 2024 seed/library feat, class feature, or active chosen options
    // so characters whose feature was added before a grant was defined still get all actions/spells/bonuses
    const strippedFeatName = fNameLower.replace(/^origin\s+feat:\s*/i, '').trim();
    const refFeatureId = f.sourceRef ? f.sourceRef.split(':')[2] : undefined;
    const matchedTemplate =
      (lib.features ?? []).find(
        (sf) =>
          sf.id === f.id ||
          (refFeatureId && sf.id === refFeatureId) ||
          (sf.name ?? '').trim().toLowerCase() === fNameLower ||
          (sf.name ?? '').trim().toLowerCase() === strippedFeatName,
      ) ??
      SEED_FEATS_2024.find(
        (sf) =>
          sf.id === f.id ||
          (refFeatureId && sf.id === refFeatureId) ||
          sf.name.trim().toLowerCase() === fNameLower ||
          sf.name.trim().toLowerCase() === strippedFeatName,
      ) ??
      classFeaturesPool.find(
        (cf) =>
          cf.id === f.id ||
          (refFeatureId && cf.id === refFeatureId) ||
          cf.name.trim().toLowerCase() === fNameLower,
      );

    const existingGrants = f.grants ?? [];
    const seenGrantIds = new Set(existingGrants.map((g) => g.id));
    const seenActionNames = new Set(
      existingGrants
        .filter((g): g is Extract<Grant, { kind: 'inline-action' }> => g.kind === 'inline-action')
        .map((g) => g.action.name.trim().toLowerCase()),
    );
    const seenFixedSpells = new Set(
      existingGrants
        .filter((g): g is Extract<Grant, { kind: 'spell' }> => g.kind === 'spell')
        .map((g) => g.librarySpellId.trim().toLowerCase()),
    );

    const effectiveGrants: Grant[] = [...existingGrants];
    const addMissingGrant = (g: Grant) => {
      if (seenGrantIds.has(g.id)) return;
      if (g.kind === 'inline-action' && seenActionNames.has(g.action.name.trim().toLowerCase())) {
        return;
      }
      if (g.kind === 'spell' && seenFixedSpells.has(g.librarySpellId.trim().toLowerCase())) {
        return;
      }
      seenGrantIds.add(g.id);
      if (g.kind === 'inline-action') seenActionNames.add(g.action.name.trim().toLowerCase());
      if (g.kind === 'spell') seenFixedSpells.add(g.librarySpellId.trim().toLowerCase());
      effectiveGrants.push(g);
    };

    for (const tg of matchedTemplate?.grants ?? []) {
      addMissingGrant(tg);
    }

    const activeOptions = f.options ?? matchedTemplate?.options ?? [];
    if (activeOptions.length > 0 && f.chosenOptionIds?.length) {
      for (const opt of activeOptions) {
        if (f.chosenOptionIds.includes(opt.id)) {
          for (const og of opt.grants ?? []) {
            addMissingGrant(og);
          }
          for (const skId of opt.skillProficiencies ?? []) {
            out.skillGrants.push({
              skillId: skId,
              tier: 'prof',
              sourceName: `${f.name} (${opt.name})`,
            });
          }
          for (const skId of opt.skillProfOrExpertise ?? []) {
            out.skillGrants.push({
              skillId: skId,
              tier: 'prof-or-expert',
              sourceName: `${f.name} (${opt.name})`,
            });
          }
          for (const skId of opt.skillExpertises ?? []) {
            out.skillGrants.push({
              skillId: skId,
              tier: 'expert',
              sourceName: `${f.name} (${opt.name})`,
            });
          }
        }
      }
    }

    if (!effectiveGrants.length) continue;
    applyGrants(effectiveGrants, { id: f.id, name: f.name, kind: 'feature' }, lib, out, lvl);
  }

  for (const it of c.inventory ?? []) {
    if (!it.grants?.length) continue;
    if (!it.equipped) continue;
    if (it.attunable && !it.attuned) continue;
    applyGrants(it.grants, { id: it.id, name: it.name, kind: 'item' }, lib, out, c.level ?? 1);
  }

  return out;
};

export const mergeBonuses = (
  base: Character['bonuses'] | undefined,
  delta: BonusDelta,
): BonusDelta => {
  const b = base ?? {};
  const merged: BonusDelta = { ...b };
  if (delta.abilities) {
    merged.abilities = { ...(b.abilities ?? {}) };
    for (const k of Object.keys(delta.abilities) as AbilityKey[]) {
      merged.abilities[k] = (merged.abilities[k] ?? 0) + (delta.abilities[k] ?? 0);
    }
  }
  if (delta.saves) {
    merged.saves = { ...(b.saves ?? {}) };
    for (const k of Object.keys(delta.saves) as AbilityKey[]) {
      merged.saves[k] = (merged.saves[k] ?? 0) + (delta.saves[k] ?? 0);
    }
  }
  if (delta.skills) {
    merged.skills = { ...(b.skills ?? {}) };
    for (const k of Object.keys(delta.skills)) {
      merged.skills[k] = (merged.skills[k] ?? 0) + (delta.skills[k] ?? 0);
    }
  }
  const scalarKeys: (keyof BonusDelta)[] = [
    'hpMax', 'ac', 'initiative', 'speed', 'passivePerception',
    'spellSaveDc', 'spellAttack', 'maxConcentrations', 'attunementSlots',
  ];
  for (const k of scalarKeys) {
    const dv = (delta as any)[k];
    if (typeof dv === 'number') (merged as any)[k] = ((merged as any)[k] ?? 0) + dv;
  }
  return merged;
};
