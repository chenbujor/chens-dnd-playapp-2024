import { useState, useMemo, type ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppStore } from '@/lib/store';
import { SmartInput, SmartTextarea } from '@/components/SmartText';
import { GrantsEditor } from '@/components/GrantsEditor';
import { ResourceCostPicker, type ResourceOption } from '@/components/ResourceCostPicker';
import { CastingTimePicker } from '@/components/CastingTimePicker';
import { WeaponDeliveryAoeEditor } from '@/components/WeaponDeliveryAoeEditor';
import { WeaponAmmoEditor } from '@/components/WeaponAmmoControls';
import { WEAPON_MASTERIES } from '@/lib/srd';
import { SKILLS } from '@/lib/rules';
import {
  ABILITY_KEYS,
  SPELL_SCHOOLS,
  type AbilityKey,
  type ActionTime,
  type CharacterFeature,
  type Grant,
  type GrantUses,
  type InventoryItem,
  type ResetType,
  type ResourceCost,
  type SourceType,
  type SpellLinkedSource,
  type SpellSchool,
  type WeaponAmmo,
  type WeaponAoe,
} from '@/lib/types';
import { BookMarked, Plus, Search, Sparkles, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export type CreatorMode = 'feature' | 'weapon' | 'item' | 'spell' | 'action';

interface SheetCreatorDialogProps {
  characterId: string;
  mode: CreatorMode;
  defaultTab?: 'library' | 'custom';
  defaultSource?: SourceType;
  defaultSourceLabel?: string;
  defaultActionSlot?: ActionTime;
  defaultSpellFilterClass?: string;
  defaultSpellFilterSchool?: string;
  defaultSpellFilterLevel?: string;
  defaultLinkedSourceKey?: string;
  trigger?: ReactNode;
  buttonLabel?: string;
}

const RESETS: ResetType[] = ['none', 'short', 'long', 'dawn'];
const DAMAGE_TYPES = [
  'slashing', 'piercing', 'bludgeoning', 'fire', 'cold', 'lightning',
  'thunder', 'acid', 'poison', 'necrotic', 'radiant', 'psychic', 'force',
];

const MODE_TITLES: Record<CreatorMode, { title: string; libLabel: string; customLabel: string }> = {
  feature: {
    title: 'Add Feature, Feat, or Trait',
    libLabel: 'From Codex Library',
    customLabel: 'Create Custom Feature / Feat',
  },
  weapon: {
    title: 'Add Weapon or Attack',
    libLabel: 'From Codex Library',
    customLabel: 'Create Custom Weapon',
  },
  item: {
    title: 'Add Item or Magic Gear',
    libLabel: 'From Codex Library',
    customLabel: 'Create Custom Item',
  },
  spell: {
    title: 'Add Spell to Grimoire',
    libLabel: 'From Codex Library',
    customLabel: 'Create Custom / Homebrew Spell',
  },
  action: {
    title: 'Add Combat Action',
    libLabel: 'From Basic Actions Library',
    customLabel: 'Create Custom Action',
  },
};

export const SheetCreatorDialog = ({
  characterId,
  mode,
  defaultTab = 'custom',
  defaultSource = 'feat',
  defaultSourceLabel = '',
  defaultActionSlot = 'action',
  defaultSpellFilterClass = 'all',
  defaultSpellFilterSchool = 'all',
  defaultSpellFilterLevel = 'all',
  defaultLinkedSourceKey,
  trigger,
  buttonLabel,
}: SheetCreatorDialogProps) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'library' | 'custom'>(defaultTab);
  const [search, setSearch] = useState('');
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [spellFilterClass, setSpellFilterClass] = useState<string>(defaultSpellFilterClass);
  const [spellFilterSchool, setSpellFilterSchool] = useState<string>(defaultSpellFilterSchool);
  const [spellFilterLevel, setSpellFilterLevel] = useState<string>(defaultSpellFilterLevel);

  const character = useAppStore((s) => s.characters[characterId]);
  const library = useAppStore((s) => s.library);
  const copyFromLibrary = useAppStore((s) => s.copyFromLibrary);
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const addFeature = useAppStore((s) => s.addFeature);
  const addWeapon = useAppStore((s) => s.addWeapon);
  const addInventory = useAppStore((s) => s.addInventory);
  const addSpell = useAppStore((s) => s.addSpell);
  const addAction = useAppStore((s) => s.addAction);

  const charClass = library.classes.find((cl) => cl.id === character?.classId);
  const availableResources = useMemo<ResourceOption[]>(() => {
    const out: ResourceOption[] = [];
    const seen = new Set<string>();
    for (const r of charClass?.resources ?? []) {
      if (!r.name.trim()) continue;
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      out.push({ id: r.id, name: r.name });
    }
    for (const f of character?.features ?? []) {
      if (!f.usesFormula) continue;
      if (seen.has(f.id)) continue;
      seen.add(f.id);
      out.push({ id: f.id, name: f.name });
    }
    return out;
  }, [charClass, character]);
  const initialSourceKey =
    defaultLinkedSourceKey ??
    (character?.classId ? `class:${character.classId}` : 'none');
  const [linkedSourceKey, setLinkedSourceKey] = useState<string>(initialSourceKey);

  const resolveLinkedSource = (
    key: string,
  ): { source: SourceType; sourceLabel?: string; linkedSource?: SpellLinkedSource } => {
    if (!character || key === 'none') {
      return { source: 'custom' };
    }
    if (key.startsWith('class:')) {
      const cid = key.slice('class:'.length);
      const clName = charClass?.name ?? cid;
      return {
        source: 'class',
        sourceLabel: clName,
        linkedSource: { kind: 'class', id: cid, name: clName },
      };
    }
    if (key.startsWith('feature:')) {
      const fid = key.slice('feature:'.length);
      const feat = (character.features ?? []).find((f) => f.id === fid);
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
      const it = (character.inventory ?? []).find((i) => i.id === iid);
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

  // ----- Custom Feature State -----
  const [featForm, setFeatForm] = useState<{
    name: string;
    source: SourceType;
    sourceLabel: string;
    description: string;
    usesFormula: string;
    reset: ResetType;
    rechargeFormula: string;
    resourceCost?: ResourceCost;
    grants: Grant[];
  }>({
    name: '',
    source: defaultSource,
    sourceLabel: defaultSourceLabel,
    description: '',
    usesFormula: '',
    reset: 'none',
    rechargeFormula: '',
    resourceCost: undefined,
    grants: [],
  });

  // ----- Custom Weapon State -----
  const [weaponForm, setWeaponForm] = useState<{
    name: string;
    ability: AbilityKey;
    damageDice: string;
    damageType: string;
    bonus: number;
    rangeNormal: string;
    rangeLong: string;
    attackMode: 'attack' | 'save';
    saveAbility?: AbilityKey;
    saveDc?: number;
    saveHalfOnSuccess?: boolean;
    aoe?: WeaponAoe;
    masteryId: string;
    proficient: boolean;
    addAbilityToDamage: boolean;
    weight: string;
    attunable: boolean;
    description: string;
    resourceCost?: ResourceCost;
    ammo?: WeaponAmmo;
    grants: Grant[];
  }>({
    name: '',
    ability: 'str',
    damageDice: '1d8',
    damageType: 'slashing',
    bonus: 0,
    rangeNormal: '',
    rangeLong: '',
    attackMode: 'attack',
    saveAbility: undefined,
    saveDc: undefined,
    saveHalfOnSuccess: undefined,
    aoe: undefined,
    masteryId: '',
    proficient: true,
    addAbilityToDamage: true,
    weight: '3',
    attunable: false,
    description: '',
    resourceCost: undefined,
    ammo: undefined,
    grants: [],
  });

  // ----- Custom Item State -----
  const [itemForm, setItemForm] = useState<{
    name: string;
    qty: number;
    weight: string;
    equipped: boolean;
    attunable: boolean;
    attuned: boolean;
    usesFormula: string;
    reset: ResetType;
    rechargeFormula: string;
    description: string;
    grants: Grant[];
  }>({
    name: '',
    qty: 1,
    weight: '',
    equipped: true,
    attunable: false,
    attuned: false,
    usesFormula: '',
    reset: 'none',
    rechargeFormula: '',
    description: '',
    grants: [],
  });

  // ----- Custom Spell State -----
  const [spellForm, setSpellForm] = useState<{
    name: string;
    level: number;
    school: SpellSchool;
    castingTime: string;
    range: string;
    components: string;
    duration: string;
    concentration: boolean;
    ritual: boolean;
    alwaysPrepared: boolean;
    spellLists: string[];
    description: string;
    higherLevels: string;
    resourceCost?: ResourceCost;
    freeUses?: GrantUses;
  }>({
    name: '',
    level: 0,
    school: 'Evocation',
    castingTime: 'Action',
    range: '60 ft',
    components: 'V, S',
    duration: 'Instantaneous',
    concentration: false,
    ritual: false,
    alwaysPrepared: false,
    spellLists: [],
    description: '',
    higherLevels: '',
    resourceCost: undefined,
    freeUses: undefined,
  });

  // ----- Custom Action State -----
  const [actionForm, setActionForm] = useState<{
    name: string;
    actionTime: ActionTime;
    rollKind: 'ability' | 'skill' | 'none';
    ability: AbilityKey;
    skill: string;
    proficient: boolean;
    range: string;
    damageDice: string;
    damageType: string;
    saveAbility: string;
    description: string;
    resourceCost?: ResourceCost;
  }>({
    name: '',
    actionTime: defaultActionSlot,
    rollKind: 'ability',
    ability: 'str',
    skill: 'athletics',
    proficient: true,
    range: '5 ft',
    damageDice: '',
    damageType: '',
    saveAbility: '',
    description: '',
    resourceCost: undefined,
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setTab(defaultTab);
      setSearch('');
      setSpellFilterClass(defaultSpellFilterClass);
      setSpellFilterSchool(defaultSpellFilterSchool);
      setSpellFilterLevel(defaultSpellFilterLevel);
      setLinkedSourceKey(
        defaultLinkedSourceKey ??
          (character?.classId ? `class:${character.classId}` : 'none'),
      );
      setFeatForm((f) => ({ ...f, source: defaultSource, sourceLabel: defaultSourceLabel }));
      setActionForm((a) => ({ ...a, actionTime: defaultActionSlot }));
    }
    setOpen(nextOpen);
  };

  // Library entries for Tab 1
  const libraryEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list: any[] = [];
    if (mode === 'feature') list = library.features ?? [];
    else if (mode === 'weapon') list = (library.items ?? []).filter((i) => i.weapon);
    else if (mode === 'item') list = library.items ?? [];
    else if (mode === 'spell') {
      list = (library.spells ?? []).filter((sp) => {
        if (spellFilterClass !== 'all' && !(sp.spellLists ?? []).includes(spellFilterClass)) {
          return false;
        }
        if (spellFilterSchool !== 'all' && sp.school !== spellFilterSchool) {
          return false;
        }
        if (spellFilterLevel !== 'all' && sp.level !== Number(spellFilterLevel)) {
          return false;
        }
        return true;
      });
    } else if (mode === 'action') list = library.basicActions ?? [];

    if (!q) return list;
    return list.filter(
      (e) =>
        (e.name ?? '').toLowerCase().includes(q) ||
        (e.description ?? '').toLowerCase().includes(q) ||
        (e.sourceLabel ?? '').toLowerCase().includes(q),
    );
  }, [mode, library, search, spellFilterClass, spellFilterSchool, spellFilterLevel]);

  const renderLibraryMeta = (e: any): string => {
    if (mode === 'spell') {
      const lvlStr = e.level === 0 ? `Cantrip · ${e.school ?? ''}` : `L${e.level} · ${e.school ?? ''}`;
      const clsStr = e.spellLists?.length ? ` (${e.spellLists.join(', ')})` : '';
      return `${lvlStr}${clsStr}`;
    }
    if (mode === 'feature') return [e.sourceLabel, e.reset && e.reset !== 'none' ? `${e.reset} rest` : null].filter(Boolean).join(' · ');
    if (mode === 'weapon') return [e.weapon?.damageDice, e.weapon?.damageType, e.weapon?.masteryId ? `(${e.weapon.masteryId})` : null].filter(Boolean).join(' ');
    if (mode === 'item') return [e.weapon ? `${e.weapon.damageDice} ${e.weapon.damageType}` : null, e.attunable ? 'Attunable' : null].filter(Boolean).join(' · ');
    if (mode === 'action') return [e.slot, e.meta].filter(Boolean).join(' · ');
    return '';
  };

  const handlePickFromLibrary = (entry: any) => {
    if (mode === 'feature') {
      copyFromLibrary(characterId, 'features', entry.id, defaultSource ? { source: defaultSource } : undefined);
    } else if (mode === 'weapon') {
      copyFromLibrary(characterId, 'weapons', entry.id);
    } else if (mode === 'item') {
      copyFromLibrary(characterId, 'items', entry.id);
    } else if (mode === 'spell') {
      const linkMeta = resolveLinkedSource(linkedSourceKey);
      copyFromLibrary(characterId, 'spells', entry.id, {
        prepared: true,
        source: linkMeta.source,
        sourceLabel: linkMeta.sourceLabel,
        linkedSource: linkMeta.linkedSource
          ? { ...linkMeta.linkedSource, librarySpellId: entry.id }
          : undefined,
      });
    } else if (mode === 'action') {
      addAction(characterId, {
        name: entry.name,
        actionTime: entry.slot ?? 'action',
        description: entry.description ?? '',
        range: entry.meta,
        proficient: true,
      });
    }
    toast.success(`Added "${entry.name}" to character sheet`);
    setOpen(false);
  };

  const handleCreateCustom = () => {
    if (mode === 'feature') {
      const name = featForm.name.trim();
      if (!name) return toast.error('Please enter a feature name');
      const payload: Omit<CharacterFeature, 'id'> = {
        name,
        source: featForm.source,
        sourceLabel: featForm.sourceLabel.trim() || undefined,
        description: featForm.description,
        usesFormula: featForm.usesFormula.trim() || undefined,
        reset: featForm.reset,
        rechargeFormula: featForm.rechargeFormula.trim() || undefined,
        resourceCost: featForm.resourceCost,
        grants: featForm.grants.length ? featForm.grants : undefined,
      };
      addFeature(characterId, payload);
      if (saveToLibrary) {
        addLibraryEntry('features', payload);
      }
      toast.success(saveToLibrary ? `Created "${name}" & saved to Codex Library` : `Added "${name}" to character`);
      setOpen(false);
      return;
    }

    if (mode === 'weapon') {
      const name = weaponForm.name.trim();
      if (!name) return toast.error('Please enter a weapon name');
      const weightNum = weaponForm.weight.trim() ? parseFloat(weaponForm.weight) : undefined;
      const rangeNormalNum = weaponForm.rangeNormal.trim() ? parseInt(weaponForm.rangeNormal, 10) : undefined;
      const rangeLongNum = weaponForm.rangeLong.trim() ? parseInt(weaponForm.rangeLong, 10) : undefined;
      const rangeNormal = rangeNormalNum && rangeNormalNum > 0 ? rangeNormalNum : undefined;
      const rangeLong = rangeLongNum && rangeLongNum > 0 ? rangeLongNum : undefined;
      const cleanAoe =
        weaponForm.aoe && weaponForm.aoe.size > 0 ? weaponForm.aoe : undefined;
      addWeapon(characterId, {
        name,
        ability: weaponForm.ability,
        damageDice: weaponForm.damageDice.trim() || '1d6',
        damageType: weaponForm.damageType.trim() || 'slashing',
        bonus: weaponForm.bonus || undefined,
        rangeNormal,
        rangeLong,
        attackMode: weaponForm.attackMode === 'save' ? 'save' : undefined,
        saveAbility: weaponForm.attackMode === 'save' ? (weaponForm.saveAbility ?? 'dex') : undefined,
        saveDc: weaponForm.attackMode === 'save' ? weaponForm.saveDc : undefined,
        saveHalfOnSuccess:
          weaponForm.attackMode === 'save' && weaponForm.saveHalfOnSuccess ? true : undefined,
        aoe: cleanAoe,
        masteryId: weaponForm.masteryId || undefined,
        proficient: weaponForm.proficient,
        addAbilityToDamage: weaponForm.addAbilityToDamage ? undefined : false,
        weight: weightNum,
        attunable: weaponForm.attunable || undefined,
        description: weaponForm.description.trim() || undefined,
        resourceCost: weaponForm.resourceCost,
        ammo: weaponForm.ammo,
        grants: weaponForm.grants.length ? weaponForm.grants : undefined,
      });
      if (saveToLibrary) {
        const libItem: Omit<InventoryItem, 'id'> = {
          name,
          qty: 1,
          weight: weightNum,
          equipped: true,
          attunable: weaponForm.attunable || undefined,
          description: weaponForm.description.trim() || undefined,
          grants: weaponForm.grants.length ? weaponForm.grants : undefined,
          weapon: {
            ability: weaponForm.ability,
            damageDice: weaponForm.damageDice.trim() || '1d6',
            damageType: weaponForm.damageType.trim() || 'slashing',
            bonus: weaponForm.bonus || undefined,
            rangeNormal,
            rangeLong,
            attackMode: weaponForm.attackMode === 'save' ? 'save' : undefined,
            saveAbility: weaponForm.attackMode === 'save' ? (weaponForm.saveAbility ?? 'dex') : undefined,
            saveDc: weaponForm.attackMode === 'save' ? weaponForm.saveDc : undefined,
            saveHalfOnSuccess:
              weaponForm.attackMode === 'save' && weaponForm.saveHalfOnSuccess ? true : undefined,
            aoe: cleanAoe,
            masteryId: weaponForm.masteryId || undefined,
            proficient: weaponForm.proficient,
            addAbilityToDamage: weaponForm.addAbilityToDamage ? undefined : false,
            resourceCost: weaponForm.resourceCost,
            ammo: weaponForm.ammo ? { ...weaponForm.ammo, ammoItemId: undefined } : undefined,
          },
        };
        addLibraryEntry('items', libItem);
      }
      toast.success(saveToLibrary ? `Created "${name}" & saved to Codex Library` : `Added "${name}" to character`);
      setOpen(false);
      return;
    }

    if (mode === 'item') {
      const name = itemForm.name.trim();
      if (!name) return toast.error('Please enter an item name');
      const weightNum = itemForm.weight.trim() ? parseFloat(itemForm.weight) : undefined;
      const payload: Omit<InventoryItem, 'id'> = {
        name,
        qty: Math.max(1, itemForm.qty || 1),
        weight: weightNum,
        equipped: itemForm.equipped,
        attunable: itemForm.attunable || undefined,
        attuned: itemForm.attunable && itemForm.attuned ? true : undefined,
        usesFormula: itemForm.usesFormula.trim() || undefined,
        reset: itemForm.reset !== 'none' ? itemForm.reset : undefined,
        rechargeFormula: itemForm.rechargeFormula.trim() || undefined,
        description: itemForm.description.trim() || undefined,
        grants: itemForm.grants.length ? itemForm.grants : undefined,
      };
      addInventory(characterId, payload);
      if (saveToLibrary) {
        addLibraryEntry('items', { ...payload, qty: 1 });
      }
      toast.success(saveToLibrary ? `Created "${name}" & saved to Codex Library` : `Added "${name}" to character`);
      setOpen(false);
      return;
    }

    if (mode === 'spell') {
      const name = spellForm.name.trim();
      if (!name) return toast.error('Please enter a spell name');
      const linkMeta = resolveLinkedSource(linkedSourceKey);
      const payload = {
        name,
        level: spellForm.level,
        school: spellForm.school,
        castingTime: spellForm.castingTime.trim() || 'Action',
        range: spellForm.range.trim() || '60 ft',
        components: spellForm.components.trim() || 'V, S',
        duration: spellForm.duration.trim() || 'Instantaneous',
        concentration: spellForm.concentration || undefined,
        ritual: spellForm.ritual || undefined,
        alwaysPrepared: spellForm.alwaysPrepared || undefined,
        prepared: true,
        source: linkMeta.source,
        sourceLabel: linkMeta.sourceLabel,
        linkedSource: linkMeta.linkedSource,
        spellLists: spellForm.spellLists.length ? spellForm.spellLists : undefined,
        description: spellForm.description,
        higherLevels: spellForm.higherLevels.trim() || undefined,
        resourceCost: spellForm.resourceCost,
        freeUses: spellForm.level > 0 ? spellForm.freeUses : undefined,
      };
      addSpell(characterId, payload);
      if (saveToLibrary) {
        const { linkedSource: _ls, prepared: _pr, source: _src, sourceLabel: _sl, freeUses: _fu, ...libSpell } = payload;
        addLibraryEntry('spells', libSpell);
      }
      toast.success(saveToLibrary ? `Created "${name}" & saved to Codex Library` : `Added "${name}" to grimoire`);
      setOpen(false);
      return;
    }

    if (mode === 'action') {
      const name = actionForm.name.trim();
      if (!name) return toast.error('Please enter an action name');
      addAction(characterId, {
        name,
        actionTime: actionForm.actionTime,
        ability: actionForm.rollKind === 'ability' ? actionForm.ability : undefined,
        skill: actionForm.rollKind === 'skill' ? actionForm.skill : undefined,
        proficient: actionForm.proficient,
        range: actionForm.range.trim() || undefined,
        damageDice: actionForm.damageDice.trim() || undefined,
        damageType: actionForm.damageType.trim() || undefined,
        saveAbility: (actionForm.saveAbility || undefined) as AbilityKey | undefined,
        description: actionForm.description.trim() || undefined,
        resourceCost: actionForm.resourceCost,
      });
      if (saveToLibrary) {
        const slot =
          actionForm.actionTime === 'bonus' || actionForm.actionTime === 'reaction'
            ? actionForm.actionTime
            : actionForm.actionTime === 'free' || actionForm.actionTime === 'special'
            ? 'free'
            : 'action';
        const metaParts = [
          actionForm.range.trim(),
          actionForm.damageDice.trim()
            ? `${actionForm.damageDice.trim()} ${actionForm.damageType.trim()}`.trim()
            : '',
        ].filter(Boolean);
        addLibraryEntry('basicActions', {
          name,
          slot,
          meta: metaParts.join(' · ') || undefined,
          description: actionForm.description.trim() || name,
        });
      }
      toast.success(saveToLibrary ? `Created "${name}" & saved to Codex Library` : `Added "${name}" to character`);
      setOpen(false);
    }
  };

  const info = MODE_TITLES[mode];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            size="sm"
            variant={defaultTab === 'library' ? 'outline' : 'default'}
            className={
              defaultTab === 'library'
                ? 'border-royal/60 text-royal hover:bg-royal/10'
                : 'bg-oxblood text-primary-foreground hover:bg-oxblood-deep'
            }
          >
            {defaultTab === 'library' ? (
              <>
                <BookMarked className="h-3.5 w-3.5 mr-1" /> {buttonLabel ?? 'From Library'}
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 mr-1" /> {buttonLabel ?? 'Create Custom'}
              </>
            )}
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto border-2 border-ink/40 bg-parchment p-5 sm:p-6 text-ink shadow-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-oxblood-deep" />
            {info.title}
          </DialogTitle>
          <DialogDescription className="font-script text-base italic text-ink-faded">
            Pick an existing entry from your Codex Library, or craft your own homebrew and optionally save it to the Library for all characters.
          </DialogDescription>
        </DialogHeader>

        {/* Mode Switcher Tabs */}
        <div className="flex gap-2 border-b border-ink/20 pb-2">
          <Button
            type="button"
            size="sm"
            variant={tab === 'library' ? 'default' : 'outline'}
            onClick={() => setTab('library')}
            className={tab === 'library' ? 'bg-oxblood text-primary-foreground' : 'border-ink/40 bg-parchment-light'}
          >
            <BookMarked className="mr-1.5 h-3.5 w-3.5" /> {info.libLabel} ({libraryEntries.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === 'custom' ? 'default' : 'outline'}
            onClick={() => setTab('custom')}
            className={tab === 'custom' ? 'bg-oxblood text-primary-foreground' : 'border-ink/40 bg-parchment-light'}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> {info.customLabel}
          </Button>
        </div>

        {/* SPELL SOURCE LINKER (shown in both tabs when adding a spell) */}
        {mode === 'spell' && character && (
          <div className="rounded-sm border border-ink/25 bg-parchment-light p-2.5 space-y-1">
            <label className="block text-[0.7rem] uppercase tracking-wider text-ink-faded font-semibold">
              Link Spell to Source (if source is lost/unequipped/switched later, spell turns red &amp; deletable)
            </label>
            <select
              value={linkedSourceKey}
              onChange={(e) => setLinkedSourceKey(e.target.value)}
              className="w-full h-8 rounded-sm border border-ink/40 bg-parchment px-2 text-xs text-ink"
            >
              {character.classId && (
                <option value={`class:${character.classId}`}>
                  Class: {charClass?.name ?? character.classId}
                </option>
              )}
              {(character.features ?? []).length > 0 && (
                <optgroup label="Feats & Features">
                  {(character.features ?? []).map((f) => (
                    <option key={f.id} value={`feature:${f.id}`}>
                      {f.source === 'feat' ? 'Feat' : f.source === 'species' ? 'Species' : f.source === 'background' ? 'Background' : 'Feature'}: {f.name}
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
              <option value="none">Unlinked / Independent (Custom / Permanent)</option>
            </select>
          </div>
        )}

        {/* TAB 1: PICK FROM LIBRARY */}
        {tab === 'library' && (
          <div className="space-y-3">
            {mode === 'spell' && (
              <div className="grid gap-2 sm:grid-cols-3">
                <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                  Class Spell List
                  <select
                    value={spellFilterClass}
                    onChange={(e) => setSpellFilterClass(e.target.value)}
                    className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-xs text-ink"
                  >
                    <option value="all">All Class Lists (No Restriction)</option>
                    {library.classes.map((cl) => (
                      <option key={cl.id} value={cl.name}>{cl.name} Spell List</option>
                    ))}
                  </select>
                </label>
                <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                  School of Magic
                  <select
                    value={spellFilterSchool}
                    onChange={(e) => setSpellFilterSchool(e.target.value)}
                    className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-xs text-ink"
                  >
                    <option value="all">All Schools</option>
                    {SPELL_SCHOOLS.map((sch) => (
                      <option key={sch} value={sch}>{sch}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                  Spell Level
                  <select
                    value={spellFilterLevel}
                    onChange={(e) => setSpellFilterLevel(e.target.value)}
                    className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-xs text-ink"
                  >
                    <option value="all">All Levels (0–9)</option>
                    <option value="0">Cantrip (Level 0)</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                      <option key={lvl} value={String(lvl)}>Level {lvl}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faded" />
              <Input
                placeholder="Search your Codex Library..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 bg-parchment-light"
                autoFocus
              />
            </div>
            {libraryEntries.length === 0 ? (
              <div className="rounded-sm border border-dashed border-ink/30 p-8 text-center space-y-2">
                <p className="text-sm italic text-ink-faded">No matching entries found in the Library.</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setTab('custom')}
                  className="bg-oxblood text-primary-foreground"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Create It Now
                </Button>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                {libraryEntries.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => handlePickFromLibrary(e)}
                    className="w-full rounded-sm border border-ink/25 bg-parchment-light p-2.5 text-left hover:bg-secondary transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-ink text-sm">{e.name}</span>
                      <span className="text-xs text-ink-faded">{renderLibraryMeta(e)}</span>
                    </div>
                    {e.description && (
                      <p className="mt-0.5 text-xs text-ink-faded line-clamp-2">{e.description}</p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CUSTOM CREATOR */}
        {tab === 'custom' && (
          <div className="space-y-3">
            {/* FEATURE CREATOR */}
            {mode === 'feature' && (
              <div className="space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="text-xs text-ink-faded sm:col-span-2">
                    Feature / Feat Name
                    <SmartInput
                      value={featForm.name}
                      onValueChange={(v) => setFeatForm({ ...featForm, name: v })}
                      placeholder="e.g. Sentinel, Arcane Ward, Fey Step..."
                      className="mt-0.5 h-9 font-display bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Category
                    <select
                      value={featForm.source}
                      onChange={(e) => setFeatForm({ ...featForm, source: e.target.value as SourceType })}
                      className="mt-0.5 block w-full h-9 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm"
                    >
                      <option value="feat">Feat</option>
                      <option value="custom">Special / Homebrew</option>
                      <option value="class">Class Feature</option>
                      <option value="species">Species Trait</option>
                      <option value="background">Background Feature</option>
                    </select>
                  </label>
                </div>

                <div className="grid gap-2 sm:grid-cols-4">
                  <label className="text-xs text-ink-faded">
                    Source Label
                    <Input
                      value={featForm.sourceLabel}
                      onChange={(e) => setFeatForm({ ...featForm, sourceLabel: e.target.value })}
                      placeholder="Origin Feat, Boon..."
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Uses Formula
                    <Input
                      value={featForm.usesFormula}
                      onChange={(e) => setFeatForm({ ...featForm, usesFormula: e.target.value })}
                      placeholder="e.g. PB, 3, 1+CHA"
                      className="mt-0.5 h-8 font-mono bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Reset On
                    <select
                      value={featForm.reset}
                      onChange={(e) => setFeatForm({ ...featForm, reset: e.target.value as ResetType })}
                      className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm"
                    >
                      {RESETS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-ink-faded">
                    Recharge Amount
                    <Input
                      value={featForm.rechargeFormula}
                      onChange={(e) => setFeatForm({ ...featForm, rechargeFormula: e.target.value })}
                      placeholder="all, 1, 1d4"
                      className="mt-0.5 h-8 font-mono bg-parchment-light"
                    />
                  </label>
                </div>

                <label className="block text-xs text-ink-faded">
                  Description <span className="italic">(type \ to autocomplete glossary terms)</span>
                  <SmartTextarea
                    value={featForm.description}
                    onValueChange={(v) => setFeatForm({ ...featForm, description: v })}
                    rows={3}
                    placeholder="Describe what this feature does..."
                    className="mt-0.5 bg-parchment-light"
                  />
                </label>

                {(availableResources.length > 0 || featForm.resourceCost) && (
                  <ResourceCostPicker
                    value={featForm.resourceCost}
                    onChange={(resourceCost) => setFeatForm({ ...featForm, resourceCost })}
                    resources={availableResources}
                    label="Consumes Class / Special Resource"
                  />
                )}

                <GrantsEditor
                  grants={featForm.grants}
                  onChange={(grants) => setFeatForm({ ...featForm, grants })}
                  availableResources={availableResources}
                />
              </div>
            )}

            {/* WEAPON CREATOR */}
            {mode === 'weapon' && (
              <div className="space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="text-xs text-ink-faded sm:col-span-2">
                    Weapon Name
                    <SmartInput
                      value={weaponForm.name}
                      onValueChange={(v) => setWeaponForm({ ...weaponForm, name: v })}
                      placeholder="e.g. Sunblade, Dragonwrath Longbow..."
                      className="mt-0.5 h-9 font-display bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Magic Bonus
                    <Input
                      type="number"
                      value={weaponForm.bonus}
                      onChange={(e) => setWeaponForm({ ...weaponForm, bonus: parseInt(e.target.value || '0', 10) })}
                      className="mt-0.5 h-9 font-display bg-parchment-light"
                    />
                  </label>
                </div>

                <div className="grid gap-2 grid-cols-2 sm:grid-cols-4">
                  <label className="text-xs text-ink-faded">
                    Attack Ability
                    <select
                      value={weaponForm.ability}
                      onChange={(e) => setWeaponForm({ ...weaponForm, ability: e.target.value as AbilityKey })}
                      className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm uppercase"
                    >
                      {ABILITY_KEYS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-ink-faded">
                    Damage Dice
                    <Input
                      value={weaponForm.damageDice}
                      onChange={(e) => setWeaponForm({ ...weaponForm, damageDice: e.target.value })}
                      placeholder="1d8, 2d6"
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Damage Type
                    <Input
                      list="creator-damage-types"
                      value={weaponForm.damageType}
                      onChange={(e) => setWeaponForm({ ...weaponForm, damageType: e.target.value })}
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                    <datalist id="creator-damage-types">
                      {DAMAGE_TYPES.map((dt) => (
                        <option key={dt} value={dt} />
                      ))}
                    </datalist>
                  </label>
                  <label className="text-xs text-ink-faded">
                    Weapon Mastery
                    <select
                      value={weaponForm.masteryId}
                      onChange={(e) => setWeaponForm({ ...weaponForm, masteryId: e.target.value })}
                      className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm"
                    >
                      <option value="">— None —</option>
                      {WEAPON_MASTERIES.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-ink-faded">
                    Normal Range (ft)
                    <Input
                      type="number"
                      min={0}
                      value={weaponForm.rangeNormal}
                      onChange={(e) => setWeaponForm({ ...weaponForm, rangeNormal: e.target.value })}
                      placeholder="e.g. 80 (empty = melee)"
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Long Range (ft)
                    <Input
                      type="number"
                      min={0}
                      value={weaponForm.rangeLong}
                      onChange={(e) => setWeaponForm({ ...weaponForm, rangeLong: e.target.value })}
                      placeholder="e.g. 320 (disadvantage)"
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                </div>

                <WeaponDeliveryAoeEditor
                  value={{
                    attackMode: weaponForm.attackMode,
                    saveAbility: weaponForm.saveAbility,
                    saveDc: weaponForm.saveDc,
                    saveHalfOnSuccess: weaponForm.saveHalfOnSuccess,
                    aoe: weaponForm.aoe,
                  }}
                  onChange={(patch) => setWeaponForm((prev) => ({ ...prev, ...patch }))}
                />

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={weaponForm.proficient}
                      onChange={(e) => setWeaponForm({ ...weaponForm, proficient: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Proficient
                  </label>
                  <label className="flex items-center gap-1.5" title="Add ability modifier to weapon damage">
                    <input
                      type="checkbox"
                      checked={weaponForm.addAbilityToDamage}
                      onChange={(e) => setWeaponForm({ ...weaponForm, addAbilityToDamage: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Ability Mod to Dmg
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={weaponForm.attunable}
                      onChange={(e) => setWeaponForm({ ...weaponForm, attunable: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Requires Attunement
                  </label>
                  <label className="flex items-center gap-1.5">
                    Weight (lb):
                    <Input
                      type="number"
                      step="0.1"
                      value={weaponForm.weight}
                      onChange={(e) => setWeaponForm({ ...weaponForm, weight: e.target.value })}
                      className="h-7 w-16 bg-parchment-light"
                    />
                  </label>
                </div>

                <label className="block text-xs text-ink-faded">
                  Properties &amp; Description <span className="italic">(type \ for glossary)</span>
                  <SmartTextarea
                    value={weaponForm.description}
                    onValueChange={(v) => setWeaponForm({ ...weaponForm, description: v })}
                    rows={2}
                    placeholder="Versatile (1d10). Deals an extra 1d8 radiant damage on a hit..."
                    className="mt-0.5 bg-parchment-light"
                  />
                </label>

                <WeaponAmmoEditor
                  value={weaponForm.ammo}
                  onChange={(ammo) => setWeaponForm({ ...weaponForm, ammo })}
                  inventory={character?.inventory}
                />

                {(availableResources.length > 0 || weaponForm.resourceCost) && (
                  <ResourceCostPicker
                    value={weaponForm.resourceCost}
                    onChange={(resourceCost) => setWeaponForm({ ...weaponForm, resourceCost })}
                    resources={availableResources}
                    label="Consumes Class / Special Resource on Attack"
                  />
                )}

                <GrantsEditor
                  grants={weaponForm.grants}
                  onChange={(grants) => setWeaponForm({ ...weaponForm, grants })}
                  availableResources={availableResources}
                />
              </div>
            )}

            {/* ITEM CREATOR */}
            {mode === 'item' && (
              <div className="space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-4">
                  <label className="text-xs text-ink-faded sm:col-span-2">
                    Item Name
                    <SmartInput
                      value={itemForm.name}
                      onValueChange={(v) => setItemForm({ ...itemForm, name: v })}
                      placeholder="e.g. Cloak of Protection, Wand of Web..."
                      className="mt-0.5 h-9 font-display bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Quantity
                    <Input
                      type="number"
                      min={1}
                      value={itemForm.qty}
                      onChange={(e) => setItemForm({ ...itemForm, qty: Math.max(1, parseInt(e.target.value || '1', 10)) })}
                      className="mt-0.5 h-9 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Weight (lb)
                    <Input
                      type="number"
                      step="0.1"
                      value={itemForm.weight}
                      onChange={(e) => setItemForm({ ...itemForm, weight: e.target.value })}
                      placeholder="0"
                      className="mt-0.5 h-9 bg-parchment-light"
                    />
                  </label>
                </div>

                <WeaponDeliveryAoeEditor
                  value={{
                    attackMode: weaponForm.attackMode,
                    saveAbility: weaponForm.saveAbility,
                    saveDc: weaponForm.saveDc,
                    saveHalfOnSuccess: weaponForm.saveHalfOnSuccess,
                    aoe: weaponForm.aoe,
                  }}
                  onChange={(patch) => setWeaponForm((prev) => ({ ...prev, ...patch }))}
                />

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={itemForm.equipped}
                      onChange={(e) => setItemForm({ ...itemForm, equipped: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Equipped
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={itemForm.attunable}
                      onChange={(e) => setItemForm({ ...itemForm, attunable: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Requires Attunement
                  </label>
                  {itemForm.attunable && (
                    <label className="flex items-center gap-1.5 text-oxblood-deep font-medium">
                      <input
                        type="checkbox"
                        checked={itemForm.attuned}
                        onChange={(e) => setItemForm({ ...itemForm, attuned: e.target.checked })}
                        className="accent-oxblood"
                      />
                      Attuned Now
                    </label>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="text-xs text-ink-faded">
                    Charges Formula
                    <Input
                      value={itemForm.usesFormula}
                      onChange={(e) => setItemForm({ ...itemForm, usesFormula: e.target.value })}
                      placeholder="e.g. 7, PB"
                      className="mt-0.5 h-8 font-mono bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Reset On
                    <select
                      value={itemForm.reset}
                      onChange={(e) => setItemForm({ ...itemForm, reset: e.target.value as ResetType })}
                      className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm"
                    >
                      {RESETS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-ink-faded">
                    Recharge Amount
                    <Input
                      value={itemForm.rechargeFormula}
                      onChange={(e) => setItemForm({ ...itemForm, rechargeFormula: e.target.value })}
                      placeholder="all, 1d6+1"
                      className="mt-0.5 h-8 font-mono bg-parchment-light"
                    />
                  </label>
                </div>

                <label className="block text-xs text-ink-faded">
                  Description <span className="italic">(type \ for glossary)</span>
                  <SmartTextarea
                    value={itemForm.description}
                    onValueChange={(v) => setItemForm({ ...itemForm, description: v })}
                    rows={3}
                    placeholder="Item effects, lore, or usage notes..."
                    className="mt-0.5 bg-parchment-light"
                  />
                </label>

                <GrantsEditor
                  grants={itemForm.grants}
                  onChange={(grants) => setItemForm({ ...itemForm, grants })}
                  availableResources={availableResources}
                />
              </div>
            )}

            {/* SPELL CREATOR */}
            {mode === 'spell' && (
              <div className="space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-4">
                  <label className="text-xs text-ink-faded sm:col-span-2">
                    Spell Name
                    <SmartInput
                      value={spellForm.name}
                      onValueChange={(v) => setSpellForm({ ...spellForm, name: v })}
                      placeholder="e.g. Chrono Step, Eldritch Nova..."
                      className="mt-0.5 h-9 font-display bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Level (0 = Cantrip)
                    <Input
                      type="number"
                      min={0}
                      max={9}
                      value={spellForm.level}
                      onChange={(e) => setSpellForm({ ...spellForm, level: Math.max(0, Math.min(9, parseInt(e.target.value || '0', 10))) })}
                      className="mt-0.5 h-9 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    School
                    <select
                      value={spellForm.school}
                      onChange={(e) => setSpellForm({ ...spellForm, school: e.target.value as SpellSchool })}
                      className="mt-0.5 block w-full h-9 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm"
                    >
                      {SPELL_SCHOOLS.map((sch) => (
                        <option key={sch} value={sch}>{sch}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid gap-2 grid-cols-2 sm:grid-cols-4">
                  <label className="text-xs text-ink-faded">
                    Casting Time
                    <CastingTimePicker
                      value={spellForm.castingTime}
                      onChange={(v) => setSpellForm({ ...spellForm, castingTime: v })}
                      compact
                      className="mt-0.5"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Range
                    <Input
                      value={spellForm.range}
                      onChange={(e) => setSpellForm({ ...spellForm, range: e.target.value })}
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Components
                    <Input
                      value={spellForm.components}
                      onChange={(e) => setSpellForm({ ...spellForm, components: e.target.value })}
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Duration
                    <Input
                      value={spellForm.duration}
                      onChange={(e) => setSpellForm({ ...spellForm, duration: e.target.value })}
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                </div>

                <WeaponDeliveryAoeEditor
                  value={{
                    attackMode: weaponForm.attackMode,
                    saveAbility: weaponForm.saveAbility,
                    saveDc: weaponForm.saveDc,
                    saveHalfOnSuccess: weaponForm.saveHalfOnSuccess,
                    aoe: weaponForm.aoe,
                  }}
                  onChange={(patch) => setWeaponForm((prev) => ({ ...prev, ...patch }))}
                />

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={spellForm.concentration}
                      onChange={(e) => setSpellForm({ ...spellForm, concentration: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Concentration
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={spellForm.ritual}
                      onChange={(e) => setSpellForm({ ...spellForm, ritual: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Ritual
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={spellForm.alwaysPrepared}
                      onChange={(e) => setSpellForm({ ...spellForm, alwaysPrepared: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Always Prepared
                  </label>
                </div>

                {spellForm.level > 0 && (
                  <div className="rounded-sm border border-forest/30 bg-forest/5 p-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.68rem] font-display uppercase tracking-wider text-forest font-semibold">
                        Free Casts / At-Will (Without a Spell Slot)
                      </span>
                      {spellForm.freeUses?.formula && (
                        <button
                          type="button"
                          onClick={() => setSpellForm({ ...spellForm, freeUses: undefined })}
                          className="text-[0.65rem] text-destructive hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { label: 'None (Slot Only)', uses: undefined },
                        { label: 'At-Will', uses: { formula: 'at-will', reset: 'none' as ResetType, used: 0 } },
                        { label: '1 / Long Rest', uses: { formula: '1', reset: 'long' as ResetType, used: 0 } },
                        { label: '1 / Short Rest', uses: { formula: '1', reset: 'short' as ResetType, used: 0 } },
                        { label: 'PB / Long Rest', uses: { formula: 'PB', reset: 'long' as ResetType, used: 0 } },
                      ].map((preset) => {
                        const cur = spellForm.freeUses;
                        const isSelected =
                          (!preset.uses && !cur?.formula) ||
                          (preset.uses &&
                            cur?.formula === preset.uses.formula &&
                            (cur?.reset ?? 'none') === preset.uses.reset);
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setSpellForm({ ...spellForm, freeUses: preset.uses })}
                            className={cn(
                              'rounded-sm border px-2 py-0.5 text-xs transition-colors',
                              isSelected
                                ? 'border-forest bg-forest text-primary-foreground font-semibold'
                                : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                            )}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                    {spellForm.freeUses?.formula &&
                      spellForm.freeUses.formula.trim().toLowerCase() !== 'at-will' && (
                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <label className="text-[0.65rem] text-ink-faded">
                            Max Formula (1, PB, CHA…)
                            <Input
                              value={spellForm.freeUses.formula}
                              onChange={(e) =>
                                setSpellForm({
                                  ...spellForm,
                                  freeUses: { ...spellForm.freeUses!, formula: e.target.value },
                                })
                              }
                              className="mt-0.5 h-7 px-2 text-xs font-mono bg-parchment-light"
                            />
                          </label>
                          <label className="text-[0.65rem] text-ink-faded">
                            Rest Reset
                            <select
                              value={spellForm.freeUses.reset ?? 'long'}
                              onChange={(e) =>
                                setSpellForm({
                                  ...spellForm,
                                  freeUses: {
                                    ...spellForm.freeUses!,
                                    reset: e.target.value as ResetType,
                                  },
                                })
                              }
                              className="mt-0.5 block w-full h-7 rounded-sm border border-ink/35 bg-parchment-light px-1.5 text-xs text-ink"
                            >
                              <option value="long">Long Rest</option>
                              <option value="short">Short Rest</option>
                              <option value="dawn">Dawn</option>
                              <option value="none">Manual</option>
                            </select>
                          </label>
                        </div>
                      )}
                  </div>
                )}

                <div>
                  <div className="text-xs text-ink-faded mb-1">Class Spell Lists (optional):</div>
                  <div className="flex flex-wrap gap-1">
                    {library.classes.map((cl) => {
                      const active = spellForm.spellLists.includes(cl.name);
                      return (
                        <button
                          key={cl.id}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? spellForm.spellLists.filter((x) => x !== cl.name)
                              : [...spellForm.spellLists, cl.name];
                            setSpellForm({ ...spellForm, spellLists: next });
                          }}
                          className={cn(
                            'rounded-sm border px-2 py-0.5 text-xs transition-colors',
                            active
                              ? 'border-oxblood bg-oxblood/15 text-oxblood-deep font-medium'
                              : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                          )}
                        >
                          {cl.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block text-xs text-ink-faded">
                  Description <span className="italic">(type \ for glossary)</span>
                  <SmartTextarea
                    value={spellForm.description}
                    onValueChange={(v) => setSpellForm({ ...spellForm, description: v })}
                    rows={3}
                    placeholder="Spell effect..."
                    className="mt-0.5 bg-parchment-light"
                  />
                </label>

                <label className="block text-xs text-ink-faded">
                  At Higher Levels / Cantrip Scaling
                  <Input
                    value={spellForm.higherLevels}
                    onChange={(e) => setSpellForm({ ...spellForm, higherLevels: e.target.value })}
                    placeholder="e.g. +1d6 per slot level above 1st"
                    className="mt-0.5 h-8 bg-parchment-light"
                  />
                </label>

                {(availableResources.length > 0 || spellForm.resourceCost) && (
                  <ResourceCostPicker
                    value={spellForm.resourceCost}
                    onChange={(resourceCost) => setSpellForm({ ...spellForm, resourceCost })}
                    resources={availableResources}
                    label="Consumes Class / Special Resource on Cast"
                  />
                )}
              </div>
            )}

            {/* ACTION CREATOR */}
            {mode === 'action' && (
              <div className="space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="text-xs text-ink-faded sm:col-span-2">
                    Action Name
                    <SmartInput
                      value={actionForm.name}
                      onValueChange={(v) => setActionForm({ ...actionForm, name: v })}
                      placeholder="e.g. Shield Bash, Taunt, Misty Dodge..."
                      className="mt-0.5 h-9 font-display bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Action Economy Slot
                    <select
                      value={actionForm.actionTime}
                      onChange={(e) => setActionForm({ ...actionForm, actionTime: e.target.value as ActionTime })}
                      className="mt-0.5 block w-full h-9 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm capitalize"
                    >
                      <option value="action">Action</option>
                      <option value="bonus">Bonus Action</option>
                      <option value="reaction">Reaction</option>
                      <option value="free">Free Action (No Action / Triggered)</option>
                    </select>
                  </label>
                </div>

                <div className="grid gap-2 grid-cols-2 sm:grid-cols-4">
                  <label className="text-xs text-ink-faded">
                    Check / Attack Roll
                    <select
                      value={actionForm.rollKind}
                      onChange={(e) => setActionForm({ ...actionForm, rollKind: e.target.value as any })}
                      className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm"
                    >
                      <option value="ability">Ability Roll</option>
                      <option value="skill">Skill Check</option>
                      <option value="none">No Roll / Auto</option>
                    </select>
                  </label>

                  {actionForm.rollKind === 'ability' && (
                    <label className="text-xs text-ink-faded">
                      Ability
                      <select
                        value={actionForm.ability}
                        onChange={(e) => setActionForm({ ...actionForm, ability: e.target.value as AbilityKey })}
                        className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm uppercase"
                      >
                        {ABILITY_KEYS.map((a) => (
                          <option key={a} value={a}>{a}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  {actionForm.rollKind === 'skill' && (
                    <label className="text-xs text-ink-faded">
                      Skill
                      <select
                        value={actionForm.skill}
                        onChange={(e) => setActionForm({ ...actionForm, skill: e.target.value })}
                        className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm"
                      >
                        {SKILLS.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="text-xs text-ink-faded">
                    Range
                    <Input
                      value={actionForm.range}
                      onChange={(e) => setActionForm({ ...actionForm, range: e.target.value })}
                      placeholder="5 ft, 30 ft, Self"
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>

                  <label className="text-xs text-ink-faded">
                    Target Save
                    <select
                      value={actionForm.saveAbility}
                      onChange={(e) => setActionForm({ ...actionForm, saveAbility: e.target.value })}
                      className="mt-0.5 block w-full h-8 rounded-sm border border-ink/40 bg-parchment-light px-2 text-sm uppercase"
                    >
                      <option value="">— None —</option>
                      {ABILITY_KEYS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 items-end">
                  <label className="text-xs text-ink-faded">
                    Damage Dice (optional)
                    <Input
                      value={actionForm.damageDice}
                      onChange={(e) => setActionForm({ ...actionForm, damageDice: e.target.value })}
                      placeholder="1d6, 2d8"
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                  <label className="text-xs text-ink-faded">
                    Damage Type
                    <Input
                      value={actionForm.damageType}
                      onChange={(e) => setActionForm({ ...actionForm, damageType: e.target.value })}
                      placeholder="bludgeoning, fire"
                      className="mt-0.5 h-8 bg-parchment-light"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-xs h-8">
                    <input
                      type="checkbox"
                      checked={actionForm.proficient}
                      onChange={(e) => setActionForm({ ...actionForm, proficient: e.target.checked })}
                      className="accent-oxblood"
                    />
                    Add Proficiency Bonus
                  </label>
                </div>

                <label className="block text-xs text-ink-faded">
                  Description <span className="italic">(type \ for glossary)</span>
                  <SmartTextarea
                    value={actionForm.description}
                    onValueChange={(v) => setActionForm({ ...actionForm, description: v })}
                    rows={3}
                    placeholder="What happens when you take this action..."
                    className="mt-0.5 bg-parchment-light"
                  />
                </label>

                {(availableResources.length > 0 || actionForm.resourceCost) && (
                  <ResourceCostPicker
                    value={actionForm.resourceCost}
                    onChange={(resourceCost) => setActionForm({ ...actionForm, resourceCost })}
                    resources={availableResources}
                    label="Consumes Class / Special Resource on Use"
                  />
                )}
              </div>
            )}

            {/* SAVE TO LIBRARY BAR */}
            <div className="rounded-sm border border-oxblood/30 bg-oxblood/10 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-medium text-oxblood-deep cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToLibrary}
                  onChange={(e) => setSaveToLibrary(e.target.checked)}
                  className="h-4 w-4 accent-oxblood"
                />
                <span>
                  <strong>Also save to Codex Library</strong> — makes this reusable across all your characters
                </span>
              </label>
              <Button
                type="button"
                onClick={handleCreateCustom}
                className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
              >
                <Check className="mr-1.5 h-4 w-4" />
                {saveToLibrary ? 'Add to Sheet & Library' : 'Add to Character Sheet'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
