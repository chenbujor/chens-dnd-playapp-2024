import { createContext, useContext, useMemo, useState, useEffect, useRef, Fragment, type ReactNode } from 'react';

const PopoverTriggerModeContext = createContext<'hover' | 'click'>('hover');

/**
 * Wraps a view (e.g. Action Economy, Grimoire) so all `FloatingEntryPopover`
 * and `KeywordText` popovers inside open on click instead of hover.
 */
export const PopoverTriggerModeProvider = ({
  mode,
  children,
}: {
  mode: 'hover' | 'click';
  children: ReactNode;
}) => (
  <PopoverTriggerModeContext.Provider value={mode}>
    {children}
  </PopoverTriggerModeContext.Provider>
);

const ActiveCharacterSourcesContext = createContext<import('@/lib/types').Character | undefined>(undefined);

/**
 * Provides the active character so `KeywordText` and `FloatingEntryPopover`
 * automatically resolve Glossary & Spell popovers in the character's `enabledSources` priority order.
 */
export const ActiveCharacterSourcesProvider = ({
  character,
  children,
}: {
  character: import('@/lib/types').Character | undefined;
  children: ReactNode;
}) => (
  <ActiveCharacterSourcesContext.Provider value={character}>
    {children}
  </ActiveCharacterSourcesContext.Provider>
);
import { filterLibraryBySources } from '@/lib/sources';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { useAppStore } from '@/lib/store';
import {
  buildGlossaryMap,
  buildGlossaryMultiMap,
  lookupTerm,
  lookupTermCandidates,
  resolveExplicitKeywordTag,
  formatPlaintextKeywordTag,
  getKeywordChoicesForToken,
  type GlossaryEntry,
  type GlossaryCategory,
} from '@/lib/glossary';
import type { SpellEntry, GlossaryTerm } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  Eye,
  MousePointerClick,
  Pencil,
  Ban,
  Sparkles,
  Swords,
  Shield,
  Zap,
  BookOpen,
  RotateCcw,
  Check,
  BookMarked,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';

export type ChoicePreviewMode = 'expand' | 'hover';

const PREVIEW_MODE_STORAGE_KEY = 'ssw-choice-preview-mode';
const PREVIEW_MODE_EVENT = 'ssw-choice-preview-mode-change';

export const useChoicePreviewMode = (): [
  ChoicePreviewMode,
  (mode: ChoicePreviewMode) => void,
] => {
  const [mode, setModeState] = useState<ChoicePreviewMode>(() => {
    try {
      const saved = localStorage.getItem(PREVIEW_MODE_STORAGE_KEY);
      return saved === 'hover' ? 'hover' : 'expand';
    } catch {
      return 'expand';
    }
  });

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<ChoicePreviewMode>;
      if (custom.detail === 'expand' || custom.detail === 'hover') {
        setModeState(custom.detail);
      }
    };
    window.addEventListener(PREVIEW_MODE_EVENT, handler);
    return () => window.removeEventListener(PREVIEW_MODE_EVENT, handler);
  }, []);

  const setMode = (next: ChoicePreviewMode) => {
    setModeState(next);
    try {
      localStorage.setItem(PREVIEW_MODE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent<ChoicePreviewMode>(PREVIEW_MODE_EVENT, { detail: next }));
  };

  return [mode, setMode];
};

export const ChoicePreviewModeToggle = ({
  mode,
  onChange,
  className,
}: {
  mode: ChoicePreviewMode;
  onChange: (mode: ChoicePreviewMode) => void;
  className?: string;
}) => (
  <div
    className={cn(
      'inline-flex items-center rounded-sm border border-ink/30 bg-parchment-dark/30 p-0.5 text-[0.68rem] font-display',
      className,
    )}
    title="Switch between clicking items to expand inline vs hovering to show floating cards"
  >
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange('expand');
      }}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 transition-colors',
        mode === 'expand'
          ? 'bg-oxblood text-primary-foreground shadow-sm font-semibold'
          : 'text-ink-faded hover:text-ink',
      )}
    >
      <MousePointerClick className="h-3 w-3" />
      <span>Click to Expand</span>
    </button>
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange('hover');
      }}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 transition-colors',
        mode === 'hover'
          ? 'bg-oxblood text-primary-foreground shadow-sm font-semibold'
          : 'text-ink-faded hover:text-ink',
      )}
    >
      <Eye className="h-3 w-3" />
      <span>Hover Floating</span>
    </button>
  </div>
);

/**
 * Split text into segments separated by *...* or **...** markers,
 * tracking exact character start/end offsets in the original string.
 */
interface BoldSegment {
  bold: boolean;
  text: string;
  rawStart: number;
  rawEnd: number;
  contentStart: number;
}

const splitBoldSegmentsWithOffsets = (text: string): BoldSegment[] => {
  const out: BoldSegment[] = [];
  const re = /(\*{1,2})([^*\n]+)\1/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      out.push({
        bold: false,
        text: text.slice(last, m.index),
        rawStart: last,
        rawEnd: m.index,
        contentStart: last,
      });
    }
    const markerLen = m[1].length;
    out.push({
      bold: true,
      text: m[2],
      rawStart: m.index,
      rawEnd: m.index + m[0].length,
      contentStart: m.index + markerLen,
    });
    last = m.index + m[0].length;
  }
  if (last < text.length) {
    out.push({
      bold: false,
      text: text.slice(last),
      rawStart: last,
      rawEnd: text.length,
      contentStart: last,
    });
  }
  return out;
};

const SPELL_CONNECTOR_WORDS = new Set([
  'of',
  'with',
  'from',
  'and',
  'to',
  'the',
  'in',
  'on',
  'into',
  'by',
  'for',
  'without',
  'at',
  'a',
  'an',
]);

const SPELL_CONTEXT_WORDS = new Set([
  'cast',
  'casts',
  'casting',
  'spell',
  'spells',
  'cantrip',
  'cantrips',
  'prepare',
  'prepared',
  'know',
  'knows',
  'learn',
  'learns',
  'scroll',
  'wand',
]);

const WEAPON_TERM_CONTEXT_WORDS = new Set([
  'weapon',
  'weapons',
  'property',
  'properties',
  'mastery',
  'masteries',
  'finesse',
  'versatile',
  'thrown',
  'ammunition',
  'loading',
  'blade',
  'sword',
  'axe',
  'bow',
  'crossbow',
  'dagger',
  'hammer',
  'staff',
  'spear',
  'halberd',
  'glaive',
  'pike',
  'whip',
  'lance',
  'quarterstaff',
  'greatsword',
  'greataxe',
  'rapier',
  'shortsword',
  'longsword',
  'scimitar',
  'handaxe',
]);

