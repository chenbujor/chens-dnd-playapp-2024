import type { InventoryItem, ReloadCost, WeaponAmmo, WeaponAmmoMode } from '@/lib/types';
import { useAppStore, findMatchingAmmoItem } from '@/lib/store';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Crosshair, RotateCcw, Plus, Minus, Package, Link2 } from 'lucide-react';
import { toast } from 'sonner';

const RELOAD_LABELS: Record<ReloadCost, string> = {
  free: 'Free',
  attack: '1 Attack',
  bonus: 'Bonus Action',
  action: 'Action',
};

const AMMO_PRESETS: Array<{ label: string; ammo: WeaponAmmo }> = [
  {
    label: 'Bow (Arrows)',
    ammo: { mode: 'quiver', ammoType: 'Arrows', reserve: 20, recoverable: true, spentSinceRecover: 0 },
  },
  {
    label: 'Crossbow (Bolts)',
    ammo: {
      mode: 'loading',
      ammoType: 'Bolts',
      reserve: 19,
      capacity: 1,
      loaded: 1,
      reloadCost: 'free',
      recoverable: true,
      spentSinceRecover: 0,
    },
  },
  {
    label: 'Revolver (6-shot)',
    ammo: {
      mode: 'magazine',
      ammoType: 'Bullets',
      reserve: 18,
      capacity: 6,
      loaded: 6,
      reloadCost: 'bonus',
      recoverable: false,
    },
  },
  {
    label: 'Magazine (12-shot)',
    ammo: {
      mode: 'magazine',
      ammoType: 'Bullets',
      reserve: 24,
      capacity: 12,
      loaded: 12,
      reloadCost: 'action',
      recoverable: false,
    },
  },
];

interface CounterProps {
  characterId: string;
  item: InventoryItem;
  inventory: InventoryItem[];
  compact?: boolean;
}

