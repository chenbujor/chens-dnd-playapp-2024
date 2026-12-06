import { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ABILITY_KEYS,
  ABILITY_NAMES,
  type AbilityKey,
  type CasterType,
  type CharacterFeature,
  type ClassEntry,
  type ClassResourceDef,
  type ResetType,
} from '@/lib/types';
import { useAppStore, uid } from '@/lib/store';
import { filterLibraryBySources } from '@/lib/sources';
import type { Character } from '@/lib/types';
import { KeywordText } from '@/components/KeywordText';
import { GrantsEditor } from '@/components/GrantsEditor';
import { ResourceCostPicker, type ResourceOption } from '@/components/ResourceCostPicker';
import { cn } from '@/lib/utils';
import {
  Swords,
  Shield,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Search,
  Wand2,
  Heart,
  Pencil,
  Copy,
  ChevronDown,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';

const HIT_DICE = [6, 8, 10, 12] as const;

const CASTER_OPTIONS: { value: CasterType; label: string; desc: string }[] = [
  { value: 'none', label: 'Non-Caster', desc: 'No spell slots by default' },
  { value: 'full', label: 'Full Caster (L1–L9)', desc: 'Wizard, Cleric, Druid, Bard, Sorcerer progression' },
  { value: 'half', label: 'Half Caster (L1–L5)', desc: 'Paladin, Ranger, Artificer progression' },
  { value: 'third', label: 'Third Caster (L1–L4)', desc: 'Eldritch Knight, Arcane Trickster progression' },
  { value: 'pact', label: 'Pact Magic', desc: 'Warlock short-rest Pact Magic slots' },
];

const RESETS: ResetType[] = ['none', 'short', 'long', 'dawn'];

interface ClassPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentClassId: string;
  character?: Character;
  characterLevel?: number;
  initialMode?: 'browse' | 'create';
  onSelectClass: (result: {
    classId: string;
    saves: AbilityKey[];
    subclassId?: string;
  }) => void;
}

