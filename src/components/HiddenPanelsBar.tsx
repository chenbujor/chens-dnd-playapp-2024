import { useMemo } from 'react';
import type { Character } from '@/lib/types';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Plus } from 'lucide-react';

export function useHiddenPanels(character: Character, tabKey: string) {
  const updateCharacter = useAppStore((s) => s.updateCharacter);

  const hiddenList = character.uiPrefs?.hiddenPanels?.[tabKey] ?? [];
  const hiddenSet = useMemo(() => new Set<string>(hiddenList), [hiddenList]);

  const setHiddenList = (next: string[]) => {
    const existing = character.uiPrefs?.hiddenPanels ?? {};
    updateCharacter(character.id, {
      uiPrefs: {
        ...(character.uiPrefs ?? {}),
        hiddenPanels: {
          ...existing,
          [tabKey]: next,
        },
      },
    });
  };

  const isHidden = (panelId: string) => hiddenSet.has(panelId);

  const hidePanel = (panelId: string) => {
    if (hiddenSet.has(panelId)) return;
    setHiddenList([...hiddenList, panelId]);
  };

  const unhidePanel = (panelId: string) => {
    if (!hiddenSet.has(panelId)) return;
    setHiddenList(hiddenList.filter((id) => id !== panelId));
  };

  const showAll = () => {
    if (hiddenList.length === 0) return;
    setHiddenList([]);
  };

  return { hiddenList, hiddenSet, isHidden, hidePanel, unhidePanel, showAll };
}

/**
 * Only renders when Edit Mode (`sheetEditMode`) is enabled, keeping play mode clean and unobstructed.
 */
export const HidePanelButton = ({
  label,
  onHide,
}: {
  label: string;
  onHide: () => void;
}) => {
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  if (!sheetEditMode) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onHide();
      }}
      className="rounded-sm border border-ink/25 bg-parchment-light p-1 text-ink-faded hover:text-oxblood-deep hover:border-oxblood/40 shrink-0 transition-colors"
      title={`Hide ${label}`}
      aria-label={`Hide ${label}`}
    >
      <EyeOff className="h-3 w-3" />
    </button>
  );
};

/**
 * Only renders when Edit Mode (`sheetEditMode`) is enabled and at least one panel/feature is hidden.
 */
export const HiddenPanelsBar = ({
  items,
  onUnhide,
  onShowAll,
}: {
  items: { id: string; label: string }[];
  onUnhide: (id: string) => void;
  onShowAll: () => void;
}) => {
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  if (!sheetEditMode || items.length === 0) return null;
  return (
    <div className="mt-3 rounded-md border border-dashed border-ink/30 bg-parchment-light/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-display text-[0.7rem] uppercase tracking-wider text-ink-faded">
          Hidden:
        </span>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onUnhide(item.id)}
            className="inline-flex items-center gap-1 rounded-sm border border-ink/30 bg-parchment px-2 py-0.5 text-xs font-display text-ink hover:border-oxblood/50 hover:text-oxblood-deep transition-colors"
            title={`Unhide ${item.label}`}
          >
            <Plus className="h-3 w-3" /> {item.label}
          </button>
        ))}
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={onShowAll}
        className="h-6 px-2 text-[0.7rem] font-display border-ink/35 bg-parchment hover:bg-secondary"
      >
        <Eye className="mr-1 h-3 w-3" /> Show All
      </Button>
    </div>
  );
};
