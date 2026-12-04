import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Moon, Sunrise } from 'lucide-react';
import type { Character } from '@/lib/types';
import type { Derived } from '@/lib/rules';
import { useAppStore } from '@/lib/store';
import { abilityMod } from '@/lib/rules';
import { toast } from 'sonner';

interface Props { character: Character; derived: Derived }

export const RestControls = ({ character: c, derived: d }: Props) => {
  const shortRest = useAppStore((s) => s.shortRest);
  const longRest = useAppStore((s) => s.longRest);
  const libraryClasses = useAppStore((s) => s.library.classes);
  const [open, setOpen] = useState(false);
  const [diceToSpend, setDiceToSpend] = useState(0);
  const [manualHeal, setManualHeal] = useState('');
  const cls = libraryClasses.find((x) => x.id === c.classId);
  const die = d.hitDie;
  const conMod = abilityMod(d.effectiveAbilities.con);

  const handleShort = () => {
    const cap = Math.max(0, Math.min(diceToSpend, d.hitDiceRemaining));
    const parsedHeal = parseInt(manualHeal, 10);
    const healed = !Number.isNaN(parsedHeal) && parsedHeal > 0 ? parsedHeal : 0;
    shortRest(c.id, { rolled: healed, count: cap });
    if (cap === 0 && healed === 0) {
      toast.success('Short rest taken — short-rest resources restored');
    } else if (healed > 0) {
      toast.success(
        `Short rest: spent ${cap} d${die}${cap === 1 ? '' : 's'}, healed ${healed} HP`,
      );
    } else {
      toast.success(
        `Short rest: spent ${cap} d${die}${cap === 1 ? '' : 's'} — roll & apply HP healing manually`,
      );
    }
    setDiceToSpend(0);
    setManualHeal('');
    setOpen(false);
  };

  return (
    <div className="flex gap-2">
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
        onClick={() => {
          longRest(c.id);
          toast.success('Long rest taken — fully restored');
        }}
      >
        <Moon className="mr-1.5 h-4 w-4" /> Long Rest
      </Button>
    </div>
  );
};
