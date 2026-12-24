import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppStore, applyBackgroundEquipmentAndTools } from '@/lib/store';
import { deriveCharacter } from '@/lib/rules';
import {
  ArrowLeft,
  BookMarked,
  CheckSquare,
  ChevronUp,
  ChevronDown,
  Compass,
  Layers,
  Leaf,
  Pencil,
  Share2,
  Shield,
  Square,
  Swords,
  Terminal,
  Plus,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';

const DashboardView = lazy(() =>
  import('@/components/views/DashboardView').then((m) => ({ default: m.DashboardView })),
);
const GrimoireView = lazy(() =>
  import('@/components/views/GrimoireView').then((m) => ({ default: m.GrimoireView })),
);
const ClassicView = lazy(() =>
  import('@/components/views/ClassicView').then((m) => ({ default: m.ClassicView })),
);
const EquipmentView = lazy(() =>
  import('@/components/views/EquipmentView').then((m) => ({ default: m.EquipmentView })),
);
const FeaturesView = lazy(() =>
  import('@/components/views/FeaturesView').then((m) => ({ default: m.FeaturesView })),
);
const ActionEconomyView = lazy(() =>
  import('@/components/views/ActionEconomyView').then((m) => ({ default: m.ActionEconomyView })),
);
const NotesView = lazy(() =>
  import('@/components/views/NotesView').then((m) => ({ default: m.NotesView })),
);
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RestControls } from '@/components/RestControls';
import { CharacterCreatorDialog } from '@/components/CharacterCreatorDialog';
import { SubclassPickerDialog } from '@/components/SubclassPickerDialog';
import { BackgroundPickerDialog } from '@/components/BackgroundPickerDialog';
import { SpeciesPickerDialog } from '@/components/SpeciesPickerDialog';
import { ClassPickerDialog } from '@/components/ClassPickerDialog';
import { TransferDialog } from '@/components/TransferDialog';
import { CodexConsoleDialog } from '@/components/CodexConsoleDialog';
import { CharacterSourcesDialog } from '@/components/CharacterSourcesDialog';
import { ActiveCharacterSourcesProvider } from '@/components/KeywordText';
import { RollEngineTrigger } from '@/components/RollEngineFloating';
import { cn } from '@/lib/utils';

type ViewKey = 'dashboard' | 'features' | 'equipment' | 'grimoire' | 'actions' | 'notes' | 'classic';

const CharacterPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const character = useAppStore((s) => (id ? s.characters[id] : undefined));
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const library = useAppStore((s) => s.library);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const setSheetEditMode = useAppStore((s) => s.setSheetEditMode);
  const editSaveToLibrary = useAppStore((s) => s.editSaveToLibrary);
  const setEditSaveToLibrary = useAppStore((s) => s.setEditSaveToLibrary);
  const VALID_VIEWS: ViewKey[] = ['dashboard', 'features', 'equipment', 'grimoire', 'actions', 'notes', 'classic'];
  const readSavedView = (charId?: string): ViewKey => {
    if (!charId) return 'dashboard';
    try {
      const saved = localStorage.getItem(`codex-char-view-${charId}`) as ViewKey | null;
      return saved && VALID_VIEWS.includes(saved) ? saved : 'dashboard';
    } catch {
      return 'dashboard';
    }
  };
  const [view, setViewState] = useState<ViewKey>(() => readSavedView(id));
  const setView = (next: ViewKey) => {
    setViewState(next);
    if (id) {
      try {
        localStorage.setItem(`codex-char-view-${id}`, next);
      } catch {
        // ignore storage errors
      }
    }
  };
  useEffect(() => {
    setViewState(readSavedView(id));
  }, [id]);

  // Dedicated desktop app shortcut: Ctrl+Tab / Ctrl+Shift+Tab cycles character sheet tabs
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
        setViewState((cur) => {
          const idx = VALID_VIEWS.indexOf(cur);
          const next = VALID_VIEWS[(idx + delta + VALID_VIEWS.length) % VALID_VIEWS.length];
          if (id) {
            try {
              localStorage.setItem(`codex-char-view-${id}`, next);
            } catch {
              // ignore storage errors
            }
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [id]);
  const [editOpen, setEditOpen] = useState(false);
  const [classDialogOpen, setClassDialogOpen] = useState(false);
  const [classDialogMode, setClassDialogMode] = useState<'browse' | 'create'>('browse');
  const [subclassDialogOpen, setSubclassDialogOpen] = useState(false);
  const [speciesDialogOpen, setSpeciesDialogOpen] = useState(false);
  const [backgroundDialogOpen, setBackgroundDialogOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [headerMinimized, setHeaderMinimized] = useState<boolean>(() => {
    try {
      return localStorage.getItem('codex-header-minimized') === '1';
    } catch {
      return false;
    }
  });
  const toggleHeaderMinimized = () => {
    setHeaderMinimized((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('codex-header-minimized', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const cls = useMemo(
    () => (character ? library.classes?.find((c) => c.id === character.classId) : undefined),
    [character, library.classes],
  );
  const derived = useMemo(
    () => (character ? deriveCharacter(character, cls, library) : null),
    [character, cls, library],
  );

  if (!character || !derived) {
    return (
      <div className="container py-20 text-center">
        <p className="font-display text-2xl text-ink">Character not found</p>
        <Button className="mt-4" onClick={() => navigate('/')}>Back to Vault</Button>
      </div>
    );
  }

  const pendingFeatureChoicesCount = (() => {
    let count = 0;
    if (character.level >= 3 && !character.subclassId && (cls?.subclasses?.length ?? 0) > 0) {
      count += 1;
    }
    for (const f of character.features ?? []) {
      if (f.options && f.options.length > 0) {
        let maxChoices = f.optionChoicesCount ?? 1;
        if (f.optionChoicesByLevel && f.optionChoicesByLevel.length > 0) {
          const sorted = [...f.optionChoicesByLevel].sort((a, b) => a.level - b.level);
          maxChoices = sorted[0].count;
          for (const t of sorted) {
            if (character.level >= t.level) maxChoices = t.count;
          }
        }
        const chosen = f.chosenOptionIds?.length ?? 0;
        count += Math.max(0, maxChoices - chosen);
      }
      const effFeatLvl = f.source === 'class' ? character.level : Math.max(1, character.level);
      for (const g of f.grants ?? []) {
        if (g.kind === 'ability-choice' && (g.level ?? 1) <= effFeatLvl && !g.chosenAbility) {
          count += 1;
        }
      }
    }
    return count;
  })();

  const tabs: { key: ViewKey; label: string; badge?: number }[] = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'features', label: 'Features', badge: pendingFeatureChoicesCount },
    { key: 'equipment', label: 'Equipment' },
    { key: 'grimoire', label: 'Grimoire' },
    { key: 'actions', label: 'Action Economy' },
    { key: 'notes', label: 'Notes' },
    { key: 'classic', label: 'Everything' },
  ];

  const editModeButton = (compact = false) => (
    <button
      type="button"
      role="checkbox"
      aria-checked={sheetEditMode}
      onClick={() => setSheetEditMode(!sheetEditMode)}
      title="Toggle Edit Mode: manually edit any text, retarget or disable keywords (\\\\word\\\\, \\s\\word\\\\, \\w\\word\\\\), or edit abilities, features, spells & actions"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border-2 font-display text-xs font-semibold uppercase tracking-wider transition-colors select-none shadow-sm shrink-0',
        compact ? 'px-2.5 py-1' : 'px-3 py-1.5',
        sheetEditMode
          ? 'border-oxblood bg-oxblood text-primary-foreground ring-2 ring-oxblood/30'
          : 'border-ink/40 bg-parchment-light text-ink hover:border-oxblood/60 hover:bg-secondary',
      )}
    >
      {sheetEditMode ? (
        <CheckSquare className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Square className="h-3.5 w-3.5 shrink-0 text-ink-faded" />
      )}
      <Pencil className="h-3.5 w-3.5 shrink-0" />
      <span>Edit</span>
    </button>
  );

  return (
    <ActiveCharacterSourcesProvider character={character}>
    <div className="min-h-screen pb-12">
      <header className="sticky top-0 z-30 border-b border-ink/20 bg-parchment/95 backdrop-blur">
        {/* Compact Mobile Header (< 640px) */}
        <div className="container py-1.5 space-y-1.5 sm:hidden">
          <div className="flex items-center gap-1.5 min-w-0">
            <Link
              to="/"
              aria-label="Back to Vault"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-ink/25 bg-parchment-light text-ink-faded active:bg-secondary"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileDetailsOpen((o) => !o)}
              className="flex-1 min-w-0 text-left px-1 py-0.5 rounded-sm active:bg-secondary/60"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-display text-base font-bold text-ink truncate">
                  {character.name}
                </span>
                <span className="shrink-0 rounded bg-oxblood/15 px-1.5 py-0.2 text-[0.65rem] font-display font-semibold text-oxblood-deep">
                  Lv {character.level}
                </span>
                {mobileDetailsOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-ink-faded" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-faded" />
                )}
              </div>
              <div className="text-[0.68rem] italic text-ink-faded truncate leading-tight">
                {character.species} {cls?.name}
                {character.background ? ` · ${character.background}` : ''}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTransferOpen(true)}
              aria-label="Sync & Transfer"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-ink/25 bg-parchment-light text-ink-faded active:bg-secondary"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
            <RollEngineTrigger compact />
            {editModeButton(true)}
          </div>

          {mobileDetailsOpen && (
            <div className="rounded-sm border border-ink/25 bg-parchment-light/90 p-2 space-y-2 text-xs">
              {sheetEditMode && (
                <div className="flex gap-1.5">
                  <Input
                    value={character.name}
                    onChange={(e) => updateCharacter(character.id, { name: e.target.value })}
                    className="h-8 flex-1 font-display text-sm bg-parchment border-oxblood/40 px-2"
                    placeholder="Character name"
                  />
                  <Input
                    value={character.alignment ?? ''}
                    onChange={(e) => updateCharacter(character.id, { alignment: e.target.value })}
                    placeholder="Alignment"
                    className="h-8 w-28 text-xs bg-parchment border-ink/35 px-2"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setClassDialogMode('browse');
                    setClassDialogOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-sm border border-ink/35 bg-parchment px-2 py-1 text-xs font-display text-ink"
                >
                  <Swords className="h-3 w-3 text-oxblood-deep" />
                  <span>{cls?.name || 'Class'}</span>
                </button>
                {(cls?.subclasses?.length ?? 0) > 0 && (() => {
                  const activeSub = cls?.subclasses?.find((s) => s.id === character.subclassId);
                  return (
                    <button
                      type="button"
                      onClick={() => setSubclassDialogOpen(true)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-xs font-display',
                        character.level >= 3 && !character.subclassId
                          ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                          : 'border-ink/35 bg-parchment text-ink',
                      )}
                    >
                      <Shield className="h-3 w-3" />
                      <span>{activeSub ? activeSub.name : character.level >= 3 ? '+ Subclass' : 'Subclass (L3)'}</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => setSpeciesDialogOpen(true)}
                  className="inline-flex items-center gap-1 rounded-sm border border-ink/35 bg-parchment px-2 py-1 text-xs font-display text-ink"
                >
                  <Leaf className="h-3 w-3 text-forest" />
                  <span>{character.species || 'Species'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBackgroundDialogOpen(true)}
                  className="inline-flex items-center gap-1 rounded-sm border border-ink/35 bg-parchment px-2 py-1 text-xs font-display text-ink"
                >
                  <Compass className="h-3 w-3 text-oxblood-deep" />
                  <span>{character.background || 'Background'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-ink/15">
                <div className="flex items-center gap-1 rounded-sm border border-oxblood/30 bg-parchment px-1.5 py-0.5">
                  <button
                    aria-label="Level down"
                    disabled={character.level <= 0}
                    onClick={() => updateCharacter(character.id, { level: Math.max(0, character.level - 1) })}
                    className="rounded p-1 text-ink/70 disabled:opacity-35"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-display text-xs px-1 text-ink">Lv {character.level}</span>
                  <button
                    aria-label="Level up"
                    disabled={character.level >= 20}
                    onClick={() => updateCharacter(character.id, { level: Math.min(20, character.level + 1) })}
                    className="rounded p-1 text-ink/70 disabled:opacity-35"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                </div>
                <RestControls character={character} derived={derived} />
                <button
                  type="button"
                  onClick={() => setSourcesOpen(true)}
                  className="inline-flex items-center gap-1 rounded border border-ink/30 bg-parchment px-2 py-1 text-xs font-display text-ink-faded"
                >
                  <Layers className="h-3 w-3 text-oxblood-deep" /> Sources
                </button>
                <button
                  type="button"
                  onClick={() => setConsoleOpen(true)}
                  className="inline-flex items-center gap-1 rounded border border-ink/30 bg-parchment px-2 py-1 text-xs font-mono text-ink-faded"
                >
                  <Terminal className="h-3 w-3" /> Console
                </button>
              </div>

              {sheetEditMode && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-oxblood/25">
                  <div className="inline-flex items-center rounded-sm border border-ink/35 bg-parchment p-0.5 text-[0.68rem] font-display">
                    <button
                      type="button"
                      onClick={() => setEditSaveToLibrary(false)}
                      className={cn(
                        'rounded-sm px-2 py-0.5',
                        !editSaveToLibrary ? 'bg-ink text-parchment font-semibold' : 'text-ink-faded',
                      )}
                    >
                      Keep Local
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditSaveToLibrary(true)}
                      className={cn(
                        'rounded-sm px-2 py-0.5 inline-flex items-center gap-1',
                        editSaveToLibrary ? 'bg-royal text-primary-foreground font-semibold' : 'text-ink-faded',
                      )}
                    >
                      <BookMarked className="h-3 w-3" /> Library
                    </button>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditOpen(true)}
                    className="h-7 px-2 text-xs border-oxblood/50 bg-parchment text-oxblood-deep font-display"
                  >
                    Identity &amp; Core Stats
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Single-row horizontal swipeable tabs on mobile */}
          <nav className="flex flex-nowrap gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setView(t.key)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-display transition-colors',
                  view === t.key
                    ? 'bg-oxblood text-primary-foreground font-semibold shadow-sm'
                    : 'bg-parchment-dark/40 text-ink-faded active:bg-secondary',
                )}
              >
                <span>{t.label}</span>
                {t.badge && t.badge > 0 ? (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-[0.62rem] font-sans font-semibold',
                      view === t.key
                        ? 'bg-primary-foreground text-oxblood-deep'
                        : 'bg-oxblood text-primary-foreground',
                    )}
                  >
                    {t.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </div>

        {/* Full Desktop Header (>= 640px — unchanged) */}
        <div className={cn('hidden sm:block container', headerMinimized ? 'py-1.5 space-y-1.5' : 'py-3 space-y-3')}>
          {!headerMinimized && (
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/" className="flex items-center gap-1 text-sm text-ink-faded hover:text-oxblood-deep">
              <ArrowLeft className="h-4 w-4" /> Vault
            </Link>
            <div className="flex-1">
              <div className="flex items-baseline gap-2 flex-wrap">
                {sheetEditMode ? (
                  <>
                    <Input
                      value={character.name}
                      onChange={(e) => updateCharacter(character.id, { name: e.target.value })}
                      className="h-8 w-52 font-display text-xl bg-parchment-light border-oxblood/40 px-2"
                      title="Edit character name"
                    />
                    <Input
                      value={character.alignment ?? ''}
                      onChange={(e) => updateCharacter(character.id, { alignment: e.target.value })}
                      placeholder="Alignment"
                      className="h-7 w-32 text-xs bg-parchment-light border-ink/35 px-2"
                      title="Edit character alignment"
                    />
                  </>
                ) : (
                  <h1 className="font-display text-2xl text-ink">{character.name}</h1>
                )}
                <span className="text-sm italic text-ink-faded">
                  Lv {character.level} {character.species} {cls?.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setClassDialogMode('browse');
                    setClassDialogOpen(true);
                  }}
                  title="Inspect, change, edit, or create a Custom Class"
                  className="inline-flex items-center gap-1 rounded-sm border border-ink/35 bg-parchment-light px-2 py-0.5 text-xs font-display text-ink hover:bg-secondary transition-colors"
                >
                  <Swords className="h-3 w-3 text-oxblood-deep" />
                  <span>{cls?.name || 'Choose Class'}</span>
                </button>
                {sheetEditMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setClassDialogMode('create');
                      setClassDialogOpen(true);
                    }}
                    title="Create a new Custom Class from within the character sheet"
                    className="inline-flex items-center gap-0.5 rounded-sm border border-dashed border-oxblood/60 bg-oxblood/10 px-2 py-0.5 text-xs font-display text-oxblood-deep hover:bg-oxblood/20 transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Custom Class</span>
                  </button>
                )}
                {(cls?.subclasses?.length ?? 0) > 0 && (() => {
                  const activeSub = cls?.subclasses?.find((s) => s.id === character.subclassId);
                  return (
                    <button
                      type="button"
                      onClick={() => setSubclassDialogOpen(true)}
                      title={`Inspect & choose ${cls?.name} subclass`}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-display transition-colors',
                        character.level >= 3 && !character.subclassId
                          ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold shadow-sm hover:bg-oxblood-deep'
                          : activeSub
                          ? 'border-ink/35 bg-parchment-light text-ink hover:bg-secondary'
                          : 'border-ink/25 bg-parchment-light/70 text-ink-faded hover:bg-secondary',
                      )}
                    >
                      <Shield className="h-3 w-3" />
                      <span>
                        {activeSub
                          ? activeSub.name
                          : character.level >= 3
                          ? '+ Choose Subclass'
                          : 'Subclass (Unlocks L3)'}
                      </span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => setSpeciesDialogOpen(true)}
                  title="Inspect & choose character Species, Lineage, Draconic/Giant Ancestry & traits"
                  className="inline-flex items-center gap-1 rounded-sm border border-ink/35 bg-parchment-light px-2 py-0.5 text-xs font-display text-ink hover:bg-secondary transition-colors"
                >
                  <Leaf className="h-3 w-3 text-forest" />
                  <span>{character.species || 'Choose Species'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBackgroundDialogOpen(true)}
                  title="Inspect & choose character Background, Origin Feat, tools & starting equipment"
                  className="inline-flex items-center gap-1 rounded-sm border border-ink/35 bg-parchment-light px-2 py-0.5 text-xs font-display text-ink hover:bg-secondary transition-colors"
                >
                  <Compass className="h-3 w-3 text-oxblood-deep" />
                  <span>{character.background || 'Choose Background'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransferOpen(true)}
                  title="Share or export this character to another device"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-ink-faded hover:bg-secondary hover:text-oxblood-deep"
                >
                  <Share2 className="h-3 w-3" /> Share / Transfer
                </button>
                <button
                  type="button"
                  onClick={() => setSourcesOpen(true)}
                  title="Choose enabled Source Packs & priority order for this character (e.g. 2024 SRD, 2014 5e, House Rules)"
                  className="inline-flex items-center gap-1 rounded border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-xs font-display text-ink-faded hover:bg-secondary hover:text-oxblood-deep"
                >
                  <Layers className="h-3 w-3" /> Sources
                </button>
                <button
                  type="button"
                  onClick={() => setConsoleOpen(true)}
                  title="Open Codex Command Prompt (Ctrl+`) — paste LLM scripts or run quick CLI commands"
                  className="inline-flex items-center gap-1 rounded border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-xs font-mono text-ink-faded hover:bg-secondary hover:text-oxblood-deep"
                >
                  <Terminal className="h-3 w-3" /> Console
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-sm border border-oxblood/30 bg-parchment-light px-1.5 py-0.5">
              <button
                aria-label="Level down"
                disabled={character.level <= 0}
                onClick={() => updateCharacter(character.id, { level: Math.max(0, character.level - 1) })}
                className="rounded p-1 text-ink/70 hover:bg-secondary hover:text-ink disabled:opacity-35"
                title={
                  character.level === 1
                    ? 'Decrease to Level 0 (no Level 1 class features)'
                    : 'Decrease character level'
                }
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <span
                className="font-display text-xs px-1 text-ink"
                title={
                  character.level === 0
                    ? 'Level 0: Same as Level 1 (HP, PB +2, Species & Background) without Level 1 class features'
                    : `Character Level ${character.level}`
                }
              >
                Lv {character.level}
              </span>
              <button
                aria-label="Level up"
                disabled={character.level >= 20}
                onClick={() => updateCharacter(character.id, { level: Math.min(20, character.level + 1) })}
                className="rounded p-1 text-ink/70 hover:bg-secondary hover:text-ink disabled:opacity-35"
                title="Increase character level"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
            </div>
            <RestControls character={character} derived={derived} />

            {/* Top-Right Roll Engine & Global Edit Mode Tick */}
            <RollEngineTrigger />
            {editModeButton(false)}
          </div>
          )}

          {!headerMinimized && sheetEditMode && (
            <div className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-3 py-1.5 text-xs text-ink flex flex-wrap items-center justify-between gap-2">
              <div className="flex-1 min-w-[240px]">
                <strong className="font-display text-oxblood-deep">Edit Mode On:</strong>{' '}
                Click any highlighted keyword (e.g. <em>Light</em> or <em>Reach</em>) to choose which keyword it refers to or mark it{' '}
                <code className="bg-parchment px-1 rounded text-[0.7rem]">\\word\\</code> (Do Not Embed), click{' '}
                <strong>Edit Text / Keywords</strong> on any description, hide panels/features, or edit abilities, features, spells, items, and actions directly.
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <div
                  className="inline-flex items-center rounded-sm border border-ink/35 bg-parchment-light p-0.5 text-[0.68rem] font-display"
                  title="Choose default save destination when editing texts, keywords, features, spells & items"
                >
                  <button
                    type="button"
                    onClick={() => setEditSaveToLibrary(false)}
                    className={cn(
                      'rounded-sm px-2 py-1 transition-colors',
                      !editSaveToLibrary
                        ? 'bg-ink text-parchment font-semibold'
                        : 'text-ink-faded hover:text-ink',
                    )}
                  >
                    Keep Local
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditSaveToLibrary(true)}
                    className={cn(
                      'rounded-sm px-2 py-1 transition-colors inline-flex items-center gap-1',
                      editSaveToLibrary
                        ? 'bg-royal text-primary-foreground font-semibold'
                        : 'text-ink-faded hover:text-ink',
                    )}
                  >
                    <BookMarked className="h-3 w-3" />
                    Save to Library
                  </button>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditOpen(true)}
                  className="h-7 px-2.5 text-xs border-oxblood/50 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10 font-display"
                  title="Open Character Identity, Class & Base Ability Score Editor"
                >
                  Identity &amp; Core Stats
                </Button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav className="flex flex-wrap gap-1">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setView(t.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-t-md font-display transition-colors',
                    headerMinimized ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm',
                    view === t.key
                      ? 'bg-oxblood text-primary-foreground'
                      : 'bg-parchment-dark/40 text-ink-faded hover:bg-secondary'
                  )}
                >
                  <span>{t.label}</span>
                  {t.badge && t.badge > 0 ? (
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.2 text-[0.65rem] font-sans font-semibold',
                        view === t.key
                          ? 'bg-primary-foreground text-oxblood-deep'
                          : 'bg-oxblood text-primary-foreground',
                      )}
                      title={`${t.badge} unchosen subclass/feature option(s)`}
                    >
                      {t.badge}
                    </span>
                  ) : null}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-1.5 shrink-0">
              {headerMinimized && (
                <>
                  <button
                    type="button"
                    onClick={() => setConsoleOpen(true)}
                    title="Open Codex Command Prompt (Ctrl+`)"
                    className="inline-flex items-center gap-1 rounded-sm border border-ink/30 bg-parchment-light px-2 py-1 text-xs font-mono text-ink-faded hover:bg-secondary hover:text-oxblood-deep"
                  >
                    <Terminal className="h-3.5 w-3.5" /> Console
                  </button>
                  <RollEngineTrigger compact />
                  {editModeButton(true)}
                </>
              )}
              <button
                type="button"
                onClick={toggleHeaderMinimized}
                title={headerMinimized ? 'Expand character header' : 'Minimize header (keep tabs, Edit & Console)'}
                className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment-light px-1.5 py-1 text-[0.68rem] font-display text-ink-faded hover:text-oxblood-deep hover:border-oxblood/45"
              >
                {headerMinimized ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {headerMinimized && sheetEditMode && (
            <div className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-2.5 py-1 text-xs text-ink flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-oxblood-deep font-semibold">Edit Mode On</span>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center rounded-sm border border-ink/35 bg-parchment-light p-0.5 text-[0.66rem] font-display">
                  <button
                    type="button"
                    onClick={() => setEditSaveToLibrary(false)}
                    className={cn(
                      'rounded-sm px-2 py-0.5 transition-colors',
                      !editSaveToLibrary
                        ? 'bg-ink text-parchment font-semibold'
                        : 'text-ink-faded hover:text-ink',
                    )}
                  >
                    Keep Local
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditSaveToLibrary(true)}
                    className={cn(
                      'rounded-sm px-2 py-0.5 transition-colors inline-flex items-center gap-1',
                      editSaveToLibrary
                        ? 'bg-royal text-primary-foreground font-semibold'
                        : 'text-ink-faded hover:text-ink',
                    )}
                  >
                    <BookMarked className="h-3 w-3" />
                    Save to Library
                  </button>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditOpen(true)}
                  className="h-6 px-2 text-[0.68rem] border-oxblood/50 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10 font-display"
                >
                  Identity &amp; Core Stats
                </Button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="container py-5 animate-fade-in">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm font-display text-ink-faded">
              Loading tab…
            </div>
          }
        >
          {view === 'dashboard' && <DashboardView character={character} derived={derived} />}
          {view === 'features' && <FeaturesView character={character} derived={derived} />}
          {view === 'equipment' && <EquipmentView character={character} derived={derived} />}
          {view === 'grimoire' && <GrimoireView character={character} derived={derived} />}
          {view === 'actions' && <ActionEconomyView character={character} derived={derived} />}
          {view === 'notes' && <NotesView character={character} />}
          {view === 'classic' && <ClassicView character={character} derived={derived} />}
        </Suspense>
      </main>

      <CharacterCreatorDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        existingCharacter={character}
      />

      <ClassPickerDialog
        open={classDialogOpen}
        onOpenChange={setClassDialogOpen}
        character={character}
        currentClassId={character.classId}
        characterLevel={character.level}
        initialMode={classDialogMode}
        onSelectClass={({ classId: nextClassId, saves }) => {
          updateCharacter(character.id, {
            classId: nextClassId,
            proficientSaves: saves,
            ...(nextClassId !== character.classId ? { subclassId: undefined } : {}),
          });
        }}
      />

      <SubclassPickerDialog
        open={subclassDialogOpen}
        onOpenChange={setSubclassDialogOpen}
        classEntry={cls}
        currentSubclassId={character.subclassId}
        characterLevel={character.level}
        onSelectSubclass={(subclassId) =>
          updateCharacter(character.id, { subclassId })
        }
      />

      <SpeciesPickerDialog
        open={speciesDialogOpen}
        onOpenChange={setSpeciesDialogOpen}
        character={character}
        currentSpeciesName={character.species}
        currentChosenOptionsByFeatureId={(() => {
          const out: Record<string, string[]> = {};
          for (const f of character.features ?? []) {
            if (f.source === 'species' && f.chosenOptionIds?.length && f.sourceRef) {
              const libFeatId = f.sourceRef.split(':').pop();
              if (libFeatId) out[libFeatId] = f.chosenOptionIds;
            }
          }
          return out;
        })()}
        onSelectSpecies={({ speciesName, speed: spSpeed, chosenOptionsByFeatureId }) => {
          updateCharacter(character.id, {
            species: speciesName,
            ...(spSpeed ? { speed: spSpeed } : {}),
          });
          if (chosenOptionsByFeatureId) {
            const setFeatureOptions = useAppStore.getState().setFeatureOptions;
            const latest = useAppStore.getState().characters[character.id];
            if (latest) {
              for (const [libFid, optIds] of Object.entries(chosenOptionsByFeatureId)) {
                const matchFeat = latest.features.find(
                  (f) => f.source === 'species' && f.sourceRef?.endsWith(`:${libFid}`),
                );
                if (matchFeat) {
                  setFeatureOptions(character.id, matchFeat.id, optIds);
                }
              }
            }
          }
        }}
      />

      <BackgroundPickerDialog
        open={backgroundDialogOpen}
        onOpenChange={setBackgroundDialogOpen}
        character={character}
        currentBackgroundName={character.background}
        currentEquipmentChoice={character.backgroundEquipmentChoice ?? 'A'}
        currentToolChoice={character.backgroundToolChoice}
        onSelectBackground={({ backgroundName, equipmentChoice, toolChoice }) => {
          const targetBg = (library.backgrounds ?? []).find(
            (b) => b.name.trim().toLowerCase() === backgroundName.trim().toLowerCase(),
          );
          const eqPatch = applyBackgroundEquipmentAndTools(
            {
              inventory: character.inventory,
              currency: character.currency,
              proficiencies: character.proficiencies,
            },
            targetBg,
            equipmentChoice,
            toolChoice,
          );
          updateCharacter(character.id, {
            background: backgroundName,
            ...eqPatch,
          });
        }}
      />

      <TransferDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        defaultCharacterId={character.id}
      />

      <CodexConsoleDialog
        open={consoleOpen}
        onOpenChange={setConsoleOpen}
        activeCharacterId={character.id}
      />

      <CharacterSourcesDialog
        open={sourcesOpen}
        onOpenChange={setSourcesOpen}
        character={character}
      />
    </div>
    </ActiveCharacterSourcesProvider>
  );
};

export default CharacterPage;
