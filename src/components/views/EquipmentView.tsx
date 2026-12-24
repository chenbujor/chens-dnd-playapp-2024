import { useEffect, useMemo, useState } from 'react';
import type { Character, AbilityKey, ResetType, InventoryItem } from '@/lib/types';
import { useAppStore, applyBackgroundEquipmentAndTools } from '@/lib/store';
import { WEAPON_MASTERIES } from '@/lib/srd';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Trash2,
  Sparkle,
  BookMarked,
  Coins,
  Backpack,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Pencil,
  Search,
  Swords,
  Minus,
  Plus,
  GripVertical,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSectionOrder } from '@/lib/useSectionOrder';
import type { Derived } from '@/lib/rules';
import { abilityMod, findDerivedResource, formatMod, formatWeaponAoe, formatWeaponDamage, formatWeaponRange, formatWeaponSave, evalFormula, SKILLS } from '@/lib/rules';
import { LockableSmartTextarea } from '@/components/LockableTextarea';
import { KeywordText } from '@/components/KeywordText';
import { Pips } from '@/components/Pips';
import { GrantsEditor } from '@/components/GrantsEditor';
import { ResourceCostPicker } from '@/components/ResourceCostPicker';
import { WeaponAmmoCounter, WeaponAmmoEditor } from '@/components/WeaponAmmoControls';
import { WeaponDeliveryAoeEditor } from '@/components/WeaponDeliveryAoeEditor';
import { SheetCreatorDialog } from '@/components/SheetCreatorDialog';
import { BackgroundPickerDialog } from '@/components/BackgroundPickerDialog';
import { HiddenPanelsBar, HidePanelButton, useHiddenPanels } from '@/components/HiddenPanelsBar';
import { toast } from 'sonner';

interface Props {
  character: Character;
  derived: Derived;
}

type EquipSection = 'coins' | 'weapons' | 'inventory' | 'attuned';

const ABIL: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const RESETS: ResetType[] = ['none', 'short', 'long', 'dawn'];
const COIN_KEYS = [
  { key: 'gp', label: 'GP', title: 'Gold Pieces' },
  { key: 'sp', label: 'SP', title: 'Silver Pieces' },
  { key: 'cp', label: 'CP', title: 'Copper Pieces' },
  { key: 'ep', label: 'EP', title: 'Electrum Pieces' },
  { key: 'pp', label: 'PP', title: 'Platinum Pieces' },
] as const;

