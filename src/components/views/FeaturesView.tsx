import {
  ABILITY_KEYS,
  ABILITY_NAMES,
  type AbilityKey,
  type Character,
  type CharacterFeature,
  type SourceType,
  type Grant,
} from '@/lib/types';
import { useAppStore } from '@/lib/store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Trash2,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Pencil,
  BookMarked,
  Wand2,
  CheckCircle2,
  Sparkles,
  Shield,
  Plus,
  GripVertical,
} from 'lucide-react';
import { Pips } from '@/components/Pips';
import { SourceTag } from '@/components/SourceTag';
import {
  KeywordText,
  useChoicePreviewMode,
  ChoicePreviewModeToggle,
  FloatingEntryPopover,
} from '@/components/KeywordText';
import {
  evalFormula,
  evalFeatureMaxUses,
  findDerivedResource,
  isAtWillFormula,
  activeTierValue,
  formatSpellChoiceConstraints,
  isSpellSourceOrphaned,
  abilityMod,
  SKILLS,
  type Derived,
} from '@/lib/rules';
import { useMemo, useState } from 'react';
import { BonusesPanel } from '@/components/BonusesPanel';
import { HiddenPanelsBar, HidePanelButton, useHiddenPanels } from '@/components/HiddenPanelsBar';
import { useSectionOrder } from '@/lib/useSectionOrder';
import { LockableTextarea } from '@/components/LockableTextarea';
import { GrantsEditor } from '@/components/GrantsEditor';
import { ResourceCostPicker } from '@/components/ResourceCostPicker';
import { SheetCreatorDialog } from '@/components/SheetCreatorDialog';
import { SubclassPickerDialog } from '@/components/SubclassPickerDialog';
import { ClassPickerDialog } from '@/components/ClassPickerDialog';
import {
  SpellPickerDialog,
  buildGroupedSpellSources,
  type SpellPickerTarget,
} from '@/components/SpellPickerDialog';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Props { character: Character; derived: Derived }

const SOURCES: { key: SourceType; label: string; group: string; autoSynced?: boolean }[] = [
  { key: 'class', label: 'Class', group: 'Class Features', autoSynced: true },
  { key: 'species', label: 'Species', group: 'Species Traits', autoSynced: true },
  { key: 'background', label: 'Background', group: 'Background Features', autoSynced: true },
  { key: 'feat', label: 'Feat', group: 'Feats' },
  { key: 'custom', label: 'Special', group: 'Special & Homebrew Features' },
];

const RESETS = ['none', 'short', 'long', 'dawn'] as const;

