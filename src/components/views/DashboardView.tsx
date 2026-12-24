import { ABILITY_KEYS, ABILITY_NAMES } from '@/lib/types';
import { abilityMod, findDerivedResource, formatMod, formatWeaponAoe, formatWeaponDamage, formatWeaponRange, formatWeaponSave, saveBonus, SKILLS, skillBonus, type Derived } from '@/lib/rules';
import { Pips } from '@/components/Pips';
import { useAppStore, uid } from '@/lib/store';
import type { Character, CustomTrackerDef } from '@/lib/types';
import { Heart, Shield, Eye, Swords, Sparkles, FlameKindling, Timer, Plus, Minus, X, Zap, RotateCcw, Trash2, Dices, HelpCircle, GripVertical } from 'lucide-react';
import { useMultiColumnOrder } from '@/lib/useSectionOrder';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { KeywordText } from '@/components/KeywordText';
import { WeaponAmmoCounter } from '@/components/WeaponAmmoControls';
import { HiddenPanelsBar, HidePanelButton, useHiddenPanels } from '@/components/HiddenPanelsBar';
import { CompanionsPanel } from '@/components/CompanionsPanel';
import { WEAPON_MASTERIES } from '@/lib/srd';
import { cn } from '@/lib/utils';

interface Props {
  character: Character;
  derived: Derived;
}

