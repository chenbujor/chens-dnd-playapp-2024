import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  ABILITY_KEYS,
  type AbilityKey,
  type CreatureAction,
  type CreatureEntry,
  type CreatureSize,
  type CreatureTrait,
} from '@/lib/types';

const SIZES: CreatureSize[] = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];
const ACTION_SLOTS: { value: CreatureAction['slot']; label: string }[] = [
  { value: 'action', label: 'Action' },
  { value: 'bonus', label: 'Bonus Action' },
  { value: 'reaction', label: 'Reaction' },
  { value: 'special', label: 'Special / Legendary' },
];

const csvToList = (v: string) =>
  v
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const listToCsv = (arr?: string[]) => (arr ?? []).join(', ');

/** Keeps local draft text while typing so commas and spaces are never eaten mid-keystroke. */
const CsvInput = ({
  values,
  onCommit,
  placeholder,
}: {
  values?: string[];
  onCommit: (next: string[]) => void;
  placeholder?: string;
}) => {
  const joined = listToCsv(values);
  const [draft, setDraft] = useState(joined);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(joined);
  }, [joined, focused]);

  return (
    <Input
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(csvToList(e.target.value));
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = csvToList(draft);
        onCommit(parsed);
        setDraft(listToCsv(parsed));
      }}
      placeholder={placeholder}
      className="h-7 text-xs bg-parchment"
    />
  );
};

const formatSkillsMap = (skills?: Record<string, number>) =>
  Object.entries(skills ?? {})
    .map(([k, v]) => `${k} ${v >= 0 ? `+${v}` : v}`)
    .join(', ');

const parseSkillsMap = (raw: string): Record<string, number> | undefined => {
  const out: Record<string, number> = {};
  for (const part of raw.split(',')) {
    const m = part.trim().match(/^(.+?)\s+([+-]?\d+)$/);
    if (m) {
      const name = m[1].trim();
      const val = parseInt(m[2], 10);
      if (name && !Number.isNaN(val)) out[name] = val;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
};

const SkillsInput = ({
  skills,
  onCommit,
}: {
  skills?: Record<string, number>;
  onCommit: (next: Record<string, number> | undefined) => void;
}) => {
  const joined = formatSkillsMap(skills);
  const [draft, setDraft] = useState(joined);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(joined);
  }, [joined, focused]);

  return (
    <Input
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(parseSkillsMap(e.target.value));
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseSkillsMap(draft);
        onCommit(parsed);
        setDraft(formatSkillsMap(parsed));
      }}
      placeholder="Perception +5, Stealth +7"
      className="h-7 text-xs bg-parchment"
    />
  );
};

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

interface Props {
  creature: CreatureEntry;
  onChange: (patch: Partial<CreatureEntry>) => void;
}

