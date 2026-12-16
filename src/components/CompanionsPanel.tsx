import { useMemo, useState } from 'react';
import {
  PawPrint,
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
  BookMarked,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { abilityMod, formatMod, type Derived } from '@/lib/rules';
import { filterLibraryBySources } from '@/lib/sources';
import {
  type AbilityKey,
  type Character,
  type CharacterCompanion,
  type CreatureAction,
  type CreatureEntry,
} from '@/lib/types';
import {
  createBlankCreature,
  evalCreatureNumericFormula,
  formatCreatureSpeed,
  resolveCreatureDamageExpr,
  type MasterCreatureCtx,
} from '@/lib/creaturesSeed';
import { useRollEngineStore } from '@/lib/rollEngine';
import { CreatureStatblockEditor } from '@/components/CreatureStatblockEditor';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const COMMON_CONDITIONS = [
  'Prone',
  'Poisoned',
  'Grappled',
  'Invisible',
  'Frightened',
  'Charmed',
  'Restrained',
  'Stunned',
  'Blinded',
  'Incapacitated',
] as const;

const SLOT_HEADINGS: Record<CreatureAction['slot'], string> = {
  action: 'Actions',
  bonus: 'Bonus Actions',
  reaction: 'Reactions',
  special: 'Special',
};

const ABILITY_GRID_ROWS: [AbilityKey, AbilityKey, AbilityKey][] = [
  ['str', 'dex', 'con'],
  ['int', 'wis', 'cha'],
];

interface Props {
  character: Character;
  derived: Derived;
  spellAbility?: AbilityKey;
  /** When true (e.g. Action Economy tab), shows only Active creatures and hides if none are active. */
  activeOnly?: boolean;
}

export const CompanionsPanel = ({ character, derived, spellAbility, activeOnly = false }: Props) => {
  const library = useAppStore((s) => s.library);
  const addCompanion = useAppStore((s) => s.addCompanion);
  const updateCompanion = useAppStore((s) => s.updateCompanion);
  const removeCompanion = useAppStore((s) => s.removeCompanion);
  const addCompanionFromLibrary = useAppStore((s) => s.addCompanionFromLibrary);
  const addLibraryEntry = useAppStore((s) => s.addLibraryEntry);
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const rollInEngine = useRollEngineStore((s) => s.roll);

  const allCompanions = character.companions ?? [];
  const companions = activeOnly ? allCompanions.filter((c) => c.active) : allCompanions;
  const [collapsed, setCollapsed] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAllSources, setShowAllSources] = useState(false);
  const [pickerMode, setPickerMode] = useState<'companion' | 'wildshape'>('companion');
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});
  const [statesOpenIds, setStatesOpenIds] = useState<Record<string, boolean>>({});
  const [customCondById, setCustomCondById] = useState<Record<string, string>>({});

  const availableCreatures = useMemo(
    () => filterLibraryBySources(library.creatures, 'creatures', character, showAllSources),
    [library.creatures, character, showAllSources],
  );

  const isDruid = character.classId === 'druid';
  const isMoonDruid = isDruid && character.subclassId === 'druid-moon';
  const wildShapeTempHp = isMoonDruid ? character.level * 3 : character.level;

  const toggleEditing = (id: string) =>
    setEditingIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleAddBlank = (mode: 'companion' | 'wildshape') => {
    const blank = createBlankCreature(mode === 'wildshape' ? 'New Beast Form' : 'New Creature');
    const newId = addCompanion(character.id, {
      customName: '',
      mode,
      active: true,
      statblock: blank,
      hpCurrent: blank.hpMax,
      tempHp: 0,
      conditions: [],
      notes: '',
    });
    setEditingIds((prev) => ({ ...prev, [newId]: true }));
    setCollapsed(false);
  };

  const handleToggleWildShapeActive = (comp: CharacterCompanion) => {
    const nextActive = !comp.active;
    updateCompanion(character.id, comp.id, { active: nextActive });
    if (nextActive && isDruid && wildShapeTempHp > 0) {
      const nextTemp = Math.max(character.hpTemp ?? 0, wildShapeTempHp);
      updateCharacter(character.id, { hpTemp: nextTemp });
      toast.success(`Shifted into ${comp.customName || comp.statblock.name} (+${wildShapeTempHp} Temp HP)`);
    }
  };

  const handlePatchStatblock = (comp: CharacterCompanion, patch: Partial<CreatureEntry>) => {
    const nextStatblock: CreatureEntry = { ...comp.statblock, ...patch };
    updateCompanion(character.id, comp.id, { statblock: nextStatblock });
  };

  const toggleCondition = (comp: CharacterCompanion, cond: string) => {
    const has = comp.conditions.includes(cond);
    updateCompanion(character.id, comp.id, {
      conditions: has ? comp.conditions.filter((c) => c !== cond) : [...comp.conditions, cond],
    });
  };

  const handleSaveToLibrary = (comp: CharacterCompanion) => {
    const { id: _ignore, builtin: _b, ...rest } = comp.statblock;
    const libId = addLibraryEntry('creatures', {
      ...rest,
      name: comp.customName?.trim() || comp.statblock.name,
      notes: comp.notes ?? comp.statblock.notes,
      builtin: false,
    });
    updateCompanion(character.id, comp.id, { libraryCreatureId: libId });
    toast.success(`Saved "${comp.customName?.trim() || comp.statblock.name}" to Codex Library → Creature Stat Blocks.`);
  };

  const activeWildShape = companions.find((c) => c.mode === 'wildshape' && c.active);

  if (activeOnly && companions.length === 0) return null;

  return (
    <section className="codex-panel p-3 sm:p-4 space-y-3">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-2 text-left"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4 text-ink-faded" />
          ) : (
            <ChevronDown className="h-4 w-4 text-ink-faded" />
          )}
          <PawPrint className="h-4 w-4 text-oxblood-deep" />
          <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-ink">
            {activeOnly ? 'Active Creature Stat Blocks' : 'Creature Stat Blocks'}
          </h2>
          {companions.length > 0 && (
            <span className="rounded-full bg-oxblood/15 px-2 py-0.5 text-[0.68rem] font-display font-bold text-oxblood-deep">
              {companions.length}
            </span>
          )}
          {activeWildShape && (
            <span className="rounded-sm bg-forest/15 border border-forest/40 px-2 py-0.5 text-[0.68rem] font-display font-semibold text-forest">
              Shifted: {activeWildShape.customName || activeWildShape.statblock.name}
            </span>
          )}
        </button>

        {!activeOnly && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setPickerOpen((o) => !o);
                setCollapsed(false);
              }}
              className="h-7 px-2 text-xs border-oxblood/45 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> From Library
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleAddBlank(isDruid ? 'wildshape' : 'companion')}
              className="h-7 px-2 text-xs border-ink/35 bg-parchment-light hover:bg-secondary"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> New Creature
            </Button>
          </div>
        )}
      </div>

      {/* Inline Library Picker */}
      {pickerOpen && !collapsed && (
        <div className="rounded-sm border border-oxblood/35 bg-parchment-light p-2.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-oxblood-deep">Add as:</span>
              <div className="inline-flex rounded-sm border border-ink/25 bg-parchment p-0.5">
                <button
                  type="button"
                  onClick={() => setPickerMode('companion')}
                  className={cn(
                    'rounded-sm px-2 py-0.5 font-display text-[0.7rem]',
                    pickerMode === 'companion' ? 'bg-oxblood text-primary-foreground font-semibold' : 'text-ink-faded',
                  )}
                >
                  Companion / Ally
                </button>
                <button
                  type="button"
                  onClick={() => setPickerMode('wildshape')}
                  className={cn(
                    'rounded-sm px-2 py-0.5 font-display text-[0.7rem]',
                    pickerMode === 'wildshape' ? 'bg-forest text-primary-foreground font-semibold' : 'text-ink-faded',
                  )}
                >
                  Wild Shape Form
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1 text-[0.7rem] text-ink-faded cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAllSources}
                  onChange={(e) => setShowAllSources(e.target.checked)}
                  className="accent-oxblood"
                />
                <span>Show all sources</span>
              </label>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-ink-faded hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {availableCreatures.length === 0 ? (
            <div className="italic text-ink-faded py-1">
              No creatures in enabled sources yet. Click <strong>New Creature</strong> or create one in Codex Library → Creatures.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {availableCreatures.map((cr) => (
                <button
                  key={cr.id}
                  type="button"
                  onClick={() => {
                    addCompanionFromLibrary(character.id, cr.id, pickerMode);
                    if (pickerMode === 'wildshape' && isDruid && wildShapeTempHp > 0) {
                      toast.success(`Shifted into ${cr.name} (+${wildShapeTempHp} Temp HP)`);
                    }
                    setPickerOpen(false);
                  }}
                  className="rounded-sm border border-ink/25 bg-parchment px-2.5 py-1 text-left hover:border-oxblood hover:bg-oxblood/5"
                >
                  <div className="font-display font-bold text-ink">{cr.name}</div>
                  <div className="text-[0.65rem] text-ink-faded">
                    {cr.size} {cr.creatureType} · AC {cr.acFormula || cr.ac} · HP {cr.hpFormula || cr.hpMax}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!collapsed && companions.length === 0 && !pickerOpen && (
        <div className="text-xs italic text-ink-faded">
          No companions, pets, mounts, familiars, or Wild Shape forms yet. Click <strong>+ From Library</strong> or <strong>+ New Creature</strong>.
        </div>
      )}

      {/* 2024 Monster Manual Statblock Cards */}
      {!collapsed && companions.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          {companions.map((comp) => {
            const sb = comp.statblock;
            const ctx: MasterCreatureCtx = {
              character,
              derived,
              spellAbility,
              castSlotLevel: comp.castSlotLevel,
            };
            const effAc = evalCreatureNumericFormula(sb.acFormula, sb.ac, ctx);
            const effHpMax = Math.max(1, evalCreatureNumericFormula(sb.hpFormula, sb.hpMax, ctx));
            const initBonus =
              sb.initiativeBonus !== undefined
                ? sb.initiativeBonus
                : abilityMod(sb.abilities.dex) + (sb.addMasterPbToChecks ? derived.pb : 0);
            const initPassive = 10 + initBonus;
            const isEditing = Boolean(editingIds[comp.id]);
            const statesOpen = Boolean(statesOpenIds[comp.id]) || comp.conditions.length > 0;
            const displayName = comp.customName?.trim() || sb.name;
            const skillEntries = Object.entries(sb.skills ?? {});
            const passivePerc =
              sb.passivePerception ??
              10 + abilityMod(sb.abilities.wis) + (sb.addMasterPbToChecks ? derived.pb : 0);

            return (
              <article
                key={comp.id}
                className={cn(
                  'rounded-lg border-2 bg-parchment-light px-4 py-3 shadow-sm space-y-2.5 text-ink transition-opacity',
                  comp.mode === 'wildshape' && comp.active
                    ? 'border-forest/70 ring-1 ring-forest/30'
                    : comp.active
                    ? 'border-ink/25'
                    : 'border-ink/15 opacity-75',
                )}
              >
                {/* STATBLOCK HEADER: Name + Red Rule + Subtitle */}
                <div>
                  <div className="flex items-start justify-between gap-2 border-b-2 border-oxblood/70 pb-1">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-oxblood-deep leading-tight">
                        {displayName}
                      </h3>
                      {comp.customName?.trim() && comp.customName.trim() !== sb.name && (
                        <div className="text-[0.68rem] text-ink-faded -mt-0.5">{sb.name}</div>
                      )}
                    </div>

                    {/* Subtle utility controls */}
                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateCompanion(character.id, comp.id, {
                            mode: comp.mode === 'wildshape' ? 'companion' : 'wildshape',
                          })
                        }
                        className={cn(
                          'rounded-sm border px-1.5 py-0.5 text-[0.62rem] font-display font-semibold',
                          comp.mode === 'wildshape'
                            ? 'border-forest/50 bg-forest/10 text-forest'
                            : 'border-ink/20 bg-parchment text-ink-faded hover:text-ink',
                        )}
                        title="Switch between Companion and Wild Shape"
                      >
                        {comp.mode === 'wildshape' ? 'Wild Shape' : 'Ally'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          comp.mode === 'wildshape'
                            ? handleToggleWildShapeActive(comp)
                            : updateCompanion(character.id, comp.id, { active: !comp.active })
                        }
                        className={cn(
                          'inline-flex items-center gap-0.5 rounded-sm border px-1.5 py-0.5 text-[0.62rem] font-display font-semibold',
                          comp.active
                            ? comp.mode === 'wildshape'
                              ? 'border-forest bg-forest text-primary-foreground'
                              : 'border-oxblood bg-oxblood text-primary-foreground'
                            : 'border-ink/25 bg-parchment text-ink-faded hover:text-ink',
                        )}
                      >
                        {comp.mode === 'wildshape' ? (
                          <>
                            <Sparkles className="h-2.5 w-2.5" />
                            <span>{comp.active ? 'Drop' : 'Shift'}</span>
                          </>
                        ) : (
                          <>
                            <Check className="h-2.5 w-2.5" />
                            <span>{comp.active ? 'Active' : 'Off'}</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEditing(comp.id)}
                        title="Edit all statblock fields"
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-sm border transition-colors',
                          isEditing
                            ? 'border-oxblood bg-oxblood/15 text-oxblood-deep'
                            : 'border-ink/20 bg-parchment text-ink-faded hover:text-ink',
                        )}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCompanion(character.id, comp.id)}
                        title="Remove creature"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-ink-faded hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs italic text-ink-faded">
                    {sb.size} {sb.creatureType}
                    {sb.alignment ? `, ${sb.alignment}` : ''}
                  </p>
                </div>

                {/* FULL INLINE STATBLOCK EDITOR (when Edit pencil is toggled) */}
                {isEditing ? (
                  <div className="rounded-sm border border-oxblood/30 bg-parchment/80 p-2.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/15 pb-2">
                      <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                        <span className="text-[0.68rem] font-display uppercase text-ink-faded shrink-0">
                          Nickname:
                        </span>
                        <Input
                          value={comp.customName ?? ''}
                          onChange={(e) =>
                            updateCompanion(character.id, comp.id, { customName: e.target.value })
                          }
                          placeholder={`Optional custom name (${sb.name})`}
                          className="h-7 text-xs bg-parchment-light"
                        />
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleSaveToLibrary(comp)}
                        className="h-7 px-2 text-xs border-royal/45 text-royal hover:bg-royal/10"
                      >
                        <BookMarked className="h-3.5 w-3.5 mr-1" /> Save to Library
                      </Button>
                    </div>
                    <CreatureStatblockEditor
                      creature={sb}
                      onChange={(patch) => handlePatchStatblock(comp, patch)}
                    />
                  </div>
                ) : (
                  <>
                    {/* CORE LINES: AC + Initiative | HP (live editable) + Temp | Speed */}
                    <div className="space-y-1 text-[0.84rem] leading-snug">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <div>
                          <strong className="font-bold text-oxblood-deep">AC</strong>{' '}
                          <span>{effAc}</span>
                          {sb.acNote && (
                            <span className="ml-1 text-xs text-ink-faded">({sb.acNote})</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            rollInEngine(`1d20 ${formatMod(initBonus)} ${displayName} initiative`, {
                              label: `${displayName} Initiative`,
                              openWindow: true,
                            })
                          }
                          title="Click to roll Initiative"
                          className="hover:text-oxblood-deep transition-colors"
                        >
                          <strong className="font-bold text-oxblood-deep">Initiative</strong>{' '}
                          <span>
                            {formatMod(initBonus)} ({initPassive})
                          </span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <div className="inline-flex items-center gap-1">
                          <strong className="font-bold text-oxblood-deep">HP</strong>
                          <button
                            type="button"
                            onClick={() =>
                              updateCompanion(character.id, comp.id, {
                                hpCurrent: Math.max(0, comp.hpCurrent - 1),
                              })
                            }
                            className="px-1 rounded hover:bg-destructive/15 text-ink-faded hover:text-destructive font-mono text-xs"
                            title="-1 HP"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            value={comp.hpCurrent}
                            onChange={(e) =>
                              updateCompanion(character.id, comp.id, {
                                hpCurrent: Math.max(0, parseInt(e.target.value || '0', 10)),
                              })
                            }
                            className="w-11 rounded border border-ink/20 bg-parchment px-1 py-0 text-center font-mono text-xs font-bold text-ink"
                          />
                          <span className="text-ink-faded font-mono text-xs">/ {effHpMax}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCompanion(character.id, comp.id, {
                                hpCurrent: Math.min(effHpMax, comp.hpCurrent + 1),
                              })
                            }
                            className="px-1 rounded hover:bg-forest/15 text-ink-faded hover:text-forest font-mono text-xs"
                            title="+1 HP"
                          >
                            +
                          </button>
                          {sb.hitDice && (
                            <span className="text-xs text-ink-faded">
                              ({sb.hitDice.replace(/\bLEVEL\s*/gi, String(character.level ?? 1))})
                            </span>
                          )}
                        </div>

                        <div className="inline-flex items-center gap-1 text-xs">
                          <span className="font-semibold text-royal">Temp</span>
                          <input
                            type="number"
                            min={0}
                            value={comp.tempHp}
                            onChange={(e) =>
                              updateCompanion(character.id, comp.id, {
                                tempHp: Math.max(0, parseInt(e.target.value || '0', 10)),
                              })
                            }
                            className="w-10 rounded border border-royal/25 bg-parchment px-1 py-0 text-center font-mono text-xs font-semibold text-royal"
                          />
                        </div>

                        {(/\bslot\b/i.test(sb.acFormula ?? '') ||
                          /\bslot\b/i.test(sb.hpFormula ?? '') ||
                          (sb.actions ?? []).some(
                            (a) =>
                              /\bslot\b/i.test(a.damageFormula ?? '') ||
                              /\bslot\b/i.test(a.attackFormula ?? '') ||
                              /\bslot\b/i.test(a.saveDcFormula ?? ''),
                          )) && (
                          <div className="inline-flex items-center gap-1 text-xs">
                            <span className="font-semibold text-ink-faded">Slot</span>
                            <input
                              type="number"
                              min={1}
                              max={9}
                              value={comp.castSlotLevel ?? 2}
                              onChange={(e) =>
                                updateCompanion(character.id, comp.id, {
                                  castSlotLevel: Math.max(1, Math.min(9, parseInt(e.target.value || '2', 10))),
                                })
                              }
                              className="w-8 rounded border border-ink/20 bg-parchment text-center font-mono text-xs"
                            />
                          </div>
                        )}
                      </div>

                      <div>
                        <strong className="font-bold text-oxblood-deep">Speed</strong>{' '}
                        <span>{formatCreatureSpeed(sb.speed)}</span>
                      </div>
                    </div>

                    {/* SIGNATURE 2024 3×2 ABILITY TABLE (STR/DEX/CON | INT/WIS/CHA with MOD & SAVE) */}
                    <div className="grid grid-cols-3 gap-x-2 gap-y-1 pt-0.5 text-xs">
                      {/* Column sub-headers */}
                      {[0, 1, 2].map((col) => (
                        <div
                          key={col}
                          className="grid grid-cols-[1fr_auto_2rem_2rem] items-end gap-0.5 px-1 text-[0.58rem] uppercase tracking-wider text-ink-faded font-sans"
                        >
                          <span />
                          <span />
                          <span className="text-center">MOD</span>
                          <span className="text-center">SAVE</span>
                        </div>
                      ))}

                      {ABILITY_GRID_ROWS.map((row, rIdx) =>
                        row.map((ab) => {
                          const score = sb.abilities[ab];
                          const mod = abilityMod(score);
                          const checkBonus = mod + (sb.addMasterPbToChecks ? derived.pb : 0);
                          const isProfSave = Boolean(sb.proficientSaves?.includes(ab));
                          const saveBonus =
                            sb.savingThrows?.[ab] ??
                            mod + (sb.addMasterPbToSaves || isProfSave ? derived.pb : 0);
                          const rowBg = rIdx === 0 ? 'bg-oxblood/[0.08]' : 'bg-ink/[0.07]';
                          const cellBg = rIdx === 0 ? 'bg-oxblood/[0.14]' : 'bg-ink/[0.12]';
                          return (
                            <div
                              key={ab}
                              className={cn(
                                'grid grid-cols-[1fr_auto_2rem_2rem] items-center gap-0.5 rounded-[2px] pl-1.5 pr-0.5 py-0.5',
                                rowBg,
                              )}
                            >
                              <span className="font-display text-[0.76rem] font-bold uppercase text-oxblood-deep">
                                {ab}
                              </span>
                              <span className="font-sans text-xs font-medium text-ink pr-1 tabular-nums">
                                {score}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  rollInEngine(
                                    `1d20 ${formatMod(checkBonus)} ${displayName} ${ab.toUpperCase()} check`,
                                    { label: `${displayName} ${ab.toUpperCase()} Check`, openWindow: true },
                                  )
                                }
                                title={`Roll ${ab.toUpperCase()} Check (${formatMod(checkBonus)})`}
                                className={cn(
                                  'rounded-[2px] py-0.5 text-center font-mono text-[0.72rem] text-ink hover:bg-oxblood hover:text-primary-foreground transition-colors',
                                  cellBg,
                                )}
                              >
                                {formatMod(checkBonus)}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  rollInEngine(
                                    `1d20 ${formatMod(saveBonus)} ${displayName} ${ab.toUpperCase()} save`,
                                    { label: `${displayName} ${ab.toUpperCase()} Save`, openWindow: true },
                                  )
                                }
                                title={`Roll ${ab.toUpperCase()} Save (${formatMod(saveBonus)})`}
                                className={cn(
                                  'rounded-[2px] py-0.5 text-center font-mono text-[0.72rem] text-ink hover:bg-oxblood hover:text-primary-foreground transition-colors',
                                  cellBg,
                                )}
                              >
                                {formatMod(saveBonus)}
                              </button>
                            </div>
                          );
                        }),
                      )}
                    </div>

                    {/* SKILLS, DEFENSES, SENSES, LANGUAGES, CR */}
                    <div className="space-y-0.5 text-[0.8rem] leading-snug pt-0.5">
                      {skillEntries.length > 0 && (
                        <div>
                          <strong className="font-bold text-oxblood-deep">Skills</strong>{' '}
                          {skillEntries
                            .map(([k, v]) => `${k.charAt(0).toUpperCase() + k.slice(1)} ${formatMod(v)}`)
                            .join(', ')}
                        </div>
                      )}
                      {(sb.vulnerabilities?.length ?? 0) > 0 && (
                        <div>
                          <strong className="font-bold text-oxblood-deep">Vulnerabilities</strong>{' '}
                          {sb.vulnerabilities!.join(', ')}
                        </div>
                      )}
                      {(sb.resistances?.length ?? 0) > 0 && (
                        <div>
                          <strong className="font-bold text-oxblood-deep">Resistances</strong>{' '}
                          {sb.resistances!.join(', ')}
                        </div>
                      )}
                      {((sb.immunities?.length ?? 0) > 0 || (sb.conditionImmunities?.length ?? 0) > 0) && (
                        <div>
                          <strong className="font-bold text-oxblood-deep">Immunities</strong>{' '}
                          {[...(sb.immunities ?? []), ...(sb.conditionImmunities ?? [])].join(', ')}
                        </div>
                      )}
                      <div>
                        <strong className="font-bold text-oxblood-deep">Senses</strong>{' '}
                        {(sb.senses?.length ?? 0) > 0 ? `${sb.senses!.join(', ')}; ` : ''}
                        Passive Perception {passivePerc}
                      </div>
                      <div>
                        <strong className="font-bold text-oxblood-deep">Languages</strong>{' '}
                        {(sb.languages?.length ?? 0) > 0 ? sb.languages!.join(', ') : 'None'}
                      </div>
                      <div>
                        <strong className="font-bold text-oxblood-deep">CR</strong>{' '}
                        {sb.cr || '—'}
                      </div>
                    </div>

                    {/* TRAITS */}
                    {(sb.traits?.length ?? 0) > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <h4 className="font-display text-xs font-bold uppercase tracking-wider text-oxblood-deep border-b border-oxblood/50 pb-0.5">
                          Traits
                        </h4>
                        {sb.traits!.map((t) => (
                          <p key={t.id} className="text-[0.8rem] leading-snug text-ink">
                            <strong className="italic">{t.name}.</strong> {t.description}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* ACTIONS / BONUS ACTIONS / REACTIONS / SPECIAL */}
                    {(['action', 'bonus', 'reaction', 'special'] as const).map((slotKey) => {
                      const slotActions = (sb.actions ?? []).filter((a) => a.slot === slotKey);
                      if (slotActions.length === 0) return null;
                      return (
                        <div key={slotKey} className="space-y-1.5 pt-1">
                          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-oxblood-deep border-b border-oxblood/50 pb-0.5">
                            {SLOT_HEADINGS[slotKey]}
                          </h4>
                          {slotActions.map((a) => {
                            const hasAtk = a.attackFormula !== undefined || a.attackBonus !== undefined;
                            const atkVal = hasAtk
                              ? evalCreatureNumericFormula(a.attackFormula, a.attackBonus ?? 0, ctx)
                              : undefined;
                            const dmgExpr = resolveCreatureDamageExpr(
                              a.damageFormula,
                              a.damageDice,
                              a.damageBonus,
                              ctx,
                            );
                            const saveDcVal =
                              a.saveDcFormula !== undefined || a.saveDc !== undefined
                                ? evalCreatureNumericFormula(a.saveDcFormula, a.saveDc ?? 10, ctx)
                                : undefined;
                            const dmgTag = (a.damageType || 'damage').split(',')[0].trim().toLowerCase();

                            return (
                              <div key={a.id} className="text-[0.8rem] leading-snug text-ink space-y-1">
                                <div>
                                  <strong className="italic">{a.name}.</strong>{' '}
                                  {a.recharge && (
                                    <span className="italic text-ink-faded">({a.recharge}) </span>
                                  )}
                                  {a.description}
                                </div>
                                {(atkVal !== undefined || dmgExpr || saveDcVal !== undefined) && (
                                  <div className="flex flex-wrap items-center gap-1">
                                    {atkVal !== undefined && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          rollInEngine(`1d20 ${formatMod(atkVal)} to hit`, {
                                            label: `${displayName}: ${a.name}`,
                                            openWindow: true,
                                          })
                                        }
                                        className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-1.5 py-0.2 font-mono text-[0.68rem] font-bold text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground transition-colors"
                                      >
                                        Hit {formatMod(atkVal)}
                                      </button>
                                    )}
                                    {dmgExpr && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          rollInEngine(`${dmgExpr} ${dmgTag}`, {
                                            label: `${displayName}: ${a.name} Damage`,
                                            openWindow: true,
                                          })
                                        }
                                        className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.2 font-mono text-[0.68rem] text-ink hover:bg-secondary"
                                      >
                                        {dmgExpr}
                                      </button>
                                    )}
                                    {dmgExpr && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          rollInEngine(`${dmgExpr} ${dmgTag} /crit`, {
                                            label: `${displayName}: ${a.name} Crit!`,
                                            openWindow: true,
                                          })
                                        }
                                        className="rounded-sm border border-amber-600/40 bg-amber-100 px-1.5 py-0.2 font-display text-[0.64rem] font-bold text-amber-900 hover:bg-amber-200"
                                      >
                                        Crit
                                      </button>
                                    )}
                                    {saveDcVal !== undefined && (
                                      <span className="rounded-sm border border-royal/30 bg-royal/10 px-1.5 py-0.2 font-mono text-[0.66rem] font-semibold text-royal">
                                        DC {saveDcVal}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </>
                )}

                {/* STATES / CONDITIONS (compact collapsible pill row) */}
                <div className="border-t border-oxblood/25 pt-1.5 space-y-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setStatesOpenIds((prev) => ({ ...prev, [comp.id]: !prev[comp.id] }))
                      }
                      className="text-[0.65rem] font-display uppercase tracking-wider font-bold text-oxblood-deep hover:underline mr-1"
                    >
                      States {comp.conditions.length > 0 ? `(${comp.conditions.length})` : '+'}
                    </button>
                    {!statesOpen && comp.conditions.length === 0 && (
                      <span className="text-[0.65rem] italic text-ink-faded">None</span>
                    )}
                    {statesOpen && (
                      <>
                        {COMMON_CONDITIONS.map((cond) => {
                          const on = comp.conditions.includes(cond);
                          return (
                            <button
                              key={cond}
                              type="button"
                              onClick={() => toggleCondition(comp, cond)}
                              className={cn(
                                'rounded-sm border px-1.5 py-0 text-[0.64rem] font-display transition-colors',
                                on
                                  ? 'border-destructive bg-destructive text-white font-semibold'
                                  : 'border-ink/20 bg-parchment text-ink-faded hover:text-ink',
                              )}
                            >
                              {cond}
                            </button>
                          );
                        })}
                        {comp.conditions
                          .filter((c) => !(COMMON_CONDITIONS as readonly string[]).includes(c))
                          .map((customCond) => (
                            <button
                              key={customCond}
                              type="button"
                              onClick={() => toggleCondition(comp, customCond)}
                              className="rounded-sm border border-destructive bg-destructive text-white px-1.5 py-0 text-[0.64rem] font-display font-semibold"
                            >
                              {customCond} ×
                            </button>
                          ))}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const val = (customCondById[comp.id] ?? '').trim();
                            if (!val) return;
                            if (!comp.conditions.includes(val)) {
                              updateCompanion(character.id, comp.id, {
                                conditions: [...comp.conditions, val],
                              });
                            }
                            setCustomCondById((prev) => ({ ...prev, [comp.id]: '' }));
                          }}
                          className="inline-flex"
                        >
                          <input
                            type="text"
                            value={customCondById[comp.id] ?? ''}
                            onChange={(e) =>
                              setCustomCondById((prev) => ({ ...prev, [comp.id]: e.target.value }))
                            }
                            placeholder="+ custom"
                            className="h-5 w-20 rounded-sm border border-ink/20 bg-parchment px-1.5 text-[0.64rem] text-ink"
                          />
                        </form>
                      </>
                    )}
                  </div>
                </div>

                {/* OPEN WRITABLE BOX */}
                <div className="pt-0.5">
                  <textarea
                    value={comp.notes ?? ''}
                    onChange={(e) => updateCompanion(character.id, comp.id, { notes: e.target.value })}
                    rows={2}
                    placeholder="Notes / custom changes / spells..."
                    className="w-full rounded-sm border border-ink/20 bg-parchment/70 px-2 py-1 text-xs text-ink placeholder:italic focus:outline-none focus:border-oxblood min-h-[46px]"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