export const DashboardView = ({ character: c, derived: d }: Props) => {
  const update = useAppStore((s) => s.updateCharacter);
  const setHp = useAppStore((s) => s.setHp);
  const setAbility = useAppStore((s) => s.setAbility);
  const setSkill = useAppStore((s) => s.setSkill);
  const setSpellSlotUsed = useAppStore((s) => s.setSpellSlotUsed);
  const setPactSlotUsed = useAppStore((s) => s.setPactSlotUsed);
  const setSpecialResourceUsed = useAppStore((s) => s.setSpecialResourceUsed);
  const addFeature = useAppStore((s) => s.addFeature);
  const removeFeature = useAppStore((s) => s.removeFeature);
  const toggleSave = useAppStore((s) => s.toggleSaveProficiency);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const libraryClasses = useAppStore((s) => s.library.classes);
  const activeClass = libraryClasses.find((cl) => cl.id === c.classId);
  const activeSubclass = activeClass?.subclasses?.find((sb) => sb.id === c.subclassId);
  const companionSpellAbility: 'int' | 'wis' | 'cha' =
    activeClass?.primaryAbility.find((a): a is 'int' | 'wis' | 'cha' => a === 'int' || a === 'wis' || a === 'cha') ??
    (activeSubclass?.caster === 'third' ? 'int' : 'wis');

  const [hpDelta, setHpDelta] = useState('');
  const [newTimerName, setNewTimerName] = useState('');
  const [newTimerRounds, setNewTimerRounds] = useState('');
  const [addingRes, setAddingRes] = useState(false);
  const [newResName, setNewResName] = useState('');
  const [newResMax, setNewResMax] = useState('LEVEL');
  const [newResReset, setNewResReset] = useState<'short' | 'long'>('short');

  const handleAddCustomResource = () => {
    const name = newResName.trim();
    const formula = newResMax.trim() || '1';
    if (!name) return;
    addFeature(c.id, {
      name,
      source: 'custom',
      sourceLabel: 'Resource',
      description: `Custom tracked resource (${formula} max, resets on ${newResReset} rest).`,
      usesFormula: formula,
      reset: newResReset,
      used: 0,
    });
    setNewResName('');
    setNewResMax('LEVEL');
    setAddingRes(false);
  };

  // Custom Stats & Dice inline creator state
  const [addingTracker, setAddingTracker] = useState(false);
  const [trackerKind, setTrackerKind] = useState<'stat' | 'dice'>('stat');
  const [trackerName, setTrackerName] = useState('');
  const [trackerFormula, setTrackerFormula] = useState('INT + PB');
  const [trackerStyle, setTrackerStyle] = useState<'mod' | 'plain' | 'dc'>('mod');
  const [trackerBaseDice, setTrackerBaseDice] = useState('1d6');
  const [trackerTiersStr, setTrackerTiersStr] = useState('');
  const [trackerDesc, setTrackerDesc] = useState('');
  const [showTrackerHelp, setShowTrackerHelp] = useState(false);

  const handleAddCustomTracker = () => {
    const name = trackerName.trim();
    if (!name) return;
    const parsedTiers: { level: number; dice: string }[] = [];
    if (trackerKind === 'dice' && trackerTiersStr.trim()) {
      for (const part of trackerTiersStr.split(',')) {
        const m = part.trim().match(/^(\d+)\s*[:=]\s*(\d*d\d+)$/i);
        if (m) parsedTiers.push({ level: parseInt(m[1], 10), dice: m[2].toLowerCase() });
      }
    }
    const next: CustomTrackerDef =
      trackerKind === 'stat'
        ? {
            id: `ct-${uid()}`,
            name,
            kind: 'stat',
            formula: trackerFormula.trim() || '0',
            displayStyle: trackerStyle,
            description: trackerDesc.trim() || undefined,
          }
        : {
            id: `ct-${uid()}`,
            name,
            kind: 'dice',
            baseDice: trackerBaseDice.trim() || '1d6',
            diceByLevel: parsedTiers.length > 0 ? parsedTiers : undefined,
            description: trackerDesc.trim() || undefined,
          };
    update(c.id, { customTrackers: [...(c.customTrackers ?? []), next] });
    setTrackerName('');
    setTrackerDesc('');
    setTrackerTiersStr('');
    setAddingTracker(false);
  };

  const handleRemoveCustomTracker = (tid: string) => {
    update(c.id, { customTrackers: (c.customTrackers ?? []).filter((t) => t.id !== tid) });
  };

  const timers = c.roundTimers ?? [];
  const updateTimers = (next: typeof timers) => update(c.id, { roundTimers: next });
  const addTimer = () => {
    const rounds = parseInt(newTimerRounds, 10);
    const name = newTimerName.trim();
    if (!name || isNaN(rounds) || rounds <= 0) return;
    updateTimers([...timers, { id: uid(), name, remaining: rounds }]);
    setNewTimerName('');
    setNewTimerRounds('');
  };
  const adjustTimer = (id: string, delta: number) =>
    updateTimers(timers.map((t) => (t.id === id ? { ...t, remaining: Math.max(0, t.remaining + delta) } : t)));
  const removeTimer = (id: string) => updateTimers(timers.filter((t) => t.id !== id));
  const tickAll = () =>
    updateTimers(timers.map((t) => ({ ...t, remaining: Math.max(0, t.remaining - 1) })));

  const applyDelta = (sign: 1 | -1) => {
    const n = parseInt(hpDelta, 10);
    if (isNaN(n)) return;
    let temp = c.hpTemp;
    let cur = c.hpCurrent;
    if (sign === -1) {
      let dmg = n;
      const tempAbsorb = Math.min(temp, dmg);
      temp -= tempAbsorb;
      dmg -= tempAbsorb;
      cur = Math.max(0, cur - dmg);
    } else {
      cur = Math.min(d.hpMax, cur + n);
    }
    setHp(c.id, cur, temp);
    setHpDelta('');
  };

  type DashCol = 'left' | 'center' | 'right';
  type DashPanelId =
    | 'skills'
    | 'hp'
    | 'abilities'
    | 'action-summary'
    | 'attacks'
    | 'quick-stats'
    | 'concentration'
    | 'timers'
    | 'exhaustion'
    | 'death-saves'
    | 'resources'
    | 'custom-trackers'
    | 'spell-slots';

  const { isHidden, hidePanel, unhidePanel, showAll, hiddenList } = useHiddenPanels(c, 'dashboard');
  const layout = useMultiColumnOrder<DashCol, DashPanelId>(
    c,
    {
      left: 'dashboard-left',
      center: 'dashboard-center',
      right: 'dashboard-right',
    },
    {
      left: ['skills'],
      center: ['hp', 'abilities', 'action-summary', 'attacks'],
      right: [
        'quick-stats',
        'concentration',
        'timers',
        'exhaustion',
        'death-saves',
        'resources',
        'custom-trackers',
        'spell-slots',
      ],
    },
    sheetEditMode,
  );
  const DASH_PANEL_LABELS: Record<string, string> = {
    skills: 'Skills',
    hp: 'Hit Points',
    abilities: 'Abilities & Saves',
    'action-summary': 'Action Economy Summary',
    attacks: 'Attacks',
    'quick-stats': 'AC / Init / Speed / PB',
    concentration: 'Concentration & Inspiration',
    timers: 'Round Timers',
    exhaustion: 'Exhaustion',
    'death-saves': 'Death Saves',
    resources: 'Special Resources',
    'custom-trackers': 'Custom Stats & Dice',
    'spell-slots': 'Spell Slots',
  };

  const isPanelVisible = (id: DashPanelId): boolean => {
    if (id === 'death-saves') return c.hpCurrent === 0;
    if (id === 'spell-slots') return (d.spellSlots.length > 0 || Boolean(d.pactSlots)) && !isHidden('spell-slots');
    return !isHidden(id);
  };

  const leftHasVisible = layout.columns.left.some(isPanelVisible);
  const rightHasVisible = layout.columns.right.some(isPanelVisible);
  const showLeftCol = leftHasVisible || Boolean(layout.draggedId);
  const showRightCol = rightHasVisible || Boolean(layout.draggedId);

  const renderPanel = (col: DashCol, id: DashPanelId) => {
    const isDragged = layout.draggedId === id;
    const dragCls = isDragged
      ? 'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-60 shadow-md'
      : '';
    switch (id) {
      case 'skills':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'skills')}
          className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('skills')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                Skills
              </h3>
              <div className="flex items-center gap-1.5">
                {sheetEditMode && (
                  <span className="text-[0.6rem] italic text-oxblood-deep">
                    Click to cycle
                  </span>
                )}
                <HidePanelButton label="Skills" onHide={() => hidePanel('skills')} />
              </div>
            </div>
            <div className="ink-divider my-1.5" />
            <div className="space-y-2 text-xs">
              {ABILITY_KEYS.filter((ab) => SKILLS.some((s) => s.ability === ab)).map((ab) => {
                const groupSkills = SKILLS.filter((s) => s.ability === ab);
                return (
                  <div key={ab} className="space-y-0.5">
                    <div className="px-1 text-[0.62rem] font-display uppercase tracking-wider text-oxblood-deep/85 border-b border-ink/15 pb-0.5">
                      {ABILITY_NAMES[ab]}
                    </div>
                    {groupSkills.map((s) => {
                      const baseLvl = c.skills[s.id] ?? 'none';
                      const effLvl = d.effectiveSkills[s.id] ?? baseLvl;
                      const sources = d.skillSources[s.id] ?? [];
                      const grantedSources = sources.filter(
                        (src) => src !== 'Character Sheet' && src !== 'Character Sheet (Expertise)',
                      );
                      const bonus =
                        skillBonus(d.effectiveAbilities, effLvl, s.ability, d.pb) +
                        (d.effectiveBonuses.skills?.[s.id] ?? 0) -
                        d.exhaustionPenalty;
                      const nextTier = baseLvl === 'none' ? 'prof' : baseLvl === 'prof' ? 'expert' : 'none';
                      const tooltipParts: string[] = [];
                      if (sheetEditMode) {
                        tooltipParts.push(`Click to cycle base ${s.name} (${baseLvl} → ${nextTier})`);
                      }
                      if (sources.length > 0) {
                        tooltipParts.push(
                          `${effLvl === 'expert' ? 'Expertise (+2×PB)' : 'Proficient (+PB)'} from: ${sources.join(', ')}${
                            effLvl === 'prof' && sources.length > 1 ? ' (double proficiency does not stack)' : ''
                          }`,
                        );
                      }
                      return (
                        <div
                          key={s.id}
                          onClick={() => sheetEditMode && setSkill(c.id, s.id, nextTier)}
                          title={tooltipParts.length > 0 ? tooltipParts.join(' · ') : undefined}
                          className={cn(
                            'flex items-center gap-1.5 rounded-sm px-1 py-0.5 even:bg-ink/[0.03] hover:bg-secondary/50 transition-colors',
                            sheetEditMode && 'cursor-pointer',
                          )}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <span className={cn(
                              'inline-block h-2 w-2 rounded-full border border-ink/60 shrink-0',
                              effLvl === 'prof' && 'bg-oxblood border-oxblood',
                              effLvl === 'expert' && 'bg-gold ring-1 ring-oxblood border-oxblood',
                            )} />
                            <span className="truncate">{s.name}</span>
                            {grantedSources.length > 0 && (
                              <span className="text-[0.56rem] text-forest truncate max-w-[75px]">
                                ({grantedSources[0]})
                              </span>
                            )}
                          </span>
                          <span className="flex-1 min-w-2 border-b border-dotted border-ink/20" />
                          <span className="font-display text-ink shrink-0 min-w-[2ch] text-right">{formatMod(bonus)}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        );

      case 'hp':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'hp')}
          className={cn('parchment-panel rounded-md p-3 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('hp')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Heart className="h-3.5 w-3.5" /> Hit Points
              </h3>
              <HidePanelButton label="Hit Points" onHide={() => hidePanel('hp')} />
            </div>
            <div className="ink-divider my-1.5" />
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Current</div>
                {sheetEditMode ? (
                  <Input
                    type="number"
                    min={0}
                    value={c.hpCurrent}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      setHp(c.id, Math.max(0, Number.isNaN(n) ? 0 : n), c.hpTemp);
                    }}
                    className="mx-auto h-9 w-20 text-center font-display text-2xl border-oxblood/45 bg-parchment-light"
                    title="Edit Current HP directly"
                  />
                ) : (
                  <div className="font-display text-3xl leading-tight text-ink">{c.hpCurrent}</div>
                )}
              </div>
              <div>
                <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Max</div>
                {sheetEditMode ? (
                  <div className="flex flex-col items-center gap-0.5">
                    <Input
                      type="number"
                      min={1}
                      value={c.hpMaxOverride ?? d.hpMax}
                      onChange={(e) => {
                        const n = parseInt(e.target.value, 10);
                        update(c.id, {
                          hpMaxOverride: Number.isNaN(n) || n <= 0 ? undefined : n,
                        });
                      }}
                      className="mx-auto h-9 w-20 text-center font-display text-2xl border-oxblood/45 bg-parchment-light"
                      title="Override Max HP (e.g. rolled HP or custom max)"
                    />
                    {c.hpMaxOverride !== undefined && (
                      <button
                        type="button"
                        onClick={() => update(c.id, { hpMaxOverride: undefined })}
                        className="text-[0.58rem] text-oxblood-deep hover:underline"
                      >
                        Reset to auto
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="font-display text-3xl leading-tight text-ink">{d.hpMax}</div>
                )}
              </div>
              <div>
                <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Temp</div>
                <Input
                  type="number"
                  value={c.hpTemp}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setHp(c.id, c.hpCurrent, Math.max(0, Number.isNaN(n) ? 0 : n));
                  }}
                  className="mx-auto h-8 w-16 text-center font-display text-xl"
                />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <Input
                type="number"
                placeholder="Amount"
                value={hpDelta}
                onChange={(e) => setHpDelta(e.target.value)}
                className="h-8 text-sm"
              />
              <Button size="sm" onClick={() => applyDelta(-1)} variant="outline" className="h-8 border-oxblood text-oxblood-deep hover:bg-oxblood/10">
                Damage
              </Button>
              <Button size="sm" onClick={() => applyDelta(1)} className="h-8 bg-forest text-primary-foreground hover:bg-forest/80">
                Heal
              </Button>
            </div>
            <div className="mt-2">
              <div className="mb-0.5 flex items-center justify-between text-[0.65rem] uppercase tracking-wider text-ink-faded">
                <span className="flex items-center gap-1.5">
                  <span>Hit Dice</span>
                  <span className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1 py-0.2 font-mono font-semibold text-oxblood-deep normal-case">
                    d{d.hitDie}
                  </span>
                  {sheetEditMode && (
                    <select
                      value={c.hitDieOverride ?? ''}
                      onChange={(e) => {
                        const v = e.target.value ? (parseInt(e.target.value, 10) as 6 | 8 | 10 | 12) : undefined;
                        update(c.id, { hitDieOverride: v });
                      }}
                      className="h-5 rounded-sm border border-ink/35 bg-parchment-light px-1 text-[0.65rem] font-mono text-ink normal-case"
                      title="Override Hit Die (or use class default)"
                    >
                      <option value="">Class</option>
                      <option value="6">d6</option>
                      <option value="8">d8</option>
                      <option value="10">d10</option>
                      <option value="12">d12</option>
                    </select>
                  )}
                </span>
                <span>{d.hitDiceRemaining}/{d.hitDiceTotal} d{d.hitDie}</span>
              </div>
              <Pips
                total={d.hitDiceTotal}
                used={c.hitDiceUsed}
                shape="square"
                onChange={(used) => update(c.id, { hitDiceUsed: used })}
              />
            </div>
          </div>
        </section>
        );

      case 'abilities':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'abilities')}
          className={cn('parchment-panel rounded-md p-3 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('abilities')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Shield className="h-3.5 w-3.5" /> Ability Scores &amp; Saving Throws
              </h3>
              <div className="flex items-center gap-2">
                {sheetEditMode && (
                  <span className="text-[0.65rem] italic text-oxblood-deep">
                    Edit Mode: adjust base ability scores or click save dots to toggle proficiency
                  </span>
                )}
                <HidePanelButton label="Abilities & Saves" onHide={() => hidePanel('abilities')} />
              </div>
            </div>
            {d.exhaustionPenalty > 0 && (
              <p className="mt-0.5 text-[0.65rem] italic text-oxblood-deep">
                Exhaustion {c.exhaustion}: −{d.exhaustionPenalty} to all D20 Tests
              </p>
            )}
            <div className="ink-divider my-1.5" />
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {ABILITY_KEYS.map((k) => {
                const baseVal = c.abilities[k];
                const effVal = d.effectiveAbilities[k];
                const bonusDelta = effVal - baseVal;
                const abilMod = abilityMod(effVal);
                const prof = d.effectiveProficientSaves.includes(k);
                const saveMod =
                  saveBonus(d.effectiveAbilities, k, prof, d.pb) +
                  (d.effectiveBonuses.saves?.[k] ?? 0) -
                  d.exhaustionPenalty;
                return (
                  <div
                    key={k}
                    className="stat-block rounded-sm p-2 flex flex-col items-center text-center space-y-1"
                  >
                    <div className="text-[0.65rem] uppercase tracking-wider font-display text-ink-faded">
                      {ABILITY_NAMES[k]}
                    </div>
                    <div className="font-display text-xl leading-none text-ink">
                      {formatMod(abilMod)}
                    </div>
                    {sheetEditMode ? (
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min={1}
                          max={30}
                          value={baseVal}
                          onChange={(e) =>
                            setAbility(
                              c.id,
                              k,
                              Math.max(1, Math.min(30, parseInt(e.target.value || '10', 10))),
                            )
                          }
                          className="h-6 w-12 px-1 text-center font-display text-xs"
                          title={`Base ${ABILITY_NAMES[k]} score`}
                        />
                        {bonusDelta !== 0 && (
                          <span
                            className="text-[0.62rem] font-semibold text-forest"
                            title={`Effective ${effVal} (${baseVal} base ${formatMod(bonusDelta)} bonus)`}
                          >
                            ={effVal}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="text-[0.68rem] text-ink-faded">
                        Score <strong className="text-ink">{effVal}</strong>
                        {bonusDelta !== 0 && (
                          <span className="text-forest"> ({baseVal}{formatMod(bonusDelta)})</span>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => sheetEditMode && toggleSave(c.id, k)}
                      title={
                        sheetEditMode
                          ? `Click to toggle ${ABILITY_NAMES[k]} save proficiency`
                          : `${ABILITY_NAMES[k]} Saving Throw`
                      }
                      className={cn(
                        'w-full border-t border-ink/15 pt-1 flex items-center justify-between gap-1 text-[0.68rem]',
                        sheetEditMode ? 'cursor-pointer hover:text-oxblood-deep' : 'cursor-default',
                      )}
                    >
                      <span className="flex items-center gap-1 text-ink-faded">
                        <span
                          className={cn(
                            'inline-block h-2 w-2 rounded-full border border-ink/60',
                            prof && 'bg-oxblood border-oxblood',
                          )}
                        />
                        Save
                      </span>
                      <span className="font-display text-xs text-ink">{formatMod(saveMod)}</span>
                    </button>
                  </div>
                );
              })}
            </div>
            {(d.defenses.resistances.length > 0 ||
              d.defenses.immunities.length > 0 ||
              d.defenses.damageReductions.length > 0 ||
              d.defenses.ignoredResistances.length > 0 ||
              d.defenses.saveNotes.length > 0 ||
              d.defenses.senses.length > 0 ||
              d.defenses.movementNotes.length > 0) && (
              <div className="mt-2 pt-2 border-t border-ink/15 space-y-1 text-xs">
                {d.defenses.resistances.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-[0.65rem] uppercase tracking-wider text-oxblood-deep mr-1">
                      Resistances:
                    </span>
                    {d.defenses.resistances.map((r) => (
                      <span
                        key={r.label}
                        title={`Source: ${r.source}`}
                        className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1.5 py-0.2 font-display text-[0.68rem] text-oxblood-deep font-semibold"
                      >
                        {r.label}
                      </span>
                    ))}
                  </div>
                )}
                {d.defenses.immunities.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-[0.65rem] uppercase tracking-wider text-forest mr-1">
                      Immunities:
                    </span>
                    {d.defenses.immunities.map((im) => (
                      <span
                        key={im.label}
                        title={`Source: ${im.source}`}
                        className="rounded-sm border border-forest/40 bg-forest/15 px-1.5 py-0.2 font-display text-[0.68rem] text-forest font-semibold"
                      >
                        {im.label}
                      </span>
                    ))}
                  </div>
                )}
                {d.defenses.damageReductions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-[0.65rem] uppercase tracking-wider text-royal mr-1">
                      Damage Reduction:
                    </span>
                    {d.defenses.damageReductions.map((dr) => (
                      <span
                        key={dr.label}
                        title={`Source: ${dr.source}`}
                        className="rounded-sm border border-royal/40 bg-royal/10 px-1.5 py-0.2 font-display text-[0.68rem] text-royal font-semibold"
                      >
                        {dr.label}
                      </span>
                    ))}
                  </div>
                )}
                {d.defenses.ignoredResistances.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-[0.65rem] uppercase tracking-wider text-amber-900 mr-1">
                      Ignores Resistance:
                    </span>
                    {d.defenses.ignoredResistances.map((ir) => (
                      <span
                        key={ir.label}
                        title={`Source: ${ir.source}`}
                        className="rounded-sm border border-amber-700/40 bg-gold/25 px-1.5 py-0.2 font-display text-[0.68rem] text-ink font-semibold"
                      >
                        {ir.label}
                      </span>
                    ))}
                  </div>
                )}
                {d.defenses.saveNotes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-[0.65rem] uppercase tracking-wider text-ink-faded mr-1">
                      Save Advantages:
                    </span>
                    {d.defenses.saveNotes.map((sn) => (
                      <span
                        key={sn.label}
                        title={`Source: ${sn.source}`}
                        className="rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.2 text-[0.68rem] text-ink"
                      >
                        {sn.label}
                      </span>
                    ))}
                  </div>
                )}
                {d.defenses.senses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-[0.65rem] uppercase tracking-wider text-ink-faded mr-1">
                      Senses:
                    </span>
                    {d.defenses.senses.map((sn) => (
                      <span
                        key={sn.label}
                        title={`Source: ${sn.source}`}
                        className="rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.2 font-display text-[0.68rem] text-ink font-semibold"
                      >
                        {sn.label}
                      </span>
                    ))}
                  </div>
                )}
                {d.defenses.movementNotes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-[0.65rem] uppercase tracking-wider text-ink-faded mr-1">
                      Movement:
                    </span>
                    {d.defenses.movementNotes.map((mn) => (
                      <span
                        key={mn.label}
                        title={`Source: ${mn.source}`}
                        className="rounded-sm border border-ink/25 bg-parchment-light px-1.5 py-0.2 text-[0.66rem] text-ink-faded"
                      >
                        {mn.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {sheetEditMode && (
              <div className="mt-2 pt-2 border-t border-oxblood/25 grid gap-1.5 sm:grid-cols-2 text-xs">
                {(
                  [
                    ['resistances', 'Custom Resistances (comma-separated)'],
                    ['immunities', 'Custom Immunities (comma-separated)'],
                    ['vulnerabilities', 'Vulnerabilities (comma-separated)'],
                    ['senses', 'Custom Senses (e.g. Darkvision 60 ft)'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="text-[0.62rem] text-ink-faded">
                    {label}
                    <Input
                      value={(c.defenses?.[key] ?? []).join(', ')}
                      onChange={(e) =>
                        update(c.id, {
                          defenses: {
                            ...(c.defenses ?? {}),
                            [key]: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        })
                      }
                      className="mt-0.5 h-7 text-xs bg-parchment-light border-ink/30"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        </section>
        );

      case 'action-summary':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'action-summary')}
          className={cn('parchment-panel rounded-md p-3 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('action-summary')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Swords className="h-3.5 w-3.5" /> Action Economy
              </h3>
              <HidePanelButton label="Action Economy Summary" onHide={() => hidePanel('action-summary')} />
            </div>
            <div className="ink-divider my-1.5" />
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
              {(['Action', 'Bonus Action', 'Reaction', 'Free / Movement'] as const).map((slot) => (
                <div key={slot} className="stat-block rounded-sm p-2">
                  <div className="font-display text-xs text-ink">{slot}</div>
                  <div className="mt-0.5 text-[0.7rem] italic text-ink-faded leading-snug">
                    {slot === 'Action' && 'Attack, Cast, Dash, Dodge, Help, Hide, Ready, Search, Study, Utilize, Magic'}
                    {slot === 'Bonus Action' && 'Class/spell features'}
                    {slot === 'Reaction' && 'Opportunity Attack, Shield, Counterspell'}
                    {slot === 'Free / Movement' && `${d.effectiveSpeed} ft speed${d.exhaustionPenalty ? `; -${c.exhaustion * 5} from exhaustion` : ''}`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        );

      case 'attacks':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'attacks')}
          className={cn('parchment-panel rounded-md p-3 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('attacks')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Swords className="h-3.5 w-3.5" /> Attacks
              </h3>
              <HidePanelButton label="Attacks" onHide={() => hidePanel('attacks')} />
            </div>
            <div className="ink-divider my-1.5" />
            {(() => {
              const weaponItems = c.inventory.filter((i) => i.weapon);
              return weaponItems.length === 0 ? (
                <p className="text-xs italic text-ink-faded">No weapons configured.</p>
              ) : (
                <div className="space-y-1.5">
                  {weaponItems.map((it) => {
                    const w = it.weapon!;
                    const notesLower = `${it.name} ${it.notes ?? ''} ${it.description ?? ''}`.toLowerCase();
                    const isRanged = /ammunition|shortbow|longbow|crossbow|sling|dart|blowgun/i.test(notesLower);
                    const isHeavy = /\bheavy\b/i.test(notesLower);
                    const isThrown = /\bthrown\b/i.test(notesLower);
                    const isTwoHanded = /two-handed/i.test(notesLower);
                    const archeryAdd = isRanged ? d.combatBuffs.archeryBonus : 0;
                    const mod =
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
                    const masteryDc = mastery ? 8 + d.pb + abilityMod(d.effectiveAbilities[w.ability]) : null;
                    const buffTags: string[] = [];
                    if (archeryAdd > 0) buffTags.push(`+${archeryAdd} Archery`);
                    if (isHeavy && d.combatBuffs.heavyWeaponMasteryBonus > 0) {
                      buffTags.push(`+${d.combatBuffs.heavyWeaponMasteryBonus} GWM dmg`);
                    }
                    if (!isRanged && !isTwoHanded && d.combatBuffs.duelingBonus > 0) {
                      buffTags.push(`+${d.combatBuffs.duelingBonus} Dueling (1H)`);
                    }
                    if (isThrown && d.combatBuffs.thrownBonus > 0) {
                      buffTags.push(`+${d.combatBuffs.thrownBonus} Thrown dmg`);
                    }
                    const weaponRes = findDerivedResource(d.specialResources, w.resourceCost);
                    const weaponCost = Math.max(1, w.resourceCost?.amount ?? 1);
                    return (
                      <div key={it.id} className="stat-block rounded-sm p-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <div className="font-display text-sm text-ink">{it.name}</div>
                            <div className="text-[0.65rem] text-ink-faded">
                              {w.ability.toUpperCase()} · {w.damageType}
                              {aoeText && (
                                <span className="ml-1.5 text-oxblood-deep font-medium">
                                  · {aoeText}
                                </span>
                              )}
                              {rangeText && (
                                <span
                                  className="ml-1.5 text-ink font-medium"
                                  title={
                                    w.rangeLong
                                      ? `Normal range: ${w.rangeNormal ?? '?'} ft · Long range: ${w.rangeLong} ft (Disadvantage)`
                                      : `Range: ${w.rangeNormal} ft`
                                  }
                                >
                                  · {rangeText}
                                </span>
                              )}
                              {buffTags.length > 0 && (
                                <span className="ml-1.5 text-oxblood-deep font-semibold">
                                  ({buffTags.join(' · ')})
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right text-xs flex gap-3">
                            <div>
                              {saveText ? (
                                <span className="font-display text-oxblood-deep">{saveText}</span>
                              ) : (
                                <>
                                  <span className="text-ink-faded">Atk </span>
                                  <span className="font-display text-ink">{formatMod(mod)}</span>
                                </>
                              )}
                            </div>
                            <div>
                              <span className="text-ink-faded">Dmg </span>
                              <span className="font-display text-ink">{dmgText}</span>
                            </div>
                          </div>
                        </div>
                        {w.ammo && (
                          <div className="mt-1.5">
                            <WeaponAmmoCounter characterId={c.id} item={it} inventory={c.inventory} compact />
                          </div>
                        )}
                        {weaponRes && w.resourceCost && (
                          <div className="mt-1.5 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={weaponRes.remaining < weaponCost}
                              onClick={() =>
                                setSpecialResourceUsed(
                                  c.id,
                                  { kind: weaponRes.kind, id: weaponRes.id },
                                  Math.min(weaponRes.max, weaponRes.used + weaponCost),
                                )
                              }
                              className="rounded-sm border border-oxblood/45 bg-oxblood/10 px-2 py-0.5 text-[0.65rem] font-display font-semibold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-40 transition-colors"
                            >
                              Spend {weaponCost} {weaponRes.name} ({weaponRes.remaining}/{weaponRes.max} left)
                            </button>
                          </div>
                        )}
                        {mastery && (
                          <div className="mt-1.5 rounded-sm border border-gold/40 bg-gold/10 p-1.5 text-[0.7rem]">
                            <div className="font-semibold text-ink">
                              Mastery: {mastery.name}
                              {masteryDc !== null && <span className="ml-2 text-ink-faded">DC {masteryDc}</span>}
                            </div>
                            <div className="text-ink-faded"><KeywordText text={mastery.description} /></div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </section>
        );

      case 'quick-stats':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'quick-stats')}
          className={cn('parchment-panel rounded-md p-3 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1">
              {sheetEditMode && (<span
                onMouseDown={() => layout.armDrag('quick-stats')}
                className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                title="Drag to move or reorder"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>)}
              <HidePanelButton label="AC / Init / Speed / PB" onHide={() => hidePanel('quick-stats')} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
            <div>
              <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">AC</div>
              <Input
                type="number"
                value={c.ac ?? 10}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  update(c.id, { ac: Number.isNaN(n) ? 10 : n });
                }}
                className="mx-auto h-9 w-14 text-center font-display text-xl"
              />
              {d.effectiveAc !== (c.ac ?? 10) && (
                <div className="text-[0.6rem] text-oxblood-deep" title="Includes Unarmored Defense or AC bonuses">
                  = {d.effectiveAc}
                </div>
              )}
            </div>
            <div>
              <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Initiative</div>
              <div className="font-display text-2xl text-ink">{formatMod(d.initiative - d.exhaustionPenalty)}</div>
              {sheetEditMode && (
                <label className="mt-0.5 inline-flex items-center gap-1 text-[0.58rem] text-ink-faded">
                  Bonus
                  <Input
                    type="number"
                    value={c.bonuses?.initiative ?? 0}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      update(c.id, {
                        bonuses: { ...(c.bonuses ?? {}), initiative: Number.isNaN(n) ? 0 : n },
                      });
                    }}
                    className="h-6 w-12 px-1 text-center text-xs bg-parchment-light"
                  />
                </label>
              )}
            </div>
            <div>
              <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Speed</div>
              {sheetEditMode ? (
                <div className="flex flex-col items-center">
                  <Input
                    type="number"
                    min={0}
                    step={5}
                    value={c.speed}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      update(c.id, { speed: Math.max(0, Number.isNaN(n) ? 30 : n) });
                    }}
                    className="mx-auto h-8 w-16 text-center font-display text-base bg-parchment-light border-oxblood/45"
                    title="Edit Base Speed (ft)"
                  />
                  {d.effectiveSpeed !== c.speed && (
                    <span className="text-[0.58rem] text-forest">= {d.effectiveSpeed} ft</span>
                  )}
                </div>
              ) : (
                <div className="font-display text-xl text-ink">{d.effectiveSpeed - c.exhaustion * 5}<span className="text-xs text-ink-faded"> ft</span></div>
              )}
            </div>
            <div>
              <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded flex items-center justify-center gap-1"><Eye className="h-3 w-3" />Pass. Percep.</div>
              <div className="font-display text-xl text-ink">{d.passivePerception - d.exhaustionPenalty}</div>
              {sheetEditMode && (
                <label className="mt-0.5 inline-flex items-center gap-1 text-[0.58rem] text-ink-faded">
                  Bonus
                  <Input
                    type="number"
                    value={c.bonuses?.passivePerception ?? 0}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      update(c.id, {
                        bonuses: {
                          ...(c.bonuses ?? {}),
                          passivePerception: Number.isNaN(n) ? 0 : n,
                        },
                      });
                    }}
                    className="h-6 w-12 px-1 text-center text-xs bg-parchment-light"
                  />
                </label>
              )}
            </div>
            <div className="col-span-2">
              <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Proficiency Bonus</div>
              <div className="font-display text-2xl text-oxblood-deep">+{d.pb}</div>
            </div>
            </div>
          </div>
        </section>
        );

      case 'concentration':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'concentration')}
          className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('concentration')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Sparkles className="h-3.5 w-3.5" /> Concentration
              </h3>
              <HidePanelButton label="Concentration & Inspiration" onHide={() => hidePanel('concentration')} />
            </div>
            <div className="ink-divider my-1.5" />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={c.concentration.active}
                onChange={(e) => update(c.id, { concentration: { ...c.concentration, active: e.target.checked } })}
                className="h-3.5 w-3.5 accent-oxblood"
              />
              <span className="text-xs">Active</span>
            </label>
            {c.concentration.active && (
              <Input
                placeholder="Spell name"
                value={c.concentration.spellName ?? ''}
                onChange={(e) => update(c.id, { concentration: { ...c.concentration, spellName: e.target.value } })}
                className="mt-1.5 h-8 text-sm"
              />
            )}
            <div className="ink-divider my-1.5" />
            <label className="flex flex-col items-start gap-1 cursor-pointer">
              <span className="text-xs font-display text-oxblood-deep">Heroic Inspiration</span>
              <input
                type="checkbox"
                checked={c.inspiration}
                onChange={(e) => update(c.id, { inspiration: e.target.checked })}
                className="h-4 w-4 accent-gold"
              />
            </label>
          </div>
        </section>
        );

      case 'timers':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'timers')}
          className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-1.5">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('timers')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Timer className="h-3.5 w-3.5" /> Round Timers
              </h3>
              <div className="flex items-center gap-1">
                {timers.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={tickAll}
                    className="h-6 px-2 text-[0.65rem] border-oxblood text-oxblood-deep hover:bg-oxblood/10"
                  >
                    −1 Round
                  </Button>
                )}
                <HidePanelButton label="Round Timers" onHide={() => hidePanel('timers')} />
              </div>
            </div>
            <div className="ink-divider my-1.5" />
            {timers.length === 0 ? (
              <p className="text-[0.7rem] italic text-ink-faded">No active effects.</p>
            ) : (
              <ul className="space-y-1">
                {timers.map((t) => (
                  <li
                    key={t.id}
                    className={cn(
                      'stat-block flex items-center gap-1.5 rounded-sm p-1.5',
                      t.remaining === 0 && 'opacity-60',
                    )}
                  >
                    <span className="flex-1 truncate text-xs text-ink" title={t.name}>
                      {t.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustTimer(t.id, -1)}
                      className="rounded-sm border border-ink/30 p-0.5 hover:bg-secondary/40"
                      title="Decrement"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[2ch] text-center font-display text-sm text-ink">
                      {t.remaining}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustTimer(t.id, 1)}
                      className="rounded-sm border border-ink/30 p-0.5 hover:bg-secondary/40"
                      title="Increment"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTimer(t.id)}
                      className="rounded-sm border border-oxblood/40 p-0.5 text-oxblood-deep hover:bg-oxblood/10"
                      title="Remove"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-1.5 flex items-center gap-1.5">
              <Input
                placeholder="Effect"
                value={newTimerName}
                onChange={(e) => setNewTimerName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTimer()}
                className="h-8 flex-1 text-sm"
              />
              <Input
                type="number"
                placeholder="Rds"
                value={newTimerRounds}
                onChange={(e) => setNewTimerRounds(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTimer()}
                className="h-8 w-14 text-center text-sm"
              />
              <Button
                size="sm"
                onClick={addTimer}
                className="h-8 bg-forest text-primary-foreground hover:bg-forest/80"
              >
                Add
              </Button>
            </div>
          </div>
        </section>
        );

      case 'exhaustion':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'exhaustion')}
          className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('exhaustion')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <FlameKindling className="h-3.5 w-3.5" /> Exhaustion
              </h3>
              <HidePanelButton label="Exhaustion" onHide={() => hidePanel('exhaustion')} />
            </div>
            <div className="ink-divider my-1.5" />
            <Pips
              total={6}
              used={c.exhaustion}
              onChange={(u) => update(c.id, { exhaustion: u })}
              shape="square"
            />
            <p className="mt-1 text-[0.65rem] italic text-ink-faded">
              Each level: −2 to D20 Tests, −5 ft Speed. Six = death.
            </p>
          </div>
        </section>
        );

      case 'death-saves':
        return (
          <section
            key={id}
            {...layout.getItemDragProps(col, 'death-saves')}
            className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
          >
            <div className="relative z-10">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('death-saves')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                Death Saves
              </h3>
              <div className="ink-divider my-1.5" />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-16 text-xs text-forest">Successes</span>
                  <Pips total={3} used={c.deathSaves.successes} onChange={(u) => update(c.id, { deathSaves: { ...c.deathSaves, successes: u } })} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 text-xs text-oxblood-deep">Failures</span>
                  <Pips total={3} used={c.deathSaves.failures} onChange={(u) => update(c.id, { deathSaves: { ...c.deathSaves, failures: u } })} />
                </div>
              </div>
            </div>
          </section>
        );

      case 'resources':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'resources')}
          className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('resources')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Zap className="h-3.5 w-3.5" /> Special Resources
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddingRes((v) => !v)}
                  className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded hover:text-oxblood-deep flex items-center gap-0.5"
                  title="Add a custom tracked resource (e.g. Ki, Grit, Charges)"
                >
                  <Plus className="h-3 w-3" /> {addingRes ? 'Cancel' : 'Add'}
                </button>
                <HidePanelButton label="Special Resources" onHide={() => hidePanel('resources')} />
              </div>
            </div>
            <div className="ink-divider my-1.5" />
            {addingRes && (
              <div className="mb-2 rounded-sm border border-ink/25 bg-parchment-light/80 p-2 space-y-1.5 text-xs">
                <Input
                  placeholder="Resource name (e.g. Focus Points, Grit)"
                  value={newResName}
                  onChange={(e) => setNewResName(e.target.value)}
                  className="h-7 text-xs"
                />
                <div className="flex items-center gap-1.5">
                  <Input
                    placeholder="Max (e.g. LEVEL, PB, CHA, 5)"
                    value={newResMax}
                    onChange={(e) => setNewResMax(e.target.value)}
                    className="h-7 flex-1 text-xs"
                  />
                  <select
                    value={newResReset}
                    onChange={(e) => setNewResReset(e.target.value as 'short' | 'long')}
                    className="h-7 rounded-sm border border-ink/30 bg-parchment px-1.5 text-xs"
                  >
                    <option value="short">Short Rest</option>
                    <option value="long">Long Rest</option>
                  </select>
                  <Button size="sm" onClick={handleAddCustomResource} className="h-7 px-2 text-xs bg-forest text-primary-foreground hover:bg-forest/80">
                    Save
                  </Button>
                </div>
              </div>
            )}
            {d.specialResources.length === 0 ? (
              <p className="text-[0.7rem] italic text-ink-faded">
                No tracked special resources yet. Click + Add to create one.
              </p>
            ) : (
              <div className="space-y-2">
                {d.specialResources.map((res) => {
                  const backingCustomFeat =
                    res.kind === 'feature' && res.featureId
                      ? c.features.find((f) => f.id === res.featureId && f.source === 'custom' && !f.auto)
                      : undefined;
                  return (
                  <div
                    key={res.id}
                    className="stat-block rounded-sm p-2 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-xs font-semibold text-ink truncate" title={res.featureName}>
                            {res.name}
                          </span>
                          {res.sourceLabel && (
                            <span className="text-[0.58rem] uppercase tracking-wider text-ink-faded shrink-0">
                              · {res.sourceLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1 text-[0.62rem] text-ink-faded">
                          {res.dieBadge && (
                            <span className="rounded-sm bg-oxblood/10 border border-oxblood/30 px-1 py-0.2 font-semibold text-oxblood-deep">
                              {res.dieBadge}
                            </span>
                          )}
                          {res.rechargeNote && <span>{res.rechargeNote}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-display text-xs font-semibold text-ink">
                          {res.remaining}/{res.max}
                        </span>
                        {res.used > 0 && (
                          <button
                            type="button"
                            onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, 0)}
                            className="rounded-sm p-0.5 text-ink-faded hover:text-forest hover:bg-forest/10"
                            title={`Restore all ${res.name}`}
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                        {backingCustomFeat && (
                          <button
                            type="button"
                            onClick={() => removeFeature(c.id, backingCustomFeat.id)}
                            className="rounded-sm p-0.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                            title={`Remove custom resource "${res.name}"`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    {res.isPool || res.max > 12 ? (
                      <div className="space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-ink/15 overflow-hidden">
                          <div
                            className="h-full bg-oxblood transition-all"
                            style={{ width: `${Math.round((res.remaining / Math.max(1, res.max)) * 100)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[0.65rem]">
                          <div className="flex items-center gap-1">
                            {res.max >= 10 && (
                              <button
                                type="button"
                                disabled={res.remaining <= 0}
                                onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.min(res.max, res.used + 5))}
                                className="rounded-sm border border-oxblood/40 px-1.5 py-0.5 text-oxblood-deep hover:bg-oxblood/10 disabled:opacity-40"
                              >
                                −5
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={res.remaining <= 0}
                              onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.min(res.max, res.used + 1))}
                              className="rounded-sm border border-oxblood/40 px-1.5 py-0.5 text-oxblood-deep hover:bg-oxblood/10 disabled:opacity-40"
                            >
                              −1
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={res.used <= 0}
                              onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.max(0, res.used - 1))}
                              className="rounded-sm border border-forest/40 px-1.5 py-0.5 text-forest hover:bg-forest/10 disabled:opacity-40"
                            >
                              +1
                            </button>
                            {res.max >= 10 && (
                              <button
                                type="button"
                                disabled={res.used <= 0}
                                onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.max(0, res.used - 5))}
                                className="rounded-sm border border-forest/40 px-1.5 py-0.5 text-forest hover:bg-forest/10 disabled:opacity-40"
                              >
                                +5
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <Pips
                          total={res.max}
                          used={res.used}
                          shape="square"
                          onChange={(u) => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, u)}
                        />
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={res.remaining <= 0}
                            onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.min(res.max, res.used + 1))}
                            className="rounded-sm border border-ink/30 px-1 text-[0.65rem] hover:bg-oxblood/10 disabled:opacity-40"
                            title={`Spend 1 ${res.name}`}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            disabled={res.used <= 0}
                            onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.max(0, res.used - 1))}
                            className="rounded-sm border border-ink/30 px-1 text-[0.65rem] hover:bg-forest/10 disabled:opacity-40"
                            title={`Restore 1 ${res.name}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
        );

      case 'custom-trackers':
        return (
        <section
          key={id}
          {...layout.getItemDragProps(col, 'custom-trackers')}
          className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                {sheetEditMode && (<span
                  onMouseDown={() => layout.armDrag('custom-trackers')}
                  className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                  title="Drag to move or reorder"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>)}
                <Dices className="h-3.5 w-3.5" /> Custom Stats &amp; Dice
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddingTracker((v) => !v)}
                  className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded hover:text-oxblood-deep flex items-center gap-0.5"
                  title="Add a custom stat (formula) or custom die (scales with level/features/items)"
                >
                  <Plus className="h-3 w-3" /> {addingTracker ? 'Cancel' : 'Add'}
                </button>
                <HidePanelButton label="Custom Stats & Dice" onHide={() => hidePanel('custom-trackers')} />
              </div>
            </div>
            <div className="ink-divider my-1.5" />

            {addingTracker && (
              <div className="mb-2 rounded-sm border border-ink/25 bg-parchment-light/90 p-2 space-y-1.5 text-xs">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTrackerKind('stat')}
                    className={cn(
                      'flex-1 rounded-sm border px-2 py-0.5 font-display text-[0.68rem]',
                      trackerKind === 'stat'
                        ? 'border-oxblood bg-oxblood text-primary-foreground'
                        : 'border-ink/30 bg-parchment text-ink-faded',
                    )}
                  >
                    Custom Stat
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrackerKind('dice')}
                    className={cn(
                      'flex-1 rounded-sm border px-2 py-0.5 font-display text-[0.68rem]',
                      trackerKind === 'dice'
                        ? 'border-oxblood bg-oxblood text-primary-foreground'
                        : 'border-ink/30 bg-parchment text-ink-faded',
                    )}
                  >
                    Custom Dice
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTrackerHelp((v) => !v)}
                    className={cn(
                      'rounded-sm border p-1 transition-colors shrink-0',
                      showTrackerHelp
                        ? 'border-oxblood bg-oxblood text-primary-foreground'
                        : 'border-ink/30 bg-parchment text-ink-faded hover:text-oxblood-deep',
                    )}
                    title="How Custom Stats & Dice work"
                    aria-label="How Custom Stats & Dice work"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                </div>
                {showTrackerHelp && (
                  <div className="rounded-sm border border-oxblood/30 bg-parchment p-2 text-[0.68rem] leading-snug text-ink space-y-1">
                    {trackerKind === 'stat' ? (
                      <>
                        <p className="font-display font-semibold text-oxblood-deep">Custom Stat Formulas</p>
                        <p>
                          Write a math formula using <code className="font-mono">LEVEL</code>, <code className="font-mono">HALF_LEVEL</code>, <code className="font-mono">HALF_LEVEL_UP</code>, <code className="font-mono">PB</code>, ability mods (<code className="font-mono">STR</code>–<code className="font-mono">CHA</code>), raw scores (<code className="font-mono">INT_SCORE</code>), or skills (<code className="font-mono">SKILL:insight</code>, <code className="font-mono">SKILL:sleight-of-hand</code>).
                        </p>
                        <p className="text-ink-faded">
                          Example: <code className="font-mono">INT + PB</code> or <code className="font-mono">HALF_LEVEL + SKILL:arcana</code>. Features and items can also add bonuses to it via <strong>Grants → Bonus → Custom Stat</strong>.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-display font-semibold text-oxblood-deep">Custom Dice &amp; Level Tiers</p>
                        <p>
                          <strong>Base</strong> is the starting die (e.g. <code className="font-mono">1d6</code>). <strong>Level tiers</strong> (optional) automatically upgrade the die at specific levels using <code className="font-mono">level:dice</code> pairs, e.g. <code className="font-mono">5:1d8, 11:2d8</code>.
                        </p>
                        <p className="text-ink-faded">
                          Leave Level tiers blank if the die only changes via features or items — use <strong>Grants → Dice Upgrade</strong> on any feature or item to step die size (<code className="font-mono">d6→d8</code>), add dice (<code className="font-mono">1d4→2d4</code>), or override it.
                        </p>
                      </>
                    )}
                  </div>
                )}
                <Input
                  value={trackerName}
                  onChange={(e) => setTrackerName(e.target.value)}
                  placeholder={trackerKind === 'stat' ? 'Name (e.g. Divination Rating)' : 'Name (e.g. Manipulation Dice)'}
                  className="h-7 text-xs bg-parchment"
                />
                {trackerKind === 'stat' ? (
                  <>
                    <div className="flex gap-1">
                      <Input
                        value={trackerFormula}
                        onChange={(e) => setTrackerFormula(e.target.value)}
                        placeholder="Formula: INT + PB, HALF_LEVEL + SKILL:insight"
                        className="h-7 flex-1 font-mono text-xs bg-parchment"
                      />
                      <select
                        value={trackerStyle}
                        onChange={(e) => setTrackerStyle(e.target.value as 'mod' | 'plain' | 'dc')}
                        className="h-7 rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                        title="Display format"
                      >
                        <option value="mod">+Mod</option>
                        <option value="plain">Number</option>
                        <option value="dc">DC</option>
                      </select>
                    </div>
                    <p className="text-[0.6rem] italic text-ink-faded">
                      Vars: LEVEL, HALF_LEVEL, HALF_LEVEL_UP, PB, STR..CHA, SKILL:arcana (etc.)
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex gap-1">
                      <Input
                        value={trackerBaseDice}
                        onChange={(e) => setTrackerBaseDice(e.target.value)}
                        placeholder="Base (e.g. 1d6)"
                        className="h-7 w-24 font-mono text-xs bg-parchment"
                      />
                      <Input
                        value={trackerTiersStr}
                        onChange={(e) => setTrackerTiersStr(e.target.value)}
                        placeholder="Level tiers (opt): 5:1d8, 11:2d8"
                        className="h-7 flex-1 font-mono text-xs bg-parchment"
                      />
                    </div>
                  </>
                )}
                <Input
                  value={trackerDesc}
                  onChange={(e) => setTrackerDesc(e.target.value)}
                  placeholder="Short note (optional)"
                  className="h-7 text-xs bg-parchment"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddCustomTracker}
                  disabled={!trackerName.trim()}
                  className="h-7 w-full bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display text-xs"
                >
                  Save {trackerKind === 'stat' ? 'Custom Stat' : 'Custom Dice'}
                </Button>
              </div>
            )}

            {d.customTrackers.length === 0 ? (
              <p className="text-[0.7rem] italic text-ink-faded">
                No custom stats or dice yet. Add homebrew stats (like Divination Rating) or scalable dice (like Manipulation Dice).
              </p>
            ) : (
              <div className="space-y-1.5">
                {d.customTrackers.map((t) => (
                  <div
                    key={t.id}
                    title={[t.description, ...t.breakdown].filter(Boolean).join(' · ')}
                    className="stat-block rounded-sm px-2 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-xs text-ink truncate">{t.name}</span>
                        <span
                          className={cn(
                            'rounded-sm border px-1 py-0.2 text-[0.55rem] uppercase font-display shrink-0',
                            t.kind === 'dice'
                              ? 'border-royal/40 bg-royal/10 text-royal'
                              : 'border-oxblood/35 bg-oxblood/10 text-oxblood-deep',
                          )}
                        >
                          {t.kind}
                        </span>
                      </div>
                      {t.breakdown.length > 0 && (
                        <div className="text-[0.6rem] text-ink-faded truncate">
                          {t.breakdown.join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={cn(
                          'font-display text-base leading-none',
                          t.kind === 'dice' ? 'text-royal' : 'text-oxblood-deep',
                        )}
                      >
                        {t.displayValue}
                      </span>
                      {t.source === 'character' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomTracker(t.id)}
                          className="rounded p-0.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                          title={`Remove ${t.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
        );

      case 'spell-slots':
        return (
          <section
            key={id}
            {...layout.getItemDragProps(col, 'spell-slots')}
            className={cn('parchment-panel rounded-md p-2.5 transition-all', dragCls)}
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                  {sheetEditMode && (<span
                    onMouseDown={() => layout.armDrag('spell-slots')}
                    className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                    title="Drag to move or reorder"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>)}
                  Spell Slots
                </h3>
                <HidePanelButton label="Spell Slots" onHide={() => hidePanel('spell-slots')} />
              </div>
              <div className="ink-divider my-1.5" />
              <div className="space-y-1">
                {d.spellSlots.map((max, i) => {
                  const lvl = i + 1;
                  const used = c.spellSlotsUsed[lvl] ?? 0;
                  return (
                    <div key={lvl} className="flex items-center gap-2">
                      <span className="w-8 text-xs font-display text-ink">L{lvl}</span>
                      <Pips total={max} used={used} shape="square" onChange={(u) => setSpellSlotUsed(c.id, lvl, u)} />
                    </div>
                  );
                })}
                {d.pactSlots && (
                  <div className="flex items-center gap-2">
                    <span className="w-8 text-xs font-display text-oxblood-deep">P{d.pactSlots.level}</span>
                    <Pips total={d.pactSlots.count} used={c.pactSlotsUsed ?? 0} shape="square" onChange={(u) => setPactSlotUsed(c.id, u)} />
                  </div>
                )}
              </div>
            </div>
          </section>
        );
    }
  };

  const COL_LABELS: Record<DashCol, string> = {
    left: 'Left column',
    center: 'Middle column',
    right: 'Right column',
  };

  const renderColumn = (col: DashCol) => {
    const ids = layout.columns[col];
    const hasVisible = ids.some(isPanelVisible);
    const isTargetCol = layout.crossDropTarget?.col === col;
    const dropLabel = layout.draggedId ? DASH_PANEL_LABELS[layout.draggedId] ?? 'panel' : 'panel';

    const dropSlot = (idx: number) =>
      isTargetCol && layout.crossDropTarget?.index === idx ? (
        <div
          key={`drop-${col}-${idx}`}
          className="rounded-md border-2 border-dashed border-oxblood bg-oxblood/10 px-3 py-4 text-center text-xs font-display text-oxblood-deep pointer-events-none"
        >
          Drop {dropLabel} here
        </div>
      ) : null;

    const nodes: React.ReactNode[] = [];
    for (let idx = 0; idx < ids.length; idx++) {
      const slot = dropSlot(idx);
      if (slot) nodes.push(slot);
      const id = ids[idx];
      if (isPanelVisible(id)) {
        nodes.push(renderPanel(col, id));
      }
    }
    const tailSlot = dropSlot(ids.length);
    if (tailSlot) nodes.push(tailSlot);

    const colOrderClass =
      col === 'center'
        ? 'order-1 lg:order-2'
        : col === 'left'
        ? 'order-2 lg:order-1'
        : 'order-3';

    return (
      <div
        className={cn(
          'flex flex-col gap-2 min-w-0',
          colOrderClass,
          layout.draggedId && !hasVisible && 'min-h-[80px]',
        )}
        {...layout.getColumnDragProps(col)}
      >
        {nodes}
        {layout.draggedId && !hasVisible && !isTargetCol && (
          <div className="rounded-md border-2 border-dashed border-ink/30 bg-parchment-light/60 px-3 py-6 text-center text-xs italic text-ink-faded pointer-events-none">
            Drop here to move to {COL_LABELS[col]}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
    <div
      className={cn(
        'grid gap-2 items-start',
        showLeftCol && showRightCol && 'lg:grid-cols-[260px_1fr_290px]',
        showLeftCol && !showRightCol && 'lg:grid-cols-[260px_1fr]',
        !showLeftCol && showRightCol && 'lg:grid-cols-[1fr_290px]',
      )}
    >
      {showLeftCol && renderColumn('left')}
      {renderColumn('center')}
      {showRightCol && renderColumn('right')}
    </div>
    <CompanionsPanel
      character={c}
      derived={d}
      spellAbility={companionSpellAbility}
    />
    <HiddenPanelsBar
      items={hiddenList
        .filter((id) => id in DASH_PANEL_LABELS)
        .map((id) => ({ id, label: DASH_PANEL_LABELS[id] }))}
      onUnhide={unhidePanel}
      onShowAll={showAll}
    />
    </div>
  );
};
