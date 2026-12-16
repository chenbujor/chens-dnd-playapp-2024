import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AbilityKey, Character } from './types';
import { abilityMod, type Derived } from './rules';

export type CritStyle = 'double-dice' | 'max-plus-roll';

export interface DieOutcome {
  value: number;
  kept: boolean;
  rerolled?: boolean;
  exploded?: boolean;
  floored?: boolean;
  originalValue?: number;
}

export interface RollTermResult {
  kind: 'dice' | 'flat';
  sign: 1 | -1;
  raw: string;
  sides?: number;
  count?: number;
  keepMode?: 'kh' | 'kl' | 'dh' | 'dl';
  keepCount?: number;
  explode?: boolean;
  rerollOp?: '<=' | '<' | '=';
  rerollVal?: number;
  rerollOnce?: boolean;
  minFace?: number;
  rolls?: DieOutcome[];
  flatValue?: number;
  critBonus?: number;
  subtotal: number;
}

export interface RollGroupResult {
  id: string;
  title: string; // Arbitrary user string (e.g. "radiant", "bludg", "to hit", or "")
  joinedWithPrev: boolean; // True when separated from the previous group by "+" or "-"
  joinSign: 1 | -1;
  terms: RollTermResult[];
  subtotal: number;
  nat20: boolean;
  nat1: boolean;
  isCrit: boolean;
  isHalf?: boolean;
  isMax?: boolean;
  advMode: 'normal' | 'adv' | 'dis';
}

export interface RollTotalCluster {
  groupIndices: number[];
  total: number;
}

export interface RollResult {
  id: string;
  timestamp: number;
  label?: string;
  expression: string;
  groups: RollGroupResult[];
  /** Non-empty only when 2+ groups were explicitly joined by + / - */
  totals: RollTotalCluster[];
  /** Primary display number (last joined total, or single group total, or first group total) */
  headlineTotal: number;
  nat20: boolean;
  nat1: boolean;
  critStyle: CritStyle;
  characterId?: string;
  tableOutcome?: {
    tableName: string;
    range: string;
    text: string;
  };
  error?: string;
}

export interface RollMacro {
  id: string;
  name: string;
  expression: string;
}

export interface RollContext {
  character?: Character;
  derived?: Derived;
  spellAbility?: AbilityKey;
}

export interface SyntaxHelpItem {
  syntax: string;
  example: string;
  description: string;
  category: 'Groups & Titles' | 'Slash Commands' | 'Character Variables';
}

export const ROLL_SYNTAX_HELP: SyntaxHelpItem[] = [
  {
    category: 'Groups & Titles',
    syntax: 'Separate groups',
    example: '3d6 radiant 1d8 bludg',
    description: 'Any plain text (without /) is a freeform title. No "+" between groups keeps them separate.',
  },
  {
    category: 'Groups & Titles',
    syntax: 'Joined with +',
    example: '3d6 radi + 1d8 bludgeoning',
    description: 'Putting "+" between titled groups shows each line AND their combined total below.',
  },
  {
    category: 'Groups & Titles',
    syntax: 'Mixed attack + damage',
    example: '1d20 + 8 to hit 1d8 + 4 piercing + 1d4 psychic',
    description: 'Roll to-hit separately while summing piercing + psychic into one damage total.',
  },
  {
    category: 'Slash Commands',
    syntax: '/adv  /dis',
    example: '1d20 /adv + /dex + /pb to hit',
    description: 'Roll the group d20 with Advantage (2d20kh1) or Disadvantage (2d20kl1).',
  },
  {
    category: 'Slash Commands',
    syntax: '/crit',
    example: '1d8 + 4 piercing + 1d4 psychic /crit',
    description: 'Applies your active Crit rule (2×Dice or Max+Roll) to non-d20 dice in the group.',
  },
  {
    category: 'Slash Commands',
    syntax: '/half  /max',
    example: '8d6 fire /half',
    description: '/half halves the group total rounded down (saves/Resistance); /max maximizes all dice.',
  },
  {
    category: 'Slash Commands',
    syntax: '/khN  /klN  /dhN  /dlN',
    example: '4d6 /kh3',
    description: 'Keep highest N (/khN), keep lowest N (/klN), drop highest (/dhN), or drop lowest (/dlN).',
  },
  {
    category: 'Slash Commands',
    syntax: '/roN  /ro<=N  /rN',
    example: '2d6 /ro<=2 + 4 slashing',
    description: 'Reroll once (/ro) or reroll until above (/r) threshold (e.g. Great Weapon Fighting).',
  },
  {
    category: 'Slash Commands',
    syntax: '/minN',
    example: '1d20 /min10 + 9 stealth',
    description: 'Floor each die at minimum N (Reliable Talent / Dragon Starry Form).',
  },
  {
    category: 'Slash Commands',
    syntax: '/!',
    example: '1d6 /! + 3 exploding',
    description: 'Exploding dice: rolling max adds another die.',
  },
  {
    category: 'Character Variables',
    syntax: '/str /dex /con /int /wis /cha',
    example: '1d20 + /dex + /pb',
    description: 'Active character ability modifiers.',
  },
  {
    category: 'Character Variables',
    syntax: '/pb /lvl /hd /init /spell_atk',
    example: '1d/hd + /con healing',
    description: 'Proficiency Bonus (/pb), Level (/lvl), Hit Die (/hd), Initiative (/init), Spell Attack (/spell_atk).',
  },
];

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

