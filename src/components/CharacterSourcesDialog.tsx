import { useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ArrowDown, ArrowUp, Layers, RotateCcw } from 'lucide-react';
import type { Character } from '@/lib/types';
import { useAppStore } from '@/lib/store';
import {
  DEFAULT_HOMEBREW_SOURCE,
  DEFAULT_SRD_SOURCE,
  getAllLibrarySources,
  getCharacterEnabledSources,
} from '@/lib/sources';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  character: Character;
}

export const CharacterSourcesDialog = ({ open, onOpenChange, character }: Props) => {
  const library = useAppStore((s) => s.library);
  const updateCharacter = useAppStore((s) => s.updateCharacter);

  const allSources = useMemo(() => getAllLibrarySources(library), [library]);
  const enabled = useMemo(() => getCharacterEnabledSources(character), [character]);

  const setEnabled = (next: string[]) => {
    updateCharacter(character.id, { enabledSources: next });
  };

  const toggleSource = (src: string) => {
    if (enabled.includes(src)) {
      if (enabled.length <= 1) return; // keep at least 1 source active
      setEnabled(enabled.filter((s) => s !== src));
    } else {
      // Newly enabled source goes at the top (highest priority)
      setEnabled([src, ...enabled]);
    }
  };

  const movePriority = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= enabled.length) return;
    const next = [...enabled];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setEnabled(next);
  };

  const inactiveSources = allSources.filter((s) => !enabled.includes(s));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-parchment border-ink/40">
        <DialogHeader>
          <DialogTitle className="font-display text-lg text-ink flex items-center gap-2">
            <Layers className="h-4 w-4 text-oxblood-deep" />
            Enabled Sources — {character.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-ink-faded">
            Sources higher in the list take priority when two packs define the same rule, class, or spell (e.g. put{' '}
            <strong>2014 5e</strong> or <strong>House Rules</strong> above <strong>2024 SRD</strong>).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display uppercase tracking-wider text-[0.68rem] text-oxblood-deep">
                Active Sources (Priority Order)
              </span>
              <button
                type="button"
                onClick={() => setEnabled([DEFAULT_HOMEBREW_SOURCE, DEFAULT_SRD_SOURCE])}
                className="inline-flex items-center gap-1 text-[0.68rem] text-ink-faded hover:text-oxblood-deep"
                title="Reset to default (Homebrew + 2024 SRD)"
              >
                <RotateCcw className="h-3 w-3" /> Reset Default
              </button>
            </div>
            <div className="rounded border border-ink/25 bg-parchment-light divide-y divide-ink/10">
              {enabled.map((src, idx) => (
                <div key={src} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked
                      onChange={() => toggleSource(src)}
                      disabled={enabled.length <= 1}
                      className="accent-oxblood"
                    />
                    <span className="font-display text-xs text-ink truncate">{src}</span>
                    {idx === 0 && (
                      <span className="rounded bg-oxblood/15 px-1.5 py-0.2 text-[0.6rem] font-display text-oxblood-deep">
                        Highest
                      </span>
                    )}
                  </label>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePriority(idx, -1)}
                      className="rounded p-1 text-ink-faded hover:bg-secondary disabled:opacity-30"
                      title="Move higher priority"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === enabled.length - 1}
                      onClick={() => movePriority(idx, 1)}
                      className="rounded p-1 text-ink-faded hover:bg-secondary disabled:opacity-30"
                      title="Move lower priority"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {inactiveSources.length > 0 && (
            <div className="space-y-1.5">
              <span className="font-display uppercase tracking-wider text-[0.68rem] text-ink-faded">
                Available Sources (Disabled)
              </span>
              <div className="rounded border border-ink/20 bg-parchment-light/60 divide-y divide-ink/10">
                {inactiveSources.map((src) => (
                  <label
                    key={src}
                    className="flex items-center gap-2 px-2.5 py-1.5 cursor-pointer select-none hover:bg-secondary/40"
                  >
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => toggleSource(src)}
                      className="accent-oxblood"
                    />
                    <span className="font-display text-xs text-ink-faded">{src}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
            >
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
