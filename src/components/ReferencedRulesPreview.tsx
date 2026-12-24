import type { GlossaryEntry } from '@/lib/glossary';
import {
  FloatingEntryPopover,
  KeywordText,
  type ChoicePreviewMode,
} from '@/components/KeywordText';
import { cn } from '@/lib/utils';
import { BookOpen, X } from 'lucide-react';

interface ReferencedRulesPreviewProps {
  entries: GlossaryEntry[];
  previewMode: ChoicePreviewMode;
  activeEntryId: string | null;
  onSelectEntryId: (id: string | null) => void;
  label?: string;
}

export const ReferencedRulesPreview = ({
  entries,
  previewMode,
  activeEntryId,
  onSelectEntryId,
  label = 'Referenced Rules',
}: ReferencedRulesPreviewProps) => {
  if (entries.length === 0) return null;
  const activeEntry = activeEntryId
    ? entries.find((e) => e.id === activeEntryId)
    : undefined;

  return (
    <div className="pt-1 border-t border-ink/15 space-y-1.5">
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-[0.6rem] uppercase tracking-wider text-ink-faded mr-1">
          {label} ({previewMode === 'hover' ? 'hover' : 'click'}):
        </span>
        {entries.map((entry) => {
          const isOpen = previewMode === 'expand' && activeEntryId === entry.id;
          const pill = (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                if (previewMode === 'expand') {
                  onSelectEntryId(activeEntryId === entry.id ? null : entry.id);
                }
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[0.65rem] font-display transition-colors',
                isOpen
                  ? 'border-oxblood bg-oxblood text-primary-foreground'
                  : 'border-ink/30 bg-parchment text-ink hover:bg-secondary',
              )}
            >
              <BookOpen className="h-2.5 w-2.5" />
              {entry.name}
            </button>
          );
          return previewMode === 'hover' ? (
            <FloatingEntryPopover key={entry.id} entry={entry}>
              {pill}
            </FloatingEntryPopover>
          ) : (
            pill
          );
        })}
      </div>

      {previewMode === 'expand' && activeEntry && (
        <div className="rounded-sm border border-oxblood/40 bg-parchment p-2.5 text-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-display font-semibold text-oxblood-deep">
              {activeEntry.name}
            </span>
            <button
              type="button"
              onClick={() => onSelectEntryId(null)}
              className="text-ink-faded hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="text-ink whitespace-pre-wrap leading-relaxed">
            <KeywordText text={activeEntry.description} />
          </div>
        </div>
      )}
    </div>
  );
};