const randDie = (sides: number): number => {
  const s = Math.max(1, Math.floor(sides));
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] % s) + 1;
  }
  return Math.floor(Math.random() * s) + 1;
};

export function buildRollVariables(ctx?: RollContext): Record<string, number> {
  if (!ctx?.character || !ctx?.derived) return {};
  const { character: c, derived: d } = ctx;
  const eff = d.effectiveAbilities;
  const spAb = ctx.spellAbility ?? 'int';
  return {
    pb: d.pb,
    prof: d.pb,
    lvl: c.level ?? 1,
    level: c.level ?? 1,
    str: abilityMod(eff.str),
    dex: abilityMod(eff.dex),
    con: abilityMod(eff.con),
    int: abilityMod(eff.int),
    wis: abilityMod(eff.wis),
    cha: abilityMod(eff.cha),
    init: d.initiative,
    ac: d.effectiveAc,
    spell_atk: d.spellAttackByAbility[spAb] ?? 0,
    spell_dc: d.spellSaveDcByAbility[spAb] ?? 10,
    hd: d.hitDie ?? 8,
  };
}

function applyKeepDrop(rolls: DieOutcome[], keepMode?: 'kh' | 'kl' | 'dh' | 'dl', keepCount?: number): void {
  for (const r of rolls) r.kept = true;
  if (!keepMode || keepCount === undefined || rolls.length === 0) return;
  const k = Math.max(0, Math.min(rolls.length, keepCount));
  const indexed = rolls.map((r, i) => ({ val: r.value, i }));
  if (keepMode === 'kh') {
    indexed.sort((a, b) => b.val - a.val);
    const keepSet = new Set(indexed.slice(0, k).map((x) => x.i));
    rolls.forEach((r, i) => {
      r.kept = keepSet.has(i);
    });
  } else if (keepMode === 'kl') {
    indexed.sort((a, b) => a.val - b.val);
    const keepSet = new Set(indexed.slice(0, k).map((x) => x.i));
    rolls.forEach((r, i) => {
      r.kept = keepSet.has(i);
    });
  } else if (keepMode === 'dh') {
    indexed.sort((a, b) => b.val - a.val);
    const dropSet = new Set(indexed.slice(0, k).map((x) => x.i));
    rolls.forEach((r, i) => {
      r.kept = !dropSet.has(i);
    });
  } else if (keepMode === 'dl') {
    indexed.sort((a, b) => a.val - b.val);
    const dropSet = new Set(indexed.slice(0, k).map((x) => x.i));
    rolls.forEach((r, i) => {
      r.kept = !dropSet.has(i);
    });
  }
}

function shouldReroll(val: number, op?: '<=' | '<' | '=', threshold?: number): boolean {
  if (!op || threshold === undefined) return false;
  if (op === '<=') return val <= threshold;
  if (op === '<') return val < threshold;
  return val === threshold;
}

function rollSingleFace(
  sides: number,
  rerollOp?: '<=' | '<' | '=',
  rerollVal?: number,
  rerollOnce?: boolean,
  minFace?: number,
): DieOutcome {
  let val = randDie(sides);
  let rerolled = false;
  let originalValue: number | undefined;
  if (rerollOp && rerollVal !== undefined && shouldReroll(val, rerollOp, rerollVal)) {
    originalValue = val;
    rerolled = true;
    if (rerollOnce) {
      val = randDie(sides);
    } else {
      let guard = 0;
      while (shouldReroll(val, rerollOp, rerollVal) && guard < 20) {
        val = randDie(sides);
        guard++;
      }
    }
  }
  let floored = false;
  if (minFace !== undefined && val < minFace) {
    if (originalValue === undefined) originalValue = val;
    val = Math.min(sides, minFace);
    floored = true;
  }
  return { value: val, kept: true, rerolled, floored, originalValue };
}

