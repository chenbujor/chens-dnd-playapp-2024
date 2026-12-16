import type { AbilityKey, Character, CreatureEntry, CreatureSpeed } from './types';
import { abilityMod, type Derived } from './rules';

/**
 * Built-in 2024 PHB Creatures that have full statblocks in the Character Classes chapter.
 * (Beast Master Ranger Primal Companions: Beast of the Land, Beast of the Sea, Beast of the Sky.)
 */
export const SEED_CREATURES_2024: CreatureEntry[] = [
  {
    id: 'creature-beast-of-the-land',
    name: 'Beast of the Land',
    size: 'Medium',
    creatureType: 'Beast',
    alignment: 'Neutral',
    cr: 'None (PB = yours)',
    tags: ['primal-companion', 'ranger', 'beast'],
    ac: 13,
    acFormula: '13 + WIS',
    acNote: '13 + WIS mod',
    hpMax: 10,
    hpFormula: '5 + 5 * LEVEL',
    hitDice: 'LEVEL d8',
    speed: { walk: 40, climb: 40 },
    abilities: { str: 14, dex: 14, con: 15, int: 8, wis: 14, cha: 11 },
    addMasterPbToChecks: true,
    addMasterPbToSaves: true,
    senses: ['Darkvision 60 ft.'],
    languages: ['Understands the languages you know'],
    traits: [
      {
        id: 't-bol-primal-bond',
        name: 'Primal Bond',
        description: 'Add your Proficiency Bonus to any ability check or saving throw the beast makes.',
      },
    ],
    actions: [
      {
        id: 'a-bol-strike',
        name: "Beast's Strike",
        slot: 'action',
        attackFormula: 'SPELL_ATK',
        reachOrRange: '5 ft.',
        damageFormula: '1d8 + 2 + WIS',
        damageType: 'Bludgeoning, Piercing, or Slashing',
        description:
          'Melee Attack Roll: Bonus equals your spell attack modifier, reach 5 ft. Hit: 1d8 + 2 plus your Wisdom modifier Bludgeoning, Piercing, or Slashing damage (your choice when you summon the beast). If the beast moved at least 20 feet straight toward the target before the hit, the target takes an extra 1d6 damage of the same type, and the target has the Prone condition if it is a Large or smaller creature.',
      },
    ],
    notes: '',
    builtin: true,
  },
  {
    id: 'creature-beast-of-the-sea',
    name: 'Beast of the Sea',
    size: 'Medium',
    creatureType: 'Beast',
    alignment: 'Neutral',
    cr: 'None (PB = yours)',
    tags: ['primal-companion', 'ranger', 'beast'],
    ac: 13,
    acFormula: '13 + WIS',
    acNote: '13 + WIS mod',
    hpMax: 10,
    hpFormula: '5 + 5 * LEVEL',
    hitDice: 'LEVEL d8',
    speed: { walk: 5, swim: 60 },
    abilities: { str: 14, dex: 14, con: 15, int: 8, wis: 14, cha: 11 },
    addMasterPbToChecks: true,
    addMasterPbToSaves: true,
    senses: ['Darkvision 90 ft.'],
    languages: ['Understands the languages you know'],
    traits: [
      {
        id: 't-bos-amphibious',
        name: 'Amphibious',
        description: 'The beast can breathe air and water.',
      },
      {
        id: 't-bos-primal-bond',
        name: 'Primal Bond',
        description: 'Add your Proficiency Bonus to any ability check or saving throw the beast makes.',
      },
    ],
    actions: [
      {
        id: 'a-bos-strike',
        name: "Beast's Strike",
        slot: 'action',
        attackFormula: 'SPELL_ATK',
        reachOrRange: '5 ft.',
        saveDcFormula: 'SPELL_DC',
        damageFormula: '1d6 + 2 + WIS',
        damageType: 'Bludgeoning or Piercing',
        description:
          'Melee Attack Roll: Bonus equals your spell attack modifier, reach 5 ft. Hit: 1d6 + 2 plus your Wisdom modifier Bludgeoning or Piercing damage (your choice when you summon the beast), and the target has the Grappled condition (escape DC equals your spell save DC).',
      },
    ],
    notes: '',
    builtin: true,
  },
  {
    id: 'creature-beast-of-the-sky',
    name: 'Beast of the Sky',
    size: 'Small',
    creatureType: 'Beast',
    alignment: 'Neutral',
    cr: 'None (PB = yours)',
    tags: ['primal-companion', 'ranger', 'beast'],
    ac: 13,
    acFormula: '13 + WIS',
    acNote: '13 + WIS mod',
    hpMax: 8,
    hpFormula: '4 + 4 * LEVEL',
    hitDice: 'LEVEL d6',
    speed: { walk: 10, fly: 60 },
    abilities: { str: 6, dex: 16, con: 13, int: 8, wis: 14, cha: 11 },
    addMasterPbToChecks: true,
    addMasterPbToSaves: true,
    senses: ['Darkvision 60 ft.'],
    languages: ['Understands the languages you know'],
    traits: [
      {
        id: 't-bok-flyby',
        name: 'Flyby',
        description: "The beast doesn't provoke Opportunity Attacks when it flies out of an enemy's reach.",
      },
      {
        id: 't-bok-primal-bond',
        name: 'Primal Bond',
        description: 'Add your Proficiency Bonus to any ability check or saving throw the beast makes.',
      },
    ],
    actions: [
      {
        id: 'a-bok-strike',
        name: "Beast's Strike",
        slot: 'action',
        attackFormula: 'SPELL_ATK',
        reachOrRange: '5 ft.',
        damageFormula: '1d4 + 3 + WIS',
        damageType: 'Slashing',
        description:
          'Melee Attack Roll: Bonus equals your spell attack modifier, reach 5 ft. Hit: 1d4 + 3 plus your Wisdom modifier Slashing damage.',
      },
    ],
    notes: '',
    builtin: true,
  },
];