export const FeaturesView = ({ character: c, derived: d }: Props) => {
  const update = useAppStore((s) => s.updateCharacter);
  const removeFeature = useAppStore((s) => s.removeFeature);
  const updateFeature = useAppStore((s) => s.updateFeature);
  const setFeatureOptions = useAppStore((s) => s.setFeatureOptions);
  const setFeatureOptionSpellLink = useAppStore((s) => s.setFeatureOptionSpellLink);
  const updateInventory = useAppStore((s) => s.updateInventory);
  const setFeatureUsed = useAppStore((s) => s.setFeatureUsed);
  const setSpecialResourceUsed = useAppStore((s) => s.setSpecialResourceUsed);
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const addSubclass = useAppStore((s) => s.addSubclass);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const editSaveToLibrary = useAppStore((s) => s.editSaveToLibrary);
  const saveFeatureEdit = useAppStore((s) => s.saveFeatureEdit);
  const librarySpells = useAppStore((s) => s.library.spells) ?? [];
  const libraryClasses = useAppStore((s) => s.library.classes) ?? [];

  const [editId, setEditId] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<SpellPickerTarget | null>(null);
  const [classPickerOpen, setClassPickerOpen] = useState(false);
  const [classPickerMode, setClassPickerMode] = useState<'browse' | 'create'>('create');
  const [subclassPickerOpen, setSubclassPickerOpen] = useState(false);
  const [creatingSubclass, setCreatingSubclass] = useState(false);
  const [customSubclassName, setCustomSubclassName] = useState('');
  const [browseSubclassesOpen, setBrowseSubclassesOpen] = useState(false);
  const [showAllOptionsFor, setShowAllOptionsFor] = useState<Record<string, boolean>>({});
  const [showAllExpertSkillsFor, setShowAllExpertSkillsFor] = useState<Record<string, boolean>>({});
  const [previewMode, setPreviewMode] = useChoicePreviewMode();

  const collapsedGroups = useMemo(
    () => new Set<SourceType>(c.uiPrefs?.featuresCollapsedGroups ?? []),
    [c.uiPrefs?.featuresCollapsedGroups],
  );
  const collapsedFeatureIds = useMemo(
    () => new Set<string>(c.uiPrefs?.featuresCollapsedIds ?? []),
    [c.uiPrefs?.featuresCollapsedIds],
  );
  const collapsedOptionPickers = useMemo(
    () => new Set<string>(c.uiPrefs?.featuresCollapsedOptionPickers ?? []),
    [c.uiPrefs?.featuresCollapsedOptionPickers],
  );
  const collapsedOptionDetails = useMemo(
    () => new Set<string>(c.uiPrefs?.featuresCollapsedOptionDetails ?? []),
    [c.uiPrefs?.featuresCollapsedOptionDetails],
  );
  const collapsedAbilityChoosers = useMemo(
    () => new Set<string>(c.uiPrefs?.featuresCollapsedAbilityChoosers ?? []),
    [c.uiPrefs?.featuresCollapsedAbilityChoosers],
  );
  const collapsedSkillChoosers = useMemo(
    () => new Set<string>(c.uiPrefs?.featuresCollapsedSkillChoosers ?? []),
    [c.uiPrefs?.featuresCollapsedSkillChoosers],
  );
  const collapsedSpellGroups = useMemo(
    () => new Set<string>(c.uiPrefs?.featuresCollapsedSpellGroups ?? []),
    [c.uiPrefs?.featuresCollapsedSpellGroups],
  );
  const collapsedSidePanels = useMemo(
    () =>
      new Set<'bonuses' | 'proficiencies' | 'subclass' | 'defenses'>(
        c.uiPrefs?.featuresCollapsedSidePanels ?? [],
      ),
    [c.uiPrefs?.featuresCollapsedSidePanels],
  );

  const patchUiPrefs = (patch: Partial<NonNullable<Character['uiPrefs']>>) => {
    update(c.id, { uiPrefs: { ...(c.uiPrefs ?? {}), ...patch } });
  };

  const toggleFeatureCollapsed = (featureId: string) => {
    const next = new Set(collapsedFeatureIds);
    if (next.has(featureId)) next.delete(featureId);
    else next.add(featureId);
    patchUiPrefs({ featuresCollapsedIds: Array.from(next) });
  };

  const toggleGroupCollapsed = (groupKey: SourceType) => {
    const next = new Set(collapsedGroups);
    if (next.has(groupKey)) next.delete(groupKey);
    else next.add(groupKey);
    patchUiPrefs({ featuresCollapsedGroups: Array.from(next) });
  };

  const toggleOptionPickerCollapsed = (featureId: string) => {
    const next = new Set(collapsedOptionPickers);
    if (next.has(featureId)) next.delete(featureId);
    else next.add(featureId);
    patchUiPrefs({ featuresCollapsedOptionPickers: Array.from(next) });
  };

  const toggleOptionDetailCollapsed = (key: string) => {
    const next = new Set(collapsedOptionDetails);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    patchUiPrefs({ featuresCollapsedOptionDetails: Array.from(next) });
  };

  const toggleAbilityChooserCollapsed = (featureId: string) => {
    const next = new Set(collapsedAbilityChoosers);
    if (next.has(featureId)) next.delete(featureId);
    else next.add(featureId);
    patchUiPrefs({ featuresCollapsedAbilityChoosers: Array.from(next) });
  };

  const toggleSkillChooserCollapsed = (featureId: string) => {
    const next = new Set(collapsedSkillChoosers);
    if (next.has(featureId)) next.delete(featureId);
    else next.add(featureId);
    patchUiPrefs({ featuresCollapsedSkillChoosers: Array.from(next) });
  };

  const handleSetGrantSkillChoice = (
    featureId: string,
    grantId: string,
    skillId: string | undefined,
  ) => {
    const feat = c.features.find((f) => f.id === featureId);
    if (!feat || !feat.grants) return;
    updateFeature(c.id, feat.id, {
      grants: feat.grants.map((g) =>
        g.id === grantId && g.kind === 'skill-proficiency'
          ? { ...g, chosenSkillId: g.chosenSkillId === skillId ? undefined : skillId }
          : g,
      ),
    });
  };

  const toggleSpellGroupCollapsed = (featureId: string) => {
    const next = new Set(collapsedSpellGroups);
    if (next.has(featureId)) next.delete(featureId);
    else next.add(featureId);
    patchUiPrefs({ featuresCollapsedSpellGroups: Array.from(next) });
  };

  const toggleSidePanelCollapsed = (
    panel: 'bonuses' | 'proficiencies' | 'subclass' | 'defenses',
  ) => {
    const next = new Set(collapsedSidePanels);
    if (next.has(panel)) next.delete(panel);
    else next.add(panel);
    patchUiPrefs({ featuresCollapsedSidePanels: Array.from(next) });
  };

  const setGroupFeaturesCollapsed = (groupFeatures: CharacterFeature[], collapse: boolean) => {
    const next = new Set(collapsedFeatureIds);
    for (const f of groupFeatures) {
      if (collapse) next.add(f.id);
      else next.delete(f.id);
    }
    const nextGroups = new Set(collapsedGroups);
    if (!collapse && groupFeatures[0]) {
      nextGroups.delete(groupFeatures[0].source);
    }
    patchUiPrefs({
      featuresCollapsedIds: Array.from(next),
      featuresCollapsedGroups: Array.from(nextGroups),
    });
  };

  const expandAllFeatures = () => {
    patchUiPrefs({
      featuresCollapsedGroups: [],
      featuresCollapsedIds: [],
      featuresCollapsedOptionPickers: [],
      featuresCollapsedOptionDetails: [],
      featuresCollapsedAbilityChoosers: [],
      featuresCollapsedSpellGroups: [],
      featuresCollapsedSidePanels: [],
    });
  };

  const minimizeAllFeatures = () => {
    const allOptionDetailKeys: string[] = [];
    for (const f of c.features) {
      for (const optId of f.chosenOptionIds ?? []) {
        allOptionDetailKeys.push(`${f.id}:${optId}`);
      }
    }
    patchUiPrefs({
      featuresCollapsedGroups: [],
      featuresCollapsedIds: c.features.map((f) => f.id),
      featuresCollapsedOptionPickers: c.features.filter((f) => (f.options?.length ?? 0) > 0).map((f) => f.id),
      featuresCollapsedOptionDetails: allOptionDetailKeys,
      featuresCollapsedAbilityChoosers: c.features.map((f) => f.id),
      featuresCollapsedSpellGroups: c.features.map((f) => f.id),
      featuresCollapsedSidePanels: ['bonuses', 'proficiencies', 'subclass', 'defenses'],
    });
  };

  const collapseAllFeatureSections = () => {
    patchUiPrefs({
      featuresCollapsedGroups: SOURCES.map((s) => s.key),
      featuresCollapsedIds: c.features.map((f) => f.id),
      featuresCollapsedSidePanels: ['bonuses', 'proficiencies', 'subclass', 'defenses'],
    });
  };

  const cls = useMemo(
    () => libraryClasses.find((cl) => cl.id === c.classId),
    [libraryClasses, c.classId],
  );
  const activeSubclass = useMemo(
    () => (c.subclassId ? cls?.subclasses?.find((sb) => sb.id === c.subclassId) : undefined),
    [cls, c.subclassId],
  );

  const groupedSpellSources = useMemo(
    () => buildGroupedSpellSources(c, librarySpells),
    [c, librarySpells],
  );

  const handleSetGrantSpellChoice = (
    sourceKind: 'feature' | 'item',
    sourceId: string,
    grantId: string,
    spellId: string | undefined,
  ) => {
    if (sourceKind === 'feature') {
      const feat = c.features.find((f) => f.id === sourceId);
      if (!feat || !feat.grants) return;
      updateFeature(c.id, feat.id, {
        grants: feat.grants.map((g) =>
          g.id === grantId && g.kind === 'spell-choice'
            ? { ...g, chosenSpellId: spellId }
            : g,
        ),
      });
    } else {
      const item = c.inventory.find((i) => i.id === sourceId);
      if (!item || !item.grants) return;
      updateInventory(c.id, item.id, {
        grants: item.grants.map((g) =>
          g.id === grantId && g.kind === 'spell-choice'
            ? { ...g, chosenSpellId: spellId }
            : g,
        ),
      });
    }
  };

  const handleSetGrantAbilityChoice = (
    featureId: string,
    grantId: string,
    ability: AbilityKey | undefined,
  ) => {
    const feat = c.features.find((f) => f.id === featureId);
    if (!feat || !feat.grants) return;
    const targetGrant = feat.grants.find(
      (g): g is Extract<Grant, { kind: 'ability-choice' }> =>
        g.id === grantId && g.kind === 'ability-choice',
    );
    if (!targetGrant) return;

    const prevChosen = targetGrant.chosenAbility;
    const nextChosen = prevChosen === ability ? undefined : ability;

    updateFeature(c.id, feat.id, {
      grants: feat.grants.map((g) =>
        g.id === grantId && g.kind === 'ability-choice'
          ? { ...g, chosenAbility: nextChosen }
          : g,
      ),
    });

    if (targetGrant.alsoGrantSaveProficiency) {
      let nextSaves = [...(c.proficientSaves ?? [])];
      const baseSaves = cls?.saves ?? [];
      if (prevChosen && prevChosen !== nextChosen && !baseSaves.includes(prevChosen)) {
        nextSaves = nextSaves.filter((s) => s !== prevChosen);
      }
      if (nextChosen && !nextSaves.includes(nextChosen)) {
        nextSaves.push(nextChosen);
      }
      update(c.id, { proficientSaves: nextSaves });
    }
  };

  const handleCreateCustomSubclass = () => {
    const trimmed = customSubclassName.trim();
    if (!trimmed || !cls) return;
    const subId = addSubclass(cls.id, trimmed);
    update(c.id, { subclassId: subId });
    setCustomSubclassName('');
    setCreatingSubclass(false);
    toast.success(`Created subclass "${trimmed}" for ${cls.name}`);
  };

  const profs = c.proficiencies ?? {};
  const setProfs = (patch: Partial<NonNullable<Character['proficiencies']>>) =>
    update(c.id, { proficiencies: { ...profs, ...patch } });

  const grouped = SOURCES.map((s) => ({
    ...s,
    features: c.features.filter((f) => f.source === s.key),
  }));

  const handleSaveFeatureToLibrary = (f: CharacterFeature) => {
    const { id: _id, auto: _auto, sourceRef: _ref, used: _used, ...rest } = f;
    addLibraryEntry('features', rest);
    toast.success(`Saved "${f.name}" to Codex Library`);
  };

  const availableResources = useMemo(
    () => d.specialResources.map((r) => ({ id: r.id, name: r.name })),
    [d.specialResources],
  );

  const renderFeature = (f: CharacterFeature) => {
    const isCollapsed = collapsedFeatureIds.has(f.id);
    const isEditing = editId === f.id;
    const max = evalFeatureMaxUses(f, {
      pb: d.pb,
      level: c.level,
      abilities: d.effectiveAbilities,
    });
    const tier = activeTierValue(f.tiers, c.level);
    const spellGroup = groupedSpellSources.find((g) => g.key === `feature:${f.id}`);
    const unchosenCount = spellGroup
      ? spellGroup.choiceSlots.filter((s) => !s.chosenSpell).length
      : 0;

    const effFeatLevel = f.source === 'class' ? c.level : Math.max(1, c.level);
    const abilityChoiceGrants = (f.grants ?? []).filter(
      (g): g is Extract<Grant, { kind: 'ability-choice' }> =>
        g.kind === 'ability-choice' && (g.level ?? 1) <= effFeatLevel,
    );
    const unchosenAbilityCount = abilityChoiceGrants.filter((g) => !g.chosenAbility).length;

    const fixedSkillGrants = (f.grants ?? []).filter(
      (g): g is Extract<Grant, { kind: 'skill-proficiency' }> =>
        g.kind === 'skill-proficiency' && Boolean(g.skillId) && (g.level ?? 1) <= effFeatLevel,
    );
    const skillChoiceGrants = (f.grants ?? []).filter(
      (g): g is Extract<Grant, { kind: 'skill-proficiency' }> =>
        g.kind === 'skill-proficiency' && !g.skillId && (g.level ?? 1) <= effFeatLevel,
    );
    const unchosenSkillCount = skillChoiceGrants.filter((g) => !g.chosenSkillId).length;

    const unchosenOptionCount = (() => {
      if (!f.options || f.options.length === 0) return 0;
      let maxChoices = f.optionChoicesCount ?? 1;
      if (f.optionChoicesByLevel && f.optionChoicesByLevel.length > 0) {
        const sorted = [...f.optionChoicesByLevel].sort((a, b) => a.level - b.level);
        maxChoices = sorted[0].count;
        for (const t of sorted) {
          if (c.level >= t.level) maxChoices = t.count;
        }
      }
      return Math.max(0, maxChoices - (f.chosenOptionIds?.length ?? 0));
    })();

    const totalPendingChoices =
      unchosenCount + unchosenAbilityCount + unchosenSkillCount + unchosenOptionCount;

    return (
      <div key={f.id} className="stat-block rounded-sm">
        <div className="flex items-start gap-2 p-3">
          <button
            type="button"
            onClick={() => toggleFeatureCollapsed(f.id)}
            className="mt-0.5 text-ink-faded hover:text-ink"
            aria-label={isCollapsed ? 'Expand feature' : 'Minimize feature'}
            title={isCollapsed ? 'Expand feature details' : 'Minimize feature details'}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div
                onClick={() => toggleFeatureCollapsed(f.id)}
                className="flex items-center gap-2 flex-wrap cursor-pointer select-none"
              >
                <span className="font-display text-base text-ink">{f.name}</span>
                <SourceTag source={f.source} label={f.sourceLabel} />
                {f.auto && (
                  <span
                    className="text-[0.6rem] uppercase tracking-wider rounded-sm border border-oxblood/40 bg-oxblood/10 px-1 py-0.5 text-oxblood-deep"
                    title={`Auto-synced from Codex Library (L${f.level ?? 1})`}
                  >
                    Library · L{f.level ?? 1}
                  </span>
                )}
                {f.reset && f.reset !== 'none' && (
                  <span className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                    {f.reset} rest
                  </span>
                )}
                {isCollapsed && totalPendingChoices > 0 && (
                  <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-oxblood-deep">
                    {totalPendingChoices} choice{totalPendingChoices > 1 ? 's' : ''} pending
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
              {isCollapsed && (max > 0 || f.resourceCost) && (
                <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                  {f.resourceCost && (() => {
                    const res = findDerivedResource(d.specialResources, f.resourceCost);
                    if (!res) return null;
                    const cost = Math.max(1, f.resourceCost.amount);
                    return (
                      <button
                        type="button"
                        disabled={res.remaining < cost}
                        onClick={() =>
                          setSpecialResourceUsed(
                            c.id,
                            { kind: res.kind, id: res.id },
                            Math.min(res.max, res.used + cost),
                          )
                        }
                        className="rounded-sm border border-oxblood/45 bg-oxblood/10 px-1.5 py-0.5 text-[0.65rem] font-display font-semibold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-40"
                      >
                        −{cost} {res.name} ({res.remaining}/{res.max})
                      </button>
                    );
                  })()}
                  {max > 0 && (
                    max > 12 ? (
                      <span className="font-display text-xs font-semibold text-oxblood-deep">
                        {Math.max(0, max - Math.min(max, f.used ?? 0))}/{max}
                      </span>
                    ) : (
                      <Pips total={max} used={Math.min(max, f.used ?? 0)} onChange={(u) => setFeatureUsed(c.id, f.id, u)} />
                    )
                  )}
                </div>
              )}
              <HidePanelButton label={f.name} onHide={() => hidePanel(`feat:${f.id}`)} />
              </div>
            </div>
            {!isCollapsed && (
              <>
                {(f.description || sheetEditMode) && (
                  <p className="mt-1 text-sm text-ink-faded whitespace-pre-wrap">
                    <KeywordText
                      text={f.description}
                      editLabel={f.name}
                      onTextChange={(newText, saveToLib) =>
                        saveFeatureEdit(c.id, f.id, { description: newText }, saveToLib)
                      }
                    />
                  </p>
                )}
                {tier && (
                  <p className="mt-0.5 text-xs italic text-oxblood-deep">Tier (L{c.level}): {tier}</p>
                )}
                {f.resourceCost && (() => {
                  const res = findDerivedResource(d.specialResources, f.resourceCost);
                  if (!res) return null;
                  const cost = Math.max(1, f.resourceCost.amount);
                  return (
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={res.remaining < cost}
                        onClick={() =>
                          setSpecialResourceUsed(
                            c.id,
                            { kind: res.kind, id: res.id },
                            Math.min(res.max, res.used + cost),
                          )
                        }
                        className="rounded-sm border border-oxblood/45 bg-oxblood/10 px-2 py-0.5 text-xs font-display font-semibold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-40 transition-colors"
                      >
                        Spend {cost} {res.name} ({res.remaining}/{res.max} left)
                      </button>
                    </div>
                  );
                })()}
                {max > 0 && (
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    {max > 12 ? (
                      <>
                        <span className="font-display text-xs font-semibold text-ink">
                          Pool: {Math.max(0, max - Math.min(max, f.used ?? 0))} / {max}
                        </span>
                        <button
                          type="button"
                          disabled={Math.min(max, f.used ?? 0) >= max}
                          onClick={() => setFeatureUsed(c.id, f.id, Math.min(max, (f.used ?? 0) + 5))}
                          className="rounded-sm border border-oxblood/40 px-1.5 py-0.5 text-[0.65rem] text-oxblood-deep hover:bg-oxblood/10 disabled:opacity-40"
                        >
                          −5
                        </button>
                        <button
                          type="button"
                          disabled={Math.min(max, f.used ?? 0) >= max}
                          onClick={() => setFeatureUsed(c.id, f.id, Math.min(max, (f.used ?? 0) + 1))}
                          className="rounded-sm border border-oxblood/40 px-1.5 py-0.5 text-[0.65rem] text-oxblood-deep hover:bg-oxblood/10 disabled:opacity-40"
                        >
                          −1
                        </button>
                        <button
                          type="button"
                          disabled={(f.used ?? 0) <= 0}
                          onClick={() => setFeatureUsed(c.id, f.id, Math.max(0, (f.used ?? 0) - 1))}
                          className="rounded-sm border border-forest/40 px-1.5 py-0.5 text-[0.65rem] text-forest hover:bg-forest/10 disabled:opacity-40"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          disabled={(f.used ?? 0) <= 0}
                          onClick={() => setFeatureUsed(c.id, f.id, Math.max(0, (f.used ?? 0) - 5))}
                          className="rounded-sm border border-forest/40 px-1.5 py-0.5 text-[0.65rem] text-forest hover:bg-forest/10 disabled:opacity-40"
                        >
                          +5
                        </button>
                      </>
                    ) : (
                      <Pips total={max} used={Math.min(max, f.used ?? 0)} onChange={(u) => setFeatureUsed(c.id, f.id, u)} />
                    )}
                  </div>
                )}
                {fixedSkillGrants.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[0.62rem] font-display uppercase tracking-wider text-forest">
                      Skill Grants:
                    </span>
                    {fixedSkillGrants.map((sg) => {
                      const sk = SKILLS.find((s) => s.id === sg.skillId);
                      const tierLabel =
                        sg.tier === 'expert'
                          ? 'Expertise'
                          : sg.tier === 'prof-or-expert'
                          ? 'Prof / Expertise'
                          : 'Proficiency';
                      return (
                        <span
                          key={sg.id}
                          className="rounded-sm border border-forest/40 bg-forest/10 px-1.5 py-0.5 text-[0.68rem] font-display font-semibold text-forest"
                        >
                          {sk?.name ?? sg.skillId} ({tierLabel})
                        </span>
                      );
                    })}
                  </div>
                )}

            {/* In-Feature Option Chooser (Subclass & Class Feature Options) */}
            {f.options && f.options.length > 0 && (() => {
              const maxChoices = (() => {
                if (f.optionChoicesByLevel && f.optionChoicesByLevel.length > 0) {
                  const sorted = [...f.optionChoicesByLevel].sort((a, b) => a.level - b.level);
                  let pick = sorted[0].count;
                  for (const t of sorted) {
                    if (c.level >= t.level) pick = t.count;
                  }
                  return pick;
                }
                return f.optionChoicesCount ?? 1;
              })();

              const chosenIds = f.chosenOptionIds ?? [];
              const chosenOptions = f.options.filter((o) => chosenIds.includes(o.id));
              const leftToChoose = Math.max(0, maxChoices - chosenIds.length);
              const eligibleOptions = f.options.filter((o) => (o.level ?? 1) <= effFeatLevel);
              const higherLevelOptions = f.options.filter((o) => (o.level ?? 1) > effFeatLevel);
              const showAll = Boolean(showAllOptionsFor[f.id]);
              const isPickerCollapsed = collapsedOptionPickers.has(f.id);
              const allSelectedDetailsMinimized =
                chosenOptions.length > 0 &&
                chosenOptions.every((o) => collapsedOptionDetails.has(`${f.id}:${o.id}`));

              const toggleOption = (optId: string) => {
                if (maxChoices === 1) {
                  const next = chosenIds.includes(optId) ? [] : [optId];
                  setFeatureOptions(c.id, f.id, next);
                } else {
                  const next = chosenIds.includes(optId)
                    ? chosenIds.filter((id) => id !== optId)
                    : [...chosenIds, optId];
                  setFeatureOptions(c.id, f.id, next);
                }
              };

              const toggleAllSelectedOptionDetails = () => {
                const next = new Set(collapsedOptionDetails);
                for (const o of chosenOptions) {
                  const k = `${f.id}:${o.id}`;
                  if (allSelectedDetailsMinimized) next.delete(k);
                  else next.add(k);
                }
                patchUiPrefs({ featuresCollapsedOptionDetails: Array.from(next) });
              };

              return (
                <div className="mt-2.5 rounded-sm border border-ink/25 bg-parchment-light/85 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => toggleOptionPickerCollapsed(f.id)}
                      className="flex items-center gap-1.5 flex-wrap text-left select-none hover:opacity-80"
                      title={isPickerCollapsed ? 'Expand option chooser' : 'Minimize option chooser'}
                    >
                      {isPickerCollapsed ? (
                        <ChevronRight className="h-3.5 w-3.5 text-oxblood-deep" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-oxblood-deep" />
                      )}
                      <Sparkles className="h-3.5 w-3.5 text-oxblood-deep" />
                      <span className="text-xs font-display uppercase tracking-wider text-oxblood-deep">
                        {f.optionPrompt ?? 'Choose Feature Option'}
                      </span>
                      {leftToChoose > 0 ? (
                        <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-oxblood-deep">
                          {leftToChoose} left to choose ({chosenIds.length}/{maxChoices})
                        </span>
                      ) : (
                        <span className="rounded-sm bg-forest/15 border border-forest/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-forest">
                          {chosenIds.length} / {maxChoices} chosen
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-2 flex-wrap">
                      {!isPickerCollapsed && (
                        <>
                          <ChoicePreviewModeToggle mode={previewMode} onChange={setPreviewMode} />
                          {chosenOptions.length > 0 && !showAll && (
                            <button
                              type="button"
                              onClick={toggleAllSelectedOptionDetails}
                              className="text-[0.65rem] text-ink-faded hover:text-oxblood-deep underline"
                            >
                              {allSelectedDetailsMinimized ? 'Expand chosen' : 'Minimize chosen'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setShowAllOptionsFor((prev) => ({ ...prev, [f.id]: !prev[f.id] }))
                            }
                            className="text-[0.65rem] text-ink-faded hover:text-oxblood-deep underline"
                          >
                            {showAll ? 'Hide full option list' : `Compare all ${f.options.length} options`}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleOptionPickerCollapsed(f.id)}
                        className="text-[0.65rem] text-ink-faded hover:text-ink underline"
                      >
                        {isPickerCollapsed ? 'Show options' : 'Hide options'}
                      </button>
                    </div>
                  </div>

                  {/* When Picker is Collapsed, still show compact pills of Chosen Options */}
                  {isPickerCollapsed && chosenOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {chosenOptions.map((opt) => {
                        const linkedSpellName = f.optionSpellLinks?.[opt.id];
                        return (
                          <FloatingEntryPopover
                            key={opt.id}
                            enabled={previewMode === 'hover'}
                            entry={{
                              id: opt.id,
                              name: opt.name,
                              subtitle: f.name,
                              description: opt.description,
                            }}
                          >
                            <span
                              onClick={() => toggleOptionPickerCollapsed(f.id)}
                              className="cursor-pointer inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/15 px-2 py-0.5 text-xs font-display font-semibold text-forest"
                              title="Click to expand option details"
                            >
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                              <span>{opt.name}</span>
                              {linkedSpellName && (
                                <span className="text-[0.62rem] font-sans text-oxblood-deep">
                                  ({linkedSpellName})
                                </span>
                              )}
                            </span>
                          </FloatingEntryPopover>
                        );
                      })}
                    </div>
                  )}

                  {!isPickerCollapsed && (
                    <>
                  {/* Option Pills (Scrollable when long) */}
                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {eligibleOptions.map((opt) => {
                      const active = chosenIds.includes(opt.id);
                      return (
                        <FloatingEntryPopover
                          key={opt.id}
                          enabled={previewMode === 'hover'}
                          entry={{
                            id: opt.id,
                            name: opt.name,
                            subtitle: f.name,
                            description: opt.description,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => toggleOption(opt.id)}
                            title={previewMode === 'expand' ? opt.description : undefined}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-display transition-all',
                              active
                                ? 'border-forest bg-forest text-primary-foreground shadow-sm font-semibold'
                                : 'border-oxblood/40 bg-parchment text-ink hover:bg-oxblood/10',
                            )}
                          >
                            {active && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                            <span>{opt.name}</span>
                          </button>
                        </FloatingEntryPopover>
                      );
                    })}
                  </div>

                  {/* Higher-level options (still selectable if player wants to override!) */}
                  {higherLevelOptions.length > 0 && (
                    <details className="group pt-1 border-t border-ink/10">
                      <summary className="cursor-pointer text-[0.62rem] uppercase tracking-wider text-ink-faded hover:text-ink select-none">
                        Higher-level options ({higherLevelOptions.length} override{higherLevelOptions.length === 1 ? '' : 's'})
                      </summary>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1 max-h-32 overflow-y-auto pr-1">
                        {higherLevelOptions.map((opt) => {
                          const active = chosenIds.includes(opt.id);
                          return (
                            <FloatingEntryPopover
                              key={opt.id}
                              enabled={previewMode === 'hover'}
                              entry={{
                                id: opt.id,
                                name: opt.name,
                                subtitle: `Level ${opt.level} ${f.name} Option`,
                                description: opt.description,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => toggleOption(opt.id)}
                                title={previewMode === 'expand' ? opt.description : undefined}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[0.7rem] font-display transition-all',
                                  active
                                    ? 'border-amber-700 bg-amber-700 text-primary-foreground font-semibold shadow-sm'
                                    : 'border-ink/20 bg-parchment/60 text-ink-faded hover:text-ink hover:bg-secondary',
                                )}
                              >
                                {active && <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />}
                                <span>{opt.name} (L{opt.level})</span>
                              </button>
                            </FloatingEntryPopover>
                          );
                        })}
                      </div>
                    </details>
                  )}

                  {/* Selected Option(s) Active Details */}
                  {chosenOptions.length > 0 && !showAll && (
                    <div className="space-y-1.5 pt-1 border-t border-ink/15">
                      {chosenOptions.map((opt) => {
                        const optDetailKey = `${f.id}:${opt.id}`;
                        const isOptDetailCollapsed = collapsedOptionDetails.has(optDetailKey);
                        const linkedSpellName = f.optionSpellLinks?.[opt.id] ?? '';
                        const knownCantrips = c.spells.filter(
                          (s) => s.level === 0 && !isSpellSourceOrphaned(s, c).orphaned,
                        );
                        const knownAllSpells = c.spells.filter(
                          (s) => !isSpellSourceOrphaned(s, c).orphaned,
                        );
                        const warlockLibraryCantrips = librarySpells.filter(
                          (s) => s.level === 0 && (s.spellLists ?? []).includes('Warlock'),
                        );
                        const matchedSpell =
                          c.spells.find((s) => s.name.toLowerCase() === linkedSpellName.toLowerCase()) ??
                          librarySpells.find((s) => s.name.toLowerCase() === linkedSpellName.toLowerCase());
                        const baseFeetMatch = matchedSpell?.range?.match(/(\d+)\s*(?:feet|ft)/i);
                        const baseFeet = baseFeetMatch ? Number(baseFeetMatch[1]) : null;
                        const rangeBonusFeet = opt.spellLink?.rangeBonusPerLevel
                          ? opt.spellLink.rangeBonusPerLevel * c.level
                          : 0;
                        const dmgMod = opt.spellLink?.damageBonusAbility
                          ? abilityMod(d.effectiveAbilities[opt.spellLink.damageBonusAbility])
                          : null;

                        return (
                          <div
                            key={opt.id}
                            className="rounded-sm border border-forest/35 bg-forest/5 p-2 text-xs space-y-1.5"
                          >
                            <div
                              onClick={() => toggleOptionDetailCollapsed(optDetailKey)}
                              className="cursor-pointer select-none font-display font-semibold text-forest flex items-center justify-between gap-2 flex-wrap"
                            >
                              <span className="flex items-center gap-1.5">
                                {isOptDetailCollapsed ? (
                                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                                )}
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>{opt.name}</span>
                              </span>
                              <div className="flex items-center gap-1.5">
                                {opt.spellLink && linkedSpellName && (
                                  <span className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-2 py-0.5 text-[0.65rem] font-display text-oxblood-deep">
                                    Linked to: {linkedSpellName}
                                    {rangeBonusFeet > 0 &&
                                      (baseFeet !== null
                                        ? ` (${baseFeet + rangeBonusFeet} ft range)`
                                        : ` (+${rangeBonusFeet} ft range)`)}
                                    {dmgMod !== null &&
                                      ` (${dmgMod >= 0 ? `+${dmgMod}` : dmgMod} ${opt.spellLink.damageBonusAbility?.toUpperCase()} dmg)`}
                                  </span>
                                )}
                                <span className="text-[0.62rem] font-sans font-normal text-ink-faded">
                                  {isOptDetailCollapsed ? 'Expand' : 'Minimize'}
                                </span>
                              </div>
                            </div>
                            {!isOptDetailCollapsed && (
                              <>
                                <div className="text-ink whitespace-pre-wrap leading-relaxed">
                                  <KeywordText
                                    text={opt.description}
                                    editLabel={`${f.name} — ${opt.name}`}
                                    onTextChange={(newText, saveToLib) =>
                                      saveFeatureEdit(
                                        c.id,
                                        f.id,
                                        {
                                          options: (f.options ?? []).map((o) =>
                                            o.id === opt.id ? { ...o, description: newText } : o,
                                          ),
                                        },
                                        saveToLib,
                                      )
                                    }
                                  />
                                </div>

                                {/* Spell Link Selector for Invocations like Agonizing Blast, Eldritch Spear, Repelling Blast */}
                                {opt.spellLink && (
                                  <div className="rounded-sm border border-oxblood/35 bg-parchment p-2 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                      <span className="font-display text-[0.68rem] uppercase tracking-wider text-oxblood-deep flex items-center gap-1">
                                        <Wand2 className="h-3 w-3" />
                                        {opt.spellLink.prompt ?? 'Link to Spell'}:
                                      </span>
                                      <span className="text-[0.65rem] italic text-ink-faded">
                                        {opt.spellLink.effectSummary}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <select
                                        value={linkedSpellName}
                                        onChange={(e) =>
                                          setFeatureOptionSpellLink(
                                            c.id,
                                            f.id,
                                            opt.id,
                                            e.target.value || undefined,
                                          )
                                        }
                                        className="h-7 flex-1 min-w-[180px] rounded-sm border border-ink/40 bg-parchment-light px-2 text-xs font-display text-ink"
                                      >
                                        <option value="">
                                          — Select a spell to empower with {opt.name} —
                                        </option>
                                        {knownCantrips.length > 0 && (
                                          <optgroup label="Your Character's Cantrips">
                                            {knownCantrips.map((sp) => (
                                              <option key={sp.id} value={sp.name}>
                                                {sp.name} ({sp.range})
                                              </option>
                                            ))}
                                          </optgroup>
                                        )}
                                        {!opt.spellLink.cantripOnly && knownAllSpells.length > 0 && (
                                          <optgroup label="Your Character's Spells">
                                            {knownAllSpells
                                              .filter((s) => s.level > 0)
                                              .map((sp) => (
                                                <option key={sp.id} value={sp.name}>
                                                  {sp.name} (L{sp.level})
                                                </option>
                                              ))}
                                          </optgroup>
                                        )}
                                        <optgroup label="Warlock Cantrips (Codex Library)">
                                          {warlockLibraryCantrips.map((sp) => (
                                            <option key={`lib-${sp.id}`} value={sp.name}>
                                              {sp.name} ({sp.range})
                                            </option>
                                          ))}
                                        </optgroup>
                                      </select>
                                      {linkedSpellName && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setFeatureOptionSpellLink(c.id, f.id, opt.id, undefined)
                                          }
                                          className="text-[0.65rem] text-ink-faded hover:text-oxblood-deep underline"
                                        >
                                          Unlink
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Compare All Options View (Scrollable max height so 20+ options never stretch the page) */}
                  {showAll && (
                    <div className="grid gap-1.5 sm:grid-cols-2 pt-1.5 border-t border-ink/15 max-h-96 overflow-y-auto pr-1">
                      {f.options.map((opt) => {
                        const active = chosenIds.includes(opt.id);
                        const linkedSpellName = f.optionSpellLinks?.[opt.id] ?? '';
                        const knownCantrips = c.spells.filter(
                          (s) => s.level === 0 && !isSpellSourceOrphaned(s, c).orphaned,
                        );
                        const warlockLibraryCantrips = librarySpells.filter(
                          (s) => s.level === 0 && (s.spellLists ?? []).includes('Warlock'),
                        );
                        return (
                          <div
                            key={opt.id}
                            onClick={() => toggleOption(opt.id)}
                            className={cn(
                              'cursor-pointer rounded-sm border p-2 text-xs transition-all space-y-1',
                              active
                                ? 'border-forest bg-forest/10 shadow-sm'
                                : 'border-ink/20 bg-parchment hover:border-oxblood/40',
                            )}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display font-semibold text-ink">
                                {opt.name}
                              </span>
                              <span
                                className={cn(
                                  'rounded-sm px-1.5 py-0.2 text-[0.6rem] uppercase font-display',
                                  active
                                    ? 'bg-forest text-primary-foreground'
                                    : 'bg-secondary text-ink-faded',
                                )}
                              >
                                {active ? 'Selected ✓' : 'Select'}
                              </span>
                            </div>
                            <p className="text-[0.72rem] text-ink-faded whitespace-pre-wrap leading-snug">
                              <KeywordText
                                text={opt.description}
                                editLabel={`${f.name} — ${opt.name}`}
                                onTextChange={(newText, saveToLib) =>
                                  saveFeatureEdit(
                                    c.id,
                                    f.id,
                                    {
                                      options: (f.options ?? []).map((o) =>
                                        o.id === opt.id ? { ...o, description: newText } : o,
                                      ),
                                    },
                                    saveToLib,
                                  )
                                }
                              />
                            </p>
                            {active && opt.spellLink && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="mt-1.5 rounded-sm border border-oxblood/35 bg-parchment p-1.5 space-y-1"
                              >
                                <div className="text-[0.65rem] font-display uppercase tracking-wider text-oxblood-deep">
                                  {opt.spellLink.prompt ?? 'Link to Spell'}:
                                </div>
                                <select
                                  value={linkedSpellName}
                                  onChange={(e) =>
                                    setFeatureOptionSpellLink(
                                      c.id,
                                      f.id,
                                      opt.id,
                                      e.target.value || undefined,
                                    )
                                  }
                                  className="h-6 w-full rounded-sm border border-ink/40 bg-parchment-light px-1.5 text-[0.7rem] font-display text-ink"
                                >
                                  <option value="">— Select a spell —</option>
                                  {knownCantrips.length > 0 && (
                                    <optgroup label="Your Character's Cantrips">
                                      {knownCantrips.map((sp) => (
                                        <option key={sp.id} value={sp.name}>
                                          {sp.name} ({sp.range})
                                        </option>
                                      ))}
                                    </optgroup>
                                  )}
                                  <optgroup label="Warlock Cantrips (Codex Library)">
                                    {warlockLibraryCantrips.map((sp) => (
                                      <option key={`lib-${sp.id}`} value={sp.name}>
                                        {sp.name} ({sp.range})
                                      </option>
                                    ))}
                                  </optgroup>
                                </select>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                    </>
                  )}
                </div>
              );
            })()}

            {/* Ability Score Increase Chooser right inside the Feat / Feature Card */}
            {abilityChoiceGrants.length > 0 && (() => {
              const isAbilityCollapsed = collapsedAbilityChoosers.has(f.id);
              return (
              <div className="mt-2.5 rounded-sm border border-ink/25 bg-parchment-light/85 p-2.5 space-y-2">
                <div
                  onClick={() => toggleAbilityChooserCollapsed(f.id)}
                  className="cursor-pointer select-none flex items-center justify-between gap-2 flex-wrap"
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isAbilityCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 text-oxblood-deep" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-oxblood-deep" />
                    )}
                    <Sparkles className="h-3.5 w-3.5 text-oxblood-deep" />
                    <span className="text-xs font-display uppercase tracking-wider text-oxblood-deep">
                      Ability Score Increase
                    </span>
                    {unchosenAbilityCount > 0 ? (
                      <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-oxblood-deep">
                        {unchosenAbilityCount} left to choose
                      </span>
                    ) : (
                      <span className="rounded-sm bg-forest/15 border border-forest/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-forest">
                        Added to stats (
                        {abilityChoiceGrants
                          .map((g) => `+${g.value || 1} ${g.chosenAbility?.toUpperCase()}`)
                          .join(', ')}
                        )
                      </span>
                    )}
                  </div>
                  <span className="text-[0.65rem] text-ink-faded underline">
                    {isAbilityCollapsed ? 'Show stat picker' : 'Minimize'}
                  </span>
                </div>

                {!isAbilityCollapsed && (
                <div className="space-y-2">
                  {abilityChoiceGrants.map((g, idx) => {
                    const recommended =
                      g.options && g.options.length > 0 ? g.options : ABILITY_KEYS;
                    const otherStats = ABILITY_KEYS.filter((k) => !recommended.includes(k));
                    const val = g.value || 1;
                    const chosen = g.chosenAbility;
                    const isOffRuleChosen = chosen && !recommended.includes(chosen);

                    return (
                      <div
                        key={g.id}
                        className="rounded-sm border border-ink/15 bg-parchment/70 p-2 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                          <span className="font-display text-ink">
                            {abilityChoiceGrants.length > 1
                              ? `Choice #${idx + 1} (+${val})`
                              : `Choose Stat to Increase (+${val})`}
                            {g.alsoGrantSaveProficiency && (
                              <span className="ml-1.5 text-[0.65rem] text-forest font-sans font-semibold">
                                · +Saving Throw Proficiency
                              </span>
                            )}
                          </span>
                          {chosen && (
                            <button
                              type="button"
                              onClick={() => handleSetGrantAbilityChoice(f.id, g.id, undefined)}
                              className="text-[0.65rem] text-ink-faded hover:text-oxblood-deep underline"
                            >
                              Clear choice
                            </button>
                          )}
                        </div>

                        {/* Primary Row: Stats specified by the feat */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[0.62rem] uppercase tracking-wider font-semibold text-oxblood-deep mr-0.5">
                            {recommended.length === ABILITY_KEYS.length
                              ? 'Any Ability:'
                              : 'Feat Options:'}
                          </span>
                          {recommended.map((ab) => {
                            const active = chosen === ab;
                            const effScore = d.effectiveAbilities[ab];
                            return (
                              <button
                                key={ab}
                                type="button"
                                onClick={() => handleSetGrantAbilityChoice(f.id, g.id, ab)}
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-display transition-all',
                                  active
                                    ? 'border-forest bg-forest text-primary-foreground shadow-sm font-semibold'
                                    : 'border-oxblood/45 bg-parchment-light text-ink hover:bg-oxblood/10',
                                )}
                                title={`${ABILITY_NAMES[ab]} (Current effective score: ${effScore})`}
                              >
                                <span className="uppercase">{ab}</span>
                                <span
                                  className={cn(
                                    'text-[0.68rem] font-sans',
                                    active ? 'text-primary-foreground/90' : 'text-oxblood-deep font-semibold',
                                  )}
                                >
                                  +{val}
                                </span>
                                <span
                                  className={cn(
                                    'text-[0.65rem] font-mono',
                                    active ? 'text-primary-foreground/85' : 'text-ink-faded',
                                  )}
                                >
                                  ({effScore})
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Secondary Row: Other stats (rule-break allowed!) */}
                        {otherStats.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-ink/10">
                            <span className="text-[0.6rem] uppercase tracking-wider text-ink-faded mr-1">
                              Other stats (override):
                            </span>
                            {otherStats.map((ab) => {
                              const active = chosen === ab;
                              const effScore = d.effectiveAbilities[ab];
                              return (
                                <button
                                  key={ab}
                                  type="button"
                                  onClick={() => handleSetGrantAbilityChoice(f.id, g.id, ab)}
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[0.7rem] font-display transition-all',
                                    active
                                      ? 'border-amber-700 bg-amber-700 text-primary-foreground font-semibold shadow-sm'
                                      : 'border-ink/25 bg-parchment-light/60 text-ink-faded hover:text-ink hover:bg-secondary',
                                  )}
                                  title={`Override feat restriction: ${ABILITY_NAMES[ab]} (+${val})`}
                                >
                                  <span className="uppercase">{ab}</span>
                                  <span className="text-[0.62rem]">+{val}</span>
                                  <span className="text-[0.6rem] font-mono opacity-75">({effScore})</span>
                                </button>
                              );
                            })}
                            {isOffRuleChosen && (
                              <span className="text-[0.62rem] italic text-amber-900 ml-1">
                                Off-rule stat selected (applied to sheet)
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
              );
            })()}

            {/* Skill Proficiency / Expertise Chooser right inside the Feature Card */}
            {skillChoiceGrants.length > 0 && (() => {
              const isSkillCollapsed = collapsedSkillChoosers.has(f.id);
              const tierTitle = skillChoiceGrants.every((g) => g.tier === 'expert')
                ? 'Skill Expertise'
                : skillChoiceGrants.every((g) => g.tier === 'prof-or-expert')
                ? 'Skill Proficiency / Expertise'
                : 'Skill Proficiency';
              return (
                <div className="mt-2.5 rounded-sm border border-ink/25 bg-parchment-light/85 p-2.5 space-y-2">
                  <div
                    onClick={() => toggleSkillChooserCollapsed(f.id)}
                    className="cursor-pointer select-none flex items-center justify-between gap-2 flex-wrap"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isSkillCollapsed ? (
                        <ChevronRight className="h-3.5 w-3.5 text-oxblood-deep" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-oxblood-deep" />
                      )}
                      <Sparkles className="h-3.5 w-3.5 text-oxblood-deep" />
                      <span className="text-xs font-display uppercase tracking-wider text-oxblood-deep">
                        {tierTitle}
                      </span>
                      {unchosenSkillCount > 0 ? (
                        <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-oxblood-deep">
                          {unchosenSkillCount} left to choose
                        </span>
                      ) : (
                        <span className="rounded-sm bg-forest/15 border border-forest/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-forest">
                          {skillChoiceGrants
                            .map((g) => SKILLS.find((s) => s.id === g.chosenSkillId)?.name ?? g.chosenSkillId)
                            .join(', ')}
                        </span>
                      )}
                    </div>
                    <span className="text-[0.65rem] text-ink-faded underline">
                      {isSkillCollapsed ? 'Show skill picker' : 'Minimize'}
                    </span>
                  </div>
                  {!isSkillCollapsed && (
                    <div className="space-y-2">
                      {skillChoiceGrants.map((g, idx) => {
                        const allowedIds =
                          g.options && g.options.length > 0 ? g.options : SKILLS.map((s) => s.id);
                        const baseAllowedSkills = SKILLS.filter((s) => allowedIds.includes(s.id));
                        const isExpertChoice = g.tier === 'expert';
                        const expertKey = `${f.id}:${g.id}`;
                        const showAllExpert = Boolean(showAllExpertSkillsFor[expertKey]);
                        const allowedSkills =
                          isExpertChoice && !showAllExpert
                            ? baseAllowedSkills.filter(
                                (sk) =>
                                  g.chosenSkillId === sk.id ||
                                  (d.effectiveSkills[sk.id] ?? 'none') === 'prof',
                              )
                            : baseAllowedSkills;
                        const tierBadge =
                          g.tier === 'expert'
                            ? 'Expertise (+2×PB)'
                            : g.tier === 'prof-or-expert'
                            ? 'Proficiency (or Expertise if already Proficient)'
                            : 'Proficiency (+PB, non-stacking)';
                        return (
                          <div
                            key={g.id}
                            className="rounded-sm border border-ink/15 bg-parchment/70 p-2 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-display text-ink">
                                {skillChoiceGrants.length > 1
                                  ? `Skill Choice #${idx + 1}`
                                  : 'Choose Skill'}
                                <span className="ml-1.5 text-[0.65rem] font-sans text-forest font-semibold">
                                  · {tierBadge}
                                </span>
                              </span>
                              <div className="flex items-center gap-2">
                                {isExpertChoice && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowAllExpertSkillsFor((prev) => ({
                                        ...prev,
                                        [expertKey]: !prev[expertKey],
                                      }))
                                    }
                                    className="text-[0.65rem] text-ink-faded hover:text-ink underline"
                                    title={
                                      showAllExpert
                                        ? 'Filter back to proficient skills without Expertise'
                                        : 'Show all skills (homebrew override)'
                                    }
                                  >
                                    {showAllExpert ? 'Proficient only' : 'Show all'}
                                  </button>
                                )}
                                {g.chosenSkillId && (
                                  <button
                                    type="button"
                                    onClick={() => handleSetGrantSkillChoice(f.id, g.id, undefined)}
                                    className="text-[0.65rem] text-ink-faded hover:text-oxblood-deep underline"
                                  >
                                    Clear
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto pr-1">
                              {allowedSkills.length === 0 ? (
                                <span className="text-[0.68rem] italic text-ink-faded">
                                  No proficient skills without Expertise yet — pick your skill proficiencies first, or click Show all.
                                </span>
                              ) : (
                                allowedSkills.map((sk) => {
                                  const active = g.chosenSkillId === sk.id;
                                  const effTier = d.effectiveSkills[sk.id] ?? 'none';
                                  return (
                                    <button
                                      key={sk.id}
                                      type="button"
                                      onClick={() => handleSetGrantSkillChoice(f.id, g.id, sk.id)}
                                      className={cn(
                                        'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-display transition-all',
                                        active
                                          ? 'border-forest bg-forest text-primary-foreground shadow-sm font-semibold'
                                          : 'border-oxblood/40 bg-parchment-light text-ink hover:bg-oxblood/10',
                                      )}
                                      title={`${sk.name} (${sk.ability.toUpperCase()}) · Current: ${effTier}`}
                                    >
                                      {active && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                                      <span>{sk.name}</span>
                                      {effTier !== 'none' && !active && (
                                        <span className="text-[0.58rem] uppercase opacity-70">
                                          ({effTier === 'expert' ? 'Exp' : 'Prof'})
                                        </span>
                                      )}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Grouped Spell Summary & Picker Trigger right inside the Feature Card */}
            {spellGroup && (() => {
              const isSpellGroupCollapsed = collapsedSpellGroups.has(f.id);
              return (
              <div className="mt-2.5 rounded-sm border border-ink/20 bg-parchment-light/80 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => toggleSpellGroupCollapsed(f.id)}
                    className="flex items-center gap-1.5 flex-wrap text-left select-none hover:opacity-80"
                  >
                    {isSpellGroupCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 text-oxblood-deep" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-oxblood-deep" />
                    )}
                    <Wand2 className="h-3.5 w-3.5 text-oxblood-deep" />
                    <span className="text-xs font-display uppercase tracking-wider text-oxblood-deep">
                      Granted Spells ({spellGroup.fixedSpells.length + spellGroup.choiceSlots.length})
                    </span>
                    {spellGroup.choiceSlots.length > 0 && (
                      unchosenCount > 0 ? (
                        <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-oxblood-deep">
                          {unchosenCount} left to choose
                        </span>
                      ) : (
                        <span className="rounded-sm bg-forest/15 border border-forest/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-forest">
                          All chosen
                        </span>
                      )
                    )}
                  </button>
                  <div className="flex items-center gap-1.5">
                    {spellGroup.choiceSlots.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant={unchosenCount > 0 ? 'default' : 'outline'}
                        onClick={() =>
                          setPickerTarget({
                            mode: 'source-group',
                            groupKey: spellGroup.key,
                          })
                        }
                        className={cn(
                          'h-7 px-2.5 text-xs',
                          unchosenCount > 0
                            ? 'bg-oxblood text-primary-foreground hover:bg-oxblood-deep'
                            : 'border-ink/40 bg-parchment text-ink hover:bg-secondary',
                        )}
                      >
                        <Wand2 className="mr-1 h-3 w-3" />
                        {unchosenCount > 0 ? 'Choose Spells' : 'Change Spells'}
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleSpellGroupCollapsed(f.id)}
                      className="text-[0.65rem] text-ink-faded hover:text-ink underline"
                    >
                      {isSpellGroupCollapsed ? 'Show' : 'Hide'}
                    </button>
                  </div>
                </div>

                {!isSpellGroupCollapsed && (
                <div className="flex flex-wrap gap-1.5">
                  {spellGroup.fixedSpells.map((fs) => {
                    const u = fs.uses;
                    const atWill = isAtWillFormula(u?.formula);
                    const max = u?.formula && !atWill
                      ? evalFormula(u.formula, { pb: d.pb, level: c.level, abilities: d.effectiveAbilities })
                      : 0;
                    const used = Math.min(max, u?.used ?? 0);
                    const rem = Math.max(0, max - used);
                    return (
                      <span
                        key={fs.grantId}
                        className="inline-flex items-center gap-1 rounded-sm border border-forest/40 bg-forest/10 px-2 py-0.5 text-xs text-forest font-medium"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{fs.spell?.name ?? 'Granted Spell'}</span>
                        {atWill ? (
                          <span className="ml-0.5 rounded bg-forest/20 px-1 text-[0.6rem] uppercase tracking-wider font-semibold">
                            Free: At-Will
                          </span>
                        ) : max > 0 ? (
                          <span className="ml-0.5 rounded bg-forest/20 px-1 text-[0.6rem] uppercase tracking-wider font-semibold">
                            Free {rem}/{max}{u?.resetLabel ? ` · ${u.resetLabel}` : u?.reset && u.reset !== 'none' ? ` · ${u.reset === 'long' ? 'LR' : u.reset === 'short' ? 'SR' : u.reset}` : ''}
                          </span>
                        ) : null}
                      </span>
                    );
                  })}

                  {spellGroup.choiceSlots.map((slot) => {
                    const u = slot.grant.uses;
                    const atWill = isAtWillFormula(u?.formula);
                    const max = u?.formula && !atWill
                      ? evalFormula(u.formula, { pb: d.pb, level: c.level, abilities: d.effectiveAbilities })
                      : 0;
                    const used = Math.min(max, u?.used ?? 0);
                    const rem = Math.max(0, max - used);
                    return (
                      <button
                        key={slot.grant.id}
                        type="button"
                        onClick={() =>
                          setPickerTarget({
                            mode: 'source-group',
                            groupKey: spellGroup.key,
                            initialGrantId: slot.grant.id,
                          })
                        }
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs transition-colors',
                          slot.chosenSpell
                            ? 'border-ink/30 bg-parchment text-ink hover:bg-secondary'
                            : 'border-oxblood/50 bg-oxblood/10 text-oxblood-deep font-semibold hover:bg-oxblood/20',
                        )}
                        title={`Allowed: ${formatSpellChoiceConstraints(slot.grant.constraints)}`}
                      >
                        <span className="text-[0.65rem] uppercase tracking-wider opacity-75">
                          {slot.label}:
                        </span>
                        <span>{slot.chosenSpell ? slot.chosenSpell.name : '+ Choose...'}</span>
                        {atWill ? (
                          <span className="rounded bg-forest/15 border border-forest/40 px-1 text-[0.6rem] uppercase tracking-wider font-semibold text-forest">
                            Free: At-Will
                          </span>
                        ) : max > 0 ? (
                          <span className="rounded bg-forest/15 border border-forest/40 px-1 text-[0.6rem] uppercase tracking-wider font-semibold text-forest">
                            Free {rem}/{max}{u?.resetLabel ? ` · ${u.resetLabel}` : u?.reset && u.reset !== 'none' ? ` · ${u.reset === 'long' ? 'LR' : u.reset === 'short' ? 'SR' : u.reset}` : ''}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                )}
              </div>
              );
            })()}
              </>
            )}
          </div>
          {sheetEditMode && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setEditId(isEditing ? null : f.id)}
                className={cn(
                  'rounded p-1.5 transition-colors',
                  isEditing
                    ? 'bg-oxblood/15 text-oxblood-deep'
                    : 'text-ink-faded hover:text-ink hover:bg-secondary',
                )}
                title={isEditing ? 'Close feature editor' : 'Edit feature'}
                aria-label={isEditing ? 'Close feature editor' : 'Edit feature'}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  saveFeatureEdit(c.id, f.id, {}, true);
                  toast.success(`Saved "${f.name}" to Codex Library`);
                }}
                className="rounded p-1.5 text-ink-faded hover:text-royal hover:bg-royal/10"
                title="Save / update in Codex Library"
              >
                <BookMarked className="h-4 w-4" />
              </button>
              {!f.auto && (
                <button
                  type="button"
                  onClick={() => removeFeature(c.id, f.id)}
                  className="rounded p-1.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                  aria-label="Remove feature"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {isEditing && sheetEditMode && (
          <div className="border-t border-ink/15 p-3 space-y-2.5 bg-parchment-light/40">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-display text-xs text-oxblood-deep uppercase tracking-wider">
                Editing Feature ({editSaveToLibrary ? 'Saves to Sheet + Codex Library' : 'Saves Locally to Sheet'})
              </span>
              {f.localOverride && (
                <span className="rounded-sm border border-amber-700/40 bg-amber-500/10 px-1.5 py-0.5 text-[0.62rem] font-display text-amber-900">
                  Local Override Active
                </span>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-xs text-ink-faded">
                Name
                <Input
                  value={f.name}
                  onChange={(e) => saveFeatureEdit(c.id, f.id, { name: e.target.value }, editSaveToLibrary)}
                  className="mt-0.5 h-8"
                />
              </label>
              <label className="text-xs text-ink-faded">
                Source label (e.g. "Fighter", "Origin Feat")
                <Input
                  value={f.sourceLabel ?? ''}
                  onChange={(e) => saveFeatureEdit(c.id, f.id, { sourceLabel: e.target.value }, editSaveToLibrary)}
                  className="mt-0.5 h-8"
                />
              </label>
              <label className="text-xs text-ink-faded">
                Uses formula <span className="italic">(PB, LEVEL, STR…)</span>
                <Input
                  value={f.usesFormula ?? ''}
                  onChange={(e) => saveFeatureEdit(c.id, f.id, { usesFormula: e.target.value }, editSaveToLibrary)}
                  placeholder="e.g. 3, PB, 1 + CHA"
                  className="mt-0.5 h-8 font-mono text-sm"
                />
              </label>
              <label className="text-xs text-ink-faded">
                Reset
                <select
                  value={f.reset ?? 'none'}
                  onChange={(e) => saveFeatureEdit(c.id, f.id, { reset: e.target.value as typeof RESETS[number] }, editSaveToLibrary)}
                  className="mt-0.5 block w-full rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 text-sm h-8"
                >
                  {RESETS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>
              {f.reset && f.reset !== 'none' && (
                <label className="text-xs text-ink-faded sm:col-span-2">
                  Recharge amount <span className="italic">(blank = all; e.g. 1, 1d4, PB)</span>
                  <Input
                    value={f.rechargeFormula ?? ''}
                    onChange={(e) => saveFeatureEdit(c.id, f.id, { rechargeFormula: e.target.value }, editSaveToLibrary)}
                    placeholder="all"
                    className="mt-0.5 h-8 font-mono text-sm"
                  />
                </label>
              )}
            </div>
            <label className="text-xs text-ink-faded block">
              Description <span className="italic">(Supports \\word\\, \s\word\\, \w\word\\, \c\word\\)</span>
              <LockableTextarea
                value={f.description}
                onChange={(e) => saveFeatureEdit(c.id, f.id, { description: e.target.value }, editSaveToLibrary)}
                rows={4}
                className="mt-0.5 block w-full rounded-sm border border-ink/30 bg-parchment-light p-2 text-sm"
              />
            </label>
            <ResourceCostPicker
              value={f.resourceCost}
              onChange={(resourceCost) =>
                saveFeatureEdit(c.id, f.id, { resourceCost }, editSaveToLibrary)
              }
              resources={availableResources}
              label="Consumes Resource"
            />
            <GrantsEditor
              grants={f.grants}
              onChange={(grants) => saveFeatureEdit(c.id, f.id, { grants }, editSaveToLibrary)}
              availableResources={availableResources}
            />
          </div>
        )}
      </div>
    );
  };

  const profField = (
    key: keyof NonNullable<Character['proficiencies']>,
    label: string,
    placeholder: string,
  ) => (
    <label className="block">
      <span className="text-[0.65rem] uppercase tracking-wider text-ink-faded">{label}</span>
      <Input
        value={(profs[key] ?? []).join(', ')}
        onChange={(e) =>
          setProfs({
            [key]: e.target.value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          })
        }
        placeholder={placeholder}
        className="mt-0.5"
      />
      {(profs[key] ?? []).length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {(profs[key] ?? []).map((p, i) => (
            <span key={i} className="rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-xs">
              {p}
            </span>
          ))}
        </div>
      )}
    </label>
  );

  const hasAnyCollapsed =
    collapsedFeatureIds.size > 0 ||
    collapsedGroups.size > 0 ||
    collapsedOptionPickers.size > 0 ||
    collapsedOptionDetails.size > 0 ||
    collapsedAbilityChoosers.size > 0 ||
    collapsedSpellGroups.size > 0 ||
    collapsedSidePanels.size > 0;
  const allFeaturesMinimized =
    c.features.length > 0 &&
    c.features.every((f) => collapsedFeatureIds.has(f.id)) &&
    collapsedSidePanels.has('bonuses') &&
    collapsedSidePanels.has('proficiencies');
  const allGroupsCollapsed =
    SOURCES.every((s) => collapsedGroups.has(s.key)) &&
    collapsedSidePanels.has('bonuses') &&
    collapsedSidePanels.has('proficiencies');

  const { isHidden, hidePanel, unhidePanel, showAll, hiddenList } = useHiddenPanels(c, 'features');
  const groupOrder = useSectionOrder(
    c,
    'features-groups',
    SOURCES.map((s) => s.key),
    sheetEditMode,
  );
  const sideOrder = useSectionOrder(c, 'features-side', ['bonuses', 'defenses', 'proficiencies'] as const, sheetEditMode);
  const FEAT_PANEL_LABELS: Record<string, string> = {
    ...Object.fromEntries(SOURCES.map((s) => [s.key, s.group])),
    'subclass-banner': 'Subclass Choice',
    bonuses: 'Bonuses & Modifiers',
    defenses: 'Defenses & Senses',
    proficiencies: 'Proficiencies',
  };
  const hiddenBarItems = hiddenList
    .map((id) => {
      if (id in FEAT_PANEL_LABELS) return { id, label: FEAT_PANEL_LABELS[id] };
      if (id.startsWith('feat:')) {
        const fid = id.slice(5);
        const feat = c.features.find((f) => f.id === fid);
        if (feat) return { id, label: feat.name };
      }
      return null;
    })
    .filter((x): x is { id: string; label: string } => Boolean(x));

  return (
    <div className="space-y-4">
    <div className="grid gap-4 lg:grid-cols-3 items-start">
      <div className="lg:col-span-2 space-y-4" {...groupOrder.containerDragProps}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-ink/20 bg-parchment-light/80 px-3.5 py-2">
          <span className="text-xs italic text-ink-faded">
            Click any feature, option menu, or section header to minimize/expand — your view state is saved automatically.
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={expandAllFeatures}
              disabled={!hasAnyCollapsed}
              className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
            >
              <ChevronsUpDown className="mr-1 h-3.5 w-3.5" />
              Expand All
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={minimizeAllFeatures}
              disabled={allFeaturesMinimized && collapsedGroups.size === 0}
              className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
              title="Minimize all feature descriptions, option menus & side panels"
            >
              <ChevronsDownUp className="mr-1 h-3.5 w-3.5" />
              Minimize All
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={collapseAllFeatureSections}
              disabled={allGroupsCollapsed}
              className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
              title="Fold all feature category sections & side panels"
            >
              Fold Sections
            </Button>
          </div>
        </div>

        {groupOrder.orderedIds
          .map((k) => grouped.find((g) => g.key === k)!)
          .filter((g) => g && !isHidden(g.key))
          .map((g) => {
          const isGroupCollapsed = collapsedGroups.has(g.key);
          const visibleFeatures = g.features.filter((f) => !isHidden(`feat:${f.id}`));
          const allInGroupMinimized =
            visibleFeatures.length > 0 && visibleFeatures.every((f) => collapsedFeatureIds.has(f.id));
          const isGroupDragging = groupOrder.draggedId === g.key;

          return (
          <section
            key={g.key}
            {...groupOrder.getItemDragProps(g.key)}
            className={cn(
              'parchment-panel rounded-md p-5 transition-all',
              isGroupDragging && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
            )}
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {sheetEditMode && (<span
                    onMouseDown={() => groupOrder.armDrag(g.key)}
                    className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                    title="Drag to reorder section"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>)}
                  <div
                    onClick={() => toggleGroupCollapsed(g.key)}
                    className="flex items-center gap-2 cursor-pointer select-none"
                  >
                  <button
                    type="button"
                    className="text-oxblood-deep hover:text-ink"
                    aria-label={isGroupCollapsed ? `Expand ${g.group}` : `Minimize ${g.group}`}
                  >
                    {isGroupCollapsed ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg text-oxblood-deep">{g.group}</h3>
                      <span className="text-xs text-ink-faded font-sans">({g.features.length})</span>
                    </div>
                    {g.autoSynced && !isGroupCollapsed && (
                      <p className="text-[0.7rem] italic text-ink-faded">
                        Auto-synced from your {g.label.toLowerCase()} in the Codex Library
                      </p>
                    )}
                  </div>
                </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {g.features.length > 0 && !isGroupCollapsed && (
                    <button
                      type="button"
                      onClick={() => setGroupFeaturesCollapsed(g.features, !allInGroupMinimized)}
                      className="rounded-sm border border-ink/30 bg-parchment-light px-2 py-1 text-[0.68rem] font-display text-ink-faded hover:text-ink hover:bg-secondary transition-colors"
                      title={
                        allInGroupMinimized
                          ? `Expand all ${g.group.toLowerCase()}`
                          : `Minimize all ${g.group.toLowerCase()}`
                      }
                    >
                      {allInGroupMinimized ? 'Expand Group' : 'Minimize Group'}
                    </button>
                  )}
                  {g.key === 'class' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setClassPickerMode('create');
                        setClassPickerOpen(true);
                      }}
                      className="h-8 px-2.5 text-xs border-oxblood/50 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10 font-display"
                      title="Create a new Custom Class or edit class stats & features"
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" />
                      Custom Class
                    </Button>
                  )}
                  {!g.autoSynced && (
                    <SheetCreatorDialog
                      characterId={c.id}
                      mode="feature"
                      defaultTab="library"
                      defaultSource={g.key}
                      buttonLabel="From Library"
                    />
                  )}
                  <SheetCreatorDialog
                    characterId={c.id}
                    mode="feature"
                    defaultTab="custom"
                    defaultSource={g.key}
                    buttonLabel={g.key === 'class' ? 'Add Feature' : `Create ${g.label}`}
                  />
                  <HidePanelButton label={g.group} onHide={() => hidePanel(g.key)} />
                </div>
              </div>

              {!isGroupCollapsed && (
                <>
              {/* Subclass Selector Banner inside Class Features section */}
              {g.key === 'class' && cls && !isHidden('subclass-banner') && (() => {
                const isSubclassCollapsed = collapsedSidePanels.has('subclass');
                return (
                <div
                  className={cn(
                    'mt-2.5 rounded-sm border p-3 space-y-2 transition-colors',
                    c.level >= 3 && !c.subclassId
                      ? 'border-oxblood/60 bg-oxblood/10'
                      : 'border-ink/25 bg-parchment-light/80',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => toggleSidePanelCollapsed('subclass')}
                        className="text-oxblood-deep hover:text-ink"
                        title={isSubclassCollapsed ? 'Expand subclass selector' : 'Minimize subclass selector'}
                      >
                        {isSubclassCollapsed ? (
                          <ChevronRight className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                      <Shield className="h-4 w-4 text-oxblood-deep" />
                      <span
                        onClick={() => toggleSidePanelCollapsed('subclass')}
                        className="font-display text-sm text-oxblood-deep cursor-pointer select-none"
                      >
                        {cls.name} Subclass:
                      </span>
                      <select
                        value={c.subclassId ?? ''}
                        onChange={(e) =>
                          update(c.id, { subclassId: e.target.value || undefined })
                        }
                        className="h-8 rounded-sm border border-ink/40 bg-parchment px-2.5 text-xs font-display text-ink"
                      >
                        <option value="">
                          {c.level >= 3
                            ? '— Choose a Subclass (Unlocked at L3) —'
                            : '— None / Choose at Level 3 —'}
                        </option>
                        {(cls.subclasses ?? []).map((sb) => (
                          <option key={sb.id} value={sb.id}>
                            {sb.name}
                            {sb.caster && sb.caster !== 'none' ? ` (${sb.caster} caster)` : ''}
                          </option>
                        ))}
                      </select>
                      {c.level >= 3 && !c.subclassId && (
                        <span className="rounded-sm bg-oxblood px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-primary-foreground">
                          Subclass Available!
                        </span>
                      )}
                      {activeSubclass && (
                        <span className="rounded-sm border border-forest/40 bg-forest/15 px-2 py-0.5 text-[0.65rem] font-semibold text-forest">
                          {activeSubclass.features.filter((f) => (f.level ?? 3) <= c.level).length} /{' '}
                          {activeSubclass.features.length} features unlocked
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <HidePanelButton label="Subclass Choice" onHide={() => hidePanel('subclass-banner')} />
                      {(cls.subclasses?.length ?? 0) > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setSubclassPickerOpen(true)}
                          className="h-7 px-3 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
                        >
                          <Shield className="mr-1 h-3 w-3" />
                          {activeSubclass ? 'Change / Inspect Subclasses' : 'Open Subclass Menu'}
                        </Button>
                      )}
                      {!isSubclassCollapsed && (cls.subclasses?.length ?? 0) > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setBrowseSubclassesOpen((v) => !v)}
                          className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
                        >
                          {browseSubclassesOpen ? 'Hide Cards' : 'Compare Inline'}
                        </Button>
                      )}
                      {!isSubclassCollapsed && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setCreatingSubclass((v) => !v)}
                          className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
                        >
                          <Plus className="mr-1 h-3 w-3" />
                          Custom Subclass
                        </Button>
                      )}
                    </div>
                  </div>

                  {!isSubclassCollapsed &&
                    (browseSubclassesOpen || (c.level >= 3 && !c.subclassId)) &&
                    (cls.subclasses?.length ?? 0) > 0 && (
                      <div className="grid gap-2 sm:grid-cols-2 pt-2 border-t border-ink/15 max-h-80 overflow-y-auto pr-1">
                        {cls.subclasses.map((sb) => {
                          const isSelected = c.subclassId === sb.id;
                          return (
                            <div
                              key={sb.id}
                              onClick={() =>
                                update(c.id, { subclassId: isSelected ? undefined : sb.id })
                              }
                              className={cn(
                                'cursor-pointer rounded-sm border p-2.5 text-xs transition-all space-y-1.5',
                                isSelected
                                  ? 'border-forest bg-forest/10 shadow-sm'
                                  : 'border-ink/25 bg-parchment hover:border-oxblood/50',
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display text-sm font-semibold text-ink">
                                  {sb.name}
                                </span>
                                <span
                                  className={cn(
                                    'rounded-sm px-2 py-0.5 font-display text-[0.62rem] uppercase tracking-wider',
                                    isSelected
                                      ? 'bg-forest text-primary-foreground'
                                      : 'bg-oxblood text-primary-foreground',
                                  )}
                                >
                                  {isSelected ? 'Selected ✓' : 'Select Subclass'}
                                </span>
                              </div>
                              {sb.description && (
                                <p className="text-[0.72rem] italic text-ink-faded">
                                  {sb.description}
                                </p>
                              )}
                              {sb.features.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {sb.features.map((sf) => {
                                    const unlocked = (sf.level ?? 3) <= c.level;
                                    return (
                                      <span
                                        key={sf.id}
                                        className={cn(
                                          'rounded-sm border px-1.5 py-0.5 font-display text-[0.6rem]',
                                          unlocked
                                            ? 'border-oxblood/40 bg-oxblood/10 text-oxblood-deep font-semibold'
                                            : 'border-ink/20 bg-parchment-light text-ink-faded opacity-70',
                                        )}
                                      >
                                        L{sf.level ?? 3}: {sf.name}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                  {!isSubclassCollapsed && creatingSubclass && (
                    <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-ink/15">
                      <Input
                        value={customSubclassName}
                        onChange={(e) => setCustomSubclassName(e.target.value)}
                        placeholder={`New ${cls.name} subclass name...`}
                        className="h-8 flex-1 min-w-[180px] text-xs bg-parchment"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateCustomSubclass();
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleCreateCustomSubclass}
                        disabled={!customSubclassName.trim()}
                        className="h-8 px-3 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                      >
                        Create & Select
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCreatingSubclass(false);
                          setCustomSubclassName('');
                        }}
                        className="h-8 px-2 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
                );
              })()}

              <div className="ink-divider my-2" />
              {visibleFeatures.length === 0 ? (
                <p className="text-sm italic text-ink-faded">None yet.</p>
              ) : (
                <div className="space-y-2">{visibleFeatures.map(renderFeature)}</div>
              )}
                </>
              )}
            </div>
          </section>
          );
        })}
      </div>

      <div className="flex flex-col gap-4" {...sideOrder.containerDragProps}>
        {!isHidden('bonuses') && (
          <div
            {...sideOrder.getItemDragProps('bonuses')}
            style={{ order: sideOrder.orderedIds.indexOf('bonuses') }}
            className={cn(
              'relative transition-all rounded-md',
              sideOrder.draggedId === 'bonuses' && 'ring-2 ring-dashed ring-oxblood opacity-80 shadow-md',
            )}
          >
            <div className="absolute right-3 top-3 z-20 flex items-center gap-1">
              {sheetEditMode && (<span
                onMouseDown={() => sideOrder.armDrag('bonuses')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none p-0.5"
                title="Drag to reorder panel"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>)}
              <HidePanelButton label="Bonuses & Modifiers" onHide={() => hidePanel('bonuses')} />
            </div>
            <BonusesPanel character={c} derived={d} />
          </div>
        )}

        {/* Defenses, Resistances & Senses Tracker */}
        {!isHidden('defenses') && (
        <section
          {...sideOrder.getItemDragProps('defenses')}
          style={{ order: sideOrder.orderedIds.indexOf('defenses') }}
          className={cn(
            'parchment-panel rounded-md p-5 transition-all',
            sideOrder.draggedId === 'defenses' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
          )}
        >
          <div className="relative z-10 space-y-3">
            {(() => {
              const isDefCollapsed = collapsedSidePanels.has('defenses');
              const defCount =
                d.defenses.resistances.length +
                d.defenses.immunities.length +
                d.defenses.vulnerabilities.length +
                d.defenses.ignoredResistances.length +
                d.defenses.damageReductions.length +
                d.defenses.saveNotes.length +
                d.defenses.senses.length +
                d.defenses.movementNotes.length;
              const customDef = c.defenses ?? {};
              const setCustomDef = (patch: Partial<NonNullable<Character['defenses']>>) =>
                update(c.id, { defenses: { ...customDef, ...patch } });
              const defField = (
                key: keyof NonNullable<Character['defenses']>,
                label: string,
                placeholder: string,
              ) => (
                <label className="block">
                  <span className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                    {label}
                  </span>
                  <Input
                    value={(customDef[key] ?? []).join(', ')}
                    onChange={(e) =>
                      setCustomDef({
                        [key]: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder={placeholder}
                    className="mt-0.5 h-8 text-xs"
                  />
                </label>
              );

              return (
                <>
                  <div
                    onClick={() => toggleSidePanelCollapsed('defenses')}
                    className="flex items-center justify-between gap-2 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-2">
                      {isDefCollapsed ? (
                        <ChevronRight className="h-4 w-4 text-oxblood-deep" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-oxblood-deep" />
                      )}
                      <h3 className="font-display text-lg text-oxblood-deep">
                        Defenses &amp; Senses
                      </h3>
                      {defCount > 0 && (
                        <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-oxblood-deep">
                          {defCount} active
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {sheetEditMode && (<span
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          sideOrder.armDrag('defenses');
                        }}
                        className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                        title="Drag to reorder panel"
                      >
                        <GripVertical className="h-3.5 w-3.5" />
                      </span>)}
                      <span className="text-[0.68rem] text-ink-faded">
                        {isDefCollapsed ? 'Expand' : 'Minimize'}
                      </span>
                      <HidePanelButton label="Defenses & Senses" onHide={() => hidePanel('defenses')} />
                    </div>
                  </div>

                  {!isDefCollapsed && (
                    <>
                      <div className="ink-divider" />
                      <p className="text-xs italic text-ink-faded">
                        Auto-derived from Feats, Species &amp; Class traits, plus custom entries below.
                      </p>

                      {defCount > 0 && (
                        <div className="rounded-sm border border-ink/25 bg-parchment-light/85 p-2.5 space-y-2 text-xs">
                          {d.defenses.resistances.length > 0 && (
                            <div>
                              <div className="text-[0.62rem] font-display uppercase tracking-wider text-oxblood-deep font-semibold mb-1">
                                Damage Resistances
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.defenses.resistances.map((r) => (
                                  <span
                                    key={r.label}
                                    className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1.5 py-0.5 font-display text-[0.68rem] text-oxblood-deep"
                                  >
                                    <strong>{r.label}</strong>{' '}
                                    <span className="opacity-75 text-[0.6rem]">({r.source})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {d.defenses.immunities.length > 0 && (
                            <div>
                              <div className="text-[0.62rem] font-display uppercase tracking-wider text-forest font-semibold mb-1">
                                Immunities
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.defenses.immunities.map((im) => (
                                  <span
                                    key={im.label}
                                    className="rounded-sm border border-forest/40 bg-forest/15 px-1.5 py-0.5 font-display text-[0.68rem] text-forest"
                                  >
                                    <strong>{im.label}</strong>{' '}
                                    <span className="opacity-75 text-[0.6rem]">({im.source})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {d.defenses.damageReductions.length > 0 && (
                            <div>
                              <div className="text-[0.62rem] font-display uppercase tracking-wider text-royal font-semibold mb-1">
                                Damage Reduction
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.defenses.damageReductions.map((dr) => (
                                  <span
                                    key={dr.label}
                                    className="rounded-sm border border-royal/35 bg-royal/10 px-1.5 py-0.5 font-display text-[0.68rem] text-royal"
                                  >
                                    <strong>{dr.label}</strong>{' '}
                                    <span className="opacity-75 text-[0.6rem]">({dr.source})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {d.defenses.ignoredResistances.length > 0 && (
                            <div>
                              <div className="text-[0.62rem] font-display uppercase tracking-wider text-amber-900 font-semibold mb-1">
                                Ignores Enemy Resistance
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.defenses.ignoredResistances.map((ir) => (
                                  <span
                                    key={ir.label}
                                    className="rounded-sm border border-amber-700/40 bg-gold/25 px-1.5 py-0.5 font-display text-[0.68rem] text-ink"
                                  >
                                    <strong>{ir.label}</strong>{' '}
                                    <span className="opacity-75 text-[0.6rem]">({ir.source})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {d.defenses.saveNotes.length > 0 && (
                            <div>
                              <div className="text-[0.62rem] font-display uppercase tracking-wider text-ink-faded font-semibold mb-1">
                                Saving Throw Advantages &amp; Features
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.defenses.saveNotes.map((sn) => (
                                  <span
                                    key={sn.label}
                                    className="rounded-sm border border-ink/30 bg-parchment px-1.5 py-0.5 text-[0.68rem] text-ink"
                                  >
                                    {sn.label}{' '}
                                    <span className="text-ink-faded text-[0.6rem]">({sn.source})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {d.defenses.senses.length > 0 && (
                            <div>
                              <div className="text-[0.62rem] font-display uppercase tracking-wider text-ink-faded font-semibold mb-1">
                                Special Senses
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.defenses.senses.map((sn) => (
                                  <span
                                    key={sn.label}
                                    className="rounded-sm border border-ink/30 bg-parchment px-1.5 py-0.5 font-display text-[0.68rem] text-ink font-semibold"
                                  >
                                    {sn.label}{' '}
                                    <span className="font-normal text-ink-faded text-[0.6rem]">
                                      ({sn.source})
                                    </span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {d.defenses.movementNotes.length > 0 && (
                            <div>
                              <div className="text-[0.62rem] font-display uppercase tracking-wider text-ink-faded font-semibold mb-1">
                                Movement Enhancements
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.defenses.movementNotes.map((mn) => (
                                  <span
                                    key={mn.label}
                                    className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.5 text-[0.66rem] text-ink-faded"
                                  >
                                    {mn.label}{' '}
                                    <span className="text-[0.6rem]">({mn.source})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-2 pt-1">
                        {defField('resistances', 'Custom Resistances', 'Fire, Cold, Poison')}
                        {defField('immunities', 'Custom Immunities', 'Poison, Charmed')}
                        {defField('vulnerabilities', 'Custom Vulnerabilities', 'Radiant')}
                        {defField('senses', 'Custom Senses', 'Darkvision 60 ft, Blindsight 10 ft')}
                      </div>
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </section>
        )}

        {!isHidden('proficiencies') && (
        <section
          {...sideOrder.getItemDragProps('proficiencies')}
          style={{ order: sideOrder.orderedIds.indexOf('proficiencies') }}
          className={cn(
            'parchment-panel rounded-md p-5 transition-all',
            sideOrder.draggedId === 'proficiencies' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
          )}
        >
          <div className="relative z-10 space-y-3">
            {(() => {
              const isProfsCollapsed = collapsedSidePanels.has('proficiencies');
              const totalProfsCount =
                (profs.armor?.length ?? 0) +
                (profs.weapons?.length ?? 0) +
                (profs.tools?.length ?? 0) +
                (profs.languages?.length ?? 0);
              return (
                <>
                  <div
                    onClick={() => toggleSidePanelCollapsed('proficiencies')}
                    className="flex items-center justify-between gap-2 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-2">
                      {isProfsCollapsed ? (
                        <ChevronRight className="h-4 w-4 text-oxblood-deep" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-oxblood-deep" />
                      )}
                      <h3 className="font-display text-lg text-oxblood-deep">Proficiencies</h3>
                      {totalProfsCount > 0 && (
                        <span className="text-xs text-ink-faded font-sans">({totalProfsCount})</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {sheetEditMode && (<span
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          sideOrder.armDrag('proficiencies');
                        }}
                        className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                        title="Drag to reorder panel"
                      >
                        <GripVertical className="h-3.5 w-3.5" />
                      </span>)}
                      <span className="text-[0.68rem] text-ink-faded">
                        {isProfsCollapsed ? 'Expand' : 'Minimize'}
                      </span>
                      <HidePanelButton label="Proficiencies" onHide={() => hidePanel('proficiencies')} />
                    </div>
                  </div>
                  {!isProfsCollapsed && (
                    <>
                      <div className="ink-divider" />
                      <p className="text-xs italic text-ink-faded">Comma-separated lists.</p>
                      {profField('armor', 'Armor', 'Light, Medium, Shields')}
                      {profField('weapons', 'Weapons', 'Simple, Martial, Longbow')}
                      {profField('tools', 'Tools', "Thieves' Tools, Smith's Tools")}
                      {profField('languages', 'Languages', 'Common, Elvish, Draconic')}
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </section>
        )}
      </div>

      <ClassPickerDialog
        open={classPickerOpen}
        onOpenChange={setClassPickerOpen}
        currentClassId={c.classId}
        characterLevel={c.level}
        initialMode={classPickerMode}
        onSelectClass={({ classId: nextClassId, saves }) => {
          update(c.id, {
            classId: nextClassId,
            proficientSaves: saves,
            ...(nextClassId !== c.classId ? { subclassId: undefined } : {}),
          });
        }}
      />

      <SubclassPickerDialog
        open={subclassPickerOpen}
        onOpenChange={setSubclassPickerOpen}
        classEntry={cls}
        currentSubclassId={c.subclassId}
        characterLevel={c.level}
        onSelectSubclass={(subclassId) => update(c.id, { subclassId })}
      />

      <SpellPickerDialog
        open={pickerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPickerTarget(null);
        }}
        character={c}
        derived={d}
        target={pickerTarget}
        sourceGroups={groupedSpellSources}
        onSelectGrantSpell={handleSetGrantSpellChoice}
      />
    </div>
    <HiddenPanelsBar
      items={hiddenBarItems}
      onUnhide={unhidePanel}
      onShowAll={showAll}
    />
    </div>
  );
};