function recomputeResult(res: RollResult): RollResult {
  let anyNat20 = false;
  let anyNat1 = false;

  const updatedGroups = res.groups.map((grp) => {
    let subtotal = 0;
    let nat20 = false;
    let nat1 = false;
    const updatedTerms = grp.terms.map((t) => {
      if (t.kind === 'dice' && t.rolls) {
        applyKeepDrop(t.rolls, t.keepMode, t.keepCount);
        const sum = t.rolls.reduce((acc, r) => acc + (r.kept ? r.value : 0), 0) + (t.critBonus ?? 0);
        const signed = t.sign * sum;
        subtotal += signed;
        if (t.sides === 20) {
          const keptD20s = t.rolls.filter((r) => r.kept);
          if (keptD20s.some((r) => r.value === 20)) nat20 = true;
          if (keptD20s.length > 0 && keptD20s.every((r) => r.value === 1)) nat1 = true;
        }
        return { ...t, subtotal: signed };
      }
      const signed = t.sign * (t.flatValue ?? 0);
      subtotal += signed;
      return { ...t, subtotal: signed };
    });
    if (grp.isHalf) {
      subtotal = Math.floor(subtotal / 2);
    }
    if (nat20) anyNat20 = true;
    if (nat1) anyNat1 = true;
    return { ...grp, terms: updatedTerms, subtotal, nat20, nat1 };
  });

  // Build totals for any contiguous chain of 2+ groups joined by + / -
  const totals: RollTotalCluster[] = [];
  let i = 0;
  while (i < updatedGroups.length) {
    let j = i;
    let sum = updatedGroups[i].subtotal;
    while (j + 1 < updatedGroups.length && updatedGroups[j + 1].joinedWithPrev) {
      j++;
      sum += updatedGroups[j].joinSign * updatedGroups[j].subtotal;
    }
    if (j > i) {
      const indices: number[] = [];
      for (let k = i; k <= j; k++) indices.push(k);
      totals.push({ groupIndices: indices, total: sum });
    }
    i = j + 1;
  }

  const headlineTotal =
    totals.length > 0
      ? totals[totals.length - 1].total
      : updatedGroups.length > 0
      ? updatedGroups[0].subtotal
      : 0;

  return {
    ...res,
    groups: updatedGroups,
    totals,
    headlineTotal,
    nat20: anyNat20,
    nat1: anyNat1,
  };
}

interface PendingDie {
  kind: 'dice';
  sign: 1 | -1;
  raw: string;
  count: number;
  sides: number;
  keepMode?: 'kh' | 'kl' | 'dh' | 'dl';
  keepCount?: number;
  explode?: boolean;
  rerollOp?: '<=' | '<' | '=';
  rerollVal?: number;
  rerollOnce?: boolean;
  minFace?: number;
}

interface PendingFlat {
  kind: 'flat';
  sign: 1 | -1;
  raw: string;
  value: number;
}

interface PendingGroup {
  joinedWithPrev: boolean;
  joinSign: 1 | -1;
  items: (PendingDie | PendingFlat)[];
  titleWords: string[];
  advMode: 'normal' | 'adv' | 'dis';
  isCrit: boolean;
  isHalf: boolean;
  isMax: boolean;
}

/**
 * Slash-command + freeform-title dice expression parser:
 * - Plain words (not starting with `/`) are titles (e.g., `3d6 radiant 1d8 bludg`).
 * - Joining titled groups with `+` sums them into a total (e.g., `3d6 radi + 1d8 bludgeoning`).
 * - All commands/variables start with `/` (`/adv`, `/dis`, `/crit`, `/kh3`, `/ro<=2`, `/min10`, `/!`, `/dex`, `/pb`, `/hd`, etc.).
 */
