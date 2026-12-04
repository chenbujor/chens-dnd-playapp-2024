import type { GlossaryTerm, SpellEntry } from './types';
import { SEED_GLOSSARY } from './srd';

export type GlossaryCategory = 'spell' | 'weapon' | 'condition' | 'action' | 'rule';

export interface GlossaryEntry {
  id: string;
  name: string;
  description: string;
  spell?: SpellEntry;
  category?: GlossaryCategory;
  categoryLabel?: string;
}

const CONDITION_IDS = new Set([
  'blinded',
  'charmed',
  'deafened',
  'exhaustion',
  'frightened',
  'grappled',
  'incapacitated',
  'invisible',
  'paralyzed',
  'petrified',
  'poisoned',
  'prone',
  'restrained',
  'stunned',
  'unconscious',
]);

const ACTION_IDS = new Set([
  'opportunity-attack',
  'bonus-action',
  'reaction',
  'magic-action',
  'unarmed-strike',
  'dash',
  'disengage',
  'dodge',
  'help',
  'hide',
  'search',
  'study',
  'influence',
  'utilize',
]);

export const classifyGlossaryTerm = (
  g: GlossaryTerm,
): { category: GlossaryCategory; categoryLabel: string } => {
  const id = (g.id ?? '').toLowerCase();
  const desc = g.description ?? '';
  if (id.startsWith('prop-') || desc.startsWith('*Weapon Property.*')) {
    return { category: 'weapon', categoryLabel: 'Weapon Property' };
  }
  if (id.startsWith('mastery-') || desc.startsWith('*Weapon Mastery.*')) {
    return { category: 'weapon', categoryLabel: 'Weapon Mastery' };
  }
  if (CONDITION_IDS.has(id) || desc.startsWith('*Condition.*')) {
    return { category: 'condition', categoryLabel: 'Condition' };
  }
  if (ACTION_IDS.has(id) || desc.startsWith('*Action.*')) {
    return { category: 'action', categoryLabel: 'Combat Action' };
  }
  return { category: 'rule', categoryLabel: 'Rule / Term' };
};

const stripPlural = (s: string) => s.toLowerCase().replace(/s$/, '');

let cachedGlossaryRef: GlossaryTerm[] | null = null;
let cachedSpellsRef: SpellEntry[] | null = null;
let cachedMap: Map<string, GlossaryEntry> = new Map();
let cachedMultiMap: Map<string, GlossaryEntry[]> = new Map();
let cachedAllEntries: GlossaryEntry[] = [];

const ensureCaches = (glossary: GlossaryTerm[], spells?: SpellEntry[]) => {
  if (
    glossary === cachedGlossaryRef &&
    (spells ?? null) === cachedSpellsRef &&
    cachedMap.size > 0
  ) {
    return;
  }

  const map = new Map<string, GlossaryEntry>();
  const multiMap = new Map<string, GlossaryEntry[]>();
  const allEntriesById = new Map<string, GlossaryEntry>();

  const addMulti = (key: string, entry: GlossaryEntry) => {
    const arr = multiMap.get(key) ?? [];
    if (!arr.some((x) => x.id === entry.id)) {
      arr.push(entry);
      multiMap.set(key, arr);
    }
  };

  const add = (key: string, entry: GlossaryEntry, allowPlural = true) => {
    if (!key) return;
    const lower = key.trim().toLowerCase();
    if (!lower) return;
    if (!map.has(lower)) map.set(lower, entry);
    addMulti(lower, entry);

    if (allowPlural) {
      const norm = stripPlural(lower);
      if (norm && norm !== lower) {
        if (!map.has(norm)) map.set(norm, entry);
        addMulti(norm, entry);
      }
    }
  };

  // Merge SEED_GLOSSARY + user glossary
  const combinedGlossary = [...SEED_GLOSSARY, ...(glossary ?? [])];
  for (const g of combinedGlossary) {
    if (!g?.name) continue;
    const { category, categoryLabel } = classifyGlossaryTerm(g);
    const e: GlossaryEntry = {
      id: g.id,
      name: g.name,
      description: g.description,
      category,
      categoryLabel,
    };
    if (!allEntriesById.has(e.id)) allEntriesById.set(e.id, e);
    add(g.name, e, true);
    (g.aliases ?? []).forEach((a) => add(a, e, true));
  }

  // Add all spells (also stored in multiMap so words like "Light" or "Slow" have BOTH their weapon and spell entries!)
  for (const sp of spells ?? []) {
    if (!sp?.name) continue;
    const lvlLabel = sp.level === 0 ? `${sp.school} Cantrip` : `Level ${sp.level} ${sp.school}`;
    const e: GlossaryEntry = {
      id: `spell:${sp.id}`,
      name: sp.name,
      description: `*${lvlLabel} · ${sp.castingTime} · ${sp.range} · ${sp.duration}*\n${sp.description}`,
      spell: sp,
      category: 'spell',
      categoryLabel: lvlLabel,
    };
    if (!allEntriesById.has(e.id)) allEntriesById.set(e.id, e);
    add(sp.name, e, false);
  }

  cachedGlossaryRef = glossary;
  cachedSpellsRef = spells ?? null;
  cachedMap = map;
  cachedMultiMap = multiMap;
  cachedAllEntries = Array.from(allEntriesById.values());
};

