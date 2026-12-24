import { useMemo, useRef, useState } from 'react';
import { ABILITY_KEYS, type Character, type CharacterAction, type SpellEntry, type ActionTime, type GrantUses, type AbilityKey } from '@/lib/types';
import type { Derived, GrantSourceHoverInfo } from '@/lib/rules';
import {
  abilityMod,
  formatMod,
  formatWeaponAoe,
  formatWeaponDamage,
  formatWeaponRange,
  formatWeaponSave,
  evalFormula,
  findDerivedResource,
  SKILLS,
  isSpellSourceOrphaned,
  resolveGrantSourceHoverInfo,
} from '@/lib/rules';
import type { GrantSourceRef } from '@/lib/grants';
import { KeywordText, FloatingEntryPopover, PopoverTriggerModeProvider } from '@/components/KeywordText';
import { WeaponAmmoCounter } from '@/components/WeaponAmmoControls';
import { ResourceCostPicker } from '@/components/ResourceCostPicker';
import { Pips } from '@/components/Pips';
import { CompanionsPanel } from '@/components/CompanionsPanel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Swords,
  Zap,
  ShieldAlert,
  Sparkles,
  Pencil,
  Trash2,
  BookMarked,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  GripVertical,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { moveItemToTarget } from '@/lib/masonryLayout';
import { startTouchHoldDrag } from '@/lib/useSectionOrder';
import { filterLibraryBySources, getEntrySource } from '@/lib/sources';
import { useAppStore } from '@/lib/store';
import { SheetCreatorDialog } from '@/components/SheetCreatorDialog';
import { HiddenPanelsBar, HidePanelButton, useHiddenPanels } from '@/components/HiddenPanelsBar';
import { toast } from 'sonner';

interface Props { character: Character; derived: Derived }

type Slot = 'action' | 'bonus' | 'reaction' | 'free' | 'special';
type SourceKey = 'basic' | 'weapon' | 'spell' | 'feature' | 'item' | 'custom';

/** Seed grant IDs for free / no-action / on-hit / on-initiative triggers (ensures existing saves also classify into Free Actions). */
const KNOWN_FREE_GRANT_IDS = new Set([
  'g-monk-uncanny-met',
  'g-monk-stunning-strike',
  'g-monk-self-restoration',
  'g-monk-disciplined-reroll',
  'g-monk-superior-defense',
  'g-mercy-harm',
  'g-elem-attune',
  'g-fighter-action-surge',
  'g-fighter-indomitable',
  'g-barb-reckless',
  'g-gol-fire-act',
  'g-gol-frost-act',
  'g-gol-hill-act',
]);

interface Entry {
  key: string;
  customActionId?: string;
  rawCustomAction?: CharacterAction;
  weaponItem?: Character['inventory'][number];
  grantUses?: GrantUses;
  grantRef?: GrantSourceRef;
  spellFreeId?: string;
  name: string;
  sourceKey: SourceKey;
  source: string;
  sourcePack?: string;
  hoverSource?: GrantSourceHoverInfo | null;
  detail?: string;
  description?: string;
  meta?: string;
  resourceSpend?: {
    target: { kind: 'class-resource' | 'feature'; id: string };
    resourceName: string;
    cost: number;
    remaining: number;
    max: number;
  };
  itemChargeSpend?: {
    itemId: string;
    itemName: string;
    used: number;
    max: number;
    reset?: Character['inventory'][number]['reset'];
    resetLabel?: string;
  };
  onEditDescription?: (newText: string, saveToLib: boolean) => void;
}

const SLOT_META: Record<Slot, { label: string; icon: typeof Swords; tint: string }> = {
  action:   { label: 'Actions',            icon: Swords,       tint: 'text-oxblood-deep' },
  bonus:    { label: 'Bonus Actions',      icon: Zap,          tint: 'text-gold' },
  reaction: { label: 'Reactions',          icon: ShieldAlert,  tint: 'text-royal' },
  free:     { label: 'Free Actions',       icon: Sparkles,     tint: 'text-forest' },
  special:  { label: 'Rituals & Special',  icon: Clock,        tint: 'text-amber-900' },
};

const SOURCE_META: Record<SourceKey, { label: string }> = {
  basic:   { label: 'Basic' },
  weapon:  { label: 'Weapons' },
  spell:   { label: 'Spells' },
  feature: { label: 'Features' },
  item:    { label: 'Items' },
  custom:  { label: 'Custom' },
};

const ALL_SOURCES: SourceKey[] = ['basic', 'weapon', 'spell', 'feature', 'item', 'custom'];
const ALL_SLOTS: Slot[] = ['action', 'bonus', 'reaction', 'free', 'special'];