export function evaluateRollExpression(
  rawExpression: string,
  options?: {
    label?: string;
    critStyle?: CritStyle;
    ctx?: RollContext;
  },
): RollResult {
  const critStyle = options?.critStyle ?? 'double-dice';
  const vars = buildRollVariables(options?.ctx);
  const trimmed = rawExpression.trim();

  if (!trimmed) {
    return {
      id: uid(),
      timestamp: Date.now(),
      label: options?.label,
      expression: rawExpression,
      groups: [],
      totals: [],
      headlineTotal: 0,
      nat20: false,
      nat1: false,
      critStyle,
      characterId: options?.ctx?.character?.id,
      error: 'Enter a dice expression (e.g. 3d6 radiant + 1d8 bludgeoning).',
    };
  }

  // Expand 1d/hd -> 1d{HD}, d% -> d100, and separate math +/- operators without splitting hyphenated words like "to-hit" or "Half-Orc"
  const preprocessed = trimmed
    .replace(/(\d*)d\/hd\b/gi, (_, cnt) => `${cnt || '1'}d${vars.hd ?? 8}`)
    .replace(/\bd%/gi, '1d100')
    .replace(/(^|\s)([+-])(?=\d|d\d|\/)/gi, '$1$2 ')
    .replace(/(\d)([+-])(?=\d|d\d|\/)/gi, '$1 $2 ')
    .replace(/\s+/g, ' ')
    .trim();

  const tokens = preprocessed.split(' ').filter(Boolean);
  const groups: PendingGroup[] = [];
  let cur: PendingGroup | null = null;
  let pendingSign: 1 | -1 = 1;
  let hasExplicitSign = false;

  const startNewGroup = (joined: boolean, sign: 1 | -1) => {
    cur = {
      joinedWithPrev: joined,
      joinSign: sign,
      items: [],
      titleWords: [],
      advMode: 'normal',
      isCrit: false,
      isHalf: false,
      isMax: false,
    };
    groups.push(cur);
  };

  const ensureGroupForRoll = () => {
    if (!cur) {
      startNewGroup(false, 1);
      return;
    }
    // If current group already has a title, a new dice/number starts a NEW group!
    if (cur.titleWords.length > 0) {
      startNewGroup(hasExplicitSign, pendingSign);
      pendingSign = 1;
      hasExplicitSign = false;
    }
  };

  for (const tok of tokens) {
    if (tok === '+' || tok === '-') {
      const s: 1 | -1 = tok === '-' ? -1 : 1;
      if (hasExplicitSign) {
        pendingSign = (pendingSign * s) as 1 | -1;
      } else {
        pendingSign = s;
        hasExplicitSign = true;
      }
      continue;
    }

    // Slash commands & slash character variables (ignore bare "/" punctuation)
    if (tok.startsWith('/') && tok.length > 1) {
      const cmd = tok.slice(1).toLowerCase();
      if (cmd in vars) {
        ensureGroupForRoll();
        const val = vars[cmd];
        const finalSign: 1 | -1 = val < 0 ? ((pendingSign * -1) as 1 | -1) : pendingSign;
        cur!.items.push({ kind: 'flat', sign: finalSign, raw: tok, value: Math.abs(val) });
        pendingSign = 1;
        hasExplicitSign = false;
        continue;
      }

      if (!cur) startNewGroup(false, 1);

      if (cmd === 'adv') {
        cur!.advMode = 'adv';
        continue;
      }
      if (cmd === 'dis') {
        cur!.advMode = 'dis';
        continue;
      }
      if (cmd === 'crit') {
        cur!.isCrit = true;
        continue;
      }
      if (cmd === 'half') {
        cur!.isHalf = true;
        continue;
      }
      if (cmd === 'max') {
        cur!.isMax = true;
        continue;
      }

      // Die-level slash modifiers apply to the last dice term in the current group
      const lastDie = [...cur!.items].reverse().find((x): x is PendingDie => x.kind === 'dice');
      let m: RegExpMatchArray | null;
      if ((m = cmd.match(/^(kh|kl|dh|dl)(\d*)$/))) {
        if (lastDie) {
          lastDie.keepMode = m[1] as 'kh' | 'kl' | 'dh' | 'dl';
          lastDie.keepCount = m[2] ? parseInt(m[2], 10) : 1;
        }
        continue;
      }
      if ((m = cmd.match(/^(ro|r)(<=|<|=)?(\d+)$/))) {
        if (lastDie) {
          lastDie.rerollOnce = m[1] === 'ro';
          lastDie.rerollOp = (m[2] as '<=' | '<' | '=' | undefined) ?? '=';
          lastDie.rerollVal = parseInt(m[3], 10);
        }
        continue;
      }
      if ((m = cmd.match(/^min(\d+)$/))) {
        if (lastDie) {
          lastDie.minFace = parseInt(m[1], 10);
        }
        continue;
      }
      if (cmd === '!') {
        if (lastDie) lastDie.explode = true;
        continue;
      }

      return {
        id: uid(),
        timestamp: Date.now(),
        label: options?.label,
        expression: rawExpression,
        groups: [],
        totals: [],
        headlineTotal: 0,
        nat20: false,
        nat1: false,
        critStyle,
        characterId: options?.ctx?.character?.id,
        error: `Unknown slash command "${tok}". Click ? to see all /commands.`,
      };
    }

    // Dice token (e.g. d20, 3d6, 1d8)
    const diceMatch = tok.match(/^(\d*)d(\d+)$/i);
    if (diceMatch) {
      ensureGroupForRoll();
      const count = diceMatch[1] ? Math.min(100, Math.max(1, parseInt(diceMatch[1], 10))) : 1;
      const sides = Math.min(1000, Math.max(1, parseInt(diceMatch[2], 10)));
      cur!.items.push({ kind: 'dice', sign: pendingSign, raw: tok, count, sides });
      pendingSign = 1;
      hasExplicitSign = false;
      continue;
    }

    // Flat integer token
    if (/^\d+$/.test(tok)) {
      ensureGroupForRoll();
      cur!.items.push({ kind: 'flat', sign: pendingSign, raw: tok, value: parseInt(tok, 10) });
      pendingSign = 1;
      hasExplicitSign = false;
      continue;
    }

    // Otherwise: plain freeform title word! (e.g. "radiant", "radi", "bludg", "to", "hit")
    if (!cur) startNewGroup(false, 1);
    cur!.titleWords.push(tok);
    pendingSign = 1;
    hasExplicitSign = false;
  }

  // Finalize /adv and /dis per group: auto-add 1d20 only if group has no dice; clear advMode if group has no d20
  for (const g of groups) {
    if (g.advMode !== 'normal') {
      const hasAnyDice = g.items.some((x) => x.kind === 'dice');
      if (!hasAnyDice) {
        g.items.unshift({ kind: 'dice', sign: 1, raw: '1d20', count: 1, sides: 20 });
      } else if (!g.items.some((x) => x.kind === 'dice' && x.sides === 20)) {
        g.advMode = 'normal';
      }
    }
  }

  // Propagate trailing /crit and /max across a +-joined chain (/half stays scoped to its own group to avoid double-flooring)
  for (let i = 0; i < groups.length; i++) {
    if (groups[i].isCrit || groups[i].isMax) {
      let k = i;
      while (k > 0 && groups[k].joinedWithPrev) {
        if (groups[i].isCrit) groups[k - 1].isCrit = true;
        if (groups[i].isMax) groups[k - 1].isMax = true;
        k--;
      }
    }
  }

  const validGroups = groups.filter((g) => g.items.length > 0);
  if (validGroups.length === 0) {
    return {
      id: uid(),
      timestamp: Date.now(),
      label: options?.label,
      expression: rawExpression,
      groups: [],
      totals: [],
      headlineTotal: 0,
      nat20: false,
      nat1: false,
      critStyle,
      characterId: options?.ctx?.character?.id,
      error: 'No dice or numbers found. Try e.g. "3d6 radiant + 1d8 bludg".',
    };
  }

  const rolledGroups: RollGroupResult[] = validGroups.map((pg) => {
    let appliedAdv = false;
    const terms: RollTermResult[] = pg.items.map((item) => {
      if (item.kind === 'flat') {
        return {
          kind: 'flat',
          sign: item.sign,
          raw: item.raw,
          flatValue: item.value,
          subtotal: item.sign * item.value,
        };
      }

      let count = item.count;
      let keepMode = item.keepMode;
      let keepCount = item.keepCount;
      if (!appliedAdv && pg.advMode !== 'normal' && item.sides === 20 && count === 1 && !keepMode) {
        count = 2;
        keepMode = pg.advMode === 'adv' ? 'kh' : 'kl';
        keepCount = 1;
        appliedAdv = true;
      }

      let critBonus = 0;
      let effectiveCount = count;
      if (pg.isCrit && item.sides !== 20) {
        if (critStyle === 'double-dice') {
          effectiveCount = Math.min(100, count * 2);
        } else {
          critBonus = count * item.sides;
        }
      }

      const rolls: DieOutcome[] = [];
      for (let r = 0; r < effectiveCount; r++) {
        const outcome: DieOutcome = pg.isMax
          ? { value: item.sides, kept: true }
          : rollSingleFace(
              item.sides,
              item.rerollOp,
              item.rerollVal,
              item.rerollOnce,
              item.minFace,
            );
        rolls.push(outcome);
        if (!pg.isMax && item.explode && item.sides > 1) {
          let curVal = outcome.value;
          let guard = 0;
          while (curVal === item.sides && guard < 20) {
            const extra = rollSingleFace(
              item.sides,
              item.rerollOp,
              item.rerollVal,
              item.rerollOnce,
              item.minFace,
            );
            extra.exploded = true;
            rolls.push(extra);
            curVal = extra.value;
            guard++;
          }
        }
      }

      return {
        kind: 'dice',
        sign: item.sign,
        raw: item.raw,
        sides: item.sides,
        count: effectiveCount,
        keepMode,
        keepCount,
        explode: item.explode,
        rerollOp: item.rerollOp,
        rerollVal: item.rerollVal,
        rerollOnce: item.rerollOnce,
        minFace: item.minFace,
        rolls,
        critBonus: critBonus > 0 ? critBonus : undefined,
        subtotal: 0,
      };
    });

    return {
      id: uid(),
      title: pg.titleWords.join(' '),
      joinedWithPrev: pg.joinedWithPrev,
      joinSign: pg.joinSign,
      terms,
      subtotal: 0,
      nat20: false,
      nat1: false,
      isCrit: pg.isCrit,
      isHalf: pg.isHalf,
      isMax: pg.isMax,
      advMode: pg.advMode,
    };
  });

  const base: RollResult = {
    id: uid(),
    timestamp: Date.now(),
    label: options?.label,
    expression: rawExpression,
    groups: rolledGroups,
    totals: [],
    headlineTotal: 0,
    nat20: false,
    nat1: false,
    critStyle,
    characterId: options?.ctx?.character?.id,
  };

  return recomputeResult(base);
}

