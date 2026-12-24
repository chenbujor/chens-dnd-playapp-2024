import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export const CASTING_TIME_PRESETS = [
  'Action',
  'Bonus Action',
  'Reaction',
  '1 minute',
  '10 minutes',
  '1 hour',
  '8 hours',
  '24 hours',
  'Special',
] as const;

const CUSTOM_SENTINEL = '__custom__';

interface CastingTimePickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  compact?: boolean;
}

export const CastingTimePicker = ({
  value,
  onChange,
  className,
  compact = false,
}: CastingTimePickerProps) => {
  const isPreset = (CASTING_TIME_PRESETS as readonly string[]).includes(value);
  const [forceCustom, setForceCustom] = useState(!isPreset && value.trim().length > 0);
  const showCustom = forceCustom || (!isPreset && value.trim().length > 0);

  return (
    <div className={cn('space-y-1', className)}>
      <select
        value={showCustom ? CUSTOM_SENTINEL : isPreset ? value : 'Action'}
        onChange={(e) => {
          const v = e.target.value;
          if (v === CUSTOM_SENTINEL) {
            setForceCustom(true);
            if (isPreset) onChange('');
          } else {
            setForceCustom(false);
            onChange(v);
          }
        }}
        className={cn(
          'block w-full rounded-sm border border-ink/40 bg-parchment-light px-2 text-ink',
          compact ? 'h-8 text-xs' : 'h-9 text-sm',
        )}
      >
        {CASTING_TIME_PRESETS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
        <option value={CUSTOM_SENTINEL}>Custom…</option>
      </select>
      {showCustom && (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. Reaction (when hit), 12 hours…"
          className={cn(
            'bg-parchment-light text-ink',
            compact ? 'h-8 text-xs' : 'h-8 text-sm',
          )}
          autoFocus
        />
      )}
    </div>
  );
};