const NON_WEAPON_FOLLOWING_WORDS = new Set([
  'armor',
  'armored',
  'shield',
  'shields',
  'cover',
  'obscured',
  'cantrip',
  'spell',
  'radius',
  'sheds',
  'bright',
  'dim',
  'crossbow', // e.g. "Light Crossbow" or "Heavy Crossbow" is a weapon name, not the Light weapon property!
]);

const ACTION_TERM_CONTEXT_WORDS = new Set([
  'action',
  'actions',
  'take',
  'takes',
  'taking',
  'use',
  'uses',
  'using',
]);

const AMBIGUOUS_ACTION_IDS = new Set([
  'dash',
  'disengage',
  'dodge',
  'help',
  'hide',
  'search',
  'study',
  'influence',
  'utilize',
]);

const isTitleCasedPhrase = (phrase: string): boolean => {
  const words = phrase.trim().split(/\s+/);
  if (words.length === 0) return false;
  return words.every((w, idx) => {
    if (idx > 0 && SPELL_CONNECTOR_WORDS.has(w.toLowerCase())) return true;
    return /^[A-Z]/.test(w);
  });
};

const hasAdjacentContextWord = (
  parts: string[],
  startIdx: number,
  endIdx: number,
  contextSet: Set<string>,
): boolean => {
  for (let step = 1; step <= 3; step++) {
    const idx = startIdx - step * 2;
    if (idx >= 0) {
      const w = parts[idx]?.toLowerCase();
      if (w && contextSet.has(w)) return true;
    }
  }
  for (let step = 1; step <= 2; step++) {
    const idx = endIdx + step * 2;
    if (idx < parts.length) {
      const w = parts[idx]?.toLowerCase();
      if (w && contextSet.has(w)) return true;
    }
  }
  return false;
};

const isWeaponPropertyOrMasteryEntry = (entry: GlossaryEntry): boolean =>
  entry.category === 'weapon' ||
  entry.id.startsWith('prop-') ||
  entry.id.startsWith('mastery-') ||
  entry.description.startsWith('*Weapon Property.*') ||
  entry.description.startsWith('*Weapon Mastery.*');

export interface TokenPiece {
  matched?: GlossaryEntry;
  suppressed?: boolean;
  explicitTag?: string; // e.g. "" for \\word\\, "s" for \s\word\\, "w" for \w\word\\
  raw: string;          // visible display text
  rawStart: number;     // start offset in full text (including any \tag\ wrapper)
  rawEnd: number;       // end offset in full text (including any \\ wrapper)
}

/**
 * Tokenize a plain text segment (which may contain explicit `\tag\word\\` or `\\word\\` markup),
 * tracking exact offsets in the original text.
 */
