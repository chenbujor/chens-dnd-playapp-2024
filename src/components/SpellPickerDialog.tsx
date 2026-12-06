import { useState, useMemo, useEffect } from 'react';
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
import {
  SPELL_SCHOOLS,
  type Character,
  type Grant,
  type SourceType,
  type SpellChoiceConstraints,
  type SpellEntry,
  type SpellLinkedSource,
} from '@/lib/types';
import {
  formatSpellChoiceConstraints,
  isSpellSourceOrphaned,
  maxCantripsKnown,
  maxPreparedSpells,
  type Derived,
} from '@/lib/rules';
import { SourceTag } from '@/components/SourceTag';
import {
  KeywordText,
  useChoicePreviewMode,
  ChoicePreviewModeToggle,
  FloatingEntryPopover,
} from '@/components/KeywordText';
import { cn } from '@/lib/utils';
import {
  BookOpen,
  Check,
  CheckCircle2,
  LockOpen,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export interface GroupedSpellSource {
  key: string; // e.g. 'feature:feat-1' or 'item:item-1'
  sourceKind: 'feature' | 'item';
  sourceId: string;
  sourceName: string;
  sourceType: SourceType;
  quotaSummary: string;
  fixedSpells: Array<{
    grantId: string;
    spell?: SpellEntry;
    alwaysPrepared?: boolean;
    uses?: Grant['uses'];
  }>;
  choiceSlots: Array<{
    index: number; // 1-based index among choices in this source
    sourceKind: 'feature' | 'item';
    sourceId: string;
    grant: Extract<Grant, { kind: 'spell-choice' }>;
    chosenSpell?: SpellEntry;
    label: string;
  }>;
}

function makeChoiceSlotLabels(
  choiceGrants: Array<Extract<Grant, { kind: 'spell-choice' }>>,
): string[] {
  const bucketKey = (g: Extract<Grant, { kind: 'spell-choice' }>) => {
    const c = g.constraints ?? {};
    if (c.minLevel === 0 && c.maxLevel === 0) return 'Cantrip';
    if (c.minLevel !== undefined && c.minLevel === c.maxLevel) return `Level ${c.minLevel}`;
    return 'Spell';
  };
  const totals = new Map<string, number>();
  for (const g of choiceGrants) {
    const k = bucketKey(g);
    totals.set(k, (totals.get(k) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  return choiceGrants.map((g) => {
    const k = bucketKey(g);
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return (totals.get(k) ?? 0) > 1 ? `${k} #${n}` : k;
  });
}

function summarizeChoiceQuotas(
  choiceGrants: Array<Extract<Grant, { kind: 'spell-choice' }>>,
): string {
  const counts = new Map<string, number>();
  for (const g of choiceGrants) {
    const desc = formatSpellChoiceConstraints(g.constraints);
    counts.set(desc, (counts.get(desc) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([desc, count]) => (count > 1 ? `${count}× (${desc})` : desc))
    .join('  +  ');
}

export function buildGroupedSpellSources(
  character: Character,
  librarySpells: SpellEntry[],
): GroupedSpellSource[] {
  const byNameAndType = new Map<
    string,
    {
      key: string;
      sourceKind: 'feature' | 'item';
      sourceId: string;
      sourceName: string;
      sourceType: SourceType;
      fixedGrants: Array<Extract<Grant, { kind: 'spell' }>>;
      choiceEntries: Array<{
        sourceKind: 'feature' | 'item';
        sourceId: string;
        grant: Extract<Grant, { kind: 'spell-choice' }>;
      }>;
    }
  >();

  const charLevel = character.level ?? 1;
  for (const f of character.features ?? []) {
    const fixedGrants = (f.grants ?? []).filter(
      (g): g is Extract<Grant, { kind: 'spell' }> => g.kind === 'spell' && (g.level ?? 1) <= charLevel,
    );
    const choiceGrants = (f.grants ?? []).filter(
      (g): g is Extract<Grant, { kind: 'spell-choice' }> =>
        g.kind === 'spell-choice' && (g.level ?? 1) <= charLevel,
    );
    if (fixedGrants.length === 0 && choiceGrants.length === 0) continue;

    const dedupKey = `feature:${(f.source ?? 'feat')}:${f.name.trim().toLowerCase()}`;
    const existing = byNameAndType.get(dedupKey);
    if (existing) {
      existing.fixedGrants.push(...fixedGrants);
      existing.choiceEntries.push(
        ...choiceGrants.map((grant) => ({
          sourceKind: 'feature' as const,
          sourceId: f.id,
          grant,
        })),
      );
    } else {
      byNameAndType.set(dedupKey, {
        key: `feature:${f.id}`,
        sourceKind: 'feature',
        sourceId: f.id,
        sourceName: f.name,
        sourceType: f.source ?? 'feat',
        fixedGrants: [...fixedGrants],
        choiceEntries: choiceGrants.map((grant) => ({
          sourceKind: 'feature' as const,
          sourceId: f.id,
          grant,
        })),
      });
    }
  }

  for (const it of character.inventory ?? []) {
    if (it.equipped === false) continue;
    if (it.attunable && !it.attuned) continue;
    const fixedGrants = (it.grants ?? []).filter(
      (g): g is Extract<Grant, { kind: 'spell' }> => g.kind === 'spell',
    );
    const choiceGrants = (it.grants ?? []).filter(
      (g): g is Extract<Grant, { kind: 'spell-choice' }> => g.kind === 'spell-choice',
    );
    if (fixedGrants.length === 0 && choiceGrants.length === 0) continue;

    const dedupKey = `item:${it.id}`;
    byNameAndType.set(dedupKey, {
      key: `item:${it.id}`,
      sourceKind: 'item',
      sourceId: it.id,
      sourceName: it.name,
      sourceType: 'item',
      fixedGrants: [...fixedGrants],
      choiceEntries: choiceGrants.map((grant) => ({
        sourceKind: 'item' as const,
        sourceId: it.id,
        grant,
      })),
    });
  }

  const groups: GroupedSpellSource[] = [];
  for (const entry of byNameAndType.values()) {
    const rawGrants = entry.choiceEntries.map((c) => c.grant);
    const labels = makeChoiceSlotLabels(rawGrants);
    groups.push({
      key: entry.key,
      sourceKind: entry.sourceKind,
      sourceId: entry.sourceId,
      sourceName: entry.sourceName,
      sourceType: entry.sourceType,
      quotaSummary: summarizeChoiceQuotas(rawGrants),
      fixedSpells: entry.fixedGrants.map((g) => ({
        grantId: g.id,
        spell: librarySpells.find((s) => s.id === g.librarySpellId),
        alwaysPrepared: g.alwaysPrepared,
        uses: g.uses,
      })),
      choiceSlots: entry.choiceEntries.map((ce, idx) => ({
        index: idx + 1,
        sourceKind: ce.sourceKind,
        sourceId: ce.sourceId,
        grant: ce.grant,
        chosenSpell: ce.grant.chosenSpellId
          ? librarySpells.find((s) => s.id === ce.grant.chosenSpellId)
          : undefined,
        label: labels[idx],
      })),
    });
  }

  return groups;
}

export type SpellPickerTarget =
  | {
      mode: 'source-group';
      groupKey: string;
      initialGrantId?: string;
    }
  | {
      mode: 'class';
      initialTab: 'cantrips' | 'leveled';
    }
  | {
      mode: 'free';
      defaultLinkedSourceKey?: string;
    };

interface SpellPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  character: Character;
  derived: Derived;
  target: SpellPickerTarget | null;
  sourceGroups: GroupedSpellSource[];
  onSelectGrantSpell: (
    sourceKind: 'feature' | 'item',
    sourceId: string,
    grantId: string,
    spellId: string | undefined,
  ) => void;
}

export const SpellPickerDialog = ({
  open,
  onOpenChange,
  character: c,
  derived: d,
  target,
  sourceGroups,
  onSelectGrantSpell,
}: SpellPickerDialogProps) => {
  const allLibrarySpells = useAppStore((s) => s.library.spells) ?? [];
  const [showAllSources, setShowAllSources] = useState(false);
  const librarySpells = useMemo(
    () => filterLibraryBySources(allLibrarySpells, 'spells', c, showAllSources),
    [allLibrarySpells, c, showAllSources],
  );
  const libraryClasses = useAppStore((s) => s.library.classes) ?? [];
  const copyFromLibrary = useAppStore((s) => s.copyFromLibrary);
  const removeSpell = useAppStore((s) => s.removeSpell);

  const cls = libraryClasses.find((x) => x.id === c.classId);
  const sub = c.subclassId ? cls?.subclasses?.find((s) => s.id === c.subclassId) : undefined;
  const effectiveCaster =
    cls?.caster && cls.caster !== 'none' ? cls.caster : (sub?.caster ?? 'none');

  const classSpellListName = useMemo(() => {
    if (!cls) return 'Wizard';
    if (cls.caster === 'none' && sub?.caster === 'third') return 'Wizard';
    return cls.name;
  }, [cls, sub]);

  const cantripsMax = maxCantripsKnown(c.classId, c.level, effectiveCaster);
  const preparedMax = maxPreparedSpells(c.classId, c.level, effectiveCaster);

  const maxSlotLevel = useMemo(() => {
    if (effectiveCaster === 'pact') return d.pactSlots?.level ?? 1;
    if (d.spellSlots.length > 0) return d.spellSlots.length;
    return 1;
  }, [effectiveCaster, d.pactSlots, d.spellSlots]);

  const classCantripSpells = useMemo(
    () =>
      c.spells.filter((s) => {
        if (s.level !== 0) return false;
        if (isSpellSourceOrphaned(s, c).orphaned) return false;
        if (s.linkedSource && s.linkedSource.kind !== 'class') return false;
        return !s.source || s.source === 'class';
      }),
    [c],
  );

  const classPreparedSpells = useMemo(
    () =>
      c.spells.filter((s) => {
        if (s.level <= 0) return false;
        if (isSpellSourceOrphaned(s, c).orphaned) return false;
        if (s.linkedSource && s.linkedSource.kind !== 'class') return false;
        if (s.alwaysPrepared) return false;
        return s.prepared || s.source === 'class';
      }),
    [c],
  );

  // Active sub-state inside the modal
  const [activeGrantId, setActiveGrantId] = useState<string | null>(null);
  const [classTab, setClassTab] = useState<'cantrips' | 'leveled'>('cantrips');
  const [freeLinkedKey, setFreeLinkedKey] = useState<string>(
    c.classId ? `class:${c.classId}` : 'none',
  );

  // Filters
  const [search, setSearch] = useState('');
  const [ignoreRestrictions, setIgnoreRestrictions] = useState(false);
  const [levelFilter, setLevelFilter] = useState<number | 'all'>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [ritualOnlyFilter, setRitualOnlyFilter] = useState(false);

  // Currently inspected spell on the right-hand preview pane
  const [inspectedSpellId, setInspectedSpellId] = useState<string | null>(null);
  const [expandedSpellIds, setExpandedSpellIds] = useState<Record<string, boolean>>({});
  const [previewMode, setPreviewMode] = useChoicePreviewMode();

  const activeGroup = useMemo(() => {
    if (target?.mode !== 'source-group') return null;
    return sourceGroups.find((g) => g.key === target.groupKey) ?? null;
  }, [target, sourceGroups]);

  const activeChoiceSlot = useMemo(() => {
    if (!activeGroup) return null;
    if (activeGrantId) {
      const found = activeGroup.choiceSlots.find((s) => s.grant.id === activeGrantId);
      if (found) return found;
    }
    return (
      activeGroup.choiceSlots.find((s) => !s.chosenSpell) ??
      activeGroup.choiceSlots[0] ??
      null
    );
  }, [activeGroup, activeGrantId]);

  // Reset filters appropriately when target or slot changes
  useEffect(() => {
    if (!open || !target) return;
    setSearch('');
    setIgnoreRestrictions(false);
    setSchoolFilter('all');
    setRitualOnlyFilter(false);

    if (target.mode === 'source-group') {
      const grp = sourceGroups.find((g) => g.key === target.groupKey);
      const initialSlot =
        (target.initialGrantId
          ? grp?.choiceSlots.find((s) => s.grant.id === target.initialGrantId)
          : undefined) ??
        grp?.choiceSlots.find((s) => !s.chosenSpell) ??
        grp?.choiceSlots[0];
      setActiveGrantId(initialSlot?.grant.id ?? null);
      setLevelFilter('all');
      setClassFilter('all');
      if (initialSlot?.chosenSpell) {
        setInspectedSpellId(initialSlot.chosenSpell.id);
      }
    } else if (target.mode === 'class') {
      setClassTab(target.initialTab);
      setClassFilter(classSpellListName);
      setLevelFilter(target.initialTab === 'cantrips' ? 0 : 'all');
    } else if (target.mode === 'free') {
      setFreeLinkedKey(
        target.defaultLinkedSourceKey ?? (c.classId ? `class:${c.classId}` : 'none'),
      );
      setClassFilter('all');
      setLevelFilter('all');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target]);

  // Sync filters when switching between Class Cantrips & Class Leveled Spells tabs
  const handleSelectClassTab = (nextTab: 'cantrips' | 'leveled') => {
    setClassTab(nextTab);
    setIgnoreRestrictions(false);
    setClassFilter(classSpellListName);
    setLevelFilter(nextTab === 'cantrips' ? 0 : 'all');
  };

  // Active constraints when in source-group mode
  const activeConstraints: SpellChoiceConstraints | null = useMemo(() => {
    if (target?.mode === 'source-group' && activeChoiceSlot) {
      return activeChoiceSlot.grant.constraints ?? {};
    }
    if (target?.mode === 'class') {
      if (classTab === 'cantrips') {
        return {
          minLevel: 0,
          maxLevel: 0,
          classes: [classSpellListName],
        };
      }
      return {
        minLevel: 1,
        maxLevel: maxSlotLevel,
        classes: [classSpellListName],
      };
    }
    return null;
  }, [target, activeChoiceSlot, classTab, classSpellListName, maxSlotLevel]);

  // Filtered spell list
  const filteredSpells = useMemo(() => {
    const q = search.trim().toLowerCase();
    return librarySpells
      .filter((sp) => {
        // Apply rule constraints unless ignoreRestrictions is checked
        if (activeConstraints && !ignoreRestrictions) {
          const minL = activeConstraints.minLevel ?? 0;
          const maxL = activeConstraints.maxLevel ?? 9;
          if (sp.level < minL || sp.level > maxL) return false;
          if (activeConstraints.ritualOnly && !sp.ritual) return false;
          if (activeConstraints.classes && activeConstraints.classes.length > 0) {
            const lists = sp.spellLists ?? [];
            if (!activeConstraints.classes.some((cl) => lists.includes(cl))) return false;
          }
          if (activeConstraints.schools && activeConstraints.schools.length > 0) {
            if (!activeConstraints.schools.includes(sp.school)) return false;
          }
        }

        // Apply manual UI filters
        if (levelFilter !== 'all' && sp.level !== levelFilter) return false;
        if (classFilter !== 'all' && !(sp.spellLists ?? []).includes(classFilter)) return false;
        if (schoolFilter !== 'all' && sp.school !== schoolFilter) return false;
        if (ritualOnlyFilter && !sp.ritual) return false;

        if (q) {
          const inName = sp.name.toLowerCase().includes(q);
          const inSchool = sp.school.toLowerCase().includes(q);
          const inDesc = sp.description.toLowerCase().includes(q);
          if (!inName && !inSchool && !inDesc) return false;
        }
        return true;
      })
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  }, [
    librarySpells,
    activeConstraints,
    ignoreRestrictions,
    levelFilter,
    classFilter,
    schoolFilter,
    ritualOnlyFilter,
    search,
  ]);

  // Keep inspectedSpellId valid
  const inspectedSpell = useMemo(() => {
    if (inspectedSpellId) {
      const found = librarySpells.find((s) => s.id === inspectedSpellId);
      if (found) return found;
    }
    if (activeChoiceSlot?.chosenSpell) return activeChoiceSlot.chosenSpell;
    return filteredSpells[0] ?? null;
  }, [inspectedSpellId, activeChoiceSlot, filteredSpells, librarySpells]);

  const resolveFreeLinkedSource = (
    key: string,
  ): { source: SourceType; sourceLabel?: string; linkedSource?: SpellLinkedSource } => {
    if (key === 'none') return { source: 'custom' };
    if (key.startsWith('class:')) {
      const cid = key.slice('class:'.length);
      const clName = cls?.name ?? cid;
      return {
        source: 'class',
        sourceLabel: clName,
        linkedSource: { kind: 'class', id: cid, name: clName },
      };
    }
    if (key.startsWith('feature:')) {
      const fid = key.slice('feature:'.length);
      const feat = (c.features ?? []).find((f) => f.id === fid);
      if (feat) {
        return {
          source: feat.source ?? 'feat',
          sourceLabel: feat.name,
          linkedSource: { kind: 'feature', id: feat.id, name: feat.name },
        };
      }
    }
    if (key.startsWith('item:')) {
      const iid = key.slice('item:'.length);
      const it = (c.inventory ?? []).find((i) => i.id === iid);
      if (it) {
        return {
          source: 'item',
          sourceLabel: it.name,
          linkedSource: { kind: 'item', id: it.id, name: it.name },
        };
      }
    }
    return { source: 'custom' };
  };

  // Pick a spell for the active grant choice slot, and auto-advance to the next empty slot in the group!
  const handlePickForGrantSlot = (spell: SpellEntry) => {
    if (!activeGroup || !activeChoiceSlot) return;
    onSelectGrantSpell(
      activeChoiceSlot.sourceKind,
      activeChoiceSlot.sourceId,
      activeChoiceSlot.grant.id,
      spell.id,
    );

    // Find next unchosen slot in this same feature/item so multi-spell features flow smoothly
    const nextUnchosen = activeGroup.choiceSlots.find(
      (s) => s.grant.id !== activeChoiceSlot.grant.id && !s.chosenSpell,
    );
    if (nextUnchosen) {
      setActiveGrantId(nextUnchosen.grant.id);
      setIgnoreRestrictions(false);
      setLevelFilter('all');
    }
  };

  // Toggle or add spell for Class or Free mode
  const handleToggleClassOrFreeSpell = (spell: SpellEntry) => {
    if (target?.mode === 'class') {
      const existing = c.spells.find(
        (s) =>
          s.name.toLowerCase() === spell.name.toLowerCase() &&
          (!s.linkedSource || s.linkedSource.kind === 'class') &&
          !isSpellSourceOrphaned(s, c).orphaned,
      );
      if (existing) {
        removeSpell(c.id, existing.id);
        toast.info(`Removed "${spell.name}" from ${cls?.name ?? 'Class'} spells`);
        return;
      }
      copyFromLibrary(c.id, 'spells', spell.id, {
        prepared: true,
        source: 'class',
        sourceLabel: cls?.name ?? classSpellListName,
        linkedSource: c.classId
          ? {
              kind: 'class',
              id: c.classId,
              name: cls?.name ?? c.classId,
              librarySpellId: spell.id,
            }
          : undefined,
      });
      toast.success(`Added "${spell.name}" to ${cls?.name ?? 'Class'} spells`);
      return;
    }

    // Free mode
    const linkMeta = resolveFreeLinkedSource(freeLinkedKey);
    copyFromLibrary(c.id, 'spells', spell.id, {
      prepared: true,
      source: linkMeta.source,
      sourceLabel: linkMeta.sourceLabel,
      linkedSource: linkMeta.linkedSource
        ? { ...linkMeta.linkedSource, librarySpellId: spell.id }
        : undefined,
    });
    toast.success(`Added "${spell.name}" to Grimoire`);
  };

  // Determine which levels to show as quick filter pills
  const availableLevels = useMemo(() => {
    if (activeConstraints && !ignoreRestrictions) {
      const minL = activeConstraints.minLevel ?? 0;
      const maxL = activeConstraints.maxLevel ?? 9;
      const lvls: number[] = [];
      for (let l = minL; l <= maxL; l++) lvls.push(l);
      return lvls;
    }
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  }, [activeConstraints, ignoreRestrictions]);

  const cantripsRemaining =
    cantripsMax !== null ? Math.max(0, cantripsMax - classCantripSpells.length) : 0;
  const preparedRemaining =
    preparedMax !== null ? Math.max(0, preparedMax - classPreparedSpells.length) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] h-[88vh] flex flex-col overflow-hidden border-2 border-ink/40 bg-parchment p-0 text-ink shadow-2xl">
        {/* TOP HEADER */}
        <div className="border-b border-ink/25 bg-parchment-light/80 px-5 py-3.5 flex-shrink-0 space-y-2.5">
          <DialogHeader className="space-y-0.5">
            <div className="flex items-center justify-between gap-3 flex-wrap pr-6">
              <DialogTitle className="font-display text-xl sm:text-2xl text-oxblood-deep flex items-center gap-2">
                <Wand2 className="h-5 w-5 text-oxblood-deep flex-shrink-0" />
                {target?.mode === 'source-group' && activeGroup ? (
                  <span className="flex items-center gap-2 flex-wrap">
                    <span>{activeGroup.sourceName}</span>
                    <SourceTag source={activeGroup.sourceType} label={activeGroup.sourceType} />
                  </span>
                ) : target?.mode === 'class' ? (
                  <span>{cls?.name ?? 'Class'} Spellcasting — Choose Spells</span>
                ) : (
                  <span>Codex Spell Browser — Add Spells to Grimoire</span>
                )}
              </DialogTitle>

              <div className="flex items-center gap-2 flex-wrap">
                <ChoicePreviewModeToggle mode={previewMode} onChange={setPreviewMode} />
                {target?.mode === 'source-group' && activeGroup && (
                  <span className="rounded-sm border border-ink/30 bg-parchment px-2.5 py-0.5 text-xs font-semibold text-ink">
                    {activeGroup.choiceSlots.filter((s) => s.chosenSpell).length} /{' '}
                    {activeGroup.choiceSlots.length} Choices Filled
                  </span>
                )}
              </div>
            </div>
            <DialogDescription className="text-xs text-ink-faded">
              {target?.mode === 'source-group' && activeGroup
                ? 'Select a spell slot below to view eligible spells and assign your choice. You can unlock restrictions at any time.'
                : target?.mode === 'class'
                ? `Pick your ${cls?.name ?? 'Class'} cantrips and prepared spells. We track your quota automatically without blocking extra picks.`
                : 'Browse the full Codex Library with live spell previews and add spells linked to any source.'}
            </DialogDescription>
          </DialogHeader>

          {/* MODE 1: SOURCE GROUP SLOT TABS (All slots from this single Feature/Item in one place!) */}
          {target?.mode === 'source-group' && activeGroup && (
            <div className="space-y-2 pt-1">
              {activeGroup.fixedSpells.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  <span className="text-[0.68rem] uppercase tracking-wider text-ink-faded font-semibold">
                    Auto-Granted by {activeGroup.sourceName}:
                  </span>
                  {activeGroup.fixedSpells.map((fs) => (
                    <button
                      key={fs.grantId}
                      type="button"
                      onClick={() => fs.spell && setInspectedSpellId(fs.spell.id)}
                      className="inline-flex items-center gap-1 rounded-sm border border-forest/40 bg-forest/10 px-2 py-0.5 text-xs font-medium text-forest hover:bg-forest/20"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{fs.spell?.name ?? 'Granted Spell'}</span>
                      {fs.spell && (
                        <span className="text-[0.65rem] opacity-80">
                          ({fs.spell.level === 0 ? 'Cantrip' : `L${fs.spell.level}`})
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {activeGroup.choiceSlots.map((slot) => {
                  const isActive = activeChoiceSlot?.grant.id === slot.grant.id;
                  const hasChoice = !!slot.chosenSpell;
                  return (
                    <div
                      key={slot.grant.id}
                      onClick={() => {
                        setActiveGrantId(slot.grant.id);
                        setIgnoreRestrictions(false);
                        setLevelFilter('all');
                        if (slot.chosenSpell) {
                          setInspectedSpellId(slot.chosenSpell.id);
                        }
                      }}
                      className={cn(
                        'cursor-pointer rounded-sm border px-3 py-1.5 text-xs transition-all flex items-center gap-2',
                        isActive
                          ? 'border-2 border-oxblood bg-oxblood/15 text-oxblood-deep shadow-sm'
                          : hasChoice
                          ? 'border-forest/50 bg-forest/10 text-ink hover:bg-forest/15'
                          : 'border-oxblood/40 bg-parchment text-ink hover:bg-secondary',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold uppercase tracking-wider text-[0.65rem] opacity-80">
                            {slot.label}:
                          </span>
                          {slot.chosenSpell ? (
                            <span className="font-display text-sm text-forest font-semibold">
                              {slot.chosenSpell.name}
                            </span>
                          ) : (
                            <span className="italic text-oxblood-deep font-medium">
                              Choose spell...
                            </span>
                          )}
                        </div>
                        <div className="text-[0.65rem] text-ink-faded">
                          {formatSpellChoiceConstraints(slot.grant.constraints)}
                        </div>
                      </div>
                      {slot.chosenSpell && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectGrantSpell(
                              slot.sourceKind,
                              slot.sourceId,
                              slot.grant.id,
                              undefined,
                            );
                          }}
                          className="ml-1 rounded p-0.5 text-ink-faded hover:bg-destructive/15 hover:text-destructive"
                          title="Clear this slot"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 2: CLASS SPELLCASTING TABS (Cantrips vs Leveled Spells) */}
          {target?.mode === 'class' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {cantripsMax !== null && cantripsMax > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelectClassTab('cantrips')}
                  className={cn(
                    'rounded-sm border px-3.5 py-1.5 text-xs transition-all flex items-center gap-2',
                    classTab === 'cantrips'
                      ? 'border-2 border-oxblood bg-oxblood/15 text-oxblood-deep font-semibold shadow-sm'
                      : 'border-ink/30 bg-parchment text-ink hover:bg-secondary',
                  )}
                >
                  <span className="font-display text-sm">Class Cantrips</span>
                  <span
                    className={cn(
                      'rounded-sm px-1.5 py-0.5 text-[0.68rem] font-semibold',
                      cantripsRemaining > 0
                        ? 'bg-oxblood/20 text-oxblood-deep'
                        : 'bg-forest/20 text-forest',
                    )}
                  >
                    {classCantripSpells.length} / {cantripsMax} chosen
                    {cantripsRemaining > 0 ? ` (${cantripsRemaining} left)` : ''}
                  </span>
                </button>
              )}

              {preparedMax !== null && preparedMax > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelectClassTab('leveled')}
                  className={cn(
                    'rounded-sm border px-3.5 py-1.5 text-xs transition-all flex items-center gap-2',
                    classTab === 'leveled'
                      ? 'border-2 border-oxblood bg-oxblood/15 text-oxblood-deep font-semibold shadow-sm'
                      : 'border-ink/30 bg-parchment text-ink hover:bg-secondary',
                  )}
                >
                  <span className="font-display text-sm">
                    Class Spells (L1–L{maxSlotLevel})
                  </span>
                  <span
                    className={cn(
                      'rounded-sm px-1.5 py-0.5 text-[0.68rem] font-semibold',
                      preparedRemaining > 0
                        ? 'bg-oxblood/20 text-oxblood-deep'
                        : 'bg-forest/20 text-forest',
                    )}
                  >
                    {classPreparedSpells.length} / {preparedMax} chosen
                    {preparedRemaining > 0 ? ` (${preparedRemaining} left)` : ''}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* MODE 3: FREE SPELL SOURCE LINKER */}
          {target?.mode === 'free' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-semibold text-ink-faded">
                Link added spells to source:
              </span>
              <select
                value={freeLinkedKey}
                onChange={(e) => setFreeLinkedKey(e.target.value)}
                className="h-8 rounded-sm border border-ink/40 bg-parchment px-2.5 text-xs text-ink"
              >
                {c.classId && (
                  <option value={`class:${c.classId}`}>
                    Class: {cls?.name ?? c.classId}
                  </option>
                )}
                {(c.features ?? []).length > 0 && (
                  <optgroup label="Feats & Features">
                    {(c.features ?? []).map((f) => (
                      <option key={f.id} value={`feature:${f.id}`}>
                        {f.source === 'feat' ? 'Feat' : 'Feature'}: {f.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {(c.inventory ?? []).length > 0 && (
                  <optgroup label="Inventory Items">
                    {(c.inventory ?? []).map((it) => (
                      <option key={it.id} value={`item:${it.id}`}>
                        Item: {it.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <option value="none">Unlinked / Independent (Permanent)</option>
              </select>
            </div>
          )}
        </div>

        {/* FILTER & RULE BAR */}
        <div className="border-b border-ink/20 bg-parchment px-5 py-2.5 flex-shrink-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Search Box */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faded" />
              <Input
                placeholder="Search spells by name, school, or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-sm bg-parchment-light"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-ink-faded cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={showAllSources}
                onChange={(e) => setShowAllSources(e.target.checked)}
                className="accent-oxblood"
              />
              <span>All sources</span>
            </label>

            {/* Active Restriction Badge + Unlock Toggle */}
            {activeConstraints && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-ink-faded">
                  Slot Rules:{' '}
                  <strong className={cn('text-ink', ignoreRestrictions && 'line-through opacity-60')}>
                    {formatSpellChoiceConstraints(activeConstraints)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !ignoreRestrictions;
                    setIgnoreRestrictions(next);
                    if (next) {
                      setClassFilter('all');
                      setLevelFilter('all');
                    }
                  }}
                  className={cn(
                    'rounded-sm border px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1 transition-colors',
                    ignoreRestrictions
                      ? 'border-amber-600 bg-amber-500/20 text-amber-900 font-semibold'
                      : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                  )}
                >
                  <LockOpen className="h-3.5 w-3.5" />
                  {ignoreRestrictions
                    ? 'Restrictions Unlocked (Showing All)'
                    : 'Unlock All Spells (Ignore Rules)'}
                </button>
              </div>
            )}
          </div>

          {/* Level Pills + School / Class / Ritual Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[0.68rem] uppercase tracking-wider text-ink-faded mr-1">
                Level:
              </span>
              {availableLevels.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLevelFilter('all')}
                  className={cn(
                    'rounded-sm border px-2 py-0.5 text-xs transition-colors',
                    levelFilter === 'all'
                      ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                      : 'border-ink/30 bg-parchment-light text-ink hover:bg-secondary',
                  )}
                >
                  All
                </button>
              )}
              {availableLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(levelFilter === lvl ? 'all' : lvl)}
                  className={cn(
                    'rounded-sm border px-2 py-0.5 text-xs transition-colors',
                    levelFilter === lvl || availableLevels.length === 1
                      ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                      : 'border-ink/30 bg-parchment-light text-ink hover:bg-secondary',
                  )}
                >
                  {lvl === 0 ? 'Cantrip' : `L${lvl}`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {(ignoreRestrictions || target?.mode === 'free') && (
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="h-7 rounded-sm border border-ink/35 bg-parchment-light px-2 text-xs text-ink"
                >
                  <option value="all">All Class Lists</option>
                  {libraryClasses.map((cl) => (
                    <option key={cl.id} value={cl.name}>
                      {cl.name} List
                    </option>
                  ))}
                </select>
              )}

              <select
                value={schoolFilter}
                onChange={(e) => setSchoolFilter(e.target.value)}
                className="h-7 rounded-sm border border-ink/35 bg-parchment-light px-2 text-xs text-ink"
              >
                <option value="all">All Magic Schools</option>
                {SPELL_SCHOOLS.map((sch) => (
                  <option key={sch} value={sch}>
                    {sch}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setRitualOnlyFilter((v) => !v)}
                className={cn(
                  'h-7 rounded-sm border px-2 text-xs transition-colors',
                  ritualOnlyFilter
                    ? 'border-royal bg-royal/15 text-royal font-semibold'
                    : 'border-ink/35 bg-parchment-light text-ink-faded hover:text-ink',
                )}
              >
                Ritual Only
              </button>
            </div>
          </div>
        </div>

        {/* MAIN 2-COLUMN BODY: SPELL LIST (LEFT) + FULL SPELL PREVIEW (RIGHT) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* LEFT PANE: CLEAN SPELL LIST */}
          <div className="md:col-span-5 border-r border-ink/20 flex flex-col min-h-0 bg-parchment/60">
            <div className="px-4 py-2 border-b border-ink/15 flex items-center justify-between text-xs text-ink-faded">
              <span>
                Showing <strong className="text-ink">{filteredSpells.length}</strong> spells
              </span>
              <span>
                {previewMode === 'hover'
                  ? 'Hover to float card · Click to inspect'
                  : 'Click a spell to expand · Pick to assign'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
              {filteredSpells.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm italic text-ink-faded">
                    No spells match the current filters.
                  </p>
                  {!ignoreRestrictions && activeConstraints && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setIgnoreRestrictions(true)}
                      className="border-oxblood/50 text-oxblood-deep"
                    >
                      <LockOpen className="mr-1.5 h-3.5 w-3.5" />
                      Unlock All Spells (Ignore Restrictions)
                    </Button>
                  )}
                </div>
              ) : (
                filteredSpells.map((sp) => {
                  const isInspected = inspectedSpell?.id === sp.id;
                  const isExpandedInline = Boolean(expandedSpellIds[sp.id]);
                  const isChosenForActiveSlot =
                    target?.mode === 'source-group' &&
                    activeChoiceSlot?.grant.chosenSpellId === sp.id;
                  const isChosenInOtherSlotOfGroup =
                    target?.mode === 'source-group' &&
                    activeGroup?.choiceSlots.some(
                      (s) =>
                        s.grant.id !== activeChoiceSlot?.grant.id &&
                        s.grant.chosenSpellId === sp.id,
                    );
                  const isKnownInGrimoire = c.spells.some(
                    (s) =>
                      s.name.toLowerCase() === sp.name.toLowerCase() &&
                      !isSpellSourceOrphaned(s, c).orphaned,
                  );

                  return (
                    <div key={sp.id} className="space-y-1">
                      <FloatingEntryPopover
                        enabled={previewMode === 'hover'}
                        side="right"
                        align="start"
                        triggerClassName="block w-full"
                        entry={{
                          id: `spell:${sp.id}`,
                          name: sp.name,
                          description: sp.description,
                          spell: sp,
                        }}
                      >
                        <div
                          onClick={() => {
                            setInspectedSpellId(sp.id);
                            if (previewMode === 'expand') {
                              setExpandedSpellIds((prev) => ({
                                ...prev,
                                [sp.id]: !prev[sp.id],
                              }));
                            }
                          }}
                          className={cn(
                            'cursor-pointer rounded-sm border px-3 py-2 transition-all flex items-center justify-between gap-2',
                            isInspected
                              ? 'border-oxblood bg-oxblood/10 shadow-sm'
                              : isChosenForActiveSlot
                              ? 'border-forest/60 bg-forest/10'
                              : 'border-ink/15 bg-parchment-light hover:bg-secondary/70',
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-display text-sm text-ink truncate">
                                {sp.name}
                              </span>
                              {sp.concentration && (
                                <span className="rounded-sm border border-oxblood/40 px-1 text-[0.58rem] uppercase text-oxblood-deep">
                                  C
                                </span>
                              )}
                              {sp.ritual && (
                                <span className="rounded-sm border border-royal/40 px-1 text-[0.58rem] uppercase text-royal">
                                  R
                                </span>
                              )}
                              {isChosenForActiveSlot && (
                                <span className="rounded-sm bg-forest/20 border border-forest/40 px-1.5 py-0.2 text-[0.6rem] font-semibold text-forest">
                                  Selected
                                </span>
                              )}
                              {!isChosenForActiveSlot && isChosenInOtherSlotOfGroup && (
                                <span className="rounded-sm bg-royal/15 border border-royal/40 px-1.5 py-0.2 text-[0.6rem] text-royal">
                                  In other slot
                                </span>
                              )}
                              {!isChosenForActiveSlot &&
                                !isChosenInOtherSlotOfGroup &&
                                isKnownInGrimoire && (
                                  <span className="rounded-sm bg-ink/10 px-1.5 py-0.2 text-[0.6rem] text-ink-faded">
                                    In Grimoire
                                  </span>
                                )}
                            </div>
                            <div className="text-[0.7rem] text-ink-faded">
                              {sp.level === 0 ? 'Cantrip' : `Level ${sp.level}`} · {sp.school} ·{' '}
                              {sp.castingTime}
                            </div>
                          </div>

                          {/* Quick Action Button on Row */}
                          {target?.mode === 'source-group' ? (
                            <Button
                              type="button"
                              size="sm"
                              variant={isChosenForActiveSlot ? 'outline' : 'default'}
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectedSpellId(sp.id);
                                handlePickForGrantSlot(sp);
                              }}
                              className={cn(
                                'h-7 px-2.5 text-xs flex-shrink-0',
                                isChosenForActiveSlot
                                  ? 'border-forest text-forest bg-forest/10 hover:bg-forest/20'
                                  : 'bg-oxblood text-primary-foreground hover:bg-oxblood-deep',
                              )}
                            >
                              {isChosenForActiveSlot ? (
                                <>
                                  <Check className="mr-1 h-3 w-3" /> Chosen
                                </>
                              ) : (
                                'Select'
                              )}
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant={isKnownInGrimoire && target?.mode === 'class' ? 'outline' : 'default'}
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectedSpellId(sp.id);
                                handleToggleClassOrFreeSpell(sp);
                              }}
                              className={cn(
                                'h-7 px-2.5 text-xs flex-shrink-0',
                                isKnownInGrimoire && target?.mode === 'class'
                                  ? 'border-forest/60 text-forest bg-forest/10 hover:bg-destructive/15 hover:text-destructive hover:border-destructive'
                                  : 'bg-oxblood text-primary-foreground hover:bg-oxblood-deep',
                              )}
                            >
                              {isKnownInGrimoire && target?.mode === 'class' ? (
                                <>
                                  <Check className="mr-1 h-3 w-3" /> Added
                                </>
                              ) : (
                                <>
                                  <Plus className="mr-1 h-3 w-3" /> Add
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </FloatingEntryPopover>

                      {previewMode === 'expand' && isExpandedInline && (
                        <div className="rounded-sm border border-oxblood/35 bg-parchment p-2.5 text-xs space-y-1.5 ml-2 shadow-sm">
                          <div className="grid grid-cols-2 gap-1 text-[0.68rem] text-ink-faded border-b border-ink/15 pb-1">
                            <div>
                              <strong className="text-ink">Range:</strong> {sp.range}
                            </div>
                            <div>
                              <strong className="text-ink">Dur:</strong> {sp.duration}
                            </div>
                            <div className="col-span-2">
                              <strong className="text-ink">Comp:</strong> {sp.components}
                            </div>
                          </div>
                          <div className="text-ink whitespace-pre-wrap leading-relaxed">
                            <KeywordText text={sp.description} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT PANE: FULL SPELL DETAILS & DESCRIPTION */}
          <div className="md:col-span-7 flex flex-col min-h-0 bg-parchment-light/70 overflow-y-auto p-5">
            {!inspectedSpell ? (
              <div className="m-auto text-center space-y-2 text-ink-faded">
                <BookOpen className="mx-auto h-10 w-10 opacity-40" />
                <p className="text-sm italic">Select a spell on the left to read its full details.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 flex-wrap border-b border-ink/20 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-2xl text-oxblood-deep">
                        {inspectedSpell.name}
                      </h3>
                      {inspectedSpell.concentration && (
                        <span className="rounded-sm border border-oxblood/50 bg-oxblood/10 px-2 py-0.5 text-xs uppercase tracking-wider text-oxblood-deep font-semibold">
                          Concentration
                        </span>
                      )}
                      {inspectedSpell.ritual && (
                        <span className="rounded-sm border border-royal/50 bg-royal/10 px-2 py-0.5 text-xs uppercase tracking-wider text-royal font-semibold">
                          Ritual
                        </span>
                      )}
                    </div>
                    <p className="text-sm italic text-ink-faded mt-0.5">
                      {inspectedSpell.level === 0
                        ? `${inspectedSpell.school} cantrip`
                        : `Level ${inspectedSpell.level} ${inspectedSpell.school}`}
                      {inspectedSpell.spellLists && inspectedSpell.spellLists.length > 0 && (
                        <span> · Lists: {inspectedSpell.spellLists.join(', ')}</span>
                      )}
                    </p>
                  </div>

                  {/* Primary Action Button in Preview Header */}
                  {target?.mode === 'source-group' && activeChoiceSlot ? (
                    <Button
                      type="button"
                      onClick={() => handlePickForGrantSlot(inspectedSpell)}
                      className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                    >
                      <Sparkles className="mr-1.5 h-4 w-4" />
                      Choose for {activeChoiceSlot.label}
                    </Button>
                  ) : (
                    (() => {
                      const alreadyInClass =
                        target?.mode === 'class' &&
                        c.spells.some(
                          (s) =>
                            s.name.toLowerCase() === inspectedSpell.name.toLowerCase() &&
                            (!s.linkedSource || s.linkedSource.kind === 'class') &&
                            !isSpellSourceOrphaned(s, c).orphaned,
                        );
                      return (
                        <Button
                          type="button"
                          variant={alreadyInClass ? 'outline' : 'default'}
                          onClick={() => handleToggleClassOrFreeSpell(inspectedSpell)}
                          className={
                            alreadyInClass
                              ? 'border-destructive/60 text-destructive hover:bg-destructive/10'
                              : 'bg-oxblood text-primary-foreground hover:bg-oxblood-deep'
                          }
                        >
                          {alreadyInClass ? (
                            <>
                              <Trash2 className="mr-1.5 h-4 w-4" /> Remove from Class Spells
                            </>
                          ) : (
                            <>
                              <Plus className="mr-1.5 h-4 w-4" /> Add &ldquo;{inspectedSpell.name}&rdquo; to Grimoire
                            </>
                          )}
                        </Button>
                      );
                    })()
                  )}
                </div>

                {/* 4-Box Spell Metadata Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-sm border border-ink/20 bg-parchment p-2.5">
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                      Casting Time
                    </div>
                    <div className="font-display text-sm text-ink mt-0.5">
                      {inspectedSpell.castingTime}
                    </div>
                  </div>
                  <div className="rounded-sm border border-ink/20 bg-parchment p-2.5">
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                      Range
                    </div>
                    <div className="font-display text-sm text-ink mt-0.5">
                      {inspectedSpell.range}
                    </div>
                  </div>
                  <div className="rounded-sm border border-ink/20 bg-parchment p-2.5">
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                      Components
                    </div>
                    <div className="font-display text-sm text-ink mt-0.5">
                      {inspectedSpell.components}
                    </div>
                  </div>
                  <div className="rounded-sm border border-ink/20 bg-parchment p-2.5">
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                      Duration
                    </div>
                    <div className="font-display text-sm text-ink mt-0.5">
                      {inspectedSpell.duration}
                    </div>
                  </div>
                </div>

                {/* Full Spell Description */}
                <div className="rounded-sm border border-ink/20 bg-parchment p-4 space-y-3 text-sm leading-relaxed text-ink whitespace-pre-wrap">
                  <KeywordText text={inspectedSpell.description} />

                  {inspectedSpell.cantripScaling && (
                    <div className="pt-2 border-t border-ink/15 text-xs italic text-oxblood-deep">
                      <strong>Cantrip Upgrade:</strong> L5: {inspectedSpell.cantripScaling[5]} · L11:{' '}
                      {inspectedSpell.cantripScaling[11]} · L17: {inspectedSpell.cantripScaling[17]}
                    </div>
                  )}

                  {inspectedSpell.higherLevels && (
                    <div className="pt-2 border-t border-ink/15 text-xs text-ink">
                      <strong className="text-oxblood-deep">Using a Higher-Level Spell Slot. </strong>
                      <span>{inspectedSpell.higherLevels}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="border-t border-ink/25 bg-parchment-light px-5 py-2.5 flex items-center justify-between gap-2 flex-shrink-0">
          <div className="text-xs text-ink-faded">
            {target?.mode === 'source-group' && activeGroup ? (
              <span>
                Source: <strong className="text-ink">{activeGroup.sourceName}</strong> ·{' '}
                {activeGroup.choiceSlots.filter((s) => !s.chosenSpell).length === 0 ? (
                  <span className="text-forest font-semibold">All spell choices complete!</span>
                ) : (
                  <span className="text-oxblood-deep font-semibold">
                    {activeGroup.choiceSlots.filter((s) => !s.chosenSpell).length} choice(s) remaining
                  </span>
                )}
              </span>
            ) : (
              <span>Changes are saved automatically to your character sheet.</span>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="border-ink/40 bg-parchment hover:bg-secondary"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
