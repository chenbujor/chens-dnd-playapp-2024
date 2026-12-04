import { Input } from '@/components/ui/input';
import type { ResourceCost } from '@/lib/types';
import { Zap } from 'lucide-react';

export interface ResourceOption {
  id: string;
  name: string;
}

interface Props {
  value: ResourceCost | undefined;
  onChange: (next: ResourceCost | undefined) => void;
  resources: ResourceOption[];
  label?: string;
}

/**
 * Compact selector for assigning a unique/special resource cost
 * (e.g. "Consumes 2 Aether Points" or "Consumes 1 Focus Point")
 * to a feature, granted action, custom action, weapon attack, or spell.
 */
export const ResourceCostPicker = ({
  value,
  onChange,
  resources,
  label = 'Consumes Resource',
}: Props) => {
  const selectedId = value?.resourceId ?? '';
  const hasSelectedInList = !selectedId || resources.some((r) => r.id === selectedId);

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-sm border border-ink/20 bg-parchment/70 px-2 py-1 text-xs">
      <Zap className="h-3 w-3 text-oxblood-deep shrink-0" />
      <span className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded">
        {label}:
      </span>
      <select
        value={selectedId}
        onChange={(e) => {
          const id = e.target.value;
          if (!id) {
            onChange(undefined);
            return;
          }
          const found = resources.find((r) => r.id === id);
          onChange({
            resourceId: id,
            resourceName: found?.name ?? value?.resourceName ?? id,
            amount: Math.max(1, value?.amount ?? 1),
          });
        }}
        className="h-6 flex-1 min-w-[130px] rounded-sm border border-ink/30 bg-parchment-light px-1.5 text-xs text-ink"
      >
        <option value="">— None —</option>
        {resources.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
        {!hasSelectedInList && selectedId && (
          <option value={selectedId}>{value?.resourceName ?? selectedId}</option>
        )}
      </select>
      {selectedId && (
        <label className="flex items-center gap-1 text-[0.65rem] text-ink-faded">
          <span>Cost:</span>
          <Input
            type="number"
            min={1}
            max={99}
            value={value?.amount ?? 1}
            onChange={(e) =>
              onChange({
                resourceId: selectedId,
                resourceName: value?.resourceName,
                amount: Math.max(1, parseInt(e.target.value || '1', 10)),
              })
            }
            className="h-6 w-12 px-1 text-center font-display text-xs bg-parchment-light"
          />
        </label>
      )}
    </div>
  );
};
