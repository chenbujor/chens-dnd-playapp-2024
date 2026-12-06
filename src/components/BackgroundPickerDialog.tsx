import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppStore } from '@/lib/store';
import { filterLibraryBySources } from '@/lib/sources';
import type { Character } from '@/lib/types';
import {
  ABILITY_NAMES,
  type AbilityKey,
  type BackgroundEntry,
} from '@/lib/types';
import { SKILLS, formatSpellChoiceConstraints } from '@/lib/rules';
import { getToolChoicesForCategory } from '@/lib/srd';
import { buildGlossaryMap, type GlossaryEntry } from '@/lib/glossary';
import {
  KeywordText,
  extractReferencedEntries,
  useChoicePreviewMode,
  ChoicePreviewModeToggle,
  FloatingEntryPopover,
} from '@/components/KeywordText';
import { cn } from '@/lib/utils';
import {
  Backpack,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Hammer,
  Plus,
  Search,
  Sparkles,
  Swords,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export interface BackgroundSelectionResult {
  backgroundName: string;
  equipmentChoice: 'A' | 'B';
  toolChoice?: string;
}

interface BackgroundPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  character?: Character;
  currentBackgroundName: string;
  currentEquipmentChoice?: 'A' | 'B';
  currentToolChoice?: string;
  onSelectBackground: (result: BackgroundSelectionResult) => void;
}

const skillNameById = (id: string) => SKILLS.find((s) => s.id === id)?.name ?? id;
const skillAbilityById = (id: string) =>
  SKILLS.find((s) => s.id === id)?.ability.toUpperCase() ?? '';