/** Live interactive ammo counter for Quiver (Bows/Slings), Loading (Crossbows/Muskets), and Magazine-Fed weapons. */
export const WeaponAmmoCounter = ({ characterId, item, inventory, compact }: CounterProps) => {
  const fireWeaponAmmo = useAppStore((s) => s.fireWeaponAmmo);
  const reloadWeaponAmmo = useAppStore((s) => s.reloadWeaponAmmo);
  const recoverWeaponAmmo = useAppStore((s) => s.recoverWeaponAmmo);
  const adjustWeaponAmmoReserve = useAppStore((s) => s.adjustWeaponAmmoReserve);

  const ammo = item.weapon?.ammo;
  if (!ammo) return null;

  const linkedItem = ammo.ammoItemId
    ? inventory.find((i) => i.id === ammo.ammoItemId)
    : undefined;
  const reserve = linkedItem ? linkedItem.qty : Math.max(0, ammo.reserve ?? 0);
  const ammoLabel = linkedItem ? linkedItem.name : ammo.ammoType || 'Ammo';
  const spent = ammo.spentSinceRecover ?? 0;
  const recoverableHalf = Math.floor(spent / 2);

  const handleRecover = () => {
    const recovered = recoverWeaponAmmo(characterId, item.id);
    if (recovered > 0) {
      toast.success(`Recovered ${recovered} ${ammoLabel} (half of ${spent} fired)`);
    } else {
      toast.info(`Cleared ${spent} tracked shot${spent === 1 ? '' : 's'} (need 2+ fired to recover 1)`);
    }
  };

  // 1. QUIVER / POOL MODE (Bows, Slings, Blowguns, Thrown)
  if (ammo.mode === 'quiver') {
    return (
      <div
        className={cn(
          'flex flex-wrap items-center gap-1.5 rounded-sm border border-ink/20 bg-parchment-light/85 px-2 py-1',
          compact ? 'text-[0.65rem]' : 'text-xs',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="inline-flex items-center gap-1 font-display font-semibold text-ink">
          <Crosshair className="h-3 w-3 text-oxblood-deep" />
          {ammoLabel}:{' '}
          <span className={cn(reserve === 0 ? 'text-destructive' : 'text-oxblood-deep')}>
            {reserve}
          </span>
        </span>
        <button
          type="button"
          disabled={reserve <= 0}
          onClick={() => fireWeaponAmmo(characterId, item.id, 1)}
          className="rounded-sm border border-oxblood/50 bg-oxblood/15 px-2 py-0.5 font-display font-semibold text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40 transition-colors"
        >
          Shoot (−1)
        </button>
        <div className="inline-flex items-center gap-0.5">
          <button
            type="button"
            disabled={reserve <= 0}
            onClick={() => adjustWeaponAmmoReserve(characterId, item.id, -1)}
            className="rounded-sm border border-ink/30 px-1 py-0.5 text-ink-faded hover:text-ink disabled:opacity-35"
            title={`Remove 1 ${ammoLabel}`}
          >
            <Minus className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustWeaponAmmoReserve(characterId, item.id, 1)}
            className="rounded-sm border border-ink/30 px-1 py-0.5 text-ink-faded hover:text-forest"
            title={`Add 1 ${ammoLabel}`}
          >
            <Plus className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustWeaponAmmoReserve(characterId, item.id, 10)}
            className="rounded-sm border border-forest/35 px-1 py-0.2 text-[0.6rem] font-display text-forest hover:bg-forest/10"
            title={`Restock +10 ${ammoLabel}`}
          >
            +10
          </button>
        </div>
        {ammo.recoverable !== false && spent >= 2 && (
          <button
            type="button"
            onClick={handleRecover}
            className="ml-auto inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/10 px-1.5 py-0.5 font-display text-[0.62rem] font-semibold text-forest hover:bg-forest hover:text-primary-foreground transition-colors"
            title={`2024 PHB: Spend 1 minute after combat to recover half of your ${spent} expended ${ammoLabel}`}
          >
            <RotateCcw className="h-2.5 w-2.5" /> Recover ½ (+{recoverableHalf})
          </button>
        )}
      </div>
    );
  }

  // 2. LOADING / SINGLE-SHOT MODE (Crossbows, Muskets, Pistols)
  if (ammo.mode === 'loading') {
    const isLoaded = (ammo.loaded ?? 0) > 0;
    const reloadLabel = RELOAD_LABELS[ammo.reloadCost ?? 'free'];
    return (
      <div
        className={cn(
          'flex flex-wrap items-center gap-1.5 rounded-sm border border-ink/20 bg-parchment-light/85 px-2 py-1',
          compact ? 'text-[0.65rem]' : 'text-xs',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.2 font-display font-semibold',
            isLoaded
              ? 'border-forest/50 bg-forest/15 text-forest'
              : 'border-amber-700/50 bg-amber-500/15 text-amber-900',
          )}
        >
          <Crosshair className="h-3 w-3" />
          {isLoaded ? 'Loaded (1/1)' : 'Empty (0/1)'}
        </span>
        {isLoaded ? (
          <button
            type="button"
            onClick={() => fireWeaponAmmo(characterId, item.id, 1)}
            className="rounded-sm border border-oxblood/50 bg-oxblood/15 px-2 py-0.5 font-display font-semibold text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground transition-colors"
          >
            Fire
          </button>
        ) : (
          <button
            type="button"
            disabled={reserve <= 0}
            onClick={() => reloadWeaponAmmo(characterId, item.id)}
            className="rounded-sm border border-royal/50 bg-royal/15 px-2 py-0.5 font-display font-semibold text-royal hover:bg-royal hover:text-primary-foreground disabled:opacity-40 transition-colors"
            title={`Load 1 ${ammoLabel} (${reloadLabel})`}
          >
            Load ({reloadLabel})
          </button>
        )}
        <span className="text-ink-faded">
          {ammoLabel}: <strong className={cn(reserve === 0 ? 'text-destructive' : 'text-ink')}>{reserve}</strong>
        </span>
        <div className="inline-flex items-center gap-0.5">
          <button
            type="button"
            disabled={reserve <= 0}
            onClick={() => adjustWeaponAmmoReserve(characterId, item.id, -1)}
            className="rounded-sm border border-ink/30 px-1 py-0.5 text-ink-faded hover:text-ink disabled:opacity-35"
            title={`Remove 1 ${ammoLabel}`}
          >
            <Minus className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustWeaponAmmoReserve(characterId, item.id, 1)}
            className="rounded-sm border border-ink/30 px-1 py-0.5 text-ink-faded hover:text-forest"
            title={`Add 1 ${ammoLabel}`}
          >
            <Plus className="h-2.5 w-2.5" />
          </button>
        </div>
        {ammo.recoverable && spent >= 2 && (
          <button
            type="button"
            onClick={handleRecover}
            className="ml-auto inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/10 px-1.5 py-0.5 font-display text-[0.62rem] font-semibold text-forest hover:bg-forest hover:text-primary-foreground transition-colors"
            title={`Recover half of ${spent} fired ${ammoLabel}`}
          >
            <RotateCcw className="h-2.5 w-2.5" /> Recover ½ (+{recoverableHalf})
          </button>
        )}
      </div>
    );
  }

  // 3. MAGAZINE-FED / CYLINDER MODE (Repeating Crossbows, Revolvers, Rifles, Firearms)
  const cap = Math.max(1, ammo.capacity ?? 6);
  const loaded = Math.max(0, Math.min(cap, ammo.loaded ?? 0));
  const reloadLabel = RELOAD_LABELS[ammo.reloadCost ?? 'bonus'];
  const needed = cap - loaded;

  return (
    <div
      className={cn(
        'space-y-1.5 rounded-sm border border-ink/20 bg-parchment-light/85 px-2 py-1.5',
        compact ? 'text-[0.65rem]' : 'text-xs',
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 font-display font-semibold text-ink">
          <Crosshair className="h-3 w-3 text-oxblood-deep" />
          Mag:{' '}
          <span className={cn(loaded === 0 ? 'text-destructive' : 'text-oxblood-deep')}>
            {loaded}/{cap}
          </span>
        </span>

        {cap <= 12 ? (
          <div className="flex items-center gap-0.5" title={`${loaded} of ${cap} rounds loaded`}>
            {Array.from({ length: cap }, (_, idx) => (
              <span
                key={idx}
                className={cn(
                  'inline-block h-2.5 w-1.5 rounded-[1px] border transition-colors',
                  idx < loaded
                    ? 'border-oxblood bg-oxblood'
                    : 'border-ink/30 bg-parchment',
                )}
              />
            ))}
          </div>
        ) : (
          <div className="h-1.5 w-20 rounded-full bg-ink/15 overflow-hidden">
            <div
              className="h-full bg-oxblood transition-all"
              style={{ width: `${Math.round((loaded / cap) * 100)}%` }}
            />
          </div>
        )}

        <button
          type="button"
          disabled={loaded <= 0}
          onClick={() => fireWeaponAmmo(characterId, item.id, 1)}
          className="rounded-sm border border-oxblood/50 bg-oxblood/15 px-2 py-0.5 font-display font-semibold text-oxblood-deep hover:bg-oxblood hover:text-primary-foreground disabled:opacity-40 transition-colors"
        >
          Fire (−1)
        </button>

        {cap >= 6 && (
          <button
            type="button"
            disabled={loaded < 3}
            onClick={() => fireWeaponAmmo(characterId, item.id, 3)}
            className="rounded-sm border border-oxblood/40 bg-oxblood/10 px-1.5 py-0.5 font-display text-oxblood-deep hover:bg-oxblood/20 disabled:opacity-35 transition-colors"
            title="Fire a 3-round burst"
          >
            Burst (−3)
          </button>
        )}

        {needed > 0 && (
          <button
            type="button"
            disabled={reserve <= 0}
            onClick={() => reloadWeaponAmmo(characterId, item.id)}
            className={cn(
              'rounded-sm border px-2 py-0.5 font-display font-semibold transition-colors disabled:opacity-40',
              loaded === 0
                ? 'border-royal bg-royal text-primary-foreground hover:opacity-90'
                : 'border-royal/50 bg-royal/15 text-royal hover:bg-royal hover:text-primary-foreground',
            )}
            title={`Reload up to ${Math.min(needed, reserve)} ${ammoLabel} (${reloadLabel})`}
          >
            Reload ({reloadLabel})
          </button>
        )}

        <span className="ml-auto inline-flex items-center gap-1 text-ink-faded">
          <span>
            {ammoLabel}: <strong className={cn(reserve === 0 ? 'text-destructive' : 'text-ink')}>{reserve}</strong>
          </span>
          <button
            type="button"
            disabled={reserve <= 0}
            onClick={() => adjustWeaponAmmoReserve(characterId, item.id, -1)}
            className="rounded-sm border border-ink/30 px-1 py-0.5 hover:text-ink disabled:opacity-35"
            title={`Remove 1 ${ammoLabel}`}
          >
            <Minus className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustWeaponAmmoReserve(characterId, item.id, cap)}
            className="rounded-sm border border-forest/35 px-1 py-0.2 text-[0.6rem] font-display text-forest hover:bg-forest/10"
            title={`Add 1 full magazine (+${cap} ${ammoLabel})`}
          >
            +{cap}
          </button>
        </span>
      </div>
      {ammo.recoverable && spent >= 2 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleRecover}
            className="inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/10 px-1.5 py-0.5 font-display text-[0.62rem] font-semibold text-forest hover:bg-forest hover:text-primary-foreground transition-colors"
          >
            <RotateCcw className="h-2.5 w-2.5" /> Recover ½ (+{recoverableHalf})
          </button>
        </div>
      )}
    </div>
  );
};