/**
 * Build (or return cached) normalized lookup map from the Codex Library glossary + spells.
 */
export const buildGlossaryMap = (
  glossary: GlossaryTerm[],
  spells?: SpellEntry[],
): Map<string, GlossaryEntry> => {
  ensureCaches(glossary, spells);
  return cachedMap;
};

/**
 * Return the multi-entry lookup map where ambiguous tokens (like "light", "slow")
 * map to ALL candidate entries across categories (Weapon Property, Spell, Rule, etc.).
 */
export const buildGlossaryMultiMap = (
  glossary: GlossaryTerm[],
  spells?: SpellEntry[],
): Map<string, GlossaryEntry[]> => {
  ensureCaches(glossary, spells);
  return cachedMultiMap;
};

export const lookupTerm = (
  map: Map<string, GlossaryEntry>,
  token: string,
): GlossaryEntry | undefined => {
  if (!token) return undefined;
  const clean = token.trim().toLowerCase();
  const exact = map.get(clean);
  if (exact) return exact;
  // Only allow plural fallback for non-spell glossary terms (e.g. "Opportunity Attacks")
  const stripped = map.get(stripPlural(clean));
  if (stripped && !stripped.spell) return stripped;
  return undefined;
};

/**
 * Look up all candidate entries for `token` from the multi-map (exact + plural-stripped).
 */
export const lookupTermCandidates = (
  multiMap: Map<string, GlossaryEntry[]>,
  token: string,
): GlossaryEntry[] => {
  if (!token) return [];
  const clean = token.trim().toLowerCase();
  const exact = multiMap.get(clean) ?? [];
  const norm = stripPlural(clean);
  const stripped =
    norm !== clean ? (multiMap.get(norm) ?? []).filter((e) => !e.spell) : [];
  const seen = new Set<string>();
  const out: GlossaryEntry[] = [];
  for (const e of [...exact, ...stripped]) {
    if (!seen.has(e.id)) {
      seen.add(e.id);
      out.push(e);
    }
  }
  return out;
};

/**
 * Resolve an explicit plaintext keyword tag such as:
 * - `\\word\\` (tagPrefix = "") -> `'none'` (do not embed)
 * - `\s\Light\\` (tagPrefix = "s") -> Spell "Light"
 * - `\w\Light\\` (tagPrefix = "w") -> Weapon Property/Mastery "Light"
 * - `\c\Invisible\\` (tagPrefix = "c") -> Condition "Invisible"
 * - `\a\Hide\\` (tagPrefix = "a") -> Action "Hide"
 * - `\r\Advantage\\` (tagPrefix = "r") -> Rule "Advantage"
 * - `\s:Mage Hand\spectral hand\\` (tagPrefix = "s:Mage Hand") -> Spell "Mage Hand"
 * - `\k:bright-light\light\\` (tagPrefix = "k:bright-light") -> Rule "Bright Light"
 */