export const BackgroundPickerDialog = ({
  open,
  onOpenChange,
  character,
  currentBackgroundName,
  currentEquipmentChoice = 'A',
  currentToolChoice,
  onSelectBackground,
}: BackgroundPickerDialogProps) => {
  const allBackgrounds = useAppStore((s) => s.library.backgrounds) ?? [];
  const [showAllSources, setShowAllSources] = useState(false);
  const backgrounds = useMemo(
    () => filterLibraryBySources(allBackgrounds, 'backgrounds', character, showAllSources),
    [allBackgrounds, character, showAllSources],
  );
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const librarySpells = useAppStore((s) => s.library.spells) ?? [];
  const libraryGlossary = useAppStore((s) => s.library.glossary) ?? [];

  const [searchQuery, setSearchQuery] = useState('');
  const [previewId, setPreviewId] = useState<string>('');
  const [equipmentChoice, setEquipmentChoice] = useState<'A' | 'B'>(currentEquipmentChoice);
  const [toolChoiceByBgId, setToolChoiceByBgId] = useState<Record<string, string>>({});
  const [creatingCustom, setCreatingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [expandedRefs, setExpandedRefs] = useState<Record<string, string | null>>({});
  const [previewMode, setPreviewMode] = useChoicePreviewMode();

  useEffect(() => {
    if (!open) return;
    setSearchQuery('');
    setEquipmentChoice(currentEquipmentChoice ?? 'A');
    const matched = backgrounds.find(
      (b) => b.name.trim().toLowerCase() === (currentBackgroundName ?? '').trim().toLowerCase(),
    );
    const initialBg = matched ?? backgrounds[0];
    if (initialBg) {
      setPreviewId(initialBg.id);
      if (currentToolChoice) {
        setToolChoiceByBgId((prev) => ({ ...prev, [initialBg.id]: currentToolChoice }));
      }
    }
    setCreatingCustom(false);
    setCustomName('');
    setExpandedRefs({});
  }, [open, currentBackgroundName, currentEquipmentChoice, currentToolChoice, backgrounds]);

  const filteredBackgrounds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return backgrounds;
    return backgrounds.filter((b) => {
      const nameMatch = b.name.toLowerCase().includes(q);
      const featMatch = (b.featName ?? '').toLowerCase().includes(q);
      const skillMatch = (b.skills ?? []).some((s) => skillNameById(s).toLowerCase().includes(q));
      const abilMatch = (b.abilities ?? []).some(
        (a) => a.toLowerCase().includes(q) || ABILITY_NAMES[a].toLowerCase().includes(q),
      );
      const toolMatch = (b.toolProficiency ?? '').toLowerCase().includes(q);
      return nameMatch || featMatch || skillMatch || abilMatch || toolMatch;
    });
  }, [backgrounds, searchQuery]);

  const previewBg: BackgroundEntry | undefined = useMemo(
    () => backgrounds.find((b) => b.id === previewId) ?? filteredBackgrounds[0] ?? backgrounds[0],
    [backgrounds, filteredBackgrounds, previewId],
  );

  const glossaryMap = useMemo(
    () => buildGlossaryMap(libraryGlossary, librarySpells),
    [libraryGlossary, librarySpells],
  );

  const effectiveToolCategory = useMemo<'artisan' | 'musical' | 'gaming' | undefined>(() => {
    if (!previewBg) return undefined;
    if (previewBg.toolChoiceCategory) return previewBg.toolChoiceCategory;
    const itemCat = previewBg.equipmentOptionA?.items.find((i) => i.toolChoiceCategory)?.toolChoiceCategory;
    return itemCat;
  }, [previewBg]);

  const toolOptions = useMemo(
    () => getToolChoicesForCategory(effectiveToolCategory),
    [effectiveToolCategory],
  );

  const selectedToolForPreview = useMemo(() => {
    if (!previewBg) return undefined;
    if (toolOptions.length > 0) {
      return toolChoiceByBgId[previewBg.id] || toolOptions[0];
    }
    return previewBg.toolProficiency;
  }, [previewBg, toolOptions, toolChoiceByBgId]);

  const handleCreateCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const newId = addLibraryEntry('backgrounds', {
      name: trimmed,
      description: 'Custom background created in Background Picker.',
      features: [],
    });
    setPreviewId(newId);
    setCustomName('');
    setCreatingCustom(false);
    toast.success(`Created custom background "${trimmed}"`);
  };

  const handleConfirmChoose = (bg: BackgroundEntry, eqChoice: 'A' | 'B' = equipmentChoice) => {
    onSelectBackground({
      backgroundName: bg.name,
      equipmentChoice: eqChoice,
      toolChoice: selectedToolForPreview,
    });
    toast.success(
      `Selected ${bg.name} (Equipment Option ${eqChoice}${
        selectedToolForPreview && toolOptions.length > 0 ? ` · ${selectedToolForPreview}` : ''
      })`,
    );
    onOpenChange(false);
  };

  const isCurrentActive = Boolean(
    previewBg &&
      previewBg.name.trim().toLowerCase() === (currentBackgroundName ?? '').trim().toLowerCase(),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] max-h-[92vh] flex flex-col overflow-hidden border-2 border-ink/40 bg-parchment p-0 text-ink shadow-2xl">
        {/* Top Header */}
        <DialogHeader className="border-b border-ink/20 bg-parchment-dark/40 px-5 py-3.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
                <Compass className="h-5 w-5 text-oxblood-deep" />
                2024 Character Backgrounds
              </DialogTitle>
              <DialogDescription className="font-script text-base italic text-ink-faded mt-0.5">
                Compare ability score options, Origin Feats, skill &amp; tool proficiencies, and starting equipment vs. 50 GP.
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ChoicePreviewModeToggle mode={previewMode} onChange={setPreviewMode} />
            </div>
          </div>
        </DialogHeader>

        {/* Main Two-Column Body */}
        <div className="grid flex-1 min-h-0 md:grid-cols-[290px,1fr] divide-y md:divide-y-0 md:divide-x divide-ink/20 overflow-hidden">
          {/* Left Column: Background List */}
          <aside className="flex flex-col bg-parchment-dark/20 min-h-0 overflow-hidden">
            <div className="p-2.5 border-b border-ink/15 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-faded" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search backgrounds, feats, skills, stats..."
                  className="h-8 pl-8 text-xs bg-parchment-light border-ink/35"
                />
              </div>
              <label className="mt-1.5 inline-flex items-center gap-1.5 text-[0.7rem] text-ink-faded cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showAllSources}
                  onChange={(e) => setShowAllSources(e.target.checked)}
                  className="accent-oxblood"
                />
                <span>Show all sources</span>
              </label>
              <div className="flex items-center justify-between px-0.5">
                <span className="font-display text-[0.65rem] uppercase tracking-wider text-ink-faded">
                  Available Backgrounds ({filteredBackgrounds.length})
                </span>
                <button
                  type="button"
                  onClick={() => setCreatingCustom((v) => !v)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.68rem] font-display text-oxblood-deep hover:bg-oxblood/10"
                >
                  <Plus className="h-3 w-3" /> Custom
                </button>
              </div>
            </div>

            {creatingCustom && (
              <div className="p-2.5 border-b border-ink/15 bg-parchment-light space-y-1.5">
                <label className="text-[0.62rem] uppercase tracking-wider text-ink-faded font-semibold">
                  New Homebrew Background
                </label>
                <div className="flex gap-1">
                  <Input
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Gladiator..."
                    className="h-7 text-xs bg-parchment"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreateCustom();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateCustom}
                    className="h-7 px-2 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {filteredBackgrounds.map((bg) => {
                const isPreviewing = previewBg?.id === bg.id;
                const isSelected =
                  bg.name.trim().toLowerCase() === (currentBackgroundName ?? '').trim().toLowerCase();
                const abilitiesLabel = (bg.abilities ?? []).map((a) => a.toUpperCase()).join(' / ');
                const skillsLabel = (bg.skills ?? []).map(skillNameById).join(', ');
                const featLabel =
                  bg.featName ??
                  bg.features?.[0]?.name.replace(/^Origin Feat:\s*/i, '') ??
                  'Custom';

                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setPreviewId(bg.id)}
                    className={cn(
                      'w-full rounded-sm border p-2.5 text-left transition-all',
                      isPreviewing
                        ? 'border-oxblood bg-oxblood text-primary-foreground shadow-sm'
                        : isSelected
                        ? 'border-forest/60 bg-forest/10 text-ink hover:bg-forest/15'
                        : 'border-ink/20 bg-parchment-light/80 text-ink hover:bg-secondary',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display text-sm font-semibold leading-tight truncate">
                        {bg.name}
                      </span>
                      {isSelected && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-[0.58rem] font-display uppercase tracking-wider shrink-0',
                            isPreviewing
                              ? 'bg-primary-foreground/20 text-primary-foreground'
                              : 'bg-forest text-primary-foreground',
                          )}
                        >
                          <CheckCircle2 className="h-2.5 w-2.5" /> Active
                        </span>
                      )}
                    </div>

                    <div
                      className={cn(
                        'mt-1 flex flex-wrap items-center gap-1 text-[0.62rem]',
                        isPreviewing ? 'text-primary-foreground/90' : 'text-ink-faded',
                      )}
                    >
                      {abilitiesLabel && (
                        <span
                          className={cn(
                            'rounded-sm px-1 py-0.2 font-display font-semibold',
                            isPreviewing
                              ? 'bg-primary-foreground/15 text-primary-foreground'
                              : 'bg-forest/15 text-forest border border-forest/30',
                          )}
                        >
                          {abilitiesLabel}
                        </span>
                      )}
                      <span
                        className={cn(
                          'rounded-sm px-1 py-0.2 font-display',
                          isPreviewing
                            ? 'bg-primary-foreground/15 text-primary-foreground'
                            : 'bg-oxblood/10 text-oxblood-deep border border-oxblood/25',
                        )}
                      >
                        {featLabel}
                      </span>
                    </div>

                    {skillsLabel && (
                      <div
                        className={cn(
                          'mt-1 text-[0.62rem] truncate',
                          isPreviewing ? 'text-primary-foreground/80' : 'text-ink-faded',
                        )}
                      >
                        Skills: {skillsLabel}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Column: Selected Background Full Breakdown */}
          <div className="flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            {!previewBg ? (
              <div className="py-12 text-center text-sm italic text-ink-faded">
                Select a background on the left to inspect its traits and equipment.
              </div>
            ) : (
              <>
                {/* Background Header Banner */}
                <div className="parchment-panel rounded-md p-4">
                  <div className="relative z-10 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-display text-2xl text-oxblood-deep">
                            {previewBg.name}
                          </h2>
                          {isCurrentActive && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/15 px-2 py-0.5 font-display text-xs text-forest">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Active Background
                            </span>
                          )}
                        </div>
                        <p className="text-xs uppercase tracking-wider text-ink-faded font-display mt-0.5">
                          2024 Character Origin · Grants Ability Score Increases, Origin Feat, 2 Skills, Tool Proficiency &amp; Starting Equipment
                        </p>
                      </div>

                      <Button
                        type="button"
                        onClick={() => handleConfirmChoose(previewBg, equipmentChoice)}
                        className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display tracking-wide"
                      >
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                        {isCurrentActive
                          ? `Apply ${previewBg.name} (Option ${equipmentChoice})`
                          : `Select ${previewBg.name} (Option ${equipmentChoice})`}
                      </Button>
                    </div>

                    {previewBg.description && (
                      <p className="text-sm text-ink leading-relaxed border-t border-ink/15 pt-2.5 italic font-serif">
                        {previewBg.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* 3-Column Summary Cards: Ability Scores, Skill Proficiencies, Tool Proficiency */}
                <div className="grid gap-3 sm:grid-cols-3">
                  {/* 1. Ability Scores */}
                  <div className="stat-block rounded-sm p-3 space-y-1.5 border border-forest/35 bg-forest/5">
                    <div className="text-[0.65rem] font-display uppercase tracking-wider text-forest font-semibold flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> Ability Scores (+2/+1 or +1/+1/+1)
                    </div>
                    {previewBg.abilities && previewBg.abilities.length > 0 ? (
                      <>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {previewBg.abilities.map((ab: AbilityKey) => (
                            <span
                              key={ab}
                              className="rounded-sm border border-forest/40 bg-parchment-light px-2 py-0.5 font-display text-xs font-semibold text-forest"
                            >
                              {ABILITY_NAMES[ab]} ({ab.toUpperCase()})
                            </span>
                          ))}
                        </div>
                        <p className="text-[0.68rem] text-ink-faded leading-snug pt-0.5">
                          Increase one of these scores by <strong>+2</strong> and another by{' '}
                          <strong>+1</strong>, or increase all three by <strong>+1</strong>.
                        </p>
                      </>
                    ) : (
                      <p className="text-xs italic text-ink-faded">
                        Assign +2/+1 or +1/+1/+1 to any ability scores.
                      </p>
                    )}
                  </div>

                  {/* 2. Skill Proficiencies */}
                  <div className="stat-block rounded-sm p-3 space-y-1.5">
                    <div className="text-[0.65rem] font-display uppercase tracking-wider text-oxblood-deep font-semibold flex items-center gap-1">
                      <BookOpen className="h-3 w-3" /> Skill Proficiencies
                    </div>
                    {previewBg.skills && previewBg.skills.length > 0 ? (
                      <div className="space-y-1.5 pt-0.5">
                        <div className="flex flex-wrap gap-1.5">
                          {previewBg.skills.map((skId) => (
                            <span
                              key={skId}
                              className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-2 py-0.5 font-display text-xs font-semibold text-oxblood-deep"
                            >
                              {skillNameById(skId)}{' '}
                              <span className="text-[0.62rem] opacity-75">
                                ({skillAbilityById(skId)})
                              </span>
                            </span>
                          ))}
                        </div>
                        {previewBg.extraAnySkills && previewBg.extraAnySkills > 0 && (
                          <div className="rounded-sm border border-gold/60 bg-gold/20 px-2 py-1 text-[0.68rem] text-ink">
                            <strong>+ {previewBg.extraAnySkills} Any Skills or Tools</strong> from{' '}
                            <em>Skilled</em> Origin Feat
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs italic text-ink-faded">Choose 2 background skills.</p>
                    )}
                  </div>

                  {/* 3. Tool Proficiency */}
                  <div className="stat-block rounded-sm p-3 space-y-1.5">
                    <div className="text-[0.65rem] font-display uppercase tracking-wider text-royal font-semibold flex items-center gap-1">
                      <Hammer className="h-3 w-3" /> Tool Proficiency
                    </div>
                    {previewBg.toolProficiency ? (
                      <div className="space-y-1.5 pt-0.5">
                        <div className="font-display text-xs font-semibold text-ink">
                          {previewBg.toolProficiency}
                        </div>
                        {toolOptions.length > 0 && (
                          <div className="space-y-1">
                            <label className="text-[0.62rem] uppercase tracking-wider text-ink-faded block">
                              Choose specific{' '}
                              {effectiveToolCategory === 'artisan'
                                ? "Artisan's Tool"
                                : effectiveToolCategory === 'musical'
                                ? 'Musical Instrument'
                                : 'Gaming Set'}
                              :
                            </label>
                            <select
                              value={selectedToolForPreview ?? toolOptions[0]}
                              onChange={(e) =>
                                setToolChoiceByBgId((prev) => ({
                                  ...prev,
                                  [previewBg.id]: e.target.value,
                                }))
                              }
                              className="h-7 w-full rounded-sm border border-ink/40 bg-parchment-light px-2 text-xs font-display text-ink focus:outline-none focus:ring-1 focus:ring-oxblood"
                            >
                              {toolOptions.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs italic text-ink-faded">None specified.</p>
                    )}
                  </div>
                </div>

                {/* Origin Feat Full Details */}
                <div className="space-y-2">
                  <h3 className="font-display text-sm uppercase tracking-wider text-oxblood-deep flex items-center gap-1.5">
                    <Wand2 className="h-4 w-4" />
                    Origin Feat Granted
                  </h3>
                  {(previewBg.features ?? []).length === 0 ? (
                    <p className="text-xs italic text-ink-faded">
                      No Origin Feat attached to this background.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {previewBg.features.map((feat) => {
                        const refEntries = extractReferencedEntries(feat.description, glossaryMap);
                        const activeRefKey = expandedRefs[feat.id] ?? null;
                        const activeRefEntry: GlossaryEntry | undefined = activeRefKey
                          ? refEntries.find((e) => e.key === activeRefKey)
                          : undefined;
                        const spellChoices = (feat.grants ?? []).filter(
                          (g) => g.kind === 'spell-choice',
                        );

                        return (
                          <div
                            key={feat.id}
                            className="stat-block rounded-sm p-3.5 border border-oxblood/35 bg-parchment-light space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-display text-base font-semibold text-oxblood-deep">
                                  {feat.name}
                                </span>
                                {feat.usesFormula && (
                                  <span className="rounded-sm border border-oxblood/30 bg-oxblood/10 px-2 py-0.5 font-mono text-[0.65rem] text-oxblood-deep">
                                    Uses: {feat.usesFormula}
                                    {feat.reset && feat.reset !== 'none'
                                      ? ` / ${feat.reset} rest`
                                      : ''}
                                  </span>
                                )}
                              </div>
                              <span className="rounded-sm bg-oxblood/15 border border-oxblood/30 px-2 py-0.5 font-display text-[0.62rem] uppercase tracking-wider text-oxblood-deep">
                                Auto-Granted at Level 1
                              </span>
                            </div>

                            <div className="text-xs text-ink whitespace-pre-wrap leading-relaxed">
                              <KeywordText text={feat.description} />
                            </div>

                            {spellChoices.length > 0 && (
                              <div className="rounded-sm border border-royal/30 bg-royal/5 p-2 space-y-1">
                                <div className="text-[0.65rem] font-display uppercase tracking-wider text-royal font-semibold">
                                  Granted Spell Choices (pickable in Features / Grimoire tab):
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {spellChoices.map((g, idx) =>
                                    g.kind === 'spell-choice' ? (
                                      <span
                                        key={g.id || idx}
                                        className="rounded-sm border border-royal/35 bg-parchment-light px-2 py-0.5 font-display text-[0.68rem] text-royal"
                                      >
                                        {formatSpellChoiceConstraints(g.constraints)}
                                        {g.uses?.formula
                                          ? ` (${g.uses.formula}/${g.uses.reset ?? 'long'} rest free cast)`
                                          : ''}
                                      </span>
                                    ) : null,
                                  )}
                                </div>
                              </div>
                            )}

                            {refEntries.length > 0 && (
                              <div className="pt-1 border-t border-ink/15 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="text-[0.6rem] uppercase tracking-wider text-ink-faded mr-1">
                                    Referenced Rules ({previewMode === 'hover' ? 'hover' : 'click'}):
                                  </span>
                                  {refEntries.map((entry) => {
                                    const isOpen =
                                      previewMode === 'click' && activeRefKey === entry.key;
                                    const pill = (
                                      <button
                                        key={entry.key}
                                        type="button"
                                        onClick={() => {
                                          if (previewMode === 'click') {
                                            setExpandedRefs((prev) => ({
                                              ...prev,
                                              [feat.id]: prev[feat.id] === entry.key ? null : entry.key,
                                            }));
                                          }
                                        }}
                                        className={cn(
                                          'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[0.65rem] font-display transition-colors',
                                          isOpen
                                            ? 'border-oxblood bg-oxblood text-primary-foreground'
                                            : 'border-ink/30 bg-parchment text-ink hover:bg-secondary',
                                        )}
                                      >
                                        <BookOpen className="h-2.5 w-2.5" />
                                        {entry.name}
                                      </button>
                                    );
                                    return previewMode === 'hover' ? (
                                      <FloatingEntryPopover key={entry.key} entry={entry}>
                                        {pill}
                                      </FloatingEntryPopover>
                                    ) : (
                                      pill
                                    );
                                  })}
                                </div>

                                {previewMode === 'click' && activeRefEntry && (
                                  <div className="rounded-sm border border-oxblood/40 bg-parchment p-2.5 text-xs space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="font-display font-semibold text-oxblood-deep">
                                        {activeRefEntry.name}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedRefs((prev) => ({ ...prev, [feat.id]: null }))
                                        }
                                        className="text-ink-faded hover:text-ink"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                    <div className="text-ink whitespace-pre-wrap leading-relaxed">
                                      <KeywordText text={activeRefEntry.description} />
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Equipment Choice Section: Choose Option A or Option B */}
                {(previewBg.equipmentOptionA || previewBg.equipmentOptionB) && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm uppercase tracking-wider text-oxblood-deep flex items-center gap-1.5">
                        <Backpack className="h-4 w-4" />
                        Starting Equipment: Choose Option A or Option B
                      </h3>
                      <span className="text-xs italic text-ink-faded">
                        Adds selected gear and/or gold to your character’s Equipment &amp; Coin Pouch
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {/* Option A Card */}
                      {previewBg.equipmentOptionA && (
                        <div
                          onClick={() => setEquipmentChoice('A')}
                          className={cn(
                            'rounded-sm border-2 p-3.5 cursor-pointer transition-all flex flex-col justify-between space-y-2.5',
                            equipmentChoice === 'A'
                              ? 'border-oxblood bg-oxblood/10 shadow-sm'
                              : 'border-ink/25 bg-parchment-light/70 hover:bg-secondary/60',
                          )}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    'inline-flex h-5 w-5 items-center justify-center rounded-full font-display text-xs font-bold',
                                    equipmentChoice === 'A'
                                      ? 'bg-oxblood text-primary-foreground'
                                      : 'border border-ink/40 bg-parchment text-ink-faded',
                                  )}
                                >
                                  A
                                </span>
                                <span className="font-display text-sm font-semibold text-ink">
                                  Option A: Equipment Package + {previewBg.equipmentOptionA.gp} GP
                                </span>
                              </div>
                              {equipmentChoice === 'A' && (
                                <span className="rounded-sm bg-oxblood px-1.5 py-0.5 font-display text-[0.6rem] uppercase tracking-wider text-primary-foreground">
                                  Selected
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-ink-faded italic leading-snug">
                              {previewBg.equipmentOptionA.label}
                            </p>

                            {/* Itemized Gear Pills */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {previewBg.equipmentOptionA.items.map((item, idx) => {
                                const resolvedName =
                                  item.useChosenTool && selectedToolForPreview
                                    ? selectedToolForPreview
                                    : item.name;
                                return (
                                  <span
                                    key={`${item.name}-${idx}`}
                                    title={
                                      item.weapon
                                        ? `${resolvedName}: ${item.weapon.damageDice} ${item.weapon.damageType}${item.notes ? ` (${item.notes})` : ''}`
                                        : item.description ?? resolvedName
                                    }
                                    className={cn(
                                      'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[0.68rem] font-display',
                                      item.weapon
                                        ? 'border-oxblood/45 bg-parchment-light text-oxblood-deep font-semibold'
                                        : 'border-ink/30 bg-parchment-light text-ink',
                                    )}
                                  >
                                    {item.weapon && <Swords className="h-2.5 w-2.5 shrink-0" />}
                                    <span>
                                      {item.qty > 1 ? `${item.qty}× ` : ''}
                                      {resolvedName}
                                    </span>
                                    {item.weapon && (
                                      <span className="text-[0.6rem] opacity-80">
                                        ({item.weapon.damageDice})
                                      </span>
                                    )}
                                  </span>
                                );
                              })}
                              <span className="inline-flex items-center gap-1 rounded-sm border border-amber-700/50 bg-gold/25 px-2 py-0.5 text-[0.68rem] font-display font-bold text-ink">
                                <Coins className="h-3 w-3 text-amber-800" />
                                {previewBg.equipmentOptionA.gp} GP
                              </span>
                            </div>
                          </div>

                          <div className="pt-1 border-t border-ink/15 flex items-center justify-between text-[0.68rem] text-ink-faded">
                            <span>
                              Adds {previewBg.equipmentOptionA.items.length} item entry
                              {previewBg.equipmentOptionA.items.length === 1 ? '' : 's'} +{' '}
                              {previewBg.equipmentOptionA.gp} GP
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleConfirmChoose(previewBg, 'A');
                              }}
                              className="font-display font-semibold text-oxblood-deep hover:underline"
                            >
                              Choose with Option A →
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Option B Card */}
                      <div
                        onClick={() => setEquipmentChoice('B')}
                        className={cn(
                          'rounded-sm border-2 p-3.5 cursor-pointer transition-all flex flex-col justify-between space-y-2.5',
                          equipmentChoice === 'B'
                            ? 'border-oxblood bg-oxblood/10 shadow-sm'
                            : 'border-ink/25 bg-parchment-light/70 hover:bg-secondary/60',
                        )}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  'inline-flex h-5 w-5 items-center justify-center rounded-full font-display text-xs font-bold',
                                  equipmentChoice === 'B'
                                    ? 'bg-oxblood text-primary-foreground'
                                    : 'border border-ink/40 bg-parchment text-ink-faded',
                                )}
                              >
                                B
                              </span>
                              <span className="font-display text-sm font-semibold text-ink">
                                Option B: {previewBg.equipmentOptionB?.gp ?? 50} GP Starting Gold
                              </span>
                            </div>
                            {equipmentChoice === 'B' && (
                              <span className="rounded-sm bg-oxblood px-1.5 py-0.5 font-display text-[0.6rem] uppercase tracking-wider text-primary-foreground">
                                Selected
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-ink-faded italic leading-snug">
                            {previewBg.equipmentOptionB?.label ?? '(B) 50 GP'} — Take pure gold instead of the pre-packaged background gear so you can buy custom equipment.
                          </p>

                          <div className="pt-1">
                            <span className="inline-flex items-center gap-1.5 rounded-sm border border-amber-700/50 bg-gold/30 px-3 py-1 text-sm font-display font-bold text-ink">
                              <Coins className="h-4 w-4 text-amber-800" />
                              {previewBg.equipmentOptionB?.gp ?? 50} GP
                            </span>
                          </div>
                        </div>

                        <div className="pt-1 border-t border-ink/15 flex items-center justify-between text-[0.68rem] text-ink-faded">
                          <span>Sets background gold to {previewBg.equipmentOptionB?.gp ?? 50} GP</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleConfirmChoose(previewBg, 'B');
                            }}
                            className="font-display font-semibold text-oxblood-deep hover:underline"
                          >
                            Choose with Option B →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