// ---------------------------------------------------------------------------
// 2024 Wild Magic Surge Table (d100) — Verbatim from 2024 PHB
// ---------------------------------------------------------------------------
export interface WildMagicEntry {
  min: number;
  max: number;
  range: string;
  text: string;
}

export const WILD_MAGIC_SURGE_2024: WildMagicEntry[] = [
  {
    min: 1,
    max: 4,
    range: '01–04',
    text: 'Roll on this table at the start of each of your turns for the next minute, ignoring this result on subsequent rolls.',
  },
  {
    min: 5,
    max: 8,
    range: '05–08',
    text: "A creature that is Friendly toward you appears in a random unoccupied space within 60 feet of you. The creature is under the DM's control and disappears 1 minute later. Roll 1d4 to determine the creature: on a 1, a Modron Duodrone appears; on a 2, a Flumph appears; on a 3, a Modron Monodrone appears; on a 4, a Unicorn appears. See the Monster Manual for the creature's stat block.",
  },
  {
    min: 9,
    max: 12,
    range: '09–12',
    text: 'For the next minute, you regain 5 Hit Points at the start of each of your turns.',
  },
  {
    min: 13,
    max: 16,
    range: '13–16',
    text: 'Creatures have Disadvantage on saving throws against the next spell you cast in the next minute that involves a saving throw.',
  },
  {
    min: 17,
    max: 20,
    range: '17–20',
    text: "You are subjected to an effect that lasts for 1 minute unless its description says otherwise. Roll 1d8 to determine the effect: on a 1, you're surrounded by faint, ethereal music only you and creatures within 5 feet of you can hear; on a 2, your size increases by one size category; on a 3, you grow a long beard made of feathers that remains until you sneeze, at which point the feathers explode from your face and vanish; on a 4, you must shout when you speak; on a 5, illusory butterflies flutter in the air within 10 feet of you; on a 6, an eye appears on your forehead, granting you Advantage on Wisdom (Perception) checks; on a 7, pink bubbles float out of your mouth whenever you speak; on an 8, your skin turns a vibrant shade of blue for 24 hours or until the effect is ended by a Remove Curse spell.",
  },
  {
    min: 21,
    max: 24,
    range: '21–24',
    text: 'For the next minute, all your spells with a casting time of an action have a casting time of a Bonus Action.',
  },
  {
    min: 25,
    max: 28,
    range: '25–28',
    text: 'You are transported to the Astral Plane until the end of your next turn. You then return to the space you previously occupied or the nearest unoccupied space if that space is occupied.',
  },
  {
    min: 29,
    max: 32,
    range: '29–32',
    text: "The next time you cast a spell that deals damage within the next minute, don't roll the spell's damage dice for the damage. Instead use the highest number possible for each damage die.",
  },
  {
    min: 33,
    max: 36,
    range: '33–36',
    text: 'You have Resistance to all damage for the next minute.',
  },
  {
    min: 37,
    max: 40,
    range: '37–40',
    text: "You turn into a potted plant until the start of your next turn. While you're a plant, you have the Incapacitated condition and have Vulnerability to all damage. If you drop to 0 Hit Points, your pot breaks, and your form reverts.",
  },
  {
    min: 41,
    max: 44,
    range: '41–44',
    text: 'For the next minute, you can teleport up to 20 feet as a Bonus Action on each of your turns.',
  },
  {
    min: 45,
    max: 48,
    range: '45–48',
    text: 'You and up to three creatures you choose within 30 feet of you have the Invisible condition for 1 minute. This invisibility ends on a creature immediately after it makes an attack roll, deals damage, or casts a spell.',
  },
  {
    min: 49,
    max: 52,
    range: '49–52',
    text: 'A spectral shield hovers near you for the next minute, granting you a +2 bonus to AC and immunity to Magic Missile.',
  },
  {
    min: 53,
    max: 56,
    range: '53–56',
    text: 'You can take one extra action on this turn.',
  },
  {
    min: 57,
    max: 60,
    range: '57–60',
    text: "You cast a random spell. If the spell normally requires Concentration, it doesn't require Concentration in this case; the spell lasts for its full duration. Roll 1d10 to determine the spell: on a 1, Confusion; on a 2, Fireball; on a 3, Fog Cloud; on a 4, Fly (cast on a random creature within 60 feet of you); on a 5, Grease; on a 6, Levitate (cast on yourself); on a 7, Magic Missile (cast as a level 5 spell); on an 8, Mirror Image; on a 9, Polymorph (cast on yourself), and if you fail the saving throw, you turn into a Goat; on a 10, See Invisibility.",
  },
  {
    min: 61,
    max: 64,
    range: '61–64',
    text: "For the next minute, any flammable, nonmagical object you touch that isn't being worn or carried by another creature bursts into flame, takes 1d4 Fire damage, and is burning.",
  },
  {
    min: 65,
    max: 68,
    range: '65–68',
    text: 'If you die within the next hour, you immediately revive as if by the Reincarnate spell.',
  },
  {
    min: 69,
    max: 72,
    range: '69–72',
    text: 'You have the Frightened condition until the end of your next turn. The DM determines the source of your fear.',
  },
  {
    min: 73,
    max: 76,
    range: '73–76',
    text: 'You teleport up to 60 feet to an unoccupied space you can see.',
  },
  {
    min: 77,
    max: 80,
    range: '77–80',
    text: 'A random creature within 60 feet of you has the Poisoned condition for 1d4 hours.',
  },
  {
    min: 81,
    max: 84,
    range: '81–84',
    text: 'You radiate Bright Light in a 30-foot radius for the next minute. Any creature that ends its turn within 5 feet of you has the Blinded condition until the end of its next turn.',
  },
  {
    min: 85,
    max: 88,
    range: '85–88',
    text: 'Up to three creatures of your choice that you can see within 30 feet of you take 1d10 Necrotic damage. You regain Hit Points equal to the sum of the Necrotic damage dealt.',
  },
  {
    min: 89,
    max: 92,
    range: '89–92',
    text: 'Up to three creatures of your choice that you can see within 30 feet of you take 4d10 Lightning damage.',
  },
  {
    min: 93,
    max: 96,
    range: '93–96',
    text: 'You and all creatures within 30 feet of you have Vulnerability to Piercing damage for the next minute.',
  },
  {
    min: 97,
    max: 100,
    range: '97–00',
    text: 'Roll 1d6: On a 1, you regain 2d10 Hit Points; on a 2, one ally of your choice within 300 feet of you regains 2d10 Hit Points; on a 3, you regain your lowest-level expended spell slot; on a 4, one ally of your choice within 300 feet of you regains their lowest-level expended spell slot; on a 5, you regain all your expended Sorcery Points; on a 6, all the effects of row 17–20 affect you simultaneously.',
  },
];

