import { Link } from 'react-router-dom';
import { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';

function usePersistedSet(storageKey: string): [Set<string>, (next: Set<string> | ((prev: Set<string>) => Set<string>)) => void] {
  const [setState, setSetState] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed.filter((x): x is string => typeof x === 'string'));
      }
    } catch {
      // ignore storage errors
    }
    return new Set();
  });

  const update = useCallback(
    (next: Set<string> | ((prev: Set<string>) => Set<string>)) => {
      setSetState((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        try {
          localStorage.setItem(storageKey, JSON.stringify(Array.from(resolved)));
        } catch {
          // ignore storage errors
        }
        return resolved;
      });
    },
    [storageKey],
  );

  return [setState, update];
}

function usePersistedBool(storageKey: string, defaultValue: boolean): [boolean, (next: boolean | ((prev: boolean) => boolean)) => void] {
  const [val, setVal] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw === 'true') return true;
      if (raw === 'false') return false;
    } catch {
      // ignore
    }
    return defaultValue;
  });

  const update = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setVal((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        try {
          localStorage.setItem(storageKey, String(resolved));
        } catch {
          // ignore
        }
        return resolved;
      });
    },
    [storageKey],
  );

  return [val, update];
}

function usePersistedNullableString(storageKey: string): [string | null, (next: string | null) => void] {
  const [val, setVal] = useState<string | null>(() => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  });

  const update = useCallback(
    (next: string | null) => {
      setVal(next);
      try {
        if (next === null) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, next);
      } catch {
        // ignore
      }
    },
    [storageKey],
  );

  return [val, update];
}
import {
  ArrowLeft, Plus, Trash2, Search, BookMarked, Sparkles, Backpack,
  Wand2, Shield, Leaf, Scroll, Zap, RotateCcw, Share2, Terminal,
  ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useAppStore, uid, downloadJson } from '@/lib/store';
import {
  DEFAULT_SRD_SOURCE,
  DEFAULT_HOMEBREW_SOURCE,
  getAllLibrarySources,
  getEntrySource,
  exportSourcePackJson,
} from '@/lib/sources';
import { SmartInput, SmartTextarea } from '@/components/SmartText';
import { GrantsEditor } from '@/components/GrantsEditor';
import { ResourceCostPicker, type ResourceOption } from '@/components/ResourceCostPicker';
import { WeaponAmmoEditor } from '@/components/WeaponAmmoControls';
import { TransferDialog } from '@/components/TransferDialog';
import { CodexConsoleDialog } from '@/components/CodexConsoleDialog';
import { RollEngineTrigger } from '@/components/RollEngineFloating';
import { CreatureStatblockEditor } from '@/components/CreatureStatblockEditor';
import { CastingTimePicker } from '@/components/CastingTimePicker';
import { WeaponDeliveryAoeEditor } from '@/components/WeaponDeliveryAoeEditor';
import { createBlankCreature, formatCreatureSpeed } from '@/lib/creaturesSeed';
import { PawPrint } from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  GlossaryTerm, SpellEntry, CharacterFeature, FeatureOption, InventoryItem,
  AbilityKey, SourceType, ResetType, ClassResourceDef, CasterType,
  SpeciesEntry, BackgroundEntry, BasicActionEntry,
} from '@/lib/types';
import { ABILITY_KEYS, ABILITY_NAMES } from '@/lib/types';
import { SKILLS, formatWeaponAoe } from '@/lib/rules';
import { WEAPON_MASTERIES } from '@/lib/srd';
import { toast } from 'sonner';

type TabKey =
  | 'classes'
  | 'species'
  | 'backgrounds'
  | 'features'
  | 'spells'
  | 'items'
  | 'basicActions'
  | 'creatures'
  | 'glossary';

const TABS: { key: TabKey; label: string; icon: any }[] = [
  { key: 'classes', label: 'Classes', icon: Shield },
  { key: 'species', label: 'Species', icon: Leaf },
  { key: 'backgrounds', label: 'Backgrounds', icon: Scroll },
  { key: 'features', label: 'Feats & Traits', icon: Sparkles },
  { key: 'spells', label: 'Spells', icon: Wand2 },
  { key: 'items', label: 'Items & Weapons', icon: Backpack },
  { key: 'basicActions', label: 'Basic Actions', icon: Zap },
  { key: 'creatures', label: 'Creature Stat Blocks', icon: PawPrint },
  { key: 'glossary', label: 'Glossary', icon: BookMarked },
];

interface LibrarySourceCtx {
  sourceFilter: string; // 'ALL' or specific sourcePack name
  allSources: string[];
  matchesSource: (entry: { id: string; name: string; sourcePack?: string; builtin?: boolean }, category: keyof import('@/lib/types').Library) => boolean;
}

const LibrarySourceContext = createContext<LibrarySourceCtx>({
  sourceFilter: 'ALL',
  allSources: [DEFAULT_SRD_SOURCE, DEFAULT_HOMEBREW_SOURCE],
  matchesSource: () => true,
});

const useLibrarySource = () => useContext(LibrarySourceContext);

