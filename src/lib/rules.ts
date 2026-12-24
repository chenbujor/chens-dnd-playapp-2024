import {
  ABILITY_KEYS,
  type AbilityKey,
  type Abilities,
  type CasterType,
  type Character,
  type CharacterFeature,
  type ClassDef,
  type ClassEntry,
  type ClassResourceDef,
  type CustomTrackerDef,
  type FeatureOption,
  type Library,
  type ResetType,
  type ResourceCost,
  type SpellChoiceConstraints,
  type SpellEntry,
  type WeaponAoe,
} from './types';
import { resolveGrants, mergeBonuses } from './grants';
import { SEED_FEATS_2024 } from './featsSeed';

export const abilityMod = (score: number) => Math.floor((score - 10) / 2);

export const formatMod = (mod: number) => (mod >= 0 ? `+${mod}` : `${mod}`);

export const weaponDamageBonus = (
  w: { ability: AbilityKey; bonus?: number; addAbilityToDamage?: boolean },
  abilities: Record<AbilityKey, number>,
): number =>
  (w.addAbilityToDamage !== false ? abilityMod(abilities[w.ability]) : 0) + (w.bonus ?? 0);

export const formatWeaponDamage = (
  w: { ability: AbilityKey; damageDice: string; bonus?: number; addAbilityToDamage?: boolean },
  abilities: Record<AbilityKey, number>,
): string => {
  const dmg = weaponDamageBonus(w, abilities);
  if (w.addAbilityToDamage === false && dmg === 0) return w.damageDice;
  return `${w.damageDice}${formatMod(dmg)}`;
};

export const formatWeaponRange = (
  w?: { rangeNormal?: number; rangeLong?: number },
): string | undefined => {
  if (!w) return undefined;
  const n = w.rangeNormal && w.rangeNormal > 0 ? w.rangeNormal : undefined;
  const l = w.rangeLong && w.rangeLong > 0 ? w.rangeLong : undefined;
  if (n && l) return `${n}/${l} ft`;
  if (n) return `${n} ft`;
  if (l) return `—/${l} ft`;
  return undefined;
};

export const formatWeaponAoe = (
  w?: { aoe?: WeaponAoe },
): string | undefined => {
  const aoe = w?.aoe;
  if (!aoe || !aoe.shape || !(aoe.size > 0)) return undefined;
  const label = aoe.shape.charAt(0).toUpperCase() + aoe.shape.slice(1);
  if (aoe.width && aoe.width > 0) {
    return `${aoe.size}×${aoe.width} ft ${label}`;
  }
  return `${aoe.size} ft ${label}`;
};

export const getWeaponSaveDc = (
  w: {
    ability: AbilityKey;
    proficient?: boolean;
    bonus?: number;
    saveDc?: number;
  },
  abilities: Record<AbilityKey, number>,
  pb: number,
): number => {
  if (w.saveDc != null && w.saveDc > 0) return w.saveDc;
  return 8 + abilityMod(abilities[w.ability]) + (w.proficient ? pb : 0) + (w.bonus ?? 0);
};

export const formatWeaponSave = (
  w: {
    ability: AbilityKey;
    proficient?: boolean;
    bonus?: number;
    attackMode?: 'attack' | 'save';
    saveAbility?: AbilityKey;
    saveDc?: number;
    saveHalfOnSuccess?: boolean;
  },
  abilities: Record<AbilityKey, number>,
  pb: number,
): string | undefined => {
  if (w.attackMode !== 'save') return undefined;
  const dc = getWeaponSaveDc(w, abilities, pb);
  const abil = (w.saveAbility ?? 'dex').toUpperCase();
  return `DC ${dc} ${abil} save${w.saveHalfOnSuccess ? ' (½)' : ''}`;
};

// 2024: PB = 2 + floor((level-1)/4)
export const proficiencyBonus = (level: number) =>
  2 + Math.floor((Math.max(1, Math.min(20, level)) - 1) / 4);

export const cantripScalingTier = (level: number): 1 | 5 | 11 | 17 => {
  if (level >= 17) return 17;
  if (level >= 11) return 11;
  if (level >= 5) return 5;
  return 1;
};

// Standard 2024 fixed HP: L1 = max die + CON; L2+ = (die/2 + 1) + CON
export const resolveClassHitDie = (
  cls: ClassDef | undefined,
  level: number,
  hitDieOverride?: number,
): number | undefined => {
  if (hitDieOverride !== undefined && hitDieOverride > 0) return hitDieOverride;
  if (!cls) return undefined;
  const lvl = Math.max(1, level);
  if (cls.hitDieByLevel && cls.hitDieByLevel.length > 0) {
    const sorted = [...cls.hitDieByLevel].sort((a, b) => a.level - b.level);
    let chosen = cls.hitDie;
    for (const tier of sorted) {
      if (lvl >= tier.level) chosen = tier.hitDie;
    }
    return chosen;
  }
  return cls.hitDie;
};

export const hpMax = (
  cls: ClassDef | undefined,
  level: number,
  abilities: Abilities,
  override?: number,
  hitDieOverride?: number,
) => {
  if (override !== undefined && override > 0) return override;
  const die = resolveClassHitDie(cls, level, hitDieOverride);
  if (!die) return 0;
  const con = abilityMod(abilities.con);
  const avg = die / 2 + 1;
  const lvl = Math.max(1, level);
  return Math.max(1, die + con + (lvl - 1) * (avg + con));
};

const FULL_CASTER_SLOTS: Record<number, number[]> = {
  1: [2], 2: [3], 3: [4, 2], 4: [4, 3],
  5: [4, 3, 2], 6: [4, 3, 3], 7: [4, 3, 3, 1], 8: [4, 3, 3, 2],
  9: [4, 3, 3, 3, 1], 10: [4, 3, 3, 3, 2],
  11: [4, 3, 3, 3, 2, 1], 12: [4, 3, 3, 3, 2, 1],
  13: [4, 3, 3, 3, 2, 1, 1], 14: [4, 3, 3, 3, 2, 1, 1],
  15: [4, 3, 3, 3, 2, 1, 1, 1], 16: [4, 3, 3, 3, 2, 1, 1, 1],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1], 18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1], 20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

const HALF_CASTER_SLOTS: Record<number, number[]> = {
  1: [2], 2: [2], 3: [3], 4: [3], 5: [4, 2], 6: [4, 2],
  7: [4, 3], 8: [4, 3], 9: [4, 3, 2], 10: [4, 3, 2],
  11: [4, 3, 3], 12: [4, 3, 3], 13: [4, 3, 3, 1], 14: [4, 3, 3, 1],
  15: [4, 3, 3, 2], 16: [4, 3, 3, 2], 17: [4, 3, 3, 3, 1], 18: [4, 3, 3, 3, 1],
  19: [4, 3, 3, 3, 2], 20: [4, 3, 3, 3, 2],
};

const PACT_SLOTS: Record<number, { count: number; level: number }> = {
  1: { count: 1, level: 1 }, 2: { count: 2, level: 1 },
  3: { count: 2, level: 2 }, 4: { count: 2, level: 2 },
  5: { count: 2, level: 3 }, 6: { count: 2, level: 3 },
  7: { count: 2, level: 4 }, 8: { count: 2, level: 4 },
  9: { count: 2, level: 5 }, 10: { count: 2, level: 5 },
  11: { count: 3, level: 5 }, 12: { count: 3, level: 5 },
  13: { count: 3, level: 5 }, 14: { count: 3, level: 5 },
  15: { count: 3, level: 5 }, 16: { count: 3, level: 5 },
  17: { count: 4, level: 5 }, 18: { count: 4, level: 5 },
  19: { count: 4, level: 5 }, 20: { count: 4, level: 5 },
};

export const spellSlotsFor = (caster: CasterType, level: number): number[] => {
  if (level <= 0) return [];
  const lvl = Math.max(1, Math.min(20, level));
  if (caster === 'full') return FULL_CASTER_SLOTS[lvl] ?? [];
  if (caster === 'half') return HALF_CASTER_SLOTS[lvl] ?? [];
  if (caster === 'third') {
    if (lvl < 3) return [];
    const halfEquiv = Math.ceil(lvl / 3) * 2;
    return HALF_CASTER_SLOTS[Math.min(20, halfEquiv)] ?? [];
  }
  return [];
};

export const pactSlotsFor = (level: number) =>
  level <= 0 ? undefined : PACT_SLOTS[Math.max(1, Math.min(20, level))];

