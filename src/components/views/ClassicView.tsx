import { useMemo, useRef, useState } from 'react';
import type { Character } from '@/lib/types';
import { ABILITY_KEYS, ABILITY_NAMES } from '@/lib/types';
import {
  abilityMod,
  findDerivedResource,
  formatMod,
  formatWeaponAoe,
  formatWeaponDamage,
  formatWeaponRange,
  formatWeaponSave,
  saveBonus,
  SKILLS,
  skillBonus,
  type Derived,
} from '@/lib/rules';
import { useAppStore, uid } from '@/lib/store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { buildMasonrySegments, mergeVisibleOrder, moveItemToTarget } from '@/lib/masonryLayout';
import { startTouchHoldDrag } from '@/lib/useSectionOrder';
import { Pips } from '@/components/Pips';
import { KeywordText } from '@/components/KeywordText';
import { WeaponAmmoCounter } from '@/components/WeaponAmmoControls';
import { WEAPON_MASTERIES } from '@/lib/srd';
import { FeaturesView } from '@/components/views/FeaturesView';
import { EquipmentView } from '@/components/views/EquipmentView';
import { GrimoireView } from '@/components/views/GrimoireView';
import { ActionEconomyView } from '@/components/views/ActionEconomyView';
import { CompanionsPanel } from '@/components/CompanionsPanel';
import { LockableTextarea } from '@/components/LockableTextarea';
import {
  ArrowDown,
  ArrowUp,
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Columns2,
  Eye,
  EyeOff,
  FlameKindling,
  GripVertical,
  Heart,
  Maximize2,
  Minus,
  NotebookPen,
  PawPrint,
  Plus,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Timer,
  Trash2,
  User,
  Wand2,
  X,
  Zap,
} from 'lucide-react';

interface Props {
  character: Character;
  derived: Derived;
}

type WidgetId =
  | 'identity'
  | 'vitals'
  | 'status'
  | 'resources'
  | 'attacks'
  | 'spell-slots'
  | 'abilities-saves-skills'
  | 'action-economy'
  | 'creatures'
  | 'grimoire'
  | 'equipment'
  | 'features'
  | 'notes';

interface WidgetMeta {
  id: WidgetId;
  label: string;
  shortLabel: string;
  icon: typeof Heart;
  defaultWidth: 'full' | 'half';
}

const ALL_WIDGETS: WidgetMeta[] = [
  { id: 'identity', label: 'Character Identity', shortLabel: 'Identity', icon: User, defaultWidth: 'full' },
  { id: 'vitals', label: 'Hit Points, Hit Dice & Combat Stats', shortLabel: 'HP & Vitals', icon: Heart, defaultWidth: 'half' },
  { id: 'resources', label: 'Special & Class Resources', shortLabel: 'Resources', icon: Zap, defaultWidth: 'half' },
  { id: 'attacks', label: 'Quick Attacks (Weapons)', shortLabel: 'Attacks', icon: Swords, defaultWidth: 'half' },
  { id: 'status', label: 'Concentration, Inspiration, Timers & Exhaustion', shortLabel: 'Status & Timers', icon: FlameKindling, defaultWidth: 'half' },
  { id: 'spell-slots', label: 'Spell Slots & Pact Magic', shortLabel: 'Spell Slots', icon: Wand2, defaultWidth: 'full' },
  { id: 'abilities-saves-skills', label: 'Abilities, Saving Throws, Defenses & Skills', shortLabel: 'Stats & Skills', icon: Shield, defaultWidth: 'full' },
  { id: 'action-economy', label: 'Action Economy (Actions / Bonus / Reactions / Free)', shortLabel: 'Action Economy', icon: Zap, defaultWidth: 'full' },
  { id: 'creatures', label: 'Creature Stat Blocks', shortLabel: 'Creatures', icon: PawPrint, defaultWidth: 'full' },
  { id: 'grimoire', label: 'Grimoire (Spells)', shortLabel: 'Grimoire', icon: BookOpen, defaultWidth: 'full' },
  { id: 'equipment', label: 'Equipment, Coins & Inventory', shortLabel: 'Equipment', icon: Backpack, defaultWidth: 'full' },
  { id: 'features', label: 'Features, Feats, Bonuses & Proficiencies', shortLabel: 'Features', icon: Sparkles, defaultWidth: 'full' },
  { id: 'notes', label: 'Character Notes', shortLabel: 'Notes', icon: NotebookPen, defaultWidth: 'full' },
];

const WIDGET_BY_ID = new Map<WidgetId, WidgetMeta>(ALL_WIDGETS.map((w) => [w.id, w]));
const DEFAULT_ORDER: WidgetId[] = ALL_WIDGETS.map((w) => w.id);

