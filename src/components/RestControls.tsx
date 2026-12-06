import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Moon, Sunrise, Undo2 } from 'lucide-react';
import type { Character } from '@/lib/types';
import type { Derived } from '@/lib/rules';
import { useAppStore } from '@/lib/store';
import { abilityMod } from '@/lib/rules';
import { toast } from 'sonner';

interface Props { character: Character; derived: Derived }

interface RestSnapshot {
  kind: 'short' | 'long';
  timestamp: number;
  character: Character;
}

// Keep the last pre-rest snapshot per character in memory so Undo survives closing drawers or switching tabs
const restUndoByChar = new Map<string, RestSnapshot>();

export const RestControls = ({ character: c, derived: d }: Props) => {
  const shortRest = useAppStore((s) => s.shortRest);
  const longRest = useAppStore((s) => s.longRest);
  const libraryClasses = useAppStore((s) => s.library.classes);
  const [open, setOpen] = useState(false);
  const [diceToSpend, setDiceToSpend] = useState(0);
  const [manualHeal, setManualHeal] = useState('');
  const [lastRestSnap, setLastRestSnap] = useState<RestSnapshot | null>(() => restUndoByChar.get(c.id) ?? null);

  useEffect(() => {
    setLastRestSnap(restUndoByChar.get(c.id) ?? null);
  }, [c.id]);

  const cls = libraryClasses.find((x) => x.id === c.classId);
  const die = d.hitDie;
  const conMod = abilityMod(d.effectiveAbilities.con);

  const savePreRestSnapshot = (kind: 'short' | 'long') => {
    const latest = useAppStore.getState().characters[c.id] ?? c;
    const snap: RestSnapshot = {
      kind,
      timestamp: Date.now(),
      character: JSON.parse(JSON.stringify(latest)),
    };
    restUndoByChar.set(c.id, snap);
    setLastRestSnap(snap);
  };

  const handleUndoRest = () => {
    const snap = restUndoByChar.get(c.id);
    if (!snap) return;
    useAppStore.setState((s) => ({
      characters: {
        ...s.characters,
        [c.id]: { ...snap.character, updatedAt: Date.now() },
      },
    }));
    restUndoByChar.delete(c.id);
    setLastRestSnap(null);
    toast.success(`Undid ${snap.kind === 'long' ? 'Long Rest' : 'Short Rest'} — restored previous HP, slots & resources`);
  };

  const handleShort = () => {
    const cap = Math.max(0, Math.min(diceToSpend, d.hitDiceRemaining));
    const parsedHeal = parseInt(manualHeal, 10);
    const healed = !Number.isNaN(parsedHeal) && parsedHeal > 0 ? parsedHeal : 0;
    savePreRestSnapshot('short');
    shortRest(c.id, { rolled: healed, count: cap });
    const msg =
      cap === 0 && healed === 0
        ? 'Short rest taken — short-rest resources restored'
        : healed > 0
        ? `Short rest: spent ${cap} d${die}${cap === 1 ? '' : 's'}, healed ${healed} HP`
        : `Short rest: spent ${cap} d${die}${cap === 1 ? '' : 's'} — roll & apply HP healing manually`;
    toast.success(msg, {
      action: { label: 'Undo', onClick: handleUndoRest },
    });
    setDiceToSpend(0);
    setManualHeal('');
    setOpen(false);
  };

  const handleLong = () => {
    savePreRestSnapshot('long');
    longRest(c.id);
    toast.success('Long rest taken — fully restored', {
      action: { label: 'Undo', onClick: handleUndoRest },
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="border-ink/40 bg-parchment-light hover:bg-secondary">
            <Sunrise className="mr-1.5 h-4 w-4" /> Short Rest
          </Button>
        </DialogTrigger>
        <DialogContent className="parchment-card">
          <DialogHeader>
            <DialogTitle className="font-display text-oxblood-deep">Short Rest</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-ink-faded">
            Roll your own hit dice (<strong className="text-ink">d{die}{conMod >= 0 ? `+${conMod}` : conMod}</strong> CON per die). Resets short-rest features
            {cls?.caster === 'pact' ? ' and pact slots' : ''}.
          </p>
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="text-sm w-36">Hit dice to spend:</span>
              <Input
                type="number"
                min={0}
                max={d.hitDiceRemaining}
                value={diceToSpend}
                onChange={(e) => setDiceToSpend(Math.max(0, Math.min(d.hitDiceRemaining, parseInt(e.target.value || '0', 10))))}
                className="w-20"
              />
              <span className="text-xs text-ink-faded">({d.hitDiceRemaining}/{d.hitDiceTotal} d{die} left)</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm w-36">HP rolled (optional):</span>
              <Input
                type="number"
                min={0}
                placeholder="0"
                value={manualHeal}
                onChange={(e) => setManualHeal(e.target.value)}
                className="w-20"
              />
              <span className="text-xs text-ink-faded">Leave blank to heal manually</span>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleShort} className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep">
              Take Short Rest
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Button
        className="bg-royal text-primary-foreground hover:opacity-90"
        onClick={handleLong}
      >
        <Moon className="mr-1.5 h-4 w-4" /> Long Rest
      </Button>

      <button
        type="button"
        onClick={handleUndoRest}
        disabled={!lastRestSnap}
        aria-label={lastRestSnap ? `Undo ${lastRestSnap.kind === 'long' ? 'Long Rest' : 'Short Rest'}` : 'Undo Rest'}
        title={
          lastRestSnap
            ? `Undo ${lastRestSnap.kind === 'long' ? 'Long Rest' : 'Short Rest'} (${new Date(lastRestSnap.timestamp).toLocaleTimeString()})`
            : undefined
        }
        className={
          lastRestSnap
            ? 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-oxblood/45 bg-oxblood/10 text-oxblood-deep hover:bg-oxblood/20 transition-opacity'
            : 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm opacity-0 pointer-events-none'
        }
      >
        <Undo2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