const LibraryPage = () => {
  const [tab, setTab] = useState<TabKey>('classes');

  // Dedicated desktop app shortcut: Ctrl+Tab / Ctrl+Shift+Tab cycles Codex Library tabs
  useEffect(() => {
    const isDesktopApp =
      typeof navigator !== 'undefined' &&
      (/Electron/i.test(navigator.userAgent) ||
        '__TAURI_INTERNALS__' in window ||
        window.location.protocol === 'file:');
    if (!isDesktopApp) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && !e.altKey && !e.metaKey && e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        const delta = e.shiftKey ? -1 : 1;
        setTab((cur) => {
          const idx = TABS.findIndex((t) => t.key === cur);
          return TABS[(idx + delta + TABS.length) % TABS.length].key;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);
  const [transferOpen, setTransferOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const library = useAppStore((s) => s.library);
  const updateLibraryEntry = useAppStore((s) => s.updateLibraryEntry);
  const removeLibraryEntry = useAppStore((s) => s.removeLibraryEntry);
  const updateClass = useAppStore((s) => s.updateClass);
  const removeClass = useAppStore((s) => s.removeClass);
  const characters = useAppStore((s) => s.characters);
  const updateCharacter = useAppStore((s) => s.updateCharacter);

  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [customSourceNames, setCustomSourceNames] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('codex-custom-sources');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [hiddenSources, setHiddenSources] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('codex-hidden-sources');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [newSourceName, setNewSourceName] = useState('');
  const [deleteSourceTarget, setDeleteSourceTarget] = useState<string | null>(null);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [orgSearch, setOrgSearch] = useState('');
  const [orgCategory, setOrgCategory] = useState<'all' | TabKey>('all');
  const [orgSourceFilter, setOrgSourceFilter] = useState<string>('ALL');
  const [orgOnlyNonSrd, setOrgOnlyNonSrd] = useState(true);
  const [orgSelectedKeys, setOrgSelectedKeys] = useState<Set<string>>(new Set());
  const [bulkTargetSource, setBulkTargetSource] = useState<string>(DEFAULT_HOMEBREW_SOURCE);

  const allSources = useMemo(() => {
    const hiddenSet = new Set(hiddenSources.map((s) => s.toLowerCase()));
    const set = new Set<string>([...getAllLibrarySources(library), ...customSourceNames]);
    return Array.from(set).filter((s) => {
      if (s === DEFAULT_SRD_SOURCE || s === DEFAULT_HOMEBREW_SOURCE) return true;
      return !hiddenSet.has(s.toLowerCase());
    });
  }, [library, customSourceNames, hiddenSources]);

  const handleAddSourcePack = () => {
    const trimmed = newSourceName.trim();
    if (!trimmed) return;
    // Un-hide if previously deleted
    if (hiddenSources.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      const nextHidden = hiddenSources.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
      setHiddenSources(nextHidden);
      try { localStorage.setItem('codex-hidden-sources', JSON.stringify(nextHidden)); } catch { /* ignore */ }
    }
    if (!allSources.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      const next = [...customSourceNames, trimmed];
      setCustomSourceNames(next);
      try {
        localStorage.setItem('codex-custom-sources', JSON.stringify(next));
      } catch {
        // ignore
      }
    }
    setBulkTargetSource(trimmed);
    setNewSourceName('');
    toast.success(`Added source pack "${trimmed}"`);
  };

  const countEntriesInSource = useCallback(
    (srcName: string) => {
      const want = srcName.trim().toLowerCase();
      const cats: { key: TabKey; items: { id: string; name: string; sourcePack?: string; builtin?: boolean }[] }[] = [
        { key: 'classes', items: library.classes ?? [] },
        { key: 'species', items: library.species ?? [] },
        { key: 'backgrounds', items: library.backgrounds ?? [] },
        { key: 'features', items: library.features ?? [] },
        { key: 'spells', items: library.spells ?? [] },
        { key: 'items', items: library.items ?? [] },
        { key: 'basicActions', items: library.basicActions ?? [] },
        { key: 'creatures', items: library.creatures ?? [] },
        { key: 'glossary', items: library.glossary ?? [] },
      ];
      let total = 0;
      for (const c of cats) {
        for (const it of c.items) {
          if (getEntrySource(it, c.key).toLowerCase() === want) total++;
        }
      }
      return total;
    },
    [library],
  );

  const handleConfirmDeleteSource = (mode: 'move' | 'delete') => {
    if (!deleteSourceTarget) return;
    const target = deleteSourceTarget;
    const want = target.trim().toLowerCase();
    const cats: { key: TabKey; items: { id: string; name: string; sourcePack?: string; builtin?: boolean }[] }[] = [
      { key: 'classes', items: library.classes ?? [] },
      { key: 'species', items: library.species ?? [] },
      { key: 'backgrounds', items: library.backgrounds ?? [] },
      { key: 'features', items: library.features ?? [] },
      { key: 'spells', items: library.spells ?? [] },
      { key: 'items', items: library.items ?? [] },
      { key: 'basicActions', items: library.basicActions ?? [] },
      { key: 'creatures', items: library.creatures ?? [] },
      { key: 'glossary', items: library.glossary ?? [] },
    ];

    let affected = 0;
    for (const c of cats) {
      for (const it of c.items) {
        if (getEntrySource(it, c.key).toLowerCase() !== want) continue;
        affected++;
        if (mode === 'move') {
          setEntrySourcePack(c.key, it.id, DEFAULT_HOMEBREW_SOURCE);
        } else {
          if (c.key === 'classes') removeClass(it.id);
          else removeLibraryEntry(c.key as Exclude<TabKey, 'classes'>, it.id);
        }
      }
    }

    // Remove from custom sources & hide preset if applicable
    const nextCustom = customSourceNames.filter((s) => s.toLowerCase() !== want);
    setCustomSourceNames(nextCustom);
    try { localStorage.setItem('codex-custom-sources', JSON.stringify(nextCustom)); } catch { /* ignore */ }

    const nextHidden = Array.from(new Set([...hiddenSources, target]));
    setHiddenSources(nextHidden);
    try { localStorage.setItem('codex-hidden-sources', JSON.stringify(nextHidden)); } catch { /* ignore */ }

    // Remove from any character's enabledSources
    for (const ch of Object.values(characters)) {
      if (ch.enabledSources?.some((s) => s.toLowerCase() === want)) {
        const filtered = ch.enabledSources.filter((s) => s.toLowerCase() !== want);
        updateCharacter(ch.id, {
          enabledSources: filtered.length > 0 ? filtered : [DEFAULT_HOMEBREW_SOURCE, DEFAULT_SRD_SOURCE],
        });
      }
    }

    if (sourceFilter.toLowerCase() === want) setSourceFilter('ALL');
    setDeleteSourceTarget(null);
    toast.success(
      mode === 'move'
        ? `Deleted source "${target}" (moved ${affected} entr${affected === 1 ? 'y' : 'ies'} to Homebrew)`
        : `Deleted source "${target}" and ${affected} entr${affected === 1 ? 'y' : 'ies'}`,
    );
  };

  const matchesSource = useCallback(
    (entry: { id: string; name: string; sourcePack?: string; builtin?: boolean }, category: keyof import('@/lib/types').Library) => {
      if (sourceFilter === 'ALL') return true;
      return getEntrySource(entry, category).toLowerCase() === sourceFilter.toLowerCase();
    },
    [sourceFilter],
  );

  const setEntrySourcePack = (category: TabKey, id: string, nextSource: string) => {
    if (category === 'classes') {
      updateClass(id, { sourcePack: nextSource });
    } else {
      updateLibraryEntry(category as Exclude<TabKey, 'classes'>, id, { sourcePack: nextSource } as any);
    }
  };

  const organizerRows = useMemo(() => {
    const cats: { key: TabKey; label: string; items: { id: string; name: string; sourcePack?: string; builtin?: boolean }[] }[] = [
      { key: 'classes', label: 'Class', items: library.classes ?? [] },
      { key: 'species', label: 'Species', items: library.species ?? [] },
      { key: 'backgrounds', label: 'Background', items: library.backgrounds ?? [] },
      { key: 'features', label: 'Feat/Trait', items: library.features ?? [] },
      { key: 'spells', label: 'Spell', items: library.spells ?? [] },
      { key: 'items', label: 'Item', items: library.items ?? [] },
      { key: 'basicActions', label: 'Action', items: library.basicActions ?? [] },
      { key: 'creatures', label: 'Creature', items: library.creatures ?? [] },
      { key: 'glossary', label: 'Glossary', items: library.glossary ?? [] },
    ];
    const q = orgSearch.trim().toLowerCase();
    const rows: { category: TabKey; categoryLabel: string; id: string; name: string; source: string }[] = [];
    for (const c of cats) {
      if (orgCategory !== 'all' && c.key !== orgCategory) continue;
      for (const it of c.items) {
        const src = getEntrySource(it, c.key);
        if (orgOnlyNonSrd && orgSourceFilter === 'ALL' && src === DEFAULT_SRD_SOURCE) continue;
        if (orgSourceFilter !== 'ALL' && src.toLowerCase() !== orgSourceFilter.toLowerCase()) continue;
        if (q && !it.name.toLowerCase().includes(q) && !src.toLowerCase().includes(q)) continue;
        rows.push({ category: c.key, categoryLabel: c.label, id: it.id, name: it.name, source: src });
      }
    }
    return rows;
  }, [library, orgCategory, orgSourceFilter, orgOnlyNonSrd, orgSearch]);

  const selectedShownRows = useMemo(
    () => organizerRows.filter((r) => orgSelectedKeys.has(`${r.category}:${r.id}`)),
    [organizerRows, orgSelectedKeys],
  );

  const toggleOrgRowSelected = (key: string) => {
    setOrgSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectAllShownOrgRows = () => {
    setOrgSelectedKeys((prev) => {
      const next = new Set(prev);
      for (const r of organizerRows) next.add(`${r.category}:${r.id}`);
      return next;
    });
  };

  const clearOrgSelection = () => setOrgSelectedKeys(new Set());

  const handleMoveSelected = () => {
    if (selectedShownRows.length === 0 || !bulkTargetSource) return;
    for (const r of selectedShownRows) {
      setEntrySourcePack(r.category, r.id, bulkTargetSource);
    }
    toast.success(
      `Moved ${selectedShownRows.length} selected entr${selectedShownRows.length === 1 ? 'y' : 'ies'} to "${bulkTargetSource}"`,
    );
    clearOrgSelection();
  };

  const handleExportSourcePack = () => {
    if (sourceFilter === 'ALL') return;
    const json = exportSourcePackJson(library, sourceFilter);
    const slug = sourceFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'source';
    downloadJson(`codex-source-${slug}.codex.json`, json);
    toast.success(`Exported "${sourceFilter}" source pack`);
  };

  return (
    <LibrarySourceContext.Provider value={{ sourceFilter, allSources, matchesSource }}>
    <div className="min-h-screen pb-12">
      <header className="relative border-b border-ink/20 bg-gradient-aged">
        <div className="absolute right-3 top-3 z-10">
          <RollEngineTrigger compact />
        </div>
        <div className="container py-6 space-y-3">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-ink-faded hover:text-oxblood-deep">
            <ArrowLeft className="h-4 w-4" /> Character Vault
          </Link>
          <div className="flex items-end justify-between gap-3 flex-wrap">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl text-ink tracking-wide">The Codex Library</h1>
              <p className="font-script italic text-ink-faded">
                The single source of truth for classes, species, backgrounds, feats, spells, items, and glossary terms — organized by Source Packs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setConsoleOpen(true)}
                className="border-ink/40 bg-parchment-light hover:bg-secondary font-mono text-xs"
                title="Open Codex Command Prompt (Ctrl+`)"
              >
                <Terminal className="mr-1.5 h-4 w-4" /> Console
              </Button>
              <Button
                variant="outline"
                onClick={() => setTransferOpen(true)}
                className="border-oxblood/50 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10"
              >
                <Share2 className="mr-1.5 h-4 w-4" /> Sync &amp; Transfer Library
              </Button>
            </div>
          </div>

          {/* Source Pack Filter & Organizer Bar */}
          <div className="rounded-md border border-ink/25 bg-parchment-light/85 p-2.5 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.7rem] font-display uppercase tracking-wider text-ink-faded mr-1">
                Source:
              </span>
              <button
                type="button"
                onClick={() => setSourceFilter('ALL')}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-display border transition-colors',
                  sourceFilter === 'ALL'
                    ? 'bg-ink text-parchment border-ink font-semibold'
                    : 'bg-parchment border-ink/30 text-ink-faded hover:text-ink',
                )}
              >
                All Sources
              </button>
              {allSources.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSourceFilter(src)}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-display border transition-colors',
                    sourceFilter === src
                      ? 'bg-oxblood text-primary-foreground border-oxblood font-semibold'
                      : 'bg-parchment border-ink/30 text-ink-faded hover:text-ink',
                  )}
                >
                  {src}
                </button>
              ))}
              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                {sourceFilter !== 'ALL' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleExportSourcePack}
                    className="h-7 px-2.5 text-xs border-oxblood/45 bg-parchment text-oxblood-deep hover:bg-oxblood/10"
                  >
                    Export "{sourceFilter}"
                  </Button>
                )}
                {sourceFilter !== 'ALL' &&
                  sourceFilter !== DEFAULT_SRD_SOURCE &&
                  sourceFilter !== DEFAULT_HOMEBREW_SOURCE && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setDeleteSourceTarget(sourceFilter)}
                      className="h-7 px-2.5 text-xs border-destructive/50 bg-parchment text-destructive hover:bg-destructive/10"
                      title={`Delete source pack "${sourceFilter}"`}
                    >
                      <Trash2 className="h-3 w-3 mr-1" /> Delete "{sourceFilter}"
                    </Button>
                  )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setOrganizerOpen((o) => !o)}
                  className={cn(
                    'h-7 px-2.5 text-xs border-ink/35 bg-parchment',
                    organizerOpen && 'border-oxblood bg-oxblood/10 text-oxblood-deep',
                  )}
                >
                  {organizerOpen ? 'Hide' : 'Manage / Reassign Sources'}
                </Button>
              </div>
            </div>

            {organizerOpen && (
              <div className="border-t border-ink/15 pt-2.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 w-full sm:w-auto">
                    <Input
                      value={newSourceName}
                      onChange={(e) => setNewSourceName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddSourcePack(); }}
                      placeholder="New source name..."
                      className="h-7 flex-1 sm:flex-none sm:w-48 text-xs bg-parchment"
                    />
                    <Button type="button" size="sm" onClick={handleAddSourcePack} className="h-7 px-2.5 text-xs bg-oxblood text-primary-foreground shrink-0">
                      <Plus className="h-3 w-3 mr-1" /> Add Source
                    </Button>
                  </div>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-ink-faded">
                    <input
                      type="checkbox"
                      checked={orgOnlyNonSrd}
                      onChange={(e) => setOrgOnlyNonSrd(e.target.checked)}
                      className="accent-oxblood"
                    />
                    <span>Hide built-in 2024 SRD</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={orgSearch}
                    onChange={(e) => setOrgSearch(e.target.value)}
                    placeholder="Search entries..."
                    className="h-7 w-full sm:w-44 text-xs bg-parchment"
                  />
                  <select
                    value={orgCategory}
                    onChange={(e) => setOrgCategory(e.target.value as 'all' | TabKey)}
                    className="h-7 rounded border border-ink/30 bg-parchment px-2 text-xs text-ink"
                  >
                    <option value="all">All Categories</option>
                    {TABS.map((t) => (
                      <option key={t.key} value={t.key}>{t.label}</option>
                    ))}
                  </select>
                  <select
                    value={orgSourceFilter}
                    onChange={(e) => setOrgSourceFilter(e.target.value)}
                    className="h-7 rounded border border-ink/30 bg-parchment px-2 text-xs text-ink"
                    title="Filter list by current source"
                  >
                    <option value="ALL">From: Any Source</option>
                    {allSources.map((s) => (
                      <option key={s} value={s}>From: {s}</option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={selectAllShownOrgRows}
                      disabled={organizerRows.length === 0}
                      className="h-7 px-2 text-[0.7rem] text-ink-faded hover:text-ink"
                    >
                      Tick All ({organizerRows.length})
                    </Button>
                    {orgSelectedKeys.size > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={clearOrgSelection}
                        className="h-7 px-2 text-[0.7rem] text-ink-faded hover:text-oxblood-deep"
                      >
                        Clear
                      </Button>
                    )}
                  </div>

                  <div className="ml-auto flex items-center gap-1.5">
                    <span className="text-ink-faded">
                      Move {selectedShownRows.length} ticked →
                    </span>
                    <select
                      value={bulkTargetSource}
                      onChange={(e) => setBulkTargetSource(e.target.value)}
                      className="h-7 rounded border border-ink/30 bg-parchment px-2 text-xs text-ink"
                    >
                      {allSources.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={selectedShownRows.length === 0}
                      onClick={handleMoveSelected}
                      className="h-7 px-2.5 text-xs border-oxblood/50 text-oxblood-deep disabled:opacity-40"
                    >
                      Move Selected
                    </Button>
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto rounded border border-ink/20 bg-parchment divide-y divide-ink/10">
                  {organizerRows.length === 0 ? (
                    <div className="p-3 text-center italic text-ink-faded">
                      No matching entries. Untick "Hide built-in 2024 SRD" or change filters to see more.
                    </div>
                  ) : (
                    organizerRows.slice(0, 150).map((row) => {
                      const rowKey = `${row.category}:${row.id}`;
                      const checked = orgSelectedKeys.has(rowKey);
                      return (
                        <div
                          key={rowKey}
                          className={cn(
                            'flex items-center justify-between gap-2 px-2.5 py-1.5 transition-colors',
                            checked && 'bg-oxblood/10',
                          )}
                        >
                          <label className="min-w-0 flex-1 flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleOrgRowSelected(rowKey)}
                              className="h-3.5 w-3.5 shrink-0 accent-oxblood"
                            />
                            <span className="shrink-0 rounded bg-ink/10 px-1.5 py-0.5 text-[0.65rem] font-display text-ink-faded">
                              {row.categoryLabel}
                            </span>
                            <span className="truncate font-medium text-ink">{row.name}</span>
                          </label>
                          <select
                            value={row.source}
                            onChange={(e) => {
                              setEntrySourcePack(row.category, row.id, e.target.value);
                              toast.success(`Moved "${row.name}" to ${e.target.value}`);
                            }}
                            className="h-6 shrink-0 rounded border border-ink/30 bg-parchment-light px-1.5 text-[0.7rem] text-ink"
                          >
                            {allSources.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <nav className="flex flex-wrap gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    'rounded-t-md px-4 py-1.5 font-display text-sm transition-colors flex items-center gap-1.5',
                    tab === t.key
                      ? 'bg-oxblood text-primary-foreground'
                      : 'bg-parchment-dark/40 text-ink-faded hover:bg-secondary'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="container py-6 animate-fade-in">
        {tab === 'classes' && <ClassesTab />}
        {tab === 'species' && <SpeciesTab />}
        {tab === 'backgrounds' && <BackgroundsTab />}
        {tab === 'features' && <FeaturesTab />}
        {tab === 'spells' && <SpellsTab />}
        {tab === 'items' && <ItemsTab />}
        {tab === 'basicActions' && <BasicActionsTab />}
        {tab === 'creatures' && <CreaturesTab />}
        {tab === 'glossary' && <GlossaryTab />}
      </main>

      <TransferDialog open={transferOpen} onOpenChange={setTransferOpen} />
      <CodexConsoleDialog open={consoleOpen} onOpenChange={setConsoleOpen} />

      <Dialog open={Boolean(deleteSourceTarget)} onOpenChange={(o) => { if (!o) setDeleteSourceTarget(null); }}>
        <DialogContent className="max-w-md bg-parchment border-ink/40">
          <DialogHeader>
            <DialogTitle className="font-display text-lg text-destructive flex items-center gap-2">
              <Trash2 className="h-4 w-4" />
              Delete Source "{deleteSourceTarget}"?
            </DialogTitle>
            <DialogDescription className="text-xs text-ink-faded">
              {deleteSourceTarget ? (() => {
                const cnt = countEntriesInSource(deleteSourceTarget);
                return cnt > 0
                  ? `Are you sure? This source currently contains ${cnt} Library entr${cnt === 1 ? 'y' : 'ies'}. Choose what to do with them:`
                  : `Are you sure you want to remove the empty source pack "${deleteSourceTarget}"?`;
              })() : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 pt-2">
            {deleteSourceTarget && countEntriesInSource(deleteSourceTarget) > 0 ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleConfirmDeleteSource('move')}
                  className="w-full justify-center border-ink/40 bg-parchment-light hover:bg-secondary text-ink font-display text-xs"
                >
                  Delete Source &amp; Move Entries to "Homebrew" (Safe)
                </Button>
                <Button
                  type="button"
                  onClick={() => handleConfirmDeleteSource('delete')}
                  className="w-full justify-center bg-destructive text-destructive-foreground hover:bg-destructive/90 font-display text-xs"
                >
                  Delete Source &amp; Permanently Delete All {countEntriesInSource(deleteSourceTarget)} Entries
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={() => handleConfirmDeleteSource('delete')}
                className="w-full justify-center bg-destructive text-destructive-foreground hover:bg-destructive/90 font-display text-xs"
              >
                Yes, Delete Source
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeleteSourceTarget(null)}
              className="w-full text-xs text-ink-faded"
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </LibrarySourceContext.Provider>
  );
};

export default LibraryPage;

// ---------------------------------------------------------------------------
// Generic helpers
// ---------------------------------------------------------------------------

const SearchBar = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div className="relative max-w-sm flex-1">
    <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faded" />
    <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-8" />
  </div>
);

const EmptyState = ({ message }: { message: string }) => (
  <div className="parchment-panel rounded-md p-8 text-center text-ink-faded italic">{message}</div>
);

// ---------------------------------------------------------------------------
// Glossary tab
// ---------------------------------------------------------------------------

const GlossaryTab = () => {
  const list = useAppStore((s) => s.library.glossary);
  const add = useAppStore((s) => s.addLibraryEntry);
  const update = useAppStore((s) => s.updateLibraryEntry);
  const remove = useAppStore((s) => s.removeLibraryEntry);
  const resetCategory = useAppStore((s) => s.resetLibraryCategory);
  const [q, setQ] = useState('');
  const [expandedIds, setExpandedIds] = usePersistedSet('ssw-lib-exp-glossary');

  const { matchesSource } = useLibrarySource();
  const filtered = useMemo(
    () => list.filter((g) => matchesSource(g, 'glossary') && (!q || g.name.toLowerCase().includes(q.toLowerCase()))),
    [list, q, matchesSource],
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allExpanded = filtered.length > 0 && filtered.every((g) => expandedIds.has(g.id));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={setQ} placeholder="Search glossary, conditions, masteries, lore..." />
        <Button
          onClick={() => {
            const id = add('glossary', { name: 'New Term', description: '' } as Omit<GlossaryTerm, 'id'>);
            setExpandedIds((prev) => new Set(prev).add(id));
          }}
          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Term
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setExpandedIds(allExpanded ? new Set() : new Set(filtered.map((g) => g.id)))
          }
          disabled={filtered.length === 0}
          className="h-9 border-ink/40 bg-parchment-light hover:bg-secondary text-xs"
        >
          {allExpanded ? (
            <><ChevronsDownUp className="mr-1 h-3.5 w-3.5" /> Minimize All</>
          ) : (
            <><ChevronsUpDown className="mr-1 h-3.5 w-3.5" /> Expand All</>
          )}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            resetCategory('glossary');
            toast.success('Restored default glossary terms');
          }}
          className="border-ink/40 bg-parchment-light hover:bg-secondary"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restore Defaults
        </Button>
      </div>
      <p className="text-xs italic text-ink-faded">
        Glossary names (conditions, weapon masteries, homebrew lore, rules) are auto-underlined with hover descriptions wherever they appear in any text. Type
        <span className="font-mono px-1">\</span> in any description to autocomplete a term.
      </p>
      {filtered.length === 0 ? (
        <EmptyState message="No glossary terms match." />
      ) : (
        <div className="grid gap-2 md:grid-cols-2 items-start">
          {filtered.map((g) => {
            const isExp = expandedIds.has(g.id);
            return (
              <div key={g.id} className="parchment-panel rounded-md p-2.5">
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(g.id)}
                      className="text-ink-faded hover:text-ink shrink-0"
                      title={isExp ? 'Minimize term' : 'Expand term'}
                    >
                      {isExp ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </button>
                    {isExp ? (
                      <SmartInput
                        value={g.name}
                        onValueChange={(v) => update('glossary', g.id, { name: v })}
                        className="font-display flex-1"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleExpanded(g.id)}
                        className="flex-1 min-w-0 flex items-baseline gap-2 text-left"
                      >
                        <span className="font-display text-sm text-ink truncate">{g.name}</span>
                        {(g.aliases?.length ?? 0) > 0 && (
                          <span className="text-[0.65rem] italic text-ink-faded truncate">
                            aka {g.aliases!.join(', ')}
                          </span>
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => remove('glossary', g.id)}
                      className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 shrink-0"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {isExp && (
                    <>
                      <SmartTextarea
                        value={g.description}
                        onValueChange={(v) => update('glossary', g.id, { description: v })}
                        placeholder="Description (use \ to reference other terms)"
                        rows={3}
                        className="bg-parchment-light border-ink/30"
                      />
                      <Input
                        value={(g.aliases ?? []).join(', ')}
                        onChange={(e) =>
                          update('glossary', g.id, {
                            aliases: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          })
                        }
                        placeholder="Aliases (comma-separated)"
                        className="text-xs"
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Spells tab
// ---------------------------------------------------------------------------

const SpellsTab = () => {
  const list = useAppStore((s) => s.library.spells);
  const add = useAppStore((s) => s.addLibraryEntry);
  const update = useAppStore((s) => s.updateLibraryEntry);
  const remove = useAppStore((s) => s.removeLibraryEntry);
  const resetCategory = useAppStore((s) => s.resetLibraryCategory);
  const [q, setQ] = useState('');
  const [openId, setOpenId] = usePersistedNullableString('ssw-lib-open-spell');

  const { matchesSource } = useLibrarySource();
  const filtered = useMemo(
    () =>
      list
        .filter((s) => matchesSource(s, 'spells') && (!q || s.name.toLowerCase().includes(q.toLowerCase()) || s.school.toLowerCase().includes(q.toLowerCase())))
        .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)),
    [list, q, matchesSource],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={setQ} placeholder="Search spells by name or school..." />
        <Button
          onClick={() => {
            const id = add('spells', {
              name: 'New Spell', level: 0, school: 'Evocation',
              castingTime: 'Action', range: '60 ft', components: 'V, S',
              duration: 'Instantaneous', description: '',
            } as Omit<SpellEntry, 'id'>);
            setOpenId(id);
          }}
          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Spell
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            resetCategory('spells');
            toast.success('Restored default spells');
          }}
          className="border-ink/40 bg-parchment-light hover:bg-secondary"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restore Defaults
        </Button>
      </div>
      {filtered.length === 0 ? (
        <EmptyState message="No spells match. Add a homebrew spell or restore defaults." />
      ) : (
        <div className="space-y-2">
          {filtered.map((s) => {
            const open = openId === s.id;
            return (
              <div key={s.id} className="parchment-panel rounded-md p-3">
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setOpenId(open ? null : s.id)}
                      className="font-display text-base text-ink hover:text-oxblood-deep flex-1 text-left"
                    >
                      {s.name}{' '}
                      <span className="text-xs italic text-ink-faded">
                        — {s.level === 0 ? 'Cantrip' : `L${s.level}`} · {s.school}
                        {s.spellLists?.length ? ` (${s.spellLists.join(', ')})` : ''}
                      </span>
                    </button>
                    <button
                      onClick={() => remove('spells', s.id)}
                      className="rounded p-1.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {!open && s.description && (
                    <p className="text-sm text-ink-faded line-clamp-2">{s.description}</p>
                  )}
                  {open && (
                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <SmartInput value={s.name} onValueChange={(v) => update('spells', s.id, { name: v })} placeholder="Name" />
                        <Input
                          type="number" min={0} max={9} value={s.level}
                          onChange={(e) => update('spells', s.id, { level: parseInt(e.target.value || '0', 10) })}
                          placeholder="Level"
                        />
                        <select
                          value={s.school}
                          onChange={(e) => update('spells', s.id, { school: e.target.value as import('@/lib/types').SpellSchool })}
                          className="w-full rounded-sm border border-ink/40 bg-parchment-light px-2 py-1.5 text-sm text-ink"
                        >
                          {['Abjuration','Conjuration','Divination','Enchantment','Evocation','Illusion','Necromancy','Transmutation'].map((sch) => (
                            <option key={sch} value={sch}>{sch}</option>
                          ))}
                        </select>
                        <CastingTimePicker
                          value={s.castingTime}
                          onChange={(v) => update('spells', s.id, { castingTime: v })}
                        />
                        <SmartInput value={s.range} onValueChange={(v) => update('spells', s.id, { range: v })} placeholder="Range" />
                        <SmartInput value={s.components} onValueChange={(v) => update('spells', s.id, { components: v })} placeholder="Components" />
                        <SmartInput value={s.duration} onValueChange={(v) => update('spells', s.id, { duration: v })} placeholder="Duration" />
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={s.concentration ?? false}
                            onChange={(e) => update('spells', s.id, { concentration: e.target.checked })}
                            className="accent-oxblood"
                          />
                          Concentration
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={s.ritual ?? false}
                            onChange={(e) => update('spells', s.id, { ritual: e.target.checked })}
                            className="accent-oxblood"
                          />
                          Ritual
                        </label>
                      </div>
                      <SpellListsField
                        value={s.spellLists ?? []}
                        onChange={(v) => update('spells', s.id, { spellLists: v.length ? v : undefined })}
                      />
                      <SmartTextarea
                        value={s.description}
                        onValueChange={(v) => update('spells', s.id, { description: v })}
                        placeholder="Description"
                        rows={3}
                        className="bg-parchment-light border-ink/30"
                      />
                      <SmartTextarea
                        value={s.higherLevels ?? ''}
                        onValueChange={(v) => update('spells', s.id, { higherLevels: v || undefined })}
                        placeholder="At Higher Levels (scaling)"
                        rows={2}
                        className="bg-parchment-light border-ink/30"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Features / Feats tab
// ---------------------------------------------------------------------------

const SOURCES: SourceType[] = ['feat', 'custom', 'class', 'species', 'background'];
const RESETS: ResetType[] = ['none', 'short', 'long', 'dawn'];

const FeaturesTab = () => {
  const list = useAppStore((s) => s.library.features);
  const add = useAppStore((s) => s.addLibraryEntry);
  const update = useAppStore((s) => s.updateLibraryEntry);
  const remove = useAppStore((s) => s.removeLibraryEntry);
  const resetCategory = useAppStore((s) => s.resetLibraryCategory);
  const [q, setQ] = useState('');
  const [expandedIds, setExpandedIds] = usePersistedSet('ssw-lib-exp-features');

  const { matchesSource } = useLibrarySource();
  const filtered = useMemo(
    () => list.filter((f) => matchesSource(f, 'features') && (!q || f.name.toLowerCase().includes(q.toLowerCase()))),
    [list, q, matchesSource],
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allExpanded = filtered.length > 0 && filtered.every((f) => expandedIds.has(f.id));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={setQ} placeholder="Search feats & special traits..." />
        <Button
          onClick={() => {
            const id = add('features', { name: 'New Feat / Trait', source: 'feat', description: '', reset: 'none' } as Omit<CharacterFeature, 'id'>);
            setExpandedIds((prev) => new Set(prev).add(id));
          }}
          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Feat / Trait
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setExpandedIds(allExpanded ? new Set() : new Set(filtered.map((f) => f.id)))
          }
          disabled={filtered.length === 0}
          className="h-9 border-ink/40 bg-parchment-light hover:bg-secondary text-xs"
        >
          {allExpanded ? (
            <><ChevronsDownUp className="mr-1 h-3.5 w-3.5" /> Minimize All</>
          ) : (
            <><ChevronsUpDown className="mr-1 h-3.5 w-3.5" /> Expand All</>
          )}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            resetCategory('features');
            toast.success('Restored default feats');
          }}
          className="border-ink/40 bg-parchment-light hover:bg-secondary"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restore Defaults
        </Button>
      </div>
      <p className="text-xs italic text-ink-faded">
        Standalone feats, boons, and special traits that can be added to any character. (Class, Species, and Background features live inside their own tabs and auto-sync to characters.)
      </p>
      {filtered.length === 0 ? (
        <EmptyState message="No feat or trait templates match." />
      ) : (
        <div className="space-y-1.5">
          {filtered.map((f) => {
            const isExp = expandedIds.has(f.id);
            return (
              <div key={f.id} className="parchment-panel rounded-md p-2.5">
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(f.id)}
                      className="text-ink-faded hover:text-ink shrink-0"
                      title={isExp ? 'Minimize feat' : 'Expand feat'}
                    >
                      {isExp ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </button>
                    {isExp ? (
                      <>
                        <SmartInput
                          value={f.name}
                          onValueChange={(v) => update('features', f.id, { name: v })}
                          className="font-display flex-1"
                        />
                        <select
                          value={f.source}
                          onChange={(e) => update('features', f.id, { source: e.target.value as SourceType })}
                          className="rounded-sm border border-ink/40 bg-parchment-light px-2 py-1.5 text-sm"
                        >
                          {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleExpanded(f.id)}
                        className="flex-1 min-w-0 flex items-center gap-2 text-left flex-wrap"
                      >
                        <span className="font-display text-sm text-ink truncate">{f.name}</span>
                        <span className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.2 text-[0.62rem] uppercase text-ink-faded">
                          {f.sourceLabel || f.source}
                        </span>
                        {f.usesFormula && (
                          <span className="text-[0.65rem] font-mono text-oxblood-deep">
                            {f.usesFormula}/{f.reset ?? 'none'}
                          </span>
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => remove('features', f.id)}
                      className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 shrink-0"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {isExp && (
                    <>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <Input
                          value={f.sourceLabel ?? ''}
                          onChange={(e) => update('features', f.id, { sourceLabel: e.target.value })}
                          placeholder="Source label (e.g. Origin Feat, General Feat)"
                        />
                        <Input
                          value={f.usesFormula ?? ''}
                          onChange={(e) => update('features', f.id, { usesFormula: e.target.value })}
                          placeholder="Uses (3, PB, 1+CHA)"
                          className="font-mono text-sm"
                        />
                        <select
                          value={f.reset ?? 'none'}
                          onChange={(e) => update('features', f.id, { reset: e.target.value as ResetType })}
                          className="rounded-sm border border-ink/40 bg-parchment-light px-2 py-1.5 text-sm"
                        >
                          {RESETS.map((r) => <option key={r} value={r}>{r} rest</option>)}
                        </select>
                      </div>
                      {f.reset && f.reset !== 'none' && (
                        <Input
                          value={f.rechargeFormula ?? ''}
                          onChange={(e) => update('features', f.id, { rechargeFormula: e.target.value })}
                          placeholder="Recharge amount (blank = all; e.g. 1, 1d4, PB)"
                          className="font-mono text-sm"
                        />
                      )}
                      <SmartTextarea
                        value={f.description}
                        onValueChange={(v) => update('features', f.id, { description: v })}
                        placeholder="Description"
                        rows={3}
                        className="bg-parchment-light border-ink/30"
                      />
                      <GrantsEditor
                        grants={f.grants}
                        onChange={(grants) => update('features', f.id, { grants })}
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Items & Weapons tab
// ---------------------------------------------------------------------------

const ABIL: AbilityKey[] = ABILITY_KEYS;

const ItemsTab = () => {
  const list = useAppStore((s) => s.library.items);
  const add = useAppStore((s) => s.addLibraryEntry);
  const update = useAppStore((s) => s.updateLibraryEntry);
  const remove = useAppStore((s) => s.removeLibraryEntry);
  const resetCategory = useAppStore((s) => s.resetLibraryCategory);
  const [q, setQ] = useState('');
  const [openId, setOpenId] = usePersistedNullableString('ssw-lib-open-item');

  const { matchesSource } = useLibrarySource();
  const filtered = useMemo(
    () => list.filter((i) => matchesSource(i, 'items') && (!q || i.name.toLowerCase().includes(q.toLowerCase()))),
    [list, q, matchesSource],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={setQ} placeholder="Search weapons, armor, potions, magic items..." />
        <Button
          onClick={() => {
            const id = add('items', { name: 'New Item', qty: 1 } as Omit<InventoryItem, 'id'>);
            setOpenId(id);
          }}
          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Item / Weapon
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            resetCategory('items');
            toast.success('Restored default items & weapons');
          }}
          className="border-ink/40 bg-parchment-light hover:bg-secondary"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restore Defaults
        </Button>
      </div>
      {filtered.length === 0 ? (
        <EmptyState message="No item templates match." />
      ) : (
        <div className="space-y-2">
          {filtered.map((i) => {
            const open = openId === i.id;
            return (
              <div key={i.id} className="parchment-panel rounded-md p-3">
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setOpenId(open ? null : i.id)}
                      className="font-display text-base text-ink hover:text-oxblood-deep flex-1 text-left"
                    >
                      {i.name}
                      {i.weapon ? (
                        <span className="text-xs italic text-oxblood-deep ml-2">
                          Weapon ·{' '}
                          {i.weapon.attackMode === 'save'
                            ? `${i.weapon.saveDc ? `DC ${i.weapon.saveDc} ` : ''}${(i.weapon.saveAbility ?? 'dex').toUpperCase()} save · `
                            : ''}
                          {i.weapon.damageDice} {i.weapon.damageType}
                          {formatWeaponAoe(i.weapon) ? ` · ${formatWeaponAoe(i.weapon)}` : ''}
                          {i.weapon.rangeNormal
                            ? ` · ${i.weapon.rangeNormal}${i.weapon.rangeLong ? `/${i.weapon.rangeLong}` : ''} ft`
                            : ''}
                        </span>
                      ) : (
                        <span className="text-xs italic text-ink-faded ml-2">Gear / Item</span>
                      )}
                    </button>
                    <button
                      onClick={() => remove('items', i.id)}
                      className="rounded p-1.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {!open && i.description && (
                    <p className="text-xs text-ink-faded line-clamp-2">{i.description}</p>
                  )}
                  {open && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center gap-2">
                        <SmartInput value={i.name} onValueChange={(v) => update('items', i.id, { name: v })} className="font-display flex-1" />
                        <Input type="number" min={1} value={i.qty} onChange={(e) => update('items', i.id, { qty: Math.max(1, parseInt(e.target.value || '1', 10)) })} className="w-16 text-center" title="Default Quantity" />
                        <Input type="number" step="0.1" placeholder="lb" value={i.weight ?? ''} onChange={(e) => update('items', i.id, { weight: e.target.value ? parseFloat(e.target.value) : undefined })} className="w-16 text-center" title="Weight (lb)" />
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={i.attunable ?? false} onChange={(e) => update('items', i.id, { attunable: e.target.checked })} className="accent-oxblood" />
                          Attunable
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={i.equipped ?? false} onChange={(e) => update('items', i.id, { equipped: e.target.checked })} className="accent-oxblood" />
                          Equipped by default
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={!!i.weapon}
                            onChange={(e) => update('items', i.id, { weapon: e.target.checked ? { ability: 'str', damageDice: '1d6', damageType: 'slashing', proficient: true } : undefined })}
                            className="accent-oxblood"
                          />
                          This is a weapon
                        </label>
                      </div>
                      {i.weapon && (
                        <div className="rounded-sm border border-ink/20 bg-parchment-light/50 p-2 space-y-2">
                          <div className="text-xs font-display uppercase tracking-wider text-ink-faded">Weapon stats</div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
                            <label className="flex flex-col text-ink-faded">
                              Ability
                              <select
                                value={i.weapon.ability}
                                onChange={(e) => update('items', i.id, { weapon: { ...i.weapon!, ability: e.target.value as AbilityKey } })}
                                className="mt-0.5 rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 uppercase"
                              >
                                {ABIL.map((a) => <option key={a} value={a}>{a}</option>)}
                              </select>
                            </label>
                            <label className="flex flex-col text-ink-faded">
                              Damage
                              <Input value={i.weapon.damageDice} onChange={(e) => update('items', i.id, { weapon: { ...i.weapon!, damageDice: e.target.value } })} className="mt-0.5 h-8" />
                            </label>
                            <label className="flex flex-col text-ink-faded">
                              Type
                              <Input value={i.weapon.damageType} onChange={(e) => update('items', i.id, { weapon: { ...i.weapon!, damageType: e.target.value } })} className="mt-0.5 h-8" />
                            </label>
                            <label className="flex flex-col text-ink-faded">
                              Bonus
                              <Input type="number" value={i.weapon.bonus ?? 0} onChange={(e) => update('items', i.id, { weapon: { ...i.weapon!, bonus: parseInt(e.target.value || '0', 10) } })} className="mt-0.5 h-8" />
                            </label>
                          </div>
                          <div className="grid gap-2 grid-cols-2 text-xs">
                            <label className="flex flex-col text-ink-faded">
                              Normal Range (ft)
                              <Input
                                type="number"
                                min={0}
                                value={i.weapon.rangeNormal ?? ''}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  update('items', i.id, {
                                    weapon: { ...i.weapon!, rangeNormal: e.target.value === '' || Number.isNaN(n) || n <= 0 ? undefined : n },
                                  });
                                }}
                                placeholder="e.g. 80"
                                className="mt-0.5 h-8"
                              />
                            </label>
                            <label className="flex flex-col text-ink-faded">
                              Long Range (ft)
                              <Input
                                type="number"
                                min={0}
                                value={i.weapon.rangeLong ?? ''}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  update('items', i.id, {
                                    weapon: { ...i.weapon!, rangeLong: e.target.value === '' || Number.isNaN(n) || n <= 0 ? undefined : n },
                                  });
                                }}
                                placeholder="e.g. 320"
                                className="mt-0.5 h-8"
                              />
                            </label>
                          </div>
                          <WeaponDeliveryAoeEditor
                            value={{
                              attackMode: i.weapon.attackMode,
                              saveAbility: i.weapon.saveAbility,
                              saveDc: i.weapon.saveDc,
                              saveHalfOnSuccess: i.weapon.saveHalfOnSuccess,
                              aoe: i.weapon.aoe,
                            }}
                            onChange={(patch) =>
                              update('items', i.id, {
                                weapon: { ...i.weapon!, ...patch },
                              })
                            }
                          />
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <label className="flex items-center gap-1.5">
                              <input type="checkbox" checked={i.weapon.proficient ?? false} onChange={(e) => update('items', i.id, { weapon: { ...i.weapon!, proficient: e.target.checked } })} className="accent-oxblood" />
                              Proficient
                            </label>
                            <label className="flex items-center gap-1.5" title="Add ability modifier to weapon damage">
                              <input type="checkbox" checked={i.weapon.addAbilityToDamage !== false} onChange={(e) => update('items', i.id, { weapon: { ...i.weapon!, addAbilityToDamage: e.target.checked } })} className="accent-oxblood" />
                              Ability Mod to Dmg
                            </label>
                            <label className="flex items-center gap-1.5 flex-1">
                              Mastery:
                              <select
                                value={i.weapon.masteryId ?? ''}
                                onChange={(e) => update('items', i.id, { weapon: { ...i.weapon!, masteryId: e.target.value || undefined } })}
                                className="flex-1 rounded-sm border border-ink/40 bg-parchment-light px-1.5 py-0.5"
                              >
                                <option value="">— none —</option>
                                {WEAPON_MASTERIES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                              </select>
                            </label>
                          </div>
                          <WeaponAmmoEditor
                            value={i.weapon.ammo}
                            onChange={(ammo) => update('items', i.id, { weapon: { ...i.weapon!, ammo } })}
                          />
                        </div>
                      )}
                      <SmartTextarea
                        value={i.description ?? ''}
                        onValueChange={(v) => update('items', i.id, { description: v })}
                        placeholder="Description (use \ to reference glossary)"
                        rows={3}
                        className="bg-parchment-light border-ink/30"
                      />
                      <SmartTextarea
                        value={i.notes ?? ''}
                        onValueChange={(v) => update('items', i.id, { notes: v })}
                        placeholder="Quick notes / properties"
                        rows={1}
                        className="bg-parchment-light border-ink/30 text-xs"
                      />
                      <div className="rounded-sm border border-ink/20 bg-parchment-light/50 p-2 space-y-2">
                        <div className="text-xs font-display uppercase tracking-wider text-ink-faded">Charges</div>
                        <div className="grid gap-2 sm:grid-cols-3 text-xs">
                          <label className="flex flex-col text-ink-faded">
                            Max (uses formula)
                            <Input
                              value={i.usesFormula ?? ''}
                              onChange={(e) => update('items', i.id, { usesFormula: e.target.value || undefined })}
                              placeholder="3, PB, 1 + CHA"
                              className="mt-0.5 h-8 font-mono"
                            />
                          </label>
                          <label className="flex flex-col text-ink-faded">
                            Reset
                            <select
                              value={i.reset ?? 'none'}
                              onChange={(e) => update('items', i.id, { reset: e.target.value as ResetType })}
                              className="mt-0.5 h-8 rounded-sm border border-ink/40 bg-parchment-light px-2"
                            >
                              {RESETS.map((r) => <option key={r} value={r}>{r} rest</option>)}
                            </select>
                          </label>
                          {i.reset && i.reset !== 'none' && (
                            <label className="flex flex-col text-ink-faded">
                              Recharge amount
                              <Input
                                value={i.rechargeFormula ?? ''}
                                onChange={(e) => update('items', i.id, { rechargeFormula: e.target.value || undefined })}
                                placeholder="all, 1, 1d4"
                                className="mt-0.5 h-8 font-mono"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                      <GrantsEditor
                        grants={i.grants}
                        onChange={(grants) => update('items', i.id, { grants })}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// SpellListsField — multi-select chips of class names
// ---------------------------------------------------------------------------

const SpellListsField = ({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) => {
  const classes = useAppStore((s) => s.library.classes);
  const allNames = useMemo(() => classes.map((c) => c.name), [classes]);
  const toggle = (name: string) => {
    if (value.includes(name)) onChange(value.filter((n) => n !== name));
    else onChange([...value, name]);
  };
  return (
    <div>
      <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded mb-1">Spell Lists</div>
      <div className="flex flex-wrap gap-1">
        {allNames.length === 0 && (
          <span className="text-xs italic text-ink-faded">No classes in library — add some in the Classes tab.</span>
        )}
        {allNames.map((name) => {
          const on = value.includes(name);
          return (
            <button
              key={name}
              type="button"
              onClick={() => toggle(name)}
              className={cn(
                'rounded-full border px-2 py-0.5 text-xs transition-colors',
                on
                  ? 'bg-oxblood text-primary-foreground border-oxblood'
                  : 'border-ink/40 bg-parchment-light text-ink-faded hover:bg-secondary'
              )}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Classes tab — fully editable & open to homebrew
// ---------------------------------------------------------------------------

const CASTERS: CasterType[] = ['none', 'full', 'half', 'third', 'pact'];
const HIT_DICE = [6, 8, 10, 12];

const ClassesTab = () => {
  const allClasses = useAppStore((s) => s.library.classes);
  const { matchesSource } = useLibrarySource();
  const classes = useMemo(
    () => allClasses.filter((cls) => matchesSource(cls, 'classes')),
    [allClasses, matchesSource],
  );
  const addClass = useAppStore((s) => s.addClass);
  const updateClass = useAppStore((s) => s.updateClass);
  const removeClass = useAppStore((s) => s.removeClass);
  const resetClasses = useAppStore((s) => s.resetClasses);
  const addSubclass = useAppStore((s) => s.addSubclass);
  const updateSubclass = useAppStore((s) => s.updateSubclass);
  const removeSubclass = useAppStore((s) => s.removeSubclass);
  const addClassFeature = useAppStore((s) => s.addClassFeature);
  const updateClassFeature = useAppStore((s) => s.updateClassFeature);
  const removeClassFeature = useAppStore((s) => s.removeClassFeature);

  const [selectedId, setSelectedId] = useState<string | null>(classes[0]?.id ?? null);
  const [resourcesOpen, setResourcesOpen] = usePersistedBool('ssw-lib-cls-resources-open', true);
  const [expandedSubIds, setExpandedSubIds] = usePersistedSet('ssw-lib-exp-subclasses');

  const toggleSubExpanded = (subId: string) => {
    setExpandedSubIds((prev) => {
      const next = new Set(prev);
      if (next.has(subId)) next.delete(subId);
      else next.add(subId);
      return next;
    });
  };
  const rawSelected = classes.find((c) => c.id === selectedId) ?? classes[0] ?? null;
  const selected = useMemo(
    () =>
      rawSelected
        ? {
            ...rawSelected,
            primaryAbility: rawSelected.primaryAbility ?? [],
            saves: rawSelected.saves ?? [],
            resources: rawSelected.resources ?? [],
            features: rawSelected.features ?? [],
            subclasses: (rawSelected.subclasses ?? []).map((sb) => ({
              ...sb,
              features: sb.features ?? [],
            })),
            hitDie: rawSelected.hitDie ?? 8,
            caster: rawSelected.caster ?? 'none',
          }
        : null,
    [rawSelected],
  );

  const classResourceOptions = useMemo<ResourceOption[]>(() => {
    if (!selected) return [];
    const list: ResourceOption[] = [];
    for (const r of selected.resources) {
      if (r.name.trim()) list.push({ id: r.id, name: r.name.trim() });
    }
    for (const f of selected.features) {
      if (f.usesFormula?.trim() && f.name.trim()) {
        list.push({ id: f.id, name: f.name.trim() });
      }
    }
    return list;
  }, [selected]);

  const handleAddClassResource = () => {
    if (!selected) return;
    const newRes: ClassResourceDef = {
      id: `res-${uid()}`,
      name: 'Class Points',
      minLevel: 1,
      scalingMode: 'formula',
      formula: 'LEVEL',
      levelTiers: [
        { level: 1, value: 2 },
        { level: 5, value: 3 },
        { level: 11, value: 4 },
        { level: 17, value: 5 },
      ],
      reset: 'short',
    };
    updateClass(selected.id, { resources: [...selected.resources, newRes] });
  };

  const handleUpdateClassResource = (rid: string, patch: Partial<ClassResourceDef>) => {
    if (!selected) return;
    updateClass(selected.id, {
      resources: selected.resources.map((r) => (r.id === rid ? { ...r, ...patch } : r)),
    });
  };

  const handleRemoveClassResource = (rid: string) => {
    if (!selected) return;
    const next = selected.resources.filter((r) => r.id !== rid);
    updateClass(selected.id, { resources: next.length > 0 ? next : undefined });
  };

  return (
    <div className="grid gap-3 md:grid-cols-[260px,1fr]">
      <aside className="parchment-panel rounded-md p-2 space-y-1 h-fit">
        <div className="relative z-10 space-y-1">
          <div className="flex gap-1">
            <Button
              size="sm"
              onClick={() => {
                const id = addClass({ name: 'New Class' });
                setSelectedId(id);
              }}
              className="flex-1 bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
            >
              <Plus className="mr-1 h-3.5 w-3.5" /> Class
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                resetClasses();
                toast.success('Restored default classes & features');
              }}
              className="border-ink/40 bg-parchment-light hover:bg-secondary"
              title="Restore default classes & features"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="ink-divider my-1" />
          {classes.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={cn(
                'w-full rounded-sm px-2 py-1 text-left font-display text-sm transition-colors flex items-center justify-between',
                selected?.id === c.id ? 'bg-oxblood text-primary-foreground' : 'hover:bg-secondary text-ink'
              )}
            >
              <span className="truncate">{c.name}</span>
              <span className="text-[0.6rem] uppercase opacity-70 shrink-0">
                {(c.resources ?? []).length > 0 ? `${(c.resources ?? []).length} res · ` : ''}
                {(c.features ?? []).length} feat.
              </span>
            </button>
          ))}
        </div>
      </aside>

      {!selected ? (
        <EmptyState message="Select or create a class." />
      ) : (
        <div className="parchment-panel rounded-md p-3 space-y-3">
          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <SmartInput
                value={selected.name}
                onValueChange={(v) => updateClass(selected.id, { name: v })}
                className="font-display text-lg flex-1 min-w-40"
              />
              <button
                onClick={() => {
                  if (confirm(`Delete class "${selected.name}"?`)) {
                    removeClass(selected.id);
                    setSelectedId(classes.find((c) => c.id !== selected.id)?.id ?? null);
                  }
                }}
                className="rounded p-1.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                aria-label="Delete class"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-4 text-xs">
              <label className="flex flex-col text-ink-faded">
                Hit Die
                <select
                  value={selected.hitDie}
                  onChange={(e) => updateClass(selected.id, { hitDie: parseInt(e.target.value, 10) })}
                  className="mt-0.5 rounded-sm border border-ink/40 bg-parchment-light px-2 py-1"
                >
                  {HIT_DICE.map((d) => <option key={d} value={d}>d{d}</option>)}
                </select>
              </label>
              <label className="flex flex-col text-ink-faded" title="Optional level-based Hit Die upgrades, e.g. 11:d10, 17:d12">
                Hit Die Scaling
                <Input
                  defaultValue={(selected.hitDieByLevel ?? []).map((t) => `${t.level}:d${t.hitDie}`).join(', ')}
                  key={`${selected.id}-hdbl-${(selected.hitDieByLevel ?? []).length}`}
                  placeholder="e.g. 11:d10"
                  onBlur={(e) => {
                    const parsed = e.target.value
                      .split(',')
                      .map((part) => part.trim().match(/^(\d+)\s*[:=]\s*d?(6|8|10|12)$/i))
                      .filter((m): m is RegExpMatchArray => Boolean(m))
                      .map((m) => ({ level: parseInt(m[1], 10), hitDie: parseInt(m[2], 10) }));
                    updateClass(selected.id, { hitDieByLevel: parsed.length > 0 ? parsed : undefined });
                  }}
                  className="mt-0.5 h-7 w-28 text-xs bg-parchment-light border-ink/40"
                />
              </label>
              <label className="flex flex-col text-ink-faded">
                Caster
                <select
                  value={selected.caster}
                  onChange={(e) => updateClass(selected.id, { caster: e.target.value as CasterType })}
                  className="mt-0.5 rounded-sm border border-ink/40 bg-parchment-light px-2 py-1"
                >
                  {CASTERS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="flex flex-col text-ink-faded">
                Primary Ability (e.g. str,dex)
                <Input
                  value={selected.primaryAbility.join(',')}
                  onChange={(e) => updateClass(selected.id, {
                    primaryAbility: e.target.value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) as AbilityKey[],
                  })}
                  className="mt-0.5 h-8"
                />
              </label>
              <label className="flex flex-col text-ink-faded">
                Saves (e.g. str,con)
                <Input
                  value={selected.saves.join(',')}
                  onChange={(e) => updateClass(selected.id, {
                    saves: e.target.value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) as AbilityKey[],
                  })}
                  className="mt-0.5 h-8"
                />
              </label>
            </div>

            {/* Unique Class Resources Editor */}
            <div className="rounded-sm border border-oxblood/30 bg-parchment-light/70 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setResourcesOpen((v) => !v)}
                  className="font-display text-sm text-oxblood-deep flex items-center gap-1.5 hover:opacity-80"
                >
                  {resourcesOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-ink-faded" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-ink-faded" />
                  )}
                  <Zap className="h-3.5 w-3.5" /> Unique Class Resources ({selected.resources.length})
                  {!resourcesOpen && selected.resources.length > 0 && (
                    <span className="text-xs font-sans text-ink-faded font-normal ml-1">
                      — {selected.resources.map((r) => r.name).join(', ')}
                    </span>
                  )}
                </button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    handleAddClassResource();
                    setResourcesOpen(true);
                  }}
                  className="h-7 px-2 text-xs border-oxblood/50 bg-parchment text-oxblood-deep hover:bg-oxblood/10"
                >
                  <Plus className="mr-1 h-3 w-3" /> Add Resource
                </Button>
              </div>
              {resourcesOpen && (selected.resources.length === 0 ? (
                <p className="text-xs italic text-ink-faded">
                  No unique class resources yet (e.g. Aether Points, Grit, Rune Charges). Click + Add Resource to define one with formula or level-table scaling.
                </p>
              ) : (
                <div className="space-y-2">
                  {selected.resources.map((res) => (
                    <div
                      key={res.id}
                      className="rounded-sm border border-ink/25 bg-parchment p-2.5 space-y-2 text-xs"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <Input
                          value={res.name}
                          onChange={(e) => handleUpdateClassResource(res.id, { name: e.target.value })}
                          placeholder="Resource name"
                          className="h-8 font-display flex-1 min-w-36 bg-parchment-light"
                        />
                        <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded">
                          Unlock Lv
                          <Input
                            type="number"
                            min={1}
                            max={20}
                            value={res.minLevel ?? 1}
                            onChange={(e) =>
                              handleUpdateClassResource(res.id, {
                                minLevel: Math.max(1, Math.min(20, parseInt(e.target.value || '1', 10))),
                              })
                            }
                            className="w-12 h-8 text-center bg-parchment-light"
                          />
                        </label>
                        <select
                          value={res.reset}
                          onChange={(e) =>
                            handleUpdateClassResource(res.id, { reset: e.target.value as ResetType })
                          }
                          className="h-8 rounded-sm border border-ink/40 bg-parchment-light px-1.5 text-xs"
                        >
                          <option value="short">Short Rest</option>
                          <option value="long">Long Rest</option>
                          <option value="dawn">Dawn</option>
                          <option value="none">Manual</option>
                        </select>
                        <Input
                          value={res.dieLabel ?? ''}
                          onChange={(e) =>
                            handleUpdateClassResource(res.id, { dieLabel: e.target.value || undefined })
                          }
                          placeholder="Tag / Die (e.g. 1d8)"
                          className="w-28 h-8 text-xs bg-parchment-light"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveClassResource(res.id)}
                          className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                          title="Delete resource"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                          Scaling:
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateClassResource(res.id, { scalingMode: 'formula' })}
                          className={cn(
                            'rounded-sm border px-2 py-0.5 text-xs font-display',
                            res.scalingMode === 'formula'
                              ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                              : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                          )}
                        >
                          Formula Calculation
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateClassResource(res.id, {
                              scalingMode: 'table',
                              levelTiers:
                                res.levelTiers && res.levelTiers.length > 0
                                  ? res.levelTiers
                                  : [
                                      { level: 1, value: 2 },
                                      { level: 5, value: 3 },
                                      { level: 11, value: 4 },
                                      { level: 17, value: 5 },
                                    ],
                            })
                          }
                          className={cn(
                            'rounded-sm border px-2 py-0.5 text-xs font-display',
                            res.scalingMode === 'table'
                              ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                              : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                          )}
                        >
                          Set Points by Level
                        </button>
                      </div>

                      {res.scalingMode === 'formula' ? (
                        <div className="space-y-1.5">
                          <Input
                            value={res.formula ?? ''}
                            onChange={(e) => handleUpdateClassResource(res.id, { formula: e.target.value })}
                            placeholder="e.g. LEVEL, HALF_LEVEL_UP * 8, PB + CHA, LEVEL * 2"
                            className="h-8 font-mono text-xs bg-parchment-light"
                          />
                          <div className="flex flex-wrap gap-1">
                            {['LEVEL', 'LEVEL * 2', 'HALF_LEVEL_UP * 8', 'PB', 'PB + CHA', 'PB + WIS', 'PB + INT'].map(
                              (preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => handleUpdateClassResource(res.id, { formula: preset })}
                                  className="rounded-sm border border-ink/25 bg-parchment-light px-1.5 py-0.2 font-mono text-[0.62rem] text-ink-faded hover:text-oxblood-deep hover:border-oxblood/40"
                                >
                                  {preset}
                                </button>
                              ),
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap gap-1.5">
                            {(res.levelTiers ?? []).map((tier, tIdx) => (
                              <div
                                key={tIdx}
                                className="flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment-light px-1.5 py-1"
                              >
                                <span className="text-[0.65rem] text-ink-faded">Lv</span>
                                <Input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={tier.level}
                                  onChange={(e) => {
                                    const nextTiers = (res.levelTiers ?? []).map((t, idx) =>
                                      idx === tIdx
                                        ? { ...t, level: Math.max(1, Math.min(20, parseInt(e.target.value || '1', 10))) }
                                        : t,
                                    );
                                    handleUpdateClassResource(res.id, { levelTiers: nextTiers });
                                  }}
                                  className="w-11 h-6 px-1 text-center text-xs bg-parchment"
                                />
                                <span className="text-[0.65rem] text-ink-faded">→</span>
                                <Input
                                  type="number"
                                  min={0}
                                  value={tier.value}
                                  onChange={(e) => {
                                    const nextTiers = (res.levelTiers ?? []).map((t, idx) =>
                                      idx === tIdx
                                        ? { ...t, value: Math.max(0, parseInt(e.target.value || '0', 10)) }
                                        : t,
                                    );
                                    handleUpdateClassResource(res.id, { levelTiers: nextTiers });
                                  }}
                                  className="w-12 h-6 px-1 text-center text-xs bg-parchment"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextTiers = (res.levelTiers ?? []).filter((_, idx) => idx !== tIdx);
                                    handleUpdateClassResource(res.id, { levelTiers: nextTiers });
                                  }}
                                  className="text-ink-faded hover:text-oxblood-deep"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const tiers = res.levelTiers ?? [];
                                const last = tiers[tiers.length - 1];
                                const nextLvl = Math.min(20, (last?.level ?? 0) + 2);
                                const nextVal = (last?.value ?? 0) + 1;
                                handleUpdateClassResource(res.id, {
                                  levelTiers: [...tiers, { level: nextLvl, value: nextVal }],
                                });
                              }}
                              className="rounded-sm border border-dashed border-oxblood/50 px-2 py-1 text-[0.65rem] font-display text-oxblood-deep hover:bg-oxblood/10"
                            >
                              + Add Level Step
                            </button>
                          </div>
                        </div>
                      )}

                      {res.reset !== 'none' && (
                        <Input
                          value={res.rechargeFormula ?? ''}
                          onChange={(e) =>
                            handleUpdateClassResource(res.id, {
                              rechargeFormula: e.target.value || undefined,
                            })
                          }
                          placeholder="Optional partial recharge on Short Rest (blank = full on reset; e.g. 1, HALF_LEVEL)"
                          className="h-7 font-mono text-xs bg-parchment-light"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <ClassFeaturesSection
              title="Class Features (auto-granted by level)"
              features={selected.features}
              availableResources={classResourceOptions}
              onAdd={() => addClassFeature(selected.id, null)}
              onUpdate={(fid, patch) => updateClassFeature(selected.id, null, fid, patch)}
              onRemove={(fid) => removeClassFeature(selected.id, null, fid)}
            />

            <div className="ink-divider my-2" />
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-display text-base text-oxblood-deep">
                Subclasses ({selected.subclasses.length})
              </h4>
              <div className="flex items-center gap-1.5">
                {selected.subclasses.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const allSubExp = selected.subclasses.every((sb) => expandedSubIds.has(sb.id));
                      setExpandedSubIds(allSubExp ? new Set() : new Set(selected.subclasses.map((sb) => sb.id)));
                    }}
                    className="h-8 px-2 text-xs border-ink/40 bg-parchment-light hover:bg-secondary"
                  >
                    {selected.subclasses.every((sb) => expandedSubIds.has(sb.id)) ? (
                      <><ChevronsDownUp className="mr-1 h-3 w-3" /> Minimize All</>
                    ) : (
                      <><ChevronsUpDown className="mr-1 h-3 w-3" /> Expand All</>
                    )}
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => addSubclass(selected.id, 'New Subclass')}
                  className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Subclass
                </Button>
              </div>
            </div>
            {selected.subclasses.length === 0 ? (
              <p className="text-sm italic text-ink-faded">No subclasses yet. Add homebrew or archetype subclasses above.</p>
            ) : (
              <div className="space-y-2">
                {selected.subclasses.map((sb) => {
                  const isSubExp = expandedSubIds.has(sb.id);
                  return (
                    <div key={sb.id} className="stat-block rounded-sm p-2 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => toggleSubExpanded(sb.id)}
                          className="text-ink-faded hover:text-ink shrink-0"
                          title={isSubExp ? 'Minimize subclass' : 'Expand subclass'}
                        >
                          {isSubExp ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                        {isSubExp ? (
                          <>
                            <SmartInput
                              value={sb.name}
                              onValueChange={(v) => updateSubclass(selected.id, sb.id, { name: v })}
                              className="font-display flex-1"
                            />
                            <label className="flex items-center gap-1.5 text-xs text-ink-faded">
                              Caster override
                              <select
                                value={sb.caster ?? ''}
                                onChange={(e) => updateSubclass(selected.id, sb.id, { caster: (e.target.value || undefined) as CasterType | undefined })}
                                className="rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 text-sm"
                              >
                                <option value="">— inherit —</option>
                                {CASTERS.map((c) => <option key={c} value={c}>{c}</option>)}
                              </select>
                            </label>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleSubExpanded(sb.id)}
                            className="flex-1 min-w-0 flex items-center gap-2 text-left"
                          >
                            <span className="font-display text-sm text-ink truncate">{sb.name}</span>
                            <span className="text-xs text-ink-faded">
                              ({sb.features.length} feature{sb.features.length === 1 ? '' : 's'})
                            </span>
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`Delete subclass "${sb.name}"?`)) removeSubclass(selected.id, sb.id);
                          }}
                          className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {isSubExp && (
                        <ClassFeaturesSection
                          title="Subclass Features"
                          compact
                          features={sb.features}
                          availableResources={classResourceOptions}
                          onAdd={() => addClassFeature(selected.id, sb.id)}
                          onUpdate={(fid, patch) => updateClassFeature(selected.id, sb.id, fid, patch)}
                          onRemove={(fid) => removeClassFeature(selected.id, sb.id, fid)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const ClassFeaturesSection = ({
  title, features, availableResources, onAdd, onUpdate, onRemove, compact,
}: {
  title: string;
  features: CharacterFeature[];
  availableResources?: ResourceOption[];
  onAdd: () => void;
  onUpdate: (fid: string, patch: Partial<CharacterFeature>) => void;
  onRemove: (fid: string) => void;
  compact?: boolean;
}) => {
  const [expandedIds, setExpandedIds] = usePersistedSet('ssw-lib-exp-class-features');
  const sorted = useMemo(
    () => [...features].sort((a, b) => (a.level ?? 1) - (b.level ?? 1) || a.name.localeCompare(b.name)),
    [features],
  );
  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allExpanded = sorted.length > 0 && sorted.every((f) => expandedIds.has(f.id));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className={cn('font-display text-oxblood-deep', compact ? 'text-sm' : 'text-base')}>
          {title} ({sorted.length})
        </h4>
        <div className="flex items-center gap-1.5">
          {sorted.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setExpandedIds(allExpanded ? new Set() : new Set(sorted.map((f) => f.id)))
              }
              className="h-8 px-2 text-xs border-ink/40 bg-parchment-light hover:bg-secondary"
            >
              {allExpanded ? (
                <><ChevronsDownUp className="mr-1 h-3 w-3" /> Minimize All</>
              ) : (
                <><ChevronsUpDown className="mr-1 h-3 w-3" /> Expand All</>
              )}
            </Button>
          )}
          <Button size="sm" onClick={onAdd} variant="outline" className="border-ink/40 bg-parchment-light hover:bg-secondary">
            <Plus className="mr-1 h-3.5 w-3.5" /> Feature
          </Button>
        </div>
      </div>
      {sorted.length === 0 ? (
        <p className="text-xs italic text-ink-faded">No features yet.</p>
      ) : (
        <div className="space-y-1.5">
          {sorted.map((f) => {
            const isExp = expandedIds.has(f.id);
            const grantCount = (f.grants ?? []).length;
            const optCount = (f.options ?? []).length;
            return (
              <div key={f.id} className="rounded-sm border border-ink/20 bg-parchment-light p-2 space-y-1.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(f.id)}
                    className="text-ink-faded hover:text-ink shrink-0"
                    title={isExp ? 'Minimize feature' : 'Expand feature'}
                  >
                    {isExp ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  {isExp ? (
                    <>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={f.level ?? 1}
                        onChange={(e) => onUpdate(f.id, { level: Math.max(1, Math.min(20, parseInt(e.target.value || '1', 10))) })}
                        className="w-14 h-8 text-center"
                        title="Level gained"
                      />
                      <SmartInput
                        value={f.name}
                        onValueChange={(v) => onUpdate(f.id, { name: v })}
                        className="font-display flex-1 min-w-36"
                      />
                      <Input
                        value={f.usesFormula ?? ''}
                        onChange={(e) => onUpdate(f.id, { usesFormula: e.target.value || undefined })}
                        placeholder="Uses (2, PB, CHA)"
                        className="w-28 h-8 font-mono text-xs"
                      />
                      <select
                        value={f.reset ?? 'none'}
                        onChange={(e) => onUpdate(f.id, { reset: e.target.value as ResetType })}
                        className="h-8 rounded-sm border border-ink/40 bg-parchment-light px-1.5 text-xs"
                      >
                        {RESETS.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(f.id)}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left flex-wrap"
                    >
                      <span className="rounded-sm bg-oxblood/10 border border-oxblood/30 px-1.5 py-0.2 font-mono text-[0.65rem] text-oxblood-deep font-semibold shrink-0">
                        Lv {f.level ?? 1}
                      </span>
                      <span className="font-display text-sm text-ink truncate">{f.name}</span>
                      {f.usesFormula && (
                        <span className="text-[0.65rem] font-mono text-ink-faded">
                          {f.usesFormula}/{f.reset ?? 'none'}
                        </span>
                      )}
                      {(grantCount > 0 || optCount > 0) && (
                        <span className="text-[0.65rem] text-oxblood-deep">
                          {[
                            grantCount > 0 ? `${grantCount} grant${grantCount === 1 ? '' : 's'}` : '',
                            optCount > 0 ? `${optCount} option${optCount === 1 ? '' : 's'}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => onRemove(f.id)}
                    className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 shrink-0"
                    aria-label="Delete feature"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {isExp && (
                  <>
                    {f.reset && f.reset !== 'none' && (
                      <Input
                        value={f.rechargeFormula ?? ''}
                        onChange={(e) => onUpdate(f.id, { rechargeFormula: e.target.value || undefined })}
                        placeholder="Recharge on rest (blank = all; e.g. 1, 1d4)"
                        className="h-7 font-mono text-xs"
                      />
                    )}
                    <SmartTextarea
                      value={f.description}
                      onValueChange={(v) => onUpdate(f.id, { description: v })}
                      placeholder="Description"
                      rows={2}
                      className="bg-parchment text-sm border-ink/30"
                    />
                    {((availableResources && availableResources.length > 0) || f.resourceCost) && (
                      <ResourceCostPicker
                        value={f.resourceCost}
                        onChange={(resourceCost) => onUpdate(f.id, { resourceCost })}
                        resources={availableResources ?? []}
                        label="Consumes Resource"
                      />
                    )}
                    <GrantsEditor
                      grants={f.grants}
                      onChange={(grants) => onUpdate(f.id, { grants })}
                      availableResources={availableResources}
                    />
                    <FeatureOptionsEditor
                      feature={f}
                      availableResources={availableResources}
                      onUpdate={(patch) => onUpdate(f.id, patch)}
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const FeatureOptionsEditor = ({
  feature: f,
  availableResources,
  onUpdate,
}: {
  feature: CharacterFeature;
  availableResources?: ResourceOption[];
  onUpdate: (patch: Partial<CharacterFeature>) => void;
}) => {
  const options = f.options ?? [];
  const [open, setOpen] = usePersistedBool(`ssw-lib-exp-feat-opt-sec:${f.id}`, false);
  const [expandedOptIds, setExpandedOptIds] = usePersistedSet('ssw-lib-exp-feat-opts');

  const toggleOpt = (optId: string) => {
    setExpandedOptIds((prev) => {
      const next = new Set(prev);
      if (next.has(optId)) next.delete(optId);
      else next.add(optId);
      return next;
    });
  };

  const addOption = () => {
    const newOpt: FeatureOption = {
      id: `opt-${uid()}`,
      name: 'New Option',
      description: '',
    };
    onUpdate({ options: [...options, newOpt] });
    setOpen(true);
    setExpandedOptIds((prev) => new Set(prev).add(newOpt.id));
  };

  const updateOption = (optId: string, patch: Partial<FeatureOption>) => {
    onUpdate({
      options: options.map((o) => (o.id === optId ? { ...o, ...patch } : o)),
    });
  };

  const removeOption = (optId: string) => {
    const next = options.filter((o) => o.id !== optId);
    onUpdate({ options: next.length > 0 ? next : undefined });
  };

  const totalActionGrants = options.reduce(
    (sum, o) => sum + (o.grants ?? []).filter((g) => g.kind === 'inline-action').length,
    0,
  );

  return (
    <div className="rounded-sm border border-ink/20 bg-parchment/70 p-2 space-y-1.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1 text-xs font-display text-oxblood-deep hover:opacity-80"
        >
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          <span>Selectable Options ({options.length})</span>
          {totalActionGrants > 0 && (
            <span className="rounded-sm bg-oxblood/10 border border-oxblood/30 px-1.5 py-0.2 text-[0.62rem] font-sans text-oxblood-deep">
              {totalActionGrants} action{totalActionGrants === 1 ? '' : 's'}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={addOption}
          className="inline-flex items-center gap-1 rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-[0.68rem] font-display text-ink hover:bg-secondary"
        >
          <Plus className="h-3 w-3" /> Add Option
        </button>
      </div>

      {open && (
        <div className="space-y-2 pt-1 border-t border-ink/15">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Input
              value={f.optionPrompt ?? ''}
              onChange={(e) => onUpdate({ optionPrompt: e.target.value || undefined })}
              placeholder="Choice prompt (e.g. Choose up to 5 tricks)"
              className="h-7 flex-1 min-w-44 text-xs bg-parchment-light"
            />
            <label className="flex items-center gap-1 text-[0.7rem] text-ink-faded">
              Picks:
              <Input
                type="number"
                min={1}
                value={f.optionChoicesCount ?? 1}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onUpdate({ optionChoicesCount: Number.isNaN(n) ? 1 : Math.max(1, n) });
                }}
                className="h-7 w-14 text-center text-xs bg-parchment-light"
              />
            </label>
            {f.optionChoicesByLevel && f.optionChoicesByLevel.length > 0 && (
              <span className="text-[0.65rem] font-mono text-ink-faded">
                By level: {f.optionChoicesByLevel.map((t) => `Lv${t.level}→${t.count}`).join(', ')}
              </span>
            )}
          </div>

          {options.length === 0 ? (
            <p className="text-xs italic text-ink-faded">No options yet.</p>
          ) : (
            <div className="space-y-1.5">
              {options.map((opt) => {
                const isExp = expandedOptIds.has(opt.id);
                const grantCount = (opt.grants ?? []).length;
                const actionNames = (opt.grants ?? [])
                  .filter((g) => g.kind === 'inline-action')
                  .map((g) => g.action.name);

                return (
                  <div key={opt.id} className="rounded-sm border border-ink/20 bg-parchment-light p-1.5 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleOpt(opt.id)}
                        className="text-ink-faded hover:text-ink shrink-0"
                        title={isExp ? 'Collapse option' : 'Expand option & its granted actions'}
                      >
                        {isExp ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleOpt(opt.id)}
                        className="flex-1 min-w-0 flex items-center gap-1.5 text-left flex-wrap"
                      >
                        <span className="font-display text-xs text-ink font-semibold truncate">{opt.name}</span>
                        {opt.level && (
                          <span className="text-[0.6rem] text-ink-faded">Lv {opt.level}</span>
                        )}
                        {actionNames.length > 0 ? (
                          <span className="text-[0.62rem] text-oxblood-deep truncate">
                            → {actionNames.join(', ')}
                          </span>
                        ) : grantCount > 0 ? (
                          <span className="text-[0.62rem] text-ink-faded">({grantCount} grants)</span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOption(opt.id)}
                        className="rounded p-0.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 shrink-0"
                        title="Delete option"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    {isExp && (
                      <div className="space-y-1.5 pl-4 pt-1 border-t border-ink/15">
                        <div className="flex items-center gap-1.5">
                          <SmartInput
                            value={opt.name}
                            onValueChange={(v) => updateOption(opt.id, { name: v })}
                            className="h-7 flex-1 text-xs font-display bg-parchment"
                            placeholder="Option name"
                          />
                          <Input
                            type="number"
                            min={1}
                            max={20}
                            value={opt.level ?? ''}
                            onChange={(e) =>
                              updateOption(opt.id, {
                                level: e.target.value ? Math.max(1, Math.min(20, parseInt(e.target.value, 10))) : undefined,
                              })
                            }
                            placeholder="Lv"
                            className="h-7 w-14 text-center text-xs bg-parchment"
                            title="Optional min level"
                          />
                        </div>
                        <SmartTextarea
                          value={opt.description}
                          onValueChange={(v) => updateOption(opt.id, { description: v })}
                          rows={2}
                          placeholder="Option description"
                          className="text-xs bg-parchment border-ink/30"
                        />
                        <GrantsEditor
                          grants={opt.grants}
                          onChange={(grants) => updateOption(opt.id, { grants })}
                          availableResources={availableResources}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Species / Backgrounds tabs — feature-collection editors
// ---------------------------------------------------------------------------

const FeatureCollectionTab = <T extends SpeciesEntry | BackgroundEntry>({
  category, label, placeholder,
}: { category: 'species' | 'backgrounds'; label: string; placeholder: string }) => {
  const list = useAppStore((s) => s.library[category] as T[]);
  const add = useAppStore((s) => s.addLibraryEntry);
  const update = useAppStore((s) => s.updateLibraryEntry);
  const remove = useAppStore((s) => s.removeLibraryEntry);
  const resetCategory = useAppStore((s) => s.resetLibraryCategory);
  const [q, setQ] = useState('');
  const [openId, setOpenId] = usePersistedNullableString(`ssw-lib-open-${category}`);

  const { matchesSource } = useLibrarySource();
  const filtered = useMemo(
    () => list.filter((e) => matchesSource(e, category) && (!q || e.name.toLowerCase().includes(q.toLowerCase()))),
    [list, q, category, matchesSource],
  );

  const addFeature = (id: string) => {
    const entry = list.find((e) => e.id === id);
    if (!entry) return;
    const f: CharacterFeature = {
      id: uid(),
      name: 'New Trait',
      source: category === 'species' ? 'species' : 'background',
      sourceLabel: entry.name,
      description: '',
      reset: 'none',
    };
    update(category, id, { features: [...(entry.features ?? []), f] } as any);
  };

  const updateFeature = (id: string, fid: string, patch: Partial<CharacterFeature>) => {
    const entry = list.find((e) => e.id === id);
    if (!entry) return;
    update(category, id, { features: (entry.features ?? []).map((f) => f.id === fid ? { ...f, ...patch } : f) } as any);
  };

  const removeFeatureFn = (id: string, fid: string) => {
    const entry = list.find((e) => e.id === id);
    if (!entry) return;
    update(category, id, { features: (entry.features ?? []).filter((f) => f.id !== fid) } as any);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={setQ} placeholder={placeholder} />
        <Button
          onClick={() => {
            const id = add(category, { name: `New ${label}`, description: '', features: [] } as any);
            setOpenId(id);
          }}
          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add {label}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            resetCategory(category);
            toast.success(`Restored default ${category}`);
          }}
          className="border-ink/40 bg-parchment-light hover:bg-secondary"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restore Defaults
        </Button>
      </div>
      {filtered.length === 0 ? (
        <EmptyState message={`No ${label.toLowerCase()} match.`} />
      ) : (
        <div className="space-y-2">
          {filtered.map((e) => {
            const open = openId === e.id;
            return (
              <div key={e.id} className="parchment-panel rounded-md p-3">
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setOpenId(open ? null : e.id)}
                      className="font-display text-base text-ink hover:text-oxblood-deep flex-1 text-left"
                    >
                      {e.name}
                      <span className="text-xs italic text-ink-faded ml-2">
                        {(e.features ?? []).length} trait{(e.features ?? []).length === 1 ? '' : 's'}
                      </span>
                    </button>
                    <button
                      onClick={() => { if (confirm(`Delete ${label.toLowerCase()} "${e.name}"?`)) remove(category, e.id); }}
                      className="rounded p-1.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {!open && (
                    <div className="space-y-1.5">
                      {category === 'species' && (() => {
                        const sp = e as SpeciesEntry;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="rounded-sm border border-ink/25 bg-parchment-light px-1.5 py-0.5 font-display text-[0.65rem] text-ink">
                              Type: {sp.creatureType ?? 'Humanoid'}
                            </span>
                            <span className="rounded-sm border border-royal/35 bg-royal/10 px-1.5 py-0.5 font-display text-[0.65rem] text-royal">
                              Size: {sp.size ?? 'Medium'}
                            </span>
                            <span className="rounded-sm border border-forest/40 bg-forest/10 px-1.5 py-0.5 font-display text-[0.65rem] font-semibold text-forest">
                              Speed: {sp.speed ?? 30} ft
                            </span>
                            {sp.darkvision && (
                              <span className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1.5 py-0.5 font-display text-[0.65rem] text-oxblood-deep">
                                Darkvision: {sp.darkvision} ft
                              </span>
                            )}
                          </div>
                        );
                      })()}
                      {category === 'backgrounds' && (() => {
                        const bg = e as BackgroundEntry;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            {bg.abilities && bg.abilities.length > 0 && (
                              <span className="rounded-sm border border-forest/40 bg-forest/10 px-1.5 py-0.5 font-display text-[0.65rem] font-semibold text-forest">
                                Stats: {bg.abilities.map((a) => ABILITY_NAMES[a]).join(', ')}
                              </span>
                            )}
                            {bg.featName && (
                              <span className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1.5 py-0.5 font-display text-[0.65rem] font-semibold text-oxblood-deep">
                                Feat: {bg.featName}
                              </span>
                            )}
                            {bg.skills && bg.skills.length > 0 && (
                              <span className="rounded-sm border border-ink/25 bg-parchment-light px-1.5 py-0.5 font-display text-[0.65rem] text-ink">
                                Skills: {bg.skills.map((s) => SKILLS.find((sk) => sk.id === s)?.name ?? s).join(', ')}
                              </span>
                            )}
                            {bg.toolProficiency && (
                              <span className="rounded-sm border border-royal/35 bg-royal/10 px-1.5 py-0.5 font-display text-[0.65rem] text-royal">
                                Tool: {bg.toolProficiency}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                      {e.description && (
                        <p className="text-xs text-ink-faded">{e.description}</p>
                      )}
                      {category === 'backgrounds' && (() => {
                        const bg = e as BackgroundEntry;
                        if (!bg.equipmentOptionA && !bg.equipmentOptionB) return null;
                        return (
                          <div className="text-[0.7rem] text-ink-faded">
                            <strong className="text-ink font-display">Equipment:</strong>{' '}
                            {bg.equipmentOptionA?.label}; or {bg.equipmentOptionB?.label ?? '(B) 50 GP'}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                  {open && (
                    <div className="space-y-2 pt-1">
                      <SmartInput
                        value={e.name}
                        onValueChange={(v) => update(category, e.id, { name: v } as any)}
                        placeholder="Name"
                      />
                      <SmartTextarea
                        value={e.description ?? ''}
                        onValueChange={(v) => update(category, e.id, { description: v } as any)}
                        placeholder="Description (use \ to reference glossary)"
                        rows={2}
                        className="bg-parchment-light border-ink/30"
                      />
                      <div className="ink-divider my-2" />
                      <FeatureListEditor
                        features={e.features ?? []}
                        onAdd={() => addFeature(e.id)}
                        onUpdate={(fid, patch) => updateFeature(e.id, fid, patch)}
                        onRemove={(fid) => removeFeatureFn(e.id, fid)}
                        showLevel={category === 'species'}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const SpeciesTab = () => (
  <FeatureCollectionTab<SpeciesEntry> category="species" label="Species" placeholder="Search species..." />
);

const BackgroundsTab = () => (
  <FeatureCollectionTab<BackgroundEntry> category="backgrounds" label="Background" placeholder="Search backgrounds..." />
);

const FeatureListEditor = ({
  features, onAdd, onUpdate, onRemove, showLevel,
}: {
  features: CharacterFeature[];
  onAdd: () => void;
  onUpdate: (fid: string, patch: Partial<CharacterFeature>) => void;
  onRemove: (fid: string) => void;
  showLevel?: boolean;
}) => {
  const [expandedIds, setExpandedIds] = usePersistedSet('ssw-lib-exp-traits');
  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allExpanded = features.length > 0 && features.every((f) => expandedIds.has(f.id));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="font-display text-sm text-oxblood-deep">Traits &amp; Features ({features.length})</h4>
        <div className="flex items-center gap-1.5">
          {features.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setExpandedIds(allExpanded ? new Set() : new Set(features.map((f) => f.id)))
              }
              className="h-8 px-2 text-xs border-ink/40 bg-parchment-light hover:bg-secondary"
            >
              {allExpanded ? (
                <><ChevronsDownUp className="mr-1 h-3 w-3" /> Minimize All</>
              ) : (
                <><ChevronsUpDown className="mr-1 h-3 w-3" /> Expand All</>
              )}
            </Button>
          )}
          <Button size="sm" onClick={onAdd} variant="outline" className="border-ink/40 bg-parchment-light hover:bg-secondary">
            <Plus className="mr-1 h-3.5 w-3.5" /> Trait
          </Button>
        </div>
      </div>
      {features.length === 0 ? (
        <p className="text-xs italic text-ink-faded">No traits yet.</p>
      ) : (
        <div className="space-y-1.5">
          {features.map((f) => {
            const isExp = expandedIds.has(f.id);
            return (
              <div key={f.id} className="rounded-sm border border-ink/20 bg-parchment-light p-2 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(f.id)}
                    className="text-ink-faded hover:text-ink shrink-0"
                    title={isExp ? 'Minimize trait' : 'Expand trait'}
                  >
                    {isExp ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  {isExp ? (
                    <>
                      <SmartInput
                        value={f.name}
                        onValueChange={(v) => onUpdate(f.id, { name: v })}
                        className="font-display flex-1"
                      />
                      {showLevel && (
                        <Input
                          type="number"
                          min={1}
                          max={20}
                          value={f.level ?? 1}
                          onChange={(e) => onUpdate(f.id, { level: Math.max(1, Math.min(20, parseInt(e.target.value) || 1)) })}
                          title="Unlocks at level"
                          className="w-14 h-8 text-xs"
                        />
                      )}
                      <Input
                        value={f.usesFormula ?? ''}
                        onChange={(e) => onUpdate(f.id, { usesFormula: e.target.value || undefined })}
                        placeholder="Uses (3, PB)"
                        className="w-28 h-8 font-mono text-xs"
                      />
                      <select
                        value={f.reset ?? 'none'}
                        onChange={(e) => onUpdate(f.id, { reset: e.target.value as ResetType })}
                        className="h-8 rounded-sm border border-ink/40 bg-parchment-light px-1.5 text-xs"
                      >
                        {RESETS.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(f.id)}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left flex-wrap"
                    >
                      {showLevel && (
                        <span className="rounded-sm bg-oxblood/10 border border-oxblood/30 px-1.5 py-0.2 font-mono text-[0.65rem] text-oxblood-deep font-semibold shrink-0">
                          Lv {f.level ?? 1}
                        </span>
                      )}
                      <span className="font-display text-sm text-ink truncate">{f.name}</span>
                      {f.usesFormula && (
                        <span className="text-[0.65rem] font-mono text-ink-faded">
                          {f.usesFormula}/{f.reset ?? 'none'}
                        </span>
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => onRemove(f.id)}
                    className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 shrink-0"
                    aria-label="Delete feature"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {isExp && (
                  <>
                    <SmartTextarea
                      value={f.description}
                      onValueChange={(v) => onUpdate(f.id, { description: v })}
                      placeholder="Description"
                      rows={2}
                      className="bg-parchment text-sm border-ink/30"
                    />
                    <GrantsEditor
                      grants={f.grants}
                      onChange={(grants) => onUpdate(f.id, { grants })}
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Basic Actions tab — the pool drawn into the Action Economy view
// ---------------------------------------------------------------------------

const BASIC_SLOTS: BasicActionEntry['slot'][] = ['action', 'bonus', 'reaction', 'free', 'special'];
const BASIC_SLOT_LABEL: Record<BasicActionEntry['slot'], string> = {
  action: 'Action',
  bonus: 'Bonus Action',
  reaction: 'Reaction',
  free: 'Free Action',
  special: 'Ritual / Special',
};

const BasicActionsTab = () => {
  const list = useAppStore((s) => s.library.basicActions);
  const add = useAppStore((s) => s.addLibraryEntry);
  const update = useAppStore((s) => s.updateLibraryEntry);
  const remove = useAppStore((s) => s.removeLibraryEntry);
  const resetCategory = useAppStore((s) => s.resetLibraryCategory);
  const [q, setQ] = useState('');
  const [expandedIds, setExpandedIds] = usePersistedSet('ssw-lib-exp-basic-actions');

  const { matchesSource } = useLibrarySource();
  const filtered = useMemo(
    () => list.filter((a) => matchesSource(a, 'basicActions') && (!q || a.name.toLowerCase().includes(q.toLowerCase()))),
    [list, q, matchesSource],
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allExpanded = filtered.length > 0 && filtered.every((a) => expandedIds.has(a.id));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={setQ} placeholder="Search basic actions..." />
        <Button
          onClick={() => {
            const id = add('basicActions', {
              name: 'New Basic Action',
              slot: 'action',
              description: '',
            } as Omit<BasicActionEntry, 'id'>);
            setExpandedIds((prev) => new Set(prev).add(id));
          }}
          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Basic Action
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setExpandedIds(allExpanded ? new Set() : new Set(filtered.map((a) => a.id)))
          }
          disabled={filtered.length === 0}
          className="h-9 border-ink/40 bg-parchment-light hover:bg-secondary text-xs"
        >
          {allExpanded ? (
            <><ChevronsDownUp className="mr-1 h-3.5 w-3.5" /> Minimize All</>
          ) : (
            <><ChevronsUpDown className="mr-1 h-3.5 w-3.5" /> Expand All</>
          )}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            resetCategory('basicActions');
            toast.success('Restored default basic actions');
          }}
          className="border-ink/40 bg-parchment-light hover:bg-secondary"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restore Defaults
        </Button>
      </div>
      <p className="text-xs italic text-ink-faded">
        Universal combat &amp; exploration actions available to every character (Attack, Unarmed Strike, Dash, Dodge, Influence, Opportunity Attack, etc.).
      </p>
      {filtered.length === 0 ? (
        <EmptyState message="No basic actions defined." />
      ) : (
        <div className="space-y-1.5">
          {filtered.map((a) => {
            const isExp = expandedIds.has(a.id);
            return (
              <div key={a.id} className="parchment-panel rounded-md p-2.5">
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(a.id)}
                      className="text-ink-faded hover:text-ink shrink-0"
                      title={isExp ? 'Minimize action' : 'Expand action'}
                    >
                      {isExp ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </button>
                    {isExp ? (
                      <>
                        <SmartInput
                          value={a.name}
                          onValueChange={(v) => update('basicActions', a.id, { name: v })}
                          className="font-display flex-1"
                        />
                        <select
                          value={a.slot}
                          onChange={(e) => update('basicActions', a.id, { slot: e.target.value as BasicActionEntry['slot'] })}
                          className="rounded-sm border border-ink/40 bg-parchment-light px-2 py-1.5 text-sm"
                        >
                          {BASIC_SLOTS.map((s) => <option key={s} value={s}>{BASIC_SLOT_LABEL[s]}</option>)}
                        </select>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleExpanded(a.id)}
                        className="flex-1 min-w-0 flex items-center gap-2 text-left flex-wrap"
                      >
                        <span className="font-display text-sm text-ink truncate">{a.name}</span>
                        <span className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.2 text-[0.62rem] uppercase text-ink-faded">
                          {BASIC_SLOT_LABEL[a.slot]}
                        </span>
                        {a.meta && (
                          <span className="text-[0.65rem] italic text-ink-faded truncate">{a.meta}</span>
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => remove('basicActions', a.id)}
                      className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 shrink-0"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {isExp && (
                    <>
                      <Input
                        value={a.meta ?? ''}
                        onChange={(e) => update('basicActions', a.id, { meta: e.target.value || undefined })}
                        placeholder="Meta tag (e.g. Social, Melee · 5 ft)"
                        className="text-xs"
                      />
                      <SmartTextarea
                        value={a.description}
                        onValueChange={(v) => update('basicActions', a.id, { description: v })}
                        placeholder="Description"
                        rows={3}
                        className="bg-parchment-light border-ink/30"
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Creatures tab — universal statblocks for Companions, Familiars & Wild Shape
// ---------------------------------------------------------------------------
const CreaturesTab = () => {
  const list = useAppStore((s) => s.library.creatures ?? []);
  const add = useAppStore((s) => s.addLibraryEntry);
  const update = useAppStore((s) => s.updateLibraryEntry);
  const remove = useAppStore((s) => s.removeLibraryEntry);
  const resetCategory = useAppStore((s) => s.resetLibraryCategory);
  const [q, setQ] = useState('');
  const [expandedIds, setExpandedIds] = usePersistedSet('ssw-lib-exp-creatures');
  const { matchesSource, allSources, sourceFilter } = useLibrarySource();

  const filtered = useMemo(
    () =>
      list.filter(
        (cr) =>
          matchesSource(cr, 'creatures') &&
          (!q ||
            cr.name.toLowerCase().includes(q.toLowerCase()) ||
            cr.creatureType.toLowerCase().includes(q.toLowerCase())),
      ),
    [list, q, matchesSource],
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar value={q} onChange={setQ} placeholder="Search creatures, beasts, companions..." />
        <Button
          onClick={() => {
            const existingNames = new Set(list.map((c) => c.name.trim().toLowerCase()));
            let nextName = 'New Creature';
            let n = 2;
            while (existingNames.has(nextName.toLowerCase())) {
              nextName = `New Creature ${n++}`;
            }
            const blank = createBlankCreature(nextName);
            const { id: _ignore, ...rest } = blank;
            const id = add('creatures', {
              ...rest,
              ...(sourceFilter !== 'ALL' ? { sourcePack: sourceFilter } : {}),
            });
            setExpandedIds((prev) => new Set(prev).add(id));
          }}
          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
        >
          <Plus className="mr-1 h-4 w-4" /> New Creature
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            resetCategory('creatures');
            toast.success('Restored built-in 2024 creatures.');
          }}
          className="border-ink/40 bg-parchment-light"
        >
          <RotateCcw className="mr-1 h-4 w-4" /> Restore Built-ins
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="codex-panel p-8 text-center text-sm italic text-ink-faded">
          No creatures match your filter. Click <strong>New Creature</strong> or import via Codex Console.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((cr) => {
            const isExp = expandedIds.has(cr.id);
            return (
              <div key={cr.id} className="codex-panel p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(cr.id)}
                    className="flex items-center gap-2 text-left flex-1 min-w-0"
                  >
                    {isExp ? (
                      <ChevronDown className="h-4 w-4 text-ink-faded shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-ink-faded shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-base font-bold text-ink">{cr.name}</span>
                        <span className="text-xs italic text-ink-faded">
                          {cr.size} {cr.creatureType}
                          {cr.cr ? ` · CR ${cr.cr}` : ''}
                        </span>
                      </div>
                      <div className="text-[0.7rem] text-ink-faded">
                        AC {cr.acFormula || cr.ac} · HP {cr.hpFormula || cr.hpMax} · {formatCreatureSpeed(cr.speed)}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={getEntrySource(cr, 'creatures')}
                      onChange={(e) => update('creatures', cr.id, { sourcePack: e.target.value })}
                      title="Source Pack"
                      className="h-6 rounded-sm border border-ink/25 bg-parchment px-1.5 text-[0.68rem] font-display text-ink-faded"
                    >
                      {allSources.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => remove('creatures', cr.id)}
                      className="p-1 text-ink-faded hover:text-destructive"
                      title="Delete creature"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {isExp && (
                  <div className="border-t border-ink/15 pt-2">
                    <CreatureStatblockEditor
                      creature={cr}
                      onChange={(patch) => update('creatures', cr.id, patch)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