export function lookupWildMagic(roll: number): WildMagicEntry {
  return (
    WILD_MAGIC_SURGE_2024.find((e) => roll >= e.min && roll <= e.max) ??
    WILD_MAGIC_SURGE_2024[WILD_MAGIC_SURGE_2024.length - 1]
  );
}

// ---------------------------------------------------------------------------
// Zustand Roll Engine Store
// ---------------------------------------------------------------------------
interface RollEngineState {
  isOpen: boolean;
  critStyle: CritStyle;
  history: RollResult[];
  macrosByOwner: Record<string, RollMacro[]>;
  open: () => void;
  close: () => void;
  toggle: () => void;
  setCritStyle: (style: CritStyle) => void;
  roll: (
    expression: string,
    options?: {
      label?: string;
      ctx?: RollContext;
      openWindow?: boolean;
    },
  ) => RollResult;
  rollWildMagic: (characterId?: string) => RollResult;
  rerollEntry: (id: string, ctx?: RollContext) => RollResult | null;
  rerollSingleDie: (rollId: string, groupIdx: number, termIdx: number, dieIdx: number) => void;
  clearHistory: () => void;
  addMacro: (ownerKey: string, name: string, expression: string) => void;
  removeMacro: (ownerKey: string, macroId: string) => void;
}

