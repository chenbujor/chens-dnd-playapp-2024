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
import type {
  CharacterFeature,
  ClassEntry,
  Grant,
  SpellEntry,
  SubclassEntry,
} from '@/lib/types';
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
  ChevronDown,
  ChevronUp,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

interface SubclassPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classEntry: ClassEntry | undefined;
  currentSubclassId: string | undefined;
  characterLevel: number;
  onSelectSubclass: (subclassId: string | undefined) => void;
}

const InlineSpellCard = ({
  spell,
  unlockLevel,
  onClose,
}: {
  spell: SpellEntry;
  unlockLevel?: number;
  onClose?: () => void;
}) => (
  <div className="rounded-sm border border-oxblood/40 bg-parchment-light p-3 text-xs shadow-sm space-y-1.5">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-2 flex-wrap">
        <Wand2 className="h-3.5 w-3.5 text-oxblood-deep" />
        <span className="font-display text-sm font-semibold text-oxblood-deep">
          {spell.name}
        </span>
        <span className="rounded-sm border border-oxblood/30 bg-oxblood/10 px-1.5 py-0.5 font-display text-[0.62rem] text-oxblood-deep">
          {spell.level === 0 ? `${spell.school} Cantrip` : `Level ${spell.level} ${spell.school}`}
        </span>
        {unlockLevel !== undefined && (
          <span className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.5 font-display text-[0.6rem] text-ink-faded">
            Granted at Class L{unlockLevel}
          </span>
        )}
        {spell.concentration && (
          <span className="rounded-sm border border-amber-700/40 bg-amber-500/10 px-1.5 py-0.5 font-display text-[0.6rem] text-amber-900">
            Concentration
          </span>
        )}
        {spell.ritual && (
          <span className="rounded-sm border border-forest/40 bg-forest/10 px-1.5 py-0.5 font-display text-[0.6rem] text-forest">
            Ritual
          </span>
        )}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-ink-faded hover:text-oxblood-deep p-0.5"
          title="Collapse spell card"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[0.7rem] text-ink-faded border-y border-ink/15 py-1">
      <div>
        <strong className="text-ink">Casting Time:</strong> {spell.castingTime}
      </div>
      <div>
        <strong className="text-ink">Range:</strong> {spell.range}
      </div>
      <div>
        <strong className="text-ink">Components:</strong> {spell.components}
      </div>
      <div>
        <strong className="text-ink">Duration:</strong> {spell.duration}
      </div>
    </div>

    <div className="text-ink whitespace-pre-wrap leading-relaxed">
      <KeywordText text={spell.description} />
    </div>

    {spell.higherLevels && (
      <div className="text-[0.7rem] italic text-ink-faded border-t border-ink/15 pt-1">
        <strong className="text-ink not-italic">Using a Higher-Level Spell Slot:</strong>{' '}
        <KeywordText text={spell.higherLevels} />
      </div>
    )}
  </div>
);

