import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Dices,
  HelpCircle,
  X,
  RotateCcw,
  Trash2,
  Sparkles,
  Swords,
  Bookmark,
  Search,
  PanelRightOpen,
  PanelRightClose,
  Plus,
  Eraser,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import {
  abilityMod,
  deriveCharacter,
  formatMod,
  SKILLS,
  weaponDamageBonus,
} from '@/lib/rules';
import { ABILITY_KEYS, ABILITY_NAMES } from '@/lib/types';
import {
  ROLL_SYNTAX_HELP,
  useRollEngineStore,
  WILD_MAGIC_SURGE_2024,
  type RollContext,
  type RollResult,
} from '@/lib/rollEngine';
import { cn } from '@/lib/utils';

const DIE_SIZES = [4, 6, 8, 10, 12, 20, 100] as const;

const QUICK_COMMANDS = [
  { token: '+', label: '+', tip: 'Add / join groups into a combined total (+)' },
  { token: '-', label: '−', tip: 'Subtract value or group (-)' },
  { token: '/adv', label: 'Adv', tip: 'Advantage: roll 2d20 and keep the highest (/adv)' },
  { token: '/dis', label: 'Dis', tip: 'Disadvantage: roll 2d20 and keep the lowest (/dis)' },
  { token: '/crit', label: 'Crit', tip: 'Critical Hit: apply 2×Dice or Max+Roll rule to non-d20 dice (/crit)' },
  { token: '/half', label: 'Half', tip: 'Halve the group total, rounded down — saves & Resistance (/half)' },
  { token: '/max', label: 'Max', tip: 'Maximize every die in the group to its highest face (/max)' },
  { token: '/kh3', label: 'Keep High', tip: 'Keep highest N dice — change 3 to any number (/khN)' },
  { token: '/kl1', label: 'Keep Low', tip: 'Keep lowest N dice — change 1 to any number (/klN)' },
  { token: '/dh1', label: 'Drop High', tip: 'Drop highest N dice — change 1 to any number (/dhN)' },
  { token: '/dl1', label: 'Drop Low', tip: 'Drop lowest N dice — change 1 to any number (/dlN)' },
  { token: '/r1', label: 'Reroll 1s', tip: 'Reroll until above threshold — e.g. /r1 or /r<=2 (Halfling Luck)' },
  { token: '/ro<=2', label: 'Reroll ≤2 (1×)', tip: 'Reroll once on N or <=N — e.g. /ro<=2 (Great Weapon Fighting)' },
  { token: '/min10', label: 'Min 10', tip: 'Floor each die to at least N — e.g. /min10 (Reliable Talent / Dragon Form)' },
  { token: '/!', label: 'Explode', tip: 'Exploding dice: rolling the max face adds another die (/!)' },
] as const;

const CHAR_VAR_TOKENS = [
  { token: '/pb', label: 'PB', tip: 'Proficiency Bonus (/pb)' },
  { token: '/lvl', label: 'Level', tip: 'Character Level (/lvl)' },
  { token: '/str', label: 'STR', tip: 'Strength modifier (/str)' },
  { token: '/dex', label: 'DEX', tip: 'Dexterity modifier (/dex)' },
  { token: '/con', label: 'CON', tip: 'Constitution modifier (/con)' },
  { token: '/int', label: 'INT', tip: 'Intelligence modifier (/int)' },
  { token: '/wis', label: 'WIS', tip: 'Wisdom modifier (/wis)' },
  { token: '/cha', label: 'CHA', tip: 'Charisma modifier (/cha)' },
  { token: '/init', label: 'Init', tip: 'Initiative modifier (/init)' },
  { token: '/ac', label: 'AC', tip: 'Effective Armor Class (/ac)' },
  { token: '/hd', label: 'Hit Die', tip: 'Class Hit Die sides — e.g. 1d/hd (/hd)' },
  { token: '/spell_atk', label: 'Spell Atk', tip: 'Spell Attack bonus (/spell_atk)' },
  { token: '/spell_dc', label: 'Spell DC', tip: 'Spell Save DC (/spell_dc)' },
] as const;

const QUICK_TITLES = [
  'to hit',
  'slashing',
  'piercing',
  'bludgeoning',
  'fire',
  'cold',
  'lightning',
  'radiant',
  'necrotic',
  'psychic',
  'poison',
  'acid',
  'thunder',
  'force',
  'healing',
  'temp hp',
] as const;

export const RollEngineTrigger = ({ compact = false }: { compact?: boolean }) => {
  const isOpen = useRollEngineStore((s) => s.isOpen);
  const toggle = useRollEngineStore((s) => s.toggle);
  const lastRoll = useRollEngineStore((s) => s.history[0]);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle Roll Engine"
      aria-pressed={isOpen}
      title={lastRoll ? `Roll Engine (Last roll: ${lastRoll.headlineTotal})` : 'Open Roll Engine'}
      className={cn(
        'relative inline-flex items-center justify-center rounded-sm border-2 transition-colors select-none shadow-sm shrink-0',
        compact ? 'h-9 w-9' : 'h-9 w-9',
        isOpen
          ? 'border-oxblood bg-oxblood text-primary-foreground ring-2 ring-oxblood/30'
          : 'border-oxblood/45 bg-parchment-light text-oxblood-deep hover:border-oxblood hover:bg-oxblood/10',
      )}
    >
      <Dices className="h-5 w-5 shrink-0" />
    </button>
  );
};