export const resolveExplicitKeywordTag = (
  rawTagPrefix: string,
  displayText: string,
  glossary: GlossaryTerm[],
  spells?: SpellEntry[],
): { kind: 'none' } | { kind: 'entry'; entry: GlossaryEntry } | null => {
  ensureCaches(glossary, spells);
  const prefix = rawTagPrefix.trim();

  // `\\word\\` or `\0\word\\` or `\n\word\\` or `\none\word\\` -> Do Not Embed
  if (
    prefix === '' ||
    prefix === '0' ||
    prefix.toLowerCase() === 'n' ||
    prefix.toLowerCase() === 'none' ||
    prefix === '!'
  ) {
    return { kind: 'none' };
  }

  const colonIdx = prefix.indexOf(':');
  const code = (colonIdx >= 0 ? prefix.slice(0, colonIdx) : prefix).trim().toLowerCase();
  const explicitTarget = (colonIdx >= 0 ? prefix.slice(colonIdx + 1) : '').trim();
  const targetQuery = (explicitTarget || displayText).trim().toLowerCase();
  if (!targetQuery) return null;

  const categoryFilter: GlossaryCategory | null =
    code === 's' || code === 'spell'
      ? 'spell'
      : code === 'w' || code === 'weapon' || code === 'wp' || code === 'wm'
      ? 'weapon'
      : code === 'c' || code === 'cond' || code === 'condition'
      ? 'condition'
      : code === 'a' || code === 'act' || code === 'action'
      ? 'action'
      : code === 'r' || code === 'rule'
      ? 'rule'
      : null;

  const candidates = lookupTermCandidates(cachedMultiMap, targetQuery);

  // 1. Exact token match with category filter
  if (categoryFilter) {
    const catMatch = candidates.find((e) => e.category === categoryFilter);
    if (catMatch) return { kind: 'entry', entry: catMatch };
    // Also search all entries in that category by id or name
    const byIdOrName = cachedAllEntries.find(
      (e) =>
        e.category === categoryFilter &&
        (e.id.toLowerCase() === targetQuery ||
          e.id.toLowerCase() === `spell:${targetQuery}` ||
          e.id.toLowerCase() === `prop-${targetQuery}` ||
          e.id.toLowerCase() === `mastery-${targetQuery}` ||
          e.name.toLowerCase() === targetQuery),
    );
    if (byIdOrName) return { kind: 'entry', entry: byIdOrName };
  }

  // 2. Match by exact ID or name across all entries (for `\k:Target\word\\` or fallback)
  const exactAny =
    candidates[0] ??
    cachedAllEntries.find(
      (e) =>
        e.id.toLowerCase() === targetQuery ||
        e.id.toLowerCase() === `spell:${targetQuery}` ||
        e.name.toLowerCase() === targetQuery,
    );
  if (exactAny) return { kind: 'entry', entry: exactAny };

  return null;
};

/**
 * Format a word/phrase and a chosen keyword target into our transferrable plaintext tag syntax:
 * - `\\word\\` to suppress keyword embedding
 * - `\s\word\\` for Spell (or `\s:Spell Name\word\\` if the display word differs)
 * - `\w\word\\` for Weapon Property / Mastery
 * - `\c\word\\` for Condition
 * - `\a\word\\` for Action
 * - `\r\word\\` for Rule / Term
 */
export const formatPlaintextKeywordTag = (
  displayWord: string,
  target: 'none' | GlossaryEntry,
): string => {
  const cleanWord = displayWord.trim() || 'keyword';
  if (target === 'none') {
    return `\\\\${cleanWord}\\\\`;
  }
  const code =
    target.category === 'spell'
      ? 's'
      : target.category === 'weapon'
      ? 'w'
      : target.category === 'condition'
      ? 'c'
      : target.category === 'action'
      ? 'a'
      : 'r';

  const wordLower = cleanWord.toLowerCase();
  const targetLower = target.name.trim().toLowerCase();
  const sameWord =
    wordLower === targetLower || stripPlural(wordLower) === stripPlural(targetLower);

  if (sameWord) {
    return `\\${code}\\${cleanWord}\\\\`;
  }
  return `\\${code}:${target.name}\\${cleanWord}\\\\`;
};

/**
 * Return all relevant keyword candidates for a word/phrase (e.g. "light" -> Light Cantrip,
 * Light Weapon Property, Bright Light, Dim Light, Daylight, etc.), ordered with exact matches first.
 */
export const getKeywordChoicesForToken = (
  glossary: GlossaryTerm[],
  spells: SpellEntry[] | undefined,
  token: string,
  limit = 12,
): GlossaryEntry[] => {
  ensureCaches(glossary, spells);
  const q = token.trim().toLowerCase();
  if (!q) return cachedAllEntries.slice(0, limit);

  const exact = lookupTermCandidates(cachedMultiMap, q);
  const seen = new Set(exact.map((e) => e.id));

  const startsWith: GlossaryEntry[] = [];
  const containsWord: GlossaryEntry[] = [];
  const containsSub: GlossaryEntry[] = [];

  const wordRegex = new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');

  for (const e of cachedAllEntries) {
    if (seen.has(e.id)) continue;
    const nLower = e.name.toLowerCase();
    if (nLower.startsWith(q)) {
      startsWith.push(e);
    } else if (wordRegex.test(e.name)) {
      containsWord.push(e);
    } else if (nLower.includes(q)) {
      containsSub.push(e);
    }
  }

  return [...exact, ...startsWith, ...containsWord, ...containsSub].slice(0, limit);
};

/** Return entries matching a prefix/substring query, sorted by relevance. */
export const searchGlossary = (
  glossary: GlossaryTerm[],
  query: string,
  limit = 8,
  spells?: SpellEntry[],
): GlossaryEntry[] => {
  return getKeywordChoicesForToken(glossary, spells, query, limit);
};
