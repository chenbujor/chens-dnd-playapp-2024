import { useEffect, useMemo, useState } from 'react';
import type {
  Character,
  AbilityKey,
  SourceType,
  SpellEntry,
  GrantUses,
  SpellLinkedSource,
  SpellSchool,
  Grant,
  ResetType,
  ResourceCost,
} from '@/lib/types';
import { ABILITY_KEYS, SPELL_SCHOOLS } from '@/lib/types';
import type { Derived } from '@/lib/rules';
import {
  abilityMod,
  findDerivedResource,
  maxCantripsKnown,
  maxPreparedSpells,
  evalFormula,
  isAtWillFormula,
  formatSpellChoiceConstraints,
  isSpellSourceOrphaned,
  resolveGrantSourceHoverInfo,
  type GrantSourceHoverInfo,
} from '@/lib/rules';
import { useAppStore, uid } from '@/lib/store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Trash2,
  BookOpen,
  Search,
  ListFilter,
  BookMarked,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Plus,
  Minus,
  RotateCcw,
  SlidersHorizontal,
  Wand2,
  Link2,
  Unlink,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  List,
  LayoutGrid,
} from 'lucide-react';
import {
  KeywordText,
  FloatingEntryPopover,
  PopoverTriggerModeProvider,
} from '@/components/KeywordText';
import { SourceTag } from '@/components/SourceTag';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { GrantSourceRef } from '@/lib/grants';
import { Pips } from '@/components/Pips';
import { ResourceCostPicker, type ResourceOption } from '@/components/ResourceCostPicker';
import { SheetCreatorDialog } from '@/components/SheetCreatorDialog';
import { HiddenPanelsBar, HidePanelButton, useHiddenPanels } from '@/components/HiddenPanelsBar';
import { useSectionOrder } from '@/lib/useSectionOrder';
import { GripVertical } from 'lucide-react';
import {
  SpellPickerDialog,
  buildGroupedSpellSources,
  type SpellPickerTarget,
} from '@/components/SpellPickerDialog';
import { toast } from 'sonner';

const SOURCE_OPTIONS: { value: SourceType; label: string }[] = [
  { value: 'class', label: 'Class' },
  { value: 'species', label: 'Race / Species' },
  { value: 'feat', label: 'Feat' },
  { value: 'item', label: 'Item' },
  { value: 'background', label: 'Background' },
  { value: 'custom', label: 'Special / Custom' },
];