export const ActionEconomyView = ({ character: c, derived: d }: Props) => {
  const library = useAppStore((s) => s.library);
  const basicActions = library.basicActions;
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const removeAction = useAppStore((s) => s.removeAction);
  const updateAction = useAppStore((s) => s.updateAction);
  const setGrantUsed = useAppStore((s) => s.setGrantUsed);
  const setSpecialResourceUsed = useAppStore((s) => s.setSpecialResourceUsed);
  const setSpellFreeUsed = useAppStore((s) => s.setSpellFreeUsed);
  const setItemUsed = useAppStore((s) => s.setItemUsed);
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const saveBasicActionEdit = useAppStore((s) => s.saveBasicActionEdit);
  const saveGrantedActionEdit = useAppStore((s) => s.saveGrantedActionEdit);
  const saveItemEdit = useAppStore((s) => s.saveItemEdit);
  const saveSpellEdit = useAppStore((s) => s.saveSpellEdit);
  const [editingActionId, setEditingActionId] = useState<string | null>(null);
  const [showSources, setShowSources] = useState(false);
  const [chargeSpendAmt, setChargeSpendAmt] = useState<Record<string, number>>({});
  const availableResources = useMemo(
    () => d.specialResources.map((r) => ({ id: r.id, name: r.name })),
    [d.specialResources],
  );

  const buildItemChargeSpend = (
    itemId: string | undefined,
  ): Entry['itemChargeSpend'] => {
    if (!itemId) return undefined;
    const item = (c.inventory ?? []).find((i) => i.id === itemId);
    if (!item?.usesFormula) return undefined;
    const max = evalFormula(item.usesFormula, {
      pb: d.pb,
      level: c.level,
      abilities: d.effectiveAbilities,
    });
    if (max <= 0) return undefined;
    const used = Math.max(0, Math.min(max, item.used ?? 0));
    return {
      itemId: item.id,
      itemName: item.name,
      used,
      max,
      reset: item.reset,
      resetLabel: item.resetLabel,
    };
  };

  const patchUiPrefs = (patch: Partial<NonNullable<Character['uiPrefs']>>) => {
    updateCharacter(c.id, { uiPrefs: { ...(c.uiPrefs ?? {}), ...patch } });
  };

  // Persistent filter sets per slot (e.g. turning "Basic" off stays off until turned back on)
  const filters = useMemo<Record<Slot, Set<SourceKey>>>(() => {
    const saved = c.uiPrefs?.actionEconomyFilters;
    return {
      action: new Set(saved?.action ?? ALL_SOURCES),
      bonus: new Set(saved?.bonus ?? ALL_SOURCES),
      reaction: new Set(saved?.reaction ?? ALL_SOURCES),
      free: new Set(saved?.free ?? ALL_SOURCES),
      special: new Set(saved?.special ?? ALL_SOURCES),
    };
  }, [c.uiPrefs?.actionEconomyFilters]);

  const collapsedSlots = useMemo(
    () => new Set<Slot>(c.uiPrefs?.actionEconomyCollapsedSlots ?? []),
    [c.uiPrefs?.actionEconomyCollapsedSlots],
  );
  const collapsedKeys = useMemo(
    () => new Set<string>(c.uiPrefs?.actionEconomyCollapsedKeys ?? []),
    [c.uiPrefs?.actionEconomyCollapsedKeys],
  );

  const toggle = (slot: Slot, src: SourceKey) => {
    const nextSlotSet = new Set(filters[slot]);
    if (nextSlotSet.has(src)) nextSlotSet.delete(src);
    else nextSlotSet.add(src);
    patchUiPrefs({
      actionEconomyFilters: {
        action: Array.from(slot === 'action' ? nextSlotSet : filters.action),
        bonus: Array.from(slot === 'bonus' ? nextSlotSet : filters.bonus),
        reaction: Array.from(slot === 'reaction' ? nextSlotSet : filters.reaction),
        free: Array.from(slot === 'free' ? nextSlotSet : filters.free),
        special: Array.from(slot === 'special' ? nextSlotSet : filters.special),
      },
    });
  };

  const toggleSlotCollapsed = (slot: Slot) => {
    const next = new Set(collapsedSlots);
    if (next.has(slot)) next.delete(slot);
    else next.add(slot);
    patchUiPrefs({ actionEconomyCollapsedSlots: Array.from(next) });
  };

  const toggleEntryCollapsed = (entryKey: string) => {
    const next = new Set(collapsedKeys);
    if (next.has(entryKey)) next.delete(entryKey);
    else next.add(entryKey);
    patchUiPrefs({ actionEconomyCollapsedKeys: Array.from(next) });
  };

  const actionBonus = (a: CharacterAction): { value: number; label: string } | null => {
    if (a.skill) {
      const skill = SKILLS.find((s) => s.id === a.skill);
      const ab = skill?.ability ?? 'str';
      const profTier = d.effectiveSkills[a.skill] ?? (a.proficient ? 'prof' : 'none');
      const pbAdd = profTier === 'expert' ? d.pb * 2 : profTier === 'prof' ? d.pb : 0;
      return {
        value:
          abilityMod(d.effectiveAbilities[ab]) +
          pbAdd +
          (d.effectiveBonuses.skills?.[a.skill] ?? 0) -
          d.exhaustionPenalty,
        label: `${skill?.name ?? a.skill}`,
      };
    }
    if (a.ability) {
      const ab = a.ability;
      const pbAdd = a.proficient ? d.pb : 0;
      return {
        value: abilityMod(d.effectiveAbilities[ab]) + pbAdd - d.exhaustionPenalty,
        label: ab.toUpperCase(),
      };
    }
    return null;
  };

  const buildResourceSpend = (
    res: Derived['specialResources'][number] | undefined,
    cost: number,
    labelOverride?: string,
  ): Entry['resourceSpend'] =>
    res
      ? {
          target: { kind: res.kind, id: res.id },
          resourceName: labelOverride ?? res.name,
          cost: Math.max(1, cost),
          remaining: res.remaining,
          max: res.max,
        }
      : undefined;

  const buckets: Record<Slot, Entry[]> = { action: [], bonus: [], reaction: [], free: [], special: [] };

  // Basic actions — sourced from the Library, filtered by character's enabledSources (or all when "Show sources" is ticked in Edit Mode)
  const visibleBasicActions = filterLibraryBySources(basicActions, 'basicActions', c, sheetEditMode && showSources);
  for (const rawBa of visibleBasicActions) {
    if (
      rawBa.slot !== 'action' &&
      rawBa.slot !== 'bonus' &&
      rawBa.slot !== 'reaction' &&
      rawBa.slot !== 'free' &&
      rawBa.slot !== 'special'
    ) continue;
    const localBa = c.basicActionOverrides?.[rawBa.id];
    const a = localBa ? { ...rawBa, ...localBa } : rawBa;
    const baSourcePack = getEntrySource(rawBa, 'basicActions');
    if (a.id === 'ba-unarmed' || a.name.toLowerCase() === 'unarmed strike') {
      const ua = d.combatBuffs.unarmedStrike;
      const abMod = abilityMod(d.effectiveAbilities[ua.ability]);
      const atkMod = abMod + d.pb - d.exhaustionPenalty;
      const dmgLabel =
        ua.dice === '1'
          ? `${Math.max(1, 1 + abMod)} ${ua.damageType}`
          : `${ua.dice}${formatMod(abMod)} ${ua.damageType}`;
      const uaHover = ua.source
        ? resolveGrantSourceHoverInfo({
            character: c,
            library,
            sourceKind: 'feature',
            sourceName: ua.source,
            entryName: 'Enhanced Unarmed Strike',
            entryKind: 'buff',
          })
        : null;
      buckets[a.slot].push({
        key: `basic:${a.id}`,
        name: a.name,
        sourceKey: 'basic',
        sourcePack: baSourcePack,
        source: ua.source
          ? `Basic Action · buffed by ${ua.source}${uaHover?.subFeatureTitle ? ` (${uaHover.subFeatureTitle})` : ''}`
          : localBa
          ? 'Basic Action (Local Override)'
          : 'Basic Action (Library)',
        hoverSource: uaHover,
        detail: `Atk ${formatMod(atkMod)} · ${dmgLabel}`,
        meta: ua.notes,
        description: a.description,
        onEditDescription: (newText, saveToLib) =>
          saveBasicActionEdit(c.id, a.id, { description: newText }, saveToLib),
      });
      continue;
    }
    buckets[a.slot].push({
      key: `basic:${a.id}`,
      name: a.name,
      sourceKey: 'basic',
      sourcePack: baSourcePack,
      source: localBa ? 'Basic Action (Local Override)' : 'Basic Action (Library)',
      meta: a.meta,
      description: a.description,
      onEditDescription: (newText, saveToLib) =>
        saveBasicActionEdit(c.id, a.id, { description: newText }, saveToLib),
    });
  }

  // Weapons (with Fighting Style & Great Weapon Master buffs)
  for (const it of c.inventory ?? []) {
    if (!it.weapon) continue;
    const w = it.weapon;
    const notesLower = `${it.name} ${it.notes ?? ''} ${it.description ?? ''}`.toLowerCase();
    const isRanged = /ammunition|shortbow|longbow|crossbow|sling|dart|blowgun/i.test(notesLower);
    const isHeavy = /\bheavy\b/i.test(notesLower);
    const isThrown = /\bthrown\b/i.test(notesLower);
    const isTwoHanded = /two-handed/i.test(notesLower);

    const archeryAdd = isRanged ? d.combatBuffs.archeryBonus : 0;
    const atk =
      abilityMod(d.effectiveAbilities[w.ability]) +
      (w.proficient ? d.pb : 0) +
      (w.bonus ?? 0) +
      archeryAdd -
      d.exhaustionPenalty;
    const dmgText = formatWeaponDamage(w, d.effectiveAbilities);
    const rangeText = formatWeaponRange(w);
    const aoeText = formatWeaponAoe(w);
    const saveText = formatWeaponSave(w, d.effectiveAbilities, d.pb);
    const buffTags: string[] = [];
    if (archeryAdd > 0) buffTags.push(`+${archeryAdd} Archery`);
    if (isHeavy && d.combatBuffs.heavyWeaponMasteryBonus > 0) {
      buffTags.push(`+${d.combatBuffs.heavyWeaponMasteryBonus} GWM on Attack action`);
    }
    if (!isRanged && !isTwoHanded && d.combatBuffs.duelingBonus > 0) {
      buffTags.push(`+${d.combatBuffs.duelingBonus} Dueling (1H)`);
    }
    if (isThrown && d.combatBuffs.thrownBonus > 0) {
      buffTags.push(`+${d.combatBuffs.thrownBonus} Thrown`);
    }

    const weaponRes = findDerivedResource(d.specialResources, w.resourceCost);
    buckets.action.push({
      key: `weapon:${it.id}`,
      weaponItem: it,
      name: it.name,
      sourceKey: 'weapon',
      source: it.equipped ? 'Weapon (equipped)' : 'Weapon',
      detail: `${saveText ?? `Atk ${formatMod(atk)}`} · ${dmgText} ${w.damageType}${aoeText ? ` · ${aoeText}` : ''}${rangeText ? ` · ${rangeText}` : ''}`,
      meta: buffTags.length > 0 ? buffTags.join(' · ') : it.notes,
      resourceSpend: w.resourceCost ? buildResourceSpend(weaponRes, w.resourceCost.amount) : undefined,
      itemChargeSpend: buildItemChargeSpend(it.id),
      description: it.description,
      onEditDescription: (newText, saveToLib) =>
        saveItemEdit(c.id, it.id, { description: newText }, saveToLib),
    });
  }

  // Custom character actions
  for (const a of c.actions ?? []) {
    const rawSlot = (a.actionTime ?? 'action') as ActionTime;
    const slot: Slot =
      rawSlot === 'bonus'
        ? 'bonus'
        : rawSlot === 'reaction'
        ? 'reaction'
        : rawSlot === 'free'
        ? 'free'
        : rawSlot === 'special'
        ? 'special'
        : 'action';
    const b = actionBonus(a);
    const parts: string[] = [];
    if (a.castTimeLabel) parts.push(a.castTimeLabel);
    if (a.range) parts.push(a.range);
    if (a.damageDice) parts.push(`${a.damageDice}${a.damageType ? ' ' + a.damageType : ''}`);
    if (a.saveAbility) parts.push(`Save ${a.saveAbility.toUpperCase()}${a.saveAbility2 ? '/' + a.saveAbility2.toUpperCase() : ''}`);
    const customActRes = findDerivedResource(d.specialResources, a.resourceCost);
    buckets[slot].push({
      key: `action:${a.id}`,
      customActionId: a.id,
      rawCustomAction: a,
      name: a.name,
      sourceKey: 'custom',
      source: 'Custom Action',
      detail: b ? `${b.label}: ${formatMod(b.value)}` : undefined,
      meta: parts.join(' · ') || undefined,
      resourceSpend: a.resourceCost ? buildResourceSpend(customActRes, a.resourceCost.amount) : undefined,
      description: a.description,
      onEditDescription: (newText, saveToLib) => {
        updateAction(c.id, a.id, { description: newText });
        if (saveToLib) {
          handleSaveCustomActionToLibrary({ ...a, description: newText });
        }
      },
    });
  }

  // Granted actions (from features/items)
  for (const a of d.grantedActions ?? []) {
    const rawSlot = (a.actionTime ?? 'action') as ActionTime;
    const slot: Slot =
      rawSlot === 'special'
        ? 'special'
        : rawSlot === 'free' ||
          (a.grantRef?.grantId && KNOWN_FREE_GRANT_IDS.has(a.grantRef.grantId))
        ? 'free'
        : rawSlot === 'bonus'
        ? 'bonus'
        : rawSlot === 'reaction'
        ? 'reaction'
        : 'action';
    const b = actionBonus(a as CharacterAction);
    const parts: string[] = [];
    if (a.castTimeLabel) parts.push(a.castTimeLabel);
    if (a.range) parts.push(a.range);
    if (a.damageDice) parts.push(`${a.damageDice}${a.damageType ? ' ' + a.damageType : ''}`);

    // Compute Save DC if the granted action calls for a saving throw
    let saveDcBadge: string | undefined;
    if (a.saveAbility) {
      const srcFeat =
        a.grantRef?.kind === 'feature'
          ? (c.features ?? []).find((f) => f.id === a.grantRef?.sourceId)
          : undefined;
      const chosenAsiAb = (srcFeat?.grants ?? []).find(
        (g): g is Extract<NonNullable<typeof srcFeat>['grants'][number], { kind: 'ability-choice' }> =>
          g.kind === 'ability-choice' && Boolean(g.chosenAbility),
      )?.chosenAbility;
      let dcAbility: AbilityKey | undefined = a.ability ?? chosenAsiAb;
      if (!dcAbility && srcFeat) {
        const descL = (a.description ?? '').toLowerCase();
        if (descL.includes('int/wis/cha') || descL.includes('mental')) {
          dcAbility = (['int', 'wis', 'cha'] as AbilityKey[]).reduce((best, cur) =>
            d.effectiveAbilities[cur] > d.effectiveAbilities[best] ? cur : best,
          'int');
        } else if (descL.includes('dex/int')) {
          dcAbility = d.effectiveAbilities.dex >= d.effectiveAbilities.int ? 'dex' : 'int';
        } else if (descL.includes('con save') || descL.includes('+ con')) {
          dcAbility = 'con';
        } else if (descL.includes('+ str')) {
          dcAbility = 'str';
        }
      }
      const dcVal = dcAbility ? 8 + d.pb + abilityMod(d.effectiveAbilities[dcAbility]) : null;
      const saveStr = `Save ${a.saveAbility.toUpperCase()}${a.saveAbility2 ? '/' + a.saveAbility2.toUpperCase() : ''}${dcVal !== null ? ` (DC ${dcVal})` : ''}`;
      parts.push(saveStr);
      if (!b && dcVal !== null) {
        saveDcBadge = `DC ${dcVal} ${a.saveAbility.toUpperCase()}`;
      }
    }

    const refKind = a.grantRef?.kind;
    const sourceKey: SourceKey = refKind === 'item' ? 'item' : 'feature';
    const hoverSource = resolveGrantSourceHoverInfo({
      character: c,
      library,
      sourceKind: refKind ?? 'feature',
      sourceId: a.grantRef?.sourceId,
      sourceName: a.grantedBy,
      grantId: a.grantRef?.grantId,
      entryName: a.name,
      entryKind: 'action',
    });
    const subLabel =
      hoverSource?.subFeatureTitle &&
      hoverSource.subFeatureTitle.toLowerCase() !== (a.grantedBy ?? '').trim().toLowerCase()
        ? ` · ${hoverSource.subFeatureTitle}`
        : '';

    // Live Unarmed Strike stat readout for Monk Bonus Unarmed Strike & Flurry of Blows
    let customDetail = b ? `${b.label}: ${formatMod(b.value)}` : saveDcBadge;
    if (
      a.grantRef?.grantId === 'g-monk-bonus-unarmed' ||
      a.grantRef?.grantId === 'g-monk-flurry'
    ) {
      const ua = d.combatBuffs.unarmedStrike;
      const abMod = abilityMod(d.effectiveAbilities[ua.ability]);
      const atkMod = abMod + d.pb - d.exhaustionPenalty;
      const hitsLabel = a.grantRef?.grantId === 'g-monk-flurry' ? (c.level >= 10 ? '3× ' : '2× ') : '';
      customDetail = `${hitsLabel}Atk ${formatMod(atkMod)} · ${ua.dice}${formatMod(abMod)}`;
    }

    // Detect if this granted action spends a shared Special Resource pool (explicit resourceCost first, then parent feature resourceCost, then standard class pools)
    let resourceSpend: Entry['resourceSpend'];
    if (a.resourceCost) {
      resourceSpend = buildResourceSpend(
        findDerivedResource(d.specialResources, a.resourceCost),
        a.resourceCost.amount,
      );
    }
    if (!resourceSpend && a.grantRef?.kind === 'feature') {
      const parentFeat = (c.features ?? []).find((f) => f.id === a.grantRef?.sourceId);
      if (parentFeat?.resourceCost) {
        resourceSpend = buildResourceSpend(
          findDerivedResource(d.specialResources, parentFeat.resourceCost),
          parentFeat.resourceCost.amount,
        );
      }
    }
    if (!resourceSpend) {
      const nameL = a.name.toLowerCase();
      const findRes = (match: (r: typeof d.specialResources[number]) => boolean) =>
        d.specialResources.find(match);
      const focusMatch = nameL.match(/(\d+)(?:\+|–\d+|-\d+)?\s*focus\s*pt/);
      const sorcMatch = nameL.match(/(\d+)(?:\+|–\d+|-\d+)?\s*(?:sorcery\s*pt|sp)/);
      if (focusMatch || a.grantRef?.grantId === 'g-monk-deflect') {
        resourceSpend = buildResourceSpend(
          findRes((r) => r.name === 'Focus Points'),
          focusMatch ? parseInt(focusMatch[1], 10) : 1,
          'Focus Pt',
        );
      } else if (sorcMatch) {
        resourceSpend = buildResourceSpend(
          findRes((r) => r.name === 'Sorcery Points'),
          parseInt(sorcMatch[1], 10),
          'SP',
        );
      } else if (nameL.includes('channel divinity')) {
        resourceSpend = buildResourceSpend(
          findRes((r) => r.name === 'Channel Divinity'),
          1,
          'Channel Divinity',
        );
      } else if (nameL.includes('wild shape')) {
        resourceSpend = buildResourceSpend(
          findRes((r) => r.name === 'Wild Shape'),
          1,
          'Wild Shape',
        );
      } else if (nameL.includes('bardic insp') || nameL.includes('bardic inspiration')) {
        resourceSpend = buildResourceSpend(
          findRes((r) => r.name === 'Bardic Inspiration'),
          1,
          'Bardic Insp.',
        );
      } else if (nameL.includes('1 rage')) {
        resourceSpend = buildResourceSpend(
          findRes((r) => r.name === 'Rage'),
          1,
          'Rage',
        );
      } else if (nameL.includes('psionic die')) {
        resourceSpend = buildResourceSpend(
          findRes((r) => r.name === 'Psionic Energy Dice'),
          1,
          'Psionic Die',
        );
      } else if (!a.grantUses?.formula && a.grantRef?.kind === 'feature') {
        const parentRes = findRes((r) => r.featureId === a.grantRef?.sourceId);
        if (parentRes && !parentRes.isPool) {
          resourceSpend = buildResourceSpend(parentRes, 1);
        }
      }
    }

    buckets[slot].push({
      key: `granted:${a.id}`,
      grantUses: a.grantUses,
      grantRef: a.grantRef,
      name: a.name,
      sourceKey,
      source: `Granted by ${a.grantedBy ?? 'feature'}${subLabel}`,
      hoverSource,
      detail: customDetail,
      meta: parts.join(' · ') || undefined,
      resourceSpend,
      itemChargeSpend:
        a.grantRef?.kind === 'item'
          ? buildItemChargeSpend(a.grantRef.sourceId)
          : undefined,
      description: a.description,
      onEditDescription: a.grantRef
        ? (newText, saveToLib) =>
            saveGrantedActionEdit(c.id, a.grantRef!, { description: newText }, saveToLib)
        : undefined,
    });
  }

  // Spells (deduplicated between character.spells and derived.grantedSpells)
  const classifySpellTime = (castingTime: string | undefined): Slot | null => {
    if (!castingTime) return null;
    const t = castingTime.toLowerCase();
    if (t.includes('reaction')) return 'reaction';
    if (t.includes('bonus')) return 'bonus';
    if (t.includes('action')) return 'action';
    // Irregular / long cast times (1 minute, 10 minutes, 1 hour, 8 hours, 24 hours, Ritual, Special)
    return 'special';
  };

  const grantMetaByKey = new Map<
    string,
    { grantUses?: GrantUses; grantRef?: GrantSourceRef; grantedBy: string }
  >();
  for (const gs of d.grantedSpells ?? []) {
    if (gs.grantRef) {
      grantMetaByKey.set(`${gs.grantRef.kind}:${gs.grantRef.sourceId}:${gs.grantRef.grantId}`, {
        grantUses: gs.grantUses,
        grantRef: gs.grantRef,
        grantedBy: gs.grantedBy,
      });
    }
  }

  const dedupedSpells: Array<
    SpellEntry & {
      grantedBy?: string;
      grantUses?: GrantUses;
      grantRef?: GrantSourceRef;
    }
  > = [];
  const materializedGrantKeys = new Set<string>();
  const seenSpellNames = new Set<string>();

  for (const sp of c.spells ?? []) {
    if (isSpellSourceOrphaned(sp, c).orphaned) continue;
    const lowerName = sp.name.trim().toLowerCase();
    if (seenSpellNames.has(lowerName)) {
      if (sp.linkedSource?.grantId) {
        materializedGrantKeys.add(
          `${sp.linkedSource.kind}:${sp.linkedSource.id}:${sp.linkedSource.grantId}`,
        );
      }
      continue;
    }
    seenSpellNames.add(lowerName);

    let grantUses = sp.freeUses;
    let grantRef: GrantSourceRef | undefined;
    let grantedBy =
      sp.linkedSource?.kind && sp.linkedSource.kind !== 'class'
        ? sp.linkedSource.name
        : sp.source && sp.source !== 'class'
        ? sp.sourceLabel
        : undefined;

    if (sp.linkedSource?.grantId) {
      const gKey = `${sp.linkedSource.kind}:${sp.linkedSource.id}:${sp.linkedSource.grantId}`;
      materializedGrantKeys.add(gKey);
      const meta = grantMetaByKey.get(gKey);
      if (meta) {
        grantUses = meta.grantUses ?? grantUses;
        grantRef = meta.grantRef;
        grantedBy = meta.grantedBy || grantedBy;
      } else if (sp.linkedSource.kind === 'feature' || sp.linkedSource.kind === 'item') {
        grantRef = {
          kind: sp.linkedSource.kind,
          sourceId: sp.linkedSource.id,
          grantId: sp.linkedSource.grantId,
        };
      }
    } else {
      // Also check if d.grantedSpells has a grant for this same spell name
      const matchingGranted = (d.grantedSpells ?? []).find(
        (gs) => gs.name.trim().toLowerCase() === lowerName,
      );
      if (matchingGranted) {
        if (matchingGranted.grantRef) {
          materializedGrantKeys.add(
            `${matchingGranted.grantRef.kind}:${matchingGranted.grantRef.sourceId}:${matchingGranted.grantRef.grantId}`,
          );
        }
        grantUses = matchingGranted.grantUses ?? grantUses;
        grantRef = matchingGranted.grantRef ?? grantRef;
        grantedBy = matchingGranted.grantedBy || grantedBy;
      }
    }

    dedupedSpells.push({
      ...sp,
      grantedBy,
      grantUses,
      grantRef,
    });
  }

  for (const gs of d.grantedSpells ?? []) {
    const gKey = gs.grantRef
      ? `${gs.grantRef.kind}:${gs.grantRef.sourceId}:${gs.grantRef.grantId}`
      : '';
    if (gKey && materializedGrantKeys.has(gKey)) continue;
    const lowerName = gs.name.trim().toLowerCase();
    if (seenSpellNames.has(lowerName)) continue;
    seenSpellNames.add(lowerName);
    dedupedSpells.push(gs);
  }

  for (const s of dedupedSpells) {
    const slot = classifySpellTime(s.castingTime);
    if (!slot) continue;
    const spLower = s.name.trim().toLowerCase();
    let effectiveRange = s.range;
    const buffNotes: string[] = [];

    for (const f of c.features ?? []) {
      const effFeatLvl = f.source === 'class' ? c.level : Math.max(1, c.level);
      if ((f.level ?? 1) > effFeatLvl) continue;
      const fLower = (f.name ?? '').trim().toLowerCase();
      if ((f.id === 'feat-telekinetic' || fLower === 'telekinetic') && spLower === 'mage hand') {
        const m = (s.range ?? '').match(/(\d+)\s*(?:feet|ft)/i);
        if (m) {
          const base = Number(m[1]);
          effectiveRange = `${base + 30} ft (${base}+30 ft)`;
        }
        buffNotes.push('No V/S · Invisible hand (Minor Telekinesis)');
      }
      if ((f.id === 'feat-telepathic' || fLower === 'telepathic') && spLower === 'detect thoughts') {
        buffNotes.push('No components (Telepathic)');
      }
      if (
        (f.id === 'feat-spell-sniper' || fLower === 'spell sniper') &&
        /(?:ranged|melee)\s+spell\s+attack|spell\s+attack/i.test(s.description ?? '')
      ) {
        const m = (s.range ?? '').match(/(\d+)\s*(?:feet|ft)/i);
        if (m && Number(m[1]) >= 10) {
          const base = Number(m[1]);
          effectiveRange = `${base + 60} ft (${base}+60 ft)`;
          buffNotes.push('Ignores Cover · No Melee Disadv.');
        }
      }
    }

    const parts: string[] = [];
    parts.push(s.level === 0 ? 'Cantrip' : `Lv ${s.level}`);
    if (slot === 'special' && s.castingTime) parts.push(s.castingTime);
    if (s.ritual) parts.push('Ritual');
    if (effectiveRange) parts.push(effectiveRange);
    if (s.concentration) parts.push('Concentration');
    if (buffNotes.length > 0) parts.push(...buffNotes);

    const srcKind =
      s.grantRef?.kind ??
      s.linkedSource?.kind ??
      (s.source === 'item' ? 'item' : s.source === 'class' ? 'class' : s.grantedBy ? 'feature' : undefined);
    const srcId = s.grantRef?.sourceId ?? s.linkedSource?.id;
    const srcName = s.grantedBy ?? s.linkedSource?.name ?? s.sourceLabel;
    const gId = s.grantRef?.grantId ?? s.linkedSource?.grantId;

    const hoverSource =
      srcName || srcKind === 'class'
        ? resolveGrantSourceHoverInfo({
            character: c,
            library,
            sourceKind: srcKind,
            sourceId: srcId,
            sourceName: srcName,
            grantId: gId,
            entryName: s.name,
            entryKind: 'spell',
            spellLevel: s.level,
          })
        : null;

    const displaySource = s.grantedBy
      ? `Spell · granted by ${s.grantedBy}${
          hoverSource?.subFeatureTitle &&
          hoverSource.subFeatureTitle.toLowerCase() !== s.grantedBy.toLowerCase()
            ? ` (${hoverSource.subFeatureTitle})`
            : ''
        }`
      : hoverSource?.sourceName
      ? `Spell · ${hoverSource.sourceName}${
          hoverSource.subFeatureTitle &&
          hoverSource.subFeatureTitle.toLowerCase() !== hoverSource.sourceName.toLowerCase()
            ? ` (${hoverSource.subFeatureTitle})`
            : ''
        }`
      : 'Spell';

    const spellRes = findDerivedResource(d.specialResources, s.resourceCost);
    const spellEntry: Entry = {
      key: `spell:${s.id}`,
      grantUses: s.grantUses,
      grantRef: s.grantRef,
      spellFreeId: !s.grantRef && s.freeUses?.formula ? s.id : undefined,
      name: s.name,
      sourceKey: 'spell',
      sourcePack: s.sourcePack,
      source: displaySource,
      hoverSource,
      meta: parts.join(' · '),
      resourceSpend: s.resourceCost ? buildResourceSpend(spellRes, s.resourceCost.amount) : undefined,
      itemChargeSpend:
        srcKind === 'item' ? buildItemChargeSpend(srcId) : undefined,
      description: s.description,
      onEditDescription: (newText, saveToLib) =>
        saveSpellEdit(c.id, s.id, { name: s.name, description: newText }, saveToLib),
    };
    buckets[slot].push(spellEntry);
    // Also list ritual-tagged combat spells (e.g. Detect Magic) under Rituals & Special so all rituals live together
    if (s.ritual && slot !== 'special') {
      buckets.special.push({
        ...spellEntry,
        key: `spell-ritual:${s.id}`,
        meta: [`${s.castingTime} (+10 min Ritual)`, ...parts.filter((p) => p !== 'Ritual')].join(' · '),
      });
    }
  }

  // Drag-and-reorder state (columns + per-slot action cards) with live WYSIWYG preview
  const { isHidden, hidePanel, unhidePanel, showAll, hiddenList } = useHiddenPanels(c, 'actionEconomy');
  const ACTION_PANEL_LABELS: Record<string, string> = {
    resources: 'Resources Bar',
    action: 'Actions',
    bonus: 'Bonus Actions',
    reaction: 'Reactions',
    free: 'Free Actions',
    special: 'Rituals & Special',
  };
  const [dragArmedSlot, setDragArmedSlot] = useState<Slot | null>(null);
  const [draggedSlot, setDraggedSlot] = useState<Slot | null>(null);
  const [liveSlotOrder, setLiveSlotOrder] = useState<Slot[] | null>(null);

  const [dragArmedEntryKey, setDragArmedEntryKey] = useState<string | null>(null);
  const [draggedEntry, setDraggedEntry] = useState<{ slot: Slot; key: string } | null>(null);
  const [liveEntryOrder, setLiveEntryOrder] = useState<string[] | null>(null);

  const orderedSlots = useMemo<Slot[]>(() => {
    const saved = (c.uiPrefs?.actionEconomySlotOrder ?? []).filter((s): s is Slot =>
      ALL_SLOTS.includes(s as Slot),
    );
    const seen = new Set<Slot>(saved);
    return [...saved, ...ALL_SLOTS.filter((s) => !seen.has(s))];
  }, [c.uiPrefs?.actionEconomySlotOrder]);

  const savedEntryOrders = c.uiPrefs?.actionEconomyOrder ?? {};

  const sortSlotEntries = (slot: Slot, list: Entry[]): Entry[] => {
    const saved = savedEntryOrders[slot];
    if (!saved || saved.length === 0) return list;
    const rank = new Map<string, number>(saved.map((k, idx) => [k, idx]));
    return [...list].sort((a, b) => {
      const ra = rank.has(a.key) ? rank.get(a.key)! : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.key) ? rank.get(b.key)! : Number.MAX_SAFE_INTEGER;
      return ra - rb;
    });
  };

  const liveSlotOrderRef = useRef<Slot[] | null>(null);
  liveSlotOrderRef.current = liveSlotOrder;
  const liveEntryOrderRef = useRef<string[] | null>(null);
  liveEntryOrderRef.current = liveEntryOrder;
  const draggedEntryRef = useRef<{ slot: Slot; key: string } | null>(null);
  draggedEntryRef.current = draggedEntry;

  const commitSlotOrder = () => {
    const order = liveSlotOrderRef.current;
    if (order) {
      patchUiPrefs({ actionEconomySlotOrder: order });
    }
    liveSlotOrderRef.current = null;
    setDraggedSlot(null);
    setLiveSlotOrder(null);
    setDragArmedSlot(null);
  };

  const commitEntryOrder = (slot: Slot, fullSortedEntries: Entry[]) => {
    const order = liveEntryOrderRef.current;
    const curDragged = draggedEntryRef.current;
    if (order && curDragged?.slot === slot) {
      // Merge visible reordered keys back into full slot order (keeping filtered-out entries in place)
      const visibleSet = new Set(order);
      let vi = 0;
      const merged = fullSortedEntries.map((e) =>
        visibleSet.has(e.key) ? order[vi++] ?? e.key : e.key,
      );
      patchUiPrefs({
        actionEconomyOrder: {
          ...savedEntryOrders,
          [slot]: merged,
        },
      });
    }
    liveEntryOrderRef.current = null;
    draggedEntryRef.current = null;
    setDraggedEntry(null);
    setLiveEntryOrder(null);
    setDragArmedEntryKey(null);
  };

  const allEntryKeys = [
    ...buckets.action.map((e) => e.key),
    ...buckets.bonus.map((e) => e.key),
    ...buckets.reaction.map((e) => e.key),
    ...buckets.free.map((e) => e.key),
    ...buckets.special.map((e) => e.key),
  ];
  const allEntriesMinimized =
    allEntryKeys.length > 0 && allEntryKeys.every((k) => collapsedKeys.has(k));
  const allSlotsCollapsed = ALL_SLOTS.every((s) => collapsedSlots.has(s));

  const expandAllActions = () => {
    patchUiPrefs({
      actionEconomyCollapsedSlots: [],
      actionEconomyCollapsedKeys: [],
    });
  };

  const minimizeAllActions = () => {
    patchUiPrefs({
      actionEconomyCollapsedSlots: [],
      actionEconomyCollapsedKeys: allEntryKeys,
    });
  };

  const collapseAllActionSlots = () => {
    patchUiPrefs({
      actionEconomyCollapsedSlots: ALL_SLOTS,
      actionEconomyCollapsedKeys: allEntryKeys,
    });
  };

  const setSlotEntriesCollapsed = (slot: Slot, slotEntries: Entry[], collapse: boolean) => {
    const next = new Set(collapsedKeys);
    for (const e of slotEntries) {
      if (collapse) next.add(e.key);
      else next.delete(e.key);
    }
    const nextSlots = new Set(collapsedSlots);
    if (!collapse) nextSlots.delete(slot);
    patchUiPrefs({
      actionEconomyCollapsedKeys: Array.from(next),
      actionEconomyCollapsedSlots: Array.from(nextSlots),
    });
  };

  const handleSaveCustomActionToLibrary = (a: CharacterAction) => {
    const slot: Slot =
      a.actionTime === 'bonus' || a.actionTime === 'reaction' || a.actionTime === 'free' || a.actionTime === 'special'
        ? a.actionTime
        : 'action';
    const meta = [a.castTimeLabel, a.range, a.damageDice ? `${a.damageDice} ${a.damageType ?? ''}`.trim() : '']
      .filter(Boolean)
      .join(' · ');
    addLibraryEntry('basicActions', {
      name: a.name,
      slot,
      meta: meta || undefined,
      description: a.description || a.name,
    });
    toast.success(`Saved "${a.name}" to Basic Actions Library`);
  };

  return (
    <PopoverTriggerModeProvider mode="click">
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-ink/20 bg-parchment-light/80 px-3.5 py-2">
        <p className="text-xs italic text-ink-faded flex-1 min-w-[240px]">
          Every action, bonus action, reaction, and free action available to {c.name}. Filter toggles (like Basic) and minimize/expand state are remembered automatically.
        </p>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={expandAllActions}
            disabled={collapsedKeys.size === 0 && collapsedSlots.size === 0}
            className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
          >
            <ChevronsUpDown className="mr-1 h-3.5 w-3.5" />
            Expand All
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={minimizeAllActions}
            disabled={allEntriesMinimized && collapsedSlots.size === 0}
            className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
            title="Minimize all action cards so only names and attack/DC stats show"
          >
            <ChevronsDownUp className="mr-1 h-3.5 w-3.5" />
            Minimize All
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={collapseAllActionSlots}
            disabled={allSlotsCollapsed}
            className="h-7 px-2.5 text-xs border-ink/35 bg-parchment hover:bg-secondary"
            title="Fold Actions, Bonus Actions, and Reactions sections"
          >
            Fold Sections
          </Button>
          {sheetEditMode && (
            <label
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-sm border border-oxblood/40 bg-parchment-light text-xs font-display text-oxblood-deep cursor-pointer select-none"
              title="Show Source Pack badges (e.g. 2024 SRD, 2014 5e, Homebrew) and display basic actions from all sources"
            >
              <input
                type="checkbox"
                checked={showSources}
                onChange={(ev) => setShowSources(ev.target.checked)}
                className="accent-oxblood"
              />
              <span>Show sources</span>
            </label>
          )}
          <SheetCreatorDialog
            characterId={c.id}
            mode="action"
            defaultTab="custom"
            buttonLabel="Create Custom Action"
          />
        </div>
      </div>

      {/* Active Combat & Special Resources Bar (Focus Points, Rage, Sorcery Points, Channel Divinity, etc.) */}
      {d.specialResources.length > 0 && !isHidden('resources') && (
        <div className="parchment-panel rounded-md p-2.5">
          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <span className="font-display text-xs uppercase tracking-wider text-oxblood-deep flex items-center gap-1 mr-1">
              <Zap className="h-3.5 w-3.5" /> Resources:
            </span>
            {d.specialResources.map((res) => (
              <div
                key={res.id}
                className="flex items-center gap-2 rounded-sm border border-ink/25 bg-parchment-light/90 px-2 py-1 text-xs"
                title={res.rechargeNote ? `${res.featureName} · ${res.rechargeNote}` : res.featureName}
              >
                <span className="font-display font-semibold text-ink">{res.name}</span>
                {res.dieBadge && (
                  <span className="rounded-sm bg-oxblood/10 border border-oxblood/30 px-1 py-0.2 text-[0.62rem] font-semibold text-oxblood-deep">
                    {res.dieBadge}
                  </span>
                )}
                <span className="font-display font-semibold text-oxblood-deep">
                  {res.remaining}/{res.max}
                </span>
                {!res.isPool && res.max <= 10 && (
                  <Pips
                    total={res.max}
                    used={res.used}
                    shape="square"
                    onChange={(u) => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, u)}
                  />
                )}
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={res.remaining <= 0}
                    onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.min(res.max, res.used + 1))}
                    className="rounded-sm border border-oxblood/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-oxblood-deep hover:bg-oxblood/10 disabled:opacity-40"
                    title={`Spend 1 ${res.name}`}
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    disabled={res.used <= 0}
                    onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.max(0, res.used - 1))}
                    className="rounded-sm border border-forest/40 px-1.5 py-0.2 text-[0.65rem] font-semibold text-forest hover:bg-forest/10 disabled:opacity-40"
                    title={`Restore 1 ${res.name}`}
                  >
                    +1
                  </button>
                </div>
              </div>
            ))}
            <div className="ml-auto">
              <HidePanelButton label="Resources Bar" onHide={() => hidePanel('resources')} />
            </div>
          </div>
        </div>
      )}

      <div
        className="grid gap-3 md:grid-cols-2 xl:grid-cols-4 items-start"
        onDragOver={(ev) => {
          if (draggedSlot) ev.preventDefault();
        }}
        onDrop={(ev) => {
          if (draggedSlot) {
            ev.preventDefault();
            commitSlotOrder();
          }
        }}
      >
        {(liveSlotOrder ?? orderedSlots).filter((slot) => !isHidden(slot)).map((slot) => {
          const active = filters[slot];
          const fullSorted = sortSlotEntries(slot, buckets[slot]);
          const filteredSorted = fullSorted.filter((e) => active.has(e.sourceKey) && !isHidden(`entry:${e.key}`));
          const entries =
            draggedEntry?.slot === slot && liveEntryOrder
              ? liveEntryOrder
                  .map((k) => filteredSorted.find((e) => e.key === k))
                  .filter((e): e is Entry => Boolean(e))
              : filteredSorted;
          const meta = SLOT_META[slot];
          const Icon = meta.icon;
          const isSlotCollapsed = collapsedSlots.has(slot);
          const allSlotEntriesMinimized =
            entries.length > 0 && entries.every((e) => collapsedKeys.has(e.key));
          const isSlotDragging = draggedSlot === slot;

          return (
            <section
              key={slot}
              data-dnd-ae-slot={slot}
              draggable={sheetEditMode && dragArmedSlot === slot && !draggedEntry}
              onDragStart={(ev) => {
                if (!sheetEditMode || dragArmedSlot !== slot || draggedEntry) {
                  ev.preventDefault();
                  return;
                }
                setDraggedSlot(slot);
                liveSlotOrderRef.current = orderedSlots;
                setLiveSlotOrder(orderedSlots);
                ev.dataTransfer.effectAllowed = 'move';
                ev.dataTransfer.setData('text/plain', `slot:${slot}`);
              }}
              onDragEnter={(ev) => {
                if (!sheetEditMode || !draggedSlot || draggedSlot === slot) return;
                ev.preventDefault();
                setLiveSlotOrder((cur) => {
                  const next = moveItemToTarget(cur ?? orderedSlots, draggedSlot, slot);
                  liveSlotOrderRef.current = next;
                  return next;
                });
              }}
              onDragOver={(ev) => {
                if (!sheetEditMode || !draggedSlot) return;
                ev.preventDefault();
                ev.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(ev) => {
                if (!sheetEditMode || !draggedSlot) return;
                ev.preventDefault();
                commitSlotOrder();
              }}
              onDragEnd={() => {
                liveSlotOrderRef.current = null;
                setDraggedSlot(null);
                setLiveSlotOrder(null);
                setDragArmedSlot(null);
              }}
              onMouseUp={() => {
                if (dragArmedSlot === slot) setDragArmedSlot(null);
              }}
              onTouchStart={(ev) => {
                if (!sheetEditMode) return;
                startTouchHoldDrag(ev, {
                  onActivate: () => {
                    setDraggedSlot(slot);
                    liveSlotOrderRef.current = orderedSlots;
                    setLiveSlotOrder(orderedSlots);
                  },
                  onMove: (clientX, clientY) => {
                    const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
                    const targetSlot = el?.closest('[data-dnd-ae-slot]')?.getAttribute('data-dnd-ae-slot') as Slot | null;
                    if (targetSlot && targetSlot !== slot) {
                      setLiveSlotOrder((cur) => {
                        const next = moveItemToTarget(cur ?? orderedSlots, slot, targetSlot);
                        liveSlotOrderRef.current = next;
                        return next;
                      });
                    }
                  },
                  onEnd: () => commitSlotOrder(),
                });
              }}
              className={cn(
                'parchment-panel rounded-md p-4 transition-all',
                isSlotDragging &&
                  'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
              )}
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1 min-w-0">
                    {sheetEditMode && (
                      <span
                        onMouseDown={() => setDragArmedSlot(slot)}
                        className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none shrink-0"
                        title="Drag to reorder column"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleSlotCollapsed(slot)}
                      className={cn(
                        'font-display text-lg flex items-center gap-1.5 text-left select-none hover:opacity-80',
                        meta.tint,
                      )}
                      title={isSlotCollapsed ? `Expand ${meta.label}` : `Fold ${meta.label}`}
                    >
                      {isSlotCollapsed ? (
                        <ChevronRight className="h-4 w-4 text-ink-faded" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-ink-faded" />
                      )}
                      <Icon className="h-4 w-4" />
                      <span>{meta.label}</span>
                      <span className="text-xs text-ink-faded font-sans">({entries.length})</span>
                    </button>
                    {isSlotDragging && (
                      <span className="rounded-sm bg-oxblood px-1.5 py-0.5 text-[0.58rem] font-display uppercase text-primary-foreground">
                        Drop here
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {entries.length > 0 && !isSlotCollapsed && (
                      <button
                        type="button"
                        onClick={() =>
                          setSlotEntriesCollapsed(slot, entries, !allSlotEntriesMinimized)
                        }
                        className="rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-[0.65rem] font-display text-ink-faded hover:text-ink hover:bg-secondary transition-colors"
                        title={
                          allSlotEntriesMinimized
                            ? `Expand all ${meta.label.toLowerCase()}`
                            : `Minimize all ${meta.label.toLowerCase()}`
                        }
                      >
                        {allSlotEntriesMinimized ? 'Expand' : 'Minimize'}
                      </button>
                    )}
                    <SheetCreatorDialog
                      characterId={c.id}
                      mode="action"
                      defaultTab="custom"
                      defaultActionSlot={slot}
                      buttonLabel="Add"
                    />
                    <HidePanelButton label={meta.label} onHide={() => hidePanel(slot)} />
                  </div>
                </div>

                {!isSlotCollapsed && (
                  <>
                    <div className="ink-divider my-2" />
                    <div className="flex flex-wrap gap-1 mb-2">
                      {ALL_SOURCES.map((src) => {
                        const on = active.has(src);
                        return (
                          <button
                            key={src}
                            type="button"
                            onClick={() => toggle(slot, src)}
                            className={cn(
                              'text-[0.65rem] uppercase tracking-wider px-1.5 py-0.5 rounded-sm border transition-colors',
                              on
                                ? 'bg-ink text-parchment border-ink'
                                : 'bg-transparent text-ink-faded border-ink/30 hover:border-ink/60',
                            )}
                          >
                            {SOURCE_META[src].label}
                          </button>
                        );
                      })}
                    </div>
                    {entries.length === 0 ? (
                      <p className="text-xs italic text-ink-faded">Nothing available.</p>
                    ) : (
                      <ul
                        className="space-y-2"
                        onDragOver={(ev) => {
                          if (draggedEntry?.slot === slot) ev.preventDefault();
                        }}
                        onDrop={(ev) => {
                          if (draggedEntry?.slot === slot) {
                            ev.preventDefault();
                            ev.stopPropagation();
                            commitEntryOrder(slot, fullSorted);
                          }
                        }}
                      >
                        {entries.map((e) => {
                          const isEntryCollapsed = collapsedKeys.has(e.key);
                          const isEntryDragging =
                            draggedEntry?.slot === slot && draggedEntry.key === e.key;
                          return (
                            <li
                              key={e.key}
                              data-dnd-ae-entry-slot={slot}
                              data-dnd-ae-entry-key={e.key}
                              draggable={sheetEditMode && dragArmedEntryKey === e.key}
                              onDragStart={(ev) => {
                                if (!sheetEditMode || dragArmedEntryKey !== e.key) {
                                  ev.preventDefault();
                                  return;
                                }
                                ev.stopPropagation();
                                const nextDragged = { slot, key: e.key };
                                draggedEntryRef.current = nextDragged;
                                const initialKeys = filteredSorted.map((x) => x.key);
                                liveEntryOrderRef.current = initialKeys;
                                setDraggedEntry(nextDragged);
                                setLiveEntryOrder(initialKeys);
                                ev.dataTransfer.effectAllowed = 'move';
                                ev.dataTransfer.setData('text/plain', e.key);
                              }}
                              onDragEnter={(ev) => {
                                if (!sheetEditMode || !draggedEntry || draggedEntry.slot !== slot || draggedEntry.key === e.key) return;
                                ev.preventDefault();
                                ev.stopPropagation();
                                setLiveEntryOrder((cur) => {
                                  const next = moveItemToTarget(
                                    cur ?? filteredSorted.map((x) => x.key),
                                    draggedEntry.key,
                                    e.key,
                                  );
                                  liveEntryOrderRef.current = next;
                                  return next;
                                });
                              }}
                              onDragOver={(ev) => {
                                if (!sheetEditMode || !draggedEntry || draggedEntry.slot !== slot) return;
                                ev.preventDefault();
                                ev.stopPropagation();
                                ev.dataTransfer.dropEffect = 'move';
                              }}
                              onDrop={(ev) => {
                                if (!sheetEditMode || !draggedEntry || draggedEntry.slot !== slot) return;
                                ev.preventDefault();
                                ev.stopPropagation();
                                commitEntryOrder(slot, fullSorted);
                              }}
                              onDragEnd={(ev) => {
                                ev.stopPropagation();
                                liveEntryOrderRef.current = null;
                                draggedEntryRef.current = null;
                                setDraggedEntry(null);
                                setLiveEntryOrder(null);
                                setDragArmedEntryKey(null);
                              }}
                              onMouseUp={() => {
                                if (dragArmedEntryKey === e.key) setDragArmedEntryKey(null);
                              }}
                              onTouchStart={(ev) => {
                                if (!sheetEditMode) return;
                                ev.stopPropagation();
                                const initialKeys = filteredSorted.map((x) => x.key);
                                startTouchHoldDrag(ev, {
                                  onActivate: () => {
                                    const nextDragged = { slot, key: e.key };
                                    draggedEntryRef.current = nextDragged;
                                    liveEntryOrderRef.current = initialKeys;
                                    setDraggedEntry(nextDragged);
                                    setLiveEntryOrder(initialKeys);
                                  },
                                  onMove: (clientX, clientY) => {
                                    const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
                                    const li = el?.closest(`[data-dnd-ae-entry-slot="${slot}"]`) as HTMLElement | null;
                                    const targetKey = li?.getAttribute('data-dnd-ae-entry-key');
                                    if (targetKey && targetKey !== e.key) {
                                      setLiveEntryOrder((cur) => {
                                        const next = moveItemToTarget(cur ?? initialKeys, e.key, targetKey);
                                        liveEntryOrderRef.current = next;
                                        return next;
                                      });
                                    }
                                  },
                                  onEnd: () => commitEntryOrder(slot, fullSorted),
                                });
                              }}
                              className={cn(
                                'stat-block rounded-sm p-2 transition-all',
                                isEntryDragging &&
                                  'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
                              )}
                            >
                              <div className="flex items-start gap-1">
                                {sheetEditMode && (
                                  <span
                                    onMouseDown={(ev) => {
                                      ev.stopPropagation();
                                      setDragArmedEntryKey(e.key);
                                    }}
                                    className="mt-0.5 cursor-grab active:cursor-grabbing text-ink-faded/60 hover:text-oxblood-deep flex-shrink-0 select-none"
                                    title="Drag to reorder action"
                                  >
                                    <GripVertical className="h-3.5 w-3.5" />
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => toggleEntryCollapsed(e.key)}
                                  className="mt-0.5 text-ink-faded hover:text-ink flex-shrink-0"
                                  aria-label={isEntryCollapsed ? 'Expand action' : 'Minimize action'}
                                  title={isEntryCollapsed ? 'Expand details' : 'Minimize details'}
                                >
                                  {isEntryCollapsed ? (
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <div className="flex-1 min-w-0">
                                  <div
                                    onClick={() => toggleEntryCollapsed(e.key)}
                                    className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 cursor-pointer select-none"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                      <span className="font-display text-sm text-ink leading-snug break-words">
                                        {e.name}
                                      </span>
                                      {sheetEditMode && showSources && (e.sourcePack || e.source) && (
                                        <span className="rounded-full border border-oxblood/35 bg-oxblood/10 px-1.5 py-0.2 text-[0.6rem] font-display text-oxblood-deep flex-shrink-0">
                                          {e.sourcePack || e.source}
                                        </span>
                                      )}
                                      {isEntryDragging && (
                                        <span className="rounded-sm bg-oxblood px-1 py-0.2 text-[0.55rem] font-display uppercase text-primary-foreground flex-shrink-0">
                                          Drop
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {e.detail && (
                                        <span className="font-display text-[0.72rem] text-ink leading-snug">
                                          {e.detail}
                                        </span>
                                      )}
                                      {sheetEditMode && (
                                        <span onClick={(ev) => ev.stopPropagation()}>
                                          <HidePanelButton
                                            label={e.name}
                                            onHide={() => hidePanel(`entry:${e.key}`)}
                                          />
                                        </span>
                                      )}
                                      {e.customActionId && e.rawCustomAction && (
                                        <div
                                          className="flex items-center gap-0.5"
                                          onClick={(ev) => ev.stopPropagation()}
                                        >
                                        {sheetEditMode && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setEditingActionId((cur) =>
                                                cur === e.customActionId ? null : e.customActionId!,
                                              )
                                            }
                                            className={cn(
                                              'rounded p-0.5 transition-colors',
                                              editingActionId === e.customActionId
                                                ? 'text-oxblood-deep bg-oxblood/15'
                                                : 'text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10',
                                            )}
                                            title="Edit custom action fields"
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSaveCustomActionToLibrary(e.rawCustomAction!)
                                          }
                                          className="rounded p-0.5 text-ink-faded hover:text-royal hover:bg-royal/10"
                                          title="Save to Codex Library (Basic Actions)"
                                        >
                                          <BookMarked className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => removeAction(c.id, e.customActionId!)}
                                          className="rounded p-0.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                                          title="Remove custom action"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  {sheetEditMode &&
                                    e.customActionId &&
                                    e.rawCustomAction &&
                                    editingActionId === e.customActionId && (
                                      <div
                                        className="mt-1.5 rounded-sm border border-oxblood/30 bg-parchment p-2 space-y-1.5 text-xs"
                                        onClick={(ev) => ev.stopPropagation()}
                                      >
                                        <div className="grid grid-cols-2 gap-1.5">
                                          <Input
                                            value={e.rawCustomAction.name}
                                            onChange={(ev) =>
                                              updateAction(c.id, e.customActionId!, {
                                                name: ev.target.value,
                                              })
                                            }
                                            placeholder="Action name"
                                            className="h-7 text-xs font-display bg-parchment-light"
                                          />
                                          <select
                                            value={e.rawCustomAction.actionTime ?? 'action'}
                                            onChange={(ev) =>
                                              updateAction(c.id, e.customActionId!, {
                                                actionTime: ev.target.value as ActionTime,
                                              })
                                            }
                                            className="h-7 rounded-sm border border-ink/35 bg-parchment-light px-1.5 text-xs"
                                          >
                                            <option value="action">Action</option>
                                            <option value="bonus">Bonus Action</option>
                                            <option value="reaction">Reaction</option>
                                            <option value="free">Free Action</option>
                                            <option value="special">Rituals &amp; Special</option>
                                          </select>
                                        </div>
                                        {e.rawCustomAction.actionTime === 'special' && (
                                          <Input
                                            value={e.rawCustomAction.castTimeLabel ?? ''}
                                            onChange={(ev) =>
                                              updateAction(c.id, e.customActionId!, {
                                                castTimeLabel: ev.target.value || undefined,
                                              })
                                            }
                                            placeholder="Cast time (e.g. 10 minutes, 1 hour, Ritual)"
                                            className="h-7 text-xs bg-parchment-light"
                                          />
                                        )}
                                        <div className="grid grid-cols-3 gap-1.5">
                                          <Input
                                            value={e.rawCustomAction.range ?? ''}
                                            onChange={(ev) =>
                                              updateAction(c.id, e.customActionId!, {
                                                range: ev.target.value || undefined,
                                              })
                                            }
                                            placeholder="Range (5 ft)"
                                            className="h-7 text-xs bg-parchment-light"
                                          />
                                          <Input
                                            value={e.rawCustomAction.damageDice ?? ''}
                                            onChange={(ev) =>
                                              updateAction(c.id, e.customActionId!, {
                                                damageDice: ev.target.value || undefined,
                                              })
                                            }
                                            placeholder="Dice (1d8)"
                                            className="h-7 text-xs bg-parchment-light"
                                          />
                                          <Input
                                            value={e.rawCustomAction.damageType ?? ''}
                                            onChange={(ev) =>
                                              updateAction(c.id, e.customActionId!, {
                                                damageType: ev.target.value || undefined,
                                              })
                                            }
                                            placeholder="Dmg type"
                                            className="h-7 text-xs bg-parchment-light"
                                          />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                          <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded">
                                            Save:
                                            <select
                                              value={e.rawCustomAction.saveAbility ?? ''}
                                              onChange={(ev) =>
                                                updateAction(c.id, e.customActionId!, {
                                                  saveAbility: (ev.target.value || undefined) as AbilityKey | undefined,
                                                })
                                              }
                                              className="h-6 rounded-sm border border-ink/35 bg-parchment-light px-1 text-xs uppercase"
                                            >
                                              <option value="">None</option>
                                              {ABILITY_KEYS.map((ab) => (
                                                <option key={ab} value={ab}>
                                                  {ab}
                                                </option>
                                              ))}
                                            </select>
                                          </label>
                                        </div>
                                        {(availableResources.length > 0 ||
                                          e.rawCustomAction.resourceCost) && (
                                          <ResourceCostPicker
                                            value={e.rawCustomAction.resourceCost}
                                            onChange={(resourceCost) =>
                                              updateAction(c.id, e.customActionId!, {
                                                resourceCost,
                                              })
                                            }
                                            resources={availableResources}
                                            label="Resource Cost"
                                          />
                                        )}
                                      </div>
                                    )}
                                  {!isEntryCollapsed && (
                                    <>
                                      <div className="mt-0.5">
                                        {e.hoverSource ? (
                                          <FloatingEntryPopover
                                            entry={{
                                              id: `src-${e.key}`,
                                              name: e.hoverSource.popoverTitle,
                                              subtitle: e.hoverSource.popoverSubtitle,
                                              description: e.hoverSource.popoverDescription,
                                            }}
                                          >
                                            <span className="cursor-pointer inline-flex items-center gap-1 rounded-sm border border-royal/35 bg-royal/10 px-1.5 py-0.2 text-[0.63rem] uppercase tracking-wider font-semibold text-royal hover:bg-royal/20 transition-colors">
                                              <span>{e.source}</span>
                                            </span>
                                          </FloatingEntryPopover>
                                        ) : (
                                          <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                                            {e.source}
                                          </div>
                                        )}
                                      </div>
                                      {e.weaponItem?.weapon?.ammo && (
                                        <div className="mt-1.5">
                                          <WeaponAmmoCounter
                                            characterId={c.id}
                                            item={e.weaponItem}
                                            inventory={c.inventory}
                                            compact
                                          />
                                        </div>
                                      )}
                                      {e.resourceSpend && (
                                        <div
                                          className="mt-1.5 flex items-center gap-2 flex-wrap"
                                          onClick={(ev) => ev.stopPropagation()}
                                        >
                                          <button
                                            type="button"
                                            disabled={e.resourceSpend.remaining < e.resourceSpend.cost}
                                            onClick={() => {
                                              const rs = e.resourceSpend!;
                                              const nextUsed = Math.min(
                                                rs.max,
                                                rs.max - rs.remaining + rs.cost,
                                              );
                                              setSpecialResourceUsed(c.id, rs.target, nextUsed);
                                            }}
                                            className="rounded-sm border border-oxblood/45 bg-oxblood/10 px-2 py-0.5 text-[0.65rem] font-display font-semibold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-40 transition-colors"
                                          >
                                            Spend {e.resourceSpend.cost} {e.resourceSpend.resourceName} ({e.resourceSpend.remaining}/{e.resourceSpend.max} left)
                                          </button>
                                        </div>
                                      )}
                                      {e.itemChargeSpend && (() => {
                                        const cs = e.itemChargeSpend;
                                        const remaining = Math.max(0, cs.max - cs.used);
                                        const rawAmt = chargeSpendAmt[e.key] ?? 1;
                                        const amt = remaining > 0
                                          ? Math.max(1, Math.min(remaining, rawAmt))
                                          : 1;
                                        return (
                                          <div
                                            className="mt-1.5 flex items-center gap-2 flex-wrap"
                                            onClick={(ev) => ev.stopPropagation()}
                                          >
                                            <Pips
                                              total={cs.max}
                                              used={cs.used}
                                              onChange={(u) => setItemUsed(c.id, cs.itemId, u)}
                                            />
                                            <div className="inline-flex items-center rounded-sm border border-oxblood/45 bg-oxblood/10 overflow-hidden">
                                              {remaining > 1 && (
                                                <>
                                                  <button
                                                    type="button"
                                                    disabled={amt <= 1}
                                                    onClick={() =>
                                                      setChargeSpendAmt((prev) => ({
                                                        ...prev,
                                                        [e.key]: Math.max(1, amt - 1),
                                                      }))
                                                    }
                                                    className="px-1.5 py-0.5 text-[0.68rem] font-bold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-35 transition-colors"
                                                    title="Decrease charges to spend"
                                                  >
                                                    −
                                                  </button>
                                                  <span className="px-1 text-[0.65rem] font-mono font-semibold text-oxblood-deep select-none border-x border-oxblood/25">
                                                    {amt}
                                                  </span>
                                                  <button
                                                    type="button"
                                                    disabled={amt >= remaining}
                                                    onClick={() =>
                                                      setChargeSpendAmt((prev) => ({
                                                        ...prev,
                                                        [e.key]: Math.min(remaining, amt + 1),
                                                      }))
                                                    }
                                                    className="px-1.5 py-0.5 text-[0.68rem] font-bold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-35 transition-colors"
                                                    title="Increase charges to spend"
                                                  >
                                                    +
                                                  </button>
                                                </>
                                              )}
                                              <button
                                                type="button"
                                                disabled={remaining < 1}
                                                onClick={() => {
                                                  const nextUsed = Math.min(cs.max, cs.used + amt);
                                                  setItemUsed(c.id, cs.itemId, nextUsed);
                                                }}
                                                className={cn(
                                                  'px-2 py-0.5 text-[0.65rem] font-display font-semibold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-40 transition-colors',
                                                  remaining > 1 && 'border-l border-oxblood/30',
                                                )}
                                              >
                                                Spend {amt} {amt === 1 ? 'Charge' : 'Charges'}
                                              </button>
                                            </div>
                                            <span className="text-[0.62rem] uppercase tracking-wider text-ink-faded">
                                              {remaining}/{cs.max} left
                                              {cs.resetLabel
                                                ? ` · ${cs.resetLabel}`
                                                : cs.reset && cs.reset !== 'none'
                                                ? ` · ${cs.reset} rest`
                                                : ''}
                                            </span>
                                          </div>
                                        );
                                      })()}
                                      {e.grantUses?.formula && (e.grantRef || e.spellFreeId) && (() => {
                                        const maxUses = evalFormula(e.grantUses.formula!, {
                                          pb: d.pb,
                                          level: c.level,
                                          abilities: d.effectiveAbilities,
                                        });
                                        if (maxUses <= 0) return null;
                                        const curUsed = Math.min(maxUses, e.grantUses.used ?? 0);
                                        return (
                                          <div className="mt-1 flex items-center gap-2 flex-wrap">
                                            <Pips
                                              total={maxUses}
                                              used={curUsed}
                                              onChange={(u) => {
                                                if (e.grantRef) setGrantUsed(c.id, e.grantRef, u);
                                                else if (e.spellFreeId) setSpellFreeUsed(c.id, e.spellFreeId, u);
                                              }}
                                            />
                                            <span className="text-[0.62rem] uppercase tracking-wider text-ink-faded">
                                              {maxUses - curUsed}/{maxUses} left
                                              {e.grantUses.resetLabel
                                                ? ` · ${e.grantUses.resetLabel}`
                                                : e.grantUses.reset && e.grantUses.reset !== 'none'
                                                ? ` · ${e.grantUses.reset} rest`
                                                : ''}
                                            </span>
                                          </div>
                                        );
                                      })()}
                                      {e.meta && (
                                        <div className="text-[0.7rem] text-ink-faded mt-0.5">
                                          {e.meta}
                                        </div>
                                      )}
                                      {(e.description || (sheetEditMode && e.onEditDescription)) && (
                                        <p className="mt-1 text-[0.72rem] text-ink-faded leading-snug">
                                          <KeywordText
                                            text={e.description ?? ''}
                                            editLabel={e.name}
                                            onTextChange={e.onEditDescription}
                                          />
                                        </p>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <CompanionsPanel
        character={c}
        derived={d}
        activeOnly
        spellAbility={(() => {
          const cls = library.classes.find((cl) => cl.id === c.classId);
          const sub = cls?.subclasses?.find((sb) => sb.id === c.subclassId);
          return (
            cls?.primaryAbility.find((a): a is 'int' | 'wis' | 'cha' => a === 'int' || a === 'wis' || a === 'cha') ??
            (sub?.caster === 'third' ? 'int' : 'wis')
          );
        })()}
      />
      <HiddenPanelsBar
        items={hiddenList
          .map((id) => {
            if (id in ACTION_PANEL_LABELS) return { id, label: ACTION_PANEL_LABELS[id] };
            if (id.startsWith('entry:')) {
              const entryKey = id.slice('entry:'.length);
              for (const s of ALL_SLOTS) {
                const found = buckets[s].find((e) => e.key === entryKey);
                if (found) return { id, label: `${found.name}${found.sourcePack ? ` (${found.sourcePack})` : ''}` };
              }
              return { id, label: entryKey };
            }
            return null;
          })
          .filter((x): x is { id: string; label: string } => x !== null)}
        onUnhide={unhidePanel}
        onShowAll={showAll}
      />
    </div>
    </PopoverTriggerModeProvider>
  );
};
