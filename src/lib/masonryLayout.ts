export type MasonrySegment<T extends string> =
  | { kind: 'full'; id: T }
  | { kind: 'pair'; left: T[]; right: T[] };

/**
 * Packs consecutive half-width items into 2 independent vertical columns (eliminating
 * CSS Grid row-height dead gaps), while full-width items span cleanly across the page.
 */
export function buildMasonrySegments<T extends string>(
  ids: T[],
  getWidth: (id: T) => 'full' | 'half',
): MasonrySegment<T>[] {
  const segments: MasonrySegment<T>[] = [];
  let halfRun: T[] = [];

  const flushHalfRun = () => {
    if (halfRun.length === 0) return;
    const left: T[] = [];
    const right: T[] = [];
    halfRun.forEach((id, i) => {
      if (i % 2 === 0) left.push(id);
      else right.push(id);
    });
    segments.push({ kind: 'pair', left, right });
    halfRun = [];
  };

  for (const id of ids) {
    if (getWidth(id) === 'full') {
      flushHalfRun();
      segments.push({ kind: 'full', id });
    } else {
      halfRun.push(id);
    }
  }
  flushHalfRun();
  return segments;
}

/** Moves `sourceId` to `targetId`'s current index in `list`. */
export function moveItemToTarget<T extends string>(list: T[], sourceId: T, targetId: T): T[] {
  if (sourceId === targetId) return list;
  const fromIdx = list.indexOf(sourceId);
  const toIdx = list.indexOf(targetId);
  if (fromIdx < 0 || toIdx < 0) return list;
  const next = [...list];
  next.splice(fromIdx, 1);
  next.splice(toIdx, 0, sourceId);
  return next;
}

/** Merges a reordered visible list back into the full ordered list while keeping hidden items in place. */
export function mergeVisibleOrder<T extends string>(
  fullOrder: T[],
  newVisibleOrder: T[],
  hiddenSet: Set<T>,
): T[] {
  let vi = 0;
  return fullOrder.map((id) => (hiddenSet.has(id) ? id : newVisibleOrder[vi++] ?? id));
}