export const ClassPickerDialog = ({
  open,
  onOpenChange,
  currentClassId,
  character,
  characterLevel = 1,
  initialMode = 'browse',
  onSelectClass,
}: ClassPickerDialogProps) => {
  const allClasses = useAppStore((s) => s.library.classes) ?? [];
  const [showAllSources, setShowAllSources] = useState(false);
  const classes = useMemo(
    () => filterLibraryBySources(allClasses, 'classes', character, showAllSources),
    [allClasses, character, showAllSources],
  );
  const addClass = useAppStore((s) => s.addClass);
  const updateClass = useAppStore((s) => s.updateClass);
  const removeClass = useAppStore((s) => s.removeClass);

  const [mode, setMode] = useState<'browse' | 'create' | 'edit'>(initialMode);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(currentClassId || classes[0]?.id || 'fighter');

  // Custom Class Builder State
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [className, setClassName] = useState('');
  const [hitDie, setHitDie] = useState<number>(8);
  const [caster, setCaster] = useState<CasterType>('none');
  const [primaryAbilities, setPrimaryAbilities] = useState<AbilityKey[]>(['str']);
  const [saves, setSaves] = useState<AbilityKey[]>(['str', 'con']);
  const [armorProfs, setArmorProfs] = useState('Light Armor, Medium Armor, Shields');
  const [weaponProfs, setWeaponProfs] = useState('Simple Weapons, Martial Weapons');
  const [toolProfs, setToolProfs] = useState('');
  const [draftResources, setDraftResources] = useState<ClassResourceDef[]>([]);
  const [draftFeatures, setDraftFeatures] = useState<CharacterFeature[]>([
    {
      id: uid(),
      name: 'Core Class Feature',
      source: 'class',
      level: 1,
      reset: 'none',
      description: 'Describe what your custom class gains at Level 1.',
    },
  ]);
  const [expandedFeatureId, setExpandedFeatureId] = useState<string | null>(null);
  const [templateClassId, setTemplateClassId] = useState<string>('blank');

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setSearch('');
    setSelectedId(currentClassId || classes[0]?.id || 'fighter');
    if (initialMode === 'create') {
      resetCustomForm();
    }
  }, [open, initialMode, currentClassId]);

  const resetCustomForm = () => {
    const firstFeatId = uid();
    setEditingClassId(null);
    setTemplateClassId('blank');
    setClassName('');
    setHitDie(8);
    setCaster('none');
    setPrimaryAbilities(['str']);
    setSaves(['str', 'con']);
    setArmorProfs('');
    setWeaponProfs('');
    setToolProfs('');
    setDraftResources([]);
    setDraftFeatures([
      {
        id: firstFeatId,
        name: 'Level 1 Feature',
        source: 'class',
        level: 1,
        reset: 'none',
        description: '',
      },
    ]);
    setExpandedFeatureId(firstFeatId);
  };

  const loadClassIntoForm = (cls: ClassEntry, asClone: boolean) => {
    setEditingClassId(asClone ? null : cls.id);
    setClassName(asClone ? `${cls.name} (Homebrew)` : cls.name);
    setHitDie(cls.hitDie ?? 8);
    setCaster(cls.caster ?? 'none');
    setPrimaryAbilities(cls.primaryAbility?.length ? [...cls.primaryAbility] : ['str']);
    setSaves(cls.saves?.length ? [...cls.saves] : ['str', 'con']);
    setArmorProfs('');
    setWeaponProfs('');
    setToolProfs('');
    const resIdMap = new Map<string, string>();
    const clonedResources = (cls.resources ?? []).map((r) => {
      const newId = asClone ? `res-${uid()}` : r.id;
      resIdMap.set(r.id, newId);
      return {
        ...JSON.parse(JSON.stringify(r)),
        id: newId,
      };
    });
    setDraftResources(clonedResources);
    const clonedFeats: CharacterFeature[] = (cls.features ?? []).map((f) => {
      const copy: CharacterFeature = {
        ...JSON.parse(JSON.stringify(f)),
        id: asClone ? uid() : f.id,
      };
      if (asClone && copy.resourceCost && resIdMap.has(copy.resourceCost.resourceId)) {
        copy.resourceCost = {
          ...copy.resourceCost,
          resourceId: resIdMap.get(copy.resourceCost.resourceId)!,
        };
      }
      if (asClone && copy.grants?.length) {
        copy.grants = copy.grants.map((g) => {
          if (
            g.kind === 'inline-action' &&
            g.action.resourceCost &&
            resIdMap.has(g.action.resourceCost.resourceId)
          ) {
            return {
              ...g,
              action: {
                ...g.action,
                resourceCost: {
                  ...g.action.resourceCost,
                  resourceId: resIdMap.get(g.action.resourceCost.resourceId)!,
                },
              },
            };
          }
          return g;
        });
      }
      return copy;
    });
    setDraftFeatures(clonedFeats);
    setExpandedFeatureId(clonedFeats[0]?.id ?? null);
  };

  const handleApplyTemplate = (tmplId: string) => {
    setTemplateClassId(tmplId);
    if (tmplId === 'blank') {
      resetCustomForm();
      return;
    }
    const found = classes.find((c) => c.id === tmplId);
    if (found) {
      loadClassIntoForm(found, true);
    }
  };

  const togglePrimaryAbility = (ab: AbilityKey) => {
    setPrimaryAbilities((prev) =>
      prev.includes(ab)
        ? prev.length > 1
          ? prev.filter((k) => k !== ab)
          : prev
        : [...prev, ab],
    );
  };

  const toggleSaveAbility = (ab: AbilityKey) => {
    setSaves((prev) =>
      prev.includes(ab)
        ? prev.length > 1
          ? prev.filter((k) => k !== ab)
          : prev
        : [...prev, ab],
    );
  };

  const handleAddDraftResource = () => {
    const newRes: ClassResourceDef = {
      id: `res-${uid()}`,
      name: 'Class Points',
      minLevel: 1,
      scalingMode: 'formula',
      formula: 'LEVEL',
      levelTiers: [
        { level: 1, value: 2 },
        { level: 5, value: 3 },
        { level: 11, value: 4 },
        { level: 17, value: 5 },
      ],
      reset: 'short',
    };
    setDraftResources((prev) => [...prev, newRes]);
  };

  const handleUpdateDraftResource = (rid: string, patch: Partial<ClassResourceDef>) => {
    setDraftResources((prev) =>
      prev.map((r) => (r.id === rid ? { ...r, ...patch } : r)),
    );
  };

  const handleRemoveDraftResource = (rid: string) => {
    setDraftResources((prev) => prev.filter((r) => r.id !== rid));
  };

  const draftResourceOptions = useMemo<ResourceOption[]>(() => {
    const list: ResourceOption[] = [];
    for (const r of draftResources) {
      if (r.name.trim()) list.push({ id: r.id, name: r.name.trim() });
    }
    for (const f of draftFeatures) {
      if (f.usesFormula?.trim() && f.name.trim()) {
        list.push({ id: f.id, name: f.name.trim() });
      }
    }
    return list;
  }, [draftResources, draftFeatures]);

  const handleAddDraftFeature = () => {
    const newId = uid();
    const nextFeat: CharacterFeature = {
      id: newId,
      name: 'New Class Feature',
      source: 'class',
      level: characterLevel || 1,
      reset: 'none',
      description: '',
    };
    setDraftFeatures((prev) => [...prev, nextFeat]);
    setExpandedFeatureId(newId);
  };

  const handleUpdateDraftFeature = (fid: string, patch: Partial<CharacterFeature>) => {
    setDraftFeatures((prev) =>
      prev.map((f) => (f.id === fid ? { ...f, ...patch } : f)),
    );
  };

  const handleRemoveDraftFeature = (fid: string) => {
    setDraftFeatures((prev) => prev.filter((f) => f.id !== fid));
  };

  const handleSaveCustomClass = () => {
    const trimmedName = className.trim();
    if (!trimmedName) {
      toast.error('Please enter a name for your custom class');
      return;
    }

    const splitList = (raw: string) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const armorList = splitList(armorProfs);
    const weaponList = splitList(weaponProfs);
    const toolList = splitList(toolProfs);

    const preparedFeatures: CharacterFeature[] = draftFeatures
      .filter((f) => f.name.trim())
      .map((f, idx) => ({
        ...f,
        id: f.id || uid(),
        name: f.name.trim(),
        source: 'class' as const,
        sourceLabel: trimmedName,
        level: Math.max(1, Math.min(20, f.level ?? 1)),
        ...(idx === 0 && (armorList.length > 0 || weaponList.length > 0 || toolList.length > 0)
          ? {
              proficiencyGrants: {
                ...(f.proficiencyGrants ?? {}),
                ...(armorList.length > 0 ? { armor: armorList } : {}),
                ...(weaponList.length > 0 ? { weapons: weaponList } : {}),
                ...(toolList.length > 0 ? { tools: toolList } : {}),
              },
            }
          : {}),
      }))
      .sort((a, b) => (a.level ?? 1) - (b.level ?? 1));

    // If proficiencies were specified but no feature existed, create a L1 Proficiencies feature
    if (
      preparedFeatures.length === 0 &&
      (armorList.length > 0 || weaponList.length > 0 || toolList.length > 0)
    ) {
      preparedFeatures.push({
        id: uid(),
        name: `${trimmedName} Proficiencies`,
        source: 'class',
        sourceLabel: trimmedName,
        level: 1,
        reset: 'none',
        description: [
          armorList.length ? `Armor: ${armorList.join(', ')}` : '',
          weaponList.length ? `Weapons: ${weaponList.join(', ')}` : '',
          toolList.length ? `Tools: ${toolList.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        proficiencyGrants: {
          ...(armorList.length ? { armor: armorList } : {}),
          ...(weaponList.length ? { weapons: weaponList } : {}),
          ...(toolList.length ? { tools: toolList } : {}),
        },
      });
    }

    const preparedResources: ClassResourceDef[] = draftResources
      .filter((r) => r.name.trim())
      .map((r) => ({
        ...r,
        id: r.id || `res-${uid()}`,
        name: r.name.trim(),
        minLevel: Math.max(1, Math.min(20, r.minLevel ?? 1)),
        levelTiers:
          r.scalingMode === 'table'
            ? [...(r.levelTiers ?? [])]
                .filter((t) => !isNaN(t.level) && !isNaN(t.value))
                .sort((a, b) => a.level - b.level)
            : r.levelTiers,
      }));

    if (editingClassId) {
      updateClass(editingClassId, {
        name: trimmedName,
        hitDie,
        caster,
        primaryAbility: primaryAbilities,
        saves,
        resources: preparedResources.length > 0 ? preparedResources : undefined,
        features: preparedFeatures,
      });
      toast.success(`Updated class "${trimmedName}"`);
      onSelectClass({ classId: editingClassId, saves });
      onOpenChange(false);
      return;
    }

    const newId = addClass({
      name: trimmedName,
      hitDie,
      caster,
      primaryAbility: primaryAbilities,
      saves,
      builtin: false,
      resources: preparedResources.length > 0 ? preparedResources : undefined,
      features: preparedFeatures,
      subclasses: [],
    });

    toast.success(`Created custom class "${trimmedName}" & assigned to character!`);
    onSelectClass({ classId: newId, saves, subclassId: undefined });
    onOpenChange(false);
  };

  const filteredClasses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.features ?? []).some((f) => f.name.toLowerCase().includes(q)),
    );
  }, [classes, search]);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedId) ?? classes[0],
    [classes, selectedId],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto border-2 border-ink/40 bg-parchment p-5 sm:p-6 text-ink shadow-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
              <Swords className="h-5 w-5 text-oxblood-deep" />
              {mode === 'create'
                ? 'Create Custom Class'
                : mode === 'edit'
                ? `Edit Class: ${className}`
                : 'Choose or Create Class'}
            </DialogTitle>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={mode === 'browse' ? 'default' : 'outline'}
                onClick={() => setMode('browse')}
                className={
                  mode === 'browse'
                    ? 'bg-oxblood text-primary-foreground'
                    : 'border-ink/40 bg-parchment-light'
                }
              >
                Browse Classes ({classes.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === 'create' ? 'default' : 'outline'}
                onClick={() => {
                  resetCustomForm();
                  setMode('create');
                }}
                className={
                  mode === 'create'
                    ? 'bg-oxblood text-primary-foreground'
                    : 'border-oxblood/50 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10'
                }
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> Create Custom Class
              </Button>
            </div>
          </div>
          <DialogDescription className="font-script text-base italic text-ink-faded">
            {mode === 'browse'
              ? 'Inspect class hit dice, saving throws, spellcasting progression, and level features — or craft your own homebrew class.'
              : 'Define your custom class’s hit die, spellcasting progression, saving throws, proficiencies, and level features. It will be saved to your Codex Library and applied directly to your character.'}
          </DialogDescription>
        </DialogHeader>

        {mode === 'browse' ? (
          <div className="grid gap-4 md:grid-cols-[240px,1fr] pt-2">
            {/* Left Sidebar: Class List */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faded" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search classes..."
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
              <div className="max-h-[55vh] overflow-y-auto space-y-1 pr-1">
                {filteredClasses.map((cl) => {
                  const isSel = cl.id === activeClass?.id;
                  const isCurrent = cl.id === currentClassId;
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => setSelectedId(cl.id)}
                      className={cn(
                        'w-full rounded-sm border px-2.5 py-2 text-left transition-all flex items-center justify-between gap-2',
                        isSel
                          ? 'border-oxblood bg-oxblood text-primary-foreground shadow-sm'
                          : 'border-ink/25 bg-parchment-light text-ink hover:bg-secondary',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="font-display text-sm truncate flex items-center gap-1.5">
                          <span>{cl.name}</span>
                          {!cl.builtin && (
                            <span
                              className={cn(
                                'rounded-sm px-1 py-0.1 text-[0.55rem] uppercase font-sans',
                                isSel
                                  ? 'bg-primary-foreground/20 text-primary-foreground'
                                  : 'bg-royal/15 text-royal',
                              )}
                            >
                              Custom
                            </span>
                          )}
                        </div>
                        <div
                          className={cn(
                            'text-[0.62rem] uppercase tracking-wider',
                            isSel ? 'text-primary-foreground/80' : 'text-ink-faded',
                          )}
                        >
                          d{cl.hitDie} · {(cl.saves ?? []).join('/').toUpperCase()}
                          {cl.caster && cl.caster !== 'none' ? ` · ${cl.caster}` : ''}
                        </div>
                      </div>
                      {isCurrent && (
                        <Check
                          className={cn(
                            'h-4 w-4 shrink-0',
                            isSel ? 'text-primary-foreground' : 'text-forest',
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  resetCustomForm();
                  setMode('create');
                }}
                className="w-full border-dashed border-oxblood/60 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10 font-display"
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> New Custom Class
              </Button>
            </div>

            {/* Right Panel: Selected Class Details */}
            {activeClass ? (
              <div className="parchment-panel rounded-md p-4 space-y-3 max-h-[62vh] overflow-y-auto">
                <div className="relative z-10 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display text-2xl text-oxblood-deep">
                          {activeClass.name}
                        </h3>
                        {!activeClass.builtin && (
                          <span className="rounded-sm border border-royal/40 bg-royal/10 px-2 py-0.5 text-[0.65rem] font-display uppercase text-royal">
                            Custom Class
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-faded">
                        <span className="rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink">
                          Hit Die: <strong>d{activeClass.hitDie}</strong>
                        </span>
                        <span className="rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink">
                          Primary:{' '}
                          <strong className="uppercase">
                            {(activeClass.primaryAbility ?? []).join(' / ')}
                          </strong>
                        </span>
                        <span className="rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink">
                          Saves:{' '}
                          <strong className="uppercase">
                            {(activeClass.saves ?? []).join(', ')}
                          </strong>
                        </span>
                        <span className="rounded-sm border border-ink/25 bg-parchment-light px-2 py-0.5 font-display text-ink capitalize">
                          Spellcasting: <strong>{activeClass.caster || 'none'}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          loadClassIntoForm(activeClass, false);
                          setMode('edit');
                        }}
                        className="h-7 px-2.5 text-xs border-ink/35 bg-parchment-light hover:bg-secondary"
                        title="Edit this class's stats and features"
                      >
                        <Pencil className="mr-1 h-3 w-3" /> Edit Class
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          loadClassIntoForm(activeClass, true);
                          setMode('create');
                        }}
                        className="h-7 px-2.5 text-xs border-ink/35 bg-parchment-light hover:bg-secondary"
                        title="Use this class as a starting template for a new custom class"
                      >
                        <Copy className="mr-1 h-3 w-3" /> Clone as Custom
                      </Button>
                      {!activeClass.builtin && classes.length > 1 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (confirm(`Delete custom class "${activeClass.name}" from Library?`)) {
                              removeClass(activeClass.id);
                              setSelectedId(classes.find((c) => c.id !== activeClass.id)?.id ?? 'fighter');
                            }
                          }}
                          className="h-7 px-2 text-xs border-destructive/40 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="ink-divider" />

                  {/* Unique Class Resources summary */}
                  {(activeClass.resources?.length ?? 0) > 0 && (
                    <div className="space-y-1">
                      <div className="text-[0.68rem] font-display uppercase tracking-wider text-oxblood-deep flex items-center gap-1">
                        <Zap className="h-3 w-3" /> Unique Class Resources ({activeClass.resources!.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeClass.resources!.map((res) => (
                          <span
                            key={res.id}
                            className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-2 py-0.5 text-xs font-display text-oxblood-deep"
                          >
                            {res.name}
                            <span className="ml-1 font-sans text-[0.65rem] text-ink-faded">
                              ({res.scalingMode === 'table'
                                ? (res.levelTiers ?? []).map((t) => `L${t.level}:${t.value}`).join(', ')
                                : res.formula} · {res.reset} rest)
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Subclasses summary */}
                  {(activeClass.subclasses?.length ?? 0) > 0 && (
                    <div className="space-y-1">
                      <div className="text-[0.68rem] font-display uppercase tracking-wider text-ink-faded">
                        Available Subclasses ({activeClass.subclasses.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeClass.subclasses.map((sb) => (
                          <span
                            key={sb.id}
                            className="rounded-sm border border-oxblood/30 bg-parchment-light px-2 py-0.5 text-xs font-display text-oxblood-deep"
                          >
                            {sb.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Class Features List */}
                  <div className="space-y-2">
                    <div className="text-[0.68rem] font-display uppercase tracking-wider text-ink-faded">
                      Class Features ({(activeClass.features ?? []).length})
                    </div>
                    {(activeClass.features ?? []).length === 0 ? (
                      <p className="text-xs italic text-ink-faded">
                        No class features configured yet. Click &ldquo;Edit Class&rdquo; above to add features.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {[...(activeClass.features ?? [])]
                          .sort((a, b) => (a.level ?? 1) - (b.level ?? 1))
                          .map((f) => {
                            const unlocked = (f.level ?? 1) <= characterLevel;
                            return (
                              <div
                                key={f.id}
                                className={cn(
                                  'rounded-sm border p-2.5 text-xs space-y-1',
                                  unlocked
                                    ? 'border-ink/25 bg-parchment-light'
                                    : 'border-ink/15 bg-parchment/50 opacity-75',
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-display font-semibold text-ink">
                                    {f.name}
                                  </span>
                                  <span
                                    className={cn(
                                      'rounded-sm px-1.5 py-0.2 font-display text-[0.62rem] uppercase',
                                      unlocked
                                        ? 'bg-forest/15 text-forest border border-forest/35'
                                        : 'bg-secondary text-ink-faded',
                                    )}
                                  >
                                    Level {f.level ?? 1}
                                  </span>
                                </div>
                                {f.description && (
                                  <div className="text-ink-faded whitespace-pre-wrap leading-snug">
                                    <KeywordText text={f.description} />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          /* =================================================================
             CREATE / EDIT CUSTOM CLASS BUILDER
             ================================================================= */
          <div className="space-y-4 pt-2">
            {mode === 'create' && (
              <div className="rounded-sm border border-ink/25 bg-parchment-light p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-display text-ink-faded">
                  Optional: Start from an existing class template?
                </span>
                <select
                  value={templateClassId}
                  onChange={(e) => handleApplyTemplate(e.target.value)}
                  className="h-8 rounded-sm border border-ink/40 bg-parchment px-2 text-xs font-display text-ink"
                >
                  <option value="blank">— Blank Custom Class —</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Clone from {c.name} (d{c.hitDie}, {c.features?.length ?? 0} features)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="parchment-panel rounded-md p-4 space-y-3">
              <div className="relative z-10 space-y-3">
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                      Class Name
                    </label>
                    <Input
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="e.g. Blood Hunter, Artificer, Psion, Spellblade..."
                      className="mt-1 h-9 font-display text-base bg-parchment-light border-ink/40"
                      autoFocus
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                      Hit Die
                    </label>
                    <div className="mt-1 grid grid-cols-4 gap-1">
                      {HIT_DICE.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setHitDie(d)}
                          className={cn(
                            'h-9 rounded-sm border font-display text-sm transition-colors',
                            hitDie === d
                              ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                              : 'border-ink/35 bg-parchment-light text-ink hover:bg-secondary',
                          )}
                        >
                          d{d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold">
                      Spellcasting Progression
                    </label>
                    <select
                      value={caster}
                      onChange={(e) => setCaster(e.target.value as CasterType)}
                      className="mt-1 block w-full h-9 rounded-sm border border-ink/40 bg-parchment-light px-2 text-xs font-display text-ink"
                    >
                      {CASTER_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold block mb-1">
                      Primary Ability / Abilities
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {ABILITY_KEYS.map((ab) => {
                        const on = primaryAbilities.includes(ab);
                        return (
                          <button
                            key={ab}
                            type="button"
                            onClick={() => togglePrimaryAbility(ab)}
                            className={cn(
                              'rounded-sm border px-2.5 py-1 text-xs font-display uppercase transition-colors',
                              on
                                ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                                : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                            )}
                          >
                            {ab}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-semibold block mb-1">
                      Saving Throw Proficiencies
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {ABILITY_KEYS.map((ab) => {
                        const on = saves.includes(ab);
                        return (
                          <button
                            key={ab}
                            type="button"
                            onClick={() => toggleSaveAbility(ab)}
                            className={cn(
                              'rounded-sm border px-2.5 py-1 text-xs font-display uppercase transition-colors',
                              on
                                ? 'border-forest bg-forest text-primary-foreground font-semibold'
                                : 'border-ink/30 bg-parchment-light text-ink-faded hover:text-ink',
                            )}
                          >
                            {ab}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Optional Automatic Armor / Weapon / Tool Proficiencies */}
                <div className="grid gap-2 sm:grid-cols-3 pt-1 border-t border-ink/15">
                  <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                    Armor Training (comma-separated)
                    <Input
                      value={armorProfs}
                      onChange={(e) => setArmorProfs(e.target.value)}
                      placeholder="e.g. Light Armor, Medium Armor, Shields"
                      className="mt-0.5 h-8 text-xs bg-parchment-light"
                    />
                  </label>
                  <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                    Weapon Proficiencies
                    <Input
                      value={weaponProfs}
                      onChange={(e) => setWeaponProfs(e.target.value)}
                      placeholder="e.g. Simple Weapons, Martial Weapons"
                      className="mt-0.5 h-8 text-xs bg-parchment-light"
                    />
                  </label>
                  <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                    Tool Proficiencies
                    <Input
                      value={toolProfs}
                      onChange={(e) => setToolProfs(e.target.value)}
                      placeholder="e.g. Thieves' Tools, Tinker's Tools"
                      className="mt-0.5 h-8 text-xs bg-parchment-light"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Unique Class Resources Builder */}
            <div className="parchment-panel rounded-md p-4 space-y-2.5">
              <div className="relative z-10 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h4 className="font-display text-base text-oxblood-deep flex items-center gap-1.5">
                      <Zap className="h-4 w-4" /> Unique Class Resources
                    </h4>
                    <p className="text-[0.7rem] italic text-ink-faded">
                      Define custom pools (e.g. Aether Points, Grit, Blood Dice) with a formula calculation or set points by level. Features, actions, attacks, and spells can consume these points on use.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddDraftResource}
                    className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add Unique Resource
                  </Button>
                </div>

                {draftResources.length === 0 ? (
                  <p className="text-xs italic text-ink-faded py-1">
                    No unique resources defined yet. Click &ldquo;+ Add Unique Resource&rdquo; to give this class its own resource pool.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draftResources.map((res) => (
                      <div
                        key={res.id}
                        className="rounded-sm border border-oxblood/30 bg-parchment-light p-2.5 space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            value={res.name}
                            onChange={(e) =>
                              handleUpdateDraftResource(res.id, { name: e.target.value })
                            }
                            placeholder="Resource name (e.g. Aether Points, Grit)"
                            className="h-7 flex-1 min-w-[160px] font-display text-sm bg-parchment"
                          />
                          <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded">
                            Unlock Lv
                            <Input
                              type="number"
                              min={1}
                              max={20}
                              value={res.minLevel ?? 1}
                              onChange={(e) =>
                                handleUpdateDraftResource(res.id, {
                                  minLevel: Math.max(1, Math.min(20, parseInt(e.target.value || '1', 10))),
                                })
                              }
                              className="h-7 w-12 text-center font-display text-xs bg-parchment"
                            />
                          </label>
                          <select
                            value={res.reset}
                            onChange={(e) =>
                              handleUpdateDraftResource(res.id, {
                                reset: e.target.value as ResetType,
                              })
                            }
                            className="h-7 rounded-sm border border-ink/40 bg-parchment px-1.5 text-xs"
                          >
                            <option value="short">Short or Long Rest</option>
                            <option value="long">Long Rest</option>
                            <option value="dawn">Dawn</option>
                            <option value="none">No Auto Reset</option>
                          </select>
                          <Input
                            value={res.dieLabel ?? ''}
                            onChange={(e) =>
                              handleUpdateDraftResource(res.id, {
                                dieLabel: e.target.value || undefined,
                              })
                            }
                            placeholder="Die/Tag (opt. e.g. d8)"
                            className="h-7 w-28 text-xs bg-parchment"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveDraftResource(res.id)}
                            className="rounded p-1 text-ink-faded hover:text-destructive"
                            title="Remove resource"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Scaling mode toggle: Formula Calculation vs Set Points by Level */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-ink/15">
                          <span className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded">
                            Scaling:
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateDraftResource(res.id, { scalingMode: 'formula' })
                              }
                              className={cn(
                                'rounded-sm border px-2 py-0.5 text-[0.68rem] font-display',
                                res.scalingMode === 'formula'
                                  ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                                  : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
                              )}
                            >
                              Formula Calculation
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateDraftResource(res.id, {
                                  scalingMode: 'table',
                                  levelTiers:
                                    res.levelTiers && res.levelTiers.length > 0
                                      ? res.levelTiers
                                      : [
                                          { level: 1, value: 2 },
                                          { level: 5, value: 3 },
                                          { level: 11, value: 4 },
                                          { level: 17, value: 5 },
                                        ],
                                })
                              }
                              className={cn(
                                'rounded-sm border px-2 py-0.5 text-[0.68rem] font-display',
                                res.scalingMode === 'table'
                                  ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                                  : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
                              )}
                            >
                              Set Points by Level
                            </button>
                          </div>
                          {res.reset === 'long' && (
                            <label className="ml-auto flex items-center gap-1 text-[0.65rem] text-ink-faded">
                              SR Partial Recharge (opt):
                              <Input
                                value={res.rechargeFormula ?? ''}
                                onChange={(e) =>
                                  handleUpdateDraftResource(res.id, {
                                    rechargeFormula: e.target.value || undefined,
                                  })
                                }
                                placeholder="e.g. 1"
                                className="h-6 w-14 text-center font-mono text-xs bg-parchment"
                                title="Amount regained on a Short Rest (all regained on Long Rest)"
                              />
                            </label>
                          )}
                        </div>

                        {res.scalingMode === 'formula' ? (
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[0.65rem] text-ink-faded">Max Formula:</span>
                              <Input
                                value={res.formula ?? ''}
                                onChange={(e) =>
                                  handleUpdateDraftResource(res.id, { formula: e.target.value })
                                }
                                placeholder="e.g. LEVEL, LEVEL * 2, PB + CHA, 2 + HALF_LEVEL"
                                className="h-7 flex-1 min-w-[180px] font-mono text-xs bg-parchment"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-1 text-[0.62rem]">
                              <span className="text-ink-faded mr-0.5">Presets:</span>
                              {['LEVEL', 'LEVEL * 2', 'LEVEL * 5', 'PB', 'PB + CHA', 'HALF_LEVEL_UP + 1', 'WIS', 'INT', 'CHA'].map(
                                (preset) => (
                                  <button
                                    key={preset}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateDraftResource(res.id, { formula: preset })
                                    }
                                    className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.2 font-mono text-ink-faded hover:text-oxblood-deep hover:border-oxblood/40"
                                  >
                                    {preset}
                                  </button>
                                ),
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(res.levelTiers ?? []).map((tier, tidx) => (
                                <div
                                  key={tidx}
                                  className="flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.5"
                                >
                                  <span className="text-[0.62rem] text-ink-faded">Lv</span>
                                  <Input
                                    type="number"
                                    min={1}
                                    max={20}
                                    value={tier.level}
                                    onChange={(e) => {
                                      const next = [...(res.levelTiers ?? [])];
                                      next[tidx] = {
                                        ...next[tidx],
                                        level: Math.max(1, Math.min(20, parseInt(e.target.value || '1', 10))),
                                      };
                                      handleUpdateDraftResource(res.id, { levelTiers: next });
                                    }}
                                    className="h-5 w-10 px-1 text-center font-display text-xs bg-parchment-light"
                                  />
                                  <span className="text-[0.62rem] text-ink-faded">→</span>
                                  <Input
                                    type="number"
                                    min={0}
                                    max={999}
                                    value={tier.value}
                                    onChange={(e) => {
                                      const next = [...(res.levelTiers ?? [])];
                                      next[tidx] = {
                                        ...next[tidx],
                                        value: Math.max(0, parseInt(e.target.value || '0', 10)),
                                      };
                                      handleUpdateDraftResource(res.id, { levelTiers: next });
                                    }}
                                    className="h-5 w-12 px-1 text-center font-display text-xs bg-parchment-light"
                                  />
                                  <span className="text-[0.6rem] text-ink-faded">pts</span>
                                  {(res.levelTiers?.length ?? 0) > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateDraftResource(res.id, {
                                          levelTiers: (res.levelTiers ?? []).filter((_, j) => j !== tidx),
                                        })
                                      }
                                      className="text-ink-faded hover:text-destructive ml-0.5"
                                      title="Remove level step"
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  const tiers = res.levelTiers ?? [];
                                  const last = tiers[tiers.length - 1] ?? { level: 1, value: 2 };
                                  handleUpdateDraftResource(res.id, {
                                    levelTiers: [
                                      ...tiers,
                                      {
                                        level: Math.min(20, last.level + 2),
                                        value: last.value + 1,
                                      },
                                    ],
                                  });
                                }}
                                className="rounded-sm border border-forest/45 bg-forest/10 px-2 py-0.5 text-[0.65rem] font-display font-semibold text-forest hover:bg-forest/20"
                              >
                                + Add Level Step
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Level Features Builder */}
            <div className="parchment-panel rounded-md p-4 space-y-2.5">
              <div className="relative z-10 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h4 className="font-display text-base text-oxblood-deep">
                      Class Features (Auto-Synced by Character Level)
                    </h4>
                    <p className="text-[0.7rem] italic text-ink-faded">
                      Add features for any level (1–20). You can also add or edit class features later right on your character sheet.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddDraftFeature}
                    className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add Class Feature
                  </Button>
                </div>

                {draftFeatures.length === 0 ? (
                  <p className="text-xs italic text-ink-faded py-2">
                    No features added yet. Click &ldquo;+ Add Class Feature&rdquo; above.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[38vh] overflow-y-auto pr-1">
                    {draftFeatures.map((f) => {
                      const isExp = expandedFeatureId === f.id;
                      return (
                        <div
                          key={f.id}
                          className="rounded-sm border border-ink/25 bg-parchment-light p-2.5 space-y-2"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setExpandedFeatureId(isExp ? null : f.id)}
                              className="text-ink-faded hover:text-ink"
                            >
                              {isExp ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </button>
                            <div className="flex items-center gap-1">
                              <span className="text-[0.65rem] uppercase text-ink-faded font-display">
                                Lv
                              </span>
                              <Input
                                type="number"
                                min={1}
                                max={20}
                                value={f.level ?? 1}
                                onChange={(e) =>
                                  handleUpdateDraftFeature(f.id, {
                                    level: Math.max(
                                      1,
                                      Math.min(20, parseInt(e.target.value || '1', 10)),
                                    ),
                                  })
                                }
                                className="h-7 w-14 text-center font-display text-xs bg-parchment"
                              />
                            </div>
                            <Input
                              value={f.name}
                              onChange={(e) =>
                                handleUpdateDraftFeature(f.id, { name: e.target.value })
                              }
                              placeholder="Feature name..."
                              className="h-7 flex-1 min-w-[160px] font-display text-sm bg-parchment"
                            />
                            <Input
                              value={f.usesFormula ?? ''}
                              onChange={(e) =>
                                handleUpdateDraftFeature(f.id, {
                                  usesFormula: e.target.value || undefined,
                                })
                              }
                              placeholder="Uses (e.g. PB, 3)"
                              className="h-7 w-28 font-mono text-xs bg-parchment"
                            />
                            <select
                              value={f.reset ?? 'none'}
                              onChange={(e) =>
                                handleUpdateDraftFeature(f.id, {
                                  reset: e.target.value as ResetType,
                                })
                              }
                              className="h-7 rounded-sm border border-ink/40 bg-parchment px-1.5 text-xs"
                            >
                              {RESETS.map((r) => (
                                <option key={r} value={r}>
                                  {r === 'none' ? 'No reset' : `${r} rest`}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleRemoveDraftFeature(f.id)}
                              className="rounded p-1 text-ink-faded hover:text-destructive"
                              title="Remove feature"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {isExp && (
                            <div className="space-y-2 pt-1 border-t border-ink/15">
                              <textarea
                                value={f.description}
                                onChange={(e) =>
                                  handleUpdateDraftFeature(f.id, {
                                    description: e.target.value,
                                  })
                                }
                                placeholder="Feature description (supports \\word\\, \s\word\\, \w\word\\ keyword tags)..."
                                rows={3}
                                className="w-full rounded-sm border border-ink/30 bg-parchment p-2 text-xs text-ink"
                              />
                              <ResourceCostPicker
                                value={f.resourceCost}
                                onChange={(resourceCost) =>
                                  handleUpdateDraftFeature(f.id, { resourceCost })
                                }
                                resources={draftResourceOptions}
                                label="Feature Consumes Resource"
                              />
                              <GrantsEditor
                                grants={f.grants}
                                availableResources={draftResourceOptions}
                                onChange={(grants) =>
                                  handleUpdateDraftFeature(f.id, { grants })
                                }
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="flex items-center justify-between gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-ink/40 bg-parchment-light"
          >
            Cancel
          </Button>
          {mode === 'browse' ? (
            <Button
              type="button"
              disabled={!activeClass}
              onClick={() => {
                if (!activeClass) return;
                onSelectClass({
                  classId: activeClass.id,
                  saves: activeClass.saves ?? ['str', 'con'],
                });
                onOpenChange(false);
                toast.success(`Selected class: ${activeClass.name}`);
              }}
              className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
            >
              <Check className="mr-1.5 h-4 w-4" />
              Select {activeClass?.name ?? 'Class'}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSaveCustomClass}
              className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
            >
              <Sparkles className="mr-1.5 h-4 w-4" />
              {mode === 'edit'
                ? 'Save Class Changes'
                : 'Create & Assign Custom Class'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
