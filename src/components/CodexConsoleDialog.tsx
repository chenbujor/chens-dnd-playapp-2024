import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import {
  buildCodexLlmPrompt,
  CLI_HELP_TEXT,
  executeCodexPlan,
  parseAndValidateCodexInput,
  restoreCodexUndoSnapshot,
  type CodexUndoSnapshot,
  type CodexValidationIssue,
} from '@/lib/codexConsole';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  Play,
  Terminal,
  Undo2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCharacterId?: string;
}

export const CodexConsoleDialog = ({ open, onOpenChange, activeCharacterId }: Props) => {
  const characters = useAppStore((s) => s.characters);
  const library = useAppStore((s) => s.library);
  const activeChar = activeCharacterId ? characters[activeCharacterId] : undefined;

  const [input, setInput] = useState('');
  const [includeCharContext, setIncludeCharContext] = useState(true);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [lastUndo, setLastUndo] = useState<CodexUndoSnapshot | null>(null);
  const [runLog, setRunLog] = useState<string[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut: Ctrl+` toggles the console anywhere in the app
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const parsed = useMemo(
    () => parseAndValidateCodexInput(input, activeChar, library),
    [input, activeChar, library],
  );

  const handleCopyLlmPrompt = async () => {
    const prompt = buildCodexLlmPrompt(activeChar, library, includeCharContext);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      toast.success(
        includeCharContext && activeChar
          ? `Copied LLM prompt with ${activeChar.name}'s class & resource context`
          : 'Copied Codex LLM prompt to clipboard',
      );
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      toast.error('Clipboard copy failed — check browser permissions');
    }
  };

  const handleRun = () => {
    if (!parsed.ok || parsed.ops.length === 0) return;
    try {
      const { executed, snapshot } = executeCodexPlan(parsed, activeCharacterId);
      setLastUndo(snapshot);
      setRunLog(executed);
      setInput('');
      toast.success(`Executed ${executed.length} command${executed.length === 1 ? '' : 's'}`);
    } catch (e) {
      toast.error(`Execution failed: ${(e as Error).message}`);
    }
  };

  const handleUndo = () => {
    if (!lastUndo) return;
    restoreCodexUndoSnapshot(lastUndo);
    toast.success(`Undid last run (${lastUndo.summary})`);
    setLastUndo(null);
    setRunLog([]);
  };

  const unsupportedIssues = parsed.issues.filter((i) => i.severity === 'unsupported');
  const errorIssues = parsed.issues.filter((i) => i.severity === 'error');
  const warningIssues = parsed.issues.filter((i) => i.severity === 'warning');

  const lines = useMemo(() => input.split('\n'), [input]);
  const displayLineCount = Math.max(10, lines.length);

  const issuesByLine = useMemo(() => {
    const map = new Map<number, CodexValidationIssue[]>();
    for (const iss of parsed.issues) {
      if (iss.line !== undefined) {
        const list = map.get(iss.line) ?? [];
        list.push(iss);
        map.set(iss.line, list);
      }
    }
    return map;
  }, [parsed.issues]);

  const syncEditorScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (gutterRef.current) gutterRef.current.scrollTop = ta.scrollTop;
    if (overlayRef.current) {
      overlayRef.current.scrollTop = ta.scrollTop;
      overlayRef.current.scrollLeft = ta.scrollLeft;
    }
  };

  const jumpToLine = (lineNum?: number, colNum?: number) => {
    const ta = textareaRef.current;
    if (!ta || !lineNum) return;
    const targetIdx = Math.max(0, Math.min(lineNum - 1, lines.length - 1));
    let startOffset = 0;
    for (let i = 0; i < targetIdx; i++) {
      startOffset += lines[i].length + 1;
    }
    const lineLen = lines[targetIdx]?.length ?? 0;
    const endOffset = startOffset + lineLen;

    ta.focus();
    if (colNum && colNum > 0) {
      const colOffset = Math.min(startOffset + colNum - 1, endOffset);
      ta.setSelectionRange(colOffset, Math.min(colOffset + 1, endOffset));
    } else {
      ta.setSelectionRange(startOffset, endOffset);
    }

    const lineHeightPx = 20;
    const targetScrollTop = Math.max(0, targetIdx * lineHeightPx - ta.clientHeight / 2 + lineHeightPx);
    ta.scrollTop = targetScrollTop;
    syncEditorScroll();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto border-2 border-ink/40 bg-parchment p-5 text-ink shadow-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
            <Terminal className="h-5 w-5 text-oxblood-deep" />
            Codex Command Prompt
          </DialogTitle>
          <DialogDescription className="font-script text-sm italic text-ink-faded">
            Paste JSON scripts generated by an LLM to batch-add or patch classes, features, weapons, spells, and notes — or type quick CLI one-liners. Add &amp; Patch only (no deletions). Shortcut:{' '}
            <kbd className="rounded border border-ink/30 bg-parchment-light px-1 font-mono text-[0.68rem] not-italic">
              Ctrl+`
            </kbd>
          </DialogDescription>
        </DialogHeader>

        {/* Top Action Bar: Copy LLM Prompt + Context Toggle + Help + Undo */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-ink/25 bg-parchment-light/85 p-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              size="sm"
              onClick={handleCopyLlmPrompt}
              className="h-8 bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display text-xs"
            >
              {copiedPrompt ? (
                <>
                  <Check className="mr-1.5 h-3.5 w-3.5" /> Prompt Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy LLM Prompt
                </>
              )}
            </Button>
            {activeChar && (
              <label className="flex items-center gap-1.5 text-xs text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCharContext}
                  onChange={(e) => setIncludeCharContext(e.target.checked)}
                  className="h-3.5 w-3.5 accent-oxblood"
                />
                <span>
                  Include <strong>{activeChar.name}</strong>&apos;s class &amp; resources
                </span>
              </label>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowHelp((v) => !v)}
              className="h-7 px-2 text-xs border-ink/35 bg-parchment"
            >
              <HelpCircle className="mr-1 h-3.5 w-3.5" /> CLI Help
            </Button>
            {lastUndo && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleUndo}
                className="h-7 px-2 text-xs border-oxblood/50 text-oxblood-deep bg-oxblood/10 hover:bg-oxblood/20 font-display"
              >
                <Undo2 className="mr-1 h-3.5 w-3.5" /> Undo Last Run
              </Button>
            )}
          </div>
        </div>

        {showHelp && (
          <pre className="rounded-sm border border-ink/25 bg-parchment-light p-2.5 text-[0.72rem] font-mono text-ink whitespace-pre-wrap leading-relaxed">
            {CLI_HELP_TEXT}
          </pre>
        )}

        {/* Command / JSON Input */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-ink-faded">
            <span className="font-display uppercase tracking-wider text-[0.65rem]">
              Command Input ({parsed.mode === 'empty' ? 'Ready' : parsed.mode === 'json' ? 'JSON Batch Mode' : 'Quick CLI Mode'})
            </span>
            {activeChar ? (
              <span className="text-[0.68rem]">
                Active Target: <strong className="text-ink">{activeChar.name}</strong> (Lv {activeChar.level})
              </span>
            ) : (
              <span className="text-[0.68rem] italic">No character open — Library operations only</span>
            )}
          </div>
          {/* Synchronized Code Editor with Line Numbers & Error/Warning Line Markers */}
          <div className="relative flex h-[228px] w-full overflow-hidden rounded-sm border border-ink/40 bg-parchment-light focus-within:ring-1 focus-within:ring-oxblood">
            {/* Line Number Gutter */}
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-12 shrink-0 select-none overflow-hidden border-r border-ink/20 bg-parchment/80 py-2 font-mono text-[11px] leading-[20px] text-ink-faded"
            >
              {Array.from({ length: displayLineCount }, (_, idx) => {
                const ln = idx + 1;
                const lineIssues = issuesByLine.get(ln);
                const hasError = lineIssues?.some((i) => i.severity === 'error');
                const hasUnsupported = !hasError && lineIssues?.some((i) => i.severity === 'unsupported');
                const hasWarning = !hasError && !hasUnsupported && lineIssues?.some((i) => i.severity === 'warning');
                return (
                  <div
                    key={ln}
                    onClick={() => jumpToLine(ln)}
                    title={lineIssues ? lineIssues.map((i) => i.message).join('\n') : undefined}
                    className={cn(
                      'flex h-[20px] items-center justify-end gap-1 px-1.5 cursor-pointer',
                      hasError && 'bg-oxblood/20 text-oxblood-deep font-bold',
                      hasUnsupported && 'bg-amber-500/25 text-amber-950 font-bold',
                      hasWarning && 'bg-gold/25 text-amber-900 font-semibold',
                    )}
                  >
                    {hasError && <span className="h-1.5 w-1.5 rounded-full bg-oxblood shrink-0" />}
                    {hasUnsupported && <span className="h-1.5 w-1.5 rounded-full bg-amber-600 shrink-0" />}
                    {hasWarning && <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />}
                    <span>{ln}</span>
                  </div>
                );
              })}
            </div>

            {/* Editor Area: Highlight Backdrop + Transparent Textarea */}
            <div className="relative flex-1 min-w-0 h-full overflow-hidden">
              <div
                ref={overlayRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden py-2 font-mono text-xs leading-[20px]"
              >
                {Array.from({ length: displayLineCount }, (_, idx) => {
                  const ln = idx + 1;
                  const lineIssues = issuesByLine.get(ln);
                  const hasError = lineIssues?.some((i) => i.severity === 'error');
                  const hasUnsupported = !hasError && lineIssues?.some((i) => i.severity === 'unsupported');
                  const hasWarning = !hasError && !hasUnsupported && lineIssues?.some((i) => i.severity === 'warning');
                  const colIssue = lineIssues?.find((i) => i.column !== undefined);
                  const lineText = lines[idx] ?? '';
                  const colIdx = colIssue?.column ? Math.max(0, colIssue.column - 1) : -1;

                  return (
                    <div
                      key={ln}
                      className={cn(
                        'h-[20px] min-w-full px-2.5 whitespace-pre',
                        hasError && 'bg-oxblood/15 border-l-2 border-oxblood',
                        hasUnsupported && 'bg-amber-500/15 border-l-2 border-amber-600',
                        hasWarning && 'bg-gold/15 border-l-2 border-amber-500',
                      )}
                    >
                      {colIdx >= 0 && (
                        <>
                          <span className="text-transparent">{lineText.slice(0, colIdx)}</span>
                          <span className="bg-oxblood/45 border-b-2 border-oxblood text-transparent">
                            {lineText[colIdx] ?? ' '}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <textarea
                ref={textareaRef}
                value={input}
                wrap="off"
                spellCheck={false}
                onChange={(e) => setInput(e.target.value)}
                onScroll={syncEditorScroll}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && parsed.ok && parsed.ops.length > 0) {
                    e.preventDefault();
                    handleRun();
                  }
                }}
                placeholder={'Paste JSON from your LLM here (markdown ```json fences are fine)...\n\nOr type quick commands:\nhp -12\ngold +50\ngive spell Fireball'}
                className="relative z-10 h-full w-full resize-none overflow-auto bg-transparent px-2.5 py-2 font-mono text-xs leading-[20px] text-ink whitespace-pre focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Help Output if user typed "help" */}
        {parsed.helpText && (
          <pre className="rounded-sm border border-ink/25 bg-parchment-light p-2.5 text-[0.72rem] font-mono text-ink whitespace-pre-wrap">
            {parsed.helpText}
          </pre>
        )}

        {/* Strict Validation & Dry-Run Preview */}
        {parsed.mode !== 'empty' && !parsed.helpText && (
          <div className="space-y-2 rounded-sm border border-ink/25 bg-parchment-light/70 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-display uppercase tracking-wider text-[0.68rem] text-ink-faded">
                Validation &amp; Dry-Run Preview
              </span>
              <span
                className={cn(
                  'rounded-sm px-1.5 py-0.2 font-display text-[0.65rem] font-semibold',
                  parsed.ok
                    ? 'bg-forest/15 text-forest border border-forest/40'
                    : 'bg-oxblood/15 text-oxblood-deep border border-oxblood/40',
                )}
              >
                {parsed.ok
                  ? `Ready (${parsed.ops.length} op${parsed.ops.length === 1 ? '' : 's'})`
                  : `Blocked (${errorIssues.length + unsupportedIssues.length} issue${errorIssues.length + unsupportedIssues.length === 1 ? '' : 's'})`}
              </span>
            </div>

            {unsupportedIssues.length > 0 && (
              <div className="space-y-1.5">
                {unsupportedIssues.map((iss, i) => (
                  <div
                    key={`u-${i}`}
                    onClick={() => iss.line && jumpToLine(iss.line, iss.column)}
                    className={cn(
                      'rounded-sm border border-amber-700/50 bg-gold/20 p-2 text-amber-950 space-y-0.5',
                      iss.line && 'cursor-pointer hover:bg-gold/30 transition-colors',
                    )}
                    title={iss.line ? `Click to jump to line ${iss.line}` : undefined}
                  >
                    <div className="flex items-center gap-1.5 font-display font-semibold flex-wrap">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-800" />
                      {iss.line !== undefined && (
                        <span className="rounded-sm bg-amber-800/20 border border-amber-800/40 px-1.5 py-0.2 font-mono text-[0.65rem] text-amber-950">
                          Line {iss.line}
                          {iss.column ? `:${iss.column}` : ''}
                        </span>
                      )}
                      <span>{iss.message}</span>
                    </div>
                    {iss.details && <p className="text-[0.7rem] pl-5">{iss.details}</p>}
                  </div>
                ))}
              </div>
            )}

            {errorIssues.length > 0 && (
              <div className="space-y-1">
                {errorIssues.map((iss, i) => (
                  <div
                    key={`e-${i}`}
                    onClick={() => iss.line && jumpToLine(iss.line, iss.column)}
                    className={cn(
                      'rounded-sm border border-oxblood/50 bg-oxblood/10 p-2 text-oxblood-deep space-y-0.5',
                      iss.line && 'cursor-pointer hover:bg-oxblood/15 transition-colors',
                    )}
                    title={iss.line ? `Click to jump to line ${iss.line}` : undefined}
                  >
                    <div className="flex items-center gap-1.5 font-semibold flex-wrap">
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                      {iss.line !== undefined && (
                        <span className="rounded-sm bg-oxblood/20 border border-oxblood/45 px-1.5 py-0.2 font-mono text-[0.65rem] text-oxblood-deep">
                          Line {iss.line}
                          {iss.column ? `:${iss.column}` : ''}
                        </span>
                      )}
                      <span>{iss.message}</span>
                    </div>
                    {iss.details && <p className="text-[0.68rem] pl-5 opacity-85">{iss.details}</p>}
                  </div>
                ))}
              </div>
            )}

            {warningIssues.length > 0 && (
              <div className="space-y-1">
                {warningIssues.map((iss, i) => (
                  <div
                    key={`w-${i}`}
                    onClick={() => iss.line && jumpToLine(iss.line, iss.column)}
                    className={cn(
                      'text-amber-900 text-[0.7rem] flex items-center gap-1.5',
                      iss.line && 'cursor-pointer hover:underline',
                    )}
                  >
                    <span>⚠</span>
                    {iss.line !== undefined && (
                      <span className="rounded-sm bg-gold/30 border border-amber-700/40 px-1 font-mono text-[0.62rem]">
                        Line {iss.line}
                      </span>
                    )}
                    <span>{iss.message}</span>
                  </div>
                ))}
              </div>
            )}

            {parsed.ops.length > 0 && (
              <ul className="space-y-1 pt-1">
                {parsed.ops.map((op) => (
                  <li key={op.index} className="flex items-center gap-1.5 text-ink">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-forest" />
                    <span>{op.summary}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Execution Footer */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[0.68rem] italic text-ink-faded">
            Press <kbd className="rounded border border-ink/30 px-1 font-mono not-italic">Ctrl+Enter</kbd> to run when valid.
          </span>
          <div className="flex items-center gap-2">
            {input && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setInput('')}
                className="h-8 text-xs border-ink/35 bg-parchment-light"
              >
                Clear
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={!parsed.ok || parsed.ops.length === 0}
              onClick={handleRun}
              className="h-8 bg-forest text-primary-foreground hover:bg-forest/85 font-display text-xs disabled:opacity-40"
            >
              <Play className="mr-1.5 h-3.5 w-3.5" />
              Run {parsed.ops.length > 0 ? `(${parsed.ops.length})` : ''}
            </Button>
          </div>
        </div>

        {/* Last Run Log */}
        {runLog.length > 0 && (
          <div className="rounded-sm border border-forest/35 bg-forest/10 p-2.5 text-xs space-y-1">
            <div className="font-display text-[0.68rem] uppercase tracking-wider text-forest font-semibold">
              Last Run Applied
            </div>
            <ul className="space-y-0.5 text-ink">
              {runLog.map((line, i) => (
                <li key={i}>✓ {line}</li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