interface EditorProps {
  value?: WeaponAmmo;
  onChange: (next: WeaponAmmo | undefined) => void;
  /** Optional character inventory items (non-weapons) that can be linked as the reserve ammo stack */
  inventory?: InventoryItem[];
  /** Optional callback to create a new ammo item in the character's inventory and link it immediately */
  onCreateAmmoItem?: (name: string, qty: number) => void;
}

/** Compact configuration editor for attaching Quiver, Loading, or Magazine-Fed ammo tracking to any weapon. */
export const WeaponAmmoEditor = ({ value, onChange, inventory, onCreateAmmoItem }: EditorProps) => {
  const mode: WeaponAmmoMode | 'none' = value?.mode ?? 'none';
  const linkableItems = (inventory ?? []).filter((i) => !i.weapon);

  const autoLinkIfPresent = (ammo: WeaponAmmo): WeaponAmmo => {
    if (ammo.ammoItemId && linkableItems.some((i) => i.id === ammo.ammoItemId)) return ammo;
    const match = findMatchingAmmoItem(inventory ?? [], ammo.ammoType);
    return match ? { ...ammo, ammoItemId: match.id, ammoType: match.name } : ammo;
  };

  const handleModeChange = (nextMode: WeaponAmmoMode | 'none') => {
    if (nextMode === 'none') {
      onChange(undefined);
      return;
    }
    if (nextMode === 'quiver') {
      onChange(
        autoLinkIfPresent({
          mode: 'quiver',
          ammoType: value?.ammoType || 'Arrows',
          ammoItemId: value?.ammoItemId,
          reserve: value?.reserve ?? 20,
          recoverable: value?.recoverable ?? true,
          spentSinceRecover: value?.spentSinceRecover ?? 0,
        }),
      );
    } else if (nextMode === 'loading') {
      onChange(
        autoLinkIfPresent({
          mode: 'loading',
          ammoType: value?.ammoType || 'Bolts',
          ammoItemId: value?.ammoItemId,
          reserve: value?.reserve ?? 19,
          capacity: 1,
          loaded: Math.min(1, value?.loaded ?? 1),
          reloadCost: value?.reloadCost ?? 'free',
          recoverable: value?.recoverable ?? true,
          spentSinceRecover: value?.spentSinceRecover ?? 0,
        }),
      );
    } else {
      const cap = Math.max(2, value?.capacity && value.capacity > 1 ? value.capacity : 6);
      onChange(
        autoLinkIfPresent({
          mode: 'magazine',
          ammoType: value?.ammoType || 'Bullets',
          ammoItemId: value?.ammoItemId,
          reserve: value?.reserve ?? cap * 3,
          capacity: cap,
          loaded: Math.min(cap, value?.loaded ?? cap),
          reloadCost: value?.reloadCost ?? 'bonus',
          recoverable: value?.recoverable ?? false,
          spentSinceRecover: value?.spentSinceRecover ?? 0,
        }),
      );
    }
  };

  return (
    <div className="rounded-sm border border-ink/20 bg-parchment-light/60 p-2 space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 font-display text-ink">
          <Crosshair className="h-3.5 w-3.5 text-oxblood-deep" />
          <span>Ammo Counter:</span>
          <select
            value={mode}
            onChange={(e) => handleModeChange(e.target.value as WeaponAmmoMode | 'none')}
            className="h-7 rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs font-sans"
          >
            <option value="none">None (Melee / Unlimited)</option>
            <option value="quiver">Quiver / Pool (Bow, Sling, Thrown)</option>
            <option value="loading">Loading / Single-Shot (Crossbow, Musket)</option>
            <option value="magazine">Magazine-Fed / Cylinder (Revolver, Repeating, Rifle)</option>
          </select>
        </label>
        <div className="flex flex-wrap gap-1">
          {AMMO_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(autoLinkIfPresent({ ...p.ammo }))}
              className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.5 text-[0.62rem] font-display text-ink-faded hover:text-oxblood-deep hover:border-oxblood/40"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {value && (
        <div className="grid gap-2 sm:grid-cols-4 pt-1 border-t border-ink/10">
          {inventory !== undefined && (
            <div className="sm:col-span-4 flex flex-wrap items-end gap-2">
              <label className="flex-1 min-w-[200px] text-[0.65rem] text-ink-faded">
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <Package className="h-3 w-3 text-oxblood-deep" /> Linked Inventory Ammo Item
                </span>
                <select
                  value={value.ammoItemId ?? ''}
                  onChange={(e) => {
                    const nextId = e.target.value || undefined;
                    const chosen = nextId ? linkableItems.find((i) => i.id === nextId) : undefined;
                    onChange({
                      ...value,
                      ammoItemId: nextId,
                      ammoType: chosen ? chosen.name : value.ammoType,
                    });
                  }}
                  className="mt-0.5 block w-full h-7 rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs text-ink"
                >
                  <option value="">
                    {linkableItems.length > 0
                      ? '— Not linked (auto-creates on save or pick item) —'
                      : '— No ammo items in inventory yet —'}
                  </option>
                  {linkableItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name} (qty: {it.qty})
                    </option>
                  ))}
                </select>
              </label>
              {onCreateAmmoItem && !value.ammoItemId && (
                <button
                  type="button"
                  onClick={() =>
                    onCreateAmmoItem(
                      value.ammoType.trim() || 'Arrows',
                      Math.max(1, value.reserve || 20),
                    )
                  }
                  className="h-7 inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/15 px-2 text-[0.68rem] font-display font-semibold text-forest hover:bg-forest hover:text-primary-foreground transition-colors"
                  title="Add this ammo stack to your Inventory and link it to this weapon"
                >
                  <Link2 className="h-3 w-3" /> Add &ldquo;{value.ammoType.trim() || 'Ammo'}&rdquo; to Inventory
                </button>
              )}
            </div>
          )}

          <label className="text-[0.65rem] text-ink-faded">
            Ammo Label
            <Input
              value={value.ammoType}
              onChange={(e) => onChange({ ...value, ammoType: e.target.value })}
              placeholder="Arrows, Bolts, Bullets..."
              className="mt-0.5 h-7 text-xs bg-parchment"
            />
          </label>

          {value.mode === 'magazine' && (
            <label className="text-[0.65rem] text-ink-faded">
              Magazine Capacity
              <Input
                type="number"
                min={2}
                max={200}
                value={value.capacity ?? 6}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  const cap = Number.isNaN(n) ? 6 : Math.max(2, Math.min(200, n));
                  onChange({
                    ...value,
                    capacity: cap,
                    loaded: Math.min(cap, value.loaded ?? cap),
                  });
                }}
                className="mt-0.5 h-7 text-xs bg-parchment"
              />
            </label>
          )}

          {(value.mode === 'loading' || value.mode === 'magazine') && (
            <label className="text-[0.65rem] text-ink-faded">
              Reload Cost
              <select
                value={value.reloadCost ?? (value.mode === 'loading' ? 'free' : 'bonus')}
                onChange={(e) => onChange({ ...value, reloadCost: e.target.value as ReloadCost })}
                className="mt-0.5 block w-full h-7 rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
              >
                <option value="free">Free (Loading)</option>
                <option value="attack">1 Attack</option>
                <option value="bonus">Bonus Action</option>
                <option value="action">Action</option>
              </select>
            </label>
          )}

          {!value.ammoItemId && (
            <label className="text-[0.65rem] text-ink-faded">
              Starting Qty
              <Input
                type="number"
                min={0}
                value={value.reserve ?? 0}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onChange({ ...value, reserve: Number.isNaN(n) ? 0 : Math.max(0, n) });
                }}
                className="mt-0.5 h-7 text-xs bg-parchment"
              />
            </label>
          )}

          <label className="flex items-center gap-1.5 text-[0.68rem] text-ink self-end pb-1">
            <input
              type="checkbox"
              checked={value.recoverable ?? value.mode !== 'magazine'}
              onChange={(e) => onChange({ ...value, recoverable: e.target.checked })}
              className="accent-oxblood"
            />
            Recover ½ after combat
          </label>
        </div>
      )}
    </div>
  );
};