export const CreatureStatblockEditor = ({ creature, onChange }: Props) => {
  const speed = creature.speed ?? {};
  const abilities = creature.abilities ?? { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const traits = creature.traits ?? [];
  const actions = creature.actions ?? [];

  const updateSpeed = (key: keyof NonNullable<CreatureEntry['speed']>, value: number | boolean | undefined) => {
    onChange({ speed: { ...speed, [key]: value } });
  };

  const updateAbility = (ab: AbilityKey, val: number) => {
    onChange({ abilities: { ...abilities, [ab]: Math.max(1, Math.min(30, val)) } });
  };

  const updateTrait = (id: string, patch: Partial<CreatureTrait>) => {
    onChange({ traits: traits.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  };

  const removeTrait = (id: string) => {
    onChange({ traits: traits.filter((t) => t.id !== id) });
  };

  const addTrait = () => {
    onChange({ traits: [...traits, { id: uid(), name: 'New Trait', description: '' }] });
  };

  const updateAction = (id: string, patch: Partial<CreatureAction>) => {
    onChange({ actions: actions.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  };

  const removeAction = (id: string) => {
    onChange({ actions: actions.filter((a) => a.id !== id) });
  };

  const addAction = (slot: CreatureAction['slot'] = 'action') => {
    onChange({
      actions: [
        ...actions,
        {
          id: uid(),
          name: 'New Attack / Action',
          slot,
          reachOrRange: '5 ft.',
          description: '',
        },
      ],
    });
  };

  return (
    <div className="space-y-3 text-xs">
      {/* Row 1: Identity */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div className="col-span-2">
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">Name</label>
          <Input
            value={creature.name}
            onChange={(e) => onChange({ name: e.target.value })}
            className="h-7 text-xs bg-parchment"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">Size</label>
          <select
            value={creature.size}
            onChange={(e) => onChange({ size: e.target.value as CreatureSize })}
            className="h-7 w-full rounded border border-input bg-parchment px-1.5 text-xs"
          >
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">Type</label>
          <Input
            value={creature.creatureType}
            onChange={(e) => onChange({ creatureType: e.target.value })}
            placeholder="Beast, Fey..."
            className="h-7 text-xs bg-parchment"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">CR</label>
          <Input
            value={creature.cr ?? ''}
            onChange={(e) => onChange({ cr: e.target.value })}
            placeholder="1/4, 1, None..."
            className="h-7 text-xs bg-parchment"
          />
        </div>
      </div>

      {/* Row 2: AC, HP & Scaling Formulas */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">Base AC</label>
          <Input
            type="number"
            value={creature.ac}
            onChange={(e) => onChange({ ac: parseInt(e.target.value || '10', 10) })}
            className="h-7 text-xs bg-parchment text-center font-mono"
          />
        </div>
        <div className="col-span-2">
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            AC Formula <span className="normal-case italic">(opt, e.g. 13 + WIS)</span>
          </label>
          <Input
            value={creature.acFormula ?? ''}
            onChange={(e) => onChange({ acFormula: e.target.value || undefined })}
            placeholder="13 + WIS or 10 + SLOT"
            className="h-7 text-xs bg-parchment font-mono"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">Base HP</label>
          <Input
            type="number"
            value={creature.hpMax}
            onChange={(e) => onChange({ hpMax: Math.max(1, parseInt(e.target.value || '1', 10)) })}
            className="h-7 text-xs bg-parchment text-center font-mono"
          />
        </div>
        <div className="col-span-2">
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            HP Formula <span className="normal-case italic">(opt, e.g. 5 + 5 * LEVEL)</span>
          </label>
          <Input
            value={creature.hpFormula ?? ''}
            onChange={(e) => onChange({ hpFormula: e.target.value || undefined })}
            placeholder="5 + 5 * LEVEL"
            className="h-7 text-xs bg-parchment font-mono"
          />
        </div>
      </div>

      {/* Row 3: Alignment, Hit Dice, AC Note, Initiative */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">Alignment</label>
          <Input
            value={creature.alignment ?? ''}
            onChange={(e) => onChange({ alignment: e.target.value || undefined })}
            placeholder="Neutral, Unaligned..."
            className="h-7 text-xs bg-parchment"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">Hit Dice</label>
          <Input
            value={creature.hitDice ?? ''}
            onChange={(e) => onChange({ hitDice: e.target.value || undefined })}
            placeholder="LEVEL d8, 4d8 + 4"
            className="h-7 text-xs bg-parchment font-mono"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">AC Note</label>
          <Input
            value={creature.acNote ?? ''}
            onChange={(e) => onChange({ acNote: e.target.value || undefined })}
            placeholder="Natural Armor"
            className="h-7 text-xs bg-parchment"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Init Override
          </label>
          <Input
            type="number"
            value={creature.initiativeBonus ?? ''}
            onChange={(e) =>
              onChange({
                initiativeBonus: e.target.value === '' ? undefined : parseInt(e.target.value, 10),
              })
            }
            placeholder="Auto (DEX)"
            className="h-7 text-xs bg-parchment font-mono"
          />
        </div>
      </div>

      {/* Row 4: Speeds */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 items-end">
        {(
          [
            { key: 'walk', label: 'Walk (ft)' },
            { key: 'fly', label: 'Fly (ft)' },
            { key: 'swim', label: 'Swim (ft)' },
            { key: 'climb', label: 'Climb (ft)' },
            { key: 'burrow', label: 'Burrow (ft)' },
          ] as const
        ).map((sp) => (
          <div key={sp.key}>
            <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
              {sp.label}
            </label>
            <Input
              type="number"
              min={0}
              value={(speed[sp.key] as number | undefined) ?? ''}
              onChange={(e) =>
                updateSpeed(sp.key, e.target.value === '' ? undefined : Math.max(0, parseInt(e.target.value, 10)))
              }
              className="h-7 text-xs bg-parchment text-center font-mono"
            />
          </div>
        ))}
        <label className="inline-flex items-center gap-1.5 h-7 text-xs text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(speed.hover)}
            onChange={(e) => updateSpeed('hover', e.target.checked || undefined)}
            className="accent-oxblood"
          />
          <span>Hover</span>
        </label>
      </div>

      {/* Row 5: Abilities, Save Proficiency & Save Overrides */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {ABILITY_KEYS.map((ab) => {
            const isProfSave = Boolean(creature.proficientSaves?.includes(ab));
            const saveOverride = creature.savingThrows?.[ab];
            return (
              <div key={ab} className="text-center space-y-1 rounded-sm border border-ink/15 bg-parchment/50 p-1">
                <label className="text-[0.65rem] uppercase font-display font-bold text-ink-faded">
                  {ab.toUpperCase()}
                </label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={abilities[ab]}
                  onChange={(e) => updateAbility(ab, parseInt(e.target.value || '10', 10))}
                  className="h-7 text-xs bg-parchment text-center font-mono"
                />
                <div className="flex items-center justify-between gap-1 pt-0.5">
                  <label
                    className="inline-flex items-center gap-0.5 text-[0.6rem] text-ink-faded cursor-pointer"
                    title={`Proficient in ${ab.toUpperCase()} saves`}
                  >
                    <input
                      type="checkbox"
                      checked={isProfSave}
                      onChange={(e) => {
                        const prev = creature.proficientSaves ?? [];
                        const next = e.target.checked
                          ? Array.from(new Set([...prev, ab]))
                          : prev.filter((k) => k !== ab);
                        onChange({ proficientSaves: next.length > 0 ? next : undefined });
                      }}
                      className="accent-oxblood h-3 w-3"
                    />
                    <span>Prof</span>
                  </label>
                  <input
                    type="number"
                    value={saveOverride ?? ''}
                    onChange={(e) => {
                      const nextSaves = { ...(creature.savingThrows ?? {}) };
                      if (e.target.value === '') {
                        delete nextSaves[ab];
                      } else {
                        const v = parseInt(e.target.value, 10);
                        if (!Number.isNaN(v)) nextSaves[ab] = v;
                      }
                      onChange({
                        savingThrows: Object.keys(nextSaves).length > 0 ? nextSaves : undefined,
                      });
                    }}
                    placeholder="Save"
                    title={`Explicit ${ab.toUpperCase()} save bonus override`}
                    className="w-11 h-5 rounded border border-input bg-parchment px-1 text-center font-mono text-[0.65rem]"
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-4 text-[0.7rem] text-ink">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(creature.addMasterPbToChecks)}
              onChange={(e) => onChange({ addMasterPbToChecks: e.target.checked || undefined })}
              className="accent-oxblood"
            />
            <span>Add Master PB to Ability Checks (Primal Bond)</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(creature.addMasterPbToSaves)}
              onChange={(e) => onChange({ addMasterPbToSaves: e.target.checked || undefined })}
              className="accent-oxblood"
            />
            <span>Add Master PB to Saving Throws</span>
          </label>
        </div>
      </div>

      {/* Row 6: Senses, Vision, Languages, Defenses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Senses / Vision (comma-separated)
          </label>
          <CsvInput
            values={creature.senses}
            onCommit={(senses) => onChange({ senses })}
            placeholder="Darkvision 60 ft., Blindsight 30 ft."
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Languages (comma-separated)
          </label>
          <CsvInput
            values={creature.languages}
            onCommit={(languages) => onChange({ languages })}
            placeholder="Understands the languages you know"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Skills (e.g. Perception +5, Stealth +7)
          </label>
          <SkillsInput
            skills={creature.skills}
            onCommit={(skills) => onChange({ skills })}
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Passive Perception Override
          </label>
          <Input
            type="number"
            value={creature.passivePerception ?? ''}
            onChange={(e) =>
              onChange({
                passivePerception: e.target.value === '' ? undefined : parseInt(e.target.value, 10),
              })
            }
            placeholder="Auto (10 + WIS)"
            className="h-7 text-xs bg-parchment font-mono"
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Resistances (comma-separated)
          </label>
          <CsvInput
            values={creature.resistances}
            onCommit={(resistances) => onChange({ resistances })}
            placeholder="Fire, Cold..."
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Damage Immunities (comma-separated)
          </label>
          <CsvInput
            values={creature.immunities}
            onCommit={(immunities) => onChange({ immunities })}
            placeholder="Poison, Psychic..."
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Condition Immunities (comma-separated)
          </label>
          <CsvInput
            values={creature.conditionImmunities}
            onCommit={(conditionImmunities) => onChange({ conditionImmunities })}
            placeholder="Charmed, Frightened, Poisoned..."
          />
        </div>
        <div>
          <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
            Vulnerabilities (comma-separated)
          </label>
          <CsvInput
            values={creature.vulnerabilities}
            onCommit={(vulnerabilities) => onChange({ vulnerabilities })}
            placeholder="Fire..."
          />
        </div>
      </div>

      {/* Traits */}
      <div className="space-y-1.5 border-t border-ink/15 pt-2">
        <div className="flex items-center justify-between">
          <span className="text-[0.68rem] font-display uppercase tracking-wider font-bold text-oxblood-deep">
            Traits ({traits.length})
          </span>
          <Button type="button" size="sm" variant="outline" onClick={addTrait} className="h-6 px-2 text-[0.68rem]">
            <Plus className="h-3 w-3 mr-1" /> Trait
          </Button>
        </div>
        {traits.map((t) => (
          <div key={t.id} className="rounded-sm border border-ink/15 bg-parchment/70 p-2 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Input
                value={t.name}
                onChange={(e) => updateTrait(t.id, { name: e.target.value })}
                placeholder="Trait name"
                className="h-6 text-xs font-display font-semibold bg-parchment-light flex-1"
              />
              <button
                type="button"
                onClick={() => removeTrait(t.id)}
                className="p-1 text-ink-faded hover:text-destructive"
                title="Remove trait"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              value={t.description}
              onChange={(e) => updateTrait(t.id, { description: e.target.value })}
              rows={2}
              placeholder="Trait description..."
              className="w-full rounded-sm border border-input px-2 py-1 text-xs bg-parchment-light min-h-[44px]"
            />
          </div>
        ))}
      </div>

      {/* Actions / Bonus Actions / Reactions / Special */}
      <div className="space-y-1.5 border-t border-ink/15 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <span className="text-[0.68rem] font-display uppercase tracking-wider font-bold text-oxblood-deep">
            Actions, Bonus Actions, Reactions &amp; Special ({actions.length})
          </span>
          <div className="flex flex-wrap gap-1">
            {ACTION_SLOTS.map((sl) => (
              <Button
                key={sl.value}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => addAction(sl.value)}
                className="h-6 px-2 text-[0.65rem]"
              >
                <Plus className="h-3 w-3 mr-0.5" /> {sl.label}
              </Button>
            ))}
          </div>
        </div>
        {actions.map((a) => (
          <div key={a.id} className="rounded-sm border border-ink/15 bg-parchment/70 p-2 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Input
                value={a.name}
                onChange={(e) => updateAction(a.id, { name: e.target.value })}
                placeholder="Action name"
                className="h-6 text-xs font-display font-semibold bg-parchment-light flex-1 min-w-[120px]"
              />
              <select
                value={a.slot}
                onChange={(e) => updateAction(a.id, { slot: e.target.value as CreatureAction['slot'] })}
                className="h-6 rounded border border-input bg-parchment-light px-1.5 text-[0.7rem]"
              >
                {ACTION_SLOTS.map((sl) => (
                  <option key={sl.value} value={sl.value}>
                    {sl.label}
                  </option>
                ))}
              </select>
              <Input
                value={a.recharge ?? ''}
                onChange={(e) => updateAction(a.id, { recharge: e.target.value || undefined })}
                placeholder="Recharge / Uses"
                className="h-6 w-28 text-[0.7rem] bg-parchment-light"
              />
              <button
                type="button"
                onClick={() => removeAction(a.id)}
                className="p-1 text-ink-faded hover:text-destructive"
                title="Remove action"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
              <Input
                value={a.attackFormula ?? (a.attackBonus !== undefined ? String(a.attackBonus) : '')}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (!raw.trim()) {
                    updateAction(a.id, { attackFormula: undefined, attackBonus: undefined });
                  } else if (/^[+-]?\d+$/.test(raw)) {
                    updateAction(a.id, { attackBonus: parseInt(raw, 10), attackFormula: undefined });
                  } else {
                    updateAction(a.id, { attackFormula: raw, attackBonus: undefined });
                  }
                }}
                placeholder="Atk (+5 or SPELL_ATK)"
                className="h-6 text-[0.7rem] font-mono bg-parchment-light"
              />
              <Input
                value={a.reachOrRange ?? ''}
                onChange={(e) => updateAction(a.id, { reachOrRange: e.target.value || undefined })}
                placeholder="Reach/Range (5 ft.)"
                className="h-6 text-[0.7rem] bg-parchment-light"
              />
              <Input
                value={
                  a.damageFormula ??
                  (a.damageDice
                    ? `${a.damageDice}${
                        a.damageBonus
                          ? a.damageBonus > 0
                            ? ` + ${a.damageBonus}`
                            : ` - ${Math.abs(a.damageBonus)}`
                          : ''
                      }`
                    : '')
                }
                onChange={(e) =>
                  updateAction(a.id, {
                    damageFormula: e.target.value || undefined,
                    damageDice: undefined,
                    damageBonus: undefined,
                  })
                }
                placeholder="Dmg (1d8 + 2 + WIS)"
                className="h-6 text-[0.7rem] font-mono bg-parchment-light"
              />
              <Input
                value={a.damageType ?? ''}
                onChange={(e) => updateAction(a.id, { damageType: e.target.value || undefined })}
                placeholder="Damage Type"
                className="h-6 text-[0.7rem] bg-parchment-light"
              />
              <Input
                value={a.saveDcFormula ?? (a.saveDc !== undefined ? String(a.saveDc) : '')}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (!raw.trim()) {
                    updateAction(a.id, { saveDcFormula: undefined, saveDc: undefined });
                  } else if (/^\d+$/.test(raw)) {
                    updateAction(a.id, { saveDc: parseInt(raw, 10), saveDcFormula: undefined });
                  } else {
                    updateAction(a.id, { saveDcFormula: raw, saveDc: undefined });
                  }
                }}
                placeholder="Save DC / SPELL_DC"
                className="h-6 text-[0.7rem] font-mono bg-parchment-light"
              />
              <select
                value={a.saveAbility ?? ''}
                onChange={(e) =>
                  updateAction(a.id, {
                    saveAbility: (e.target.value || undefined) as AbilityKey | undefined,
                  })
                }
                title="Saving Throw Ability"
                className="h-6 rounded border border-input bg-parchment-light px-1 text-[0.7rem]"
              >
                <option value="">Save —</option>
                {ABILITY_KEYS.map((ab) => (
                  <option key={ab} value={ab}>
                    {ab.toUpperCase()} Save
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={a.description}
              onChange={(e) => updateAction(a.id, { description: e.target.value })}
              rows={2}
              placeholder="Action details..."
              className="w-full rounded-sm border border-input px-2 py-1 text-xs bg-parchment-light min-h-[44px]"
            />
          </div>
        ))}
      </div>

      {/* Open Writable Notes */}
      <div className="border-t border-ink/15 pt-2">
        <label className="text-[0.65rem] uppercase tracking-wider text-ink-faded font-display">
          Open Notes / Spellcasting / Custom Rules
        </label>
        <textarea
          value={creature.notes ?? ''}
          onChange={(e) => onChange({ notes: e.target.value })}
          rows={3}
          placeholder="Write anything custom here (appearance, spellcasting, special rules, RP notes)..."
          className="w-full rounded-sm border border-input px-2.5 py-1.5 text-xs bg-parchment min-h-[60px]"
        />
      </div>
    </div>
  );
};
