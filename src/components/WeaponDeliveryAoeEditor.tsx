import {
  ABILITY_KEYS,
  WEAPON_AOE_SHAPES,
  type AbilityKey,
  type WeaponAoe,
  type WeaponAoeShape,
} from '@/lib/types';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface WeaponDeliveryAoeValue {
  attackMode?: 'attack' | 'save';
  saveAbility?: AbilityKey;
  saveDc?: number;
  saveHalfOnSuccess?: boolean;
  aoe?: WeaponAoe;
}

interface WeaponDeliveryAoeEditorProps {
  value: WeaponDeliveryAoeValue;
  onChange: (patch: Partial<WeaponDeliveryAoeValue>) => void;
  compact?: boolean;
}

export const WeaponDeliveryAoeEditor = ({
  value,
  onChange,
  compact = false,
}: WeaponDeliveryAoeEditorProps) => {
  const mode = value.attackMode ?? 'attack';
  const aoe = value.aoe;
  const inputH = compact ? 'h-7 text-xs' : 'h-8 text-xs';

  return (
    <div className="rounded-sm border border-ink/20 bg-parchment/60 p-2 space-y-2 text-xs">
      {/* Delivery Mode: Attack Roll vs Saving Throw */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded">
            Hit / Resolution
          </span>
          <div className="inline-flex rounded-sm border border-ink/30 overflow-hidden bg-parchment-light">
            <button
              type="button"
              onClick={() =>
                onChange({
                  attackMode: 'attack',
                  saveAbility: undefined,
                  saveDc: undefined,
                  saveHalfOnSuccess: undefined,
                })
              }
              className={cn(
                'px-2 py-0.5 text-[0.65rem] font-display transition-colors',
                mode === 'attack'
                  ? 'bg-oxblood text-primary-foreground font-semibold'
                  : 'text-ink-faded hover:text-ink',
              )}
            >
              Attack Roll
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  attackMode: 'save',
                  saveAbility: value.saveAbility ?? 'dex',
                  saveHalfOnSuccess: value.saveHalfOnSuccess ?? true,
                })
              }
              className={cn(
                'px-2 py-0.5 text-[0.65rem] font-display transition-colors border-l border-ink/25',
                mode === 'save'
                  ? 'bg-oxblood text-primary-foreground font-semibold'
                  : 'text-ink-faded hover:text-ink',
              )}
            >
              Saving Throw
            </button>
          </div>
        </div>

        {mode === 'save' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 items-end">
            <label className="text-[0.65rem] text-ink-faded">
              Target Save
              <select
                value={value.saveAbility ?? 'dex'}
                onChange={(e) => onChange({ saveAbility: e.target.value as AbilityKey })}
                className={cn(
                  'mt-0.5 block w-full rounded-sm border border-ink/35 bg-parchment-light px-1.5 text-ink',
                  inputH,
                )}
              >
                {ABILITY_KEYS.map((a) => (
                  <option key={a} value={a}>
                    {a.toUpperCase()} Save
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[0.65rem] text-ink-faded">
              Save DC (blank = auto)
              <Input
                type="number"
                min={1}
                value={value.saveDc ?? ''}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onChange({
                    saveDc: e.target.value === '' || Number.isNaN(n) || n <= 0 ? undefined : n,
                  });
                }}
                placeholder="8 + PB + mod"
                className={cn('mt-0.5 bg-parchment-light', inputH)}
              />
            </label>
            <label className="flex items-center gap-1.5 text-[0.68rem] text-ink pb-1.5 col-span-2 sm:col-span-1">
              <input
                type="checkbox"
                checked={value.saveHalfOnSuccess ?? false}
                onChange={(e) => onChange({ saveHalfOnSuccess: e.target.checked })}
                className="accent-oxblood"
              />
              Half dmg on save
            </label>
          </div>
        )}
      </div>

      {/* Area of Effect (Cone, Line, Sphere, Cube, Cylinder, Emanation) */}
      <div className="border-t border-ink/15 pt-1.5 space-y-1.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 items-end">
          <label className="text-[0.65rem] text-ink-faded">
            Area of Effect
            <select
              value={aoe?.shape ?? ''}
              onChange={(e) => {
                const shape = e.target.value as WeaponAoeShape | '';
                if (!shape) {
                  onChange({ aoe: undefined });
                } else {
                  onChange({
                    aoe: {
                      shape,
                      size: aoe?.size && aoe.size > 0 ? aoe.size : 15,
                      width: shape === 'line' ? (aoe?.width ?? 5) : undefined,
                    },
                  });
                }
              }}
              className={cn(
                'mt-0.5 block w-full rounded-sm border border-ink/35 bg-parchment-light px-1.5 text-ink',
                inputH,
              )}
            >
              <option value="">Single Target (None)</option>
              {WEAPON_AOE_SHAPES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          {aoe && (
            <label className="text-[0.65rem] text-ink-faded">
              {aoe.shape === 'sphere' || aoe.shape === 'cylinder' || aoe.shape === 'emanation'
                ? 'Radius (ft)'
                : aoe.shape === 'cube'
                ? 'Side (ft)'
                : 'Length (ft)'}
              <Input
                type="number"
                min={5}
                step={5}
                value={aoe.size || ''}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onChange({
                    aoe: {
                      ...aoe,
                      size: Number.isNaN(n) || n < 0 ? 0 : n,
                    },
                  });
                }}
                placeholder="15"
                className={cn('mt-0.5 bg-parchment-light', inputH)}
              />
            </label>
          )}

          {aoe?.shape === 'line' && (
            <label className="text-[0.65rem] text-ink-faded">
              Width (ft, opt)
              <Input
                type="number"
                min={5}
                step={5}
                value={aoe.width ?? ''}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onChange({
                    aoe: {
                      ...aoe,
                      width: e.target.value === '' || Number.isNaN(n) || n <= 0 ? undefined : n,
                    },
                  });
                }}
                placeholder="5"
                className={cn('mt-0.5 bg-parchment-light', inputH)}
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
};