function useResponsiveColumns() {
  const read = () => {
    if (typeof window === 'undefined') return { gearCols: 3, weaponCols: 2 };
    const w = window.innerWidth;
    return {
      gearCols: w >= 1024 ? 3 : w >= 640 ? 2 : 1,
      weaponCols: w >= 768 ? 2 : 1,
    };
  };
  const [cols, setCols] = useState(read);
  useEffect(() => {
    const onResize = () => {
      const next = read();
      setCols((prev) =>
        prev.gearCols === next.gearCols && prev.weaponCols === next.weaponCols ? prev : next,
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return cols;
}

export const EquipmentView = ({ character: c, derived: d }: Props) => {
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const removeInventory = useAppStore((s) => s.removeInventory);
  const updateInventory = useAppStore((s) => s.updateInventory);
  const setItemUsed = useAppStore((s) => s.setItemUsed);
  const setSpecialResourceUsed = useAppStore((s) => s.setSpecialResourceUsed);
  const createAndLinkAmmoItem = useAppStore((s) => s.createAndLinkAmmoItem);
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const saveItemEdit = useAppStore((s) => s.saveItemEdit);
  const backgrounds = useAppStore((s) => s.library.backgrounds) ?? [];

  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const { gearCols, weaponCols } = useResponsiveColumns();
  const { isHidden, hidePanel, unhidePanel, showAll, hiddenList } = useHiddenPanels(c, 'equipment');
  const sectionOrder = useSectionOrder<EquipSection>(
    c,
    'equipment-sections',
    ['coins', 'weapons', 'inventory', 'attuned'] as const,
    sheetEditMode,
  );

  const EQUIP_PANEL_LABELS: Record<EquipSection, string> = {
    coins: 'Coin Pouch',
    weapons: 'Weapons & Attacks',
    inventory: 'Inventory & Gear',
    attuned: 'Attuned Items',
  };

  const availableResources = useMemo(
    () => d.specialResources.map((r) => ({ id: r.id, name: r.name })),
    [d.specialResources],
  );

  const collapsedSections = useMemo(
    () => new Set<EquipSection>(c.uiPrefs?.equipmentCollapsedSections ?? []),
    [c.uiPrefs?.equipmentCollapsedSections],
  );
  const collapsedIds = useMemo(
    () => new Set<string>(c.uiPrefs?.equipmentCollapsedIds ?? []),
    [c.uiPrefs?.equipmentCollapsedIds],
  );

  const patchUiPrefs = (patch: Partial<NonNullable<Character['uiPrefs']>>) => {
    updateCharacter(c.id, { uiPrefs: { ...(c.uiPrefs ?? {}), ...patch } });
  };

  const toggleSection = (sec: EquipSection) => {
    const next = new Set(collapsedSections);
    if (next.has(sec)) next.delete(sec);
    else next.add(sec);
    patchUiPrefs({ equipmentCollapsedSections: Array.from(next) });
  };

  const toggleItemCollapsed = (itemId: string) => {
    const next = new Set(collapsedIds);
    if (next.has(itemId)) next.delete(itemId);
    else next.add(itemId);
    patchUiPrefs({ equipmentCollapsedIds: Array.from(next) });
  };

  const allCollapseKeys = useMemo(() => {
    const keys: string[] = [];
    for (const i of c.inventory) {
      if (i.weapon) keys.push(`weapon:${i.id}`);
      keys.push(`item:${i.id}`);
    }
    return keys;
  }, [c.inventory]);
  const allMinimized =
    allCollapseKeys.length > 0 && allCollapseKeys.every((key) => collapsedIds.has(key));

  const expandAll = () => {
    patchUiPrefs({ equipmentCollapsedSections: [], equipmentCollapsedIds: [] });
  };
  const minimizeAll = () => {
    patchUiPrefs({ equipmentCollapsedSections: [], equipmentCollapsedIds: allCollapseKeys });
  };

  const bgEntry = backgrounds.find(
    (b) => b.name.trim().toLowerCase() === (c.background ?? '').trim().toLowerCase(),
  );

  const totalWeight = c.inventory.reduce((sum, i) => sum + (i.weight ?? 0) * i.qty, 0);

  const setCoin = (coinKey: 'cp' | 'sp' | 'ep' | 'gp' | 'pp', val: number) => {
    updateCharacter(c.id, {
      currency: {
        ...(c.currency ?? {}),
        [coinKey]: Math.max(0, isNaN(val) ? 0 : val),
      },
    });
  };

  const handleApplyBgEquipment = (choice: 'A' | 'B', toolChoice?: string) => {
    if (!bgEntry) return;
    const patch = applyBackgroundEquipmentAndTools(
      {
        inventory: c.inventory,
        currency: c.currency,
        proficiencies: c.proficiencies,
      },
      bgEntry,
      choice,
      toolChoice ?? c.backgroundToolChoice,
    );
    updateCharacter(c.id, patch);
    toast.success(
      choice === 'A'
        ? `Applied ${bgEntry.name} Equipment Option A (+${bgEntry.equipmentOptionA?.gp ?? 0} GP)`
        : `Applied ${bgEntry.name} Equipment Option B (${bgEntry.equipmentOptionB?.gp ?? 50} GP)`,
    );
  };

  const handleSaveItemToLibrary = (item: InventoryItem) => {
    const { id: _id, used: _used, attuned: _attuned, ...rest } = item;
    addLibraryEntry('items', { ...rest, qty: 1 });
    toast.success(`Saved "${item.name}" to Codex Library`);
  };

  const q = search.trim().toLowerCase();
  const matchesSearch = (it: InventoryItem) =>
    !q ||
    it.name.toLowerCase().includes(q) ||
    (it.notes ?? '').toLowerCase().includes(q) ||
    (it.description ?? '').toLowerCase().includes(q);

  const weaponItems = c.inventory.filter((i) => i.weapon && matchesSearch(i));
  const allGearItems = c.inventory.filter(matchesSearch);
  const attunedItems = c.inventory.filter((i) => i.attuned);
  const maxAttunement = 3 + (d.effectiveBonuses.attunementSlots ?? 0);

  return (
    <div className="space-y-3">
      {/* Compact Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-ink/20 bg-parchment-light/80 px-3 py-2">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faded" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter weapons & gear..."
            className="h-7 pl-8 text-xs bg-parchment border-ink/30"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-ink-faded mr-1">
            {c.inventory.length} items · <strong>{totalWeight.toFixed(1)} lb</strong>
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={expandAll}
            disabled={collapsedIds.size === 0 && collapsedSections.size === 0}
            className="h-7 px-2 text-xs border-ink/35 bg-parchment hover:bg-secondary"
          >
            <ChevronsUpDown className="mr-1 h-3.5 w-3.5" /> Expand All
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={minimizeAll}
            disabled={allMinimized && collapsedSections.size === 0}
            className="h-7 px-2 text-xs border-ink/35 bg-parchment hover:bg-secondary"
          >
            <ChevronsDownUp className="mr-1 h-3.5 w-3.5" /> Minimize All
          </Button>
        </div>
      </div>

      {/* Reorderable Equipment Sections */}
      <div className="flex flex-col gap-3" {...sectionOrder.containerDragProps}>
      {/* Coin Pouch & Background Starting Equipment */}
      {!isHidden('coins') && (
      <section
        {...sectionOrder.getItemDragProps('coins')}
        style={{ order: sectionOrder.orderedIds.indexOf('coins') }}
        className={cn(
          'parchment-panel rounded-md p-3 transition-all',
          sectionOrder.draggedId === 'coins' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
        )}
      >
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {sheetEditMode && (<span
                onMouseDown={() => sectionOrder.armDrag('coins')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                title="Drag to reorder section"
              >
                <GripVertical className="h-4 w-4" />
              </span>)}
              <button
                type="button"
                onClick={() => toggleSection('coins')}
                className="font-display text-sm text-oxblood-deep flex items-center gap-1 hover:opacity-80"
              >
                {collapsedSections.has('coins') ? (
                  <ChevronRight className="h-4 w-4 text-ink-faded" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-ink-faded" />
                )}
                <Coins className="h-3.5 w-3.5 text-amber-800" /> Coin Pouch
              </button>
              {!collapsedSections.has('coins') ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {COIN_KEYS.map((ck) => (
                    <label
                      key={ck.key}
                      title={ck.title}
                      className={cn(
                        'flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-xs',
                        ck.key === 'gp'
                          ? 'border-amber-700/50 bg-gold/20 font-semibold text-ink'
                          : 'border-ink/25 bg-parchment-light text-ink-faded',
                      )}
                    >
                      <span className="font-display text-[0.68rem]">{ck.label}</span>
                      <Input
                        type="number"
                        min={0}
                        value={c.currency?.[ck.key] ?? 0}
                        onChange={(e) => setCoin(ck.key, parseInt(e.target.value || '0', 10))}
                        className="h-6 w-14 px-1 text-center font-display text-xs bg-parchment-light border-ink/30"
                      />
                    </label>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-ink-faded">
                  {c.currency?.gp ?? 0} GP · {c.currency?.sp ?? 0} SP · {c.currency?.cp ?? 0} CP
                </span>
              )}
            </div>

            {!collapsedSections.has('coins') &&
              bgEntry &&
              (bgEntry.equipmentOptionA || bgEntry.equipmentOptionB) && (
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  <span className="text-ink-faded font-display text-[0.68rem] flex items-center gap-1">
                    <Backpack className="h-3 w-3 text-oxblood-deep" />
                    {bgEntry.name}:
                  </span>
                  {bgEntry.equipmentOptionA && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleApplyBgEquipment('A')}
                      title={bgEntry.equipmentOptionA.label}
                      className={cn(
                        'h-6 px-2 text-[0.68rem] font-display',
                        c.backgroundEquipmentChoice === 'A'
                          ? 'border-oxblood bg-oxblood text-primary-foreground hover:bg-oxblood-deep'
                          : 'border-ink/35 bg-parchment-light hover:bg-secondary',
                      )}
                    >
                      Opt A (+{bgEntry.equipmentOptionA.gp} GP)
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleApplyBgEquipment('B')}
                    title={bgEntry.equipmentOptionB?.label ?? '(B) 50 GP'}
                    className={cn(
                      'h-6 px-2 text-[0.68rem] font-display',
                      c.backgroundEquipmentChoice === 'B'
                        ? 'border-oxblood bg-oxblood text-primary-foreground hover:bg-oxblood-deep'
                        : 'border-ink/35 bg-parchment-light hover:bg-secondary',
                    )}
                  >
                    Opt B ({bgEntry.equipmentOptionB?.gp ?? 50} GP)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setBgPickerOpen(true)}
                    className="h-6 px-1.5 text-[0.68rem] text-oxblood-deep hover:bg-oxblood/10 font-display"
                  >
                    Inspect
                  </Button>
                </div>
              )}
            <HidePanelButton label="Coin Pouch" onHide={() => hidePanel('coins')} />
          </div>
        </div>
      </section>
      )}

      <BackgroundPickerDialog
        open={bgPickerOpen}
        onOpenChange={setBgPickerOpen}
        currentBackgroundName={c.background}
        currentEquipmentChoice={c.backgroundEquipmentChoice ?? 'A'}
        currentToolChoice={c.backgroundToolChoice}
        onSelectBackground={({ backgroundName, equipmentChoice, toolChoice }) => {
          const targetBg = backgrounds.find(
            (b) => b.name.trim().toLowerCase() === backgroundName.trim().toLowerCase(),
          );
          const eqPatch = applyBackgroundEquipmentAndTools(
            {
              inventory: c.inventory,
              currency: c.currency,
              proficiencies: c.proficiencies,
            },
            targetBg,
            equipmentChoice,
            toolChoice,
          );
          updateCharacter(c.id, {
            background: backgroundName,
            ...eqPatch,
          });
        }}
      />

      {/* Weapons & Attacks (Compact Play-First View) */}
      {!isHidden('weapons') && (
      <section
        {...sectionOrder.getItemDragProps('weapons')}
        style={{ order: sectionOrder.orderedIds.indexOf('weapons') }}
        className={cn(
          'parchment-panel rounded-md p-3.5 transition-all',
          sectionOrder.draggedId === 'weapons' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
        )}
      >
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              {sheetEditMode && (<span
                onMouseDown={() => sectionOrder.armDrag('weapons')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                title="Drag to reorder section"
              >
                <GripVertical className="h-4 w-4" />
              </span>)}
              <button
                type="button"
                onClick={() => toggleSection('weapons')}
                className="font-display text-base text-oxblood-deep flex items-center gap-1.5 hover:opacity-80"
              >
              {collapsedSections.has('weapons') ? (
                <ChevronRight className="h-4 w-4 text-ink-faded" />
              ) : (
                <ChevronDown className="h-4 w-4 text-ink-faded" />
              )}
              <Swords className="h-4 w-4" />
              <span>Weapons &amp; Attacks</span>
              <span className="text-xs font-sans text-ink-faded">({weaponItems.length})</span>
            </button>
            </div>
            <div className="flex items-center gap-1.5">
              <SheetCreatorDialog
                characterId={c.id}
                mode="weapon"
                defaultTab="library"
                buttonLabel="From Library"
              />
              <SheetCreatorDialog
                characterId={c.id}
                mode="weapon"
                defaultTab="custom"
                buttonLabel="Create Weapon"
              />
              <HidePanelButton label="Weapons & Attacks" onHide={() => hidePanel('weapons')} />
            </div>
          </div>

          {!collapsedSections.has('weapons') && (
            <>
              <div className="ink-divider my-2" />
              {weaponItems.length === 0 ? (
                <p className="text-xs italic text-ink-faded">
                  No weapons{q ? ' matching filter' : ''}. Add one from the Library or craft a custom weapon.
                </p>
              ) : (
                <div className="grid gap-2 md:grid-cols-2 items-start">
                  {Array.from({ length: weaponCols }, (_, colIdx) => (
                    <div key={`wcol-${colIdx}`} className="flex flex-col gap-2 min-w-0">
                      {weaponItems
                        .filter((_, idx) => idx % weaponCols === colIdx)
                        .map((it) => {
                    const w = it.weapon!;
                    const weaponKey = `weapon:${it.id}`;
                    const isCollapsed = collapsedIds.has(weaponKey);
                    const isEditing = editingItemId === weaponKey;
                    const notesLower = `${it.name} ${it.notes ?? ''} ${it.description ?? ''}`.toLowerCase();
                    const isRanged = /ammunition|shortbow|longbow|crossbow|sling|dart|blowgun/i.test(notesLower);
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
                    const mastery = WEAPON_MASTERIES.find((m) => m.id === w.masteryId);
                    const weaponRes = findDerivedResource(d.specialResources, w.resourceCost);
                    const resCost = Math.max(1, w.resourceCost?.amount ?? 1);
                    const linkedAmmo = w.ammo?.ammoItemId
                      ? c.inventory.find((x) => x.id === w.ammo?.ammoItemId)
                      : undefined;
                    const ammoSummary = w.ammo
                      ? w.ammo.mode === 'magazine'
                        ? `${w.ammo.loaded ?? 0}/${w.ammo.capacity ?? 6} · ${linkedAmmo ? linkedAmmo.qty : w.ammo.reserve}`
                        : w.ammo.mode === 'loading'
                        ? `${(w.ammo.loaded ?? 0) > 0 ? 'Loaded' : 'Empty'} · ${linkedAmmo ? linkedAmmo.qty : w.ammo.reserve}`
                        : `${linkedAmmo ? linkedAmmo.name : w.ammo.ammoType}: ${linkedAmmo ? linkedAmmo.qty : w.ammo.reserve}`
                      : null;

                    return (
                      <div key={weaponKey} className="stat-block rounded-sm p-2 space-y-1.5">
                        {/* Compact Play Header */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleItemCollapsed(weaponKey)}
                            className="text-ink-faded hover:text-ink shrink-0"
                            title={isCollapsed ? 'Expand weapon' : 'Minimize weapon'}
                          >
                            {isCollapsed ? (
                              <ChevronRight className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <input
                            type="checkbox"
                            checked={it.equipped ?? false}
                            onChange={(e) => updateInventory(c.id, it.id, { equipped: e.target.checked })}
                            onClick={(e) => e.stopPropagation()}
                            className="h-3.5 w-3.5 accent-forest cursor-pointer shrink-0"
                            title={it.equipped ? 'Equipped (click to unequip)' : 'Not equipped (click to equip)'}
                          />
                          <div
                            onClick={() => toggleItemCollapsed(weaponKey)}
                            className="flex-1 min-w-0 flex items-baseline gap-1.5 flex-wrap cursor-pointer select-none"
                          >
                            <span className="font-display text-sm text-ink truncate">{it.name}</span>
                            {mastery && (
                              <span className="rounded-sm bg-gold/20 border border-gold/40 px-1 py-0.2 text-[0.58rem] font-display text-ink">
                                {mastery.name}
                              </span>
                            )}
                            {aoeText && (
                              <span className="rounded-sm bg-oxblood/10 border border-oxblood/30 px-1 py-0.2 text-[0.58rem] font-display text-oxblood-deep">
                                {aoeText}
                              </span>
                            )}
                            {rangeText && (
                              <span
                                className="rounded-sm bg-royal/10 border border-royal/30 px-1 py-0.2 text-[0.58rem] font-display text-royal"
                                title={
                                  w.rangeLong
                                    ? `Normal range: ${w.rangeNormal ?? '?'} ft · Long range: ${w.rangeLong} ft (Disadvantage)`
                                    : `Range: ${w.rangeNormal} ft`
                                }
                              >
                                {rangeText}
                              </span>
                            )}
                            {isCollapsed && ammoSummary && (
                              <span className="text-[0.62rem] text-oxblood-deep font-display">
                                · {ammoSummary}
                              </span>
                            )}
                          </div>
                          <div className="font-display text-xs text-ink shrink-0">
                            {saveText ?? formatMod(atk)} · {dmgText}{' '}
                            <span className="text-[0.62rem] text-ink-faded">{w.damageType}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItemId((cur) => (cur === weaponKey ? null : weaponKey));
                              if (isCollapsed) toggleItemCollapsed(weaponKey);
                            }}
                            className={cn(
                              'rounded p-1 transition-colors shrink-0',
                              isEditing
                                ? 'bg-oxblood text-primary-foreground'
                                : 'text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10',
                            )}
                            title={isEditing ? 'Done editing weapon' : 'Edit weapon stats, ammo & mastery'}
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>

                        {/* Play-mode Body: Ammo Counter + Resource Spend + Description */}
                        {!isCollapsed && !isEditing && (
                          <div className="space-y-1.5 pl-5">
                            {w.ammo && (
                              <WeaponAmmoCounter characterId={c.id} item={it} inventory={c.inventory} compact />
                            )}
                            {weaponRes && w.resourceCost && (
                              <button
                                type="button"
                                disabled={weaponRes.remaining < resCost}
                                onClick={() =>
                                  setSpecialResourceUsed(
                                    c.id,
                                    { kind: weaponRes.kind, id: weaponRes.id },
                                    Math.min(weaponRes.max, weaponRes.used + resCost),
                                  )
                                }
                                className="rounded-sm border border-oxblood/45 bg-oxblood/10 px-2 py-0.5 text-[0.65rem] font-display font-semibold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-40"
                              >
                                Spend {resCost} {weaponRes.name} ({weaponRes.remaining}/{weaponRes.max} left)
                              </button>
                            )}
                            {(it.notes || it.description || sheetEditMode) && (
                              <div className="text-xs text-ink-faded space-y-0.5">
                                {(it.notes || sheetEditMode) && (
                                  <div className="font-medium text-ink text-[0.72rem]">
                                    <KeywordText
                                      text={it.notes ?? ''}
                                      editLabel={`${it.name} Properties`}
                                      onTextChange={(newText, saveToLib) =>
                                        saveItemEdit(c.id, it.id, { notes: newText }, saveToLib)
                                      }
                                    />
                                  </div>
                                )}
                                {(it.description || sheetEditMode) && (
                                  <div className="text-[0.72rem] leading-snug">
                                    <KeywordText
                                      text={it.description ?? ''}
                                      editLabel={`${it.name} Description`}
                                      onTextChange={(newText, saveToLib) =>
                                        saveItemEdit(c.id, it.id, { description: newText }, saveToLib)
                                      }
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Expanded Edit Panel (Only when clicking Pencil) */}
                        {!isCollapsed && isEditing && (
                          <div className="border-t border-oxblood/25 pt-2 space-y-2">
                            <div className="flex items-center gap-1.5">
                              <Input
                                value={it.name}
                                onChange={(e) => updateInventory(c.id, it.id, { name: e.target.value })}
                                className="flex-1 h-7 font-display text-sm bg-parchment-light"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveItemToLibrary(it)}
                                className="rounded p-1 text-ink-faded hover:text-royal hover:bg-royal/10"
                                title="Save to Codex Library"
                              >
                                <BookMarked className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeInventory(c.id, it.id)}
                                className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                                title="Delete weapon"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 text-[0.65rem] text-ink-faded">
                              <label>
                                Ability
                                <select
                                  value={w.ability}
                                  onChange={(e) =>
                                    updateInventory(c.id, it.id, { weapon: { ...w, ability: e.target.value as AbilityKey } })
                                  }
                                  className="mt-0.5 block w-full h-7 rounded-sm border border-ink/40 bg-parchment-light px-1.5 text-xs uppercase"
                                >
                                  {ABIL.map((a) => <option key={a} value={a}>{a}</option>)}
                                </select>
                              </label>
                              <label>
                                Damage
                                <Input
                                  value={w.damageDice}
                                  onChange={(e) => updateInventory(c.id, it.id, { weapon: { ...w, damageDice: e.target.value } })}
                                  className="mt-0.5 h-7 text-xs bg-parchment-light"
                                />
                              </label>
                              <label>
                                Type
                                <Input
                                  value={w.damageType}
                                  onChange={(e) => updateInventory(c.id, it.id, { weapon: { ...w, damageType: e.target.value } })}
                                  className="mt-0.5 h-7 text-xs bg-parchment-light"
                                />
                              </label>
                              <label>
                                Bonus
                                <Input
                                  type="number"
                                  value={w.bonus ?? 0}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    updateInventory(c.id, it.id, { weapon: { ...w, bonus: Number.isNaN(n) ? 0 : n } });
                                  }}
                                  className="mt-0.5 h-7 text-xs bg-parchment-light"
                                />
                              </label>
                            </div>
                            <div className="grid gap-1.5 grid-cols-2 text-xs">
                              <label className="text-ink-faded">
                                Normal Range (ft)
                                <Input
                                  type="number"
                                  min={0}
                                  value={w.rangeNormal ?? ''}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    updateInventory(c.id, it.id, {
                                      weapon: { ...w, rangeNormal: e.target.value === '' || Number.isNaN(n) || n <= 0 ? undefined : n },
                                    });
                                  }}
                                  placeholder="e.g. 80 (empty = melee)"
                                  className="mt-0.5 h-7 text-xs bg-parchment-light"
                                />
                              </label>
                              <label className="text-ink-faded">
                                Long Range (ft)
                                <Input
                                  type="number"
                                  min={0}
                                  value={w.rangeLong ?? ''}
                                  onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    updateInventory(c.id, it.id, {
                                      weapon: { ...w, rangeLong: e.target.value === '' || Number.isNaN(n) || n <= 0 ? undefined : n },
                                    });
                                  }}
                                  placeholder="e.g. 320 (disadvantage)"
                                  className="mt-0.5 h-7 text-xs bg-parchment-light"
                                />
                              </label>
                            </div>
                            <WeaponDeliveryAoeEditor
                              compact
                              value={{
                                attackMode: w.attackMode,
                                saveAbility: w.saveAbility,
                                saveDc: w.saveDc,
                                saveHalfOnSuccess: w.saveHalfOnSuccess,
                                aoe: w.aoe,
                              }}
                              onChange={(patch) =>
                                updateInventory(c.id, it.id, {
                                  weapon: { ...w, ...patch },
                                })
                              }
                            />
                            <div className="flex flex-wrap items-center gap-3 text-xs">
                              <label className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={w.proficient ?? false}
                                  onChange={(e) => updateInventory(c.id, it.id, { weapon: { ...w, proficient: e.target.checked } })}
                                  className="h-3.5 w-3.5 accent-oxblood"
                                />
                                Proficient
                              </label>
                              <label className="flex items-center gap-1" title="Add ability modifier to weapon damage">
                                <input
                                  type="checkbox"
                                  checked={w.addAbilityToDamage !== false}
                                  onChange={(e) => updateInventory(c.id, it.id, { weapon: { ...w, addAbilityToDamage: e.target.checked } })}
                                  className="h-3.5 w-3.5 accent-oxblood"
                                />
                                Ability Mod to Dmg
                              </label>
                              <label className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={it.equipped ?? false}
                                  onChange={(e) => updateInventory(c.id, it.id, { equipped: e.target.checked })}
                                  className="h-3.5 w-3.5 accent-oxblood"
                                />
                                Equipped
                              </label>
                              <label className="flex items-center gap-1 flex-1 min-w-[140px]">
                                Mastery:
                                <select
                                  value={w.masteryId ?? ''}
                                  onChange={(e) => updateInventory(c.id, it.id, { weapon: { ...w, masteryId: e.target.value || undefined } })}
                                  className="flex-1 h-7 rounded-sm border border-ink/40 bg-parchment-light px-1.5 text-xs"
                                >
                                  <option value="">— none —</option>
                                  {WEAPON_MASTERIES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                                </select>
                              </label>
                            </div>
                            <WeaponAmmoEditor
                              value={w.ammo}
                              onChange={(ammo) => updateInventory(c.id, it.id, { weapon: { ...w, ammo } })}
                              inventory={c.inventory}
                              onCreateAmmoItem={(name, qty) => {
                                createAndLinkAmmoItem(c.id, it.id, name, qty);
                                toast.success(`Added "${name}" (${qty}) to Inventory and linked to ${it.name}`);
                              }}
                            />
                            {(availableResources.length > 0 || w.resourceCost) && (
                              <ResourceCostPicker
                                value={w.resourceCost}
                                onChange={(resourceCost) => updateInventory(c.id, it.id, { weapon: { ...w, resourceCost } })}
                                resources={availableResources}
                                label="Resource Cost"
                              />
                            )}
                            <LockableSmartTextarea
                              value={it.description ?? ''}
                              onValueChange={(v) => updateInventory(c.id, it.id, { description: v })}
                              placeholder="Weapon description..."
                              rows={2}
                              className="bg-parchment-light border-ink/30 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
      )}

      {/* Inventory & Gear (Compact Play-First View) */}
      {!isHidden('inventory') && (
      <section
        {...sectionOrder.getItemDragProps('inventory')}
        style={{ order: sectionOrder.orderedIds.indexOf('inventory') }}
        className={cn(
          'parchment-panel rounded-md p-3.5 transition-all',
          sectionOrder.draggedId === 'inventory' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
        )}
      >
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              {sheetEditMode && (<span
                onMouseDown={() => sectionOrder.armDrag('inventory')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                title="Drag to reorder section"
              >
                <GripVertical className="h-4 w-4" />
              </span>)}
              <button
                type="button"
                onClick={() => toggleSection('inventory')}
                className="font-display text-base text-oxblood-deep flex items-center gap-1.5 hover:opacity-80"
              >
              {collapsedSections.has('inventory') ? (
                <ChevronRight className="h-4 w-4 text-ink-faded" />
              ) : (
                <ChevronDown className="h-4 w-4 text-ink-faded" />
              )}
              <Backpack className="h-4 w-4" />
              <span>Inventory &amp; Gear</span>
              <span className="text-xs font-sans text-ink-faded">({allGearItems.length})</span>
            </button>
            </div>
            <div className="flex items-center gap-1.5">
              <SheetCreatorDialog
                characterId={c.id}
                mode="item"
                defaultTab="library"
                buttonLabel="From Library"
              />
              <SheetCreatorDialog
                characterId={c.id}
                mode="item"
                defaultTab="custom"
                buttonLabel="Create Item"
              />
              <HidePanelButton label="Inventory & Gear" onHide={() => hidePanel('inventory')} />
            </div>
          </div>

          {!collapsedSections.has('inventory') && (
            <>
              <div className="ink-divider my-2" />
              {allGearItems.length === 0 ? (
                <p className="text-xs italic text-ink-faded">
                  {c.inventory.length === 0 ? 'Your pack is empty. Add gear, treasure, or trinkets.' : 'No items matching filter.'}
                </p>
              ) : (
                <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 items-start">
                  {Array.from({ length: gearCols }, (_, colIdx) => (
                    <div key={`gcol-${colIdx}`} className="flex flex-col gap-1.5 min-w-0">
                      {allGearItems
                        .filter((_, idx) => idx % gearCols === colIdx)
                        .map((i) => {
                    const gearKey = `item:${i.id}`;
                    const isCollapsed = collapsedIds.has(gearKey);
                    const isEditing = editingItemId === gearKey;
                    const maxUses = i.usesFormula
                      ? evalFormula(i.usesFormula, { pb: d.pb, level: c.level, abilities: d.effectiveAbilities })
                      : 0;
                    const linkedWeapons = c.inventory.filter(
                      (w) => w.weapon?.ammo?.ammoItemId === i.id,
                    );

                    return (
                      <div key={gearKey} className="stat-block rounded-sm p-2 space-y-1">
                        {/* Compact Play Header */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleItemCollapsed(gearKey)}
                            className="text-ink-faded hover:text-ink shrink-0"
                            title={isCollapsed ? 'Expand item' : 'Minimize item'}
                          >
                            {isCollapsed ? (
                              <ChevronRight className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <input
                            type="checkbox"
                            checked={i.equipped ?? false}
                            onChange={(e) => updateInventory(c.id, i.id, { equipped: e.target.checked })}
                            onClick={(e) => e.stopPropagation()}
                            className="h-3.5 w-3.5 accent-forest cursor-pointer shrink-0"
                            title={i.equipped ? 'Equipped (click to unequip)' : 'Not equipped (click to equip)'}
                          />
                          <div className="inline-flex items-center gap-0.5 rounded-sm border border-ink/25 bg-parchment-light px-1 py-0.2 shrink-0">
                            <button
                              type="button"
                              disabled={i.qty <= 0}
                              onClick={() => updateInventory(c.id, i.id, { qty: Math.max(0, i.qty - 1) })}
                              className="text-ink-faded hover:text-oxblood-deep disabled:opacity-30"
                              title="Decrease quantity"
                            >
                              <Minus className="h-2.5 w-2.5" />
                            </button>
                            <span className="min-w-[1.4ch] text-center font-display text-xs text-ink">
                              {i.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateInventory(c.id, i.id, { qty: i.qty + 1 })}
                              className="text-ink-faded hover:text-forest"
                              title="Increase quantity"
                            >
                              <Plus className="h-2.5 w-2.5" />
                            </button>
                          </div>
                          <div
                            onClick={() => toggleItemCollapsed(gearKey)}
                            className="flex-1 min-w-0 flex items-center gap-1 flex-wrap cursor-pointer select-none"
                          >
                            <span className="font-display text-sm text-ink truncate">{i.name}</span>
                            {i.attuned && (
                              <span className="rounded-sm bg-gold/25 border border-gold/50 px-1 text-[0.55rem] uppercase font-display text-oxblood-deep">
                                Att
                              </span>
                            )}
                          </div>
                          {i.weight ? (
                            <span className="text-[0.62rem] text-ink-faded shrink-0">
                              {(i.weight * i.qty).toFixed(1)} lb
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItemId((cur) => (cur === gearKey ? null : gearKey));
                              if (isCollapsed) toggleItemCollapsed(gearKey);
                            }}
                            className={cn(
                              'rounded p-0.5 transition-colors shrink-0',
                              isEditing
                                ? 'bg-oxblood text-primary-foreground'
                                : 'text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10',
                            )}
                            title={isEditing ? 'Done editing item' : 'Edit item'}
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>

                        {/* Compact Charges Pips even when minimized (if it has uses) */}
                        {isCollapsed && maxUses > 0 && (
                          <div className="pl-5 flex items-center gap-1.5">
                            <Pips total={maxUses} used={Math.min(maxUses, i.used ?? 0)} onChange={(u) => setItemUsed(c.id, i.id, u)} />
                          </div>
                        )}

                        {/* Play-mode Body: ONLY Uses + Ammo Link + Description + Skill Grants */}
                        {!isCollapsed && !isEditing && (
                          <div className="pl-5 space-y-1">
                            {linkedWeapons.length > 0 && (
                              <div className="inline-block rounded-sm border border-oxblood/35 bg-oxblood/10 px-1.5 py-0.2 text-[0.6rem] font-display text-oxblood-deep">
                                Ammo for {linkedWeapons.map((w) => w.name).join(', ')}
                              </div>
                            )}
                            {maxUses > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Pips total={maxUses} used={Math.min(maxUses, i.used ?? 0)} onChange={(u) => setItemUsed(c.id, i.id, u)} />
                                {i.reset && i.reset !== 'none' && (
                                  <span className="text-[0.6rem] uppercase tracking-wider text-ink-faded">
                                    {i.reset} rest
                                  </span>
                                )}
                              </div>
                            )}
                            {(i.description || sheetEditMode) && (
                              <div className="text-[0.72rem] text-ink-faded leading-snug">
                                <KeywordText
                                  text={i.description ?? ''}
                                  editLabel={i.name}
                                  onTextChange={(newText, saveToLib) =>
                                    saveItemEdit(c.id, i.id, { description: newText }, saveToLib)
                                  }
                                />
                              </div>
                            )}
                            {(i.grants ?? []).some((g) => g.kind === 'skill-proficiency') && (
                              <div className="pt-1 border-t border-ink/15 flex flex-wrap items-center gap-1 text-[0.65rem]">
                                <span className="font-display uppercase tracking-wider text-forest">Skills:</span>
                                {(i.grants ?? []).map((g) => {
                                  if (g.kind !== 'skill-proficiency') return null;
                                  const tierLabel = g.tier === 'expert' ? 'Exp' : g.tier === 'prof-or-expert' ? 'Prof/Exp' : 'Prof';
                                  if (g.skillId) {
                                    const sk = SKILLS.find((s) => s.id === g.skillId);
                                    return (
                                      <span key={g.id} className="rounded-sm border border-forest/40 bg-forest/10 px-1 py-0.2 font-display text-forest">
                                        {sk?.name ?? g.skillId} ({tierLabel})
                                      </span>
                                    );
                                  }
                                  const allowedIds = g.options?.length ? g.options : SKILLS.map((s) => s.id);
                                  return (
                                    <select
                                      key={g.id}
                                      value={g.chosenSkillId ?? ''}
                                      onChange={(e) =>
                                        updateInventory(c.id, i.id, {
                                          grants: (i.grants ?? []).map((gr) =>
                                            gr.id === g.id && gr.kind === 'skill-proficiency'
                                              ? { ...gr, chosenSkillId: e.target.value || undefined }
                                              : gr,
                                          ),
                                        })
                                      }
                                      className="h-6 rounded-sm border border-forest/45 bg-parchment px-1 text-[0.65rem] font-display text-ink"
                                    >
                                      <option value="">Choose Skill ({tierLabel})…</option>
                                      {SKILLS.filter((s) => allowedIds.includes(s.id)).map((sk) => (
                                        <option key={sk.id} value={sk.id}>{sk.name} ({tierLabel})</option>
                                      ))}
                                    </select>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Expanded Edit Panel (Only when clicking Pencil) */}
                        {!isCollapsed && isEditing && (
                          <div className="border-t border-oxblood/25 pt-2 space-y-2">
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                min={0}
                                value={i.qty}
                                onChange={(e) => {
                                  const n = parseInt(e.target.value, 10);
                                  updateInventory(c.id, i.id, { qty: Math.max(0, Number.isNaN(n) ? 0 : n) });
                                }}
                                className="w-12 h-7 px-1 text-center font-display text-xs bg-parchment-light"
                                title="Quantity"
                              />
                              <Input
                                value={i.name}
                                onChange={(e) => updateInventory(c.id, i.id, { name: e.target.value })}
                                className="flex-1 h-7 font-display text-sm px-1.5 bg-parchment-light"
                              />
                              <Input
                                type="number"
                                step="0.1"
                                placeholder="lb"
                                value={i.weight ?? ''}
                                onChange={(e) =>
                                  updateInventory(c.id, i.id, { weight: e.target.value ? parseFloat(e.target.value) : undefined })
                                }
                                className="w-12 h-7 px-1 text-center text-xs bg-parchment-light"
                                title="Weight (lb each)"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveItemToLibrary(i)}
                                className="rounded p-1 text-ink-faded hover:text-royal hover:bg-royal/10"
                                title="Save to Codex Library"
                              >
                                <BookMarked className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeInventory(c.id, i.id)}
                                className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                                title="Delete item"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-[0.68rem]">
                              <label className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={i.equipped ?? false}
                                  onChange={(e) => updateInventory(c.id, i.id, { equipped: e.target.checked })}
                                  className="h-3 w-3 accent-oxblood"
                                />
                                Equipped
                              </label>
                              <label className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={i.attunable ?? false}
                                  onChange={(e) =>
                                    updateInventory(c.id, i.id, {
                                      attunable: e.target.checked,
                                      attuned: e.target.checked ? i.attuned : false,
                                    })
                                  }
                                  className="h-3 w-3 accent-oxblood"
                                />
                                Attunable
                              </label>
                              {i.attunable && (
                                <label className="flex items-center gap-1 text-oxblood-deep">
                                  <input
                                    type="checkbox"
                                    checked={i.attuned ?? false}
                                    onChange={(e) => updateInventory(c.id, i.id, { attuned: e.target.checked })}
                                    className="h-3 w-3 accent-oxblood"
                                  />
                                  <Sparkle className="h-2.5 w-2.5" /> Attuned
                                </label>
                              )}
                            </div>
                            <div className="grid grid-cols-3 gap-1 text-[0.62rem] text-ink-faded">
                              <label className="flex flex-col">
                                Charges
                                <Input
                                  value={i.usesFormula ?? ''}
                                  onChange={(e) => updateInventory(c.id, i.id, { usesFormula: e.target.value || undefined })}
                                  placeholder="3, PB"
                                  className="mt-0.5 h-6 px-1 font-mono text-xs bg-parchment-light"
                                />
                              </label>
                              <label className="flex flex-col">
                                Reset
                                <select
                                  value={i.reset ?? 'none'}
                                  onChange={(e) => updateInventory(c.id, i.id, { reset: e.target.value as ResetType })}
                                  className="mt-0.5 h-6 rounded-sm border border-ink/40 bg-parchment-light px-1 text-xs"
                                >
                                  {RESETS.map((r) => <option key={r} value={r}>{r}</option>)}
                                </select>
                              </label>
                              {i.reset && i.reset !== 'none' && (
                                <label className="flex flex-col">
                                  Recharge
                                  <Input
                                    value={i.rechargeFormula ?? ''}
                                    onChange={(e) => updateInventory(c.id, i.id, { rechargeFormula: e.target.value || undefined })}
                                    placeholder="all, 1d4"
                                    className="mt-0.5 h-6 px-1 font-mono text-xs bg-parchment-light"
                                  />
                                </label>
                              )}
                            </div>
                            <LockableSmartTextarea
                              value={i.description ?? ''}
                              onValueChange={(v) => updateInventory(c.id, i.id, { description: v })}
                              placeholder="Description (use \ for glossary)"
                              rows={2}
                              className="bg-parchment-light border-ink/30 text-xs"
                            />
                            <GrantsEditor
                              grants={i.grants}
                              onChange={(nextGrants) => updateInventory(c.id, i.id, { grants: nextGrants })}
                              availableResources={availableResources}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
      )}

      {/* Attuned Items (Collapsible) */}
      {!isHidden('attuned') && (
      <section
        {...sectionOrder.getItemDragProps('attuned')}
        style={{ order: sectionOrder.orderedIds.indexOf('attuned') }}
        className={cn(
          'parchment-panel rounded-md p-3.5 transition-all',
          sectionOrder.draggedId === 'attuned' && 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
        )}
      >
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              {sheetEditMode && (<span
                onMouseDown={() => sectionOrder.armDrag('attuned')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                title="Drag to reorder section"
              >
                <GripVertical className="h-4 w-4" />
              </span>)}
              <button
                type="button"
                onClick={() => toggleSection('attuned')}
                className="font-display text-base text-oxblood-deep flex items-center gap-1.5 hover:opacity-80"
              >
              {collapsedSections.has('attuned') ? (
                <ChevronRight className="h-4 w-4 text-ink-faded" />
              ) : (
                <ChevronDown className="h-4 w-4 text-ink-faded" />
              )}
              <Sparkle className="h-4 w-4" /> Attuned Items
            </button>
            </div>
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'text-xs font-display',
                  attunedItems.length > maxAttunement ? 'text-oxblood-deep' : 'text-ink-faded',
                )}
              >
                {attunedItems.length} / {maxAttunement} slots
              </div>
              <HidePanelButton label="Attuned Items" onHide={() => hidePanel('attuned')} />
            </div>
          </div>
          {!collapsedSections.has('attuned') && (
            <>
              <div className="ink-divider my-2" />
              <div className="grid gap-2 sm:grid-cols-3 items-start">
                {Array.from({ length: Math.max(maxAttunement, attunedItems.length) }, (_, idx) => {
                  const item = attunedItems[idx];
                  return (
                    <div
                      key={item?.id ?? `empty-${idx}`}
                      className={cn(
                        'stat-block rounded-sm p-2 min-h-12 flex flex-col justify-center',
                        item ? 'bg-gold/15 border-gold/40' : 'border-dashed opacity-60',
                        idx >= maxAttunement && 'border-oxblood/60 bg-oxblood/10',
                      )}
                    >
                      {item ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            <Sparkle className="h-3 w-3 text-oxblood-deep shrink-0" />
                            <span className="font-display text-xs text-ink truncate">{item.name}</span>
                          </div>
                          {item.description && (
                            <div className="mt-0.5 text-[0.68rem] text-ink-faded line-clamp-2 leading-snug">
                              <KeywordText
                                text={item.description}
                                editLabel={item.name}
                                onTextChange={(newText, saveToLib) =>
                                  saveItemEdit(c.id, item.id, { description: newText }, saveToLib)
                                }
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center text-[0.7rem] italic text-ink-faded">
                          Empty slot {idx + 1}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {attunedItems.length > maxAttunement && (
                <p className="mt-1.5 text-xs italic text-oxblood-deep">
                  Over attunement limit. Increase via Bonuses &amp; Modifiers, or unattune an item.
                </p>
              )}
            </>
          )}
        </div>
      </section>
      )}
      </div>

      <HiddenPanelsBar
        items={hiddenList
          .filter((id): id is EquipSection => id in EQUIP_PANEL_LABELS)
          .map((id) => ({ id, label: EQUIP_PANEL_LABELS[id] }))}
        onUnhide={unhidePanel}
        onShowAll={showAll}
      />
    </div>
  );
};