const matchSegmentTokens = (
  text: string,
  baseOffset: number,
  map: Map<string, GlossaryEntry>,
  multiMap: Map<string, GlossaryEntry[]>,
  glossary: GlossaryTerm[],
  spells: SpellEntry[] | undefined,
  opts?: { formatted?: boolean; allowUnformattedSpells?: boolean; fullText?: string },
): TokenPiece[] => {
  const formatted = opts?.formatted ?? false;
  const allowUnformattedSpells = opts?.allowUnformattedSpells ?? true;

  // Step 1: Split out any explicit `\prefix\display\\` or `\\display\\` tags first!
  const tagRegex = /\\([A-Za-z0-9_:!-]*)\\([^\\\n]+?)\\\\/g;
  let lastIdx = 0;
  let tm: RegExpExecArray | null;
  const subChunks: Array<
    | { kind: 'plain'; text: string; offset: number }
    | { kind: 'tagged'; prefix: string; display: string; rawStart: number; rawEnd: number }
  > = [];

  while ((tm = tagRegex.exec(text)) !== null) {
    if (tm.index > lastIdx) {
      subChunks.push({
        kind: 'plain',
        text: text.slice(lastIdx, tm.index),
        offset: baseOffset + lastIdx,
      });
    }
    subChunks.push({
      kind: 'tagged',
      prefix: tm[1],
      display: tm[2],
      rawStart: baseOffset + tm.index,
      rawEnd: baseOffset + tm.index + tm[0].length,
    });
    lastIdx = tm.index + tm[0].length;
  }
  if (lastIdx < text.length) {
    subChunks.push({
      kind: 'plain',
      text: text.slice(lastIdx),
      offset: baseOffset + lastIdx,
    });
  }

  const out: TokenPiece[] = [];

  const canAcceptUntagged = (
    raw: string,
    wordCount: number,
    parts?: string[],
    startIdx?: number,
    endIdx?: number,
    chunkText?: string,
  ): GlossaryEntry | undefined => {
    const candidates = lookupTermCandidates(multiMap, raw);
    if (candidates.length === 0) {
      const fallback = lookupTerm(map, raw);
      if (fallback) candidates.push(fallback);
    }
    if (candidates.length === 0) return undefined;

    // Never auto-embed bullet title headers like "• *Push:*" or "*Light:*"
    if (formatted && raw.trim().endsWith(':')) return undefined;
    if (chunkText && startIdx !== undefined && endIdx !== undefined && parts) {
      const nextSep = endIdx + 1 < parts.length ? parts[endIdx + 1] : '';
      if (nextSep.startsWith(':')) return undefined;
    }

    const hasSpellCtx =
      parts && startIdx !== undefined && endIdx !== undefined
        ? hasAdjacentContextWord(parts, startIdx, endIdx, SPELL_CONTEXT_WORDS)
        : false;
    const hasWeaponCtx =
      parts && startIdx !== undefined && endIdx !== undefined
        ? hasAdjacentContextWord(parts, startIdx, endIdx, WEAPON_TERM_CONTEXT_WORDS)
        : false;
    const nextWord =
      parts && endIdx !== undefined && endIdx + 2 < parts.length
        ? parts[endIdx + 2]?.toLowerCase()
        : '';
    const prevWord =
      parts && startIdx !== undefined && startIdx - 2 >= 0
        ? parts[startIdx - 2]?.toLowerCase()
        : '';

    // Order candidates intelligently based on context:
    // If spell context is present (or formatted `*Light*` without weapon context), test spell candidate BEFORE weapon property!
    const orderedCandidates = [...candidates].sort((a, b) => {
      if (hasSpellCtx || (formatted && !hasWeaponCtx)) {
        if (a.category === 'spell' && b.category !== 'spell') return -1;
        if (b.category === 'spell' && a.category !== 'spell') return 1;
      }
      if (hasWeaponCtx) {
        if (a.category === 'weapon' && b.category !== 'weapon') return -1;
        if (b.category === 'weapon' && a.category !== 'weapon') return 1;
      }
      return 0;
    });

    for (const entry of orderedCandidates) {
      // 1. Weapon Properties & Weapon Masteries
      if (isWeaponPropertyOrMasteryEntry(entry)) {
        if (!isTitleCasedPhrase(raw)) continue;
        // Reject if followed by "armor", "shield", "crossbow", "cantrip", "spell", etc. (e.g. "Light armor", "Heavy armor", "Light Crossbow", "Light cantrip")
        if (nextWord && NON_WEAPON_FOLLOWING_WORDS.has(nextWord)) continue;
        // Reject if preceded by "bright" or "dim" (e.g. "Bright Light", "Dim Light")
        if (prevWord === 'bright' || prevWord === 'dim' || prevWord === 'magical') continue;

        if (wordCount >= 2) return entry; // e.g. "Two-Handed"

        if (!parts || startIdx === undefined || endIdx === undefined) {
          // Whole-segment check: only allow if formatted AND there is no spell candidate for this word
          if (formatted && !candidates.some((c) => c.category === 'spell')) return entry;
          continue;
        }

        if (hasWeaponCtx) return entry;

        // Allow in weapon property lists like "Finesse, Light, Thrown (20/60) · Nick" or "Mastery: Sap"
        const prevSep = startIdx > 0 ? parts[startIdx - 1] : '';
        const nextSep = endIdx + 1 < parts.length ? parts[endIdx + 1] : '';
        if (
          prevSep.includes('·') ||
          nextSep.trim().startsWith('·') ||
          /mastery:\s*$/i.test(`${prevWord} ${prevSep}`) ||
          (prevSep.includes(',') && nextSep.trim().startsWith(','))
        ) {
          return entry;
        }
        continue;
      }

      // 2. Ambiguous single-word action names ("help", "hide", "dash", "dodge", "disengage", "search", "study", "influence", "utilize")
      if (!entry.spell && AMBIGUOUS_ACTION_IDS.has(entry.id)) {
        if (!isTitleCasedPhrase(raw)) continue;
        if (formatted) return entry;
        if (
          parts &&
          startIdx !== undefined &&
          endIdx !== undefined &&
          hasAdjacentContextWord(parts, startIdx, endIdx, ACTION_TERM_CONTEXT_WORDS)
        ) {
          return entry;
        }
        continue;
      }

      // 3. Other non-spell glossary terms (Conditions, multi-word rules like Opportunity Attack, Temporary Hit Points, Advantage, Bright Light, Dim Light, etc.)
      if (!entry.spell) return entry;

      // 4. Spells:
      if (formatted) {
        if (isTitleCasedPhrase(raw)) return entry;
        continue;
      }
      if (!allowUnformattedSpells) continue;
      if (!isTitleCasedPhrase(raw)) continue;
      if (wordCount >= 2) return entry;
      if (hasSpellCtx) return entry;
    }

    return undefined;
  };

  for (const chunk of subChunks) {
    if (chunk.kind === 'tagged') {
      const resolved = resolveExplicitKeywordTag(
        chunk.prefix,
        chunk.display,
        glossary,
        spells,
      );
      if (resolved?.kind === 'none') {
        out.push({
          raw: chunk.display,
          suppressed: true,
          explicitTag: chunk.prefix || '0',
          rawStart: chunk.rawStart,
          rawEnd: chunk.rawEnd,
        });
      } else if (resolved?.kind === 'entry') {
        out.push({
          raw: chunk.display,
          matched: resolved.entry,
          explicitTag: chunk.prefix,
          rawStart: chunk.rawStart,
          rawEnd: chunk.rawEnd,
        });
      } else {
        out.push({
          raw: chunk.display,
          explicitTag: chunk.prefix,
          rawStart: chunk.rawStart,
          rawEnd: chunk.rawEnd,
        });
      }
      continue;
    }

    const cText = chunk.text;
    const cOffset = chunk.offset;
    const parts = cText.split(/([A-Za-z][A-Za-z'-]*)/g);

    // Precompute exact character offset of each part in `cText`
    const partOffsets: number[] = [];
    let running = 0;
    for (const p of parts) {
      partOffsets.push(cOffset + running);
      running += p.length;
    }

    let i = 0;
    while (i < parts.length) {
      const tok = parts[i];
      if (!tok) {
        i++;
        continue;
      }
      const isWord = /^[A-Za-z]/.test(tok);
      if (!isWord) {
        out.push({
          raw: tok,
          rawStart: partOffsets[i],
          rawEnd: partOffsets[i] + tok.length,
        });
        i++;
        continue;
      }

      let matchedPhrase: {
        entry: GlossaryEntry;
        raw: string;
        nextIdx: number;
        rawStart: number;
        rawEnd: number;
      } | null = null;

      for (const wordCount of [4, 3, 2]) {
        const endIdx = i + (wordCount - 1) * 2;
        if (endIdx >= parts.length) continue;
        let valid = true;
        let phrase = parts[i];
        for (let w = 1; w < wordCount; w++) {
          const sep = parts[i + w * 2 - 1];
          const nextW = parts[i + w * 2];
          if (sep !== ' ' || !nextW || !/^[A-Za-z]/.test(nextW)) {
            valid = false;
            break;
          }
          phrase += sep + nextW;
        }
        if (!valid) continue;
        const entry = canAcceptUntagged(phrase, wordCount, parts, i, endIdx, cText);
        if (entry) {
          matchedPhrase = {
            entry,
            raw: phrase,
            nextIdx: endIdx + 1,
            rawStart: partOffsets[i],
            rawEnd: partOffsets[endIdx] + parts[endIdx].length,
          };
          break;
        }
      }

      if (matchedPhrase) {
        out.push({
          matched: matchedPhrase.entry,
          raw: matchedPhrase.raw,
          rawStart: matchedPhrase.rawStart,
          rawEnd: matchedPhrase.rawEnd,
        });
        i = matchedPhrase.nextIdx;
        continue;
      }

      const single = canAcceptUntagged(tok, 1, parts, i, i, cText);
      if (single) {
        out.push({
          matched: single,
          raw: tok,
          rawStart: partOffsets[i],
          rawEnd: partOffsets[i] + tok.length,
        });
      } else {
        out.push({
          raw: tok,
          rawStart: partOffsets[i],
          rawEnd: partOffsets[i] + tok.length,
        });
      }
      i++;
    }
  }

  return out;
};

export const extractReferencedEntries = (
  text: string,
  map: Map<string, GlossaryEntry>,
): GlossaryEntry[] => {
  if (!text) return [];
  const state = useAppStore.getState();
  const glossary = state.library.glossary;
  const spells = state.library.spells;
  const multiMap = buildGlossaryMultiMap(glossary, spells);
  const found = new Map<string, GlossaryEntry>();
  const segments = splitBoldSegmentsWithOffsets(text);
  for (const seg of segments) {
    const tokens = matchSegmentTokens(
      seg.text,
      seg.contentStart,
      map,
      multiMap,
      glossary,
      spells,
      { formatted: seg.bold },
    );
    for (const t of tokens) {
      if (t.matched && !found.has(t.matched.id)) {
        found.set(t.matched.id, t.matched);
      }
    }
  }
  return Array.from(found.values());
};

const categoryIcon = (cat?: GlossaryCategory) => {
  if (cat === 'spell') return <Sparkles className="h-3 w-3 text-royal shrink-0" />;
  if (cat === 'weapon') return <Swords className="h-3 w-3 text-oxblood-deep shrink-0" />;
  if (cat === 'condition') return <Shield className="h-3 w-3 text-amber-800 shrink-0" />;
  if (cat === 'action') return <Zap className="h-3 w-3 text-forest shrink-0" />;
  return <BookOpen className="h-3 w-3 text-ink-faded shrink-0" />;
};

const renderText = (
  text: string,
  map: Map<string, GlossaryEntry>,
  multiMap: Map<string, GlossaryEntry[]>,
  glossary: GlossaryTerm[],
  spells: SpellEntry[] | undefined,
  opts: {
    excludeId?: string;
    interactive: boolean;
    nested?: Map<string, GlossaryEntry>;
    keyPrefix?: string;
    allowUnformattedSpells?: boolean;
    sheetEditMode?: boolean;
    onReplaceSpan?: (rawStart: number, rawEnd: number, replacement: string, saveToLib: boolean) => void;
  },
): ReactNode[] => {
  const segments = splitBoldSegmentsWithOffsets(text);
  const nodes: ReactNode[] = [];
  segments.forEach((seg, si) => {
    const tokens = matchSegmentTokens(
      seg.text,
      seg.contentStart,
      map,
      multiMap,
      glossary,
      spells,
      {
        formatted: seg.bold,
        allowUnformattedSpells: opts.allowUnformattedSpells ?? true,
        fullText: text,
      },
    );
    const inner: ReactNode[] = tokens.map((tok, i) => {
      const entry = tok.matched;
      const key = `${opts.keyPrefix ?? ''}${si}-${i}`;

      // In Edit Mode, suppressed tokens (\\word\\) remain clickable so the user can re-enable or change them
      if (tok.suppressed && opts.interactive && opts.sheetEditMode && opts.onReplaceSpan) {
        return (
          <SuppressedKeywordChip
            key={key}
            token={tok.raw}
            rawStart={tok.rawStart}
            rawEnd={tok.rawEnd}
            glossary={glossary}
            spells={spells}
            onReplaceSpan={opts.onReplaceSpan}
          />
        );
      }

      if (entry && entry.id !== opts.excludeId) {
        if (opts.interactive) {
          return (
            <Keyword
              key={key}
              token={tok.raw}
              entry={entry}
              explicitTag={tok.explicitTag}
              rawStart={tok.rawStart}
              rawEnd={tok.rawEnd}
              map={map}
              multiMap={multiMap}
              glossary={glossary}
              spells={spells}
              sheetEditMode={opts.sheetEditMode}
              onReplaceSpan={opts.onReplaceSpan}
            />
          );
        }
        if (opts.nested && !opts.nested.has(entry.id)) opts.nested.set(entry.id, entry);
        return <span key={key} className="keyword-inline">{tok.raw}</span>;
      }
      return <span key={key}>{tok.raw}</span>;
    });
    if (seg.bold) {
      nodes.push(<strong key={`b-${si}`} className="font-semibold text-ink">{inner}</strong>);
    } else {
      nodes.push(<Fragment key={`f-${si}`}>{inner}</Fragment>);
    }
  });
  return nodes;
};

const renderFloatingCardBody = (
  entry: { id?: string; name: string; subtitle?: string; description: string; spell?: SpellEntry },
  map: Map<string, GlossaryEntry>,
  multiMap: Map<string, GlossaryEntry[]>,
  glossary: GlossaryTerm[],
  spells: SpellEntry[] | undefined,
) => {
  const nestedMap = new Map<string, GlossaryEntry>();
  const rawDesc = entry.spell ? entry.spell.description : entry.description;
  const nodes = renderText(rawDesc, map, multiMap, glossary, spells, {
    excludeId: entry.id,
    interactive: false,
    nested: nestedMap,
    allowUnformattedSpells: !entry.spell,
  });
  const nested = Array.from(nestedMap.values());
  const sp = entry.spell;

  return {
    main: sp ? (
      <div
        className="max-h-[min(60vh,24rem)] overflow-y-auto overscroll-contain pr-1.5 space-y-1.5"
        onWheel={(e) => e.stopPropagation()}
      >
        <div className="space-y-0.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="font-display text-base text-oxblood-deep">{sp.name}</div>
            <div className="flex items-center gap-1 flex-wrap">
              <span className="rounded-sm border border-oxblood/30 bg-oxblood/10 px-1.5 py-0.5 font-display text-[0.65rem] text-oxblood-deep">
                {sp.level === 0 ? `${sp.school} Cantrip` : `Level ${sp.level} ${sp.school}`}
              </span>
              {sp.concentration && (
                <span className="rounded-sm border border-amber-700/40 bg-amber-500/10 px-1.5 py-0.5 font-display text-[0.6rem] text-amber-900">
                  Concentration
                </span>
              )}
              {sp.ritual && (
                <span className="rounded-sm border border-royal/40 bg-royal/10 px-1.5 py-0.5 font-display text-[0.6rem] text-royal">
                  Ritual
                </span>
              )}
            </div>
          </div>
          {sp.spellLists && sp.spellLists.length > 0 && (
            <div className="text-[0.65rem] italic text-ink-faded">
              Lists: {sp.spellLists.join(', ')}
            </div>
          )}
        </div>
        <div className="ink-divider my-1" />
        <div className="grid grid-cols-2 gap-1.5 text-[0.7rem] text-ink-faded bg-parchment/80 border border-ink/15 rounded-sm p-2">
          <div><strong className="text-ink">Casting Time:</strong> {sp.castingTime}</div>
          <div><strong className="text-ink">Range:</strong> {sp.range}</div>
          <div><strong className="text-ink">Components:</strong> {sp.components}</div>
          <div><strong className="text-ink">Duration:</strong> {sp.duration}</div>
        </div>
        <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
          {nodes}
        </p>
        {sp.cantripScaling && (
          <p className="border-t border-ink/15 pt-1 text-[0.72rem] italic text-oxblood-deep">
            <strong>Cantrip Upgrade:</strong> L5: {sp.cantripScaling[5]} · L11:{' '}
            {sp.cantripScaling[11]} · L17: {sp.cantripScaling[17]}
          </p>
        )}
        {sp.higherLevels && (
          <p className="border-t border-ink/15 pt-1 text-xs italic text-ink-faded">
            <strong className="text-ink not-italic">Using a Higher-Level Spell Slot:</strong>{' '}
            {sp.higherLevels}
          </p>
        )}
      </div>
    ) : (
      <div
        className="max-h-[min(60vh,24rem)] overflow-y-auto overscroll-contain pr-1.5"
        onWheel={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="font-display text-base text-oxblood-deep">{entry.name}</div>
          {entry.subtitle && (
            <span className="rounded-sm border border-ink/25 bg-parchment px-1.5 py-0.5 font-display text-[0.62rem] text-ink-faded">
              {entry.subtitle}
            </span>
          )}
        </div>
        <div className="ink-divider my-2" />
        <p className="text-sm text-ink-faded whitespace-pre-wrap leading-relaxed">
          {nodes}
        </p>
      </div>
    ),
    nested,
  };
};

const renderNestedSideCards = (
  nested: GlossaryEntry[],
  map: Map<string, GlossaryEntry>,
  multiMap: Map<string, GlossaryEntry[]>,
  glossary: GlossaryTerm[],
  spells: SpellEntry[] | undefined,
  setHovering: (v: boolean) => void,
  placement: 'left' | 'right' = 'right',
) => {
  if (nested.length === 0) return null;
  return (
    <div
      className={cn(
        'mt-2 pt-2 border-t border-ink/20 flex flex-col gap-2 max-h-48 overflow-y-auto overscroll-contain xl:mt-0 xl:pt-0 xl:border-t-0 xl:absolute xl:top-0 xl:w-72 xl:max-h-[min(60vh,24rem)] z-[115]',
        placement === 'left' ? 'xl:right-full xl:mr-2' : 'xl:left-full xl:ml-2',
      )}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onWheel={(e) => e.stopPropagation()}
    >
      {nested.slice(0, 3).map((sub) => {
        const subSp = sub.spell;
        return (
          <div
            key={sub.id}
            className="parchment-card rounded-md border bg-popover p-3 shadow-md"
          >
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <div className="font-display text-sm font-semibold text-oxblood-deep">
                {sub.name}
              </div>
              {subSp && (
                <span className="rounded-sm border border-oxblood/30 bg-oxblood/10 px-1.5 py-0.2 font-display text-[0.58rem] text-oxblood-deep">
                  {subSp.level === 0 ? `${subSp.school} Cantrip` : `L${subSp.level} ${subSp.school}`}
                </span>
              )}
            </div>
            <div className="ink-divider my-1.5" />
            {subSp && (
              <div className="mb-1.5 grid grid-cols-2 gap-1 text-[0.65rem] text-ink-faded bg-parchment/80 border border-ink/15 rounded-sm p-1.5">
                <div><strong className="text-ink">Cast:</strong> {subSp.castingTime}</div>
                <div><strong className="text-ink">Range:</strong> {subSp.range}</div>
                <div><strong className="text-ink">Comp:</strong> {subSp.components}</div>
                <div><strong className="text-ink">Dur:</strong> {subSp.duration}</div>
              </div>
            )}
            <div
              className="max-h-36 overflow-y-auto overscroll-contain pr-1 text-xs text-ink-faded whitespace-pre-wrap leading-relaxed"
              onWheel={(e) => e.stopPropagation()}
            >
              {renderText(
                subSp ? subSp.description : sub.description,
                map,
                multiMap,
                glossary,
                spells,
                {
                  interactive: false,
                  allowUnformattedSpells: !subSp,
                },
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const computeViewportPlacement = (
  el: HTMLElement | null,
  defaultAlign: 'start' | 'center' | 'end' = 'start',
): { align: 'start' | 'center' | 'end'; nestedSide: 'left' | 'right' } => {
  if (!el || typeof window === 'undefined') {
    return { align: defaultAlign, nestedSide: 'right' };
  }
  const rect = el.getBoundingClientRect();
  const vw = window.innerWidth || 1024;
  const rightSpaceFromLeft = vw - rect.left;
  const align: 'start' | 'center' | 'end' =
    rightSpaceFromLeft < 400 ? 'end' : defaultAlign;
  const estimatedMainRight =
    align === 'end' ? rect.right : rect.left + Math.min(384, vw * 0.92);
  const spaceAfterMain = vw - estimatedMainRight;
  const nestedSide: 'left' | 'right' = spaceAfterMain < 310 ? 'left' : 'right';
  return { align, nestedSide };
};

export const FloatingEntryPopover = ({
  entry,
  children,
  enabled = true,
  side = 'bottom',
  align = 'start',
  triggerClassName = 'inline-flex',
  trigger,
}: {
  entry: { id?: string; name: string; subtitle?: string; description: string; spell?: SpellEntry };
  children: ReactNode;
  enabled?: boolean;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  triggerClassName?: string;
  trigger?: 'hover' | 'click';
}) => {
  const rawGlossary = useAppStore((s) => s.library.glossary);
  const rawSpells = useAppStore((s) => s.library.spells);
  const activeChar = useContext(ActiveCharacterSourcesContext);
  const glossary = useMemo(
    () => (activeChar ? filterLibraryBySources(rawGlossary, 'glossary', activeChar, false) : rawGlossary),
    [rawGlossary, activeChar],
  );
  const spells = useMemo(
    () => (activeChar ? filterLibraryBySources(rawSpells, 'spells', activeChar, false) : rawSpells),
    [rawSpells, activeChar],
  );
  const map = useMemo(() => buildGlossaryMap(glossary, spells), [glossary, spells]);
  const multiMap = useMemo(() => buildGlossaryMultiMap(glossary, spells), [glossary, spells]);
  const ctxMode = useContext(PopoverTriggerModeContext);
  const mode = trigger ?? ctxMode;
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<{
    align: 'start' | 'center' | 'end';
    nestedSide: 'left' | 'right';
  }>({ align, nestedSide: 'right' });

  const { main, nested } = useMemo(
    () => renderFloatingCardBody(entry, map, multiMap, glossary, spells),
    [entry, map, multiMap, glossary, spells],
  );

  if (!enabled) return <>{children}</>;

  const isClickMode = mode === 'click';

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        if (!o) setOpen(false);
        else if (isClickMode) setOpen(true);
      }}
    >
      <PopoverTrigger asChild>
        <span
          className={cn(triggerClassName, isClickMode && 'cursor-pointer')}
          onClick={
            isClickMode
              ? (e) => {
                  e.stopPropagation();
                  setPlacement(computeViewportPlacement(e.currentTarget, align));
                  setOpen((v) => !v);
                }
              : undefined
          }
          onMouseEnter={
            isClickMode
              ? undefined
              : (e) => {
                  setPlacement(computeViewportPlacement(e.currentTarget, align));
                  setOpen(true);
                }
          }
          onMouseLeave={isClickMode ? undefined : () => setOpen(false)}
        >
          {children}
        </span>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align={placement.align}
        collisionPadding={16}
        className="parchment-card w-[min(92vw,24rem)] max-w-[calc(100vw-2rem)] z-[110]"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onMouseEnter={isClickMode ? undefined : () => setOpen(true)}
        onMouseLeave={isClickMode ? undefined : () => setOpen(false)}
      >
        {main}
        {renderNestedSideCards(
          nested,
          map,
          multiMap,
          glossary,
          spells,
          isClickMode ? () => {} : setOpen,
          placement.nestedSide,
        )}
      </PopoverContent>
    </Popover>
  );
};

// =====================================================================
// Interactive Keyword Picker / Retargeter Panel (used when clicking a
// keyword in Edit Mode or when tagging a selected word in the editor)
// =====================================================================

export const KeywordRetargetMenu = ({
  token,
  currentEntryId,
  hasExplicitTag,
  glossary,
  spells,
  onPick,
}: {
  token: string;
  currentEntryId?: string;
  hasExplicitTag?: boolean;
  glossary: GlossaryTerm[];
  spells?: SpellEntry[];
  onPick: (replacementTag: string, saveToLib: boolean, label: string) => void;
}) => {
  const editSaveToLibrary = useAppStore((s) => s.editSaveToLibrary);
  const [saveToLib, setSaveToLib] = useState(editSaveToLibrary);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setSaveToLib(editSaveToLibrary);
  }, [editSaveToLibrary]);

  const choices = useMemo(
    () => getKeywordChoicesForToken(glossary, spells, query.trim() || token, 10),
    [glossary, spells, query, token],
  );

  return (
    <div
      className="mt-2 border-t-2 border-oxblood/30 pt-2.5 space-y-2 text-xs"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="font-display text-[0.72rem] uppercase tracking-wider text-oxblood-deep flex items-center gap-1">
          <Pencil className="h-3 w-3" />
          Edit Keyword Target for &ldquo;{token}&rdquo;
        </span>
        <div className="inline-flex items-center rounded-sm border border-ink/30 bg-parchment p-0.5 text-[0.62rem]">
          <button
            type="button"
            onClick={() => setSaveToLib(false)}
            className={cn(
              'rounded-sm px-1.5 py-0.5 transition-colors',
              !saveToLib
                ? 'bg-ink text-parchment font-semibold'
                : 'text-ink-faded hover:text-ink',
            )}
            title="Apply keyword edit only to this character sheet"
          >
            Keep Local
          </button>
          <button
            type="button"
            onClick={() => setSaveToLib(true)}
            className={cn(
              'rounded-sm px-1.5 py-0.5 transition-colors inline-flex items-center gap-0.5',
              saveToLib
                ? 'bg-royal text-primary-foreground font-semibold'
                : 'text-ink-faded hover:text-ink',
            )}
            title="Apply keyword edit to this character AND update the Codex Library entry"
          >
            <BookMarked className="h-2.5 w-2.5" />
            Save to Library
          </button>
        </div>
      </div>

      {/* Quick Actions: Do Not Embed / Reset */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() =>
            onPick(formatPlaintextKeywordTag(token, 'none'), saveToLib, `Do Not Embed (\\\\${token}\\\\)`)
          }
          className="inline-flex items-center gap-1 rounded-sm border border-destructive/50 bg-destructive/10 px-2 py-1 text-[0.7rem] font-semibold text-destructive hover:bg-destructive/20 transition-colors"
        >
          <Ban className="h-3 w-3" />
          Do Not Embed (\\{token}\\)
        </button>
        {hasExplicitTag && (
          <button
            type="button"
            onClick={() => onPick(token, saveToLib, `Reset "${token}" to automatic`)}
            className="inline-flex items-center gap-1 rounded-sm border border-ink/35 bg-parchment px-2 py-1 text-[0.7rem] text-ink hover:bg-secondary transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Reset to Auto
          </button>
        )}
      </div>

      {/* Search or Choose Specific Keyword Definition */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-ink-faded" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Filter or search any keyword for "${token}"...`}
          className="w-full h-7 rounded-sm border border-ink/35 bg-parchment-light pl-6 pr-2 text-xs text-ink"
        />
      </div>

      <div className="max-h-40 overflow-y-auto overscroll-contain space-y-1 pr-1">
        {choices.map((c) => {
          const isCurrent = c.id === currentEntryId;
          const tagPreview = formatPlaintextKeywordTag(token, c);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(tagPreview, saveToLib, `${c.name} (${c.categoryLabel ?? 'Keyword'})`)}
              className={cn(
                'w-full rounded-sm border px-2 py-1 text-left transition-colors flex items-center justify-between gap-2',
                isCurrent
                  ? 'border-forest bg-forest/15 text-ink font-semibold'
                  : 'border-ink/20 bg-parchment hover:border-oxblood/50 hover:bg-secondary/60',
              )}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                {categoryIcon(c.category)}
                <span className="truncate font-display text-xs text-ink">{c.name}</span>
                <span className="rounded-sm border border-ink/20 bg-parchment-light px-1 py-0.1 text-[0.6rem] text-ink-faded shrink-0">
                  {c.categoryLabel ?? c.category}
                </span>
              </span>
              <span className="font-mono text-[0.6rem] text-ink-faded shrink-0 flex items-center gap-1">
                {tagPreview}
                {isCurrent && <Check className="h-3 w-3 text-forest" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const SuppressedKeywordChip = ({
  token,
  rawStart,
  rawEnd,
  glossary,
  spells,
  onReplaceSpan,
}: {
  token: string;
  rawStart: number;
  rawEnd: number;
  glossary: GlossaryTerm[];
  spells?: SpellEntry[];
  onReplaceSpan: (rawStart: number, rawEnd: number, replacement: string, saveToLib: boolean) => void;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          className="rounded-sm border border-dashed border-destructive/50 bg-destructive/5 px-1 text-ink-faded hover:text-ink hover:border-destructive"
          title={`Keyword suppressed (\\\\${token}\\\\). Click to re-enable or change keyword.`}
        >
          {token}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        collisionPadding={16}
        className="parchment-card w-[min(92vw,24rem)] z-[115] p-3"
      >
        <div className="text-xs font-display text-destructive flex items-center gap-1.5">
          <Ban className="h-3.5 w-3.5" />
          <span>Suppressed Keyword: &ldquo;{token}&rdquo; (\\{token}\\)</span>
        </div>
        <KeywordRetargetMenu
          token={token}
          hasExplicitTag={true}
          glossary={glossary}
          spells={spells}
          onPick={(replacement, saveToLib, label) => {
            onReplaceSpan(rawStart, rawEnd, replacement, saveToLib);
            setOpen(false);
            toast.success(`Updated "${token}" → ${label}`);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};

const Keyword = ({
  token,
  entry,
  explicitTag,
  rawStart,
  rawEnd,
  map,
  multiMap,
  glossary,
  spells,
  sheetEditMode,
  onReplaceSpan,
}: {
  token: string;
  entry: GlossaryEntry;
  explicitTag?: string;
  rawStart: number;
  rawEnd: number;
  map: Map<string, GlossaryEntry>;
  multiMap: Map<string, GlossaryEntry[]>;
  glossary: GlossaryTerm[];
  spells?: SpellEntry[];
  sheetEditMode?: boolean;
  onReplaceSpan?: (rawStart: number, rawEnd: number, replacement: string, saveToLib: boolean) => void;
}) => {
  const triggerMode = useContext(PopoverTriggerModeContext);
  const isClickMode = triggerMode === 'click';
  const [open, setOpen] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [placement, setPlacement] = useState<{
    align: 'start' | 'center' | 'end';
    nestedSide: 'left' | 'right';
  }>({ align: 'start', nestedSide: 'right' });
  const visible = isClickMode ? open : open || hovering;

  const { main, nested } = useMemo(
    () =>
      renderFloatingCardBody(
        {
          id: entry.id,
          name: entry.name,
          subtitle: entry.categoryLabel,
          description: entry.description,
          spell: entry.spell,
        },
        map,
        multiMap,
        glossary,
        spells,
      ),
    [entry, map, multiMap, glossary, spells],
  );

  return (
    <Popover open={visible} onOpenChange={(o) => { if (!o) { setOpen(false); setHovering(false); } }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'keyword',
            sheetEditMode &&
              onReplaceSpan &&
              'ring-1 ring-oxblood/40 bg-oxblood/5 rounded-sm px-0.5 hover:bg-oxblood/15',
          )}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setPlacement(computeViewportPlacement(e.currentTarget, 'start'));
            setOpen((v) => !v);
          }}
          onMouseEnter={
            isClickMode
              ? undefined
              : (e) => {
                  setPlacement(computeViewportPlacement(e.currentTarget, 'start'));
                  setHovering(true);
                }
          }
          onMouseLeave={isClickMode ? undefined : () => setHovering(false)}
        >
          {token}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align={placement.align}
        collisionPadding={16}
        className="parchment-card w-[min(92vw,25rem)] max-w-[calc(100vw-2rem)] z-[110]"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onMouseEnter={isClickMode ? undefined : () => setHovering(true)}
        onMouseLeave={isClickMode ? undefined : () => setHovering(false)}
      >
        {main}
        {sheetEditMode && onReplaceSpan && (
          <KeywordRetargetMenu
            token={token}
            currentEntryId={entry.id}
            hasExplicitTag={explicitTag !== undefined}
            glossary={glossary}
            spells={spells}
            onPick={(replacement, saveToLib, label) => {
              onReplaceSpan(rawStart, rawEnd, replacement, saveToLib);
              setOpen(false);
              setHovering(false);
              toast.success(`Updated "${token}" → ${label}`);
            }}
          />
        )}
        {renderNestedSideCards(
          nested,
          map,
          multiMap,
          glossary,
          spells,
          isClickMode ? () => {} : setHovering,
          placement.nestedSide,
        )}
      </PopoverContent>
    </Popover>
  );
};

// =====================================================================
// KeywordText with built-in Edit Mode Inline Text & Keyword Tag Editor
// =====================================================================

export const KeywordText = ({
  text,
  onTextChange,
  editLabel,
}: {
  text: string;
  onTextChange?: (newText: string, saveToLibrary: boolean) => void;
  editLabel?: string;
}) => {
  const rawGlossary = useAppStore((s) => s.library.glossary);
  const rawSpells = useAppStore((s) => s.library.spells);
  const activeChar = useContext(ActiveCharacterSourcesContext);
  const glossary = useMemo(
    () => (activeChar ? filterLibraryBySources(rawGlossary, 'glossary', activeChar, false) : rawGlossary),
    [rawGlossary, activeChar],
  );
  const spells = useMemo(
    () => (activeChar ? filterLibraryBySources(rawSpells, 'spells', activeChar, false) : rawSpells),
    [rawSpells, activeChar],
  );
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const editSaveToLibrary = useAppStore((s) => s.editSaveToLibrary);

  const map = useMemo(() => buildGlossaryMap(glossary, spells), [glossary, spells]);
  const multiMap = useMemo(() => buildGlossaryMultiMap(glossary, spells), [glossary, spells]);

  const [editingRaw, setEditingRaw] = useState(false);
  const [draft, setDraft] = useState(text);
  const [selectionRange, setSelectionRange] = useState<{
    start: number;
    end: number;
    word: string;
  } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setDraft(text);
  }, [text]);

  useEffect(() => {
    if (!sheetEditMode) {
      setEditingRaw(false);
      setSelectionRange(null);
    }
  }, [sheetEditMode]);

  if (!text && (!sheetEditMode || !onTextChange)) return null;

  const handleReplaceSpan = (
    rawStart: number,
    rawEnd: number,
    replacement: string,
    saveToLib: boolean,
  ) => {
    if (!onTextChange) return;
    const nextText = text.slice(0, rawStart) + replacement + text.slice(rawEnd);
    onTextChange(nextText, saveToLib);
  };

  const captureTextareaSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end > start) {
      const selected = draft.slice(start, end).trim();
      if (selected && selected.length <= 50 && !selected.includes('\n')) {
        // Adjust start/end if trimmed whitespace
        const rawSlice = draft.slice(start, end);
        const leadTrim = rawSlice.indexOf(selected);
        setSelectionRange({
          start: start + leadTrim,
          end: start + leadTrim + selected.length,
          word: selected,
        });
        return;
      }
    }
    setSelectionRange(null);
  };

  const applyTagToDraftSelection = (tag: string) => {
    if (!selectionRange) return;
    const nextDraft =
      draft.slice(0, selectionRange.start) + tag + draft.slice(selectionRange.end);
    setDraft(nextDraft);
    setSelectionRange(null);
  };

  return (
    <span className="leading-relaxed whitespace-pre-wrap relative group/kw">
      {renderText(text, map, multiMap, glossary, spells, {
        interactive: true,
        sheetEditMode: sheetEditMode && Boolean(onTextChange),
        onReplaceSpan: onTextChange ? handleReplaceSpan : undefined,
      })}

      {sheetEditMode && onTextChange && !editingRaw && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDraft(text);
            setEditingRaw(true);
          }}
          className="ml-1.5 inline-flex items-center gap-1 rounded-sm border border-oxblood/40 bg-oxblood/10 px-1.5 py-0.2 text-[0.62rem] font-display uppercase tracking-wider text-oxblood-deep hover:bg-oxblood/20 transition-colors align-baseline"
          title="Edit description text or wrap words in keyword tags (\\\\word\\\\, \\s\\word\\\\, \\w\\word\\\\)"
        >
          <Pencil className="h-2.5 w-2.5" />
          <span>Edit Text / Keywords</span>
        </button>
      )}

      {sheetEditMode && onTextChange && editingRaw && (
        <div
          className="mt-2 rounded-sm border-2 border-oxblood/50 bg-parchment p-2.5 space-y-2 text-xs font-sans not-italic whitespace-normal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-display text-xs text-oxblood-deep flex items-center gap-1">
              <Pencil className="h-3.5 w-3.5" />
              {editLabel ? `Editing: ${editLabel}` : 'Edit Description & Keyword Tags'}
            </span>
            <span className="text-[0.65rem] text-ink-faded">
              Syntax: <code className="bg-parchment-dark/40 px-1 rounded">\\word\\</code> (ignore) ·{' '}
              <code className="bg-parchment-dark/40 px-1 rounded">\s\word\\</code> (spell) ·{' '}
              <code className="bg-parchment-dark/40 px-1 rounded">\w\word\\</code> (weapon) ·{' '}
              <code className="bg-parchment-dark/40 px-1 rounded">\c\word\\</code> (condition) ·{' '}
              <code className="bg-parchment-dark/40 px-1 rounded">\r:Target\word\\</code> (rule)
            </span>
          </div>

          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onSelect={captureTextareaSelection}
            onMouseUp={captureTextareaSelection}
            onKeyUp={captureTextareaSelection}
            rows={Math.min(8, Math.max(3, draft.split('\n').length + 1))}
            className="w-full rounded-sm border border-ink/40 bg-parchment-light p-2 text-xs text-ink font-mono leading-relaxed"
          />

          {/* Selection Helper Bar: Highlight any word (e.g. "light") in the textarea to pick which keyword it refers to! */}
          {selectionRange ? (
            <div className="rounded-sm border border-royal/40 bg-royal/5 p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-display text-[0.7rem] text-royal">
                  Selected word: &ldquo;{selectionRange.word}&rdquo; — Choose keyword behavior:
                </span>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => applyTagToDraftSelection(`\\\\${selectionRange.word}\\\\`)}
                    className="rounded-sm border border-destructive/50 bg-destructive/10 px-1.5 py-0.5 text-[0.65rem] font-semibold text-destructive hover:bg-destructive/20"
                  >
                    🚫 Do Not Embed (\\{selectionRange.word}\\)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTagToDraftSelection(`\\s\\${selectionRange.word}\\\\`)}
                    className="rounded-sm border border-royal/40 bg-parchment px-1.5 py-0.5 text-[0.65rem] text-royal hover:bg-royal/10"
                  >
                    ✨ Spell (\s\{selectionRange.word}\\)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTagToDraftSelection(`\\w\\${selectionRange.word}\\\\`)}
                    className="rounded-sm border border-oxblood/40 bg-parchment px-1.5 py-0.5 text-[0.65rem] text-oxblood-deep hover:bg-oxblood/10"
                  >
                    ⚔️ Weapon (\w\{selectionRange.word}\\)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTagToDraftSelection(`\\c\\${selectionRange.word}\\\\`)}
                    className="rounded-sm border border-amber-700/40 bg-parchment px-1.5 py-0.5 text-[0.65rem] text-amber-900 hover:bg-amber-500/10"
                  >
                    🛡️ Condition (\c\{selectionRange.word}\\)
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {getKeywordChoicesForToken(glossary, spells, selectionRange.word, 6).map((c) => {
                  const tag = formatPlaintextKeywordTag(selectionRange.word, c);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => applyTagToDraftSelection(tag)}
                      className="inline-flex items-center gap-1 rounded-sm border border-ink/25 bg-parchment px-2 py-0.5 text-[0.65rem] text-ink hover:border-forest hover:bg-forest/10"
                      title={`Wrap "${selectionRange.word}" as ${tag}`}
                    >
                      {categoryIcon(c.category)}
                      <span className="font-semibold">{c.name}</span>
                      <span className="text-ink-faded">({c.categoryLabel})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-[0.65rem] italic text-ink-faded">
              Tip: Highlight any word above (like &ldquo;light&rdquo; or &ldquo;reach&rdquo;) to pick which keyword it refers to or mark it Do Not Embed.
            </div>
          )}

          <div className="flex items-center justify-end gap-1.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => {
                setEditingRaw(false);
                setDraft(text);
              }}
              className="rounded-sm border border-ink/30 bg-parchment px-2.5 py-1 text-xs text-ink-faded hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onTextChange(draft, false);
                setEditingRaw(false);
                toast.success('Saved text locally to this character sheet');
              }}
              className={cn(
                'rounded-sm border px-2.5 py-1 text-xs font-display transition-colors',
                !editSaveToLibrary
                  ? 'border-ink bg-ink text-parchment font-semibold'
                  : 'border-ink/40 bg-parchment-light text-ink hover:bg-secondary',
              )}
            >
              Save Local (Sheet Only)
            </button>
            <button
              type="button"
              onClick={() => {
                onTextChange(draft, true);
                setEditingRaw(false);
                toast.success('Saved text to Character Sheet & Codex Library');
              }}
              className={cn(
                'rounded-sm border px-2.5 py-1 text-xs font-display inline-flex items-center gap-1 transition-colors',
                editSaveToLibrary
                  ? 'border-oxblood bg-oxblood text-primary-foreground font-semibold'
                  : 'border-royal/50 bg-royal/10 text-royal hover:bg-royal/20 font-semibold',
              )}
            >
              <BookMarked className="h-3 w-3" />
              Save to Sheet &amp; Library
            </button>
          </div>
        </div>
      )}
    </span>
  );
};