/** Large, clear stage rendering for a RollResult (separate titled lines + joined totals) */
const RollStageResult = ({
  res,
  allowSingleDieReroll = false,
  onRerollDie,
  onRerollAll,
}: {
  res: RollResult;
  allowSingleDieReroll?: boolean;
  onRerollDie?: (groupIdx: number, termIdx: number, dieIdx: number) => void;
  onRerollAll?: () => void;
}) => {
  // Map group index -> total cluster if this group is the LAST group in a + joined cluster
  const totalAfterGroup = new Map<number, number>();
  for (const cluster of res.totals) {
    const lastIdx = cluster.groupIndices[cluster.groupIndices.length - 1];
    totalAfterGroup.set(lastIdx, cluster.total);
  }

  return (
    <div
      className={cn(
        'rounded-md border-2 p-4 sm:p-5 space-y-4 transition-colors shadow-sm',
        res.nat20
          ? 'border-amber-600/70 bg-amber-50/90'
          : res.nat1
          ? 'border-destructive/50 bg-destructive/5'
          : 'border-ink/25 bg-parchment-light',
      )}
    >
      {/* Top Meta Line */}
      <div className="flex items-center justify-between gap-2 border-b border-ink/15 pb-2">
        <div className="min-w-0">
          {res.label && (
            <div className="font-display text-xs uppercase tracking-wider font-bold text-oxblood-deep">
              {res.label}
            </div>
          )}
          <div className="font-mono text-xs text-ink-faded truncate" title={res.expression}>
            {res.expression}
          </div>
        </div>
        {onRerollAll && (
          <button
            type="button"
            onClick={onRerollAll}
            title="Re-roll"
            className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment px-2 py-1 text-xs font-display text-ink hover:bg-secondary shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Re-roll</span>
          </button>
        )}
      </div>

      {/* Grouped Lines: e.g. "15 radi" / "6 bludgeoning" / "21 total" */}
      <div className="space-y-3">
        {res.groups.map((grp, gIdx) => {
          const clusterTotal = totalAfterGroup.get(gIdx);
          return (
            <div key={grp.id} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span
                  className={cn(
                    'font-display text-4xl sm:text-5xl font-bold leading-none tabular-nums',
                    grp.nat20
                      ? 'text-amber-800'
                      : grp.nat1
                      ? 'text-destructive'
                      : 'text-oxblood-deep',
                  )}
                >
                  {grp.subtotal}
                </span>
                {grp.title && (
                  <span className="font-display text-xl sm:text-2xl font-semibold text-ink">
                    {grp.title}
                  </span>
                )}
                {grp.advMode !== 'normal' && (
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[0.65rem] font-display uppercase font-bold',
                      grp.advMode === 'adv'
                        ? 'bg-forest/15 text-forest border border-forest/30'
                        : 'bg-destructive/15 text-destructive border border-destructive/30',
                    )}
                  >
                    {grp.advMode === 'adv' ? 'Adv' : 'Dis'}
                  </span>
                )}
                {grp.isCrit && (
                  <span className="rounded bg-amber-500/20 border border-amber-600/40 px-1.5 py-0.5 text-[0.65rem] font-display uppercase font-bold text-amber-900">
                    Crit
                  </span>
                )}
                {grp.isHalf && (
                  <span className="rounded bg-ink/10 border border-ink/25 px-1.5 py-0.5 text-[0.65rem] font-display uppercase font-bold text-ink">
                    Half
                  </span>
                )}
                {grp.isMax && (
                  <span className="rounded bg-royal/15 border border-royal/35 px-1.5 py-0.5 text-[0.65rem] font-display uppercase font-bold text-royal">
                    Max
                  </span>
                )}
                {grp.nat20 && (
                  <span className="rounded bg-amber-500 text-white px-2 py-0.5 text-xs font-display uppercase font-bold">
                    Nat 20!
                  </span>
                )}
                {grp.nat1 && (
                  <span className="rounded bg-destructive text-white px-2 py-0.5 text-xs font-display uppercase font-bold">
                    Nat 1
                  </span>
                )}
              </div>

              {/* Die chips breakdown */}
              <div className="flex flex-wrap items-center gap-1 text-xs">
                {grp.terms.map((t, tIdx) => (
                  <span key={tIdx} className="inline-flex flex-wrap items-center gap-1">
                    {tIdx > 0 && (
                      <span className="font-mono font-bold text-ink-faded">
                        {t.sign < 0 ? '−' : '+'}
                      </span>
                    )}
                    {tIdx === 0 && t.sign < 0 && (
                      <span className="font-mono font-bold text-ink-faded">−</span>
                    )}
                    {t.kind === 'dice' && t.rolls ? (
                      <span className="inline-flex flex-wrap items-center gap-0.5 rounded bg-parchment px-1.5 py-0.5 border border-ink/15">
                        <span className="text-[0.66rem] font-mono text-ink-faded mr-0.5">
                          {t.count}d{t.sides}:
                        </span>
                        {t.rolls.map((r, dIdx) => {
                          const isMax = t.sides && r.value === t.sides;
                          const isMin = r.value === 1;
                          return (
                            <button
                              key={dIdx}
                              type="button"
                              disabled={!allowSingleDieReroll}
                              onClick={() => allowSingleDieReroll && onRerollDie?.(gIdx, tIdx, dIdx)}
                              title={
                                allowSingleDieReroll
                                  ? `d${t.sides} rolled ${r.value}${
                                      r.originalValue !== undefined ? ` (was ${r.originalValue})` : ''
                                    } — click to reroll this die`
                                  : `d${t.sides}: ${r.value}`
                              }
                              className={cn(
                                'inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1 rounded-sm font-mono text-xs font-bold border transition-all',
                                !r.kept
                                  ? 'line-through opacity-40 border-ink/20 bg-parchment-dark/40 text-ink-faded'
                                  : isMax
                                  ? 'border-amber-600/60 bg-amber-100 text-amber-900'
                                  : isMin
                                  ? 'border-destructive/50 bg-destructive/10 text-destructive'
                                  : 'border-ink/25 bg-parchment-light text-ink',
                                allowSingleDieReroll && 'hover:ring-1 hover:ring-oxblood cursor-pointer',
                                !allowSingleDieReroll && 'cursor-default',
                              )}
                            >
                              {r.value}
                              {r.rerolled && <span className="ml-0.5 text-[0.58rem] opacity-70">↻</span>}
                              {r.exploded && <span className="ml-0.5 text-[0.58rem] text-amber-700">!</span>}
                            </button>
                          );
                        })}
                        {t.critBonus ? (
                          <span className="ml-1 font-mono text-[0.68rem] font-semibold text-amber-800">
                            +{t.critBonus} max
                          </span>
                        ) : null}
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-ink font-semibold px-1">
                        {t.flatValue}
                      </span>
                    )}
                  </span>
                ))}
              </div>

              {/* Joined Total Row (ONLY when 2+ groups were explicitly joined with + / -) */}
              {clusterTotal !== undefined && (
                <div className="pt-2 mt-2 border-t-2 border-oxblood/30 flex items-baseline gap-2.5">
                  <span className="font-display text-4xl sm:text-5xl font-bold leading-none tabular-nums text-ink">
                    {clusterTotal}
                  </span>
                  <span className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-oxblood-deep">
                    total
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Wild Magic / Rollable Table Outcome */}
      {res.tableOutcome && (
        <div className="rounded-sm border-2 border-royal/40 bg-royal/5 p-3 text-sm text-ink space-y-1">
          <div className="font-display text-xs uppercase tracking-wider text-royal font-bold">
            {res.tableOutcome.tableName} · Roll {res.tableOutcome.range}
          </div>
          <p className="leading-relaxed">{res.tableOutcome.text}</p>
        </div>
      )}

      {allowSingleDieReroll && res.groups.some((g) => g.terms.some((t) => t.kind === 'dice')) && (
        <div className="text-[0.68rem] italic text-ink-faded">
          Tip: Click any individual die chip above to reroll just that die.
        </div>
      )}
    </div>
  );
};

export const RollEngineFloating = () => {
  const isOpen = useRollEngineStore((s) => s.isOpen);
  const close = useRollEngineStore((s) => s.close);
  const critStyle = useRollEngineStore((s) => s.critStyle);
  const setCritStyle = useRollEngineStore((s) => s.setCritStyle);
  const history = useRollEngineStore((s) => s.history);
  const roll = useRollEngineStore((s) => s.roll);
  const rollWildMagic = useRollEngineStore((s) => s.rollWildMagic);
  const rerollEntry = useRollEngineStore((s) => s.rerollEntry);
  const rerollSingleDie = useRollEngineStore((s) => s.rerollSingleDie);
  const clearHistory = useRollEngineStore((s) => s.clearHistory);
  const macrosByOwner = useRollEngineStore((s) => s.macrosByOwner);
  const addMacro = useRollEngineStore((s) => s.addMacro);
  const removeMacro = useRollEngineStore((s) => s.removeMacro);

  // Detect active character from URL (/character/:id)
  const location = useLocation();
  const charIdMatch = location.pathname.match(/^\/character\/([^/]+)/);
  const activeCharId = charIdMatch ? decodeURIComponent(charIdMatch[1]) : undefined;
  const character = useAppStore((s) => (activeCharId ? s.characters[activeCharId] : undefined));
  const library = useAppStore((s) => s.library);

  const cls = useMemo(
    () => (character ? library.classes.find((c) => c.id === character.classId) : undefined),
    [character, library.classes],
  );
  const spellAbility = useMemo(() => {
    if (!cls) return undefined;
    const sub = cls.subclasses?.find((s) => s.id === character?.subclassId);
    const effectiveCaster = sub?.caster && sub.caster !== 'none' ? sub.caster : cls.caster;
    if (effectiveCaster === 'none') return undefined;
    const mental = cls.primaryAbility.find((a) => a === 'int' || a === 'wis' || a === 'cha');
    return mental ?? 'int';
  }, [cls, character?.subclassId]);
  const derived = useMemo(
    () => (character ? deriveCharacter(character, cls, library) : undefined),
    [character, cls, library],
  );
  const rollCtx = useMemo<RollContext | undefined>(
    () => (character && derived ? { character, derived, spellAbility } : undefined),
    [character, derived, spellAbility],
  );

  // Local UI state
  const [expression, setExpression] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSyntaxHelp, setShowSyntaxHelp] = useState(false);
  const [rightOpen, setRightOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [rightTab, setRightTab] = useState<'custom' | 'character' | 'tables'>('character');
  const [savingMacro, setSavingMacro] = useState(false);
  const [macroName, setMacroName] = useState('');
  const [quickFilter, setQuickFilter] = useState('');
  const [tableFilter, setTableFilter] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close]);

  // Default right tab to 'custom' if no character is open
  useEffect(() => {
    if (!character && rightTab === 'character') {
      setRightTab('custom');
    }
  }, [character, rightTab]);

  if (!isOpen) return null;

  const ownerKey = character?.id ?? 'global';
  const macros = macrosByOwner[ownerKey] ?? [];
  const latestRoll = history[0];
  const pastRolls = history.slice(1);

  const handleRoll = (exprOverride?: string, labelOverride?: string) => {
    const targetExpr = exprOverride ?? expression;
    const res = roll(targetExpr, { label: labelOverride, ctx: rollCtx });
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setErrorMsg(null);
    }
  };

  const appendToken = (token: string) => {
    setErrorMsg(null);
    setExpression((prev) => {
      const clean = prev.trimEnd();
      if (!clean) return token;
      return `${clean} ${token}`;
    });
    inputRef.current?.focus();
  };

  const appendDie = (sides: number) => {
    setErrorMsg(null);
    setExpression((prev) => {
      const clean = prev.trimEnd();
      if (!clean) return `1d${sides}`;
      // If the expression currently ends with Nd{sides}, increment N!
      const endMatch = clean.match(new RegExp(`(^|\\s)(\\d*)d${sides}$`, 'i'));
      if (endMatch) {
        const curCount = endMatch[2] ? parseInt(endMatch[2], 10) : 1;
        return clean.replace(new RegExp(`(^|\\s)(\\d*)d${sides}$`, 'i'), `$1${curCount + 1}d${sides}`);
      }
      return `${clean} 1d${sides}`;
    });
    inputRef.current?.focus();
  };

  const equippedWeapons = (character?.inventory ?? []).filter((it) => it.weapon && it.equipped);
  const filteredSkills = SKILLS.filter(
    (sk) => !quickFilter.trim() || sk.name.toLowerCase().includes(quickFilter.trim().toLowerCase()),
  );
  const filteredWildMagic = WILD_MAGIC_SURGE_2024.filter(
    (e) =>
      !tableFilter.trim() ||
      e.text.toLowerCase().includes(tableFilter.trim().toLowerCase()) ||
      e.range.includes(tableFilter.trim()),
  );
  const latestWildMagicRoll =
    latestRoll?.tableOutcome?.tableName.includes('Wild Magic') ? latestRoll.headlineTotal : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      onClick={close}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[92vh] sm:h-[86vh] flex flex-col rounded-lg border-2 border-oxblood/60 bg-parchment shadow-2xl overflow-hidden"
      >
        {/* TOP HEADER */}
        <div className="flex items-center justify-between gap-2 border-b border-ink/20 bg-parchment-dark/40 px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Dices className="h-5 w-5 text-oxblood-deep shrink-0" />
            <span className="font-display text-base sm:text-lg font-bold text-ink">Roll Engine</span>
            {character && (
              <span className="truncate rounded bg-oxblood/10 border border-oxblood/25 px-2 py-0.5 text-xs font-display text-oxblood-deep">
                {character.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCritStyle(critStyle === 'double-dice' ? 'max-plus-roll' : 'double-dice')}
              title="Toggle Crit rule for /crit"
              className="rounded-sm border border-ink/25 bg-parchment-light px-2 py-1 text-xs font-display text-ink-faded hover:text-ink hover:bg-secondary"
            >
              /crit: {critStyle === 'double-dice' ? '2×Dice' : 'Max+Roll'}
            </button>
            <button
              type="button"
              onClick={() => setShowSyntaxHelp((v) => !v)}
              aria-label="Expression Syntax Help"
              aria-expanded={showSyntaxHelp}
              title="Show all /commands & expression syntax"
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-sm border transition-colors',
                showSyntaxHelp
                  ? 'border-oxblood bg-oxblood text-primary-foreground'
                  : 'border-ink/25 bg-parchment-light text-ink-faded hover:text-ink hover:bg-secondary',
              )}
            >
              <HelpCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setRightOpen((v) => !v)}
              title={rightOpen ? 'Collapse Rolls & Tables sidebar' : 'Expand Rolls & Tables sidebar'}
              className={cn(
                'inline-flex items-center gap-1 h-8 px-2 rounded-sm border text-xs font-display transition-colors',
                rightOpen
                  ? 'border-oxblood/45 bg-oxblood/10 text-oxblood-deep'
                  : 'border-ink/25 bg-parchment-light text-ink-faded hover:text-ink',
              )}
            >
              {rightOpen ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Rolls &amp; Tables</span>
            </button>
            <button
              type="button"
              onClick={close}
              aria-label="Close Roll Engine"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-faded hover:bg-secondary hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* COLLAPSIBLE ? SYNTAX REFERENCE */}
        {showSyntaxHelp && (
          <div className="border-b border-ink/25 bg-parchment-light px-4 py-3 max-h-60 overflow-y-auto shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-oxblood-deep">
                Expression Syntax &amp; /Commands — Plain words are freeform titles!
              </span>
              <span className="text-xs italic text-ink-faded">Click any example to load it</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {(['Groups & Titles', 'Slash Commands', 'Character Variables'] as const).map((cat) => (
                <div key={cat} className="space-y-1.5">
                  <div className="text-[0.68rem] font-display uppercase tracking-wider text-ink-faded font-bold">
                    {cat}
                  </div>
                  {ROLL_SYNTAX_HELP.filter((item) => item.category === cat).map((item) => (
                    <div
                      key={item.syntax}
                      className="rounded-sm border border-ink/15 bg-parchment/80 p-2 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <code className="font-mono text-xs font-bold text-oxblood-deep">{item.syntax}</code>
                        <button
                          type="button"
                          onClick={() => {
                            setExpression(item.example);
                            setShowSyntaxHelp(false);
                            setErrorMsg(null);
                            inputRef.current?.focus();
                          }}
                          className="rounded-sm border border-oxblood/30 bg-parchment-light px-1.5 py-0.5 font-mono text-[0.66rem] text-ink hover:bg-oxblood/10 truncate max-w-[180px]"
                          title={`Load "${item.example}"`}
                        >
                          {item.example}
                        </button>
                      </div>
                      <p className="text-[0.68rem] text-ink-faded leading-snug">{item.description}</p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MAIN 3-COLUMN WORKSPACE: [Left: Dice/Commands/Modifiers/Titles] | [Center: Commands Input / Outputs] | [Right: Custom/Sheet/Tables] */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* LEFT FULL-HEIGHT COLUMN: Dice, /Commands, Modifiers, and Freeform Titles */}
          <aside className="max-h-36 lg:max-h-none lg:w-60 xl:w-64 border-b lg:border-b-0 lg:border-r border-ink/20 bg-parchment-dark/10 p-3 overflow-y-auto shrink-0 space-y-4">
            {/* Dice */}
            <div className="space-y-1.5">
              <div className="text-[0.68rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                Dice
              </div>
              <div className="grid grid-cols-7 lg:grid-cols-4 gap-1.5">
                {DIE_SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => appendDie(s)}
                    className="rounded-sm border border-ink/30 bg-parchment-light py-2 font-mono text-xs sm:text-sm font-bold text-ink hover:border-oxblood hover:bg-oxblood/10 active:scale-95 transition-all"
                  >
                    d{s}
                  </button>
                ))}
              </div>
            </div>

            {/* Modifiers & Slash Commands */}
            <div className="space-y-1.5">
              <div className="text-[0.68rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                Commands &amp; Modifiers
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd.token}
                    type="button"
                    title={cmd.tip}
                    onClick={() => appendToken(cmd.token)}
                    className={cn(
                      'rounded-sm border px-2 py-1 text-xs font-display font-semibold transition-colors',
                      cmd.token === '+' || cmd.token === '-'
                        ? 'border-oxblood/45 bg-oxblood/10 text-oxblood-deep hover:bg-oxblood/20 font-mono'
                        : 'border-ink/25 bg-parchment-light text-ink hover:border-oxblood/50 hover:bg-secondary',
                    )}
                  >
                    {cmd.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Character Slash Variables */}
            {character && (
              <div className="space-y-1.5">
                <div className="text-[0.68rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                  Character Stats
                </div>
                <div className="flex flex-wrap gap-1">
                  {CHAR_VAR_TOKENS.map((v) => (
                    <button
                      key={v.token}
                      type="button"
                      title={v.tip}
                      onClick={() => appendToken(v.token)}
                      className="rounded-sm border border-forest/35 bg-forest/5 px-2 py-0.5 font-display text-[0.72rem] font-semibold text-forest hover:bg-forest/15"
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Titles (plain strings) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[0.68rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                  Titles / Types
                </span>
                <span className="text-[0.62rem] italic text-ink-faded">or type any word</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {QUICK_TITLES.map((title) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => appendToken(title)}
                    className="rounded-sm border border-ink/20 bg-parchment-light px-2 py-0.5 text-xs font-display text-ink hover:border-oxblood/45 hover:bg-oxblood/5"
                  >
                    {title}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* CENTER COLUMN: Top Commands Input + Large Outputs Stage */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-parchment">
            {/* COMMANDS INPUT SLOT (above outputs only) */}
            <div className="border-b-2 border-ink/25 bg-parchment-dark/15 px-4 py-3 shrink-0 space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleRoll();
                }}
                className="flex flex-wrap sm:flex-nowrap items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={expression}
                  onChange={(e) => {
                    setExpression(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="3d6 radiant 1d8 bludg   OR   3d6 radi + 1d8 bludgeoning"
                  className="flex-1 min-w-[160px] rounded-sm border-2 border-ink/35 bg-parchment-light px-3 py-2 font-mono text-sm sm:text-base text-ink focus:outline-none focus:border-oxblood"
                />
                <button
                  type="submit"
                  aria-label="Roll"
                  title="Roll (Enter)"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-sm border-2 border-oxblood bg-oxblood text-primary-foreground hover:bg-oxblood-deep transition-colors shrink-0"
                >
                  <Dices className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Clear"
                  title="Clear input"
                  onClick={() => {
                    setExpression('');
                    setErrorMsg(null);
                    inputRef.current?.focus();
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-ink/30 bg-parchment-light text-ink-faded hover:text-ink hover:bg-secondary shrink-0"
                >
                  <Eraser className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Save custom roll"
                  title="Save current expression as a custom roll"
                  onClick={() => setSavingMacro((v) => !v)}
                  className={cn(
                    'inline-flex h-9 w-9 items-center justify-center rounded-sm border transition-colors shrink-0',
                    savingMacro
                      ? 'border-oxblood bg-oxblood/15 text-oxblood-deep'
                      : 'border-oxblood/40 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10',
                  )}
                >
                  <Bookmark className="h-4 w-4" />
                </button>
              </form>

              {savingMacro && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!macroName.trim() || !expression.trim()) return;
                    addMacro(ownerKey, macroName, expression);
                    setMacroName('');
                    setSavingMacro(false);
                    setRightOpen(true);
                    setRightTab('custom');
                  }}
                  className="flex items-center gap-2 rounded-sm border border-oxblood/35 bg-oxblood/5 p-2"
                >
                  <input
                    type="text"
                    value={macroName}
                    onChange={(e) => setMacroName(e.target.value)}
                    placeholder="Name this custom roll (e.g. Longbow + Mark + Dreadful)"
                    className="flex-1 rounded-sm border border-ink/30 bg-parchment-light px-2.5 py-1.5 text-xs text-ink"
                  />
                  <button
                    type="submit"
                    className="rounded-sm bg-oxblood px-3 py-1.5 text-xs font-display font-semibold text-primary-foreground hover:bg-oxblood-deep"
                  >
                    Save Roll
                  </button>
                </form>
              )}

              {errorMsg && (
                <div className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* OUTPUTS STAGE */}
            <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
            {latestRoll ? (
              <RollStageResult
                res={latestRoll}
                allowSingleDieReroll
                onRerollDie={(gIdx, tIdx, dIdx) => rerollSingleDie(latestRoll.id, gIdx, tIdx, dIdx)}
                onRerollAll={() => rerollEntry(latestRoll.id, rollCtx)}
              />
            ) : (
              <div className="rounded-md border-2 border-dashed border-ink/20 bg-parchment-light/50 p-8 sm:p-12 text-center space-y-3">
                <Dices className="h-10 w-10 mx-auto text-oxblood/40" />
                <div className="font-display text-lg text-ink">Ready to Roll</div>
                <p className="text-xs sm:text-sm text-ink-faded max-w-md mx-auto leading-relaxed">
                  Type dice and any freeform titles above — use <code className="font-mono font-bold text-oxblood-deep">+</code> between titled groups to also show a combined total, and start commands with <code className="font-mono font-bold text-oxblood-deep">/</code>.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setExpression('3d6 radiant 1d8 bludg');
                      handleRoll('3d6 radiant 1d8 bludg');
                    }}
                    className="rounded-sm border border-oxblood/35 bg-parchment-light px-2.5 py-1 font-mono text-xs text-ink hover:bg-oxblood/10"
                  >
                    3d6 radiant 1d8 bludg
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExpression('3d6 radi + 1d8 bludgeoning');
                      handleRoll('3d6 radi + 1d8 bludgeoning');
                    }}
                    className="rounded-sm border border-oxblood/35 bg-parchment-light px-2.5 py-1 font-mono text-xs text-ink hover:bg-oxblood/10"
                  >
                    3d6 radi + 1d8 bludgeoning
                  </button>
                </div>
              </div>
            )}

            {/* Previous Rolls Log */}
            {pastRolls.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-display uppercase tracking-wider font-bold text-ink-faded">
                    Recent Rolls ({pastRolls.length})
                  </span>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="inline-flex items-center gap-1 text-xs font-display text-destructive hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear History
                  </button>
                </div>
                <div className="space-y-2">
                  {pastRolls.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-sm border border-ink/20 bg-parchment-light/80 px-3 py-2 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-mono text-[0.7rem] text-ink-faded truncate">{h.expression}</div>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm font-display">
                          {h.groups.map((g) => (
                            <span key={g.id}>
                              <strong className="text-oxblood-deep">{g.subtotal}</strong>
                              {g.title ? <span className="ml-1 text-ink">{g.title}</span> : null}
                            </span>
                          ))}
                          {h.totals.map((tot, idx) => (
                            <span key={idx} className="font-bold text-ink">
                              · {tot.total} total
                            </span>
                          ))}
                        </div>
                        {h.tableOutcome && (
                          <div className="text-xs text-royal truncate">
                            {h.tableOutcome.range}: {h.tableOutcome.text}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => rerollEntry(h.id, rollCtx)}
                        title="Re-roll"
                        className="rounded p-1.5 text-ink-faded hover:bg-secondary hover:text-ink shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </main>
          </div>

          {/* RIGHT EXPANDABLE PANEL: Custom Rolls / Character Quick Rolls / Tables */}
          {rightOpen && (
            <aside className="lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-ink/20 bg-parchment-dark/10 flex flex-col min-h-0 max-h-[38vh] lg:max-h-none shrink-0">
              <div className="grid grid-cols-3 border-b border-ink/20 bg-parchment-dark/25 text-xs font-display shrink-0">
                <button
                  type="button"
                  onClick={() => setRightTab('custom')}
                  className={cn(
                    'flex items-center justify-center gap-1 py-2 border-b-2 transition-colors',
                    rightTab === 'custom'
                      ? 'border-oxblood bg-parchment text-oxblood-deep font-bold'
                      : 'border-transparent text-ink-faded hover:text-ink',
                  )}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>Custom ({macros.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('character')}
                  className={cn(
                    'flex items-center justify-center gap-1 py-2 border-b-2 transition-colors',
                    rightTab === 'character'
                      ? 'border-oxblood bg-parchment text-oxblood-deep font-bold'
                      : 'border-transparent text-ink-faded hover:text-ink',
                  )}
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('tables')}
                  className={cn(
                    'flex items-center justify-center gap-1 py-2 border-b-2 transition-colors',
                    rightTab === 'tables'
                      ? 'border-oxblood bg-parchment text-oxblood-deep font-bold'
                      : 'border-transparent text-ink-faded hover:text-ink',
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Tables</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {/* RIGHT TAB 1: CUSTOM MACROS */}
                {rightTab === 'custom' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[0.68rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                        Saved Custom Rolls
                      </span>
                      <button
                        type="button"
                        onClick={() => setSavingMacro(true)}
                        className="inline-flex items-center gap-0.5 text-xs font-display text-oxblood-deep hover:underline"
                      >
                        <Plus className="h-3 w-3" /> Add
                      </button>
                    </div>
                    {macros.length === 0 ? (
                      <div className="rounded-sm border border-dashed border-ink/25 p-4 text-center text-xs italic text-ink-faded">
                        No saved rolls yet. Type an expression at the top and click <strong>Save</strong> to pin it here.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {macros.map((m) => (
                          <div
                            key={m.id}
                            className="rounded-sm border border-ink/20 bg-parchment-light p-2 flex items-center justify-between gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setExpression(m.expression);
                                handleRoll(m.expression, m.name);
                              }}
                              className="flex-1 min-w-0 text-left hover:text-oxblood-deep"
                            >
                              <div className="font-display text-xs font-bold text-ink truncate">{m.name}</div>
                              <div className="font-mono text-[0.68rem] text-ink-faded truncate">{m.expression}</div>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeMacro(ownerKey, m.id)}
                              className="rounded p-1 text-ink-faded hover:text-destructive hover:bg-destructive/10 shrink-0"
                              title="Delete custom roll"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* RIGHT TAB 2: CHARACTER-SPECIFIC ROLLS */}
                {rightTab === 'character' && (
                  <>
                    {!character || !derived ? (
                      <div className="rounded-sm border border-dashed border-ink/25 p-4 text-center text-xs italic text-ink-faded">
                        Open a character sheet to see 1-tap Weapons, Initiative, Saves, and Skills here.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRoll(`1d20 ${formatMod(derived.initiative)} initiative`, 'Initiative')}
                            className="rounded-sm border border-oxblood/40 bg-parchment-light px-2.5 py-1.5 text-left hover:bg-oxblood/10"
                          >
                            <div className="text-[0.64rem] font-display uppercase text-ink-faded">Initiative</div>
                            <div className="font-mono text-xs font-bold text-oxblood-deep">
                              1d20 {formatMod(derived.initiative)}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRoll('1d20 death save', 'Death Save')}
                            className="rounded-sm border border-ink/25 bg-parchment-light px-2.5 py-1.5 text-left hover:bg-secondary"
                          >
                            <div className="text-[0.64rem] font-display uppercase text-ink-faded">Death Save</div>
                            <div className="font-mono text-xs font-bold text-ink">1d20 (DC 10)</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const conMod = abilityMod(derived.effectiveAbilities.con);
                              handleRoll(`1d${derived.hitDie} ${formatMod(conMod)} healing`, 'Hit Die');
                            }}
                            className="rounded-sm border border-forest/40 bg-parchment-light px-2.5 py-1.5 text-left hover:bg-forest/10"
                          >
                            <div className="text-[0.64rem] font-display uppercase text-ink-faded">Hit Die</div>
                            <div className="font-mono text-xs font-bold text-forest">
                              1d{derived.hitDie} {formatMod(abilityMod(derived.effectiveAbilities.con))}
                            </div>
                          </button>
                          {spellAbility && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRoll(
                                  `1d20 ${formatMod(derived.spellAttackByAbility[spellAbility])} spell attack`,
                                  'Spell Attack',
                                )
                              }
                              className="rounded-sm border border-royal/40 bg-parchment-light px-2.5 py-1.5 text-left hover:bg-royal/10"
                            >
                              <div className="text-[0.64rem] font-display uppercase text-ink-faded">Spell Attack</div>
                              <div className="font-mono text-xs font-bold text-royal">
                                1d20 {formatMod(derived.spellAttackByAbility[spellAbility])}
                              </div>
                            </button>
                          )}
                        </div>

                        {/* Equipped Weapons */}
                        {equippedWeapons.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[0.64rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                              Equipped Weapons
                            </div>
                            {equippedWeapons.map((it) => {
                              const w = it.weapon!;
                              const abMod = abilityMod(derived.effectiveAbilities[w.ability]);
                              const atkBonus = abMod + (w.proficient ? derived.pb : 0) + (w.bonus ?? 0);
                              const dmgBonus = weaponDamageBonus(w, derived.effectiveAbilities);
                              const dmgType = (w.damageType || 'damage').toLowerCase();
                              const dmgExpr = `${w.damageDice}${dmgBonus !== 0 ? ` ${formatMod(dmgBonus)}` : ''} ${dmgType}`;
                              return (
                                <div
                                  key={it.id}
                                  className="rounded-sm border border-ink/20 bg-parchment-light p-2 space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-display text-xs font-bold text-ink truncate">{it.name}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRoll(
                                          `1d20 ${formatMod(atkBonus)} to hit ${dmgExpr}`,
                                          it.name,
                                        )
                                      }
                                      className="text-[0.64rem] font-display text-oxblood-deep hover:underline shrink-0"
                                      title="Roll To-Hit and Damage together"
                                    >
                                      Roll Both
                                    </button>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleRoll(`1d20 ${formatMod(atkBonus)} to hit`, `${it.name} Attack`)}
                                      className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-2 py-0.5 font-mono text-[0.7rem] font-bold text-oxblood-deep hover:bg-oxblood/20"
                                    >
                                      Hit {formatMod(atkBonus)}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRoll(dmgExpr, `${it.name} Damage`)}
                                      className="rounded-sm border border-ink/25 bg-parchment px-2 py-0.5 font-mono text-[0.7rem] text-ink hover:bg-secondary"
                                    >
                                      {w.damageDice}
                                      {dmgBonus !== 0 ? formatMod(dmgBonus) : ''}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRoll(`${dmgExpr} /crit`, `${it.name} Crit!`)}
                                      className="rounded-sm border border-amber-600/40 bg-amber-100 px-2 py-0.5 font-display text-[0.68rem] font-bold text-amber-900 hover:bg-amber-200"
                                    >
                                      Crit
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Abilities & Saves */}
                        <div className="space-y-1.5">
                          <div className="text-[0.64rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                            Checks &amp; Saves
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {ABILITY_KEYS.map((ab) => {
                              const mod = abilityMod(derived.effectiveAbilities[ab]);
                              const saveProf = derived.effectiveProficientSaves.includes(ab);
                              const saveBonus =
                                mod + (saveProf ? derived.pb : 0) + (derived.effectiveBonuses.saves?.[ab] ?? 0);
                              return (
                                <div
                                  key={ab}
                                  className="rounded-sm border border-ink/20 bg-parchment-light p-1 text-center space-y-0.5"
                                >
                                  <div className="text-[0.62rem] font-display uppercase font-bold text-ink">
                                    {ab.toUpperCase()}
                                  </div>
                                  <div className="flex gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRoll(`1d20 ${formatMod(mod)} ${ab.toUpperCase()} check`, `${ABILITY_NAMES[ab]} Check`)
                                      }
                                      className="flex-1 rounded-sm bg-parchment py-0.5 font-mono text-[0.66rem] text-ink hover:bg-secondary"
                                    >
                                      {formatMod(mod)}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRoll(`1d20 ${formatMod(saveBonus)} ${ab.toUpperCase()} save`, `${ABILITY_NAMES[ab]} Save`)
                                      }
                                      className={cn(
                                        'flex-1 rounded-sm py-0.5 font-mono text-[0.66rem] font-semibold',
                                        saveProf
                                          ? 'bg-oxblood/15 text-oxblood-deep hover:bg-oxblood/25'
                                          : 'bg-parchment text-ink-faded hover:bg-secondary',
                                      )}
                                    >
                                      S {formatMod(saveBonus)}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Skills */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[0.64rem] font-display uppercase tracking-wider font-bold text-ink-faded">
                              Skills
                            </span>
                            <div className="relative flex-1 max-w-[150px]">
                              <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-ink-faded" />
                              <input
                                type="text"
                                value={quickFilter}
                                onChange={(e) => setQuickFilter(e.target.value)}
                                placeholder="Filter..."
                                className="w-full rounded-sm border border-ink/25 bg-parchment-light pl-5 pr-1.5 py-0.5 text-[0.68rem] text-ink"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-1">
                            {filteredSkills.map((sk) => {
                              const tier = derived.effectiveSkills[sk.id] ?? 'none';
                              const baseMod = abilityMod(derived.effectiveAbilities[sk.ability]);
                              const profAdd =
                                tier === 'expert' ? derived.pb * 2 : tier === 'prof' ? derived.pb : 0;
                              const extra = derived.effectiveBonuses.skills?.[sk.id] ?? 0;
                              const total = baseMod + profAdd + extra;
                              return (
                                <button
                                  key={sk.id}
                                  type="button"
                                  onClick={() =>
                                    handleRoll(`1d20 ${formatMod(total)} ${sk.name.toLowerCase()}`, sk.name)
                                  }
                                  className="flex items-center justify-between gap-1 rounded-sm border border-ink/15 bg-parchment-light px-2 py-1 text-left text-xs hover:border-oxblood/40 hover:bg-oxblood/5"
                                >
                                  <span className="truncate font-display text-ink">
                                    {sk.name}
                                    {tier !== 'none' && (
                                      <span className="ml-1 text-[0.6rem] text-forest font-bold">
                                        {tier === 'expert' ? '★' : '●'}
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-mono text-xs font-bold text-oxblood-deep shrink-0">
                                    {formatMod(total)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* RIGHT TAB 3: ROLLABLE TABLES */}
                {rightTab === 'tables' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-xs font-bold text-ink">Wild Magic Surge (2024)</div>
                        <div className="text-[0.66rem] text-ink-faded">Official 2024 PHB d100 table</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => rollWildMagic(character?.id)}
                        className="inline-flex items-center gap-1 rounded-sm border border-royal bg-royal px-2.5 py-1 font-display text-xs font-semibold text-primary-foreground hover:opacity-90 shrink-0"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Roll d100
                      </button>
                    </div>

                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-faded" />
                      <input
                        type="text"
                        value={tableFilter}
                        onChange={(e) => setTableFilter(e.target.value)}
                        placeholder="Search Wild Magic table..."
                        className="w-full rounded-sm border border-ink/25 bg-parchment-light pl-7 pr-2 py-1 text-xs text-ink"
                      />
                    </div>

                    <div className="space-y-1.5">
                      {filteredWildMagic.map((row) => {
                        const isHit =
                          latestWildMagicRoll !== null &&
                          latestWildMagicRoll >= row.min &&
                          latestWildMagicRoll <= row.max;
                        return (
                          <div
                            key={row.range}
                            className={cn(
                              'flex gap-2 rounded-sm border px-2 py-1.5 text-[0.72rem] leading-snug',
                              isHit
                                ? 'border-royal bg-royal/15 text-ink font-medium'
                                : 'border-ink/15 bg-parchment-light/80 text-ink',
                            )}
                          >
                            <span className="font-mono font-bold text-oxblood-deep shrink-0 w-11">
                              {row.range}
                            </span>
                            <span>{row.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
