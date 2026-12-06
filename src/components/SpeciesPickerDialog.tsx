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
import type { SpeciesEntry } from '@/lib/types';
import { formatSpellChoiceConstraints } from '@/lib/rules';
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
  BookOpen,
  CheckCircle2,
  Eye,
  Footprints,
  Leaf,
  Plus,
  Ruler,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export interface SpeciesSelectionResult {
  speciesName: string;
  speed?: number;
  /** Map of library featureId -> chosenOptionIds selected while previewing this species */
  chosenOptionsByFeatureId?: Record<string, string[]>;
}

interface SpeciesPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  character?: Character;
  currentSpeciesName: string;
  currentChosenOptionsByFeatureId?: Record<string, string[]>;
  onSelectSpecies: (result: SpeciesSelectionResult) => void;
}

export const SpeciesPickerDialog = ({
  open,
  onOpenChange,
  character,
  currentSpeciesName,
  currentChosenOptionsByFeatureId,
  onSelectSpecies,
}: SpeciesPickerDialogProps) => {
  const allSpeciesList = useAppStore((s) => s.library.species) ?? [];
  const [showAllSources, setShowAllSources] = useState(false);
  const speciesList = useMemo(
    () => filterLibraryBySources(allSpeciesList, 'species', character, showAllSources),
    [allSpeciesList, character, showAllSources],
  );
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const librarySpells = useAppStore((s) => s.library.spells) ?? [];
  const libraryGlossary = useAppStore((s) => s.library.glossary) ?? [];

  const [searchQuery, setSearchQuery] = useState('');
  const [previewId, setPreviewId] = useState<string>('');
  const [chosenByFeatureId, setChosenByFeatureId] = useState<Record<string, string[]>>({});
  const [creatingCustom, setCreatingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [expandedRefs, setExpandedRefs] = useState<Record<string, string | null>>({});
  const [previewMode, setPreviewMode] = useChoicePreviewMode();

  useEffect(() => {
    if (!open) return;
    setSearchQuery('');
    const matched = speciesList.find(
      (s) => s.name.trim().toLowerCase() === (currentSpeciesName ?? '').trim().toLowerCase(),
    );
    const initialSp = matched ?? speciesList[0];
    if (initialSp) {
      setPreviewId(initialSp.id);
    }
    setChosenByFeatureId(currentChosenOptionsByFeatureId ?? {});
    setCreatingCustom(false);
    setCustomName('');
    setExpandedRefs({});
  }, [open, currentSpeciesName, currentChosenOptionsByFeatureId, speciesList]);

  const filteredSpecies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return speciesList;
    return speciesList.filter((sp) => {
      if (sp.name.toLowerCase().includes(q)) return true;
      if ((sp.description ?? '').toLowerCase().includes(q)) return true;
      return (sp.features ?? []).some(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.description ?? '').toLowerCase().includes(q) ||
          (f.options ?? []).some((o) => o.name.toLowerCase().includes(q)),
      );
    });
  }, [speciesList, searchQuery]);

  const previewSp: SpeciesEntry | undefined = useMemo(
    () => speciesList.find((s) => s.id === previewId) ?? filteredSpecies[0] ?? speciesList[0],
    [speciesList, filteredSpecies, previewId],
  );

  const glossaryMap = useMemo(
    () => buildGlossaryMap(libraryGlossary, librarySpells),
    [libraryGlossary, librarySpells],
  );

  const toggleFeatureOption = (featureId: string, optionId: string, maxChoices = 1) => {
    setChosenByFeatureId((prev) => {
      const cur = prev[featureId] ?? [];
      if (cur.includes(optionId)) {
        return { ...prev, [featureId]: cur.filter((id) => id !== optionId) };
      }
      if (maxChoices === 1) {
        return { ...prev, [featureId]: [optionId] };
      }
      if (cur.length >= maxChoices) {
        return { ...prev, [featureId]: [...cur.slice(1), optionId] };
      }
      return { ...prev, [featureId]: [...cur, optionId] };
    });
  };

  const handleCreateCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const newId = addLibraryEntry('species', {
      name: trimmed,
      creatureType: 'Humanoid',
      size: 'Medium',
      speed: 30,
      description: 'Custom species created in Species Picker.',
      features: [],
    });
    setPreviewId(newId);
    setCustomName('');
    setCreatingCustom(false);
    toast.success(`Created custom species "${trimmed}"`);
  };

  const handleConfirmChoose = (sp: SpeciesEntry) => {
    const spFeatureIds = new Set((sp.features ?? []).map((f) => f.id));
    const filteredChoices: Record<string, string[]> = {};
    for (const [fid, opts] of Object.entries(chosenByFeatureId)) {
      if (spFeatureIds.has(fid) && opts.length > 0) {
        filteredChoices[fid] = opts;
      }
    }
    onSelectSpecies({
      speciesName: sp.name,
      speed: sp.speed ?? 30,
      chosenOptionsByFeatureId: filteredChoices,
    });
    toast.success(`Selected ${sp.name}`);
    onOpenChange(false);
  };

  const isCurrentActive = Boolean(
    previewSp &&
      previewSp.name.trim().toLowerCase() === (currentSpeciesName ?? '').trim().toLowerCase(),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] max-h-[92vh] flex flex-col overflow-hidden border-2 border-ink/40 bg-parchment p-0 text-ink shadow-2xl">
        {/* Top Header */}
        <DialogHeader className="border-b border-ink/20 bg-parchment-dark/40 px-5 py-3.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
                <Leaf className="h-5 w-5 text-oxblood-deep" />
                2024 Character Species
              </DialogTitle>
              <DialogDescription className="font-script text-base italic text-ink-faded mt-0.5">
                Inspect species traits, Darkvision, Speed, and choose your Lineage, Draconic/Giant Ancestry, or Versatile Origin Feat.
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ChoicePreviewModeToggle mode={previewMode} onChange={setPreviewMode} />
            </div>
          </div>
        </DialogHeader>

        {/* Main Two-Column Body */}
        <div className="grid flex-1 min-h-0 md:grid-cols-[270px,1fr] divide-y md:divide-y-0 md:divide-x divide-ink/20 overflow-hidden">
          {/* Left Column: Species List */}
          <aside className="flex flex-col bg-parchment-dark/20 min-h-0 overflow-hidden">
            <div className="p-2.5 border-b border-ink/15 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-faded" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search species, lineages, traits..."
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
                  Available Species ({filteredSpecies.length})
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
                  New Homebrew Species
                </label>
                <div className="flex gap-1">
                  <Input
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Warforged..."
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
              {filteredSpecies.map((sp) => {
                const isPreviewing = previewSp?.id === sp.id;
                const isSelected =
                  sp.name.trim().toLowerCase() === (currentSpeciesName ?? '').trim().toLowerCase();
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setPreviewId(sp.id)}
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
                        {sp.name}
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
                      <span>{sp.speed ?? 30} ft</span>
                      {sp.darkvision && <span>· DV {sp.darkvision} ft</span>}
                      <span>· {(sp.features ?? []).length} traits</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Column: Species Full Breakdown & Interactive Choices */}
          <div className="flex flex-col min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            {!previewSp ? (
              <div className="py-12 text-center text-sm italic text-ink-faded">
                Select a species on the left to inspect its traits and lineages.
              </div>
            ) : (
              <>
                {/* Species Header Banner */}
                <div className="parchment-panel rounded-md p-4">
                  <div className="relative z-10 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-display text-2xl text-oxblood-deep">
                            {previewSp.name}
                          </h2>
                          {isCurrentActive && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/15 px-2 py-0.5 font-display text-xs text-forest">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Active Species
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-ink-faded">
                          <span className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink">
                            <Sparkles className="h-3 w-3 text-oxblood-deep" />
                            Type: <strong>{previewSp.creatureType ?? 'Humanoid'}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink">
                            <Ruler className="h-3 w-3 text-royal" />
                            Size: <strong>{previewSp.size ?? 'Medium'}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink">
                            <Footprints className="h-3 w-3 text-forest" />
                            Speed: <strong>{previewSp.speed ?? 30} feet</strong>
                          </span>
                          {previewSp.darkvision && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink">
                              <Eye className="h-3 w-3 text-amber-800" />
                              Darkvision: <strong>{previewSp.darkvision} feet</strong>
                            </span>
                          )}
                        </div>
                      </div>

                      <Button
                        type="button"
                        onClick={() => handleConfirmChoose(previewSp)}
                        className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display tracking-wide"
                      >
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                        {isCurrentActive ? `Apply ${previewSp.name}` : `Select ${previewSp.name}`}
                      </Button>
                    </div>

                    {previewSp.description && (
                      <p className="text-sm text-ink leading-relaxed border-t border-ink/15 pt-2.5 italic font-serif">
                        {previewSp.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Species Special Traits & Interactive Lineage/Ancestry Selectors */}
                <div className="space-y-3">
                  <h3 className="font-display text-sm uppercase tracking-wider text-oxblood-deep flex items-center gap-1.5">
                    <Wand2 className="h-4 w-4" />
                    {previewSp.name} Traits &amp; Lineages
                  </h3>

                  {(previewSp.features ?? []).map((feat) => {
                    const hasOptions = Boolean(feat.options && feat.options.length > 0);
                    const maxChoices = feat.optionChoicesCount ?? 1;
                    const chosenIds = chosenByFeatureId[feat.id] ?? [];
                    const refEntries = extractReferencedEntries(feat.description, glossaryMap);
                    const activeRefKey = expandedRefs[feat.id] ?? null;
                    const activeRefEntry: GlossaryEntry | undefined = activeRefKey
                      ? refEntries.find((e) => e.key === activeRefKey)
                      : undefined;

                    return (
                      <div
                        key={feat.id}
                        className="stat-block rounded-sm p-3.5 border border-ink/30 bg-parchment-light space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display text-base font-semibold text-oxblood-deep">
                              {feat.name}
                            </span>
                            {(feat.level ?? 1) > 1 && (
                              <span className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-2 py-0.5 font-display text-[0.65rem] font-semibold text-oxblood-deep">
                                Unlocks at Level {feat.level}
                              </span>
                            )}
                            {feat.usesFormula && (
                              <span className="rounded-sm border border-ink/30 bg-parchment px-2 py-0.5 font-mono text-[0.65rem] text-ink">
                                Uses: {feat.usesFormula}
                                {feat.reset && feat.reset !== 'none' ? ` / ${feat.reset} rest` : ''}
                              </span>
                            )}
                          </div>
                          {hasOptions && (
                            <span
                              className={cn(
                                'rounded-sm border px-2 py-0.5 font-display text-[0.62rem] uppercase tracking-wider',
                                chosenIds.length >= maxChoices
                                  ? 'border-forest/50 bg-forest/15 text-forest font-semibold'
                                  : 'border-oxblood/50 bg-oxblood/15 text-oxblood-deep font-semibold',
                              )}
                            >
                              {chosenIds.length >= maxChoices
                                ? `${chosenIds.length}/${maxChoices} Chosen`
                                : `Choose ${maxChoices}`}
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-ink whitespace-pre-wrap leading-relaxed">
                          <KeywordText text={feat.description} />
                        </div>

                        {/* Interactive Sub-Options Picker (Lineage, Draconic Ancestry, Giant Boon, Keen Senses, Human Skillful/Versatile, etc.) */}
                        {hasOptions && (
                          <div className="rounded-sm border border-oxblood/30 bg-parchment p-2.5 space-y-2">
                            <div className="text-[0.68rem] font-display uppercase tracking-wider text-oxblood-deep font-semibold">
                              {feat.optionPrompt ?? 'Choose Option'}:
                            </div>
                            <div
                              className={cn(
                                'grid gap-1.5',
                                (feat.options?.length ?? 0) > 6
                                  ? 'sm:grid-cols-2 lg:grid-cols-3'
                                  : 'sm:grid-cols-2',
                              )}
                            >
                              {feat.options!.map((opt) => {
                                const isChosen = chosenIds.includes(opt.id);
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      toggleFeatureOption(feat.id, opt.id, maxChoices)
                                    }
                                    className={cn(
                                      'rounded-sm border p-2 text-left transition-all space-y-1',
                                      isChosen
                                        ? 'border-oxblood bg-oxblood/15 ring-1 ring-oxblood/40'
                                        : 'border-ink/25 bg-parchment-light hover:bg-secondary/60',
                                    )}
                                  >
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="font-display text-xs font-semibold text-ink">
                                        {opt.name}
                                      </span>
                                      {isChosen && (
                                        <span className="rounded-sm bg-oxblood px-1.5 py-0.2 font-display text-[0.58rem] uppercase text-primary-foreground shrink-0">
                                          Chosen
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[0.68rem] text-ink-faded leading-snug">
                                      <KeywordText text={opt.description} />
                                    </div>
                                    {opt.grants && opt.grants.some((g) => g.kind === 'spell-choice') && (
                                      <div className="flex flex-wrap gap-1 pt-0.5">
                                        {opt.grants.map((g, idx) =>
                                          g.kind === 'spell-choice' ? (
                                            <span
                                              key={g.id || idx}
                                              className="rounded-sm border border-royal/35 bg-royal/10 px-1.5 py-0.2 font-display text-[0.6rem] text-royal"
                                            >
                                              {formatSpellChoiceConstraints(g.constraints)}
                                            </span>
                                          ) : null,
                                        )}
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {refEntries.length > 0 && (
                          <div className="pt-1 border-t border-ink/15 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[0.6rem] uppercase tracking-wider text-ink-faded mr-1">
                                Referenced Spells &amp; Rules ({previewMode === 'hover' ? 'hover' : 'click'}):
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
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