export const ClassicView = ({ character: c, derived: d }: Props) => {
  const update = useAppStore((s) => s.updateCharacter);
  const setHp = useAppStore((s) => s.setHp);
  const setAbility = useAppStore((s) => s.setAbility);
  const toggleSave = useAppStore((s) => s.toggleSaveProficiency);
  const setSkill = useAppStore((s) => s.setSkill);
  const setSpellSlotUsed = useAppStore((s) => s.setSpellSlotUsed);
  const setPactSlotUsed = useAppStore((s) => s.setPactSlotUsed);
  const setSpecialResourceUsed = useAppStore((s) => s.setSpecialResourceUsed);
  const addFeature = useAppStore((s) => s.addFeature);
  const removeFeature = useAppStore((s) => s.removeFeature);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const libraryClasses = useAppStore((s) => s.library.classes) ?? [];

  const [customizing, setCustomizing] = useState(false);
  const [draggedId, setDraggedId] = useState<WidgetId | null>(null);
  const [liveOrder, setLiveOrder] = useState<WidgetId[] | null>(null);

  // Local interactive states for Vitals / Timers / Resources
  const [hpDelta, setHpDelta] = useState('');
  const [newTimerName, setNewTimerName] = useState('');
  const [newTimerRounds, setNewTimerRounds] = useState('');
  const [addingRes, setAddingRes] = useState(false);
  const [newResName, setNewResName] = useState('');
  const [newResMax, setNewResMax] = useState('LEVEL');
  const [newResReset, setNewResReset] = useState<'short' | 'long'>('short');

  // Persisted layout state on character.uiPrefs.everythingLayout
  const layout = c.uiPrefs?.everythingLayout;

  const orderedIds = useMemo<WidgetId[]>(() => {
    const saved = (layout?.order ?? []).filter((id): id is WidgetId =>
      WIDGET_BY_ID.has(id as WidgetId),
    );
    const seen = new Set<WidgetId>(saved);
    const missing = DEFAULT_ORDER.filter((id) => !seen.has(id));
    return [...saved, ...missing];
  }, [layout?.order]);

  const hiddenSet = useMemo(
    () => new Set<WidgetId>((layout?.hidden ?? []) as WidgetId[]),
    [layout?.hidden],
  );
  const collapsedSet = useMemo(
    () => new Set<WidgetId>((layout?.collapsed ?? []) as WidgetId[]),
    [layout?.collapsed],
  );
  const widths = layout?.widths ?? {};

  const patchLayout = (
    patch: Partial<NonNullable<NonNullable<Character['uiPrefs']>['everythingLayout']>>,
  ) => {
    update(c.id, {
      uiPrefs: {
        ...(c.uiPrefs ?? {}),
        everythingLayout: {
          order: orderedIds,
          hidden: Array.from(hiddenSet),
          collapsed: Array.from(collapsedSet),
          widths,
          ...patch,
        },
      },
    });
  };

  const getWidth = (id: WidgetId): 'full' | 'half' =>
    widths[id] ?? WIDGET_BY_ID.get(id)?.defaultWidth ?? 'full';

  const toggleHidden = (id: WidgetId) => {
    const next = new Set(hiddenSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    patchLayout({ hidden: Array.from(next) });
  };

  const toggleCollapsed = (id: WidgetId) => {
    const next = new Set(collapsedSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    patchLayout({ collapsed: Array.from(next) });
  };

  const toggleWidth = (id: WidgetId) => {
    const cur = getWidth(id);
    patchLayout({ widths: { ...widths, [id]: cur === 'full' ? 'half' : 'full' } });
  };

  const moveWidget = (id: WidgetId, dir: -1 | 1) => {
    const visibleOrder = orderedIds.filter((w) => !hiddenSet.has(w));
    const visIdx = visibleOrder.indexOf(id);
    const targetVisIdx = visIdx + dir;
    if (visIdx < 0 || targetVisIdx < 0 || targetVisIdx >= visibleOrder.length) return;
    const swapTarget = visibleOrder[targetVisIdx];
    const next = [...orderedIds];
    const fromIdx = next.indexOf(id);
    const toIdx = next.indexOf(swapTarget);
    if (fromIdx < 0 || toIdx < 0) return;
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, id);
    patchLayout({ order: next });
  };

  const liveOrderRef = useRef<WidgetId[] | null>(null);
  liveOrderRef.current = liveOrder;

  const commitLiveOrder = () => {
    const order = liveOrderRef.current;
    if (order) {
      patchLayout({ order: mergeVisibleOrder(orderedIds, order, hiddenSet) });
    }
    liveOrderRef.current = null;
    setDraggedId(null);
    setLiveOrder(null);
  };

  const resetLayout = () => {
    patchLayout({
      order: DEFAULT_ORDER,
      hidden: [],
      collapsed: [],
      widths: {},
    });
  };

  const visibleIds = orderedIds.filter((id) => !hiddenSet.has(id));
  const hiddenIds = orderedIds.filter((id) => hiddenSet.has(id));

  // Helpers for Vitals, Timers, Resources
  const applyHpDelta = (sign: 1 | -1) => {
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

  const renderWidgetBody = (id: WidgetId) => {
    switch (id) {
      case 'identity':
        return (
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Character Name</label>
              <Input
                value={c.name}
                onChange={(e) => update(c.id, { name: e.target.value })}
                className="font-display text-xl h-8 py-0"
              />
            </div>
            <div>
              <label className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Class &amp; Level</label>
              <div className="flex gap-1.5">
                <select
                  value={c.classId}
                  onChange={(e) => update(c.id, { classId: e.target.value })}
                  className="flex-1 rounded-sm border border-ink/40 bg-parchment-light px-2 py-1 font-display text-sm h-8"
                >
                  {libraryClasses.map((cl) => (
                    <option key={cl.id} value={cl.id}>{cl.name}</option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={0}
                  max={20}
                  value={c.level}
                  onChange={(e) => {
                    const raw = parseInt(e.target.value, 10);
                    const lvl = Number.isNaN(raw) ? 0 : Math.max(0, Math.min(20, raw));
                    update(c.id, { level: lvl });
                  }}
                  className="w-12 font-display text-base h-8"
                />
              </div>
            </div>
            <div>
              <label className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Species</label>
              <Input value={c.species} onChange={(e) => update(c.id, { species: e.target.value })} className="h-8 text-sm" />
            </div>
            <div>
              <label className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Background</label>
              <Input value={c.background} onChange={(e) => update(c.id, { background: e.target.value })} className="h-8 text-sm" />
            </div>
            <div>
              <label className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Alignment</label>
              <Input value={c.alignment ?? ''} onChange={(e) => update(c.id, { alignment: e.target.value })} className="h-8 text-sm" />
            </div>
          </div>
        );

      case 'vitals':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Current HP</div>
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
                  />
                ) : (
                  <div className="font-display text-3xl leading-tight text-ink">{c.hpCurrent}</div>
                )}
              </div>
              <div>
                <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Max HP</div>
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
                    />
                    {c.hpMaxOverride !== undefined && (
                      <button
                        type="button"
                        onClick={() => update(c.id, { hpMaxOverride: undefined })}
                        className="text-[0.58rem] text-oxblood-deep hover:underline"
                      >
                        Reset auto
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="font-display text-3xl leading-tight text-ink">{d.hpMax}</div>
                )}
              </div>
              <div>
                <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">Temp HP</div>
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
            <div className="flex items-center gap-1.5">
              <Input
                type="number"
                placeholder="Amount"
                value={hpDelta}
                onChange={(e) => setHpDelta(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyHpDelta(-1)}
                className="h-8 text-sm"
              />
              <Button size="sm" onClick={() => applyHpDelta(-1)} variant="outline" className="h-8 border-oxblood text-oxblood-deep hover:bg-oxblood/10">
                Damage
              </Button>
              <Button size="sm" onClick={() => applyHpDelta(1)} className="h-8 bg-forest text-primary-foreground hover:bg-forest/80">
                Heal
              </Button>
            </div>
            <div>
              <div className="mb-0.5 flex items-center justify-between text-[0.65rem] uppercase tracking-wider text-ink-faded">
                <span className="flex items-center gap-1.5">
                  <span>Hit Dice</span>
                  <span className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1 py-0.2 font-mono font-semibold text-oxblood-deep normal-case">
                    d{d.hitDie}
                  </span>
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
            <div className="grid grid-cols-5 gap-1.5 border-t border-ink/15 pt-2 text-center">
              <div>
                <div className="text-[0.58rem] uppercase tracking-wider text-ink-faded">AC</div>
                <Input
                  type="number"
                  value={c.ac ?? 10}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    update(c.id, { ac: Number.isNaN(n) ? 10 : n });
                  }}
                  className="mx-auto h-7 w-12 px-1 text-center font-display text-base"
                />
                {d.effectiveAc !== (c.ac ?? 10) && (
                  <div className="text-[0.6rem] text-oxblood-deep" title="Includes Unarmored Defense or AC bonuses">
                    = {d.effectiveAc}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[0.58rem] uppercase tracking-wider text-ink-faded">Init</div>
                <div className="font-display text-xl text-ink">{formatMod(d.initiative - d.exhaustionPenalty)}</div>
              </div>
              <div>
                <div className="text-[0.58rem] uppercase tracking-wider text-ink-faded">Speed</div>
                {sheetEditMode ? (
                  <Input
                    type="number"
                    min={0}
                    step={5}
                    value={c.speed}
                    onChange={(e) => {
                      const n = parseInt(e.target.value, 10);
                      update(c.id, { speed: Math.max(0, Number.isNaN(n) ? 30 : n) });
                    }}
                    className="mx-auto h-7 w-14 px-1 text-center font-display text-sm bg-parchment-light border-oxblood/45"
                  />
                ) : (
                  <div className="font-display text-lg text-ink">
                    {d.effectiveSpeed - c.exhaustion * 5}
                    <span className="text-[0.65rem] text-ink-faded"> ft</span>
                  </div>
                )}
              </div>
              <div>
                <div className="text-[0.58rem] uppercase tracking-wider text-ink-faded">Pass. Perc.</div>
                <div className="font-display text-lg text-ink">{d.passivePerception - d.exhaustionPenalty}</div>
              </div>
              <div>
                <div className="text-[0.58rem] uppercase tracking-wider text-ink-faded">Prof.</div>
                <div className="font-display text-xl text-oxblood-deep">+{d.pb}</div>
              </div>
            </div>
            {c.hpCurrent === 0 && (
              <div className="border-t border-oxblood/30 pt-2 space-y-1">
                <div className="font-display text-xs uppercase tracking-wider text-oxblood-deep">Death Saves</div>
                <div className="flex items-center gap-2">
                  <span className="w-16 text-xs text-forest">Successes</span>
                  <Pips total={3} used={c.deathSaves.successes} onChange={(u) => update(c.id, { deathSaves: { ...c.deathSaves, successes: u } })} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 text-xs text-oxblood-deep">Failures</span>
                  <Pips total={3} used={c.deathSaves.failures} onChange={(u) => update(c.id, { deathSaves: { ...c.deathSaves, failures: u } })} />
                </div>
              </div>
            )}
          </div>
        );

      case 'resources':
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setAddingRes((v) => !v)}
                className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded hover:text-oxblood-deep flex items-center gap-0.5"
              >
                <Plus className="h-3 w-3" /> {addingRes ? 'Cancel' : 'Add Custom Resource'}
              </button>
            </div>
            {addingRes && (
              <div className="rounded-sm border border-ink/25 bg-parchment-light/80 p-2 space-y-1.5 text-xs">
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
              <p className="text-xs italic text-ink-faded">No tracked special resources yet.</p>
            ) : (
              <div className="space-y-2">
                {d.specialResources.map((res) => {
                  const backingCustomFeat =
                    res.kind === 'feature' && res.featureId
                      ? c.features.find((f) => f.id === res.featureId && f.source === 'custom' && !f.auto)
                      : undefined;
                  return (
                  <div key={res.id} className="stat-block rounded-sm p-2 space-y-1">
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
                          >
                            −
                          </button>
                          <button
                            type="button"
                            disabled={res.used <= 0}
                            onClick={() => setSpecialResourceUsed(c.id, { kind: res.kind, id: res.id }, Math.max(0, res.used - 1))}
                            className="rounded-sm border border-ink/30 px-1 text-[0.65rem] hover:bg-forest/10 disabled:opacity-40"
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
        );

      case 'attacks': {
        const weaponItems = c.inventory.filter((i) => i.weapon);
        if (weaponItems.length === 0) {
          return <p className="text-xs italic text-ink-faded">No weapons configured. Add weapons in Equipment.</p>;
        }
        return (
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
              if (isHeavy && d.combatBuffs.heavyWeaponMasteryBonus > 0) buffTags.push(`+${d.combatBuffs.heavyWeaponMasteryBonus} GWM`);
              if (!isRanged && !isTwoHanded && d.combatBuffs.duelingBonus > 0) buffTags.push(`+${d.combatBuffs.duelingBonus} Dueling`);
              if (isThrown && d.combatBuffs.thrownBonus > 0) buffTags.push(`+${d.combatBuffs.thrownBonus} Thrown`);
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
                          <span className="ml-1.5 text-oxblood-deep font-medium">· {aoeText}</span>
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
                          <span className="ml-1.5 text-oxblood-deep font-semibold">({buffTags.join(' · ')})</span>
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
                    <div className="mt-1.5">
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
                        className="rounded-sm border border-oxblood/45 bg-oxblood/10 px-2 py-0.5 text-[0.65rem] font-display font-semibold text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-40"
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
      }

      case 'status':
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={c.concentration.active}
                  onChange={(e) => update(c.id, { concentration: { ...c.concentration, active: e.target.checked } })}
                  className="h-3.5 w-3.5 accent-oxblood"
                />
                <span className="font-display text-oxblood-deep">Concentration</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={c.inspiration}
                  onChange={(e) => update(c.id, { inspiration: e.target.checked })}
                  className="h-4 w-4 accent-gold"
                />
                <span className="font-display text-oxblood-deep">Heroic Inspiration</span>
              </label>
            </div>
            {c.concentration.active && (
              <Input
                placeholder="Concentrating on spell..."
                value={c.concentration.spellName ?? ''}
                onChange={(e) => update(c.id, { concentration: { ...c.concentration, spellName: e.target.value } })}
                className="h-8 text-sm"
              />
            )}

            <div className="border-t border-ink/15 pt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display text-xs text-oxblood-deep flex items-center gap-1">
                  <Timer className="h-3.5 w-3.5" /> Round Timers
                </span>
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
              </div>
              {timers.length > 0 && (
                <ul className="space-y-1 mb-1.5">
                  {timers.map((t) => (
                    <li
                      key={t.id}
                      className={cn(
                        'stat-block flex items-center gap-1.5 rounded-sm p-1.5',
                        t.remaining === 0 && 'opacity-60',
                      )}
                    >
                      <span className="flex-1 truncate text-xs text-ink">{t.name}</span>
                      <button type="button" onClick={() => adjustTimer(t.id, -1)} className="rounded-sm border border-ink/30 p-0.5 hover:bg-secondary/40">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-[2ch] text-center font-display text-sm text-ink">{t.remaining}</span>
                      <button type="button" onClick={() => adjustTimer(t.id, 1)} className="rounded-sm border border-ink/30 p-0.5 hover:bg-secondary/40">
                        <Plus className="h-3 w-3" />
                      </button>
                      <button type="button" onClick={() => removeTimer(t.id)} className="rounded-sm border border-oxblood/40 p-0.5 text-oxblood-deep hover:bg-oxblood/10">
                        <X className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex items-center gap-1.5">
                <Input
                  placeholder="Effect"
                  value={newTimerName}
                  onChange={(e) => setNewTimerName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addTimer()}
                  className="h-7 flex-1 text-xs"
                />
                <Input
                  type="number"
                  placeholder="Rds"
                  value={newTimerRounds}
                  onChange={(e) => setNewTimerRounds(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addTimer()}
                  className="h-7 w-14 text-center text-xs"
                />
                <Button size="sm" onClick={addTimer} className="h-7 px-2 text-xs bg-forest text-primary-foreground hover:bg-forest/80">
                  Add
                </Button>
              </div>
            </div>

            <div className="border-t border-ink/15 pt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display text-xs text-oxblood-deep">Exhaustion</span>
                <span className="text-[0.65rem] italic text-ink-faded">
                  {c.exhaustion > 0 ? `−${d.exhaustionPenalty} D20 Tests, −${c.exhaustion * 5} ft` : 'None'}
                </span>
              </div>
              <Pips
                total={6}
                used={c.exhaustion}
                onChange={(u) => update(c.id, { exhaustion: u })}
                shape="square"
              />
            </div>
          </div>
        );

      case 'spell-slots':
        if (d.spellSlots.length === 0 && !d.pactSlots) {
          return <p className="text-xs italic text-ink-faded">No spell slots or pact slots at current level.</p>;
        }
        return (
          <div className="flex flex-wrap gap-x-6 gap-y-2">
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
        );

      case 'abilities-saves-skills':
        return (
          <div className="space-y-3">
            <div className="grid gap-3 lg:grid-cols-3">
              {/* Abilities */}
              <div className="space-y-1.5">
                <h4 className="font-display text-xs uppercase tracking-wider text-oxblood-deep">Abilities</h4>
                {ABILITY_KEYS.map((k) => {
                  const effScore = d.effectiveAbilities[k];
                  const mod = abilityMod(effScore);
                  const bonusDelta = effScore - c.abilities[k];
                  return (
                    <div key={k} className="stat-block flex items-center gap-2 rounded-sm p-1.5">
                      <div className="w-20">
                        <div className="text-[0.6rem] uppercase tracking-wider text-ink-faded">{ABILITY_NAMES[k]}</div>
                        <div className="font-display text-xl text-ink leading-none">{formatMod(mod)}</div>
                      </div>
                      <Input
                        type="number"
                        min={1}
                        max={30}
                        value={c.abilities[k]}
                        onChange={(e) => setAbility(c.id, k, Math.max(1, Math.min(30, parseInt(e.target.value || '10', 10))))}
                        className="w-16 h-8 text-center font-display text-base"
                      />
                      {bonusDelta !== 0 && (
                        <span className="text-xs font-semibold text-forest" title={`Effective ${effScore} (${c.abilities[k]} base ${formatMod(bonusDelta)})`}>
                          ={effScore}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Saves & Defenses */}
              <div className="space-y-2">
                <div className="space-y-1">
                  <h4 className="font-display text-xs uppercase tracking-wider text-oxblood-deep">Saving Throws</h4>
                  {ABILITY_KEYS.map((k) => {
                    const prof = d.effectiveProficientSaves.includes(k);
                    const bonus =
                      saveBonus(d.effectiveAbilities, k, prof, d.pb) +
                      (d.effectiveBonuses.saves?.[k] ?? 0) -
                      d.exhaustionPenalty;
                    return (
                      <label key={k} className="flex cursor-pointer items-center gap-2 rounded-sm p-0.5 hover:bg-secondary/40">
                        <button
                          type="button"
                          onClick={() => toggleSave(c.id, k)}
                          className={cn('h-3 w-3 rounded-full border-1.5 border-ink/70', prof && 'bg-oxblood border-oxblood')}
                          aria-label="Proficient"
                        />
                        <span className="font-display text-sm">{formatMod(bonus)}</span>
                        <span className="text-xs text-ink-faded">{ABILITY_NAMES[k]}</span>
                      </label>
                    );
                  })}
                </div>
                {(d.defenses.resistances.length > 0 ||
                  d.defenses.immunities.length > 0 ||
                  d.defenses.senses.length > 0) && (
                  <div className="border-t border-ink/15 pt-2 space-y-1 text-xs">
                    {d.defenses.resistances.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[0.62rem] uppercase font-display text-oxblood-deep">Resist:</span>
                        {d.defenses.resistances.map((r) => (
                          <span key={r.label} title={r.source} className="rounded-sm border border-oxblood/35 bg-oxblood/10 px-1 text-[0.65rem] text-oxblood-deep">
                            {r.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {d.defenses.immunities.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[0.62rem] uppercase font-display text-forest">Immune:</span>
                        {d.defenses.immunities.map((im) => (
                          <span key={im.label} title={im.source} className="rounded-sm border border-forest/40 bg-forest/15 px-1 text-[0.65rem] text-forest">
                            {im.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {d.defenses.senses.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[0.62rem] uppercase font-display text-ink-faded">Senses:</span>
                        {d.defenses.senses.map((sn) => (
                          <span key={sn.label} title={sn.source} className="rounded-sm border border-ink/30 bg-parchment-light px-1 text-[0.65rem] text-ink">
                            {sn.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Skills (grouped by ability) */}
              <div className="space-y-1.5">
                <h4 className="font-display text-xs uppercase tracking-wider text-oxblood-deep mb-1">Skills</h4>
                {ABILITY_KEYS.filter((ab) => SKILLS.some((s) => s.ability === ab)).map((ab) => {
                  const groupSkills = SKILLS.filter((s) => s.ability === ab);
                  return (
                    <div key={ab} className="space-y-0.5">
                      <div className="px-1 text-[0.6rem] font-display uppercase tracking-wider text-oxblood-deep/85 border-b border-ink/15 pb-0.5">
                        {ABILITY_NAMES[ab]}
                      </div>
                      {groupSkills.map((s) => {
                        const baseLvl = c.skills[s.id] ?? 'none';
                        const effLvl = d.effectiveSkills[s.id] ?? baseLvl;
                        const sources = d.skillSources[s.id] ?? [];
                        const bonus =
                          skillBonus(d.effectiveAbilities, effLvl, s.ability, d.pb) +
                          (d.effectiveBonuses.skills?.[s.id] ?? 0) -
                          d.exhaustionPenalty;
                        const next = baseLvl === 'none' ? 'prof' : baseLvl === 'prof' ? 'expert' : 'none';
                        return (
                          <button
                            key={s.id}
                            type="button"
                            className="flex w-full items-center gap-2 rounded-sm px-1 py-0.5 text-left even:bg-ink/[0.03] hover:bg-secondary/40"
                            onClick={() => setSkill(c.id, s.id, next)}
                            title={
                              sources.length > 0
                                ? `${effLvl === 'expert' ? 'Expertise' : 'Proficient'} (${sources.join(', ')}) · Click to cycle base: ${baseLvl} → ${next}`
                                : `${baseLvl} → ${next}`
                            }
                          >
                            <span
                              className={cn(
                                'inline-block h-2.5 w-2.5 rounded-full border-1.5 border-ink/70 shrink-0',
                                effLvl === 'prof' && 'bg-oxblood border-oxblood',
                                effLvl === 'expert' && 'bg-gold ring-1 ring-oxblood-deep',
                              )}
                            />
                            <span className="text-xs truncate">{s.name}</span>
                            <span className="flex-1 min-w-2 border-b border-dotted border-ink/20" />
                            <span className="font-display text-xs w-6 text-right shrink-0">{formatMod(bonus)}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'action-economy':
        return <ActionEconomyView character={c} derived={d} />;

      case 'creatures': {
        const cls = libraryClasses.find((cl) => cl.id === c.classId);
        const sub = cls?.subclasses?.find((sb) => sb.id === c.subclassId);
        const spellAbility: 'int' | 'wis' | 'cha' =
          cls?.primaryAbility.find((a): a is 'int' | 'wis' | 'cha' => a === 'int' || a === 'wis' || a === 'cha') ??
          (sub?.caster === 'third' ? 'int' : 'wis');
        return <CompanionsPanel character={c} derived={d} spellAbility={spellAbility} />;
      }

      case 'grimoire':
        return <GrimoireView character={c} derived={d} />;

      case 'equipment':
        return <EquipmentView character={c} derived={d} />;

      case 'features':
        return <FeaturesView character={c} derived={d} />;

      case 'notes':
        return (
          <LockableTextarea
            value={c.notes ?? ''}
            onChange={(e) => update(c.id, { notes: e.target.value })}
            className="w-full min-h-24 rounded-sm border border-ink/30 bg-parchment-light p-2 font-script text-sm"
            placeholder="Backstory, allies, trinkets, session notes..."
          />
        );
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Customization Bar */}
      <div className="parchment-panel rounded-md p-2.5">
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-ink-faded">
              <span className="font-display text-sm text-oxblood-deep">Everything</span>
              <span>
                — {visibleIds.length}/{ALL_WIDGETS.length} sections shown. Drag sections, resize half/full width, or hide what you don&apos;t need.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={customizing ? 'default' : 'outline'}
                onClick={() => setCustomizing((v) => !v)}
                className={cn(
                  'h-7 px-2.5 text-xs font-display',
                  customizing
                    ? 'bg-oxblood text-primary-foreground hover:bg-oxblood-deep'
                    : 'border-oxblood/50 text-oxblood-deep bg-parchment-light hover:bg-oxblood/10',
                )}
              >
                <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                {customizing ? 'Done Customizing' : 'Customize Layout'}
              </Button>
              {hiddenIds.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => patchLayout({ hidden: [] })}
                  className="h-7 px-2 text-xs border-ink/35 bg-parchment-light"
                >
                  <Eye className="mr-1 h-3 w-3" /> Show All ({hiddenIds.length} hidden)
                </Button>
              )}
              {customizing && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={resetLayout}
                  className="h-7 px-2 text-xs border-ink/35 bg-parchment-light"
                  title="Restore default section order, visibility, and widths"
                >
                  <RotateCcw className="mr-1 h-3 w-3" /> Reset Default
                </Button>
              )}
            </div>
          </div>

          {/* Widget Visibility Toggles (shown when customizing, or compact hidden pills when not) */}
          {customizing ? (
            <div className="border-t border-ink/15 pt-2 flex flex-wrap gap-1.5">
              {orderedIds.map((id) => {
                const meta = WIDGET_BY_ID.get(id)!;
                const Icon = meta.icon;
                const isHidden = hiddenSet.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleHidden(id)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-display transition-colors',
                      isHidden
                        ? 'border-dashed border-ink/30 bg-parchment text-ink-faded hover:text-ink'
                        : 'border-forest/50 bg-forest/15 text-forest font-semibold',
                    )}
                    title={isHidden ? `Show ${meta.label}` : `Hide ${meta.label}`}
                  >
                    {isHidden ? <EyeOff className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
                    <span>{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            hiddenIds.length > 0 && (
              <div className="border-t border-ink/15 pt-1.5 flex flex-wrap items-center gap-1 text-[0.68rem]">
                <span className="text-ink-faded font-display uppercase tracking-wider mr-1">Hidden:</span>
                {hiddenIds.map((id) => {
                  const meta = WIDGET_BY_ID.get(id)!;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleHidden(id)}
                      className="inline-flex items-center gap-1 rounded-sm border border-dashed border-ink/35 bg-parchment px-1.5 py-0.2 text-ink-faded hover:text-oxblood-deep hover:border-oxblood/50"
                      title={`Restore ${meta.label}`}
                    >
                      <Plus className="h-2.5 w-2.5" /> {meta.shortLabel}
                    </button>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>

      {/* Customizable Masonry Layout of All Sections (Zero Row Gaps + Live Drag Preview) */}
      {visibleIds.length === 0 ? (
        <div className="parchment-panel rounded-md p-8 text-center space-y-2">
          <p className="text-sm italic text-ink-faded">All sections are hidden.</p>
          <Button size="sm" onClick={() => patchLayout({ hidden: [] })} className="bg-oxblood text-primary-foreground">
            Show All Sections
          </Button>
        </div>
      ) : (
        (() => {
          const displayIds = liveOrder ?? visibleIds;
          const segments = buildMasonrySegments(displayIds, getWidth);

          const renderWidgetCard = (id: WidgetId) => {
            const meta = WIDGET_BY_ID.get(id)!;
            const Icon = meta.icon;
            const isCollapsed = collapsedSet.has(id);
            const width = getWidth(id);
            const idx = displayIds.indexOf(id);
            const isDragging = draggedId === id;

            const canDrag = sheetEditMode && customizing;
            return (
              <section
                key={id}
                data-dnd-classic={id}
                draggable={canDrag}
                onDragStart={(e) => {
                  if (!canDrag) return;
                  setDraggedId(id);
                  liveOrderRef.current = visibleIds;
                  setLiveOrder(visibleIds);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', id);
                }}
                onDragEnter={(e) => {
                  if (!canDrag || !draggedId || draggedId === id) return;
                  e.preventDefault();
                  setLiveOrder((cur) => {
                    const next = moveItemToTarget(cur ?? visibleIds, draggedId, id);
                    liveOrderRef.current = next;
                    return next;
                  });
                }}
                onDragOver={(e) => {
                  if (!canDrag || !draggedId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(e) => {
                  if (!canDrag) return;
                  e.preventDefault();
                  commitLiveOrder();
                }}
                onDragEnd={() => {
                  liveOrderRef.current = null;
                  setDraggedId(null);
                  setLiveOrder(null);
                }}
                onTouchStart={(e) => {
                  if (!canDrag) return;
                  startTouchHoldDrag(e, {
                    onActivate: () => {
                      setDraggedId(id);
                      liveOrderRef.current = visibleIds;
                      setLiveOrder(visibleIds);
                    },
                    onMove: (clientX, clientY) => {
                      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
                      const targetId = el?.closest('[data-dnd-classic]')?.getAttribute('data-dnd-classic') as WidgetId | null;
                      if (targetId && targetId !== id) {
                        setLiveOrder((cur) => {
                          const next = moveItemToTarget(cur ?? visibleIds, id, targetId);
                          liveOrderRef.current = next;
                          return next;
                        });
                      }
                    },
                    onEnd: () => commitLiveOrder(),
                  });
                }}
                className={cn(
                  'parchment-panel rounded-md p-3 transition-all',
                  isDragging &&
                    'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
                )}
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {canDrag && (
                        <span
                          className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep"
                          title="Drag to reorder"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleCollapsed(id)}
                        className="flex items-center gap-1.5 text-left font-display text-sm text-oxblood-deep hover:opacity-80 select-none"
                        title={isCollapsed ? `Expand ${meta.label}` : `Collapse ${meta.label}`}
                      >
                        {isCollapsed ? (
                          <ChevronRight className="h-4 w-4 text-ink-faded shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-ink-faded shrink-0" />
                        )}
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{meta.label}</span>
                      </button>
                      {isDragging && (
                        <span className="rounded-sm bg-oxblood px-1.5 py-0.5 text-[0.6rem] font-display uppercase tracking-wider text-primary-foreground">
                          Drop here
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {customizing && (
                        <>
                          <button
                            type="button"
                            disabled={idx <= 0}
                            onClick={() => moveWidget(id, -1)}
                            className="rounded-sm border border-ink/30 bg-parchment-light p-1 text-ink-faded hover:text-ink hover:bg-secondary disabled:opacity-35"
                            title="Move up"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx < 0 || idx === displayIds.length - 1}
                            onClick={() => moveWidget(id, 1)}
                            className="rounded-sm border border-ink/30 bg-parchment-light p-1 text-ink-faded hover:text-ink hover:bg-secondary disabled:opacity-35"
                            title="Move down"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWidth(id)}
                            className="inline-flex items-center gap-1 rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-[0.65rem] font-display text-ink-faded hover:text-ink hover:bg-secondary"
                            title={width === 'full' ? 'Switch to Half Width (2 columns)' : 'Switch to Full Width'}
                          >
                            {width === 'full' ? (
                              <>
                                <Columns2 className="h-3 w-3" /> Half
                              </>
                            ) : (
                              <>
                                <Maximize2 className="h-3 w-3" /> Full
                              </>
                            )}
                          </button>
                        </>
                      )}
                      {(sheetEditMode || customizing) && (
                        <button
                          type="button"
                          onClick={() => toggleHidden(id)}
                          className="rounded-sm border border-ink/25 bg-parchment-light p-1 text-ink-faded hover:text-oxblood-deep hover:border-oxblood/40"
                          title={`Hide ${meta.label}`}
                        >
                          <EyeOff className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {!isCollapsed && (
                    <>
                      <div className="ink-divider my-2" />
                      {renderWidgetBody(id)}
                    </>
                  )}
                </div>
              </section>
            );
          };

          return (
            <div
              className="space-y-3"
              onDragOver={(e) => {
                if (customizing && draggedId) e.preventDefault();
              }}
              onDrop={(e) => {
                if (customizing && draggedId) {
                  e.preventDefault();
                  commitLiveOrder();
                }
              }}
            >
              {segments.map((seg, sIdx) =>
                seg.kind === 'full' ? (
                  <div key={seg.id}>{renderWidgetCard(seg.id)}</div>
                ) : (
                  <div key={`pair-${sIdx}`} className="grid gap-3 lg:grid-cols-2 items-start">
                    <div className="space-y-3">{seg.left.map(renderWidgetCard)}</div>
                    <div className="space-y-3">{seg.right.map(renderWidgetCard)}</div>
                  </div>
                ),
              )}
            </div>
          );
        })()
      )}
    </div>
  );
};