const SourceEditor = ({
  character,
  classNameLabel,
  source,
  label,
  linkedSource,
  freeUses,
  resourceCost,
  availableResources,
  spellName,
  spellLevel,
  hoverInfo,
  onChange,
}: {
  character: Character;
  classNameLabel?: string;
  source?: SourceType;
  label?: string;
  linkedSource?: SpellLinkedSource;
  freeUses?: GrantUses;
  resourceCost?: ResourceCost;
  availableResources?: ResourceOption[];
  spellName?: string;
  spellLevel?: number;
  hoverInfo?: GrantSourceHoverInfo | null;
  onChange: (patch: Partial<Pick<SpellEntry, 'source' | 'sourceLabel' | 'linkedSource' | 'freeUses' | 'resourceCost'>>) => void;
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const current = source ?? 'custom';
  const currentLinkKey = linkedSource
    ? `${linkedSource.kind}:${linkedSource.id}`
    : 'none';

  const baseLabel = label ?? linkedSource?.name;
  const subTitle =
    hoverInfo?.subFeatureTitle &&
    baseLabel &&
    hoverInfo.subFeatureTitle.toLowerCase() !== baseLabel.toLowerCase()
      ? hoverInfo.subFeatureTitle
      : undefined;
  const displayLabel =
    baseLabel && subTitle ? `${baseLabel} · ${subTitle}` : baseLabel;

  const handleLinkChange = (key: string) => {
    if (key === 'none') {
      onChange({ linkedSource: undefined });
      return;
    }
    if (key.startsWith('class:')) {
      const cid = key.slice('class:'.length);
      const name = classNameLabel ?? cid;
      onChange({
        source: 'class',
        sourceLabel: name,
        linkedSource: { kind: 'class', id: cid, name },
      });
      return;
    }
    if (key.startsWith('feature:')) {
      const fid = key.slice('feature:'.length);
      const feat = (character.features ?? []).find((f) => f.id === fid);
      if (feat) {
        onChange({
          source: feat.source ?? 'feat',
          sourceLabel: feat.name,
          linkedSource: { kind: 'feature', id: feat.id, name: feat.name },
        });
      }
      return;
    }
    if (key.startsWith('item:')) {
      const iid = key.slice('item:'.length);
      const it = (character.inventory ?? []).find((i) => i.id === iid);
      if (it) {
        onChange({
          source: 'item',
          sourceLabel: it.name,
          linkedSource: { kind: 'item', id: it.id, name: it.name },
        });
      }
    }
  };

  const badgeNode = source ? (
    <SourceTag source={source} label={displayLabel} />
  ) : (
    <span className="rounded-sm border border-dashed border-ink/40 px-1 text-[0.6rem] uppercase tracking-wider text-ink-faded">
      + Source
    </span>
  );

  return (
    <Popover open={editorOpen} onOpenChange={setEditorOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="cursor-pointer hover:opacity-85 transition-opacity inline-flex items-center gap-1"
          title="Click to edit source, link to feature/item, or configure Free Casts"
        >
          {badgeNode}
          {linkedSource && (
            <span title={`Linked to ${linkedSource.name}`} className="inline-flex">
              <Link2 className="h-2.5 w-2.5 text-ink-faded" />
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 parchment-card p-3 space-y-2.5 z-50">
        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
          Link to Character Source
        </div>
        <select
          value={currentLinkKey}
          onChange={(e) => handleLinkChange(e.target.value)}
          className="w-full rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 text-xs text-ink"
        >
          <option value="none">— Unlinked (Permanent / Custom) —</option>
          {character.classId && (
            <option value={`class:${character.classId}`}>
              Class: {classNameLabel ?? character.classId}
            </option>
          )}
          {(character.features ?? []).length > 0 && (
            <optgroup label="Feats & Features">
              {(character.features ?? []).map((f) => (
                <option key={f.id} value={`feature:${f.id}`}>
                  {f.source === 'feat' ? 'Feat' : 'Feature'}: {f.name}
                </option>
              ))}
            </optgroup>
          )}
          {(character.inventory ?? []).length > 0 && (
            <optgroup label="Inventory Items">
              {(character.inventory ?? []).map((it) => (
                <option key={it.id} value={`item:${it.id}`}>
                  Item: {it.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Source Tag</div>
        <select
          value={current}
          onChange={(e) => onChange({ source: e.target.value as SourceType })}
          className="w-full rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 text-xs text-ink"
        >
          {SOURCE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Label (e.g. Wizard, Fey Touched)</div>
        <Input
          value={label ?? ''}
          onChange={(e) => onChange({ sourceLabel: e.target.value || undefined })}
          placeholder="Optional custom label"
          className="h-8 text-xs"
        />

        {/* Direct Free Casts Configuration on this Spell */}
        <div className="border-t border-ink/15 pt-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[0.65rem] uppercase tracking-wider text-forest font-semibold">
              Free Casts (Without a Spell Slot)
            </span>
            {freeUses?.formula && (
              <button
                type="button"
                onClick={() => onChange({ freeUses: undefined })}
                className="text-[0.62rem] text-destructive hover:underline"
              >
                Remove
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { label: 'None', uses: undefined },
              { label: '1 / Long Rest', uses: { formula: '1', reset: 'long' as ResetType, used: 0 } },
              { label: '1 / Short Rest', uses: { formula: '1', reset: 'short' as ResetType, used: 0 } },
              { label: 'PB / Long Rest', uses: { formula: 'PB', reset: 'long' as ResetType, used: 0 } },
              { label: 'At-Will', uses: { formula: 'at-will', reset: 'none' as ResetType, used: 0 } },
            ].map((preset) => {
              const isSelected =
                (!preset.uses && !freeUses?.formula) ||
                (preset.uses &&
                  freeUses?.formula === preset.uses.formula &&
                  (freeUses?.reset ?? 'none') === preset.uses.reset);
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange({ freeUses: preset.uses })}
                  className={cn(
                    'rounded-sm border px-1.5 py-0.5 text-[0.62rem] transition-colors',
                    isSelected
                      ? 'border-forest bg-forest text-primary-foreground font-semibold'
                      : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          {freeUses?.formula && !isAtWillFormula(freeUses.formula) && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <label className="text-[0.62rem] text-ink-faded">
                Max Formula (1, PB, CHA...)
                <Input
                  value={freeUses.formula}
                  onChange={(e) =>
                    onChange({
                      freeUses: { ...freeUses, formula: e.target.value },
                    })
                  }
                  className="mt-0.5 h-7 px-1.5 text-xs font-mono"
                />
              </label>
              <label className="text-[0.62rem] text-ink-faded">
                Rest Reset
                <select
                  value={freeUses.reset ?? 'long'}
                  onChange={(e) =>
                    onChange({
                      freeUses: { ...freeUses, reset: e.target.value as ResetType },
                    })
                  }
                  className="mt-0.5 block w-full h-7 rounded-sm border border-ink/35 bg-parchment-light px-1.5 text-xs text-ink"
                >
                  <option value="long">Long Rest</option>
                  <option value="short">Short Rest</option>
                  <option value="dawn">Dawn</option>
                  <option value="none">Manual Only</option>
                </select>
              </label>
            </div>
          )}
        </div>

        {/* Custom / Special Resource Cost on this Spell */}
        {((availableResources && availableResources.length > 0) || resourceCost) && (
          <div className="border-t border-ink/15 pt-2">
            <ResourceCostPicker
              value={resourceCost}
              onChange={(rc) => onChange({ resourceCost: rc })}
              resources={availableResources ?? []}
              label="Resource Cost on Cast"
            />
          </div>
        )}

        {(source || linkedSource) && (
          <button
            type="button"
            className="text-[0.7rem] text-destructive hover:underline"
            onClick={() => onChange({ source: undefined, sourceLabel: undefined, linkedSource: undefined })}
          >
            Clear source &amp; link
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
};

interface Props { character: Character; derived: Derived }

export const GrimoireView = ({ character: c, derived: d }: Props) => {
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const setSpellSlotUsed = useAppStore((s) => s.setSpellSlotUsed);
  const setPactSlotUsed = useAppStore((s) => s.setPactSlotUsed);
  const removeSpell = useAppStore((s) => s.removeSpell);
  const updateSpell = useAppStore((s) => s.updateSpell);
  const updateFeature = useAppStore((s) => s.updateFeature);
  const updateInventory = useAppStore((s) => s.updateInventory);
  const setGrantUsed = useAppStore((s) => s.setGrantUsed);
  const setSpellFreeUsed = useAppStore((s) => s.setSpellFreeUsed);
  const setSpecialResourceUsed = useAppStore((s) => s.setSpecialResourceUsed);
  const setFeatureOptionSpellLink = useAppStore((s) => s.setFeatureOptionSpellLink);
  const copyFromLibrary = useAppStore((s) => s.copyFromLibrary);
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const saveSpellEdit = useAppStore((s) => s.saveSpellEdit);
  const library = useAppStore((s) => s.library);
  const libraryClasses = library.classes ?? [];
  const librarySpells = library.spells ?? [];
  const cls = libraryClasses.find((x) => x.id === c.classId);
  const sub = c.subclassId ? cls?.subclasses?.find((s) => s.id === c.subclassId) : undefined;
  const effectiveCaster =
    cls?.caster && cls.caster !== 'none' ? cls.caster : (sub?.caster ?? 'none');
  const availableResources = useMemo(
    () => d.specialResources.map((r) => ({ id: r.id, name: r.name })),
    [d.specialResources],
  );

  const defaultSpellAbility: AbilityKey =
    cls?.caster === 'pact'
      ? 'cha'
      : cls?.caster === 'full' || cls?.caster === 'half'
      ? ((cls.primaryAbility[0] as AbilityKey) ?? 'int')
      : 'int';

  const [spellAbility, setSpellAbility] = useState<AbilityKey>(defaultSpellAbility);

  useEffect(() => {
    setSpellAbility(defaultSpellAbility);
  }, [c.id, c.classId, defaultSpellAbility]);

  const patchUiPrefs = (patch: Partial<NonNullable<Character['uiPrefs']>>) => {
    updateCharacter(c.id, { uiPrefs: { ...(c.uiPrefs ?? {}), ...patch } });
  };
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const { isHidden, hidePanel, unhidePanel, showAll, hiddenList } = useHiddenPanels(c, 'grimoire');
  const sectionOrder = useSectionOrder(c, 'grimoire-sections', ['stats', 'slots', 'allocations'] as const, sheetEditMode);
  const GRIMOIRE_PANEL_LABELS: Record<string, string> = {
    stats: 'Spellcasting Stats Bar',
    slots: 'Spell Slot Manager',
    allocations: 'Spell Choices & Sources',
  };

  const [search, setSearch] = useState('');
  const [showLists, setShowLists] = useState(false);
  const showSlotManager = c.uiPrefs?.grimoireShowSlotManager ?? true;
  const setShowSlotManager = (val: boolean | ((v: boolean) => boolean)) => {
    const next = typeof val === 'function' ? val(showSlotManager) : val;
    patchUiPrefs({ grimoireShowSlotManager: next });
  };
  const [editingMaxSlots, setEditingMaxSlots] = useState(false);
  const showAllocations = c.uiPrefs?.grimoireShowAllocations ?? true;
  const setShowAllocations = (val: boolean | ((v: boolean) => boolean)) => {
    const next = typeof val === 'function' ? val(showAllocations) : val;
    patchUiPrefs({ grimoireShowAllocations: next });
  };
  const [showAddRuleForm, setShowAddRuleForm] = useState(false);
  const [ruleTargetKey, setRuleTargetKey] = useState<string>('');
  const [ruleLevel, setRuleLevel] = useState<number>(1);
  const [ruleCount, setRuleCount] = useState<number>(1);
  const [ruleClasses, setRuleClasses] = useState<string[]>([]);
  const [ruleSchools, setRuleSchools] = useState<SpellSchool[]>([]);
  const [ruleFreePreset, setRuleFreePreset] = useState<'none' | '1-long' | '1-short' | 'pb-long' | 'at-will'>('none');
  const [pickerTarget, setPickerTarget] = useState<SpellPickerTarget | null>(null);
  const [displayMode, setDisplayMode] = useState<'list' | 'catalog'>(() => {
    try {
      const saved = localStorage.getItem('ssw-grimoire-display-mode');
      if (saved === 'list' || saved === 'catalog') return saved;
    } catch {
      // ignore storage errors
    }
    return 'catalog';
  });
  const expandedSpellIds = useMemo<Record<string, boolean>>(() => {
    const rec: Record<string, boolean> = {};
    for (const id of c.uiPrefs?.grimoireExpandedSpellIds ?? []) rec[id] = true;
    return rec;
  }, [c.uiPrefs?.grimoireExpandedSpellIds]);

  // Active chosen feature options that can link to a spell (e.g., Eldritch Spear, Agonizing Blast, Repelling Blast)
  const activeSpellLinkOptions = useMemo(() => {
    const items: Array<{
      featureId: string;
      featureName: string;
      optionId: string;
      optionName: string;
      optionDescription: string;
      cantripOnly?: boolean;
      effectSummary: string;
      rangeBonusPerLevel?: number;
      damageBonusAbility?: AbilityKey;
      linkedSpellName?: string;
    }> = [];
    for (const f of c.features ?? []) {
      if (!f.options || !f.chosenOptionIds || f.chosenOptionIds.length === 0) continue;
      for (const optId of f.chosenOptionIds) {
        const opt = f.options.find((o) => o.id === optId);
        if (!opt || !opt.spellLink) continue;
        items.push({
          featureId: f.id,
          featureName: f.name,
          optionId: opt.id,
          optionName: opt.name,
          optionDescription: opt.description,
          cantripOnly: opt.spellLink.cantripOnly,
          effectSummary: opt.spellLink.effectSummary,
          rangeBonusPerLevel: opt.spellLink.rangeBonusPerLevel,
          damageBonusAbility: opt.spellLink.damageBonusAbility,
          linkedSpellName: f.optionSpellLinks?.[opt.id],
        });
      }
    }
    return items;
  }, [c.features]);

  const getSpellSourceHoverInfo = (
    sp: SpellEntry & {
      grantedBy?: string;
      grantRef?: GrantSourceRef;
    },
  ): GrantSourceHoverInfo | null => {
    const srcKind =
      sp.grantRef?.kind ??
      sp.linkedSource?.kind ??
      (sp.source === 'item'
        ? 'item'
        : sp.source === 'class'
        ? 'class'
        : sp.sourceLabel || sp.grantedBy
        ? 'feature'
        : undefined);
    const srcId = sp.grantRef?.sourceId ?? sp.linkedSource?.id;
    const srcName = sp.linkedSource?.name ?? sp.grantedBy ?? sp.sourceLabel;
    const gId = sp.grantRef?.grantId ?? sp.linkedSource?.grantId;
    if (!srcName && srcKind !== 'class') return null;
    return resolveGrantSourceHoverInfo({
      character: c,
      library,
      sourceKind: srcKind,
      sourceId: srcId,
      sourceName: srcName,
      grantId: gId,
      entryName: sp.name,
      entryKind: 'spell',
      spellLevel: sp.level,
    });
  };

  const getSpellInvocationEnhancements = (sp: SpellEntry) => {
    const linked = activeSpellLinkOptions.filter(
      (item) =>
        item.linkedSpellName &&
        item.linkedSpellName.trim().toLowerCase() === sp.name.trim().toLowerCase(),
    );
    let rangeBonusFeet = 0;
    const damageBonuses: string[] = [];
    const extraEffects: string[] = [];

    for (const item of linked) {
      if (item.rangeBonusPerLevel) {
        rangeBonusFeet += item.rangeBonusPerLevel * c.level;
      }
      if (item.damageBonusAbility) {
        const mod = abilityMod(d.effectiveAbilities[item.damageBonusAbility]);
        damageBonuses.push(
          `${mod >= 0 ? `+${mod}` : mod} ${item.damageBonusAbility.toUpperCase()} dmg (${item.optionName})`,
        );
      }
      if (!item.rangeBonusPerLevel && !item.damageBonusAbility) {
        extraEffects.push(`${item.effectSummary} (${item.optionName})`);
      }
    }

    // Automatic Feat Spell Buffs (Telekinetic, Spell Sniper, Elemental Adept, Healer, Telepathic, Boon of Spell Recall)
    const spLower = sp.name.trim().toLowerCase();
    const descLower = (sp.description ?? '').toLowerCase();
    const rangeMatch = sp.range.match(/(\d+)\s*(?:feet|ft)/i);
    const baseFeet = rangeMatch ? Number(rangeMatch[1]) : 0;

    for (const f of c.features ?? []) {
      if ((f.level ?? 1) > c.level) continue;
      const fId = f.id;
      const fLower = (f.name ?? '').trim().toLowerCase();

      // 1. Telekinetic -> Mage Hand (+30 ft range, Invisible hand, no V/S components)
      if ((fId === 'feat-telekinetic' || fLower === 'telekinetic') && spLower === 'mage hand') {
        rangeBonusFeet += 30;
        extraEffects.push('No V/S components · Invisible hand (Telekinetic)');
      }

      // 2. Telepathic -> Detect Thoughts (no components required)
      if ((fId === 'feat-telepathic' || fLower === 'telepathic') && spLower === 'detect thoughts') {
        extraEffects.push('Cast without spell components (Telepathic)');
      }

      // 3. Spell Sniper -> Attack-roll spells with range >= 10 ft (+60 ft range, ignore Half/Three-Quarters Cover, no melee Disadvantage)
      if (
        (fId === 'feat-spell-sniper' || fLower === 'spell sniper') &&
        baseFeet >= 10 &&
        /(?:ranged|melee)\s+spell\s+attack|spell\s+attack/i.test(sp.description ?? '')
      ) {
        rangeBonusFeet += 60;
        extraEffects.push('Ignores Half/3-Quarters Cover · No melee Disadvantage (Spell Sniper)');
      }

      // 4. Elemental Adept -> Spells dealing the chosen elemental damage type(s)
      if (fId === 'feat-elemental-adept' || fLower === 'elemental adept') {
        const chosenElems: string[] = [];
        for (const optId of f.chosenOptionIds ?? []) {
          const opt = f.options?.find((o) => o.id === optId);
          for (const ign of opt?.ignoreResistances ?? []) {
            chosenElems.push(ign);
          }
        }
        for (const elem of chosenElems) {
          const elemRegex = new RegExp(`\\b${elem.toLowerCase()}\\b`, 'i');
          if (elemRegex.test(descLower) && /damage/i.test(descLower)) {
            extraEffects.push(
              `Ignores ${elem} Resistance · Treat 1s on ${elem} damage dice as 2s (Elemental Adept)`,
            );
          }
        }
      }

      // 5. Healer -> Spells that restore Hit Points with dice
      if (
        (fId === 'feat-healer' ||
          fId === 'bg-f-hermit' ||
          f.sourceRef?.endsWith(':bg-f-hermit') ||
          fLower === 'healer' ||
          fLower === 'origin feat: healer') &&
        /regains?\s+[^.]*hit\s+points|restore[^.]*hit\s+points/i.test(sp.description ?? '') &&
        /\d+d\d+/i.test(sp.description ?? '')
      ) {
        extraEffects.push('Reroll 1s on healing dice (Healer)');
      }

      // 6. Boon of Spell Recall -> Level 1–4 spells
      if (
        (fId === 'feat-boon-spell-recall' || fLower === 'boon of spell recall') &&
        sp.level >= 1 &&
        sp.level <= 4
      ) {
        extraEffects.push(
          `Roll 1d4 on L1–4 slot cast: if roll = slot level, slot is kept (Boon of Spell Recall)`,
        );
      }
    }

    let effectiveRange = sp.range;
    if (rangeBonusFeet > 0) {
      const match = sp.range.match(/(\d+)\s*(?:feet|ft)/i);
      if (match) {
        const base = Number(match[1]);
        effectiveRange = `${base + rangeBonusFeet} feet (${base} + ${rangeBonusFeet} ft)`;
      } else {
        effectiveRange = `${sp.range} (+${rangeBonusFeet} ft)`;
      }
    }

    return {
      linked,
      rangeBonusFeet,
      effectiveRange,
      damageBonuses,
      extraEffects,
    };
  };

  const handleSetDisplayMode = (mode: 'list' | 'catalog') => {
    setDisplayMode(mode);
    try {
      localStorage.setItem('ssw-grimoire-display-mode', mode);
    } catch {
      // ignore storage errors
    }
  };

  const toggleSpellExpanded = (spellId: string) => {
    const next = new Set(c.uiPrefs?.grimoireExpandedSpellIds ?? []);
    if (next.has(spellId)) next.delete(spellId);
    else next.add(spellId);
    patchUiPrefs({ grimoireExpandedSpellIds: Array.from(next) });
  };

  const classSpellListName = useMemo(() => {
    if (!cls) return 'Wizard';
    if (cls.caster === 'none' && sub?.caster === 'third') return 'Wizard';
    return cls.name;
  }, [cls, sub]);

  const [listClass, setListClass] = useState<string>(cls?.name ?? libraryClasses[0]?.name ?? 'Wizard');
  const [dropTarget, setDropTarget] = useState<number | 'any' | null>(null);

  // Build map of active granted spells by grantRef so materialized spells in `c.spells` still show charge pips
  const grantMetaByKey = useMemo(() => {
    const map = new Map<string, { grantUses?: GrantUses; grantRef?: GrantSourceRef; grantedBy: string }>();
    for (const gs of d.grantedSpells) {
      if (gs.grantRef) {
        map.set(`${gs.grantRef.kind}:${gs.grantRef.sourceId}:${gs.grantRef.grantId}`, {
          grantUses: gs.grantUses,
          grantRef: gs.grantRef,
          grantedBy: gs.grantedBy,
        });
      }
    }
    return map;
  }, [d.grantedSpells]);

  // Combine c.spells with any un-materialized d.grantedSpells (avoiding duplicates)
  const allSpells = useMemo(() => {
    const materializedGrantKeys = new Set<string>();
    const activeNamesSeen = new Set<string>();
    const list: Array<
      SpellEntry & {
        __granted?: boolean;
        grantedBy?: string;
        grantUses?: GrantUses;
        grantRef?: GrantSourceRef;
      }
    > = [];

    for (const sp of c.spells) {
      const orphaned = isSpellSourceOrphaned(sp, c).orphaned;
      const lowerName = sp.name.trim().toLowerCase();
      if (!orphaned) {
        if (activeNamesSeen.has(lowerName) && sp.linkedSource?.grantId) {
          // Secondary grant of an already-present active spell; its free uses are still collected via getSpellFreeUsePools
          const key = `${sp.linkedSource.kind}:${sp.linkedSource.id}:${sp.linkedSource.grantId}`;
          materializedGrantKeys.add(key);
          continue;
        }
        activeNamesSeen.add(lowerName);
      }

      if (sp.linkedSource?.grantId) {
        const key = `${sp.linkedSource.kind}:${sp.linkedSource.id}:${sp.linkedSource.grantId}`;
        materializedGrantKeys.add(key);
        const meta = grantMetaByKey.get(key);
        if (meta) {
          list.push({
            ...sp,
            grantUses: meta.grantUses,
            grantRef: meta.grantRef,
            grantedBy: meta.grantedBy,
          });
          continue;
        }
      }
      list.push(sp);
    }

    for (const gs of d.grantedSpells) {
      const key = gs.grantRef ? `${gs.grantRef.kind}:${gs.grantRef.sourceId}:${gs.grantRef.grantId}` : '';
      if (key && materializedGrantKeys.has(key)) continue;
      const lowerName = gs.name.trim().toLowerCase();
      if (activeNamesSeen.has(lowerName)) continue;
      activeNamesSeen.add(lowerName);
      list.push({ ...gs, __granted: true });
    }
    return list;
  }, [c, c.spells, d.grantedSpells, grantMetaByKey]);

  const orphanedSpells = useMemo(
    () => c.spells.filter((sp) => isSpellSourceOrphaned(sp, c).orphaned),
    [c, c.spells],
  );

  const grouped = useMemo(() => {
    const list = allSpells.filter(
      (s) => !search || s.name.toLowerCase().includes(search.toLowerCase()),
    );
    const map = new Map<number, typeof list>();
    list.forEach((s) => {
      const arr = map.get(s.level) ?? [];
      arr.push(s);
      map.set(s.level, arr);
    });
    return [...map.entries()].sort(([a], [b]) => a - b);
  }, [allSpells, search]);

  const filteredListSpells = useMemo(
    () => librarySpells.filter((s) => (s.spellLists ?? []).includes(listClass)),
    [librarySpells, listClass]
  );

  const dc = 8 + d.pb + abilityMod(c.abilities[spellAbility]);
  const atk = d.pb + abilityMod(c.abilities[spellAbility]);

  // Class Cantrip & Leveled Spell quotas
  const cantripsMax = maxCantripsKnown(c.classId, c.level, effectiveCaster);
  const preparedMax = maxPreparedSpells(c.classId, c.level, effectiveCaster);

  // Max spell slot level available from class
  const maxSlotLevel = useMemo(() => {
    if (effectiveCaster === 'pact') return d.pactSlots?.level ?? 1;
    if (d.spellSlots.length > 0) return d.spellSlots.length;
    return 1;
  }, [effectiveCaster, d.pactSlots, d.spellSlots]);

  // Count non-orphaned class cantrips & class prepared leveled spells
  const classCantripCount = useMemo(
    () =>
      c.spells.filter((s) => {
        if (s.level !== 0) return false;
        if (isSpellSourceOrphaned(s, c).orphaned) return false;
        if (s.linkedSource && s.linkedSource.kind !== 'class') return false;
        return !s.source || s.source === 'class';
      }).length,
    [c],
  );

  const preparedCount = useMemo(
    () =>
      c.spells.filter((s) => {
        if (s.level <= 0) return false;
        if (isSpellSourceOrphaned(s, c).orphaned) return false;
        if (s.linkedSource && s.linkedSource.kind !== 'class') return false;
        if (s.alwaysPrepared) return false;
        return s.prepared || s.source === 'class';
      }).length,
    [c],
  );

  const cantripsRemaining = cantripsMax !== null ? Math.max(0, cantripsMax - classCantripCount) : 0;
  const cantripsOver = cantripsMax !== null && classCantripCount > cantripsMax;
  const preparedRemaining = preparedMax !== null ? Math.max(0, preparedMax - preparedCount) : 0;
  const preparedOver = preparedMax !== null && preparedCount > preparedMax;

  // Group all `spell` and `spell-choice` grants by their granting Feature / Item so multi-spell features show as ONE source card
  const groupedSpellSources = useMemo(
    () => buildGroupedSpellSources(c, librarySpells),
    [c, librarySpells],
  );

  const unchosenGrantCount = useMemo(
    () =>
      groupedSpellSources.reduce(
        (acc, grp) => acc + grp.choiceSlots.filter((s) => !s.chosenSpell).length,
        0,
      ),
    [groupedSpellSources],
  );
  const totalRemainingToChoose = cantripsRemaining + preparedRemaining + unchosenGrantCount;

  const handleSetGrantSpellChoice = (
    sourceKind: 'feature' | 'item',
    sourceId: string,
    grantId: string,
    spellId: string | undefined,
  ) => {
    let sourceName = 'source';
    if (sourceKind === 'feature') {
      const feat = c.features.find((f) => f.id === sourceId);
      if (!feat || !feat.grants) return;
      sourceName = feat.name;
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
      sourceName = item.name;
      updateInventory(c.id, item.id, {
        grants: item.grants.map((g) =>
          g.id === grantId && g.kind === 'spell-choice'
            ? { ...g, chosenSpellId: spellId }
            : g,
        ),
      });
    }
    if (spellId) {
      const spName = librarySpells.find((s) => s.id === spellId)?.name ?? 'spell';
      toast.success(`Selected "${spName}" for ${sourceName}`);
    }
  };

  const handleAddSpellChoiceRuleToSource = () => {
    const target = ruleTargetKey || (c.features[0] ? `feature:${c.features[0].id}` : '');
    if (!target) {
      toast.error('Please select a Feat, Feature, or Item first');
      return;
    }
    const freeUsesObj: GrantUses | undefined =
      ruleFreePreset === '1-long'
        ? { formula: '1', reset: 'long' }
        : ruleFreePreset === '1-short'
        ? { formula: '1', reset: 'short' }
        : ruleFreePreset === 'pb-long'
        ? { formula: 'PB', reset: 'long' }
        : ruleFreePreset === 'at-will'
        ? { formula: 'at-will', reset: 'none' }
        : undefined;

    const newGrants: Grant[] = Array.from({ length: Math.max(1, ruleCount) }, () => ({
      id: `g-sc-${uid()}`,
      kind: 'spell-choice',
      alwaysPrepared: true,
      uses: freeUsesObj ? { ...freeUsesObj } : undefined,
      constraints: {
        minLevel: ruleLevel,
        maxLevel: ruleLevel,
        classes: ruleClasses.length > 0 ? ruleClasses : undefined,
        schools: ruleSchools.length > 0 ? ruleSchools : undefined,
      },
    }));

    if (target.startsWith('feature:')) {
      const fid = target.slice('feature:'.length);
      const feat = c.features.find((f) => f.id === fid);
      if (!feat) return;
      updateFeature(c.id, feat.id, {
        grants: [...(feat.grants ?? []), ...newGrants],
      });
      toast.success(`Added ${newGrants.length} spell choice(s) to ${feat.name}`);
    } else if (target.startsWith('item:')) {
      const iid = target.slice('item:'.length);
      const it = c.inventory.find((i) => i.id === iid);
      if (!it) return;
      updateInventory(c.id, it.id, {
        grants: [...(it.grants ?? []), ...newGrants],
      });
      toast.success(`Added ${newGrants.length} spell choice(s) to ${it.name}`);
    }
    setShowAddRuleForm(false);
    setRuleClasses([]);
    setRuleSchools([]);
    setRuleCount(1);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDropTarget(null);
    const spellId = e.dataTransfer.getData('text/spell-id');
    if (spellId) {
      copyFromLibrary(c.id, 'spells', spellId, {
        prepared: true,
        source: 'class',
        sourceLabel: listClass || cls?.name,
        linkedSource: c.classId
          ? { kind: 'class', id: c.classId, name: cls?.name ?? c.classId, librarySpellId: spellId }
          : undefined,
      });
    }
  };

  const handleSaveSpellToLibrary = (sp: SpellEntry) => {
    const { id: _id, prepared: _prep, linkedSource: _ls, source: _src, sourceLabel: _sl, ...rest } = sp;
    addLibraryEntry('spells', rest);
    toast.success(`Saved "${sp.name}" to Codex Library`);
  };

  const handleRemoveAllOrphaned = () => {
    const count = orphanedSpells.length;
    for (const sp of orphanedSpells) {
      removeSpell(c.id, sp.id);
    }
    toast.success(`Removed ${count} inaccessible spell(s) from your Grimoire`);
  };

  // ----- Spell Slot Manager Helpers -----
  const activeSlotLevels = useMemo(() => {
    const out: Array<{ level: number; max: number; used: number; remaining: number }> = [];
    d.spellSlots.forEach((max, idx) => {
      const lvl = idx + 1;
      if (max > 0) {
        const used = Math.min(max, Math.max(0, c.spellSlotsUsed?.[lvl] ?? 0));
        out.push({ level: lvl, max, used, remaining: Math.max(0, max - used) });
      }
    });
    return out;
  }, [d.spellSlots, c.spellSlotsUsed]);

  const totalStandardMax = activeSlotLevels.reduce((s, x) => s + x.max, 0);
  const totalStandardRemaining = activeSlotLevels.reduce((s, x) => s + x.remaining, 0);
  const pactMax = d.pactSlots?.count ?? 0;
  const pactLevel = d.pactSlots?.level ?? 1;
  const pactUsed = Math.min(pactMax, Math.max(0, c.pactSlotsUsed ?? 0));
  const pactRemaining = Math.max(0, pactMax - pactUsed);
  const anySlotExpended = totalStandardRemaining < totalStandardMax || pactRemaining < pactMax;
  const hasSlotOverrides =
    Boolean(c.spellSlotsMaxOverride && Object.keys(c.spellSlotsMaxOverride).length > 0) ||
    c.pactSlotsOverride !== undefined;

  const handleRestoreAllSlots = () => {
    updateCharacter(c.id, { spellSlotsUsed: {}, pactSlotsUsed: 0 });
    toast.success('All spell slots restored');
  };

  const handleSetMaxSlotOverride = (slotLevel: number, nextMax: number) => {
    const clamped = Math.max(0, Math.min(12, nextMax));
    const nextOverrides = { ...(c.spellSlotsMaxOverride ?? {}), [slotLevel]: clamped };
    updateCharacter(c.id, { spellSlotsMaxOverride: nextOverrides });
  };

  const handleSetPactOverride = (count: number, level: number) => {
    updateCharacter(c.id, {
      pactSlotsOverride: {
        count: Math.max(0, Math.min(8, count)),
        level: Math.max(1, Math.min(9, level)),
      },
    });
  };

  const handleResetSlotOverrides = () => {
    updateCharacter(c.id, {
      spellSlotsMaxOverride: undefined,
      pactSlotsOverride: undefined,
    });
    toast.success('Spell slots reset to automatic class progression');
  };

  const handleCastSpellWithSlot = (
    sp: SpellEntry,
    kind: 'standard' | 'pact',
    slotLevel: number,
  ) => {
    if (kind === 'pact') {
      if (pactRemaining <= 0) {
        toast.error('No Pact Magic slots remaining');
        return;
      }
      setPactSlotUsed(c.id, pactUsed + 1);
    } else {
      const slotInfo = activeSlotLevels.find((x) => x.level === slotLevel);
      if (!slotInfo || slotInfo.remaining <= 0) {
        toast.error(`No Level ${slotLevel} spell slots remaining`);
        return;
      }
      setSpellSlotUsed(c.id, slotLevel, slotInfo.used + 1);
    }

    if (sp.concentration) {
      updateCharacter(c.id, {
        concentration: { active: true, spellName: sp.name },
      });
      toast.success(`Cast ${sp.name} (${kind === 'pact' ? `Pact L${slotLevel}` : `Level ${slotLevel} slot`}) · Concentration active`);
    } else {
      toast.success(`Cast ${sp.name} (${kind === 'pact' ? `Pact L${slotLevel}` : `Level ${slotLevel} slot`})`);
    }
  };

  // ----- Free Cast Pools (from Feats, Subclasses, Class Features, Items, Invocations, or Custom Spell Free Uses) -----
  interface FreeUsePool {
    key: string;
    sourceName: string;
    atWill: boolean;
    max: number;
    used: number;
    remaining: number;
    reset?: ResetType;
    setUsed: (nextUsed: number) => void;
  }

  const evalCtx = useMemo(
    () => ({ pb: d.pb, level: c.level, abilities: d.effectiveAbilities }),
    [d.pb, c.level, d.effectiveAbilities],
  );

  const getSpellFreeUsePools = (sp: SpellEntry): FreeUsePool[] => {
    const pools: FreeUsePool[] = [];
    const seenKeys = new Set<string>();
    const spLower = sp.name.trim().toLowerCase();

    // 1. Collect all active grants from features/items that grant this spell with free uses
    for (const gs of d.grantedSpells) {
      if (!gs.grantUses?.formula || !gs.grantRef) continue;
      const matchesByGrantId =
        sp.linkedSource?.grantId === gs.grantRef.grantId &&
        sp.linkedSource?.id === gs.grantRef.sourceId;
      const matchesByName = gs.name.trim().toLowerCase() === spLower;
      if (!matchesByGrantId && !matchesByName) continue;

      const ref = gs.grantRef;
      const k = `grant:${ref.kind}:${ref.sourceId}:${ref.grantId}`;
      if (seenKeys.has(k)) continue;
      seenKeys.add(k);

      const atWill = isAtWillFormula(gs.grantUses.formula);
      const max = atWill ? 0 : evalFormula(gs.grantUses.formula, evalCtx);
      if (!atWill && max <= 0) continue;
      const used = Math.min(max, Math.max(0, gs.grantUses.used ?? 0));
      const remaining = atWill ? Infinity : Math.max(0, max - used);

      pools.push({
        key: k,
        sourceName: gs.grantedBy,
        atWill,
        max,
        used,
        remaining,
        reset: gs.grantUses.reset,
        setUsed: (next) => setGrantUsed(c.id, ref, Math.max(0, Math.min(max, next))),
      });
    }

    // 2. Also include direct custom freeUses configured on the spell entry itself
    if (sp.freeUses?.formula) {
      const atWill = isAtWillFormula(sp.freeUses.formula);
      const max = atWill ? 0 : evalFormula(sp.freeUses.formula, evalCtx);
      if (atWill || max > 0) {
        const used = Math.min(max, Math.max(0, sp.freeUses.used ?? 0));
        const remaining = atWill ? Infinity : Math.max(0, max - used);
        pools.push({
          key: `spell:${sp.id}`,
          sourceName: sp.sourceLabel || sp.linkedSource?.name || 'Free Cast',
          atWill,
          max,
          used,
          remaining,
          reset: sp.freeUses.reset,
          setUsed: (next) => setSpellFreeUsed(c.id, sp.id, Math.max(0, Math.min(max, next))),
        });
      }
    }

    return pools;
  };

  const handleCastSpellFree = (sp: SpellEntry, pool: FreeUsePool) => {
    if (!pool.atWill) {
      if (pool.remaining <= 0) {
        toast.error(`No free casts remaining from ${pool.sourceName}`);
        return;
      }
      pool.setUsed(pool.used + 1);
    }

    if (sp.concentration) {
      updateCharacter(c.id, {
        concentration: { active: true, spellName: sp.name },
      });
    }

    const concNote = sp.concentration ? ' · Concentration active' : '';
    if (pool.atWill) {
      toast.success(
        `Cast ${sp.name} for free (At-Will via ${pool.sourceName}) — No spell slot used${concNote}`,
      );
    } else {
      toast.success(
        `Cast ${sp.name} using Free Cast from ${pool.sourceName} (${pool.remaining - 1}/${pool.max} left) — No spell slot used${concNote}`,
      );
    }
  };

  // Renders explicit side-by-side "Cast Free" and "Slot" buttons so the player can always choose whether to use their free cast OR expend a spell slot
  const renderSpellCastControls = (
    sp: SpellEntry,
    isOrphaned: boolean,
    compact = false,
  ) => {
    if (isOrphaned) return null;
    const freePools = getSpellFreeUsePools(sp);
    const availFreePools = freePools.filter((p) => p.atWill || p.remaining > 0);
    const hasAtWill = availFreePools.some((p) => p.atWill);
    const totalLimitedMax = freePools.filter((p) => !p.atWill).reduce((s, p) => s + p.max, 0);
    const totalLimitedRem = freePools.filter((p) => !p.atWill).reduce((s, p) => s + p.remaining, 0);

    const castableStandard =
      sp.level > 0
        ? activeSlotLevels.filter((s) => s.level >= sp.level && s.remaining > 0)
        : [];
    const canCastPact = sp.level > 0 && pactMax > 0 && pactLevel >= sp.level && pactRemaining > 0;
    const totalSlotOptions = castableStandard.length + (canCastPact ? 1 : 0);

    const spellRes = findDerivedResource(d.specialResources, sp.resourceCost);
    const resCost = Math.max(1, sp.resourceCost?.amount ?? 1);

    if (freePools.length === 0 && sp.level === 0 && !spellRes) return null;

    const btnPad = compact ? 'px-1.5 py-0.5 text-[0.6rem]' : 'px-2 py-0.5 text-[0.64rem]';
    const hasFreeChoice = freePools.length > 0;

    return (
      <div
        className="flex items-center gap-1 flex-wrap"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 0. Custom / Class Resource Cost Button */}
        {spellRes && sp.resourceCost && (
          <button
            type="button"
            disabled={spellRes.remaining < resCost}
            onClick={(e) => {
              e.stopPropagation();
              setSpecialResourceUsed(
                c.id,
                { kind: spellRes.kind, id: spellRes.id },
                Math.min(spellRes.max, spellRes.used + resCost),
              );
              toast.success(
                `Cast ${sp.name} (−${resCost} ${spellRes.name}, ${Math.max(0, spellRes.remaining - resCost)}/${spellRes.max} left)`,
              );
            }}
            className={cn(
              'rounded border border-oxblood/50 bg-oxblood/15 font-semibold uppercase tracking-wider text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40 transition-colors',
              btnPad,
            )}
            title={`Cast ${sp.name} by spending ${resCost} ${spellRes.name}`}
          >
            −{resCost} {spellRes.name} ({spellRes.remaining}/{spellRes.max})
          </button>
        )}

        {/* 1. Explicit Free Cast Button (Never touches spell slots) */}
        {freePools.length > 0 && (
          availFreePools.length === 0 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const firstExpended = freePools.find((p) => !p.atWill && p.used > 0);
                if (firstExpended) {
                  firstExpended.setUsed(firstExpended.used - 1);
                  toast.success(`Restored 1 free cast of ${sp.name} (${firstExpended.sourceName})`);
                }
              }}
              className={cn(
                'rounded border border-ink/25 bg-parchment-dark/25 font-semibold uppercase tracking-wider text-ink-faded hover:text-ink hover:bg-secondary transition-colors',
                btnPad,
              )}
              title={`All free casts expended (0/${totalLimitedMax}). Click to restore 1 free cast, or use a Spell Slot instead.`}
            >
              Free 0/{totalLimitedMax} ↺
            </button>
          ) : availFreePools.length === 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCastSpellFree(sp, availFreePools[0]);
              }}
              className={cn(
                'rounded border border-forest/60 bg-forest/15 font-semibold uppercase tracking-wider text-forest hover:bg-forest hover:text-primary-foreground transition-colors',
                btnPad,
              )}
              title={`Cast ${sp.name} for FREE via ${availFreePools[0].sourceName} without expending a spell slot`}
            >
              ✦ Free {availFreePools[0].atWill ? '(At-Will)' : `(${availFreePools[0].remaining}/${availFreePools[0].max})`}
            </button>
          ) : (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className={cn(
                    'rounded border border-forest/60 bg-forest/15 font-semibold uppercase tracking-wider text-forest hover:bg-forest hover:text-primary-foreground transition-colors',
                    btnPad,
                  )}
                  title={`Choose which free-cast source to use for ${sp.name}`}
                >
                  ✦ Free {hasAtWill ? '(At-Will)' : `(${totalLimitedRem}/${totalLimitedMax})`} ▾
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-60 parchment-card p-2 space-y-1 z-50"
                align="end"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-[0.62rem] uppercase tracking-wider text-forest font-semibold px-1">
                  Cast {sp.name} Free (No Slot)
                </div>
                {freePools.map((pool) => (
                  <button
                    key={pool.key}
                    type="button"
                    disabled={!pool.atWill && pool.remaining <= 0}
                    onClick={() => handleCastSpellFree(sp, pool)}
                    className="w-full rounded-sm px-2 py-1 text-left text-xs hover:bg-secondary disabled:opacity-40 flex items-center justify-between text-ink"
                  >
                    <span className="truncate font-medium">{pool.sourceName}</span>
                    <span className="text-[0.65rem] text-forest font-semibold ml-2 flex-shrink-0">
                      {pool.atWill ? 'At-Will' : `${pool.remaining}/${pool.max} left`}
                    </span>
                  </button>
                ))}
              </PopoverContent>
            </Popover>
          )
        )}

        {/* 2. Explicit Spell Slot Button (So the player can always choose to spend a slot / upcast instead of using their free cast!) */}
        {sp.level > 0 && (() => {
          if (totalSlotOptions === 0) {
            if (hasFreeChoice) return null;
            return (
              <span
                className={cn(
                  'rounded border border-ink/20 uppercase tracking-wider text-ink-faded opacity-60',
                  btnPad,
                )}
                title="No available spell slots of this level or higher"
              >
                No Slots
              </span>
            );
          }

          if (totalSlotOptions === 1) {
            const onlyPact = canCastPact && castableStandard.length === 0;
            const targetLvl = onlyPact ? pactLevel : castableStandard[0].level;
            const slotLabel = onlyPact ? `P${targetLvl}` : `L${targetLvl}`;
            return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCastSpellWithSlot(sp, onlyPact ? 'pact' : 'standard', targetLvl);
                }}
                className={cn(
                  'rounded border border-oxblood/50 bg-oxblood/10 font-semibold uppercase tracking-wider text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground transition-colors',
                  btnPad,
                )}
                title={
                  hasFreeChoice
                    ? `Expend 1 ${onlyPact ? `Pact (L${targetLvl})` : `Level ${targetLvl}`} spell slot instead of using your Free Cast`
                    : `Expend 1 ${onlyPact ? `Pact (L${targetLvl})` : `Level ${targetLvl}`} spell slot to cast ${sp.name}`
                }
              >
                {hasFreeChoice ? `Slot ${slotLabel}` : `Cast ${slotLabel}`}
              </button>
            );
          }

          return (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className={cn(
                    'rounded border border-oxblood/50 bg-oxblood/10 font-semibold uppercase tracking-wider text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground transition-colors',
                    btnPad,
                  )}
                  title={
                    hasFreeChoice
                      ? `Cast ${sp.name} with a spell slot (save your free cast or upcast)`
                      : `Cast ${sp.name} using a spell slot`
                  }
                >
                  {hasFreeChoice ? 'Slot ▾' : 'Cast ▾'}
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-56 parchment-card p-2 space-y-1 z-50"
                align="end"
                onClick={(e) => e.stopPropagation()}
              >
                {availFreePools.length > 0 && (
                  <div className="pb-1 mb-1 border-b border-ink/15 space-y-1">
                    <div className="text-[0.6rem] uppercase tracking-wider text-forest font-semibold px-1">
                      Free Cast (0 Slots)
                    </div>
                    {availFreePools.map((pool) => (
                      <button
                        key={pool.key}
                        type="button"
                        onClick={() => handleCastSpellFree(sp, pool)}
                        className="w-full rounded-sm px-2 py-1 text-left text-xs bg-forest/10 hover:bg-forest/20 flex items-center justify-between text-forest font-medium"
                      >
                        <span className="truncate">✦ {pool.sourceName}</span>
                        <span className="text-[0.65rem] ml-2 flex-shrink-0">
                          {pool.atWill ? 'At-Will' : `${pool.remaining}/${pool.max}`}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded px-1">
                  {hasFreeChoice ? `Expend Spell Slot (Keep Free Cast)` : `Expend Slot for ${sp.name}`}
                </div>
                {castableStandard.map((s) => (
                  <button
                    key={s.level}
                    type="button"
                    onClick={() => handleCastSpellWithSlot(sp, 'standard', s.level)}
                    className="w-full rounded-sm px-2 py-1 text-left text-xs hover:bg-secondary flex items-center justify-between text-ink"
                  >
                    <span>
                      Level {s.level} {s.level > sp.level ? '(Upcast)' : ''}
                    </span>
                    <span className="text-[0.65rem] text-ink-faded">
                      {s.remaining}/{s.max}
                    </span>
                  </button>
                ))}
                {canCastPact && (
                  <button
                    type="button"
                    onClick={() => handleCastSpellWithSlot(sp, 'pact', pactLevel)}
                    className="w-full rounded-sm px-2 py-1 text-left text-xs hover:bg-secondary flex items-center justify-between text-royal font-medium"
                  >
                    <span>Pact Slot (L{pactLevel})</span>
                    <span className="text-[0.65rem]">
                      {pactRemaining}/{pactMax}
                    </span>
                  </button>
                )}
              </PopoverContent>
            </Popover>
          );
        })()}
      </div>
    );
  };

  // Renders the dedicated Free Cast tracker box inside the spell card / expanded drawer
  const renderSpellFreeUseBar = (sp: SpellEntry, isOrphaned: boolean) => {
    if (isOrphaned) return null;
    const freePools = getSpellFreeUsePools(sp);
    if (freePools.length === 0) return null;

    return (
      <div className="mt-1.5 rounded-sm border border-forest/40 bg-forest/5 px-2.5 py-1.5 space-y-1.5">
        {freePools.map((pool) => (
          <div
            key={pool.key}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="text-[0.65rem] font-display uppercase tracking-wider text-forest font-semibold">
                ✦ Free Cast ({pool.sourceName})
              </span>
              {pool.atWill ? (
                <span className="rounded-sm bg-forest/15 border border-forest/40 px-1.5 py-0.2 text-[0.6rem] uppercase tracking-wider font-semibold text-forest">
                  At-Will · No Slot
                </span>
              ) : (
                <>
                  <span
                    className={cn(
                      'text-[0.68rem] font-semibold',
                      pool.remaining > 0 ? 'text-forest' : 'text-ink-faded',
                    )}
                  >
                    {pool.remaining}/{pool.max} left
                  </span>
                  {pool.reset && pool.reset !== 'none' && (
                    <span className="text-[0.6rem] uppercase tracking-wider text-ink-faded">
                      · {pool.reset} rest
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!pool.atWill && (
                <Pips
                  total={pool.max}
                  used={pool.used}
                  onChange={(u) => pool.setUsed(u)}
                />
              )}
              <button
                type="button"
                disabled={!pool.atWill && pool.remaining <= 0}
                onClick={() => handleCastSpellFree(sp, pool)}
                className="rounded border border-forest/50 bg-forest text-primary-foreground hover:opacity-90 disabled:opacity-40 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider transition-opacity"
                title={`Cast ${sp.name} using ${pool.sourceName} (0 spell slots expended)`}
              >
                Use Free
              </button>
              {!pool.atWill && pool.used > 0 && (
                <button
                  type="button"
                  onClick={() => pool.setUsed(pool.used - 1)}
                  className="rounded border border-ink/30 bg-parchment px-1.5 py-0.5 text-[0.6rem] text-ink hover:bg-secondary"
                  title="Restore 1 free cast"
                >
                  +1
                </button>
              )}
            </div>
          </div>
        ))}
        {sp.level > 0 && (
          <div className="text-[0.64rem] italic text-ink-faded">
            You can cast this using <strong className="text-forest not-italic">Free</strong> (no slot) or <strong className="text-oxblood-deep not-italic">Slot</strong> (save your free cast / upcast).
          </div>
        )}
      </div>
    );
  };

  return (
    <PopoverTriggerModeProvider mode="click">
    <div className="space-y-3">
      <div className="flex flex-col gap-3" {...sectionOrder.containerDragProps}>
      {/* Top Spellcasting Stats Bar */}
      {!isHidden('stats') && (
      <section
        {...sectionOrder.getItemDragProps('stats')}
        style={{ order: sectionOrder.orderedIds.indexOf('stats') }}
        className={cn(
          'parchment-panel rounded-md p-3 transition-all',
          sectionOrder.draggedId === 'stats' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
        )}
      >
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-1">
            {sheetEditMode && (<span
              onMouseDown={() => sectionOrder.armDrag('stats')}
              className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
              title="Drag to reorder section"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </span>)}
            <HidePanelButton label="Spellcasting Stats Bar" onHide={() => hidePanel('stats')} />
          </div>
          <div className="grid gap-2 sm:grid-cols-6">
          <div>
            <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Spell Ability</div>
            <select
              value={spellAbility}
              onChange={(e) => setSpellAbility(e.target.value as AbilityKey)}
              className="mt-1 w-full rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 font-display text-ink"
            >
              {ABILITY_KEYS.map((k) => <option key={k} value={k}>{k.toUpperCase()}</option>)}
            </select>
          </div>
          <div className="stat-block rounded-sm p-1.5 text-center">
            <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Spell Save DC</div>
            <div className="font-display text-xl text-ink leading-tight">{dc}</div>
          </div>
          <div className="stat-block rounded-sm p-1.5 text-center">
            <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Spell Attack</div>
            <div className="font-display text-xl text-ink leading-tight">+{atk}</div>
          </div>
          <div className="stat-block rounded-sm p-1.5 text-center">
            <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Cantrip Tier</div>
            <div className="font-display text-xl text-ink leading-tight">L{d.cantripTier}</div>
          </div>
          <div className="stat-block rounded-sm p-1.5 text-center" title="Class Cantrips known (extra cantrips are allowed)">
            <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Class Cantrips</div>
            <div className={cn('font-display text-xl leading-tight', cantripsOver ? 'text-amber-700' : 'text-ink')}>
              {classCantripCount}{cantripsMax !== null ? ` / ${cantripsMax}` : ''}
            </div>
          </div>
          <div className="stat-block rounded-sm p-1.5 text-center" title="Class Prepared L1+ Spells (extra spells are allowed)">
            <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">Class Prepared</div>
            <div className={cn('font-display text-xl leading-tight', preparedOver ? 'text-amber-700' : 'text-ink')}>
              {preparedCount}{preparedMax !== null ? ` / ${preparedMax}` : ''}
            </div>
          </div>
          </div>
        </div>
      </section>
      )}

      {/* Spell Slot Manager */}
      {!isHidden('slots') && (
      <section
        {...sectionOrder.getItemDragProps('slots')}
        style={{ order: sectionOrder.orderedIds.indexOf('slots') }}
        className={cn(
          'parchment-panel rounded-md p-3 transition-all',
          sectionOrder.draggedId === 'slots' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
        )}
      >
        <div className="relative z-10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {sheetEditMode && (<span
                onMouseDown={() => sectionOrder.armDrag('slots')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                title="Drag to reorder section"
              >
                <GripVertical className="h-4 w-4" />
              </span>)}
              <button
                type="button"
                onClick={() => setShowSlotManager((v) => !v)}
                className="flex items-center gap-2 text-left"
              >
              <Wand2 className="h-4 w-4 text-oxblood-deep" />
              <h3 className="font-display text-sm sm:text-base text-oxblood-deep">
                Spell Slot Manager
              </h3>
              {totalStandardMax > 0 && (
                <span
                  className={cn(
                    'rounded-sm border px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider',
                    totalStandardRemaining > 0
                      ? 'border-oxblood/40 bg-oxblood/10 text-oxblood-deep'
                      : 'border-ink/30 bg-parchment-dark/40 text-ink-faded',
                  )}
                >
                  {totalStandardRemaining} / {totalStandardMax} Slots Available
                </span>
              )}
              {pactMax > 0 && (
                <span
                  className={cn(
                    'rounded-sm border px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider',
                    pactRemaining > 0
                      ? 'border-royal/40 bg-royal/10 text-royal'
                      : 'border-ink/30 bg-parchment-dark/40 text-ink-faded',
                  )}
                >
                  {pactRemaining} / {pactMax} Pact (L{pactLevel})
                </span>
              )}
              {hasSlotOverrides && (
                <span className="rounded-sm border border-gold/60 bg-gold/15 px-1.5 py-0.5 text-[0.62rem] uppercase tracking-wider text-ink">
                  Custom Max
                </span>
              )}
              {showSlotManager ? (
                <ChevronUp className="h-4 w-4 text-ink-faded" />
              ) : (
                <ChevronDown className="h-4 w-4 text-ink-faded" />
              )}
            </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <HidePanelButton label="Spell Slot Manager" onHide={() => hidePanel('slots')} />
              {pactMax > 0 && pactUsed > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPactSlotUsed(c.id, 0);
                    toast.success('Pact Magic slots restored');
                  }}
                  className="h-7 px-2 text-xs border-royal/50 text-royal hover:bg-royal/10"
                >
                  <RotateCcw className="mr-1 h-3 w-3" /> Restore Pact
                </Button>
              )}
              {anySlotExpended && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRestoreAllSlots}
                  className="h-7 px-2 text-xs border-forest/50 text-forest hover:bg-forest/10"
                >
                  <RotateCcw className="mr-1 h-3 w-3" /> Restore All Slots
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant={editingMaxSlots ? 'default' : 'outline'}
                onClick={() => {
                  setShowSlotManager(true);
                  setEditingMaxSlots((v) => !v);
                }}
                className={cn(
                  'h-7 px-2 text-xs',
                  editingMaxSlots
                    ? 'bg-oxblood text-primary-foreground'
                    : 'border-ink/40 bg-parchment-light hover:bg-secondary',
                )}
              >
                <SlidersHorizontal className="mr-1 h-3 w-3" /> Customize Max Slots
              </Button>
            </div>
          </div>

          {showSlotManager && (
            <div className="space-y-2.5 pt-1">
              {/* Custom Max Slots Editor */}
              {editingMaxSlots && (
                <div className="rounded-sm border border-oxblood/40 bg-parchment-light p-2.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-display text-oxblood-deep">
                        Customize Maximum Spell Slots (Levels 1–9 &amp; Pact Magic)
                      </div>
                      <p className="text-[0.68rem] text-ink-faded">
                        Adjust your max slots for multiclassing, magic items, Sorcery Point font conversions, or DM boons.
                      </p>
                    </div>
                    {hasSlotOverrides && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleResetSlotOverrides}
                        className="h-7 px-2 text-xs border-destructive/50 text-destructive hover:bg-destructive/10"
                      >
                        Reset to Class Defaults
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                      const curMax = d.spellSlots[lvl - 1] ?? 0;
                      return (
                        <div key={lvl} className="stat-block rounded-sm p-1.5 text-center space-y-1">
                          <div className="text-[0.65rem] font-display text-oxblood-deep">Level {lvl}</div>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSetMaxSlotOverride(lvl, curMax - 1)}
                              className="rounded border border-ink/30 p-0.5 hover:bg-secondary"
                              title={`Decrease Level ${lvl} max slots`}
                            >
                              <Minus className="h-2.5 w-2.5" />
                            </button>
                            <span className="w-5 text-center font-display text-sm text-ink">{curMax}</span>
                            <button
                              type="button"
                              onClick={() => handleSetMaxSlotOverride(lvl, curMax + 1)}
                              className="rounded border border-ink/30 p-0.5 hover:bg-secondary"
                              title={`Increase Level ${lvl} max slots`}
                            >
                              <Plus className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-ink/15 text-xs">
                    <span className="font-display text-royal">Pact Magic Slots:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[0.68rem] text-ink-faded">Count:</span>
                      <button
                        type="button"
                        onClick={() => handleSetPactOverride(pactMax - 1, pactLevel)}
                        className="rounded border border-ink/30 p-0.5 hover:bg-secondary"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-display text-sm text-ink">{pactMax}</span>
                      <button
                        type="button"
                        onClick={() => handleSetPactOverride(pactMax + 1, pactLevel)}
                        className="rounded border border-ink/30 p-0.5 hover:bg-secondary"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[0.68rem] text-ink-faded">Slot Level:</span>
                      <select
                        value={pactLevel}
                        onChange={(e) => handleSetPactOverride(pactMax, Number(e.target.value))}
                        className="h-7 rounded-sm border border-ink/40 bg-parchment px-1.5 text-xs text-ink"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                          <option key={lvl} value={lvl}>Level {lvl}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Active Slot Level Cards */}
              {activeSlotLevels.length === 0 && pactMax === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-dashed border-ink/25 p-2.5 text-xs text-ink-faded">
                  <span>
                    No spell slots active for your current class/level. Need slots from a feat, item, or homebrew feature?
                  </span>
                  {!editingMaxSlots && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingMaxSlots(true)}
                      className="h-7 px-2 text-xs border-ink/40 bg-parchment-light"
                    >
                      <Plus className="mr-1 h-3 w-3" /> Add Custom Spell Slots
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                  {activeSlotLevels.map(({ level: lvl, max, used, remaining }) => (
                    <div
                      key={`slot-${lvl}`}
                      className={cn(
                        'stat-block rounded-sm p-2.5 flex flex-col justify-between gap-2 transition-colors',
                        remaining === 0 && 'opacity-70 bg-parchment-dark/25',
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-sm text-oxblood-deep">Level {lvl}</span>
                        <span
                          className={cn(
                            'text-[0.68rem] font-semibold',
                            remaining > 0 ? 'text-ink' : 'text-ink-faded',
                          )}
                        >
                          {remaining} / {max} left
                        </span>
                      </div>

                      <Pips
                        total={max}
                        used={used}
                        shape="square"
                        onChange={(u) => setSpellSlotUsed(c.id, lvl, u)}
                      />

                      <div className="flex items-center gap-1 pt-0.5">
                        <Button
                          type="button"
                          size="sm"
                          disabled={remaining <= 0}
                          onClick={() => setSpellSlotUsed(c.id, lvl, used + 1)}
                          className="h-6 flex-1 px-2 text-[0.68rem] bg-oxblood text-primary-foreground hover:bg-oxblood-deep disabled:opacity-40"
                        >
                          Cast (−1)
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={used <= 0}
                          onClick={() => setSpellSlotUsed(c.id, lvl, used - 1)}
                          className="h-6 px-2 text-[0.68rem] border-ink/40 bg-parchment-light hover:bg-secondary disabled:opacity-40"
                          title="Restore 1 slot"
                        >
                          +1
                        </Button>
                      </div>
                    </div>
                  ))}

                  {pactMax > 0 && (
                    <div
                      className={cn(
                        'stat-block rounded-sm p-2.5 flex flex-col justify-between gap-2 border-royal/50 bg-royal/5',
                        pactRemaining === 0 && 'opacity-70',
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-sm text-royal">
                          Pact Magic · L{pactLevel}
                        </span>
                        <span className="text-[0.68rem] font-semibold text-ink">
                          {pactRemaining} / {pactMax} left
                        </span>
                      </div>

                      <Pips
                        total={pactMax}
                        used={pactUsed}
                        shape="square"
                        onChange={(u) => setPactSlotUsed(c.id, u)}
                      />

                      <div className="flex items-center gap-1 pt-0.5">
                        <Button
                          type="button"
                          size="sm"
                          disabled={pactRemaining <= 0}
                          onClick={() => setPactSlotUsed(c.id, pactUsed + 1)}
                          className="h-6 flex-1 px-2 text-[0.68rem] bg-royal text-primary-foreground hover:opacity-90 disabled:opacity-40"
                        >
                          Cast Pact (−1)
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={pactUsed <= 0}
                          onClick={() => setPactSlotUsed(c.id, pactUsed - 1)}
                          className="h-6 px-2 text-[0.68rem] border-royal/40 bg-parchment-light hover:bg-secondary disabled:opacity-40"
                          title="Restore 1 Pact slot"
                        >
                          +1
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      )}

      {/* Alert Banner when Orphaned / Lost-Source Spells exist */}
      {orphanedSpells.length > 0 && (
        <section className="rounded-md border-2 border-destructive bg-destructive/10 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <div className="text-xs sm:text-sm">
              <strong>{orphanedSpells.length} spell{orphanedSpells.length > 1 ? 's are' : ' is'} marked inaccessible (red)</strong> because the granting item, feat, or class was lost, unequipped, or switched. They were not removed automatically.
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={handleRemoveAllOrphaned}
            className="h-8 text-xs"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Remove All Lost Spells ({orphanedSpells.length})
          </Button>
        </section>
      )}

      {/* Spells Left to Choose & Sources Guidance Panel */}
      {!isHidden('allocations') && (
      <section
        {...sectionOrder.getItemDragProps('allocations')}
        style={{ order: sectionOrder.orderedIds.indexOf('allocations') }}
        className={cn(
          'parchment-panel rounded-md p-3 transition-all',
          sectionOrder.draggedId === 'allocations' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
        )}
      >
        <div className="relative z-10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {sheetEditMode && (<span
                onMouseDown={() => sectionOrder.armDrag('allocations')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                title="Drag to reorder section"
              >
                <GripVertical className="h-4 w-4" />
              </span>)}
              <button
                type="button"
                onClick={() => setShowAllocations((v) => !v)}
                className="flex items-center gap-2 text-left"
              >
              <Sparkles className="h-4 w-4 text-oxblood-deep" />
              <h3 className="font-display text-sm sm:text-base text-oxblood-deep">
                Spell Choices &amp; Sources
              </h3>
              {totalRemainingToChoose > 0 ? (
                <span className="rounded-sm bg-oxblood px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider text-primary-foreground">
                  {totalRemainingToChoose} Left to Choose
                </span>
              ) : (
                <span className="rounded-sm border border-forest/50 bg-forest/10 px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider text-forest inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> All Quotas Filled
                </span>
              )}
              {showAllocations ? (
                <ChevronUp className="h-4 w-4 text-ink-faded" />
              ) : (
                <ChevronDown className="h-4 w-4 text-ink-faded" />
              )}
            </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[0.68rem] italic text-ink-faded hidden sm:inline">
                Advisory only — you can always add extra or off-list spells freely.
              </span>
              <HidePanelButton label="Spell Choices & Sources" onHide={() => hidePanel('allocations')} />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowAllocations(true);
                  setShowAddRuleForm((v) => !v);
                }}
                className="h-7 px-2 text-xs border-ink/40 bg-parchment-light hover:bg-secondary"
              >
                <Plus className="mr-1 h-3 w-3" /> Add Feat/Item Spell Choice Rule
              </Button>
            </div>
          </div>

          {showAllocations && (
            <div className="space-y-2 pt-1">
              {/* Optional quick-builder to attach a spell-choice rule (by class list or magic school) to any feat/feature/item */}
              {showAddRuleForm && (
                <div className="rounded-sm border border-oxblood/40 bg-parchment-light p-2.5 space-y-2">
                  <div className="text-xs font-display text-oxblood-deep">
                    Add Spell Choice Quota to a Feat, Feature, or Item (e.g. Choose from a Class List or School of Magic)
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <label className="text-[0.68rem] text-ink-faded">
                      Granting Source
                      <select
                        value={ruleTargetKey || (c.features[0] ? `feature:${c.features[0].id}` : '')}
                        onChange={(e) => setRuleTargetKey(e.target.value)}
                        className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment px-2 text-xs text-ink"
                      >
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
                      </select>
                    </label>
                    <label className="text-[0.68rem] text-ink-faded">
                      Spell Level
                      <select
                        value={ruleLevel}
                        onChange={(e) => setRuleLevel(Number(e.target.value))}
                        className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment px-2 text-xs text-ink"
                      >
                        <option value={0}>Cantrip (Level 0)</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                          <option key={lvl} value={lvl}>Level {lvl}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-[0.68rem] text-ink-faded">
                      How Many Spells to Choose
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        value={ruleCount}
                        onChange={(e) => setRuleCount(Math.max(1, parseInt(e.target.value || '1', 10)))}
                        className="mt-0.5 h-8 text-xs bg-parchment"
                      />
                    </label>
                    <label className="text-[0.68rem] text-ink-faded">
                      Free Casts (Without a Spell Slot)
                      <select
                        value={ruleFreePreset}
                        onChange={(e) => setRuleFreePreset(e.target.value as any)}
                        className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment px-2 text-xs text-ink"
                      >
                        <option value="none">None (Spell Slots Only)</option>
                        <option value="1-long">1 Free Cast / Long Rest (e.g. Fey Touched, Magic Initiate)</option>
                        <option value="1-short">1 Free Cast / Short Rest</option>
                        <option value="pb-long">PB Free Casts / Long Rest</option>
                        <option value="at-will">At-Will (Unlimited Free Casts)</option>
                      </select>
                    </label>
                  </div>

                  <div>
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded mb-1">
                      Restrict to Class Spell List(s) (leave unselected for any class):
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {libraryClasses.map((cl) => {
                        const active = ruleClasses.includes(cl.name);
                        return (
                          <button
                            key={cl.id}
                            type="button"
                            onClick={() =>
                              setRuleClasses((prev) =>
                                active ? prev.filter((x) => x !== cl.name) : [...prev, cl.name],
                              )
                            }
                            className={cn(
                              'rounded-sm border px-2 py-0.5 text-[0.68rem] transition-colors',
                              active
                                ? 'border-oxblood bg-oxblood/15 text-oxblood-deep font-semibold'
                                : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
                            )}
                          >
                            {cl.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded mb-1">
                      Restrict to Magic School(s) (e.g. Enchantment + Illusion; leave unselected for any school):
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {SPELL_SCHOOLS.map((sch) => {
                        const active = ruleSchools.includes(sch);
                        return (
                          <button
                            key={sch}
                            type="button"
                            onClick={() =>
                              setRuleSchools((prev) =>
                                active ? prev.filter((x) => x !== sch) : [...prev, sch],
                              )
                            }
                            className={cn(
                              'rounded-sm border px-2 py-0.5 text-[0.68rem] transition-colors',
                              active
                                ? 'border-royal bg-royal/15 text-royal font-semibold'
                                : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
                            )}
                          >
                            {sch}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowAddRuleForm(false)}
                      className="h-7 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddSpellChoiceRuleToSource}
                      className="h-7 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                    >
                      Add Spell Choice Slot(s)
                    </Button>
                  </div>
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                {/* 1. UNIFIED CLASS SPELLCASTING CARD */}
                {((cantripsMax !== null && cantripsMax > 0) ||
                  (preparedMax !== null && preparedMax > 0)) && (
                  <div
                    className={cn(
                      'rounded-sm border p-3.5 space-y-2.5 flex flex-col justify-between',
                      cantripsRemaining + preparedRemaining > 0
                        ? 'border-oxblood/60 bg-oxblood/5'
                        : 'border-ink/25 bg-parchment-light',
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <SourceTag source="class" label={cls?.name ?? 'Class'} />
                          <span className="font-display text-base text-ink">
                            {cls?.name ?? 'Class'} Spellcasting
                          </span>
                        </div>
                        {cantripsRemaining + preparedRemaining > 0 ? (
                          <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-2 py-0.5 text-xs font-semibold text-oxblood-deep">
                            {cantripsRemaining + preparedRemaining} left to choose
                          </span>
                        ) : (
                          <span className="rounded-sm bg-forest/15 border border-forest/40 px-2 py-0.5 text-xs font-semibold text-forest">
                            All quotas filled
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-ink-faded">
                        Source list: <strong className="text-ink">{classSpellListName} spell list</strong>
                      </div>

                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {cantripsMax !== null && cantripsMax > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPickerTarget({ mode: 'class', initialTab: 'cantrips' })
                            }
                            className={cn(
                              'rounded-sm border p-2 text-left transition-colors flex items-center justify-between gap-2',
                              cantripsRemaining > 0
                                ? 'border-oxblood/50 bg-parchment hover:bg-oxblood/10'
                                : 'border-ink/20 bg-parchment/80 hover:bg-secondary',
                            )}
                          >
                            <div>
                              <div className="text-[0.68rem] uppercase tracking-wider text-ink-faded">
                                Cantrips (L0)
                              </div>
                              <div className="font-display text-sm text-ink">
                                {classCantripCount} / {cantripsMax} chosen
                                {cantripsOver && (
                                  <span className="ml-1 text-xs text-amber-800">
                                    (+{classCantripCount - cantripsMax} extra)
                                  </span>
                                )}
                              </div>
                            </div>
                            <span
                              className={cn(
                                'rounded-sm px-2 py-0.5 text-[0.68rem] font-semibold',
                                cantripsRemaining > 0
                                  ? 'bg-oxblood text-primary-foreground'
                                  : 'border border-ink/30 bg-parchment-light text-ink',
                              )}
                            >
                              {cantripsRemaining > 0 ? `Pick (${cantripsRemaining})` : 'Browse'}
                            </span>
                          </button>
                        )}

                        {preparedMax !== null && preparedMax > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPickerTarget({ mode: 'class', initialTab: 'leveled' })
                            }
                            className={cn(
                              'rounded-sm border p-2 text-left transition-colors flex items-center justify-between gap-2',
                              preparedRemaining > 0
                                ? 'border-oxblood/50 bg-parchment hover:bg-oxblood/10'
                                : 'border-ink/20 bg-parchment/80 hover:bg-secondary',
                            )}
                          >
                            <div>
                              <div className="text-[0.68rem] uppercase tracking-wider text-ink-faded">
                                Spells (L1–L{maxSlotLevel})
                              </div>
                              <div className="font-display text-sm text-ink">
                                {preparedCount} / {preparedMax} chosen
                                {preparedOver && (
                                  <span className="ml-1 text-xs text-amber-800">
                                    (+{preparedCount - preparedMax} extra)
                                  </span>
                                )}
                              </div>
                            </div>
                            <span
                              className={cn(
                                'rounded-sm px-2 py-0.5 text-[0.68rem] font-semibold',
                                preparedRemaining > 0
                                  ? 'bg-oxblood text-primary-foreground'
                                  : 'border border-ink/30 bg-parchment-light text-ink',
                              )}
                            >
                              {preparedRemaining > 0 ? `Pick (${preparedRemaining})` : 'Browse'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. GROUPED FEAT / FEATURE / BACKGROUND / SPECIES / ITEM SPELL SOURCES (1 Single Card per Source!) */}
                {groupedSpellSources.map((grp) => {
                  const unchosenInGroup = grp.choiceSlots.filter((s) => !s.chosenSpell).length;
                  const chosenInGroup = grp.choiceSlots.length - unchosenInGroup;
                  const totalGrantedCount = grp.fixedSpells.length + grp.choiceSlots.length;
                  const grpHover = resolveGrantSourceHoverInfo({
                    character: c,
                    library,
                    sourceKind: grp.sourceKind,
                    sourceId: grp.sourceId,
                    sourceName: grp.sourceName,
                    grantId: grp.fixedSpells[0]?.grantId ?? grp.choiceSlots[0]?.grant.id,
                    entryName:
                      grp.fixedSpells[0]?.spell?.name ??
                      grp.choiceSlots[0]?.chosenSpell?.name ??
                      grp.sourceName,
                    entryKind: 'spell',
                  });

                  return (
                    <div
                      key={grp.key}
                      className={cn(
                        'rounded-sm border p-3 flex items-center justify-between gap-3',
                        unchosenInGroup > 0
                          ? 'border-oxblood/60 bg-oxblood/5'
                          : 'border-ink/25 bg-parchment-light',
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {/* Top row: SourceTag + Single Counter Badge */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {grpHover ? (
                            <FloatingEntryPopover
                              entry={{
                                id: `grp-src-${grp.key}`,
                                name: grpHover.popoverTitle,
                                subtitle: grpHover.popoverSubtitle,
                                description: grpHover.popoverDescription,
                              }}
                            >
                              <span className="cursor-help inline-flex items-center">
                                <SourceTag
                                  source={grp.sourceType}
                                  label={
                                    grpHover.subFeatureTitle &&
                                    grpHover.subFeatureTitle.toLowerCase() !==
                                      grp.sourceName.toLowerCase()
                                      ? `${grp.sourceName} · ${grpHover.subFeatureTitle}`
                                      : grp.sourceName
                                  }
                                />
                              </span>
                            </FloatingEntryPopover>
                          ) : (
                            <SourceTag source={grp.sourceType} label={grp.sourceName} />
                          )}
                          {grp.choiceSlots.length > 0 ? (
                            unchosenInGroup > 0 ? (
                              <span className="rounded-sm bg-oxblood/15 border border-oxblood/40 px-2 py-0.5 text-[0.68rem] font-semibold text-oxblood-deep">
                                {unchosenInGroup} left to choose ({chosenInGroup} / {grp.choiceSlots.length} chosen)
                              </span>
                            ) : (
                              <span className="rounded-sm bg-forest/15 border border-forest/40 px-2 py-0.5 text-[0.68rem] font-semibold text-forest">
                                {chosenInGroup} / {grp.choiceSlots.length} chosen
                              </span>
                            )
                          ) : (
                            <span className="rounded-sm bg-forest/15 border border-forest/40 px-2 py-0.5 text-[0.68rem] font-semibold text-forest">
                              {totalGrantedCount} Granted
                            </span>
                          )}
                        </div>

                        {/* Combined Allowed Summary Line (e.g. "2× (Cantrip · Cleric spell list) + Level 1 · Cleric spell list") */}
                        {grp.quotaSummary && (
                          <div className="text-xs text-ink-faded">
                            Allowed: <strong className="text-ink">{grp.quotaSummary}</strong>
                          </div>
                        )}

                        {/* Compact Horizontal Pills for Granted & Choice Slots */}
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {grp.fixedSpells.map((fs) => {
                            const isAtWill = isAtWillFormula(fs.uses?.formula);
                            const maxUses =
                              !isAtWill && fs.uses?.formula
                                ? evalFormula(fs.uses.formula, { pb: d.pb, level: c.level, abilities: c.abilities })
                                : 0;
                            const remUses = Math.max(0, maxUses - Math.min(maxUses, fs.uses?.used ?? 0));
                            return (
                              <span
                                key={fs.grantId}
                                className="inline-flex items-center gap-1 rounded-sm border border-forest/40 bg-forest/10 px-2 py-0.5 text-xs font-medium text-forest"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                <span>{fs.spell?.name ?? 'Granted Spell'}</span>
                                {isAtWill ? (
                                  <span className="ml-0.5 rounded-sm bg-forest/20 px-1 py-0.2 text-[0.6rem] uppercase tracking-wider font-semibold">
                                    Free: At-Will
                                  </span>
                                ) : maxUses > 0 ? (
                                  <span className="ml-0.5 rounded-sm bg-forest/20 px-1 py-0.2 text-[0.6rem] uppercase tracking-wider font-semibold">
                                    Free {remUses}/{maxUses}
                                  </span>
                                ) : null}
                              </span>
                            );
                          })}

                          {grp.choiceSlots.map((slot) => {
                            const isAtWill = isAtWillFormula(slot.grant.uses?.formula);
                            const maxUses =
                              !isAtWill && slot.grant.uses?.formula
                                ? evalFormula(slot.grant.uses.formula, { pb: d.pb, level: c.level, abilities: c.abilities })
                                : 0;
                            const remUses = Math.max(0, maxUses - Math.min(maxUses, slot.grant.uses?.used ?? 0));
                            return (
                              <button
                                key={slot.grant.id}
                                type="button"
                                onClick={() =>
                                  setPickerTarget({
                                    mode: 'source-group',
                                    groupKey: grp.key,
                                    initialGrantId: slot.grant.id,
                                  })
                                }
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs transition-colors',
                                  slot.chosenSpell
                                    ? 'border-forest/40 bg-forest/10 text-forest font-medium hover:bg-forest/20'
                                    : 'border-oxblood/45 bg-parchment text-oxblood-deep hover:bg-oxblood/10',
                                )}
                                title={`Click to pick ${slot.label} (${formatSpellChoiceConstraints(slot.grant.constraints)})`}
                              >
                                <span className="text-[0.65rem] uppercase tracking-wider opacity-75">
                                  {slot.label}:
                                </span>
                                <span className="font-semibold">
                                  {slot.chosenSpell ? slot.chosenSpell.name : '+ Pick'}
                                </span>
                                {isAtWill ? (
                                  <span className="rounded-sm bg-forest/20 px-1 py-0.2 text-[0.6rem] uppercase tracking-wider font-semibold text-forest">
                                    At-Will
                                  </span>
                                ) : maxUses > 0 ? (
                                  <span className="rounded-sm bg-forest/20 px-1 py-0.2 text-[0.6rem] uppercase tracking-wider font-semibold text-forest">
                                    Free {remUses}/{maxUses}
                                  </span>
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {grp.choiceSlots.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant={unchosenInGroup > 0 ? 'default' : 'outline'}
                          onClick={() =>
                            setPickerTarget({
                              mode: 'source-group',
                              groupKey: grp.key,
                            })
                          }
                          className={cn(
                            'h-8 px-3 text-xs flex-shrink-0',
                            unchosenInGroup > 0
                              ? 'bg-oxblood text-primary-foreground hover:bg-oxblood-deep'
                              : 'border-ink/40 bg-parchment text-ink hover:bg-secondary',
                          )}
                        >
                          <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                          {unchosenInGroup > 0
                            ? `+ Choose Spells (${unchosenInGroup})`
                            : 'Change Spells'}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              {(cantripsMax === null || cantripsMax === 0) &&
                (preparedMax === null || preparedMax === 0) &&
                groupedSpellSources.length === 0 && (
                  <p className="text-xs italic text-ink-faded">
                    Your current class ({cls?.name ?? c.classId}) does not grant spellcasting by default, and no active feats/items have pending spell choices. You can still add any spells below or click &ldquo;+ Add Feat/Item Spell Choice Rule&rdquo; above.
                  </p>
                )}
            </div>
          )}
        </div>
      </section>
      )}
      </div>

      {/* Search & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faded" />
            <Input
              placeholder="Search your spells..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9"
            />
          </div>

          {/* Display Format Toggle: List vs Catalog */}
          <div
            className="inline-flex items-center rounded-sm border border-ink/40 bg-parchment-light p-0.5"
            role="group"
            aria-label="Grimoire display format"
          >
            <button
              type="button"
              onClick={() => handleSetDisplayMode('list')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors',
                displayMode === 'list'
                  ? 'bg-oxblood text-primary-foreground shadow-sm'
                  : 'text-ink-faded hover:text-ink',
              )}
              title="Simplified list — click any spell to expand details"
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetDisplayMode('catalog')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors',
                displayMode === 'catalog'
                  ? 'bg-oxblood text-primary-foreground shadow-sm'
                  : 'text-ink-faded hover:text-ink',
              )}
              title="Full catalog cards with all spell details visible"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Catalog</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowLists((v) => !v)}
            className={cn('border-ink/40', showLists ? 'bg-secondary' : 'bg-parchment-light hover:bg-secondary')}
          >
            <ListFilter className="mr-1 h-3.5 w-3.5" /> Spell Lists
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPickerTarget({ mode: 'free' })}
            className="border-royal/60 text-royal bg-parchment-light hover:bg-royal/10"
          >
            <BookOpen className="mr-1.5 h-3.5 w-3.5" /> Browse &amp; Add Spells
          </Button>
          <SheetCreatorDialog
            characterId={c.id}
            mode="spell"
            defaultTab="custom"
            buttonLabel="Create Custom Spell"
          />
        </div>
      </div>

      {/* Unified Large Spell Picker Dialog */}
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

      {/* Main Spellbook Grid */}
      <div className={cn('grid gap-3', showLists ? 'md:grid-cols-[1fr,300px]' : 'grid-cols-1')}>
        <div className="space-y-3 min-w-0">
          {grouped.length === 0 ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDropTarget('any'); }}
              onDragLeave={() => setDropTarget(null)}
              onDrop={handleDrop}
              className={cn(
                'parchment-panel rounded-md p-8 text-center transition-all',
                dropTarget === 'any' && 'ring-2 ring-oxblood'
              )}
            >
              <BookOpen className="mx-auto mb-2 h-10 w-10 text-ink/40" />
              <p className="text-ink-faded">Your spellbook is empty. Choose spells from your allocations above, add from the Codex Library, drag from a spell list, or craft your own homebrew spell.</p>
            </div>
          ) : (
            grouped.map(([lvl, spells]) => (
              <section
                key={lvl}
                onDragOver={(e) => { e.preventDefault(); setDropTarget(lvl); }}
                onDragLeave={() => setDropTarget((t) => (t === lvl ? null : t))}
                onDrop={handleDrop}
                className={cn(
                  'parchment-panel rounded-md p-3 transition-all',
                  dropTarget === lvl && 'ring-2 ring-oxblood'
                )}
              >
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base text-oxblood-deep">
                      {lvl === 0 ? 'Cantrips' : `Level ${lvl}`}
                      <span className="ml-2 text-xs text-ink-faded font-sans">{spells.length}</span>
                    </h3>
                    {lvl > 0 && (() => {
                      const slotEntry = activeSlotLevels.find((x) => x.level === lvl);
                      const hasPactAtLvl = pactMax > 0 && pactLevel === lvl;
                      if (!slotEntry && !hasPactAtLvl) return null;
                      return (
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          {slotEntry && (
                            <div className="flex items-center gap-2">
                              <span className="text-[0.68rem] uppercase tracking-wider text-ink-faded">
                                L{lvl} Slots ({slotEntry.remaining}/{slotEntry.max})
                              </span>
                              <Pips
                                total={slotEntry.max}
                                used={slotEntry.used}
                                shape="square"
                                onChange={(u) => setSpellSlotUsed(c.id, lvl, u)}
                              />
                            </div>
                          )}
                          {hasPactAtLvl && (
                            <div className="flex items-center gap-2">
                              <span className="text-[0.68rem] uppercase tracking-wider text-royal">
                                Pact L{pactLevel} ({pactRemaining}/{pactMax})
                              </span>
                              <Pips
                                total={pactMax}
                                used={pactUsed}
                                shape="square"
                                onChange={(u) => setPactSlotUsed(c.id, u)}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  <div className="ink-divider my-1.5" />

                  {displayMode === 'list' ? (
                    /* =========================================================
                       LIST FORMAT: Simplified spell names; click to expand
                       ========================================================= */
                    <div className="divide-y divide-ink/15 rounded-sm border border-ink/20 bg-parchment-light/70">
                      {spells.map((sp) => {
                        const granted = (sp as any).__granted as boolean | undefined;
                        const grantedBy = (sp as any).grantedBy as string | undefined;
                        const orphanInfo = !granted ? isSpellSourceOrphaned(sp, c) : { orphaned: false };
                        const isOrphaned = orphanInfo.orphaned;
                        const isExpanded = !!expandedSpellIds[sp.id];
                        const inv = getSpellInvocationEnhancements(sp);
                        const sourceHover = getSpellSourceHoverInfo(sp as any);
                        const eligibleInvocations = activeSpellLinkOptions.filter(
                          (item) => !item.cantripOnly || sp.level === 0,
                        );
                        const popoverSpellEntry: SpellEntry = {
                          ...sp,
                          range: inv.effectiveRange,
                          description:
                            inv.linked.length > 0
                              ? `${sp.description}\n\nActive Invocations: ${inv.linked
                                  .map((i) => `${i.optionName} (${i.effectSummary})`)
                                  .join(' · ')}`
                              : sp.description,
                        };

                        return (
                          <div
                            key={sp.id}
                            className={cn(
                              'transition-colors',
                              isOrphaned
                                ? 'bg-destructive/10'
                                : isExpanded
                                ? 'bg-parchment'
                                : 'hover:bg-secondary/50',
                            )}
                          >
                            {/* Simplified Name Row */}
                            <div
                              onClick={() => toggleSpellExpanded(sp.id)}
                              className="cursor-pointer px-3 py-2 flex items-center justify-between gap-2 select-none"
                            >
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  {isExpanded ? (
                                    <ChevronDown className="h-4 w-4 text-oxblood-deep flex-shrink-0" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4 text-ink-faded flex-shrink-0" />
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!granted) updateSpell(c.id, sp.id, { prepared: !sp.prepared });
                                    }}
                                    disabled={sp.alwaysPrepared || granted}
                                    className={cn(
                                      'h-3.5 w-3.5 rounded-sm border-1.5 border-ink/70 flex-shrink-0',
                                      (sp.prepared || sp.alwaysPrepared) && !isOrphaned && 'bg-oxblood border-oxblood',
                                      isOrphaned && 'border-destructive bg-destructive/30',
                                      (sp.alwaysPrepared || granted) && 'cursor-not-allowed opacity-80',
                                    )}
                                    aria-label="Prepared"
                                    title={sp.alwaysPrepared ? 'Always prepared' : 'Toggle prepared'}
                                  />
                                  <span
                                    className={cn(
                                      'font-display text-[0.95rem] truncate',
                                      isOrphaned
                                        ? 'text-destructive line-through decoration-destructive/70'
                                        : 'text-ink',
                                    )}
                                  >
                                    {sp.name}
                                  </span>
                                  <span className="text-[0.68rem] text-ink-faded">
                                    {sp.school} · {inv.effectiveRange}
                                  </span>
                                  {(sp.source || grantedBy) && (
                                    <span onClick={(e) => e.stopPropagation()}>
                                      {sourceHover ? (
                                        <FloatingEntryPopover
                                          entry={{
                                            id: `list-src-${sp.id}`,
                                            name: sourceHover.popoverTitle,
                                            subtitle: sourceHover.popoverSubtitle,
                                            description: sourceHover.popoverDescription,
                                          }}
                                        >
                                          <span className="cursor-help inline-flex items-center">
                                            <SourceTag
                                              source={sp.source ?? 'feat'}
                                              label={
                                                sourceHover.subFeatureTitle &&
                                                sourceHover.subFeatureTitle.toLowerCase() !==
                                                  sourceHover.sourceName.toLowerCase()
                                                  ? `${sourceHover.sourceName} · ${sourceHover.subFeatureTitle}`
                                                  : (sp.sourceLabel ?? sp.linkedSource?.name ?? grantedBy)
                                              }
                                            />
                                          </span>
                                        </FloatingEntryPopover>
                                      ) : (
                                        <SourceTag
                                          source={sp.source ?? 'feat'}
                                          label={sp.sourceLabel ?? sp.linkedSource?.name ?? grantedBy}
                                        />
                                      )}
                                    </span>
                                  )}
                                  {inv.linked.map((item) => (
                                    <span
                                      key={item.optionId}
                                      className="rounded-sm border border-forest/50 bg-forest/10 px-1.5 py-0.2 text-[0.6rem] font-display text-forest"
                                      title={`${item.optionName}: ${item.effectSummary}`}
                                    >
                                      ✦ {item.optionName}
                                    </span>
                                  ))}
                                  {!isOrphaned &&
                                    getSpellFreeUsePools(sp).map((pool) => (
                                      <span
                                        key={pool.id}
                                        className={cn(
                                          'rounded-sm border px-1.5 py-0.2 text-[0.6rem] font-semibold uppercase tracking-wider',
                                          pool.isAtWill || pool.remaining > 0
                                            ? 'border-forest/50 bg-forest/10 text-forest'
                                            : 'border-ink/25 bg-parchment text-ink-faded',
                                        )}
                                        title={`Free cast from ${pool.sourceName}`}
                                      >
                                        ✦ {pool.isAtWill ? 'Free: At-Will' : `Free ${pool.remaining}/${pool.max}`}
                                      </span>
                                    ))}
                                  {isOrphaned && (
                                    <span className="rounded-sm bg-destructive/20 border border-destructive/50 px-1.5 py-0.2 text-[0.62rem] font-semibold text-destructive">
                                      Source Lost
                                    </span>
                                  )}
                                </div>

                                <div
                                  className="flex items-center gap-2 flex-shrink-0"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {renderSpellCastControls(sp, isOrphaned, true)}
                                  <span
                                    onClick={() => toggleSpellExpanded(sp.id)}
                                    className="text-[0.68rem] text-ink-faded hidden sm:inline"
                                  >
                                    {isExpanded ? 'Hide details' : 'Details'}
                                  </span>
                                </div>
                              </div>

                            {/* Expanded Details Drawer */}
                            {isExpanded && (
                              <div className="border-t border-ink/15 px-3.5 py-2.5 bg-parchment space-y-2">
                                {isOrphaned && (
                                  <div className="rounded-sm border border-destructive/60 bg-destructive/15 px-2 py-1 text-[0.7rem] text-destructive flex items-center justify-between gap-1.5">
                                    <span className="flex items-center gap-1 font-medium truncate" title={orphanInfo.reason}>
                                      <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                                      <span className="truncate">{orphanInfo.reason ?? 'Source lost — no longer accessible'}</span>
                                    </span>
                                    <div className="flex items-center gap-1 flex-shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateSpell(c.id, sp.id, { linkedSource: undefined })
                                        }
                                        className="rounded border border-ink/30 bg-parchment px-1.5 py-0.5 text-[0.62rem] text-ink hover:bg-secondary inline-flex items-center gap-0.5"
                                        title="Keep spell permanently (unlink from lost source)"
                                      >
                                        <Unlink className="h-2.5 w-2.5" /> Keep
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeSpell(c.id, sp.id)}
                                        className="rounded bg-destructive px-1.5 py-0.5 text-[0.62rem] text-destructive-foreground hover:opacity-90 inline-flex items-center gap-0.5"
                                        title="Delete this inaccessible spell"
                                      >
                                        <Trash2 className="h-2.5 w-2.5" /> Delete
                                      </button>
                                    </div>
                                  </div>
                                )}

                                <div className="flex items-start justify-between gap-2 flex-wrap">
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {sp.concentration && (
                                        <span className="rounded-sm border border-oxblood/50 px-1 text-[0.6rem] uppercase tracking-wider text-oxblood-deep">
                                          Conc.
                                        </span>
                                      )}
                                      {sp.ritual && (
                                        <span className="rounded-sm border border-royal/50 px-1 text-[0.6rem] uppercase tracking-wider text-royal">
                                          Ritual
                                        </span>
                                      )}
                                      {granted ? (
                                        sourceHover ? (
                                          <FloatingEntryPopover
                                            entry={{
                                              id: `exp-grant-${sp.id}`,
                                              name: sourceHover.popoverTitle,
                                              subtitle: sourceHover.popoverSubtitle,
                                              description: sourceHover.popoverDescription,
                                            }}
                                          >
                                            <span className="cursor-help rounded-sm border border-royal/50 px-1 text-[0.6rem] uppercase tracking-wider text-royal hover:bg-royal/10">
                                              from {grantedBy}
                                              {sourceHover.subFeatureTitle &&
                                              sourceHover.subFeatureTitle.toLowerCase() !==
                                                (grantedBy ?? '').toLowerCase()
                                                ? ` · ${sourceHover.subFeatureTitle}`
                                                : ''}
                                            </span>
                                          </FloatingEntryPopover>
                                        ) : (
                                          <span
                                            className="rounded-sm border border-royal/50 px-1 text-[0.6rem] uppercase tracking-wider text-royal"
                                            title={grantedBy}
                                          >
                                            from {grantedBy}
                                          </span>
                                        )
                                      ) : (
                                        <SourceEditor
                                          character={c}
                                          classNameLabel={cls?.name}
                                          source={sp.source}
                                          label={sp.sourceLabel}
                                          linkedSource={sp.linkedSource}
                                          freeUses={sp.freeUses}
                                          resourceCost={sp.resourceCost}
                                          availableResources={availableResources}
                                          spellName={sp.name}
                                          spellLevel={sp.level}
                                          hoverInfo={sourceHover}
                                          onChange={(patch) => updateSpell(c.id, sp.id, patch)}
                                        />
                                      )}
                                    </div>
                                    <div className="text-[0.75rem] text-ink-faded leading-snug">
                                      <span className="text-ink font-medium">{sp.school}</span> · {sp.castingTime} ·{' '}
                                      <span className={cn(inv.rangeBonusFeet > 0 && 'font-semibold text-forest')}>
                                        {inv.effectiveRange}
                                      </span>{' '}
                                      · {sp.duration}
                                      <span className="block">
                                        {sp.components}
                                        {sp.alwaysPrepared && !isOrphaned && (
                                          <span className="ml-1 text-forest uppercase tracking-wider">· Always Prepared</span>
                                        )}
                                        {sp.linkedSource && !isOrphaned && (
                                          sourceHover ? (
                                            <FloatingEntryPopover
                                              entry={{
                                                id: `exp-lnk-${sp.id}`,
                                                name: sourceHover.popoverTitle,
                                                subtitle: sourceHover.popoverSubtitle,
                                                description: sourceHover.popoverDescription,
                                              }}
                                            >
                                              <span className="ml-1 cursor-help text-royal underline decoration-dotted underline-offset-2 hover:text-oxblood-deep">
                                                · Linked: {sp.linkedSource.name}
                                                {sourceHover.subFeatureTitle &&
                                                sourceHover.subFeatureTitle.toLowerCase() !==
                                                  sp.linkedSource.name.toLowerCase()
                                                  ? ` (${sourceHover.subFeatureTitle})`
                                                  : ''}
                                              </span>
                                            </FloatingEntryPopover>
                                          ) : (
                                            <span className="ml-1 text-royal">· Linked: {sp.linkedSource.name}</span>
                                          )
                                        )}
                                      </span>
                                      {inv.extraEffects.length > 0 && (
                                        <div className="mt-0.5 text-[0.7rem] text-forest font-medium">
                                          ✦ {inv.extraEffects.join(' · ')}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 flex-shrink-0 flex-wrap justify-end">
                                    {renderSpellCastControls(sp, isOrphaned)}
                                    {!granted && (
                                      <>
                                        <button
                                          title="Save / update in Codex Library"
                                          className="rounded p-1 text-ink/50 hover:text-royal hover:bg-royal/10"
                                          onClick={() => handleSaveSpellToLibrary(sp)}
                                        >
                                          <BookMarked className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          aria-label="Remove"
                                          title={isOrphaned ? 'Delete inaccessible spell' : 'Remove spell'}
                                          className={cn(
                                            'rounded p-1',
                                            isOrphaned
                                              ? 'text-destructive hover:bg-destructive hover:text-destructive-foreground'
                                              : 'text-ink/50 hover:bg-destructive hover:text-destructive-foreground',
                                          )}
                                          onClick={() => removeSpell(c.id, sp.id)}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>

                                {/* Eldritch Invocation Linker & Active Bonuses */}
                                {eligibleInvocations.length > 0 && (
                                  <div className="rounded-sm border border-oxblood/30 bg-parchment-light p-2 space-y-1">
                                    <div className="text-[0.65rem] font-display uppercase tracking-wider text-oxblood-deep flex items-center gap-1">
                                      <Sparkles className="h-3 w-3" />
                                      Link Eldritch Invocations to {sp.name}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {eligibleInvocations.map((item) => {
                                        const isLinkedHere =
                                          item.linkedSpellName?.trim().toLowerCase() ===
                                          sp.name.trim().toLowerCase();
                                        return (
                                          <button
                                            key={item.optionId}
                                            type="button"
                                            onClick={() =>
                                              setFeatureOptionSpellLink(
                                                c.id,
                                                item.featureId,
                                                item.optionId,
                                                isLinkedHere ? undefined : sp.name,
                                              )
                                            }
                                            title={item.effectSummary}
                                            className={cn(
                                              'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[0.68rem] font-display transition-colors',
                                              isLinkedHere
                                                ? 'border-forest bg-forest text-primary-foreground font-semibold'
                                                : 'border-ink/30 bg-parchment text-ink hover:border-oxblood/50',
                                            )}
                                          >
                                            {isLinkedHere && <CheckCircle2 className="h-3 w-3" />}
                                            <span>{item.optionName}</span>
                                            {!isLinkedHere && item.linkedSpellName && (
                                              <span className="text-[0.58rem] opacity-75">
                                                (on {item.linkedSpellName})
                                              </span>
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                    {(inv.damageBonuses.length > 0 || inv.extraEffects.length > 0) && (
                                      <div className="text-[0.7rem] text-forest font-medium pt-0.5">
                                        {[...inv.damageBonuses, ...inv.extraEffects].join(' · ')}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {renderSpellFreeUseBar(sp, isOrphaned)}

                                <p className="text-[0.85rem] text-ink leading-snug">
                                  <KeywordText
                                    text={sp.description}
                                    editLabel={sp.name}
                                    onTextChange={(newText, saveToLib) =>
                                      saveSpellEdit(
                                        c.id,
                                        sp.id,
                                        { name: sp.name, description: newText },
                                        saveToLib,
                                      )
                                    }
                                  />
                                </p>
                                {sp.cantripScaling && (
                                  <p className="text-[0.72rem] italic text-oxblood-deep leading-snug">
                                    L5: {sp.cantripScaling[5]} · L11: {sp.cantripScaling[11]} · L17: {sp.cantripScaling[17]}
                                    <span className="ml-1 text-ink-faded">(now L{d.cantripTier})</span>
                                  </p>
                                )}
                                {sp.higherLevels && (
                                  <p className="text-[0.8rem] leading-snug">
                                    <b className="text-ink">Higher Levels.</b>{' '}
                                    <span className="text-ink-faded">{sp.higherLevels}</span>
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* =========================================================
                       CATALOG FORMAT: Full spell cards grid (existing layout)
                       ========================================================= */
                    <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3 items-start">
                      {spells.map((sp) => {
                      const granted = (sp as any).__granted as boolean | undefined;
                      const grantedBy = (sp as any).grantedBy as string | undefined;
                      const orphanInfo = !granted ? isSpellSourceOrphaned(sp, c) : { orphaned: false };
                      const isOrphaned = orphanInfo.orphaned;
                      const inv = getSpellInvocationEnhancements(sp);
                      const sourceHover = getSpellSourceHoverInfo(sp as any);
                      const eligibleInvocations = activeSpellLinkOptions.filter(
                        (item) => !item.cantripOnly || sp.level === 0,
                      );

                      return (
                        <div
                          key={sp.id}
                          className={cn(
                            'stat-block rounded-sm p-2 flex flex-col transition-colors',
                            isOrphaned
                              ? 'border-2 border-destructive bg-destructive/10'
                              : granted || sp.linkedSource
                              ? 'border-royal/40 bg-royal/5'
                              : '',
                          )}
                        >
                          {/* Red Orphaned Source Warning Banner */}
                          {isOrphaned && (
                            <div className="mb-1.5 rounded-sm border border-destructive/60 bg-destructive/15 px-2 py-1 text-[0.7rem] text-destructive flex items-center justify-between gap-1.5">
                              <span className="flex items-center gap-1 font-medium truncate" title={orphanInfo.reason}>
                                <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                                <span className="truncate">{orphanInfo.reason ?? 'Source lost — no longer accessible'}</span>
                              </span>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSpell(c.id, sp.id, { linkedSource: undefined })
                                  }
                                  className="rounded border border-ink/30 bg-parchment px-1.5 py-0.5 text-[0.62rem] text-ink hover:bg-secondary inline-flex items-center gap-0.5"
                                  title="Keep spell permanently (unlink from lost source)"
                                >
                                  <Unlink className="h-2.5 w-2.5" /> Keep
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeSpell(c.id, sp.id)}
                                  className="rounded bg-destructive px-1.5 py-0.5 text-[0.62rem] text-destructive-foreground hover:opacity-90 inline-flex items-center gap-0.5"
                                  title="Delete this inaccessible spell"
                                >
                                  <Trash2 className="h-2.5 w-2.5" /> Delete
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="flex items-start justify-between gap-1.5">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  onClick={() => !granted && updateSpell(c.id, sp.id, { prepared: !sp.prepared })}
                                  disabled={sp.alwaysPrepared || granted}
                                  className={cn(
                                    'h-3.5 w-3.5 rounded-sm border-1.5 border-ink/70 flex-shrink-0',
                                    (sp.prepared || sp.alwaysPrepared) && !isOrphaned && 'bg-oxblood border-oxblood',
                                    isOrphaned && 'border-destructive bg-destructive/30',
                                    (sp.alwaysPrepared || granted) && 'cursor-not-allowed opacity-80'
                                  )}
                                  aria-label="Prepared"
                                  title={sp.alwaysPrepared ? 'Always prepared' : 'Toggle prepared'}
                                />
                                <span
                                  className={cn(
                                    'font-display text-[0.95rem] leading-tight',
                                    isOrphaned ? 'text-destructive line-through decoration-destructive/70' : 'text-ink',
                                  )}
                                >
                                  {sp.name}
                                </span>
                                {sp.concentration && <span className="rounded-sm border border-oxblood/50 px-1 text-[0.6rem] uppercase tracking-wider text-oxblood-deep">Conc.</span>}
                                {sp.ritual && <span className="rounded-sm border border-royal/50 px-1 text-[0.6rem] uppercase tracking-wider text-royal">Ritual</span>}
                                {granted ? (
                                  sourceHover ? (
                                    <FloatingEntryPopover
                                      entry={{
                                        id: `cat-grant-${sp.id}`,
                                        name: sourceHover.popoverTitle,
                                        subtitle: sourceHover.popoverSubtitle,
                                        description: sourceHover.popoverDescription,
                                      }}
                                    >
                                      <span className="cursor-help rounded-sm border border-royal/50 px-1 text-[0.6rem] uppercase tracking-wider text-royal hover:bg-royal/10">
                                        from {grantedBy}
                                        {sourceHover.subFeatureTitle &&
                                        sourceHover.subFeatureTitle.toLowerCase() !==
                                          (grantedBy ?? '').toLowerCase()
                                          ? ` · ${sourceHover.subFeatureTitle}`
                                          : ''}
                                      </span>
                                    </FloatingEntryPopover>
                                  ) : (
                                    <span className="rounded-sm border border-royal/50 px-1 text-[0.6rem] uppercase tracking-wider text-royal" title={grantedBy}>
                                      from {grantedBy}
                                    </span>
                                  )
                                ) : (
                                  <SourceEditor
                                    character={c}
                                    classNameLabel={cls?.name}
                                    source={sp.source}
                                    label={sp.sourceLabel}
                                    linkedSource={sp.linkedSource}
                                    freeUses={sp.freeUses}
                                    resourceCost={sp.resourceCost}
                                    availableResources={availableResources}
                                    spellName={sp.name}
                                    spellLevel={sp.level}
                                    hoverInfo={sourceHover}
                                    onChange={(patch) => updateSpell(c.id, sp.id, patch)}
                                  />
                                )}
                              </div>
                              <div className="mt-1 text-[0.72rem] text-ink-faded leading-snug">
                                <span className="text-ink">{sp.school}</span> · {sp.castingTime} ·{' '}
                                <span className={cn(inv.rangeBonusFeet > 0 && 'font-semibold text-forest')}>
                                  {inv.effectiveRange}
                                </span>{' '}
                                · {sp.duration}
                                <span className="block">
                                  {sp.components}
                                  {sp.alwaysPrepared && !isOrphaned && (
                                    <span className="ml-1 text-forest uppercase tracking-wider">· Always Prepared</span>
                                  )}
                                  {sp.linkedSource && !isOrphaned && (
                                    sourceHover ? (
                                      <FloatingEntryPopover
                                        entry={{
                                          id: `cat-lnk-${sp.id}`,
                                          name: sourceHover.popoverTitle,
                                          subtitle: sourceHover.popoverSubtitle,
                                          description: sourceHover.popoverDescription,
                                        }}
                                      >
                                        <span className="ml-1 cursor-help text-royal underline decoration-dotted underline-offset-2 hover:text-oxblood-deep">
                                          · Linked: {sp.linkedSource.name}
                                          {sourceHover.subFeatureTitle &&
                                          sourceHover.subFeatureTitle.toLowerCase() !==
                                            sp.linkedSource.name.toLowerCase()
                                            ? ` (${sourceHover.subFeatureTitle})`
                                            : ''}
                                        </span>
                                      </FloatingEntryPopover>
                                    ) : (
                                      <span className="ml-1 text-royal">· Linked: {sp.linkedSource.name}</span>
                                    )
                                  )}
                                </span>
                                {inv.extraEffects.length > 0 && (
                                  <div className="mt-0.5 text-[0.68rem] text-forest font-medium leading-tight">
                                    ✦ {inv.extraEffects.join(' · ')}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 flex-shrink-0 flex-wrap justify-end">
                              {renderSpellCastControls(sp, isOrphaned, true)}
                              {!granted && (
                                <>
                                  <button
                                    title="Save / update in Codex Library"
                                    className="rounded p-0.5 text-ink/50 hover:text-royal hover:bg-royal/10"
                                    onClick={() => handleSaveSpellToLibrary(sp)}
                                  >
                                    <BookMarked className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    aria-label="Remove"
                                    title={isOrphaned ? 'Delete inaccessible spell' : 'Remove spell'}
                                    className={cn(
                                      'rounded p-0.5',
                                      isOrphaned
                                        ? 'text-destructive hover:bg-destructive hover:text-destructive-foreground'
                                        : 'text-ink/50 hover:bg-destructive hover:text-destructive-foreground',
                                    )}
                                    onClick={() => removeSpell(c.id, sp.id)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Eldritch Invocation Linker & Active Bonuses on Catalog Card */}
                          {eligibleInvocations.length > 0 && (
                            <div className="mt-1.5 rounded-sm border border-oxblood/30 bg-parchment-light/85 p-1.5 space-y-1">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-[0.6rem] font-display uppercase tracking-wider text-oxblood-deep mr-0.5">
                                  Invocations:
                                </span>
                                {eligibleInvocations.map((item) => {
                                  const isLinkedHere =
                                    item.linkedSpellName?.trim().toLowerCase() ===
                                    sp.name.trim().toLowerCase();
                                  return (
                                    <button
                                      key={item.optionId}
                                      type="button"
                                      onClick={() =>
                                        setFeatureOptionSpellLink(
                                          c.id,
                                          item.featureId,
                                          item.optionId,
                                          isLinkedHere ? undefined : sp.name,
                                        )
                                      }
                                      title={item.effectSummary}
                                      className={cn(
                                        'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.2 text-[0.62rem] font-display transition-colors',
                                        isLinkedHere
                                          ? 'border-forest bg-forest text-primary-foreground font-semibold'
                                          : 'border-ink/25 bg-parchment text-ink-faded hover:text-ink hover:border-oxblood/40',
                                      )}
                                    >
                                      {isLinkedHere && <CheckCircle2 className="h-2.5 w-2.5" />}
                                      <span>{item.optionName}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              {(inv.damageBonuses.length > 0 || inv.extraEffects.length > 0) && (
                                <div className="text-[0.68rem] text-forest font-medium leading-tight">
                                  {[...inv.damageBonuses, ...inv.extraEffects].join(' · ')}
                                </div>
                              )}
                            </div>
                          )}

                          {renderSpellFreeUseBar(sp, isOrphaned)}
                          <p className="mt-1.5 text-[0.85rem] text-ink leading-snug">
                            <KeywordText
                              text={sp.description}
                              editLabel={sp.name}
                              onTextChange={(newText, saveToLib) =>
                                saveSpellEdit(
                                  c.id,
                                  sp.id,
                                  { name: sp.name, description: newText },
                                  saveToLib,
                                )
                              }
                            />
                          </p>
                          {sp.cantripScaling && (
                            <p className="mt-1 text-[0.72rem] italic text-oxblood-deep leading-snug">
                              L5: {sp.cantripScaling[5]} · L11: {sp.cantripScaling[11]} · L17: {sp.cantripScaling[17]}
                              <span className="ml-1 text-ink-faded">(now L{d.cantripTier})</span>
                            </p>
                          )}
                          {sp.higherLevels && (
                            <p className="mt-1 text-[0.8rem] leading-snug"><b className="text-ink">Higher Levels.</b> <span className="text-ink-faded">{sp.higherLevels}</span></p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              </section>
            ))
          )}
        </div>

        {showLists && (
          <aside className="parchment-panel rounded-md p-3 h-fit md:sticky md:top-3">
            <div className="relative z-10 space-y-2">
              <h3 className="font-display text-sm text-oxblood-deep">Spell Lists</h3>
              <select
                value={listClass}
                onChange={(e) => setListClass(e.target.value)}
                className="w-full rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 text-sm"
              >
                {libraryClasses.map((cl) => (
                  <option key={cl.id} value={cl.name}>{cl.name}</option>
                ))}
              </select>
              <p className="text-[0.65rem] italic text-ink-faded">
                Drag a spell onto a level section or click to add it to your grimoire.
              </p>
              {filteredListSpells.length === 0 ? (
                <p className="text-xs italic text-ink-faded text-center py-4">
                  No spells in your library tagged for {listClass || 'this class'}.
                </p>
              ) : (
                <div className="space-y-1 max-h-[60vh] overflow-y-auto">
                  {filteredListSpells
                    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
                    .map((sp) => (
                      <div
                        key={sp.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/spell-id', sp.id);
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        className="cursor-grab active:cursor-grabbing rounded-sm border border-ink/20 bg-parchment-light p-1.5 hover:bg-secondary flex items-center justify-between gap-2"
                      >
                        <FloatingEntryPopover
                          triggerClassName="min-w-0 flex-1"
                          side="left"
                          entry={{
                            id: sp.id,
                            name: sp.name,
                            description: sp.description,
                            spell: sp,
                          }}
                        >
                          <span
                            className="font-display text-sm text-ink truncate block hover:text-oxblood-deep"
                            title="Click to inspect spell details"
                          >
                            {sp.name}
                          </span>
                        </FloatingEntryPopover>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="text-[0.6rem] text-ink-faded">
                            {sp.level === 0 ? 'Cantrip' : `L${sp.level}`}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyFromLibrary(c.id, 'spells', sp.id, {
                                prepared: true,
                                source: 'class',
                                sourceLabel: listClass || cls?.name,
                                linkedSource: c.classId
                                  ? { kind: 'class', id: c.classId, name: cls?.name ?? c.classId, librarySpellId: sp.id }
                                  : undefined,
                              })
                            }
                            className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-1.5 py-0.5 text-[0.62rem] font-display text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground transition-colors"
                            title={`Add ${sp.name} to Grimoire`}
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
      <HiddenPanelsBar
        items={hiddenList
          .filter((id) => id in GRIMOIRE_PANEL_LABELS)
          .map((id) => ({ id, label: GRIMOIRE_PANEL_LABELS[id] }))}
        onUnhide={unhidePanel}
        onShowAll={showAll}
      />
    </div>
    </PopoverTriggerModeProvider>
  );
};
