import type { Character, Library } from './types';

export const DEFAULT_SRD_SOURCE = '2024 SRD';
export const DEFAULT_HOMEBREW_SOURCE = 'Homebrew';
export const PRESET_SOURCES = [DEFAULT_SRD_SOURCE, DEFAULT_HOMEBREW_SOURCE, '2014 5e', 'House Rules'] as const;

type SourcedEntry = {
  id: string;
  name: string;
  sourcePack?: string;
  builtin?: boolean;
};

/**
 * Determine the effective Source Pack of any Library entry.
 * Backward-compatible:
 * - Explicit `sourcePack` always wins.
 * - `builtin: true` (or well-known built-in SRD id prefixes) defaults to '2024 SRD'.
 * - Custom user-added entries without a tag default to 'Homebrew'.
 */
export function getEntrySource(entry: SourcedEntry, category?: keyof Library): string {
  if (entry.sourcePack && entry.sourcePack.trim()) {
    return entry.sourcePack.trim();
  }
  if (entry.builtin === true) return DEFAULT_SRD_SOURCE;
  if (entry.builtin === false) return DEFAULT_HOMEBREW_SOURCE;

  // For categories without `builtin` (spells, items, features, glossary),
  // built-in seeded entries have deterministic ids while user-created entries start with `lib-`, `cust-`, `feat-`, `sp-`, `itm-`, `gl-` etc.
  const id = entry.id || '';
  if (
    id.startsWith('lib-') ||
    id.startsWith('cust-') ||
    id.startsWith('custom-') ||
    id.startsWith('console-')
  ) {
    return DEFAULT_HOMEBREW_SOURCE;
  }
  if (
    category === 'classes' ||
    category === 'species' ||
    category === 'backgrounds' ||
    category === 'basicActions' ||
    category === 'creatures'
  ) {
    return DEFAULT_HOMEBREW_SOURCE;
  }
  return DEFAULT_SRD_SOURCE;
}

/** Collect all unique Source Packs present across the Library plus the standard presets. */
export function getAllLibrarySources(library: Library): string[] {
  const seen = new Set<string>(PRESET_SOURCES);
  const scan = (list: SourcedEntry[] | undefined, cat: keyof Library) => {
    for (const item of list ?? []) {
      const s = getEntrySource(item, cat);
      if (s) seen.add(s);
    }
  };
  scan(library.classes, 'classes');
  scan(library.species, 'species');
  scan(library.backgrounds, 'backgrounds');
  scan(library.features, 'features');
  scan(library.spells, 'spells');
  scan(library.items, 'items');
  scan(library.basicActions, 'basicActions');
  scan(library.glossary, 'glossary');
  scan(library.creatures, 'creatures');
  return Array.from(seen);
}

/**
 * Return the character's ordered enabled Source Packs (earlier = higher priority).
 * Defaults to ['Homebrew', '2024 SRD'] so all existing characters see both SRD 2024 and their Homebrew.
 */
export function getCharacterEnabledSources(character: Character | undefined): string[] {
  if (character?.enabledSources && character.enabledSources.length > 0) {
    return character.enabledSources;
  }
  return [DEFAULT_HOMEBREW_SOURCE, DEFAULT_SRD_SOURCE];
}

/**
 * Filter a Library bucket to entries belonging to the character's enabled sources.
 * When multiple enabled sources define an entry with the same name (case-insensitive),
 * the higher-priority source (earlier in `enabledSources`) wins!
 * Pass `showAll = true` to bypass filtering and see every entry across all sources.
 */
export function filterLibraryBySources<T extends SourcedEntry>(
  list: T[] | undefined,
  category: keyof Library,
  character: Character | undefined,
  showAll = false,
): T[] {
  const items = list ?? [];
  if (showAll) return items;

  const enabled = getCharacterEnabledSources(character);
  const rank = new Map<string, number>();
  enabled.forEach((src, i) => rank.set(src.toLowerCase(), i));

  // Keep only items in enabled sources, deduplicating same-name entries by highest priority source
  const bestByName = new Map<string, { item: T; priority: number }>();
  for (const item of items) {
    const src = getEntrySource(item, category).toLowerCase();
    const prio = rank.get(src);
    if (prio === undefined) continue;
    const key = item.name.trim().toLowerCase();
    const existing = bestByName.get(key);
    if (!existing || prio < existing.priority) {
      bestByName.set(key, { item, priority: prio });
    }
  }
  return Array.from(bestByName.values()).map((v) => v.item);
}

/**
 * Resolve a Library entry by name (case-insensitive), respecting:
 * 1. Explicit `sourcePack` if provided
 * 2. Character's `enabledSources` in priority order
 * 3. Fallback to any matching entry across all sources if not found in enabled sources
 */
export function resolveLibraryByName<T extends SourcedEntry>(
  list: T[] | undefined,
  category: keyof Library,
  name: string,
  enabledSources: string[],
  explicitSourcePack?: string,
): T | undefined {
  const items = list ?? [];
  const target = name.trim().toLowerCase();
  if (!target) return undefined;

  const matches = items.filter((it) => it.name.trim().toLowerCase() === target);
  if (matches.length === 0) return undefined;

  if (explicitSourcePack && explicitSourcePack.trim()) {
    const want = explicitSourcePack.trim().toLowerCase();
    const exact = matches.find((it) => getEntrySource(it, category).toLowerCase() === want);
    if (exact) return exact;
  }

  for (const src of enabledSources) {
    const want = src.toLowerCase();
    const found = matches.find((it) => getEntrySource(it, category).toLowerCase() === want);
    if (found) return found;
  }

  return matches[0];
}

/** Export only entries belonging to a specific Source Pack as a `.codex.json` library bundle. */
export function exportSourcePackJson(library: Library, sourcePack: string): string {
  const want = sourcePack.trim().toLowerCase();
  const pick = <T extends SourcedEntry>(list: T[] | undefined, cat: keyof Library) =>
    (list ?? []).filter((it) => getEntrySource(it, cat).toLowerCase() === want);

  const filteredLibrary: Library = {
    classes: pick(library.classes, 'classes'),
    species: pick(library.species, 'species'),
    backgrounds: pick(library.backgrounds, 'backgrounds'),
    features: pick(library.features, 'features'),
    spells: pick(library.spells, 'spells'),
    items: pick(library.items, 'items'),
    basicActions: pick(library.basicActions, 'basicActions'),
    glossary: pick(library.glossary, 'glossary'),
    creatures: pick(library.creatures, 'creatures'),
  };

  return JSON.stringify(
    {
      version: 1,
      kind: 'library',
      sourcePack,
      exportedAt: Date.now(),
      library: filteredLibrary,
    },
    null,
    2,
  );
}
