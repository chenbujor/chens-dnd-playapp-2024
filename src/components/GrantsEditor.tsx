// Shared editor for adding action/spell/bonus grants to a feature or item.
// Used in Library Features tab, Library Items tab, and per-feature editors of the Classes tab.

import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Wand2, Swords, Sparkles, Zap, HelpCircle } from 'lucide-react';
import { ABILITY_KEYS, SPELL_SCHOOLS, type Grant, type GrantUses, type AbilityKey, type ScalarBonusKey, type BonusTarget, type LibraryAction, type ActionTime, type ResetType, type SpellSchool, type SpellChoiceConstraints } from '@/lib/types';
import { useState } from 'react';
import { SKILLS } from '@/lib/rules';
import { ResourceCostPicker, type ResourceOption } from '@/components/ResourceCostPicker';

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const SCALARS: { key: ScalarBonusKey; label: string }[] = [
  { key: 'hpMax', label: 'Max HP' },
  { key: 'ac', label: 'AC' },
  { key: 'initiative', label: 'Initiative' },
  { key: 'speed', label: 'Speed' },
  { key: 'passivePerception', label: 'Passive Perception' },
  { key: 'spellSaveDc', label: 'Spell Save DC' },
  { key: 'spellAttack', label: 'Spell Attack' },
  { key: 'maxConcentrations', label: 'Max Concentrations' },
  { key: 'attunementSlots', label: 'Attunement Slots' },
];

interface Props {
  grants: Grant[] | undefined;
  onChange: (next: Grant[]) => void;
  availableResources?: ResourceOption[];
}