export const SubclassPickerDialog = ({
  open,
  onOpenChange,
  classEntry,
  currentSubclassId,
  characterLevel,
  onSelectSubclass,
}: SubclassPickerDialogProps) => {
  const addSubclass = useAppStore((s) => s.addSubclass);
  const librarySpells = useAppStore((s) => s.library.spells) ?? [];
  const libraryGlossary = useAppStore((s) => s.library.glossary) ?? [];

  const subclasses = useMemo(() => classEntry?.subclasses ?? [], [classEntry]);

  const [previewId, setPreviewId] = useState<string>('');
  const [creatingCustom, setCreatingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [expandedSpellIds, setExpandedSpellIds] = useState<Record<string, boolean>>({});
  const [expandAllSubclassSpells, setExpandAllSubclassSpells] = useState(false);
  const [expandedFeatureRefs, setExpandedFeatureRefs] = useState<Record<string, string | null>>({});
  const [previewMode, setPreviewMode] = useChoicePreviewMode();

  useEffect(() => {
    if (!open) return;
    if (currentSubclassId && subclasses.some((s) => s.id === currentSubclassId)) {
      setPreviewId(currentSubclassId);
    } else if (subclasses.length > 0) {
      setPreviewId(subclasses[0].id);
    } else {
      setPreviewId('');
    }
    setCreatingCustom(false);
    setCustomName('');
    setExpandedSpellIds({});
    setExpandAllSubclassSpells(false);
    setExpandedFeatureRefs({});
  }, [open, currentSubclassId, subclasses]);

  const previewSub: SubclassEntry | undefined = useMemo(
    () => subclasses.find((s) => s.id === previewId) ?? subclasses[0],
    [subclasses, previewId],
  );

  const spellById = useMemo(() => {
    const map = new Map<string, SpellEntry>();
    for (const sp of librarySpells) {
      map.set(sp.id, sp);
      map.set(sp.name.toLowerCase(), sp);
    }
    return map;
  }, [librarySpells]);

  const glossaryMap = useMemo(
    () => buildGlossaryMap(libraryGlossary, librarySpells),
    [libraryGlossary, librarySpells],
  );

  const toggleSpellExpanded = (key: string) => {
    setExpandedSpellIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCreateCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed || !classEntry) return;
    const newId = addSubclass(classEntry.id, trimmed);
    setPreviewId(newId);
    setCustomName('');
    setCreatingCustom(false);
    toast.success(`Created custom subclass "${trimmed}"`);
  };

  const handleConfirmChoose = (sub: SubclassEntry) => {
    onSelectSubclass(sub.id);
    toast.success(`Selected ${sub.name} (${classEntry?.name})`);
    onOpenChange(false);
  };

  const handleClearSubclass = () => {
    onSelectSubclass(undefined);
    toast.info('Cleared subclass selection');
    onOpenChange(false);
  };

  const sortedFeatures = [...(previewSub?.features ?? [])].sort(
    (a, b) => (a.level ?? 3) - (b.level ?? 3),
  );

  // Collect all direct and option-granted spells across the previewed subclass's features grouped by level
  const subclassSpellsByLevel = useMemo(() => {
    if (!previewSub) return [];
    const byLvl = new Map<
      number,
      Array<{ spell?: SpellEntry; label: string; optionLabel?: string; idKey: string }>
    >();

    const addGrant = (g: Grant, defaultLvl: number, optionLabel?: string) => {
      const lvl = g.level ?? defaultLvl;
      const list = byLvl.get(lvl) ?? [];
      if (g.kind === 'spell') {
        const sp = spellById.get(g.librarySpellId);
        const label = sp?.name ?? g.librarySpellId;
        const idKey = `${optionLabel ?? 'base'}:${g.librarySpellId}`;
        if (!list.some((x) => x.idKey === idKey)) {
          list.push({ spell: sp, label, optionLabel, idKey });
        }
      } else if (g.kind === 'spell-choice') {
        const label = `Choice: ${formatSpellChoiceConstraints(g.constraints)}`;
        const idKey = `${optionLabel ?? 'base'}:${g.id}`;
        list.push({ label, optionLabel, idKey });
      }
      byLvl.set(lvl, list);
    };

    for (const f of previewSub.features) {
      const defLvl = f.level ?? 3;
      for (const g of f.grants ?? []) {
        if (g.kind === 'spell' || g.kind === 'spell-choice') {
          addGrant(g, defLvl);
        }
      }
      for (const opt of f.options ?? []) {
        for (const g of opt.grants ?? []) {
          if (g.kind === 'spell' || g.kind === 'spell-choice') {
            addGrant(g, defLvl, opt.name);
          }
        }
      }
    }
    return [...byLvl.entries()].sort((a, b) => a[0] - b[0]);
  }, [previewSub, spellById]);

  const allUniqueSubclassSpells = useMemo(() => {
    const seen = new Map<string, { spell: SpellEntry; unlockLevel: number }>();
    for (const [lvl, items] of subclassSpellsByLevel) {
      for (const it of items) {
        if (it.spell && !seen.has(it.spell.id)) {
          seen.set(it.spell.id, { spell: it.spell, unlockLevel: lvl });
        }
      }
    }
    return Array.from(seen.values());
  }, [subclassSpellsByLevel]);

  if (!classEntry) return null;

  const getFeatureGrantedSpells = (f: CharacterFeature) => {
    const out: Array<{ spell: SpellEntry; unlockLevel: number }> = [];
    const seen = new Set<string>();
    for (const g of f.grants ?? []) {
      if (g.kind === 'spell') {
        const sp = spellById.get(g.librarySpellId);
        if (sp && !seen.has(sp.id)) {
          seen.add(sp.id);
          out.push({ spell: sp, unlockLevel: g.level ?? f.level ?? 3 });
        }
      }
    }
    return out;
  };

  const isCurrentActive = Boolean(previewSub && currentSubclassId === previewSub.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] max-h-[92vh] flex flex-col overflow-hidden border-2 border-ink/40 bg-parchment p-0 text-ink shadow-2xl">
        {/* Top Header */}
        <DialogHeader className="border-b border-ink/20 bg-parchment-dark/40 px-5 py-4 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
                <Shield className="h-5 w-5 text-oxblood-deep" />
                {classEntry.name} Subclasses
              </DialogTitle>
              <DialogDescription className="font-script text-base italic text-ink-faded mt-0.5">
                Inspect every subclass’s full feature progression, spells, keywords, and internal options before choosing.
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ChoicePreviewModeToggle mode={previewMode} onChange={setPreviewMode} />
              <span className="rounded-sm border border-ink/30 bg-parchment-light px-2.5 py-1 font-display text-xs text-ink">
                Character Level {characterLevel}
              </span>
              {currentSubclassId && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleClearSubclass}
                  className="h-8 text-xs border-oxblood/40 text-oxblood-deep hover:bg-oxblood/10"
                >
                  <X className="mr-1 h-3.5 w-3.5" />
                  Clear Subclass
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Body: Left Subclass List + Right Full Inspector */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Column: Subclass List */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-ink/20 bg-parchment-dark/20 flex flex-col overflow-y-auto p-3 space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[0.68rem] font-display uppercase tracking-wider text-ink-faded">
                Available Subclasses ({subclasses.length})
              </span>
              <button
                type="button"
                onClick={() => setCreatingCustom((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-display text-oxblood-deep hover:underline"
              >
                <Plus className="h-3 w-3" /> Custom
              </button>
            </div>

            {creatingCustom && (
              <div className="rounded-sm border border-oxblood/40 bg-parchment-light p-2.5 space-y-2">
                <label className="block text-[0.65rem] font-display uppercase tracking-wider text-oxblood-deep">
                  New {classEntry.name} Subclass
                </label>
                <Input
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Enter subclass name..."
                  className="h-8 text-xs bg-parchment"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateCustom();
                    }
                  }}
                />
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateCustom}
                    disabled={!customName.trim()}
                    className="h-7 px-2.5 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                  >
                    Create
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCreatingCustom(false);
                      setCustomName('');
                    }}
                    className="h-7 px-2 text-xs"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {subclasses.map((sb) => {
                const isPreviewed = previewSub?.id === sb.id;
                const isActive = currentSubclassId === sb.id;
                const unlockedCount = sb.features.filter(
                  (f) => (f.level ?? 3) <= characterLevel,
                ).length;
                const hasSubOptions = sb.features.some(
                  (f) => f.options && f.options.length > 0,
                );

                return (
                  <button
                    key={sb.id}
                    type="button"
                    onClick={() => {
                      setPreviewId(sb.id);
                      setExpandedSpellIds({});
                      setExpandAllSubclassSpells(false);
                      setExpandedFeatureRefs({});
                    }}
                    className={cn(
                      'w-full text-left rounded-sm border p-3 transition-all space-y-1',
                      isPreviewed
                        ? 'border-oxblood bg-parchment-light shadow-md ring-1 ring-oxblood/40'
                        : 'border-ink/25 bg-parchment/70 hover:bg-parchment-light hover:border-ink/45',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display text-sm font-semibold text-ink">
                        {sb.name}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-sm bg-forest px-1.5 py-0.5 font-display text-[0.6rem] uppercase tracking-wider text-primary-foreground shrink-0">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Active
                        </span>
                      )}
                    </div>

                    {sb.description && (
                      <p className="text-xs italic text-ink-faded line-clamp-2">
                        {sb.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[0.65rem] text-ink-faded">
                      <span className="rounded-sm border border-ink/20 bg-parchment px-1.5 py-0.2 font-display">
                        {unlockedCount}/{sb.features.length} features at L{characterLevel}
                      </span>
                      {sb.caster && sb.caster !== 'none' && (
                        <span className="rounded-sm border border-oxblood/30 bg-oxblood/10 px-1.5 py-0.2 font-display text-oxblood-deep capitalize">
                          {sb.caster} caster
                        </span>
                      )}
                      {hasSubOptions && (
                        <span className="rounded-sm border border-gold/50 bg-gold/15 px-1.5 py-0.2 font-display text-ink">
                          Has Sub-Options
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Detailed Subclass Preview */}
          <div className="md:col-span-8 flex flex-col min-h-0 overflow-y-auto">
            {previewSub ? (
              <div className="p-5 space-y-5">
                {/* Subclass Banner + Choose CTA */}
                <div className="rounded-md border-2 border-ink/30 bg-parchment-light p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-display text-2xl text-oxblood-deep">
                          {previewSub.name}
                        </h2>
                        <span className="rounded-sm border border-ink/30 bg-parchment px-2 py-0.5 font-display text-xs text-ink-faded">
                          {classEntry.name} Subclass
                        </span>
                        {previewSub.caster && previewSub.caster !== 'none' && (
                          <span className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-2 py-0.5 font-display text-xs text-oxblood-deep capitalize">
                            {previewSub.caster} Spellcaster
                          </span>
                        )}
                      </div>
                      {previewSub.description && (
                        <p className="text-sm italic text-ink-faded">
                          <KeywordText text={previewSub.description} />
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      {isCurrentActive ? (
                        <div className="inline-flex items-center gap-1.5 rounded-sm border border-forest bg-forest/15 px-3 py-1.5 font-display text-xs font-semibold text-forest">
                          <CheckCircle2 className="h-4 w-4" />
                          Currently Active Subclass
                        </div>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => handleConfirmChoose(previewSub)}
                          className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display text-sm px-4 shadow"
                        >
                          <CheckCircle2 className="mr-1.5 h-4 w-4" />
                          Choose {previewSub.name}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Level Progression Pills */}
                  {sortedFeatures.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-ink/15">
                      <span className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded mr-1">
                        Feature Progression:
                      </span>
                      {sortedFeatures.map((f) => {
                        const unlocked = (f.level ?? 3) <= characterLevel;
                        return (
                          <FloatingEntryPopover
                            key={f.id}
                            enabled={previewMode === 'hover'}
                            entry={{
                              id: f.id,
                              name: f.name,
                              subtitle: `Level ${f.level ?? 3} ${previewSub.name} Feature`,
                              description: f.description,
                            }}
                          >
                            <a
                              href={`#sub-feat-${f.id}`}
                              className={cn(
                                'rounded-sm border px-2 py-0.5 font-display text-xs transition-colors',
                                unlocked
                                  ? 'border-oxblood/40 bg-oxblood/10 text-oxblood-deep font-semibold'
                                  : 'border-ink/20 bg-parchment text-ink-faded',
                              )}
                            >
                              L{f.level ?? 3}: {f.name}
                            </a>
                          </FloatingEntryPopover>
                        );
                      })}
                    </div>
                  )}

                  {/* Interactive Granted Subclass Spells Summary */}
                  {subclassSpellsByLevel.length > 0 && (
                    <div className="rounded-sm border border-ink/25 bg-parchment p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs font-display uppercase tracking-wider text-oxblood-deep">
                          <Wand2 className="h-3.5 w-3.5" />
                          <span>
                            Granted Subclass Spells ({allUniqueSubclassSpells.length} spells —{' '}
                            {previewMode === 'hover'
                              ? 'hover any spell to float its card, or click to expand'
                              : 'click any spell to read its full card'}
                            )
                          </span>
                        </div>
                        {allUniqueSubclassSpells.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandAllSubclassSpells((v) => !v)}
                            className="inline-flex items-center gap-1 text-xs font-display text-oxblood-deep hover:underline"
                          >
                            {expandAllSubclassSpells ? (
                              <>
                                <ChevronUp className="h-3.5 w-3.5" /> Hide All Spell Cards
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5" /> Expand All {allUniqueSubclassSpells.length} Spell Cards
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="grid gap-1.5 sm:grid-cols-2 text-xs">
                        {subclassSpellsByLevel.map(([lvl, items]) => {
                          const unlocked = lvl <= characterLevel;
                          return (
                            <div
                              key={lvl}
                              className={cn(
                                'rounded-sm border p-2 space-y-1',
                                unlocked
                                  ? 'border-forest/35 bg-forest/5 text-ink'
                                  : 'border-ink/20 bg-parchment-light/60 text-ink-faded',
                              )}
                            >
                              <div className="font-display font-semibold text-oxblood-deep">
                                Class Level {lvl}:
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {items.map((it) => {
                                  if (!it.spell) {
                                    return (
                                      <span
                                        key={it.idKey}
                                        className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.5 text-[0.7rem] italic"
                                      >
                                        {it.optionLabel ? `${it.optionLabel}: ` : ''}
                                        {it.label}
                                      </span>
                                    );
                                  }
                                  const sp = it.spell;
                                  const isExp =
                                    expandAllSubclassSpells || Boolean(expandedSpellIds[sp.id]);
                                  return (
                                    <FloatingEntryPopover
                                      key={it.idKey}
                                      enabled={previewMode === 'hover'}
                                      entry={{
                                        id: `spell:${sp.id}`,
                                        name: sp.name,
                                        description: sp.description,
                                        spell: sp,
                                      }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => toggleSpellExpanded(sp.id)}
                                        className={cn(
                                          'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[0.7rem] font-display transition-colors',
                                          isExp
                                            ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                                            : 'border-oxblood/40 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10',
                                        )}
                                        title={
                                          previewMode === 'hover'
                                            ? 'Hover to preview floating card · Click to pin inline'
                                            : 'Click to inspect full spell card'
                                        }
                                      >
                                        <Wand2 className="h-2.5 w-2.5" />
                                        <span>
                                          {it.optionLabel ? `${it.optionLabel}: ` : ''}
                                          {sp.name}
                                        </span>
                                      </button>
                                    </FloatingEntryPopover>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Expanded Spell Cards in Summary */}
                      {allUniqueSubclassSpells
                        .filter(
                          ({ spell }) =>
                            expandAllSubclassSpells || Boolean(expandedSpellIds[spell.id]),
                        )
                        .map(({ spell, unlockLevel }) => (
                          <InlineSpellCard
                            key={spell.id}
                            spell={spell}
                            unlockLevel={unlockLevel}
                            onClose={
                              expandAllSubclassSpells
                                ? undefined
                                : () => toggleSpellExpanded(spell.id)
                            }
                          />
                        ))}
                    </div>
                  )}
                </div>

                {/* Detailed Feature Cards (All Levels) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="font-display text-sm uppercase tracking-wider text-ink-faded">
                      Full Subclass Features ({sortedFeatures.length})
                    </h3>
                    <span className="text-xs italic text-ink-faded">
                      Tip: Hover or click any underlined keyword or spell in the text, or click the reference chips below each feature.
                    </span>
                  </div>

                  {sortedFeatures.length === 0 ? (
                    <p className="text-sm italic text-ink-faded">
                      No features defined for this subclass yet. You can add features to it in the Codex Library.
                    </p>
                  ) : (
                    sortedFeatures.map((f) => {
                      const featLvl = f.level ?? 3;
                      const unlocked = featLvl <= characterLevel;
                      const featGrantedSpells = getFeatureGrantedSpells(f);

                      // Extract all keywords and spells mentioned in the feature description + option descriptions
                      const combinedText = [
                        f.description,
                        ...(f.options ?? []).map((o) => `${o.name}. ${o.description}`),
                      ].join('\n');
                      const referencedEntries = extractReferencedEntries(
                        combinedText,
                        glossaryMap,
                      );
                      // Also ensure any granted spells on f or its options are included in reference chips
                      const refMap = new Map<string, GlossaryEntry>();
                      for (const { spell } of featGrantedSpells) {
                        const entry = glossaryMap.get(spell.name.toLowerCase());
                        if (entry) refMap.set(entry.id, entry);
                      }
                      for (const opt of f.options ?? []) {
                        for (const g of opt.grants ?? []) {
                          if (g.kind === 'spell') {
                            const sp = spellById.get(g.librarySpellId);
                            const entry = sp
                              ? glossaryMap.get(sp.name.toLowerCase())
                              : undefined;
                            if (entry) refMap.set(entry.id, entry);
                          }
                        }
                      }
                      for (const re of referencedEntries) {
                        refMap.set(re.id, re);
                      }
                      const allFeatureRefs = Array.from(refMap.values());
                      const activeRefId = expandedFeatureRefs[f.id] ?? null;
                      const activeRefEntry = allFeatureRefs.find((r) => r.id === activeRefId);

                      return (
                        <div
                          key={f.id}
                          id={`sub-feat-${f.id}`}
                          className={cn(
                            'rounded-md border p-4 space-y-3 transition-all',
                            unlocked
                              ? 'border-ink/35 bg-parchment-light shadow-sm'
                              : 'border-ink/20 bg-parchment/60 opacity-95',
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={cn(
                                  'rounded-sm px-2 py-0.5 font-display text-xs font-semibold uppercase tracking-wider',
                                  unlocked
                                    ? 'bg-oxblood text-primary-foreground'
                                    : 'border border-ink/30 bg-parchment text-ink-faded',
                                )}
                              >
                                Level {featLvl}
                              </span>
                              <h4 className="font-display text-lg text-ink">{f.name}</h4>
                              {f.reset && f.reset !== 'none' && (
                                <span className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.5 text-[0.65rem] uppercase tracking-wider text-ink-faded">
                                  {f.usesFormula ? `${f.usesFormula} uses · ` : ''}
                                  {f.reset} rest
                                </span>
                              )}
                            </div>

                            {unlocked ? (
                              <span className="inline-flex items-center gap-1 rounded-sm border border-forest/40 bg-forest/15 px-2 py-0.5 text-[0.65rem] font-semibold text-forest">
                                <CheckCircle2 className="h-3 w-3" />
                                Unlocked at L{characterLevel}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment px-2 py-0.5 text-[0.65rem] text-ink-faded">
                                <Lock className="h-3 w-3" />
                                Unlocks at Level {featLvl}
                              </span>
                            )}
                          </div>

                          {f.description && (
                            <div className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                              <KeywordText text={f.description} />
                            </div>
                          )}

                          {/* Preview of In-Subclass Selectable Options (with per-option granted spells!) */}
                          {f.options && f.options.length > 0 && (
                            <div className="mt-2 rounded-sm border border-oxblood/30 bg-parchment p-3 space-y-2.5">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-1.5 text-xs font-display uppercase tracking-wider text-oxblood-deep">
                                  <Sparkles className="h-3.5 w-3.5" />
                                  <span>
                                    {f.optionPrompt ?? 'Selectable Feature Options'} ({f.options.length} options)
                                  </span>
                                </div>
                                <span className="text-[0.68rem] italic text-ink-faded">
                                  Selectable directly inside this feature on your character sheet
                                </span>
                              </div>
                              <div className="grid gap-2 sm:grid-cols-2">
                                {f.options.map((opt) => {
                                  const optSpells = (opt.grants ?? [])
                                    .filter(
                                      (g): g is Extract<Grant, { kind: 'spell' }> =>
                                        g.kind === 'spell',
                                    )
                                    .map((g) => ({
                                      spell: spellById.get(g.librarySpellId),
                                      level: g.level ?? featLvl,
                                    }))
                                    .filter(
                                      (x): x is { spell: SpellEntry; level: number } =>
                                        Boolean(x.spell),
                                    );

                                  return (
                                    <div
                                      key={opt.id}
                                      className="rounded-sm border border-ink/20 bg-parchment-light p-2.5 text-xs space-y-1.5"
                                    >
                                      <div className="font-display font-semibold text-oxblood-deep">
                                        {opt.name}
                                      </div>
                                      <div className="text-ink-faded whitespace-pre-wrap leading-snug">
                                        <KeywordText text={opt.description} />
                                      </div>
                                      {optSpells.length > 0 && (
                                        <div className="flex flex-wrap gap-1 pt-1 border-t border-ink/10">
                                          {optSpells.map(({ spell, level }) => {
                                            const active =
                                              activeRefId === `spell:${spell.id}`;
                                            return (
                                              <FloatingEntryPopover
                                                key={spell.id}
                                                enabled={previewMode === 'hover'}
                                                entry={{
                                                  id: `spell:${spell.id}`,
                                                  name: spell.name,
                                                  description: spell.description,
                                                  spell,
                                                }}
                                              >
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setExpandedFeatureRefs((prev) => ({
                                                      ...prev,
                                                      [f.id]: active
                                                        ? null
                                                        : `spell:${spell.id}`,
                                                    }))
                                                  }
                                                  className={cn(
                                                    'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[0.65rem] font-display transition-colors',
                                                    active
                                                      ? 'border-oxblood bg-oxblood text-primary-foreground'
                                                      : 'border-oxblood/35 bg-parchment text-oxblood-deep hover:bg-oxblood/10',
                                                  )}
                                                >
                                                  <Wand2 className="h-2.5 w-2.5" />
                                                  <span>
                                                    L{level}: {spell.name}
                                                  </span>
                                                </button>
                                              </FloatingEntryPopover>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Referenced Keywords & Spells Inspector Bar for this Feature */}
                          {allFeatureRefs.length > 0 && (
                            <div className="rounded-sm border border-ink/20 bg-parchment/80 p-2.5 space-y-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 text-[0.65rem] font-display uppercase tracking-wider text-ink-faded mr-1">
                                  <BookOpen className="h-3 w-3 text-oxblood-deep" />
                                  Spells & Keywords in this Feature (
                                  {previewMode === 'hover'
                                    ? 'hover to float · click to pin'
                                    : 'click to inspect'}
                                  ):
                                </span>
                                {allFeatureRefs.map((ref) => {
                                  const isSpell = Boolean(ref.spell);
                                  const isSelected = activeRefId === ref.id;
                                  return (
                                    <FloatingEntryPopover
                                      key={ref.id}
                                      enabled={previewMode === 'hover'}
                                      entry={ref}
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedFeatureRefs((prev) => ({
                                            ...prev,
                                            [f.id]: isSelected ? null : ref.id,
                                          }))
                                        }
                                        className={cn(
                                          'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[0.68rem] font-display transition-colors',
                                          isSelected
                                            ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                                            : isSpell
                                            ? 'border-oxblood/40 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10'
                                            : 'border-ink/30 bg-parchment-light text-ink hover:bg-secondary',
                                        )}
                                      >
                                        {isSpell ? (
                                          <Wand2 className="h-2.5 w-2.5" />
                                        ) : (
                                          <Sparkles className="h-2.5 w-2.5 text-oxblood-deep" />
                                        )}
                                        <span>{ref.name}</span>
                                      </button>
                                    </FloatingEntryPopover>
                                  );
                                })}
                              </div>

                              {activeRefEntry && (
                                <div className="pt-1">
                                  {activeRefEntry.spell ? (
                                    <InlineSpellCard
                                      spell={activeRefEntry.spell}
                                      onClose={() =>
                                        setExpandedFeatureRefs((prev) => ({
                                          ...prev,
                                          [f.id]: null,
                                        }))
                                      }
                                    />
                                  ) : (
                                    <div className="rounded-sm border border-ink/30 bg-parchment-light p-3 text-xs space-y-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-display text-sm font-semibold text-oxblood-deep">
                                          {activeRefEntry.name}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedFeatureRefs((prev) => ({
                                              ...prev,
                                              [f.id]: null,
                                            }))
                                          }
                                          className="text-ink-faded hover:text-oxblood-deep p-0.5"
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
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Bottom Choose Button */}
                {!isCurrentActive && (
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-ink/20">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      className="border-ink/35 bg-parchment"
                    >
                      Close
                    </Button>
                    <Button
                      type="button"
                      onClick={() => handleConfirmChoose(previewSub)}
                      className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display px-5"
                    >
                      <CheckCircle2 className="mr-1.5 h-4 w-4" />
                      Confirm & Choose {previewSub.name}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-ink-faded italic">
                Select a subclass on the left to inspect its features.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