export const useRollEngineStore = create<RollEngineState>()(
  persist(
    (set, get) => ({
      isOpen: false,
      critStyle: 'double-dice',
      history: [],
      macrosByOwner: {},

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set((s) => ({ isOpen: !s.isOpen })),
      setCritStyle: (critStyle) => set({ critStyle }),

      roll: (expression, options) => {
        const res = evaluateRollExpression(expression, {
          label: options?.label,
          critStyle: get().critStyle,
          ctx: options?.ctx,
        });
        if (!res.error) {
          set((s) => ({
            history: [res, ...s.history].slice(0, 50),
            isOpen: options?.openWindow ? true : s.isOpen,
          }));
        }
        return res;
      },

      rollWildMagic: (characterId) => {
        const val = randDie(100);
        const entry = lookupWildMagic(val);
        const res: RollResult = {
          id: uid(),
          timestamp: Date.now(),
          label: 'Wild Magic Surge',
          expression: '1d100 wild magic',
          groups: [
            {
              id: uid(),
              title: 'wild magic surge',
              joinedWithPrev: false,
              joinSign: 1,
              terms: [
                {
                  kind: 'dice',
                  sign: 1,
                  raw: '1d100',
                  sides: 100,
                  count: 1,
                  rolls: [{ value: val, kept: true }],
                  subtotal: val,
                },
              ],
              subtotal: val,
              nat20: false,
              nat1: false,
              isCrit: false,
              advMode: 'normal',
            },
          ],
          totals: [],
          headlineTotal: val,
          nat20: false,
          nat1: false,
          critStyle: get().critStyle,
          characterId,
          tableOutcome: {
            tableName: 'Wild Magic Surge (2024)',
            range: entry.range,
            text: entry.text,
          },
        };
        set((s) => ({ history: [res, ...s.history].slice(0, 50) }));
        return res;
      },

      rerollEntry: (id, ctx) => {
        const found = get().history.find((h) => h.id === id);
        if (!found) return null;
        if (found.tableOutcome?.tableName.includes('Wild Magic')) {
          return get().rollWildMagic(found.characterId);
        }
        return get().roll(found.expression, { label: found.label, ctx });
      },

      rerollSingleDie: (rollId, groupIdx, termIdx, dieIdx) => {
        set((s) => ({
          history: s.history.map((h) => {
            if (h.id !== rollId) return h;
            const grp = h.groups[groupIdx];
            const term = grp?.terms[termIdx];
            if (!grp || !term || term.kind !== 'dice' || !term.rolls || !term.rolls[dieIdx] || !term.sides) {
              return h;
            }
            const oldVal = term.rolls[dieIdx].value;
            let nextVal = randDie(term.sides);
            let floored = false;
            if (term.minFace !== undefined && nextVal < term.minFace) {
              nextVal = Math.min(term.sides, term.minFace);
              floored = true;
            }
            const nextRolls = term.rolls.map((r, i) =>
              i === dieIdx
                ? { ...r, value: nextVal, rerolled: true, floored, originalValue: r.originalValue ?? oldVal }
                : r,
            );
            const nextTerms = grp.terms.map((t, i) =>
              i === termIdx ? { ...t, rolls: nextRolls } : t,
            );
            const nextGroups = h.groups.map((g, i) =>
              i === groupIdx ? { ...g, terms: nextTerms } : g,
            );
            const recomputed = recomputeResult({ ...h, groups: nextGroups });
            if (recomputed.tableOutcome?.tableName.includes('Wild Magic')) {
              const entry = lookupWildMagic(recomputed.headlineTotal);
              return {
                ...recomputed,
                tableOutcome: {
                  ...recomputed.tableOutcome,
                  range: entry.range,
                  text: entry.text,
                },
              };
            }
            return recomputed;
          }),
        }));
      },

      clearHistory: () => set({ history: [] }),

      addMacro: (ownerKey, name, expression) => {
        const cleanName = name.trim();
        const cleanExpr = expression.trim();
        if (!cleanName || !cleanExpr) return;
        const macro: RollMacro = { id: uid(), name: cleanName, expression: cleanExpr };
        set((s) => ({
          macrosByOwner: {
            ...s.macrosByOwner,
            [ownerKey]: [...(s.macrosByOwner[ownerKey] ?? []), macro],
          },
        }));
      },

      removeMacro: (ownerKey, macroId) =>
        set((s) => ({
          macrosByOwner: {
            ...s.macrosByOwner,
            [ownerKey]: (s.macrosByOwner[ownerKey] ?? []).filter((m) => m.id !== macroId),
          },
        })),
    }),
    {
      name: 'codex-roll-engine-v2',
      partialize: (s) => ({
        critStyle: s.critStyle,
        history: s.history.slice(0, 30),
        macrosByOwner: s.macrosByOwner,
      }),
    },
  ),
);