export const GrantsEditor = ({ grants, onChange, availableResources }: Props) => {
  const librarySpells = useAppStore((s) => s.library.spells);
  const list = grants ?? [];

  const update = (id: string, patch: Partial<Grant>) =>
    onChange(list.map((g) => (g.id === id ? ({ ...g, ...patch } as Grant) : g)));
  const remove = (id: string) => onChange(list.filter((g) => g.id !== id));

  const addAction = () =>
    onChange([
      ...list,
      {
        id: uid(),
        kind: 'inline-action',
        action: { name: 'New Action', actionTime: 'action' } as Omit<LibraryAction, 'id'>,
      },
    ]);
  const addSpell = () =>
    onChange([...list, { id: uid(), kind: 'spell', librarySpellId: librarySpells[0]?.id ?? '', alwaysPrepared: true }]);
  const addSpellChoice = () =>
    onChange([
      ...list,
      { id: uid(), kind: 'spell-choice', constraints: {}, alwaysPrepared: true },
    ]);
  const addBonus = () =>
    onChange([...list, { id: uid(), kind: 'bonus', target: { type: 'scalar', key: 'ac' }, value: 1 }]);
  const addAbilityChoice = () =>
    onChange([
      ...list,
      { id: uid(), kind: 'ability-choice', options: [...ABILITY_KEYS], value: 1 },
    ]);
  const addAbilityFloor = () =>
    onChange([
      ...list,
      { id: uid(), kind: 'ability-floor', ability: 'str', minValue: 16 },
    ]);
  const addSkillProficiency = () =>
    onChange([
      ...list,
      { id: uid(), kind: 'skill-proficiency', tier: 'prof', skillId: 'perception' },
    ]);
  const addDiceUpgrade = () =>
    onChange([
      ...list,
      { id: uid(), kind: 'custom-dice-upgrade', diceName: '', mode: 'step-size', amount: 1 },
    ]);

  return (
    <div className="space-y-2 rounded-sm border border-ink/20 bg-parchment-light/50 p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-display uppercase tracking-wider text-ink-faded">
          Grants {list.length > 0 && <span className="text-ink">({list.length})</span>}
        </span>
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="outline" onClick={addAction} className="h-7 text-xs">
            <Swords className="h-3 w-3 mr-1" /> Action
          </Button>
          <Button size="sm" variant="outline" onClick={addSpell} className="h-7 text-xs" disabled={!librarySpells.length}>
            <Wand2 className="h-3 w-3 mr-1" /> Spell
          </Button>
          <Button size="sm" variant="outline" onClick={addSpellChoice} className="h-7 text-xs">
            <HelpCircle className="h-3 w-3 mr-1" /> Spell Choice
          </Button>
          <Button size="sm" variant="outline" onClick={addAbilityChoice} className="h-7 text-xs">
            <Plus className="h-3 w-3 mr-1" /> Stat Choice
          </Button>
          <Button size="sm" variant="outline" onClick={addAbilityFloor} className="h-7 text-xs" title="Set an ability score to at least N if not already higher">
            <Plus className="h-3 w-3 mr-1" /> Stat Floor
          </Button>
          <Button size="sm" variant="outline" onClick={addSkillProficiency} className="h-7 text-xs">
            <Sparkles className="h-3 w-3 mr-1" /> Skill Prof / Exp
          </Button>
          <Button size="sm" variant="outline" onClick={addBonus} className="h-7 text-xs">
            <Sparkles className="h-3 w-3 mr-1" /> Bonus
          </Button>
          <Button size="sm" variant="outline" onClick={addDiceUpgrade} className="h-7 text-xs">
            <Plus className="h-3 w-3 mr-1" /> Dice Upgrade
          </Button>
        </div>
      </div>
      {list.length === 0 ? (
        <p className="text-[0.7rem] italic text-ink-faded">
          Auto-grant an action, a spell, or a numeric bonus while this is active.
        </p>
      ) : (
        <div className="space-y-1.5">
          {list.map((g) => {
            const chargesEditor = 'uses' in g ? (
              <ChargesEditor
                uses={g.uses}
                onChange={(uses) => update(g.id, { uses } as Partial<Grant>)}
              />
            ) : null;
            if (g.kind === 'inline-action') {
              return (
                <div key={g.id} className="rounded-sm bg-parchment-light p-1.5 text-xs space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Swords className="h-3 w-3 text-ink-faded flex-shrink-0" />
                    <span className="text-ink-faded">Action</span>
                    <Input
                      value={g.action.name}
                      onChange={(e) => update(g.id, { action: { ...g.action, name: e.target.value } } as Partial<Grant>)}
                      className="h-6 flex-1 px-1.5 text-xs font-display"
                      placeholder="Action name"
                    />
                    <button
                      onClick={() => remove(g.id)}
                      className="rounded p-0.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 flex-shrink-0"
                      aria-label="Remove grant"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <InlineActionEditor
                    action={g.action}
                    availableResources={availableResources}
                    onChange={(action) => update(g.id, { action } as Partial<Grant>)}
                  />
                  {chargesEditor}
                </div>
              );
            }
            return (
              <div key={g.id} className="rounded-sm bg-parchment-light p-1.5 text-xs space-y-1.5">
                <div className="flex items-center gap-2">
                  {g.kind === 'spell' && (
                    <>
                      <Wand2 className="h-3 w-3 text-ink-faded flex-shrink-0" />
                      <span className="text-ink-faded">Spell</span>
                      <select
                        value={g.librarySpellId}
                        onChange={(e) => update(g.id, { librarySpellId: e.target.value } as Partial<Grant>)}
                        className="flex-1 rounded-sm border border-ink/30 bg-parchment px-1 py-0.5"
                      >
                        {librarySpells.map((sp) => (
                          <option key={sp.id} value={sp.id}>{sp.name} {sp.level === 0 ? '(C)' : `L${sp.level}`}</option>
                        ))}
                      </select>
                      <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded">
                        <input
                          type="checkbox"
                          checked={g.alwaysPrepared ?? true}
                          onChange={(e) => update(g.id, { alwaysPrepared: e.target.checked } as Partial<Grant>)}
                          className="accent-oxblood"
                        />
                        Always prepared
                      </label>
                    </>
                  )}
                  {g.kind === 'spell-choice' && (
                    <>
                      <HelpCircle className="h-3 w-3 text-ink-faded flex-shrink-0" />
                      <span className="text-ink-faded">Spell Choice</span>
                      <span className="flex-1 italic text-[0.65rem] text-ink-faded">
                        Player picks any spell matching the limits below.
                      </span>
                      <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded">
                        <input
                          type="checkbox"
                          checked={g.alwaysPrepared ?? true}
                          onChange={(e) => update(g.id, { alwaysPrepared: e.target.checked } as Partial<Grant>)}
                          className="accent-oxblood"
                        />
                        Always prepared
                      </label>
                    </>
                  )}
                  {g.kind === 'bonus' && (
                    <BonusGrantRow
                      target={g.target}
                      value={g.value}
                      onTarget={(t) => update(g.id, { target: t } as Partial<Grant>)}
                      onValue={(v) => update(g.id, { value: v } as Partial<Grant>)}
                    />
                  )}
                  {g.kind === 'custom-dice-upgrade' && (
                    <>
                      <span className="text-royal font-display shrink-0">Dice</span>
                      <Input
                        value={g.diceName}
                        onChange={(e) => update(g.id, { diceName: e.target.value } as Partial<Grant>)}
                        placeholder="Dice name (e.g. Manipulation Dice)"
                        className="h-6 flex-1 min-w-[120px] px-1.5 text-xs bg-parchment"
                      />
                      <select
                        value={g.mode}
                        onChange={(e) =>
                          update(g.id, {
                            mode: e.target.value as 'set' | 'add-count' | 'step-size',
                          } as Partial<Grant>)
                        }
                        className="rounded-sm border border-ink/30 bg-parchment px-1 py-0.5 text-xs"
                      >
                        <option value="step-size">Step Size (d6→d8)</option>
                        <option value="add-count">Add Count (+Nd)</option>
                        <option value="set">Set Dice (e.g. 2d6)</option>
                      </select>
                      {g.mode === 'set' ? (
                        <Input
                          value={g.dice ?? ''}
                          onChange={(e) => update(g.id, { dice: e.target.value } as Partial<Grant>)}
                          placeholder="1d8"
                          className="h-6 w-16 px-1 text-center font-mono text-xs bg-parchment"
                        />
                      ) : (
                        <Input
                          type="number"
                          value={g.amount ?? 1}
                          onChange={(e) => {
                            const n = parseInt(e.target.value, 10);
                            update(g.id, { amount: Number.isNaN(n) ? 1 : n } as Partial<Grant>);
                          }}
                          className="h-6 w-12 px-1 text-center font-mono text-xs bg-parchment"
                        />
                      )}
                    </>
                  )}
                  {g.kind === 'ability-floor' && (
                    <>
                      <Sparkles className="h-3 w-3 text-oxblood-deep flex-shrink-0" />
                      <span className="text-ink-faded">Stat Floor</span>
                      <select
                        value={g.ability}
                        onChange={(e) => update(g.id, { ability: e.target.value as AbilityKey } as Partial<Grant>)}
                        className="h-7 rounded border border-input bg-parchment px-1.5 text-xs"
                      >
                        {ABILITY_KEYS.map((ab) => (
                          <option key={ab} value={ab}>
                            {ab.toUpperCase()}
                          </option>
                        ))}
                      </select>
                      <span className="text-[0.65rem] text-ink-faded">Min score:</span>
                      <Input
                        type="number"
                        min={1}
                        max={30}
                        value={g.minValue}
                        onChange={(e) =>
                          update(g.id, { minValue: Math.max(1, Math.min(30, parseInt(e.target.value || '10', 10))) } as Partial<Grant>)
                        }
                        className="h-7 w-16 text-xs text-center"
                      />
                      <span className="flex-1 italic text-[0.65rem] text-ink-faded">
                        Raises score to at least {g.minValue} if lower.
                      </span>
                    </>
                  )}
                  {g.kind === 'ability-choice' && (
                    <>
                      <Sparkles className="h-3 w-3 text-oxblood-deep flex-shrink-0" />
                      <span className="text-ink-faded">Stat Choice</span>
                      <span className="flex-1 italic text-[0.65rem] text-ink-faded">
                        Player chooses which ability score to increase inside the feat.
                      </span>
                      <span className="text-[0.65rem] text-ink-faded">Amount:</span>
                      <Input
                        type="number"
                        value={g.value}
                        onChange={(e) => update(g.id, { value: parseInt(e.target.value || '1', 10) } as Partial<Grant>)}
                        className="h-6 w-14 px-1 text-center"
                      />
                    </>
                  )}
                  {g.kind === 'skill-proficiency' && (
                    <>
                      <Sparkles className="h-3 w-3 text-oxblood-deep flex-shrink-0" />
                      <select
                        value={g.tier}
                        onChange={(e) =>
                          update(g.id, {
                            tier: e.target.value as 'prof' | 'expert' | 'prof-or-expert',
                          } as Partial<Grant>)
                        }
                        className="rounded-sm border border-ink/30 bg-parchment px-1 py-0.5 font-display text-xs"
                        title="Proficiency does not stack with existing Proficiency unless 'Prof or Expertise if Proficient' or 'Expertise' is selected"
                      >
                        <option value="prof">Skill Proficiency (+PB, non-stacking)</option>
                        <option value="expert">Skill Expertise (+2×PB)</option>
                        <option value="prof-or-expert">Proficiency (or Expertise if already Proficient)</option>
                      </select>
                      <select
                        value={g.skillId ? g.skillId : '__choice__'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__choice__') {
                            update(g.id, {
                              skillId: undefined,
                              options: g.options ?? SKILLS.map((s) => s.id),
                            } as Partial<Grant>);
                          } else {
                            update(g.id, {
                              skillId: val,
                              chosenSkillId: undefined,
                            } as Partial<Grant>);
                          }
                        }}
                        className="flex-1 rounded-sm border border-ink/30 bg-parchment px-1 py-0.5 text-xs"
                      >
                        <option value="__choice__">★ Player Choice (Choose on Sheet)</option>
                        <optgroup label="Fixed Skill">
                          {SKILLS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.ability.toUpperCase()})
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </>
                  )}
                  <button
                    onClick={() => remove(g.id)}
                    className="rounded p-0.5 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10 flex-shrink-0"
                    aria-label="Remove grant"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                {g.kind === 'spell-choice' && (
                  <SpellChoiceConstraintsEditor
                    constraints={g.constraints}
                    onChange={(constraints) => update(g.id, { constraints } as Partial<Grant>)}
                  />
                )}
                {g.kind === 'ability-choice' && (
                  <div className="rounded-sm border border-ink/15 bg-parchment/60 p-1.5 space-y-1">
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                      Feat's Recommended / Allowed Stats (shown first to player)
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {ABILITY_KEYS.map((ab) => {
                        const opts = g.options && g.options.length > 0 ? g.options : ABILITY_KEYS;
                        const on = opts.includes(ab);
                        return (
                          <button
                            key={ab}
                            type="button"
                            onClick={() => {
                              const next = on
                                ? opts.filter((k) => k !== ab)
                                : [...opts, ab];
                              update(g.id, {
                                options: next.length ? next : [...ABILITY_KEYS],
                              } as Partial<Grant>);
                            }}
                            className={`rounded-sm border px-2 py-0.5 text-[0.65rem] uppercase font-display ${
                              on
                                ? 'border-oxblood bg-oxblood/15 text-oxblood-deep font-semibold'
                                : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink'
                            }`}
                          >
                            {ab}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {g.kind === 'skill-proficiency' && !g.skillId && (
                  <div className="rounded-sm border border-ink/15 bg-parchment/60 p-1.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.65rem] uppercase tracking-wider text-ink-faded">
                        Allowed Skills for Player Choice
                      </span>
                      <div className="flex items-center gap-2 text-[0.62rem]">
                        <button
                          type="button"
                          onClick={() =>
                            update(g.id, { options: SKILLS.map((s) => s.id) } as Partial<Grant>)
                          }
                          className="text-oxblood-deep hover:underline"
                        >
                          All Skills
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {SKILLS.map((sk) => {
                        const allSkillIds = SKILLS.map((s) => s.id);
                        const opts = g.options && g.options.length > 0 ? g.options : allSkillIds;
                        const on = opts.includes(sk.id);
                        return (
                          <button
                            key={sk.id}
                            type="button"
                            onClick={() => {
                              const next = on
                                ? opts.filter((k) => k !== sk.id)
                                : [...opts, sk.id];
                              update(g.id, {
                                options: next.length ? next : allSkillIds,
                              } as Partial<Grant>);
                            }}
                            className={`rounded-sm border px-1.5 py-0.5 text-[0.63rem] font-display ${
                              on
                                ? 'border-oxblood bg-oxblood/15 text-oxblood-deep font-semibold'
                                : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink'
                            }`}
                          >
                            {sk.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {chargesEditor}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const BonusGrantRow = ({
  target, value, onTarget, onValue,
}: {
  target: BonusTarget;
  value: number;
  onTarget: (t: BonusTarget) => void;
  onValue: (n: number) => void;
}) => {
  return (
    <>
      <Sparkles className="h-3 w-3 text-ink-faded flex-shrink-0" />
      <select
        value={target.type}
        onChange={(e) => {
          const t = e.target.value as BonusTarget['type'];
          if (t === 'ability') onTarget({ type: 'ability', key: 'str' });
          else if (t === 'save') onTarget({ type: 'save', key: 'str' });
          else if (t === 'skill') onTarget({ type: 'skill', skillId: 'athletics' });
          else if (t === 'custom-stat') onTarget({ type: 'custom-stat', statName: '' });
          else onTarget({ type: 'scalar', key: 'ac' });
        }}
        className="rounded-sm border border-ink/30 bg-parchment px-1 py-0.5"
      >
        <option value="scalar">Stat</option>
        <option value="ability">Ability</option>
        <option value="save">Save</option>
        <option value="skill">Skill</option>
        <option value="custom-stat">Custom Stat</option>
      </select>
      {target.type === 'scalar' && (
        <select
          value={target.key}
          onChange={(e) => onTarget({ type: 'scalar', key: e.target.value as ScalarBonusKey })}
          className="flex-1 rounded-sm border border-ink/30 bg-parchment px-1 py-0.5"
        >
          {SCALARS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      )}
      {(target.type === 'ability' || target.type === 'save') && (
        <select
          value={target.key}
          onChange={(e) => onTarget({ type: target.type, key: e.target.value as AbilityKey } as BonusTarget)}
          className="flex-1 rounded-sm border border-ink/30 bg-parchment px-1 py-0.5 uppercase"
        >
          {ABILITY_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
      )}
      {target.type === 'skill' && (
        <select
          value={target.skillId}
          onChange={(e) => onTarget({ type: 'skill', skillId: e.target.value })}
          className="flex-1 rounded-sm border border-ink/30 bg-parchment px-1 py-0.5"
        >
          {SKILLS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}
      {target.type === 'custom-stat' && (
        <Input
          value={target.statName}
          onChange={(e) => onTarget({ type: 'custom-stat', statName: e.target.value })}
          placeholder="Custom stat name (e.g. Divination Rating)"
          className="h-6 flex-1 px-1.5 text-xs bg-parchment"
        />
      )}
      <Input
        type="number"
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          onValue(Number.isNaN(n) ? 0 : n);
        }}
        className="h-6 w-14 px-1 text-center"
      />
    </>
  );
};

// ---------------------------------------------------------------------------
// Inline action editor — author an action that's specific to this grant source
// ---------------------------------------------------------------------------

const ACTION_TIMES: { v: ActionTime; label: string }[] = [
  { v: 'action', label: 'Action' },
  { v: 'bonus', label: 'Bonus' },
  { v: 'reaction', label: 'Reaction' },
  { v: 'free', label: 'Free' },
  { v: 'special', label: 'Special' },
];

const InlineActionEditor = ({
  action,
  availableResources,
  onChange,
}: {
  action: Omit<LibraryAction, 'id'>;
  availableResources?: ResourceOption[];
  onChange: (a: Omit<LibraryAction, 'id'>) => void;
}) => {
  const set = (patch: Partial<Omit<LibraryAction, 'id'>>) => onChange({ ...action, ...patch });
  const useSkill = !!action.skill;

  return (
    <div className="space-y-1.5 rounded-sm border border-ink/15 bg-parchment/60 p-1.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Time
          <select
            value={action.actionTime ?? 'action'}
            onChange={(e) => set({ actionTime: e.target.value as ActionTime })}
            className="mt-0.5 h-6 rounded-sm border border-ink/30 bg-parchment px-1"
          >
            {ACTION_TIMES.map((t) => <option key={t.v} value={t.v}>{t.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Range
          <Input
            value={action.range ?? ''}
            onChange={(e) => set({ range: e.target.value })}
            className="mt-0.5 h-6 px-1.5"
            placeholder="5 ft"
          />
        </label>
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Damage
          <Input
            value={action.damageDice ?? ''}
            onChange={(e) => set({ damageDice: e.target.value || undefined })}
            className="mt-0.5 h-6 px-1.5"
            placeholder="1d8"
          />
        </label>
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Damage type
          <Input
            value={action.damageType ?? ''}
            onChange={(e) => set({ damageType: e.target.value || undefined })}
            className="mt-0.5 h-6 px-1.5"
            placeholder="fire"
          />
        </label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 items-end">
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Roll with
          <select
            value={useSkill ? 'skill' : 'ability'}
            onChange={(e) => {
              if (e.target.value === 'skill') set({ skill: 'athletics', ability: undefined });
              else set({ skill: undefined, ability: action.ability ?? 'str' });
            }}
            className="mt-0.5 h-6 rounded-sm border border-ink/30 bg-parchment px-1"
          >
            <option value="ability">Ability</option>
            <option value="skill">Skill</option>
          </select>
        </label>
        {!useSkill ? (
          <label className="flex flex-col text-[0.65rem] text-ink-faded">
            Ability
            <select
              value={action.ability ?? ''}
              onChange={(e) => set({ ability: (e.target.value || undefined) as AbilityKey | undefined })}
              className="mt-0.5 h-6 rounded-sm border border-ink/30 bg-parchment px-1 uppercase"
            >
              <option value="">—</option>
              {ABILITY_KEYS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        ) : (
          <label className="flex flex-col text-[0.65rem] text-ink-faded">
            Skill
            <select
              value={action.skill ?? 'athletics'}
              onChange={(e) => set({ skill: e.target.value })}
              className="mt-0.5 h-6 rounded-sm border border-ink/30 bg-parchment px-1"
            >
              {SKILLS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Save vs
          <select
            value={action.saveAbility ?? ''}
            onChange={(e) => set({ saveAbility: (e.target.value || undefined) as AbilityKey | undefined })}
            className="mt-0.5 h-6 rounded-sm border border-ink/30 bg-parchment px-1 uppercase"
          >
            <option value="">—</option>
            {ABILITY_KEYS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded h-6">
          <input
            type="checkbox"
            checked={action.proficient ?? false}
            onChange={(e) => set({ proficient: e.target.checked })}
            className="accent-oxblood"
          />
          Proficient
        </label>
      </div>
      <Input
        value={action.description ?? ''}
        onChange={(e) => set({ description: e.target.value || undefined })}
        className="h-7 px-2 text-xs"
        placeholder="Description / notes"
      />
      {(availableResources?.length || action.resourceCost) && (
        <ResourceCostPicker
          value={action.resourceCost}
          onChange={(resourceCost) => set({ resourceCost })}
          resources={availableResources ?? []}
          label="Consumes Resource on Use"
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Charges editor — per-grant usage counter with optional recharge rule
// ---------------------------------------------------------------------------

const RESETS: ResetType[] = ['none', 'short', 'long', 'dawn'];

const ChargesEditor = ({
  uses,
  onChange,
}: {
  uses: GrantUses | undefined;
  onChange: (next: GrantUses | undefined) => void;
}) => {
  const [open, setOpen] = useState(!!uses?.formula);
  const enabled = open || !!uses?.formula;
  const u = uses ?? {};

  if (!enabled) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => { setOpen(true); onChange({ formula: '1', reset: 'long' }); }}
          className="flex items-center gap-1 rounded-sm border border-forest/40 bg-forest/10 px-1.5 py-0.5 text-[0.65rem] font-medium text-forest hover:bg-forest/20"
          type="button"
        >
          <Zap className="h-3 w-3" /> + Free Cast / Charges (1/LR)
        </button>
        <button
          onClick={() => { setOpen(true); onChange({ formula: 'at-will', reset: 'none' }); }}
          className="flex items-center gap-1 rounded-sm border border-ink/30 bg-parchment px-1.5 py-0.5 text-[0.65rem] text-ink-faded hover:text-ink"
          type="button"
        >
          + At-Will (No Slot)
        </button>
      </div>
    );
  }
  return (
    <div className="rounded-sm border border-forest/35 bg-forest/5 p-1.5 space-y-1.5">
      <div className="flex items-center gap-1.5 flex-wrap">
        <Zap className="h-3 w-3 text-forest" />
        <span className="text-[0.65rem] uppercase tracking-wider text-forest font-semibold">
          Free Casts / Charges (Without Spell Slot)
        </span>
        <div className="flex items-center gap-1 ml-auto">
          {[
            { label: '1/LR', formula: '1', reset: 'long' as ResetType },
            { label: '1/SR', formula: '1', reset: 'short' as ResetType },
            { label: 'PB/LR', formula: 'PB', reset: 'long' as ResetType },
            { label: 'At-Will', formula: 'at-will', reset: 'none' as ResetType },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange({ ...u, formula: preset.formula, reset: preset.reset })}
              className="rounded border border-ink/25 bg-parchment px-1 py-0.2 text-[0.6rem] text-ink hover:bg-secondary"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => { setOpen(false); onChange(undefined); }}
            className="ml-1 text-[0.65rem] text-ink-faded hover:text-oxblood-deep"
          >
            remove
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Max (or at-will)
          <Input
            value={u.formula ?? ''}
            onChange={(e) => onChange({ ...u, formula: e.target.value })}
            placeholder="1, PB, CHA, at-will"
            className="mt-0.5 h-6 px-1.5 font-mono"
          />
        </label>
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Reset
          <select
            value={u.reset ?? 'none'}
            onChange={(e) => onChange({ ...u, reset: e.target.value as ResetType })}
            className="mt-0.5 h-6 rounded-sm border border-ink/30 bg-parchment px-1"
          >
            {RESETS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        {u.reset && u.reset !== 'none' && (
          <label className="flex flex-col text-[0.65rem] text-ink-faded">
            Recharge
            <Input
              value={u.rechargeFormula ?? ''}
              onChange={(e) => onChange({ ...u, rechargeFormula: e.target.value })}
              placeholder="all, 1, 1d4"
              className="mt-0.5 h-6 px-1.5 font-mono"
            />
          </label>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Spell-choice constraints editor — define what spells the player may pick
// ---------------------------------------------------------------------------

const SpellChoiceConstraintsEditor = ({
  constraints,
  onChange,
}: {
  constraints: SpellChoiceConstraints;
  onChange: (next: SpellChoiceConstraints) => void;
}) => {
  const librarySpells = useAppStore((s) => s.library.spells);
  const set = (patch: Partial<SpellChoiceConstraints>) => onChange({ ...constraints, ...patch });

  const classOptions = Array.from(
    new Set(librarySpells.flatMap((s) => s.spellLists ?? []).filter(Boolean)),
  ).sort();

  const matches = librarySpells.filter((s) => spellMatchesConstraints(s, constraints)).length;

  const toggleSchool = (sch: SpellSchool) => {
    const cur = constraints.schools ?? [];
    const next = cur.includes(sch) ? cur.filter((x) => x !== sch) : [...cur, sch];
    set({ schools: next.length ? next : undefined });
  };
  const toggleClass = (cls: string) => {
    const cur = constraints.classes ?? [];
    const next = cur.includes(cls) ? cur.filter((x) => x !== cls) : [...cur, cls];
    set({ classes: next.length ? next : undefined });
  };

  return (
    <div className="rounded-sm border border-ink/15 bg-parchment/60 p-1.5 space-y-1.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Min level
          <Input
            type="number" min={0} max={9}
            value={constraints.minLevel ?? ''}
            onChange={(e) => set({ minLevel: e.target.value === '' ? undefined : Math.max(0, Math.min(9, parseInt(e.target.value, 10) || 0)) })}
            placeholder="any"
            className="mt-0.5 h-6 px-1.5"
          />
        </label>
        <label className="flex flex-col text-[0.65rem] text-ink-faded">
          Max level
          <Input
            type="number" min={0} max={9}
            value={constraints.maxLevel ?? ''}
            onChange={(e) => set({ maxLevel: e.target.value === '' ? undefined : Math.max(0, Math.min(9, parseInt(e.target.value, 10) || 0)) })}
            placeholder="any"
            className="mt-0.5 h-6 px-1.5"
          />
        </label>
        <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded col-span-2 mt-3">
          <input
            type="checkbox"
            checked={constraints.ritualOnly ?? false}
            onChange={(e) => set({ ritualOnly: e.target.checked || undefined })}
            className="accent-oxblood"
          />
          Ritual spells only
        </label>
      </div>

      <div>
        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded mb-0.5">Schools</div>
        <div className="flex flex-wrap gap-1">
          {SPELL_SCHOOLS.map((sch) => {
            const on = (constraints.schools ?? []).includes(sch);
            return (
              <button
                key={sch}
                type="button"
                onClick={() => toggleSchool(sch)}
                className={`rounded-sm border px-1.5 py-0.5 text-[0.65rem] ${
                  on ? 'border-oxblood bg-oxblood/15 text-oxblood-deep'
                     : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink'
                }`}
              >
                {sch}
              </button>
            );
          })}
        </div>
        {(constraints.schools ?? []).length === 0 && (
          <p className="text-[0.6rem] italic text-ink-faded mt-0.5">Any school.</p>
        )}
      </div>

      <div>
        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded mb-0.5">Class lists</div>
        {classOptions.length === 0 ? (
          <p className="text-[0.6rem] italic text-ink-faded">
            No class lists declared on library spells yet. Add classes via each spell's "Spell lists" field.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1">
            {classOptions.map((cls) => {
              const on = (constraints.classes ?? []).includes(cls);
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => toggleClass(cls)}
                  className={`rounded-sm border px-1.5 py-0.5 text-[0.65rem] ${
                    on ? 'border-oxblood bg-oxblood/15 text-oxblood-deep'
                       : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink'
                  }`}
                >
                  {cls}
                </button>
              );
            })}
          </div>
        )}
        {(constraints.classes ?? []).length === 0 && classOptions.length > 0 && (
          <p className="text-[0.6rem] italic text-ink-faded mt-0.5">Any class list.</p>
        )}
      </div>

      <p className="text-[0.6rem] italic text-ink-faded">
        {matches} matching spell{matches === 1 ? '' : 's'} in the library.
      </p>
    </div>
  );
};

// Pure helper — exported so the character-side picker can reuse it.
export const spellMatchesConstraints = (
  sp: { level: number; school: SpellSchool; ritual?: boolean; spellLists?: string[] },
  c: SpellChoiceConstraints,
): boolean => {
  if (c.minLevel !== undefined && sp.level < c.minLevel) return false;
  if (c.maxLevel !== undefined && sp.level > c.maxLevel) return false;
  if (c.ritualOnly && !sp.ritual) return false;
  if (c.schools && c.schools.length && !c.schools.includes(sp.school)) return false;
  if (c.classes && c.classes.length) {
    const lists = sp.spellLists ?? [];
    if (!c.classes.some((cls) => lists.includes(cls))) return false;
  }
  return true;
};