const PREPARED_BY_CLASS: Record<string, number[]> = {
  wizard:   [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 22, 23, 25],
  cleric:   [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 22, 23, 25],
  druid:    [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 22, 23, 25],
  bard:     [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 22, 23, 25],
  sorcerer: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 22, 23, 25],
  warlock:  [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  paladin:  [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  ranger:   [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
};

const THIRD_CASTER_PREPARED = [
  0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13,
];

const CANTRIPS_BY_CLASS: Record<string, number[]> = {
  bard:     [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  cleric:   [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
  druid:    [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  sorcerer: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
  warlock:  [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  wizard:   [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
};

export const maxCantripsKnown = (
  classId: string,
  level: number,
  casterType?: CasterType,
): number | null => {
  if (level <= 0) return 0;
  const idx = Math.max(1, Math.min(20, level)) - 1;
  const t = CANTRIPS_BY_CLASS[classId];
  if (t) return t[idx];
  if (casterType === 'third') return level < 3 ? 0 : level >= 10 ? 3 : 2;
  if (casterType === 'full' || casterType === 'pact') return CANTRIPS_BY_CLASS.wizard[idx];
  return null;
};

export const maxPreparedSpells = (
  classId: string,
  level: number,
  casterType?: CasterType,
): number | null => {
  if (level <= 0) return 0;
  const idx = Math.max(1, Math.min(20, level)) - 1;
  const t = PREPARED_BY_CLASS[classId];
  if (t) return t[idx];
  if (casterType === 'third') return THIRD_CASTER_PREPARED[idx];
  if (casterType === 'full') return PREPARED_BY_CLASS.wizard[idx];
  if (casterType === 'half') return PREPARED_BY_CLASS.paladin[idx];
  if (casterType === 'pact') return PREPARED_BY_CLASS.warlock[idx];
  return null;
};

export const formatSpellChoiceConstraints = (c: SpellChoiceConstraints): string => {
  const parts: string[] = [];
  const minL = c.minLevel ?? 0;
  const maxL = c.maxLevel ?? 9;
  if (minL === 0 && maxL === 0) parts.push('Cantrip');
  else if (minL === maxL) parts.push(`Level ${minL}`);
  else if (minL === 0 && maxL === 9) parts.push('Any Level');
  else parts.push(`Level ${minL}–${maxL}`);

  if (c.ritualOnly) parts.push('Ritual');
  if (c.classes && c.classes.length > 0) {
    parts.push(`${c.classes.join(' / ')} spell list`);
  }
  if (c.schools && c.schools.length > 0) {
    parts.push(`${c.schools.join(' / ')} school`);
  }
  if ((!c.classes || c.classes.length === 0) && (!c.schools || c.schools.length === 0)) {
    parts.push('Any spell list');
  }
  return parts.join(' · ');
};

/**
 * Checks whether a spell on `c.spells` was linked to a source (item, feature/feat, or class)
 * that has since been lost, unequipped, unattuned, removed, or had its spell choice switched.
 * Orphans are never removed automatically; they are marked red in the Grimoire and deletable.
 */
export const isSpellSourceOrphaned = (
  sp: SpellEntry,
  c: Character,
): { orphaned: boolean; reason?: string; sourceName?: string } => {
  const link = sp.linkedSource;
  if (!link) return { orphaned: false };

  if (link.kind === 'feature') {
    const feat = (c.features ?? []).find((f) => f.id === link.id);
    if (!feat) {
      return {
        orphaned: true,
        sourceName: link.name,
        reason: `Source removed: ${link.name}`,
      };
    }
    if (link.grantId) {
      const g = (feat.grants ?? []).find((gr) => gr.id === link.grantId);
      if (!g) {
        return {
          orphaned: true,
          sourceName: feat.name,
          reason: `Grant removed from ${feat.name}`,
        };
      }
      const effFeatLvl = feat.source === 'class' ? (c.level ?? 1) : Math.max(1, c.level ?? 1);
      if ((g.level ?? 1) > effFeatLvl) {
        return {
          orphaned: true,
          sourceName: feat.name,
          reason: `Requires Level ${g.level} (${feat.name})`,
        };
      }
      if (g.kind === 'spell' && link.librarySpellId && g.librarySpellId !== link.librarySpellId) {
        return {
          orphaned: true,
          sourceName: feat.name,
          reason: `Spell grant changed on ${feat.name}`,
        };
      }
      if (
        g.kind === 'spell-choice' &&
        (!g.chosenSpellId || (link.librarySpellId && g.chosenSpellId !== link.librarySpellId))
      ) {
        return {
          orphaned: true,
          sourceName: feat.name,
          reason: `Spell choice switched on ${feat.name}`,
        };
      }
    }
    return { orphaned: false, sourceName: feat.name };
  }

  if (link.kind === 'item') {
    const item = (c.inventory ?? []).find((i) => i.id === link.id);
    if (!item) {
      return {
        orphaned: true,
        sourceName: link.name,
        reason: `Item lost/removed: ${link.name}`,
      };
    }
    if (item.equipped === false) {
      return {
        orphaned: true,
        sourceName: item.name,
        reason: `Item unequipped: ${item.name}`,
      };
    }
    if (item.attunable && !item.attuned) {
      return {
        orphaned: true,
        sourceName: item.name,
        reason: `Item not attuned: ${item.name}`,
      };
    }
    if (link.grantId) {
      const g = (item.grants ?? []).find((gr) => gr.id === link.grantId);
      if (!g) {
        return {
          orphaned: true,
          sourceName: item.name,
          reason: `Grant removed from ${item.name}`,
        };
      }
      if (g.kind === 'spell' && link.librarySpellId && g.librarySpellId !== link.librarySpellId) {
        return {
          orphaned: true,
          sourceName: item.name,
          reason: `Spell grant changed on ${item.name}`,
        };
      }
      if (
        g.kind === 'spell-choice' &&
        (!g.chosenSpellId || (link.librarySpellId && g.chosenSpellId !== link.librarySpellId))
      ) {
        return {
          orphaned: true,
          sourceName: item.name,
          reason: `Spell choice switched on ${item.name}`,
        };
      }
    }
    return { orphaned: false, sourceName: item.name };
  }

  if (link.kind === 'class') {
    if (c.classId !== link.id && c.subclassId !== link.id) {
      return {
        orphaned: true,
        sourceName: link.name,
        reason: `Class changed from ${link.name}`,
      };
    }
    return { orphaned: false, sourceName: link.name };
  }

  return { orphaned: false };
};

export const saveDC = (pb: number, abilityScore: number) =>
  8 + pb + abilityMod(abilityScore);

export const spellAttack = (pb: number, abilityScore: number) =>
  pb + abilityMod(abilityScore);

// Safe recursive-descent arithmetic evaluator (replaces `new Function`).
const safeEvalArithmetic = (input: string): number => {
  const s = input.replace(/\s+/g, '');
  let pos = 0;

  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parseFactor();
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const rhs = parseFactor();
      val = op === '*' ? val * rhs : rhs !== 0 ? val / rhs : 0;
    }
    return val;
  };

  const parseFactor = (): number => {
    if (s[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (s[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    if (s[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (s[pos] === ')') pos++;
      return val;
    }
    const start = pos;
    while (pos < s.length && ((s[pos] >= '0' && s[pos] <= '9') || s[pos] === '.')) {
      pos++;
    }
    if (start === pos) return 0;
    return parseFloat(s.slice(start, pos)) || 0;
  };

  const result = parseExpr();
  return pos === s.length && isFinite(result) ? Math.max(0, Math.floor(result)) : 0;
};

export const isAtWillFormula = (formula?: string): boolean => {
  const f = (formula ?? '').trim().toLowerCase();
  return f === 'at-will' || f === 'at will' || f === 'unlimited' || f === 'infinite';
};

// Formula evaluator for feature usesFormula. Vars: PB, LEVEL, STR/DEX/CON/INT/WIS/CHA (mods),
// plus 2024 level-scaled class resource variables (RAGE_USES, CHANNEL_DIVINITY_CLERIC, etc.)
export const evalFormula = (
  formula: string,
  ctx: { pb: number; level: number; abilities: Abilities },
): number => {
  const trimmed = formula?.trim();
  if (!trimmed || isAtWillFormula(trimmed)) return 0;
  const lvl = Math.max(1, ctx.level);
  const vars: Record<string, number> = {
    HALF_LEVEL_UP: Math.ceil(lvl / 2),
    HALF_LEVEL: Math.floor(lvl / 2),
    RAGE_USES: lvl >= 17 ? 6 : lvl >= 12 ? 5 : lvl >= 6 ? 4 : lvl >= 3 ? 3 : 2,
    CHANNEL_DIVINITY_CLERIC: lvl >= 18 ? 4 : lvl >= 6 ? 3 : 2,
    CHANNEL_DIVINITY_PALADIN: lvl >= 11 ? 3 : 2,
    WILD_SHAPE_USES: lvl >= 17 ? 4 : lvl >= 6 ? 3 : 2,
    SECOND_WIND_USES: lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2,
    ACTION_SURGE_USES: lvl >= 17 ? 2 : 1,
    INDOMITABLE_USES: lvl >= 17 ? 3 : lvl >= 13 ? 2 : 1,
    SUPERIORITY_DICE: lvl >= 15 ? 6 : lvl >= 7 ? 5 : 4,
    PSIONIC_DICE: lvl >= 17 ? 12 : lvl >= 13 ? 10 : lvl >= 9 ? 8 : lvl >= 5 ? 6 : 4,
    FAVORED_ENEMY_USES: lvl >= 17 ? 6 : lvl >= 13 ? 5 : lvl >= 9 ? 4 : lvl >= 5 ? 3 : 2,
    PORTENT_DICE: lvl >= 14 ? 3 : 2,
    ZEALOT_HEALING_DICE: lvl >= 17 ? 7 : lvl >= 12 ? 6 : lvl >= 6 ? 5 : 4,
    MARTIAL_ARTS_DIE: lvl >= 17 ? 12 : lvl >= 11 ? 10 : lvl >= 5 ? 8 : 6,
    PB: ctx.pb,
    LEVEL: lvl,
    STR: abilityMod(ctx.abilities.str),
    DEX: abilityMod(ctx.abilities.dex),
    CON: abilityMod(ctx.abilities.con),
    INT: abilityMod(ctx.abilities.int),
    WIS: abilityMod(ctx.abilities.wis),
    CHA: abilityMod(ctx.abilities.cha),
  };
  const upper = trimmed.toUpperCase();
  const usesAbilityMod = /\b(STR|DEX|CON|INT|WIS|CHA)\b/.test(upper);
  let expr = upper;
  for (const [k, v] of Object.entries(vars)) {
    expr = expr.replace(new RegExp(`\\b${k}\\b`, 'g'), `(${v})`);
  }
  if (!/^[\d+\-*/().\s]+$/.test(expr)) return 0;
  const evaluated = safeEvalArithmetic(expr);
  // 5e 2024: features whose uses equal an ability modifier always have a minimum of 1 use
  return usesAbilityMod ? Math.max(1, evaluated) : evaluated;
};

/**
 * Evaluates a feature's maximum uses, automatically upgrading legacy flat numbers on canonical
 * 2024 level-scaled class features (e.g. Rage, Channel Divinity, Wild Shape, Second Wind,
 * Superiority Dice, Psionic Energy Dice, Favored Enemy, Portent) to their level-scaled values.
 */
export const evalFeatureMaxUses = (
  f: { id?: string; sourceRef?: string; name?: string; usesFormula?: string },
  ctx: { pb: number; level: number; abilities: Abilities },
): number => {
  const refId = f.sourceRef ? f.sourceRef.split(':')[2] : undefined;
  const fid = refId || f.id || '';
  const fLower = (f.name ?? '').trim().toLowerCase();
  const formula = (f.usesFormula ?? '').trim();

  if (fid === 'barb-rage' || (fLower === 'rage' && formula === '2')) {
    return evalFormula('RAGE_USES', ctx);
  }
  if (fid === 'cleric-channel-divinity') {
    return evalFormula('CHANNEL_DIVINITY_CLERIC', ctx);
  }
  if (fid === 'paladin-channel-divinity') {
    return evalFormula('CHANNEL_DIVINITY_PALADIN', ctx);
  }
  if (fid === 'druid-wild-shape' || (fLower === 'wild shape' && formula === '2')) {
    return evalFormula('WILD_SHAPE_USES', ctx);
  }
  if (fid === 'fighter-second-wind' || (fLower === 'second wind' && formula === '2')) {
    return evalFormula('SECOND_WIND_USES', ctx);
  }
  if (fid === 'fighter-action-surge' || (fLower === 'action surge' && formula === '1')) {
    return evalFormula('ACTION_SURGE_USES', ctx);
  }
  if (fid === 'fighter-indomitable' || (fLower === 'indomitable' && formula === '1')) {
    return evalFormula('INDOMITABLE_USES', ctx);
  }
  if (
    fid === 'fighter-bm-combat-superiority' ||
    (fLower === 'combat superiority' && formula === '4')
  ) {
    return evalFormula('SUPERIORITY_DICE', ctx);
  }
  if (
    fid === 'fighter-psi-power' ||
    fid === 'rogue-sk-psionic-power' ||
    (fLower === 'psionic power' && formula === '4')
  ) {
    return evalFormula('PSIONIC_DICE', ctx);
  }
  if (fid === 'ranger-favored-enemy' || (fLower === 'favored enemy' && formula === '2')) {
    return evalFormula('FAVORED_ENEMY_USES', ctx);
  }
  if (fid === 'wizard-div-portent' || (fLower === 'portent' && formula === '2')) {
    return evalFormula('PORTENT_DICE', ctx);
  }
  if (fid === 'barb-zea-warrior-gods' || (fLower === 'warrior of the gods' && formula === '4')) {
    return evalFormula('ZEALOT_HEALING_DICE', ctx);
  }
  return formula ? evalFormula(formula, ctx) : 0;
};

// Roll a dice expression like "1d4", "2d6+1", "1d8 - 1". Returns 0 on parse error.
export const rollDice = (expr: string): number => {
  if (!expr?.trim()) return 0;
  const s = expr.replace(/\s+/g, '').toLowerCase();
  const re = /([+-]?)(\d*)d(\d+)|([+-]?\d+)/g;
  let total = 0;
  let m: RegExpExecArray | null;
  let matched = false;
  while ((m = re.exec(s))) {
    matched = true;
    if (m[3]) {
      const sign = m[1] === '-' ? -1 : 1;
      const n = m[2] ? parseInt(m[2], 10) : 1;
      const sides = parseInt(m[3], 10);
      let sum = 0;
      for (let i = 0; i < n; i++) sum += 1 + Math.floor(Math.random() * sides);
      total += sign * sum;
    } else if (m[4]) {
      total += parseInt(m[4], 10);
    }
  }
  return matched ? Math.max(0, total) : 0;
};

export const computeRecharge = (
  rechargeFormula: string | undefined,
  max: number,
  ctx: { pb: number; level: number; abilities: Abilities },
): number => {
  const f = (rechargeFormula ?? '').trim();
  if (!f || f.toLowerCase() === 'all' || f.toLowerCase() === 'max') return max;
  const upper = f.toUpperCase();
  if (/^[\dPBLEVELSTRDXCONIWHA+\-*/().\s]+$/.test(upper) && !/D\d/i.test(f)) {
    return evalFormula(f, ctx);
  }
  return rollDice(f);
};

export const activeTierValue = (tiers: { level: number; value: string }[] | undefined, level: number) => {
  if (!tiers || !tiers.length) return undefined;
  const sorted = [...tiers].sort((a, b) => a.level - b.level);
  let pick = sorted[0];
  for (const t of sorted) if (level >= t.level) pick = t;
  return pick.value;
};

export const initiative = (abilities: Abilities) => abilityMod(abilities.dex);

export const SKILLS: { id: string; name: string; ability: AbilityKey }[] = [
  { id: 'acrobatics', name: 'Acrobatics', ability: 'dex' },
  { id: 'animal-handling', name: 'Animal Handling', ability: 'wis' },
  { id: 'arcana', name: 'Arcana', ability: 'int' },
  { id: 'athletics', name: 'Athletics', ability: 'str' },
  { id: 'deception', name: 'Deception', ability: 'cha' },
  { id: 'history', name: 'History', ability: 'int' },
  { id: 'insight', name: 'Insight', ability: 'wis' },
  { id: 'intimidation', name: 'Intimidation', ability: 'cha' },
  { id: 'investigation', name: 'Investigation', ability: 'int' },
  { id: 'medicine', name: 'Medicine', ability: 'wis' },
  { id: 'nature', name: 'Nature', ability: 'int' },
  { id: 'perception', name: 'Perception', ability: 'wis' },
  { id: 'performance', name: 'Performance', ability: 'cha' },
  { id: 'persuasion', name: 'Persuasion', ability: 'cha' },
  { id: 'religion', name: 'Religion', ability: 'int' },
  { id: 'sleight-of-hand', name: 'Sleight of Hand', ability: 'dex' },
  { id: 'stealth', name: 'Stealth', ability: 'dex' },
  { id: 'survival', name: 'Survival', ability: 'wis' },
];

export const skillBonus = (
  abilities: Abilities,
  proficiency: 'none' | 'prof' | 'expert',
  ability: AbilityKey,
  pb: number,
) => {
  const base = abilityMod(abilities[ability]);
  if (proficiency === 'prof') return base + pb;
  if (proficiency === 'expert') return base + pb * 2;
  return base;
};

export const saveBonus = (
  abilities: Abilities,
  ability: AbilityKey,
  proficient: boolean,
  pb: number,
) => abilityMod(abilities[ability]) + (proficient ? pb : 0);

export const effectiveAbilitiesWith = (
  abilities: Abilities,
  abilityBonuses?: Partial<Record<AbilityKey, number>>,
  abilityFloors?: Partial<Record<AbilityKey, number>>,
): Abilities => {
  const ab = { ...abilities };
  const bonuses = abilityBonuses ?? {};
  (Object.keys(bonuses) as AbilityKey[]).forEach((k) => {
    ab[k] = (ab[k] ?? 10) + (bonuses[k] ?? 0);
  });
  const floors = abilityFloors ?? {};
  (Object.keys(floors) as AbilityKey[]).forEach((k) => {
    const minVal = floors[k];
    if (typeof minVal === 'number' && minVal > (ab[k] ?? 10)) {
      ab[k] = minVal;
    }
  });
  return ab;
};

export const effectiveAbilities = (c: Character): Abilities =>
  effectiveAbilitiesWith(c.abilities, c.bonuses?.abilities);

export interface DerivedDefenseEntry {
  label: string;
  source: string;
}

export interface DerivedSpecialResource {
  id: string;
  kind: 'class-resource' | 'feature';
  /** Present when kind === 'feature' */
  featureId?: string;
  /** Present when kind === 'class-resource' */
  classResourceId?: string;
  name: string;
  featureName: string;
  max: number;
  used: number;
  remaining: number;
  reset: ResetType;
  rechargeNote?: string;
  dieBadge?: string;
  isPool?: boolean;
  isPrimaryClassResource?: boolean;
  sourceLabel?: string;
}

/** Evaluates the maximum points of a custom ClassResourceDef at the given level & abilities. */
export const evalClassResourceMax = (
  res: ClassResourceDef,
  ctx: { pb: number; level: number; abilities: Abilities },
): number => {
  if ((res.minLevel ?? 1) > ctx.level) return 0;
  if (res.scalingMode === 'table') {
    const tiers = [...(res.levelTiers ?? [])].sort((a, b) => a.level - b.level);
    if (!tiers.length) return 0;
    let pick = 0;
    for (const t of tiers) {
      if (ctx.level >= t.level) pick = t.value;
    }
    return Math.max(0, Math.floor(pick));
  }
  return res.formula ? evalFormula(res.formula, ctx) : 0;
};

/** Resolves a ResourceCost reference against the character's derived specialResources. */
export const findDerivedResource = (
  resources: DerivedSpecialResource[],
  cost: ResourceCost | undefined,
): DerivedSpecialResource | undefined => {
  if (!cost?.resourceId) return undefined;
  const targetId = cost.resourceId;
  const targetName = (cost.resourceName ?? '').trim().toLowerCase();
  return (
    resources.find(
      (r) =>
        r.id === targetId ||
        r.classResourceId === targetId ||
        r.featureId === targetId,
    ) ??
    (targetName
      ? resources.find((r) => r.name.trim().toLowerCase() === targetName)
      : undefined)
  );
};

export interface DerivedCustomTracker {
  id: string;
  name: string;
  kind: 'stat' | 'dice';
  source: 'class' | 'character';
  description?: string;
  /** For kind === 'stat': final numeric total */
  value?: number;
  /** Formatted display value (e.g. "+6", "DC 14", "14", or "2d8") */
  displayValue: string;
  formula?: string;
  displayStyle?: 'mod' | 'plain' | 'dc';
  /** Breakdown lines for tooltip (base formula/dice + grants) */
  breakdown: string[];
}

export interface Derived {
  pb: number;
  hpMax: number;
  hitDie: number;
  hitDiceTotal: number;
  hitDiceRemaining: number;
  initiative: number;
  spellSlots: number[];
  pactSlots?: { count: number; level: number };
  cantripTier: 1 | 5 | 11 | 17;
  exhaustionPenalty: number;
  passivePerception: number;
  spellSaveDcByAbility: Record<AbilityKey, number>;
  spellAttackByAbility: Record<AbilityKey, number>;
  effectiveAbilities: Abilities;
  effectiveProficientSaves: AbilityKey[];
  effectiveSkills: Record<string, 'none' | 'prof' | 'expert'>;
  skillSources: Record<string, string[]>;
  specialResources: DerivedSpecialResource[];
  customTrackers: DerivedCustomTracker[];
  effectiveSpeed: number;
  effectiveAc: number;
  maxConcentrations: number;
  effectiveBonuses: NonNullable<Character['bonuses']>;
  grantContributions: ReturnType<typeof resolveGrants>['contributions'];
  grantedActions: ReturnType<typeof resolveGrants>['actions'];
  grantedSpells: ReturnType<typeof resolveGrants>['spells'];
  defenses: {
    resistances: DerivedDefenseEntry[];
    immunities: DerivedDefenseEntry[];
    vulnerabilities: DerivedDefenseEntry[];
    ignoredResistances: DerivedDefenseEntry[];
    damageReductions: DerivedDefenseEntry[];
    saveNotes: DerivedDefenseEntry[];
    senses: DerivedDefenseEntry[];
    movementNotes: DerivedDefenseEntry[];
  };
  combatBuffs: {
    archeryBonus: number;
    duelingBonus: number;
    thrownBonus: number;
    heavyWeaponMasteryBonus: number;
    unarmedStrike: {
      dice: string;
      ability: AbilityKey;
      damageType: string;
      notes: string;
      source?: string;
    };
    activeMasteries: string[];
  };
}

export const deriveCharacter = (
  c: Character,
  cls: ClassDef | undefined,
  library?: Library,
): Derived => {
  const pb = proficiencyBonus(c.level);
  const resolved = library
    ? resolveGrants(c, library)
    : {
        actions: [],
        spells: [],
        bonusDelta: {},
        abilityFloors: {},
        skillGrants: [],
        customStatBonuses: [],
        customDiceUpgrades: [],
        contributions: { abilities: {}, saves: {}, skills: {}, scalar: {} },
      };
  const b = mergeBonuses(c.bonuses, resolved.bonusDelta);
  const eff = effectiveAbilitiesWith(c.abilities, b.abilities, resolved.abilityFloors);
  const baseHp = hpMax(cls, c.level, eff, c.hpMaxOverride, c.hitDieOverride);
  const max = baseHp + (b.hpMax ?? 0);
  const sub = c.subclassId && cls && 'subclasses' in cls
    ? (cls as any).subclasses?.find((s: any) => s.id === c.subclassId)
    : undefined;
  const effectiveCaster: CasterType =
    cls?.caster && cls.caster !== 'none' ? cls.caster : (sub?.caster ?? 'none');
  const baseSlots = spellSlotsFor(effectiveCaster, c.level);
  let slots = [...baseSlots];
  if (c.spellSlotsMaxOverride && Object.keys(c.spellSlotsMaxOverride).length > 0) {
    let maxLvl = slots.length;
    for (const [k, v] of Object.entries(c.spellSlotsMaxOverride)) {
      const lvl = Number(k);
      if (lvl >= 1 && lvl <= 9 && typeof v === 'number' && v > 0) {
        maxLvl = Math.max(maxLvl, lvl);
      }
    }
    const merged: number[] = [];
    for (let lvl = 1; lvl <= maxLvl; lvl++) {
      const ov = c.spellSlotsMaxOverride[lvl];
      merged.push(ov !== undefined ? Math.max(0, ov) : (baseSlots[lvl - 1] ?? 0));
    }
    while (merged.length > 0 && merged[merged.length - 1] === 0) {
      merged.pop();
    }
    slots = merged;
  }
  const basePact = effectiveCaster === 'pact' ? pactSlotsFor(c.level) : undefined;
  const pact =
    c.pactSlotsOverride !== undefined
      ? c.pactSlotsOverride.count > 0
        ? c.pactSlotsOverride
        : undefined
      : basePact;

  // Derive Effective Skills & Skill Sources with strict non-stacking Proficiency rule:
  // Multiple 'prof' grants NEVER stack into 'expert'. Only an explicit 'expert' grant
  // (or a 'prof-or-expert' grant when already proficient from another source) produces 'expert'.
  const effectiveSkills: Record<string, 'none' | 'prof' | 'expert'> = {};
  const skillSources: Record<string, string[]> = {};
  const hasAllSkillsGrant = (c.features ?? []).some(
    (f) => (f.level ?? 1) <= (f.source === 'class' ? c.level : Math.max(1, c.level)) && f.proficiencyGrants?.allSkills,
  );

  for (const sk of SKILLS) {
    const baseTier = c.skills[sk.id] ?? 'none';
    const sources: string[] = [];
    let profSourcesCount = 0;
    let hasExpert = false;

    if (baseTier === 'prof') {
      profSourcesCount += 1;
      sources.push('Character Sheet');
    } else if (baseTier === 'expert') {
      profSourcesCount += 1;
      hasExpert = true;
      sources.push('Character Sheet (Expertise)');
    }

    if (hasAllSkillsGrant) {
      profSourcesCount += 1;
      sources.push('All Skills Feature');
    }

    const grantsForSkill = resolved.skillGrants.filter((sg) => sg.skillId === sk.id);
    // 1. Apply all 'prof' grants (non-stacking: even 2+ 'prof' sources remain 'prof')
    for (const sg of grantsForSkill) {
      if (sg.tier === 'prof') {
        profSourcesCount += 1;
        if (!sources.includes(sg.sourceName)) sources.push(sg.sourceName);
      }
    }
    // 2. Apply 'prof-or-expert' grants (upgrades to 'expert' only if already proficient from another source)
    for (const sg of grantsForSkill) {
      if (sg.tier === 'prof-or-expert') {
        if (profSourcesCount >= 1) {
          hasExpert = true;
        }
        profSourcesCount += 1;
        const label = `${sg.sourceName} (Prof/Expertise)`;
        if (!sources.includes(label)) sources.push(label);
      }
    }
    // 3. Apply 'expert' grants (caps at 'expert')
    for (const sg of grantsForSkill) {
      if (sg.tier === 'expert') {
        hasExpert = true;
        profSourcesCount = Math.max(1, profSourcesCount);
        const label = `${sg.sourceName} (Expertise)`;
        if (!sources.includes(label)) sources.push(label);
      }
    }

    effectiveSkills[sk.id] = hasExpert ? 'expert' : profSourcesCount > 0 ? 'prof' : 'none';
    if (sources.length > 0) {
      skillSources[sk.id] = sources;
    }
  }

  const spellSaveDcByAbility = {} as Record<AbilityKey, number>;
  const spellAttackByAbility = {} as Record<AbilityKey, number>;
  (['str', 'dex', 'con', 'int', 'wis', 'cha'] as AbilityKey[]).forEach((a) => {
    spellSaveDcByAbility[a] = saveDC(pb, eff[a]) + (b.spellSaveDc ?? 0);
    spellAttackByAbility[a] = spellAttack(pb, eff[a]) + (b.spellAttack ?? 0);
  });

  const effectiveSpeed = c.speed + (b.speed ?? 0);

  // Derive effective proficient saves (including Resilient feat, Disciplined Survivor, Slippery Mind, Iron Mind)
  const profSaveSet = new Set<AbilityKey>(c.proficientSaves ?? []);
  for (const f of c.features ?? []) {
    const effFeatLvl = f.source === 'class' ? c.level : Math.max(1, c.level);
    if ((f.level ?? 1) > effFeatLvl) continue;
    const refId = f.sourceRef ? f.sourceRef.split(':')[2] : undefined;
    const fid = refId || f.id;
    const fLower = (f.name ?? '').trim().toLowerCase();

    for (const st of f.proficiencyGrants?.savingThrows ?? []) {
      profSaveSet.add(st);
    }
    // Monk L14: Disciplined Survivor -> proficiency in all 6 saving throws
    if (fid === 'monk-disciplined-survivor' || fLower === 'disciplined survivor') {
      ABILITY_KEYS.forEach((ab) => profSaveSet.add(ab));
    }
    // Rogue L15: Slippery Mind -> proficiency in Wisdom and Charisma saving throws
    if (fid === 'rogue-slippery-mind' || fLower === 'slippery mind') {
      profSaveSet.add('wis');
      profSaveSet.add('cha');
    }
    // Ranger Gloom Stalker L7: Iron Mind -> proficiency in Wisdom saving throws
    if (fid === 'ranger-gs-iron-mind' || fLower === 'iron mind') {
      profSaveSet.add('wis');
    }
    for (const g of f.grants ?? []) {
      if (
        g.kind === 'ability-choice' &&
        g.alsoGrantSaveProficiency &&
        g.chosenAbility &&
        (g.level ?? 1) <= effFeatLvl
      ) {
        profSaveSet.add(g.chosenAbility);
      }
    }
  }
  const effectiveProficientSaves = Array.from(profSaveSet);

  // Derive Defenses, Resistances, Senses, Save Notes, Movement Notes & Combat Buffs
  const resistances: DerivedDefenseEntry[] = [];
  const immunities: DerivedDefenseEntry[] = [];
  const vulnerabilities: DerivedDefenseEntry[] = [];
  const ignoredResistances: DerivedDefenseEntry[] = [];
  const damageReductions: DerivedDefenseEntry[] = [];
  const saveNotes: DerivedDefenseEntry[] = [];
  const senses: DerivedDefenseEntry[] = [];
  const movementNotes: DerivedDefenseEntry[] = [];

  const addUniqueEntry = (arr: DerivedDefenseEntry[], label: string, source: string) => {
    if (!arr.some((e) => e.label.toLowerCase() === label.toLowerCase())) {
      arr.push({ label, source });
    }
  };

  for (const r of c.defenses?.resistances ?? []) {
    if (r.trim()) addUniqueEntry(resistances, r.trim(), 'Custom');
  }
  for (const im of c.defenses?.immunities ?? []) {
    if (im.trim()) addUniqueEntry(immunities, im.trim(), 'Custom');
  }
  for (const v of c.defenses?.vulnerabilities ?? []) {
    if (v.trim()) addUniqueEntry(vulnerabilities, v.trim(), 'Custom');
  }
  for (const sn of c.defenses?.senses ?? []) {
    if (sn.trim()) addUniqueEntry(senses, sn.trim(), 'Custom');
  }

  let archeryBonus = 0;
  let duelingBonus = 0;
  let thrownBonus = 0;
  let heavyWeaponMasteryBonus = 0;
  let unarmedStrike: {
    dice: string;
    ability: AbilityKey;
    damageType: string;
    notes: string;
    source?: string;
  } = {
    dice: '1',
    ability: 'str',
    damageType: 'bludgeoning',
    notes: 'Melee · 5 ft · Damage, Grapple, or Shove',
  };
  let hasMartialArts = false;
  let hasDazzlingFootwork = false;
  let hasEldritchMaster = false;
  let hasEmpoweredStrikes = false;
  let hasElementalAttunement = false;
  let activeElementalType = '';
  let unarmoredAcCandidate = 10;
  const activeMasteries: string[] = [];

  for (const f of c.features ?? []) {
    const effFeatLvl = f.source === 'class' ? c.level : Math.max(1, c.level);
    if ((f.level ?? 1) > effFeatLvl) continue;
    const refId = f.sourceRef ? f.sourceRef.split(':')[2] : undefined;
    const fId = refId || f.id;
    const fName = (f.name ?? '').trim();
    const fLower = fName.toLowerCase();

    // Check chosen sub-options on the feature
    if (f.options && f.chosenOptionIds?.length) {
      for (const optId of f.chosenOptionIds) {
        const opt = f.options.find((o) => o.id === optId);
        if (!opt) continue;
        for (const res of opt.resistances ?? []) {
          addUniqueEntry(resistances, res, `${fName} (${opt.name})`);
        }
        for (const ign of opt.ignoreResistances ?? []) {
          addUniqueEntry(ignoredResistances, `${ign} (Spells treat 1s as 2s)`, `${fName} (${opt.name})`);
        }
        if (opt.weaponMasteryId && !activeMasteries.includes(opt.weaponMasteryId)) {
          activeMasteries.push(opt.weaponMasteryId);
        }
        // Fighting style options chosen inside a class Fighting Style feature
        if (opt.id === 'fs-archery') archeryBonus = Math.max(archeryBonus, 2);
        if (opt.id === 'fs-dueling') duelingBonus = Math.max(duelingBonus, 2);
        if (opt.id === 'fs-thrown') thrownBonus = Math.max(thrownBonus, 2);
        if (opt.id === 'fs-blind-fighting') addUniqueEntry(senses, 'Blindsight 10 ft', `${fName} (${opt.name})`);
        if (opt.id === 'fs-unarmed' && !hasMartialArts) {
          unarmedStrike = {
            dice: '1d6 (1d8 2H)',
            ability: 'str',
            damageType: 'bludgeoning',
            notes: 'Melee · 5 ft · Bludgeoning · Deal 1d4 Bludgeoning at start of turn to Grappled target',
            source: `${fName} (${opt.name})`,
          };
        }
        // Cleric Divine Order: Thaumaturge -> +max(1, WIS) to Arcana & Religion
        if (opt.id === 'do-thaumaturge') {
          const wisBonus = Math.max(1, abilityMod(eff.wis));
          b.skills = b.skills ?? {};
          b.skills['arcana'] = (b.skills['arcana'] ?? 0) + wisBonus;
          b.skills['religion'] = (b.skills['religion'] ?? 0) + wisBonus;
        }
        // Druid Primal Order: Magician -> +max(1, WIS) to Arcana & Nature
        if (opt.id === 'po-magician') {
          const wisBonus = Math.max(1, abilityMod(eff.wis));
          b.skills = b.skills ?? {};
          b.skills['arcana'] = (b.skills['arcana'] ?? 0) + wisBonus;
          b.skills['nature'] = (b.skills['nature'] ?? 0) + wisBonus;
        }
        // Wild Heart: Aspect of the Wilds
        if (opt.id === 'wh-aspect-owl') {
          addUniqueEntry(senses, 'Darkvision 60 ft (+60 ft)', `${fName} (Owl)`);
        } else if (opt.id === 'wh-aspect-panther') {
          addUniqueEntry(movementNotes, `Climb Speed ${effectiveSpeed} ft`, `${fName} (Panther)`);
        } else if (opt.id === 'wh-aspect-salmon') {
          addUniqueEntry(movementNotes, `Swim Speed ${effectiveSpeed} ft`, `${fName} (Salmon)`);
        }
        // Monk Elemental Attunement chosen element
        if (fId === 'monk-elem-attunement') {
          activeElementalType = opt.name;
        }
        // Species / Subclass lineage resistances (e.g. Dragonborn, Tiefling, Goliath, Draconic Sorcerer, Land Druid)
        const optLower = opt.name.toLowerCase();
        if (fId !== 'monk-elem-attunement') {
          if (optLower.includes('acid')) addUniqueEntry(resistances, 'Acid', opt.name);
          else if (optLower.includes('cold') || optLower.includes('frost') || optLower.includes('polar')) addUniqueEntry(resistances, 'Cold', opt.name);
          else if (optLower.includes('fire') || optLower.includes('infernal') || optLower.includes('arid')) addUniqueEntry(resistances, 'Fire', opt.name);
          else if (optLower.includes('lightning') || optLower.includes('storm') || optLower.includes('temperate')) addUniqueEntry(resistances, 'Lightning', opt.name);
          else if (optLower.includes('poison') || optLower.includes('chthonic') || optLower.includes('tropical')) addUniqueEntry(resistances, optLower.includes('chthonic') ? 'Necrotic' : 'Poison', opt.name);
          else if (optLower.includes('abyssal')) addUniqueEntry(resistances, 'Poison', opt.name);
          else if (opt.id.startsWith('fnd-res-')) addUniqueEntry(resistances, opt.name, `${fName} (${opt.name})`);
        }
      }
    }

    // Monk & Dance Bard Martial Arts / Unarmored Defense
    if (fId === 'monk-martial-arts' || fLower === 'martial arts') {
      hasMartialArts = true;
    }
    if (fId === 'monk-empowered-strikes' || fLower === 'empowered strikes') {
      hasEmpoweredStrikes = true;
    }
    if (fId === 'monk-elem-attunement' || fLower === 'elemental attunement') {
      hasElementalAttunement = true;
    }
    if (fId === 'monk-unarmored-defense' || (fLower === 'unarmored defense' && c.classId === 'monk')) {
      unarmoredAcCandidate = Math.max(
        unarmoredAcCandidate,
        10 + abilityMod(eff.dex) + abilityMod(eff.wis),
      );
    }
    if (fId === 'barb-unarmored-defense' || (fLower === 'unarmored defense' && c.classId === 'barbarian')) {
      unarmoredAcCandidate = Math.max(
        unarmoredAcCandidate,
        10 + abilityMod(eff.dex) + abilityMod(eff.con),
      );
    }
    if (
      fId === 'sorcerer-dr-resilience' ||
      fLower === 'draconic resilience' ||
      fId === 'bard-dance-dazzling' ||
      fLower === 'dazzling footwork'
    ) {
      unarmoredAcCandidate = Math.max(
        unarmoredAcCandidate,
        10 + abilityMod(eff.dex) + abilityMod(eff.cha),
      );
      if (fId === 'bard-dance-dazzling' || fLower === 'dazzling footwork') {
        hasDazzlingFootwork = true;
      }
    }

    // Bard L2: Jack of All Trades -> +floor(PB/2) to non-proficient skills
    if (fId === 'bard-jack-of-all-trades' || fLower === 'jack of all trades') {
      const halfPb = Math.floor(pb / 2);
      if (halfPb > 0) {
        b.skills = b.skills ?? {};
        for (const sk of SKILLS) {
          if ((effectiveSkills[sk.id] ?? 'none') === 'none') {
            b.skills[sk.id] = (b.skills[sk.id] ?? 0) + halfPb;
          }
        }
      }
    }
    if (fId === 'bard-dance-leading-evasion' || fLower === 'leading evasion') {
      addUniqueEntry(saveNotes, 'Leading Evasion: 0 damage on successful DEX save, half on fail (shared within 5 ft)', fName);
    }

    // Class & Subclass Passive Bonuses, Resistances, Immunities, Senses & Movement Notes
    if (fId === 'barb-danger-sense' || fLower === 'danger sense') {
      addUniqueEntry(saveNotes, 'Advantage on DEX saves vs. visible effects', fName);
    }
    if (fId === 'barb-feral-instinct' || fLower === 'feral instinct') {
      addUniqueEntry(saveNotes, 'Advantage on Initiative rolls', fName);
    }
    if (fId === 'druid-land-natures-ward' || fLower === "nature's ward") {
      addUniqueEntry(immunities, 'Poisoned', fName);
    }
    if (fId === 'druid-sea-aquatic' || fLower === 'aquatic affinity') {
      addUniqueEntry(movementNotes, `Swim Speed ${effectiveSpeed} ft`, fName);
    }
    if (fId === 'druid-sea-stormborn' || fLower === 'stormborn') {
      addUniqueEntry(resistances, 'Cold, Lightning & Thunder (while Wrath of the Sea active)', fName);
      addUniqueEntry(movementNotes, `Fly Speed ${effectiveSpeed} ft (while Wrath of the Sea active)`, fName);
    }
    if (fId === 'druid-stars-full' || fLower === 'full of stars') {
      addUniqueEntry(resistances, 'Bludgeoning, Piercing & Slashing (in Starry Form)', fName);
    }
    if (fId === 'cleric-war-avatar' || fLower === 'avatar of battle') {
      addUniqueEntry(resistances, 'Bludgeoning, Piercing & Slashing', fName);
    }
    if (fId === 'fighter-champ-remarkable-athlete' || fLower === 'remarkable athlete') {
      addUniqueEntry(saveNotes, 'Advantage on Initiative rolls & Athletics checks', fName);
    }
    if (fId === 'fighter-champ-survivor' || fLower === 'survivor') {
      addUniqueEntry(saveNotes, 'Defy Death: Advantage on Death Saves (18–20 counts as 20)', fName);
    }
    if (fId === 'fighter-psi-guarded-mind' || (fLower === 'guarded mind' && f.source === 'class')) {
      addUniqueEntry(resistances, 'Psychic', fName);
    }
    if (fId === 'monk-unarmored-movement' && c.level >= 9) {
      addUniqueEntry(
        movementNotes,
        'Acrobatic Movement: Move along vertical surfaces & across liquids on your turn',
        fName,
      );
    }
    if (fId === 'monk-deflect-energy' || fLower === 'deflect energy') {
      addUniqueEntry(saveNotes, 'Deflect Attacks works against any damage type', fName);
    }
    if (fId === 'monk-disciplined-survivor' || fLower === 'disciplined survivor') {
      addUniqueEntry(saveNotes, 'Spend 1 Focus Pt to reroll any failed saving throw', fName);
    }
    if (fId === 'monk-shadow-arts' || fLower === 'shadow arts') {
      addUniqueEntry(senses, 'Darkvision 60 ft (+60 ft) · See through own Darkness', fName);
    }
    if (fId === 'monk-elem-stride' || fLower === 'stride of the elements') {
      addUniqueEntry(
        movementNotes,
        `Fly & Swim Speed ${effectiveSpeed} ft (while Elemental Attunement active)`,
        fName,
      );
    }
    if (fId === 'monk-elem-epitome' || fLower === 'elemental epitome') {
      addUniqueEntry(resistances, 'Acid, Cold, Fire, Lightning or Thunder (while Elemental Attunement active)', fName);
      addUniqueEntry(movementNotes, '+20 ft Speed on Step of the Wind (while Elemental Attunement active)', fName);
    }
    // Paladin L6: Aura of Protection -> +max(1, CHA mod) to all 6 saving throws
    if (fId === 'paladin-aura-protection' || fLower === 'aura of protection') {
      const auraBonus = Math.max(1, abilityMod(eff.cha));
      b.saves = b.saves ?? {};
      ABILITY_KEYS.forEach((ab) => {
        b.saves![ab] = (b.saves![ab] ?? 0) + auraBonus;
      });
      addUniqueEntry(
        saveNotes,
        `Aura of Protection (${c.level >= 18 ? '30 ft' : '10 ft'}): +${auraBonus} to all saving throws`,
        fName,
      );
    }
    if (fId === 'paladin-aura-courage' || fLower === 'aura of courage') {
      addUniqueEntry(immunities, 'Frightened', fName);
    }
    if (fId === 'paladin-anc-aura-warding' || fLower === 'aura of warding') {
      addUniqueEntry(resistances, 'Necrotic, Psychic & Radiant (Aura)', fName);
    }
    if (fId === 'paladin-dev-aura-devotion' || fLower === 'aura of devotion') {
      addUniqueEntry(immunities, 'Charmed', fName);
    }
    if (fId === 'ranger-roving' || fLower === 'roving') {
      addUniqueEntry(movementNotes, `Climb & Swim Speed ${effectiveSpeed} ft`, fName);
    }
    if (fId === 'ranger-feral-senses' || fLower === 'feral senses') {
      addUniqueEntry(senses, 'Blindsight 30 ft', fName);
    }
    // Ranger Fey Wanderer L3: Otherworldly Glamour -> +max(1, WIS mod) to all Charisma checks
    if (fId === 'ranger-fw-otherworldly-glamour' || fLower === 'otherworldly glamour') {
      const wisBonus = Math.max(1, abilityMod(eff.wis));
      b.skills = b.skills ?? {};
      for (const chaSkill of ['deception', 'intimidation', 'performance', 'persuasion']) {
        b.skills[chaSkill] = (b.skills[chaSkill] ?? 0) + wisBonus;
      }
    }
    if (fId === 'ranger-fw-beguiling-twist' || fLower === 'beguiling twist') {
      addUniqueEntry(saveNotes, 'Advantage on saves vs. Charmed or Frightened', fName);
    }
    // Ranger Gloom Stalker L3: Dread Ambusher -> +max(1, WIS mod) to Initiative
    if (fId === 'ranger-gs-dread-ambusher' || fLower === 'dread ambusher') {
      const wisInit = Math.max(1, abilityMod(eff.wis));
      b.initiative = (b.initiative ?? 0) + wisInit;
    }
    if (fId === 'ranger-gs-umbral-sight' || fLower === 'umbral sight') {
      addUniqueEntry(senses, 'Darkvision 60 ft (+60 ft) · Invisible to Darkvision in Darkness', fName);
    }
    if (fId === 'rogue-evasion' || fLower === 'evasion') {
      addUniqueEntry(saveNotes, 'Evasion: 0 damage on successful DEX save, half on fail', fName);
    }
    if (fId === 'rogue-reliable-talent' || fLower === 'reliable talent') {
      addUniqueEntry(saveNotes, 'Reliable Talent: d20 rolls of 9 or lower count as 10 on proficient skills/tools', fName);
    }
    if (fId === 'rogue-elusive' || fLower === 'elusive') {
      addUniqueEntry(saveNotes, 'Elusive: No attack roll has Advantage against you unless Incapacitated', fName);
    }
    if (fId === 'rogue-assn-assassinate' || fLower === 'assassinate') {
      addUniqueEntry(saveNotes, 'Advantage on Initiative rolls', fName);
    }
    if (fId === 'rogue-thf-second-story' || fLower === 'second-story work') {
      addUniqueEntry(movementNotes, `Climb Speed ${effectiveSpeed} ft · Jump uses DEX`, fName);
    }
    if (fId === 'sorcerer-ab-psychic-defenses' || fLower === 'psychic defenses') {
      addUniqueEntry(resistances, 'Psychic', fName);
      addUniqueEntry(saveNotes, 'Advantage on saves vs. Charmed or Frightened', fName);
    }
    if (fId === 'warlock-eldritch-master' || fLower === 'eldritch master') {
      hasEldritchMaster = true;
    }
    if (fId === 'warlock-fey-beguiling-defenses' || fLower === 'beguiling defenses') {
      addUniqueEntry(immunities, 'Charmed', fName);
    }
    if (fId === 'warlock-cel-radiant-soul' || fLower === 'radiant soul') {
      addUniqueEntry(resistances, 'Radiant', fName);
    }
    if (fId === 'warlock-goo-thought-shield' || fLower === 'thought shield') {
      addUniqueEntry(resistances, 'Psychic', fName);
    }
    // Feature option passive senses & save notes (Warlock Invocations, Diviner Third Eye)
    if (f.chosenOptionIds?.length) {
      if (f.chosenOptionIds.includes('inv-eldritch-mind')) {
        addUniqueEntry(saveNotes, 'Advantage on CON saves to maintain Concentration', 'Eldritch Mind');
      }
      if (f.chosenOptionIds.includes('inv-devils-sight')) {
        addUniqueEntry(senses, "Devil's Sight 120 ft (see normally in Dim Light & magical/nonmagical Darkness)", "Devil's Sight");
      }
      if (f.chosenOptionIds.includes('inv-witch-sight')) {
        addUniqueEntry(senses, 'Truesight 30 ft', 'Witch Sight');
      }
      if (f.chosenOptionIds.includes('te-darkvision')) {
        addUniqueEntry(senses, 'Darkvision 120 ft', 'The Third Eye');
      }
    }
    if (fId === 'wizard-abj-spell-resistance' || fLower === 'spell resistance') {
      addUniqueEntry(resistances, 'Damage from Spells', fName);
      addUniqueEntry(saveNotes, 'Advantage on saving throws against spells', fName);
    }

    // Species / Feat passive defenses, senses, movement & combat buffs
    if (fId === 'feat-poisoner' || fLower === 'poisoner') {
      addUniqueEntry(ignoredResistances, 'Poison', fName);
    }
    if (fId === 'feat-boon-irresistible-offense' || fLower === 'boon of irresistible offense') {
      addUniqueEntry(ignoredResistances, 'Bludgeoning, Piercing & Slashing', fName);
    }
    if (fId === 'feat-boon-night-spirit' || fLower === 'boon of the night spirit') {
      addUniqueEntry(resistances, 'All except Psychic & Radiant (in Dim Light / Darkness)', fName);
    }
    if (fId.includes('dwarven-resilience') || fLower === 'dwarven resilience') {
      addUniqueEntry(resistances, 'Poison', fName);
      addUniqueEntry(saveNotes, 'Advantage on saves vs. Poisoned', fName);
    }
    if (fId.includes('celestial-resistance') || fLower === 'celestial resistance') {
      addUniqueEntry(resistances, 'Necrotic & Radiant', fName);
    }
    if (fId === 'feat-heavy-armor-master' || fLower === 'heavy armor master') {
      addUniqueEntry(
        damageReductions,
        `−${pb} Bludgeoning, Piercing & Slashing from attacks (Heavy Armor)`,
        fName,
      );
    }
    if (fId === 'feat-war-caster' || fLower === 'war caster') {
      addUniqueEntry(saveNotes, 'Advantage on CON saves to maintain Concentration', fName);
    }
    if (fId === 'feat-durable' || fLower === 'durable') {
      addUniqueEntry(saveNotes, 'Advantage on Death Saving Throws', fName);
    }
    if (fId === 'feat-mage-slayer' || fLower === 'mage slayer') {
      addUniqueEntry(saveNotes, 'Guarded Mind (1/SR): Auto-succeed failed INT, WIS, or CHA save', fName);
    }
    if (fId === 'feat-shield-master' || fLower === 'shield master') {
      addUniqueEntry(saveNotes, 'Interpose Shield (Reaction): 0 damage on successful DEX save', fName);
    }
    if (fLower === 'gnomish cunning') {
      addUniqueEntry(saveNotes, 'Advantage on INT, WIS & CHA saves', fName);
    }
    if (fLower === 'fey ancestry') {
      addUniqueEntry(saveNotes, 'Advantage on saves vs. Charmed', fName);
    }
    if (fLower === 'brave') {
      addUniqueEntry(saveNotes, 'Advantage on saves vs. Frightened', fName);
    }
    if (fId.includes('gol-powerful-build') || fLower === 'powerful build') {
      addUniqueEntry(saveNotes, 'Advantage on saves to end Grappled', fName);
      addUniqueEntry(movementNotes, 'Count as 1 size larger for carrying capacity', fName);
    }
    if (fId.includes('hlf-luck') || (fLower === 'luck' && f.source === 'species')) {
      addUniqueEntry(saveNotes, 'Halfling Luck: Reroll 1s on any D20 Test', fName);
    }
    if (fId.includes('hlf-nimbleness') || fLower === 'halfling nimbleness') {
      addUniqueEntry(movementNotes, 'Move through space of creatures 1 size larger', fName);
    }
    if (
      fId === 'feat-skulker' ||
      fLower === 'skulker' ||
      fId === 'feat-fs-blind-fighting' ||
      fLower === 'fighting style: blind fighting'
    ) {
      addUniqueEntry(senses, 'Blindsight 10 ft', fName);
    }
    if (fId === 'feat-boon-truesight' || fLower === 'boon of truesight') {
      addUniqueEntry(senses, 'Truesight 60 ft', fName);
    }
    if (fLower === 'darkvision') {
      const isDrowChosen = (c.features ?? []).some((cf) =>
        (cf.chosenOptionIds ?? []).includes('elf-drow'),
      );
      const m = (f.description ?? '').match(/(\d+)\s*(?:feet|ft)/i);
      const dist = isDrowChosen && f.sourceLabel === 'Elf' ? '120' : m ? m[1] : '60';
      addUniqueEntry(senses, `Darkvision ${dist} ft`, f.sourceLabel ?? fName);
    }
    if (fLower === 'stonecunning' || fLower.includes('tremorsense')) {
      addUniqueEntry(senses, 'Tremorsense 60 ft (Stone, PB/LR)', fName);
    }
    if (fId === 'feat-athlete' || fLower === 'athlete') {
      addUniqueEntry(
        movementNotes,
        `Climb Speed ${effectiveSpeed} ft · Stand from Prone with 5 ft · Running Jump after 5 ft`,
        fName,
      );
    }
    if (fId === 'feat-speedy' || fLower === 'speedy') {
      addUniqueEntry(
        movementNotes,
        'Dash ignores Difficult Terrain · Opportunity Attacks have Disadvantage against you',
        fName,
      );
    }
    if (fId === 'feat-grappler' || fLower === 'grappler') {
      addUniqueEntry(
        movementNotes,
        'Speed not halved when moving Grappled creature of your size or smaller · Advantage on attacks vs. Grappled target',
        fName,
      );
    }
    if (fId === 'feat-charger' || fLower === 'charger') {
      addUniqueEntry(movementNotes, '+10 ft Speed when taking the Dash action', fName);
    }

    // Combat buffs
    if (fId === 'feat-fs-archery' || fLower === 'fighting style: archery') {
      archeryBonus = Math.max(archeryBonus, 2);
    }
    if (fId === 'feat-fs-dueling' || fLower === 'fighting style: dueling') {
      duelingBonus = Math.max(duelingBonus, 2);
    }
    if (
      fId === 'feat-fs-thrown-weapon-fighting' ||
      fLower === 'fighting style: thrown weapon fighting'
    ) {
      thrownBonus = Math.max(thrownBonus, 2);
    }
    if (fId === 'feat-gwm' || fLower === 'great weapon master') {
      heavyWeaponMasteryBonus = Math.max(heavyWeaponMasteryBonus, pb);
    }
    if (
      !hasMartialArts &&
      (fId === 'feat-fs-unarmed-fighting' ||
        fLower === 'fighting style: unarmed fighting')
    ) {
      unarmedStrike = {
        dice: '1d6 (1d8 2H)',
        ability: 'str',
        damageType: 'bludgeoning',
        notes: 'Melee · 5 ft · Bludgeoning · Deal 1d4 Bludgeoning at start of turn to Grappled target',
        source: fName,
      };
    } else if (
      !hasMartialArts &&
      unarmedStrike.dice === '1' &&
      (fId === 'feat-tavern-brawler' ||
        fId === 'bg-f-sailor' ||
        f.sourceRef?.endsWith(':bg-f-sailor') ||
        fLower === 'tavern brawler' ||
        fLower === 'origin feat: tavern brawler' ||
        (f.chosenOptionIds ?? []).includes('hum-of-tavern-brawler'))
    ) {
      unarmedStrike = {
        dice: '1d4',
        ability: 'str',
        damageType: 'bludgeoning',
        notes: 'Melee · 5 ft · Bludgeoning · Reroll damage 1s · Push 5 ft on hit (1/turn)',
        source: fName,
      };
    }
  }

  // Upgrade Unarmed Strike if character has Monk's Martial Arts or Dance Bard's Dazzling Footwork
  if (hasMartialArts || hasDazzlingFootwork || c.classId === 'monk') {
    const isDanceBardOnly = hasDazzlingFootwork && !hasMartialArts && c.classId !== 'monk';
    const maSides = isDanceBardOnly
      ? c.level >= 15
        ? 12
        : c.level >= 10
        ? 10
        : c.level >= 5
        ? 8
        : 6
      : c.level >= 17
      ? 12
      : c.level >= 11
      ? 10
      : c.level >= 5
      ? 8
      : 6;
    const bestAb: AbilityKey = eff.dex >= eff.str ? 'dex' : 'str';
    const dmgType = hasEmpoweredStrikes ? 'bludgeoning / force' : 'bludgeoning';
    const elemNote = hasElementalAttunement
      ? ` · Elemental Strikes: 15 ft reach, ${activeElementalType || 'Acid/Cold/Fire/Lightning/Thunder'} dmg & 10 ft push/pull (DC ${8 + pb + abilityMod(eff.wis)} STR)`
      : '';
    unarmedStrike = {
      dice: `1d${maSides}`,
      ability: bestAb,
      damageType: dmgType,
      notes: `Melee · 5 ft · ${bestAb.toUpperCase()} for Attack, Damage, Grapple & Shove (DC ${8 + pb + abilityMod(eff[bestAb])})${hasEmpoweredStrikes ? ' · Deal Force or Bludgeoning damage' : ''}${elemNote}`,
      source: isDanceBardOnly ? 'Dazzling Footwork' : 'Martial Arts',
    };
  }

  // Compute Passive Perception using effectiveSkills['perception'] and updated skill bonuses
  const passive =
    10 +
    skillBonus(eff, effectiveSkills['perception'] ?? 'none', 'wis', pb) +
    (b.skills?.['perception'] ?? 0) +
    (b.passivePerception ?? 0);

  // Compute Effective AC (applying Unarmored Defense automatically when character AC is at default 10)
  const baseAc = (c.ac ?? 10) === 10 ? Math.max(10, unarmoredAcCandidate) : (c.ac ?? 10);
  const effectiveAc = baseAc + (b.ac ?? 0);

  // Derive Special & Class Resources (Focus Points, Rage, Sorcery Points, Bardic Inspiration, Channel Divinity, Lay On Hands, Superiority Dice, Psionic Dice, etc.)
  const specialResources: DerivedSpecialResource[] = [];
  const formulaCtx = { pb, level: c.level, abilities: eff };
  const maSides = c.level >= 17 ? 12 : c.level >= 11 ? 10 : c.level >= 5 ? 8 : 6;
  const bardSides = c.level >= 15 ? 12 : c.level >= 10 ? 10 : c.level >= 5 ? 8 : 6;
  const supSides = c.level >= 18 ? 12 : c.level >= 10 ? 10 : 8;
  const psiSides = c.level >= 17 ? 12 : c.level >= 11 ? 10 : c.level >= 5 ? 8 : 6;
  const rageDmg = c.level >= 16 ? 4 : c.level >= 9 ? 3 : 2;

  const SPECIAL_RESOURCE_META: Record<
    string,
    {
      name: string;
      dieBadge?: string;
      rechargeNote?: string;
      isPool?: boolean;
      isPrimary?: boolean;
      overrideReset?: ResetType;
    }
  > = {
    'monk-focus': {
      name: 'Focus Points',
      dieBadge: `1d${maSides} Martial Arts · DC ${8 + pb + abilityMod(eff.wis)}`,
      rechargeNote: 'Short or Long Rest',
      isPrimary: true,
    },
    'monk-uncanny-metabolism': {
      name: 'Uncanny Metabolism',
      dieBadge: `Restore Focus + 1d${maSides}+${c.level} HP`,
      rechargeNote: '1 / Long Rest (On Initiative)',
    },
    'monk-oh-wholeness': {
      name: 'Wholeness of Body',
      dieBadge: `1d${maSides}${formatMod(abilityMod(eff.wis))} HP`,
      rechargeNote: 'Long Rest',
    },
    'barb-rage': {
      name: 'Rage',
      dieBadge: `+${rageDmg} Rage Dmg`,
      rechargeNote: '1 on Short Rest · All on Long Rest',
      isPrimary: true,
    },
    'barb-zea-warrior-gods': {
      name: 'Warrior of the Gods (Healing Dice)',
      dieBadge: 'd12s',
      rechargeNote: 'Long Rest',
    },
    'bard-inspiration': {
      name: 'Bardic Inspiration',
      dieBadge: `1d${bardSides}`,
      rechargeNote: c.level >= 5 ? 'Short or Long Rest (Font of Inspiration)' : 'Long Rest',
      overrideReset: c.level >= 5 ? 'short' : 'long',
      isPrimary: true,
    },
    'cleric-channel-divinity': {
      name: 'Channel Divinity',
      dieBadge: `DC ${8 + pb + abilityMod(eff.wis)}`,
      rechargeNote: '1 on Short Rest · All on Long Rest',
      isPrimary: true,
    },
    'cleric-light-warding-flare': {
      name: 'Warding Flare',
      rechargeNote: c.level >= 6 ? 'Short or Long Rest (Improved)' : 'Long Rest',
      overrideReset: c.level >= 6 ? 'short' : 'long',
    },
    'cleric-war-priest': {
      name: 'War Priest (Bonus Attack)',
      rechargeNote: 'Short or Long Rest',
    },
    'druid-wild-shape': {
      name: 'Wild Shape',
      rechargeNote: '1 on Short Rest · All on Long Rest',
      isPrimary: true,
    },
    'druid-stars-form': {
      name: 'Starry Form (Free Uses)',
      rechargeNote: 'Long Rest',
    },
    'druid-stars-omen': {
      name: 'Cosmic Omen',
      dieBadge: '1d6 Weal/Woe',
      rechargeNote: 'Long Rest',
    },
    'fighter-second-wind': {
      name: 'Second Wind',
      dieBadge: `1d10+${c.level} HP`,
      rechargeNote: '1 on Short Rest · All on Long Rest',
      isPrimary: true,
    },
    'fighter-action-surge': {
      name: 'Action Surge',
      rechargeNote: 'Short or Long Rest',
      isPrimary: true,
    },
    'fighter-indomitable': {
      name: 'Indomitable',
      dieBadge: `+${c.level} Save Reroll`,
      rechargeNote: 'Long Rest',
      isPrimary: true,
    },
    'fighter-bm-combat-superiority': {
      name: 'Superiority Dice',
      dieBadge: `1d${supSides} · DC ${8 + pb + Math.max(abilityMod(eff.str), abilityMod(eff.dex))}`,
      rechargeNote: 'Short or Long Rest',
      isPrimary: true,
    },
    'fighter-psi-power': {
      name: 'Psionic Energy Dice',
      dieBadge: `1d${psiSides} · DC ${8 + pb + abilityMod(eff.int)}`,
      rechargeNote: '1 on Short Rest · All on Long Rest',
      isPrimary: true,
    },
    'paladin-lay-on-hands': {
      name: 'Lay On Hands Pool',
      dieBadge: 'HP Pool',
      rechargeNote: 'Long Rest',
      isPool: true,
      isPrimary: true,
    },
    'paladin-channel-divinity': {
      name: 'Channel Divinity',
      dieBadge: `DC ${8 + pb + abilityMod(eff.cha)}`,
      rechargeNote: '1 on Short Rest · All on Long Rest',
      isPrimary: true,
    },
    'ranger-favored-enemy': {
      name: "Favored Enemy (Free Hunter's Mark)",
      rechargeNote: 'Long Rest',
      isPrimary: true,
    },
    'ranger-tireless': {
      name: 'Tireless (Temp HP)',
      dieBadge: `1d8+${ Math.max(1, abilityMod(eff.wis)) } Temp HP`,
      rechargeNote: 'Long Rest',
    },
    'ranger-natures-veil': {
      name: "Nature's Veil (Invisible)",
      rechargeNote: 'Long Rest',
    },
    'rogue-sk-psionic-power': {
      name: 'Psionic Energy Dice',
      dieBadge: `1d${psiSides}`,
      rechargeNote: '1 on Short Rest · All on Long Rest',
      isPrimary: true,
    },
    'rogue-stroke-of-luck': {
      name: 'Stroke of Luck (Auto 20)',
      rechargeNote: 'Short or Long Rest',
      isPrimary: true,
    },
    'sorcerer-font-of-magic': {
      name: 'Sorcery Points',
      rechargeNote: 'Long Rest (+Sorcerous Restoration on SR)',
      isPrimary: true,
    },
    'sorcerer-innate': {
      name: 'Innate Sorcery',
      dieBadge: '+1 DC & Spell Atk Adv',
      rechargeNote: 'Long Rest (or 2 SP)',
      isPrimary: true,
    },
    'sorcerer-restoration': {
      name: 'Sorcerous Restoration',
      dieBadge: `+${Math.floor(c.level / 2)} SP on SR`,
      rechargeNote: '1 / Long Rest',
    },
    'warlock-magical-cunning': {
      name: 'Magical Cunning',
      dieBadge: hasEldritchMaster
        ? `All ${pact?.count ?? 4} Pact Slots (Eldritch Master)`
        : `+${Math.ceil((pact?.count ?? 2) / 2)} Pact Slots`,
      rechargeNote: '1 / Long Rest',
      isPrimary: true,
    },
    'warlock-cel-healing-light': {
      name: 'Healing Light Pool',
      dieBadge: 'd6s',
      rechargeNote: 'Long Rest',
      isPrimary: true,
    },
    'wizard-arcane-recovery': {
      name: 'Arcane Recovery',
      dieBadge: `${Math.ceil(c.level / 2)} Slot Levels`,
      rechargeNote: '1 / Long Rest (On Short Rest)',
      isPrimary: true,
    },
    'wizard-div-portent': {
      name: 'Portent Dice',
      dieBadge: 'd20s',
      rechargeNote: 'Long Rest',
      isPrimary: true,
    },
  };

  // 1. Evaluate Unique Class Resources defined on ClassEntry.resources (custom or homebrew classes)
  const fullCls = cls as ClassEntry | undefined;
  for (const res of fullCls?.resources ?? []) {
    const maxVal = evalClassResourceMax(res, formulaCtx);
    if (maxVal <= 0) continue;
    const used = Math.max(0, Math.min(maxVal, c.classResourcesUsed?.[res.id] ?? 0));
    const remaining = Math.max(0, maxVal - used);
    let rechargeNote = '';
    if (res.reset === 'short') {
      rechargeNote = res.rechargeFormula && res.rechargeFormula !== 'all'
        ? `${res.rechargeFormula} on Short Rest · All on Long Rest`
        : 'Short or Long Rest';
    } else if (res.reset === 'long') {
      rechargeNote = res.rechargeFormula && res.rechargeFormula.trim()
        ? `${res.rechargeFormula} on Short Rest · All on Long Rest`
        : 'Long Rest';
    } else if (res.reset === 'dawn') {
      rechargeNote = 'Dawn';
    }
    specialResources.push({
      id: res.id,
      kind: 'class-resource',
      classResourceId: res.id,
      name: res.name,
      featureName: res.description || `${fullCls?.name ?? 'Class'} Unique Resource`,
      max: maxVal,
      used,
      remaining,
      reset: res.reset,
      rechargeNote: rechargeNote || undefined,
      dieBadge: res.dieLabel || undefined,
      isPool: maxVal > 12,
      isPrimaryClassResource: true,
      sourceLabel: fullCls?.name ?? 'Class',
    });
  }

  // 2. Evaluate Feature-backed Special Resources (Focus Points, Rage, Sorcery Points, Lay On Hands, etc.)
  for (const f of c.features ?? []) {
    const effFeatLvl = f.source === 'class' ? c.level : Math.max(1, c.level);
    if ((f.level ?? 1) > effFeatLvl) continue;
    const refId = f.sourceRef ? f.sourceRef.split(':')[2] : undefined;
    const fid = refId || f.id;
    const maxUses = evalFeatureMaxUses(f, formulaCtx);
    if (maxUses <= 0) continue;

    const meta = SPECIAL_RESOURCE_META[fid];
    const used = Math.max(0, Math.min(maxUses, f.used ?? 0));
    const remaining = Math.max(0, maxUses - used);
    const effectiveReset: ResetType = meta?.overrideReset ?? f.reset ?? 'long';

    let rechargeNote = meta?.rechargeNote;
    if (!rechargeNote) {
      if (effectiveReset === 'short') rechargeNote = 'Short or Long Rest';
      else if (effectiveReset === 'long' && f.rechargeFormula === '1') {
        rechargeNote = '1 on Short Rest · All on Long Rest';
      } else if (effectiveReset === 'long') rechargeNote = 'Long Rest';
      else if (effectiveReset === 'dawn') rechargeNote = 'Dawn';
    }

    specialResources.push({
      id: f.id,
      kind: 'feature',
      featureId: f.id,
      name: meta?.name ?? f.name,
      featureName: f.name,
      max: maxUses,
      used,
      remaining,
      reset: effectiveReset,
      rechargeNote,
      dieBadge: meta?.dieBadge,
      isPool: meta?.isPool ?? maxUses > 12,
      isPrimaryClassResource: meta?.isPrimary ?? (f.source === 'class' || f.source === 'custom'),
      sourceLabel: f.sourceLabel ?? (f.source === 'feat' ? 'Feat' : f.source === 'species' ? 'Species' : 'Special'),
    });
  }

  // =========================================================================
  // Custom Stats & Custom Dice (class-defined + character-defined + grants)
  // =========================================================================
  const DIE_STEPS = [4, 6, 8, 10, 12, 20];
  const parseDiceExpr = (expr?: string): { count: number; sides: number } => {
    const m = (expr ?? '1d6').trim().match(/^(\d*)\s*d\s*(\d+)$/i);
    if (!m) return { count: 1, sides: 6 };
    return {
      count: Math.max(1, parseInt(m[1] || '1', 10)),
      sides: Math.max(2, parseInt(m[2] || '6', 10)),
    };
  };

  const skillBonusByKey = new Map<string, number>();
  for (const sk of SKILLS) {
    const effLvl = effectiveSkills[sk.id] ?? 'none';
    const val =
      skillBonus(eff, effLvl, sk.ability, pb) +
      (b.skills?.[sk.id] ?? 0) -
      c.exhaustion * 2;
    skillBonusByKey.set(sk.id.toLowerCase(), val);
    skillBonusByKey.set(sk.id.replace(/[^a-z0-9]/gi, '').toLowerCase(), val);
    skillBonusByKey.set(sk.name.toLowerCase(), val);
  }

  const evalCustomStatExpr = (formula?: string): number => {
    if (!formula || !formula.trim()) return 0;
    const lvl = Math.max(0, c.level);
    let expr = formula.trim();
    // Replace SKILL:<id> tokens first (supports kebab-case or camelCase skill IDs)
    expr = expr.replace(/\bSKILL:([a-z0-9_-]+)\b/gi, (_, rawSkill: string) => {
      const k = rawSkill.toLowerCase();
      const val =
        skillBonusByKey.get(k) ??
        skillBonusByKey.get(k.replace(/[^a-z0-9]/gi, '')) ??
        0;
      return `(${val})`;
    });
    const vars: Record<string, number> = {
      HALF_LEVEL_UP: Math.ceil(lvl / 2),
      HALF_LEVEL: Math.floor(lvl / 2),
      LEVEL: lvl,
      PB: pb,
      STR_SCORE: eff.str,
      DEX_SCORE: eff.dex,
      CON_SCORE: eff.con,
      INT_SCORE: eff.int,
      WIS_SCORE: eff.wis,
      CHA_SCORE: eff.cha,
      STR: abilityMod(eff.str),
      DEX: abilityMod(eff.dex),
      CON: abilityMod(eff.con),
      INT: abilityMod(eff.int),
      WIS: abilityMod(eff.wis),
      CHA: abilityMod(eff.cha),
    };
    const keys = Object.keys(vars).sort((a, b) => b.length - a.length);
    for (const k of keys) {
      expr = expr.replace(new RegExp(`\\b${k}\\b`, 'gi'), `(${vars[k]})`);
    }
    if (!/^[0-9+\-*/().\s]+$/.test(expr)) return 0;
    try {
      const result = Function(`"use strict"; return (${expr});`)();
      return typeof result === 'number' && Number.isFinite(result) ? Math.floor(result) : 0;
    } catch {
      return 0;
    }
  };

  const clsTrackers: Array<{ def: CustomTrackerDef; source: 'class' | 'character' }> = (
    cls && 'customTrackers' in cls && Array.isArray((cls as ClassEntry).customTrackers)
      ? (cls as ClassEntry).customTrackers!
      : []
  )
    .filter((t) => (t.minLevel ?? 1) <= c.level)
    .map((def) => ({ def, source: 'class' as const }));

  const charTrackers: Array<{ def: CustomTrackerDef; source: 'class' | 'character' }> = (
    c.customTrackers ?? []
  ).map((def) => ({ def, source: 'character' as const }));

  const customTrackers: DerivedCustomTracker[] = [];
  for (const { def, source } of [...clsTrackers, ...charTrackers]) {
    const nameKey = def.name.trim().toLowerCase();
    if (def.kind === 'stat') {
      const baseVal = evalCustomStatExpr(def.formula);
      const breakdown: string[] = [];
      if (def.formula?.trim()) breakdown.push(`Formula (${def.formula.trim()}): ${baseVal}`);
      let total = baseVal;
      for (const bonus of resolved.customStatBonuses) {
        if (bonus.statName.trim().toLowerCase() === nameKey) {
          total += bonus.value;
          breakdown.push(`${bonus.value >= 0 ? '+' : ''}${bonus.value} (${bonus.sourceName})`);
        }
      }
      const style = def.displayStyle ?? 'mod';
      const displayValue =
        style === 'dc' ? `DC ${total}` : style === 'plain' ? `${total}` : formatMod(total);
      customTrackers.push({
        id: def.id,
        name: def.name,
        kind: 'stat',
        source,
        description: def.description,
        value: total,
        displayValue,
        formula: def.formula,
        displayStyle: style,
        breakdown,
      });
    } else {
      let baseExpr = def.baseDice?.trim() || '1d6';
      const breakdown: string[] = [];
      if (def.diceByLevel && def.diceByLevel.length > 0) {
        const sortedTiers = [...def.diceByLevel].sort((a, b) => a.level - b.level);
        for (const tier of sortedTiers) {
          if (tier.level <= c.level && tier.dice?.trim()) {
            baseExpr = tier.dice.trim();
          }
        }
        breakdown.push(`Level ${c.level} tier: ${baseExpr}`);
      } else {
        breakdown.push(`Base: ${baseExpr}`);
      }
      let { count, sides } = parseDiceExpr(baseExpr);
      for (const up of resolved.customDiceUpgrades) {
        if (up.diceName.trim().toLowerCase() !== nameKey) continue;
        if (up.mode === 'set' && up.dice?.trim()) {
          const parsed = parseDiceExpr(up.dice);
          count = parsed.count;
          sides = parsed.sides;
          breakdown.push(`Set to ${count}d${sides} (${up.sourceName})`);
        } else if (up.mode === 'step-size') {
          const steps = up.amount ?? 1;
          const curIdx = DIE_STEPS.indexOf(sides);
          if (curIdx >= 0) {
            sides = DIE_STEPS[Math.max(0, Math.min(DIE_STEPS.length - 1, curIdx + steps))];
          } else {
            sides = Math.max(4, sides + steps * 2);
          }
          breakdown.push(`Die size ${steps >= 0 ? `+${steps}` : steps} step → d${sides} (${up.sourceName})`);
        } else if (up.mode === 'add-count') {
          const add = up.amount ?? 1;
          count = Math.max(1, count + add);
          breakdown.push(`${add >= 0 ? `+${add}` : add} di${Math.abs(add) === 1 ? 'e' : 'ce'} → ${count}d${sides} (${up.sourceName})`);
        }
      }
      customTrackers.push({
        id: def.id,
        name: def.name,
        kind: 'dice',
        source,
        description: def.description,
        displayValue: `${count}d${sides}`,
        breakdown,
      });
    }
  }

  return {
    pb,
    hpMax: max,
    hitDie: resolveClassHitDie(cls, c.level, c.hitDieOverride) ?? 8,
    hitDiceTotal: Math.max(1, c.level),
    hitDiceRemaining: Math.max(0, Math.max(1, c.level) - c.hitDiceUsed),
    initiative: initiative(eff) + (b.initiative ?? 0),
    spellSlots: slots,
    pactSlots: pact,
    cantripTier: cantripScalingTier(c.level),
    exhaustionPenalty: c.exhaustion * 2,
    passivePerception: passive,
    spellSaveDcByAbility,
    spellAttackByAbility,
    effectiveAbilities: eff,
    effectiveProficientSaves,
    effectiveSkills,
    skillSources,
    specialResources,
    customTrackers,
    effectiveSpeed,
    effectiveAc,
    maxConcentrations: 1 + (b.maxConcentrations ?? 0),
    effectiveBonuses: b,
    grantContributions: resolved.contributions,
    grantedActions: resolved.actions,
    grantedSpells: resolved.spells,
    defenses: {
      resistances,
      immunities,
      vulnerabilities,
      ignoredResistances,
      damageReductions,
      saveNotes,
      senses,
      movementNotes,
    },
    combatBuffs: {
      archeryBonus,
      duelingBonus,
      thrownBonus,
      heavyWeaponMasteryBonus,
      unarmedStrike,
      activeMasteries,
    },
  };
};

// =====================================================================
// Grant Source Hover Resolver (extracts the exact sub-feature / clause
// that granted or modified a spell, action, or combat buff)
// =====================================================================

const GRANT_ID_TO_CLAUSE_TITLE: Record<string, string> = {
  'g-tk-mh': 'Minor Telekinesis',
  'g-tk-shove': 'Telekinetic Shove',
  'g-ft-ms': 'Fey Magic',
  'g-ft-sp': 'Fey Magic',
  'g-st-inv': 'Shadow Magic',
  'g-st-sp': 'Shadow Magic',
  'g-tp-dt': 'Detect Thoughts',
  'g-mi-c1': 'Two Cantrips',
  'g-mi-c2': 'Two Cantrips',
  'g-mi-l1': 'Level 1 Spell',
  'g-acolyte-c1': 'Two Cantrips',
  'g-acolyte-c2': 'Two Cantrips',
  'g-acolyte-l1': 'Level 1 Spell',
  'g-guide-c1': 'Two Cantrips',
  'g-guide-c2': 'Two Cantrips',
  'g-guide-l1': 'Level 1 Spell',
  'g-sage-c1': 'Two Cantrips',
  'g-sage-c2': 'Two Cantrips',
  'g-sage-l1': 'Level 1 Spell',
  'g-hum-mic-c1': 'Two Cantrips',
  'g-hum-mic-c2': 'Two Cantrips',
  'g-hum-mic-l1': 'Level 1 Spell',
  'g-hum-mid-c1': 'Two Cantrips',
  'g-hum-mid-c2': 'Two Cantrips',
  'g-hum-mid-l1': 'Level 1 Spell',
  'g-hum-miw-c1': 'Two Cantrips',
  'g-hum-miw-c2': 'Two Cantrips',
  'g-hum-miw-l1': 'Level 1 Spell',
  'g-rc-1': 'Ritual Spells',
  'g-rc-2': 'Ritual Spells',
  'g-rc-3': 'Ritual Spells',
  'g-rc-4': 'Ritual Spells',
  'g-rc-5': 'Ritual Spells',
  'g-rc-6': 'Ritual Spells',
  'g-rc-quick-ritual': 'Quick Ritual',
  'g-healer-battle-medic': 'Battle Medic',
  'g-hermit-battle-medic': 'Battle Medic',
  'g-hum-healer-act': 'Battle Medic',
  'g-charger-act': 'Charge Attack',
  'g-chef-treat': 'Bolstering Treats',
  'g-dd-parry': 'Parry',
  'g-dw-bonus-atk': 'Enhanced Dual Wielding',
  'g-durable-recovery': 'Speedy Recovery',
  'g-gwm-hew': 'Hew',
  'g-il-perf': 'Bolstering Performance',
  'g-km-study': 'Quick Study',
  'g-ms-guarded-mind': 'Guarded Mind',
  'g-mc-veer': 'Veer',
  'g-obs-search': 'Quick Search',
  'g-poisoner-apply': 'Brew Poison',
  'g-pam-pole-strike': 'Pole Strike',
  'g-pam-reactive-strike': 'Reactive Strike',
  'g-sentinel-guardian': 'Guardian',
  'g-sm-bash': 'Shield Bash',
  'g-sm-interpose': 'Interpose Shield',
  'g-wc-reactive-spell': 'Reactive Spell',
  'g-bcp-aim': 'Peerless Aim',
  'g-bdt-blink': 'Blink Steps',
  'g-ber-redirect': 'Energy Redirection',
  'g-bfate-improve': 'Improve Fate',
  'g-brec-last-stand': 'Last Stand',
  'g-brec-vitality': 'Recover Vitality',
  'g-bspd-escape': 'Escape Artist',
  'g-bns-merge': 'Merge with Shadows',
};

export interface GrantSourceHoverQuery {
  character: Character;
  library?: Library;
  sourceKind?: 'feature' | 'item' | 'class';
  sourceId?: string;
  sourceName?: string;
  grantId?: string;
  entryName: string;
  entryKind?: 'spell' | 'action' | 'buff';
  spellLevel?: number;
}

export interface GrantSourceHoverInfo {
  sourceName: string;
  sourceCategoryLabel: string;
  subFeatureTitle?: string;
  subFeatureText?: string;
  fullDescription: string;
  popoverTitle: string;
  popoverSubtitle: string;
  popoverDescription: string;
}

const parseFeatureBullets = (description: string): Array<{ title: string; body: string }> => {
  const bullets: Array<{ title: string; body: string }> = [];
  for (const rawLine of (description ?? '').split('\n')) {
    const line = rawLine.trim();
    const m = line.match(/^(?:[•\-*]\s*)?\*{1,2}([^*:]+?):?\*{1,2}:?\s*(.+)$/);
    if (m) {
      bullets.push({
        title: m[1].trim().replace(/:$/, ''),
        body: m[2].trim(),
      });
    }
  }
  return bullets;
};

export const resolveGrantSourceHoverInfo = (
  q: GrantSourceHoverQuery,
): GrantSourceHoverInfo | null => {
  const {
    character: c,
    library,
    sourceKind,
    sourceId,
    sourceName,
    grantId,
    entryName,
    entryKind = 'spell',
    spellLevel,
  } = q;

  const entryLower = (entryName ?? '').trim().toLowerCase();
  const srcNameLower = (sourceName ?? '').trim().toLowerCase();
  const strippedSrcNameLower = srcNameLower.replace(/^origin\s+feat:\s*/i, '').trim();

  // 1. If source is an Inventory Item
  if (sourceKind === 'item') {
    const item =
      (c.inventory ?? []).find(
        (it) =>
          (sourceId && it.id === sourceId) ||
          (srcNameLower && it.name.trim().toLowerCase() === srcNameLower),
      ) ??
      (library?.items ?? []).find(
        (it) =>
          (sourceId && it.id === sourceId) ||
          (srcNameLower && it.name.trim().toLowerCase() === srcNameLower),
      );
    if (!item) return null;
    const itemDesc = item.description || item.notes || `Granted by ${item.name}.`;
    return {
      sourceName: item.name,
      sourceCategoryLabel: item.attunable ? 'Magic Item (Attunable)' : 'Equipment / Item',
      fullDescription: itemDesc,
      popoverTitle: item.name,
      popoverSubtitle: item.attunable ? 'Magic Item · Granting Source' : 'Item · Granting Source',
      popoverDescription: itemDesc,
    };
  }

  // 2. If source is Class Spellcasting
  if (sourceKind === 'class') {
    const cls = (library?.classes ?? []).find(
      (cl) =>
        (sourceId && cl.id === sourceId) ||
        cl.id === c.classId ||
        (srcNameLower && cl.name.trim().toLowerCase() === srcNameLower),
    );
    const scFeat =
      (c.features ?? []).find(
        (f) => f.source === 'class' && /spellcasting|pact magic/i.test(f.name),
      ) ??
      (cls?.features ?? []).find((f) => /spellcasting|pact magic/i.test(f.name));
    const desc =
      scFeat?.description ??
      `Prepared or known through your ${cls?.name ?? sourceName ?? 'Class'} spellcasting feature.`;
    const name = scFeat ? `${cls?.name ?? sourceName ?? 'Class'}: ${scFeat.name}` : (cls?.name ?? sourceName ?? 'Class');
    return {
      sourceName: cls?.name ?? sourceName ?? 'Class',
      sourceCategoryLabel: 'Class Spellcasting',
      subFeatureTitle: scFeat?.name,
      subFeatureText: scFeat?.description,
      fullDescription: desc,
      popoverTitle: name,
      popoverSubtitle: 'Class Spellcasting Feature',
      popoverDescription: desc,
    };
  }

  // 3. Locate the CharacterFeature (on character first, then canonical seed/library feature for full bullet text)
  const charFeat: CharacterFeature | undefined = (c.features ?? []).find(
    (f) =>
      (sourceId && f.id === sourceId) ||
      (srcNameLower &&
        (f.name.trim().toLowerCase() === srcNameLower ||
          f.name.trim().toLowerCase() === strippedSrcNameLower)),
  );

  const seedOrLibFeat: CharacterFeature | undefined =
    SEED_FEATS_2024.find(
      (sf) =>
        (charFeat &&
          (sf.id === charFeat.id ||
            sf.name.trim().toLowerCase() === charFeat.name.trim().toLowerCase() ||
            sf.name.trim().toLowerCase() ===
              charFeat.name.replace(/^origin\s+feat:\s*/i, '').trim().toLowerCase())) ||
        (sourceId && sf.id === sourceId) ||
        (strippedSrcNameLower && sf.name.trim().toLowerCase() === strippedSrcNameLower),
    ) ??
    (library?.features ?? []).find(
      (sf) =>
        (charFeat &&
          (sf.id === charFeat.id ||
            (sf.name ?? '').trim().toLowerCase() === charFeat.name.trim().toLowerCase())) ||
        (sourceId && sf.id === sourceId) ||
        (strippedSrcNameLower && (sf.name ?? '').trim().toLowerCase() === strippedSrcNameLower),
    );

  // Also check species/background/class features in library if not on character
  let fallbackLibFeat: CharacterFeature | undefined;
  if (!charFeat && !seedOrLibFeat && library) {
    for (const sp of library.species ?? []) {
      const found = (sp.features ?? []).find(
        (f) =>
          (sourceId && f.id === sourceId) ||
          (srcNameLower && f.name.trim().toLowerCase() === srcNameLower),
      );
      if (found) {
        fallbackLibFeat = found;
        break;
      }
    }
    if (!fallbackLibFeat) {
      for (const bg of library.backgrounds ?? []) {
        const found = (bg.features ?? []).find(
          (f) =>
            (sourceId && f.id === sourceId) ||
            (srcNameLower && f.name.trim().toLowerCase() === srcNameLower),
        );
        if (found) {
          fallbackLibFeat = found;
          break;
        }
      }
    }
  }

  const feat = charFeat ?? seedOrLibFeat ?? fallbackLibFeat;
  if (!feat) return null;

  // Prefer the seed/library description if it has richer bullet clauses
  const fullDescription =
    seedOrLibFeat?.description && seedOrLibFeat.description.length >= (feat.description?.length ?? 0)
      ? seedOrLibFeat.description
      : feat.description || '';

  const options: FeatureOption[] = feat.options ?? seedOrLibFeat?.options ?? [];
  const chosenIds = new Set(feat.chosenOptionIds ?? []);

  const resolvedSourceName = feat.name;
  const sourceCategoryLabel =
    feat.sourceLabel ??
    seedOrLibFeat?.sourceLabel ??
    (feat.source === 'feat'
      ? 'Feat'
      : feat.source === 'species'
      ? 'Species Trait'
      : feat.source === 'background'
      ? 'Background Feature'
      : 'Feature');

  let subFeatureTitle: string | undefined;
  let subFeatureText: string | undefined;

  // Step A: Check if a chosen FeatureOption (or any option with this grantId/spell/action) granted it
  if (options.length > 0) {
    const candidateOptions = [
      ...options.filter((o) => chosenIds.has(o.id)),
      ...options.filter((o) => !chosenIds.has(o.id)),
    ];
    for (const opt of candidateOptions) {
      const hasMatchingGrant = (opt.grants ?? []).some((og) => {
        if (grantId && og.id === grantId) return true;
        if (og.kind === 'inline-action' && og.action.name.trim().toLowerCase() === entryLower) {
          return true;
        }
        if (
          og.kind === 'spell' &&
          (og.librarySpellId.toLowerCase() === entryLower ||
            og.librarySpellId.replace(/-/g, ' ').toLowerCase() === entryLower)
        ) {
          return true;
        }
        return false;
      });
      const mentionsInChosenDesc =
        chosenIds.has(opt.id) &&
        entryLower.length >= 3 &&
        opt.description.toLowerCase().includes(entryLower);

      if (hasMatchingGrant || mentionsInChosenDesc) {
        subFeatureTitle = opt.name;
        subFeatureText = opt.description;
        break;
      }
    }
  }

  // Step B: Parse bullet clauses (`• *Sub-Feature:* ...`) from the feature description
  const bullets = parseFeatureBullets(fullDescription);
  const nonAsiBullets = bullets.filter(
    (b) => !/^ability\s+score\s+increase$/i.test(b.title.trim()),
  );

  if (!subFeatureTitle && bullets.length > 0) {
    const mappedClauseTitle = grantId ? GRANT_ID_TO_CLAUSE_TITLE[grantId] : undefined;

    // B1: Match by explicit grantId -> clause title mapping
    if (mappedClauseTitle) {
      const found = bullets.find(
        (b) => b.title.toLowerCase() === mappedClauseTitle.toLowerCase(),
      );
      if (found) {
        subFeatureTitle = found.title;
        subFeatureText = found.body;
      }
    }

    // B2: Match where bullet title is contained in entryName or vice versa (e.g. "Telekinetic Shove", "Pole Strike", "Detect Thoughts")
    if (!subFeatureTitle && entryLower) {
      const cleanEntry = entryLower.replace(/\s*\(.*?\)\s*/g, '').trim();
      const found = nonAsiBullets.find((b) => {
        const tLower = b.title.toLowerCase();
        return (
          tLower === entryLower ||
          tLower === cleanEntry ||
          (tLower.length >= 4 && entryLower.includes(tLower)) ||
          (cleanEntry.length >= 4 && tLower.includes(cleanEntry))
        );
      });
      if (found) {
        subFeatureTitle = found.title;
        subFeatureText = found.body;
      }
    }

    // B3: Match where bullet body explicitly mentions the spell/action name (e.g. "*Mage Hand*" inside Minor Telekinesis, "*Misty Step*" inside Fey Magic)
    if (!subFeatureTitle && entryLower.length >= 3) {
      const cleanEntry = entryLower.replace(/\s*\(.*?\)\s*/g, '').trim();
      const found = nonAsiBullets.find(
        (b) =>
          b.body.toLowerCase().includes(entryLower) ||
          (cleanEntry.length >= 4 && b.body.toLowerCase().includes(cleanEntry)),
      );
      if (found) {
        subFeatureTitle = found.title;
        subFeatureText = found.body;
      }
    }

    // B4: For chosen spells (like Magic Initiate cantrips vs Level 1 spell, Fey Touched chosen L1 spell, Shadow Touched chosen L1 spell, Ritual Caster ritual spells)
    if (!subFeatureTitle && entryKind === 'spell') {
      if (spellLevel === 0) {
        const cantripBullet = nonAsiBullets.find(
          (b) => /cantrip/i.test(b.title) || /cantrip/i.test(b.body),
        );
        if (cantripBullet) {
          subFeatureTitle = cantripBullet.title;
          subFeatureText = cantripBullet.body;
        }
      } else if (spellLevel !== undefined && spellLevel >= 1) {
        const lvlSpellBullet = nonAsiBullets.find(
          (b) =>
            !/spell\s+change|quick\s+ritual/i.test(b.title) &&
            (/level\s+1\s+spell|fey\s+magic|shadow\s+magic|ritual\s+spells/i.test(b.title) ||
              /level\s+1\s+spell|prepared/i.test(b.body)),
        );
        if (lvlSpellBullet) {
          subFeatureTitle = lvlSpellBullet.title;
          subFeatureText = lvlSpellBullet.body;
        }
      }
    }

    // B5: If the feat only has a single non-ASI bullet (e.g. Fey Magic on Fey Touched, Shadow Magic on Shadow Touched), use it!
    if (!subFeatureTitle && nonAsiBullets.length === 1) {
      subFeatureTitle = nonAsiBullets[0].title;
      subFeatureText = nonAsiBullets[0].body;
    }
  }

  // Build formatted popover title, subtitle, and description
  const popoverTitle = subFeatureTitle
    ? `${resolvedSourceName} — ${subFeatureTitle}`
    : resolvedSourceName;
  const popoverSubtitle = subFeatureTitle
    ? `${sourceCategoryLabel} · Specific Granting Benefit`
    : sourceCategoryLabel;

  let popoverDescription = fullDescription;
  if (subFeatureTitle && subFeatureText) {
    const otherBullets = bullets.filter(
      (b) => b.title.toLowerCase() !== subFeatureTitle!.toLowerCase(),
    );
    if (otherBullets.length > 0) {
      const otherText = otherBullets
        .map((b) => `• *${b.title}:* ${b.body}`)
        .join('\n');
      popoverDescription = `• *${subFeatureTitle}:* ${subFeatureText}\n\n— *Other ${resolvedSourceName} Benefits:* —\n${otherText}`;
    } else if (
      fullDescription.trim() &&
      fullDescription.trim() !== subFeatureText.trim() &&
      !fullDescription.includes(`*${subFeatureTitle}:*`)
    ) {
      popoverDescription = `• *${subFeatureTitle}:* ${subFeatureText}\n\n— *${resolvedSourceName}:* —\n${fullDescription}`;
    } else {
      popoverDescription = `• *${subFeatureTitle}:* ${subFeatureText}`;
    }
  }

  return {
    sourceName: resolvedSourceName,
    sourceCategoryLabel,
    subFeatureTitle,
    subFeatureText,
    fullDescription,
    popoverTitle,
    popoverSubtitle,
    popoverDescription,
  };
};