export interface MasterCreatureCtx {
  character?: Character;
  derived?: Derived;
  spellAbility?: AbilityKey;
  castSlotLevel?: number;
}

export function buildCreatureFormulaVars(ctx?: MasterCreatureCtx): Record<string, number> {
  const c = ctx?.character;
  const d = ctx?.derived;
  const eff = d?.effectiveAbilities ?? c?.abilities ?? { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const spAb = ctx?.spellAbility ?? 'wis';
  const pb = d?.pb ?? 2;
  return {
    LEVEL: c?.level ?? 1,
    LVL: c?.level ?? 1,
    PB: pb,
    PROF: pb,
    STR: abilityMod(eff.str),
    DEX: abilityMod(eff.dex),
    CON: abilityMod(eff.con),
    INT: abilityMod(eff.int),
    WIS: abilityMod(eff.wis),
    CHA: abilityMod(eff.cha),
    SPELL_ATK: d?.spellAttackByAbility[spAb] ?? pb + abilityMod(eff[spAb]),
    SPELL_DC: d?.spellSaveDcByAbility[spAb] ?? 8 + pb + abilityMod(eff[spAb]),
    SLOT: ctx?.castSlotLevel ?? 2,
  };
}

/** Evaluates a simple numeric creature formula like "13 + WIS" or "5 + 5 * LEVEL". */
export function evalCreatureNumericFormula(
  formula: string | undefined,
  fallback: number,
  ctx?: MasterCreatureCtx,
): number {
  if (!formula || !formula.trim()) return fallback;
  const vars = buildCreatureFormulaVars(ctx);
  let expr = formula.trim().toUpperCase();
  const keys = Object.keys(vars).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    expr = expr.replace(new RegExp(`\\b${k}\\b`, 'g'), String(vars[k]));
  }
  if (!/^[\d\s+\-*/().]+$/.test(expr)) return fallback;
  try {
    const val = Function(`"use strict"; return (${expr});`)();
    return typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : fallback;
  } catch {
    return fallback;
  }
}

/** Resolves variable tokens inside a creature damage formula like "1d8 + 2 + WIS" -> "1d8 + 4". */
export function resolveCreatureDamageExpr(
  damageFormula: string | undefined,
  damageDice: string | undefined,
  damageBonus: number | undefined,
  ctx?: MasterCreatureCtx,
): string {
  const vars = buildCreatureFormulaVars(ctx);
  if (damageFormula && damageFormula.trim()) {
    let expr = damageFormula.trim();
    const keys = Object.keys(vars).sort((a, b) => b.length - a.length);
    for (const k of keys) {
      expr = expr.replace(new RegExp(`\\b${k}\\b`, 'gi'), String(vars[k]));
    }
    return expr.replace(/\+\s*-/g, '- ').replace(/\s+/g, ' ').trim();
  }
  if (damageDice && damageDice.trim()) {
    const b = damageBonus ?? 0;
    return b === 0 ? damageDice.trim() : `${damageDice.trim()} ${b > 0 ? '+' : '-'} ${Math.abs(b)}`;
  }
  return '';
}

export function formatCreatureSpeed(speed?: CreatureSpeed): string {
  if (!speed) return '30 ft.';
  const parts: string[] = [];
  if (speed.walk) parts.push(`${speed.walk} ft.`);
  if (speed.fly) parts.push(`Fly ${speed.fly} ft.${speed.hover ? ' (hover)' : ''}`);
  if (speed.swim) parts.push(`Swim ${speed.swim} ft.`);
  if (speed.climb) parts.push(`Climb ${speed.climb} ft.`);
  if (speed.burrow) parts.push(`Burrow ${speed.burrow} ft.`);
  return parts.length > 0 ? parts.join(', ') : '0 ft.';
}

export function createBlankCreature(name = 'New Creature'): CreatureEntry {
  return {
    id: 'creature-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4),
    name,
    size: 'Medium',
    creatureType: 'Beast',
    alignment: 'Unaligned',
    cr: '1/4',
    ac: 12,
    hpMax: 11,
    speed: { walk: 30 },
    abilities: { str: 10, dex: 10, con: 10, int: 6, wis: 10, cha: 6 },
    senses: [],
    languages: [],
    traits: [],
    actions: [],
    notes: '',
  };
}
