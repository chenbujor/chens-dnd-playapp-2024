import { useMemo, useState } from 'react';
import type { Character } from '@/lib/types';
import { useAppStore } from '@/lib/store';
import { moveItemToTarget } from '@/lib/masonryLayout';

/**
 * Reusable live-WYSIWYG drag-and-reorder hook persisted per character in `uiPrefs.sectionOrders[listKey]`.
 */
export function useSectionOrder<T extends string>(
  character: Character,
  listKey: string,
  defaultIds: readonly T[],
) {
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const [dragArmedId, setDragArmedId] = useState<T | null>(null);
  const [draggedId, setDraggedId] = useState<T | null>(null);
  const [liveOrder, setLiveOrder] = useState<T[] | null>(null);

  const savedRaw = character.uiPrefs?.sectionOrders?.[listKey];
  const persistedOrder = useMemo<T[]>(() => {
    const valid = new Set<string>(defaultIds);
    const saved = (savedRaw ?? []).filter((id): id is T => valid.has(id));
    const seen = new Set<T>(saved);
    return [...saved, ...defaultIds.filter((id) => !seen.has(id))];
  }, [savedRaw, defaultIds]);

  const displayOrder = liveOrder ?? persistedOrder;

  const commitOrder = () => {
    if (liveOrder) {
      const existing = character.uiPrefs?.sectionOrders ?? {};
      updateCharacter(character.id, {
        uiPrefs: {
          ...(character.uiPrefs ?? {}),
          sectionOrders: {
            ...existing,
            [listKey]: liveOrder,
          },
        },
      });
    }
    setDraggedId(null);
    setLiveOrder(null);
    setDragArmedId(null);
  };

  const getItemDragProps = (id: T) => ({
    draggable: dragArmedId === id,
    onDragStart: (e: React.DragEvent) => {
      if (dragArmedId !== id) {
        e.preventDefault();
        return;
      }
      e.stopPropagation();
      setDraggedId(id);
      setLiveOrder(persistedOrder);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `${listKey}:${id}`);
    },
    onDragEnter: (e: React.DragEvent) => {
      if (!draggedId || draggedId === id) return;
      e.preventDefault();
      e.stopPropagation();
      setLiveOrder((cur) => moveItemToTarget(cur ?? persistedOrder, draggedId, id));
    },
    onDragOver: (e: React.DragEvent) => {
      if (!draggedId) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
    },
    onDrop: (e: React.DragEvent) => {
      if (!draggedId) return;
      e.preventDefault();
      e.stopPropagation();
      commitOrder();
    },
    onDragEnd: (e: React.DragEvent) => {
      e.stopPropagation();
      setDraggedId(null);
      setLiveOrder(null);
      setDragArmedId(null);
    },
    onMouseUp: () => {
      if (dragArmedId === id) setDragArmedId(null);
    },
  });

  const containerDragProps = {
    onDragOver: (e: React.DragEvent) => {
      if (draggedId) e.preventDefault();
    },
    onDrop: (e: React.DragEvent) => {
      if (draggedId) {
        e.preventDefault();
        commitOrder();
      }
    },
  };

  return {
    orderedIds: displayOrder,
    draggedId,
    armDrag: (id: T) => setDragArmedId(id),
    getItemDragProps,
    containerDragProps,
  };
}

/**
 * Multi-column drag-and-reorder hook persisted per character in `uiPrefs.sectionOrders`.
 * Supports live reordering within a column and dragging panels across columns (e.g., Left / Middle / Right).
 */
export function useMultiColumnOrder<Col extends string, T extends string>(
  character: Character,
  columnStorageKeys: Record<Col, string>,
  defaultColumns: Record<Col, readonly T[]>,
) {
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const [dragArmedId, setDragArmedId] = useState<T | null>(null);
  const [dragged, setDragged] = useState<{ id: T; fromCol: Col } | null>(null);
  const [liveSameColOrder, setLiveSameColOrder] = useState<T[] | null>(null);
  const [crossDropTarget, setCrossDropTarget] = useState<{ col: Col; index: number } | null>(null);

  const colNames = Object.keys(defaultColumns) as Col[];
  const sectionOrders = character.uiPrefs?.sectionOrders;

  const persistedColumns = useMemo<Record<Col, T[]>>(() => {
    const valid = new Set<string>();
    for (const col of colNames) {
      for (const id of defaultColumns[col]) valid.add(id);
    }
    const seen = new Set<T>();
    const result = {} as Record<Col, T[]>;

    for (const col of colNames) {
      const savedRaw = sectionOrders?.[columnStorageKeys[col]] ?? [];
      const list: T[] = [];
      for (const id of savedRaw) {
        if (valid.has(id) && !seen.has(id as T)) {
          seen.add(id as T);
          list.push(id as T);
        }
      }
      result[col] = list;
    }

    for (const col of colNames) {
      for (const id of defaultColumns[col]) {
        if (!seen.has(id)) {
          seen.add(id);
          result[col].push(id);
        }
      }
    }

    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionOrders]);

  const displayColumns = useMemo<Record<Col, T[]>>(() => {
    if (!dragged || !liveSameColOrder) return persistedColumns;
    return {
      ...persistedColumns,
      [dragged.fromCol]: liveSameColOrder,
    };
  }, [persistedColumns, dragged, liveSameColOrder]);

  const resetDrag = () => {
    setDragged(null);
    setLiveSameColOrder(null);
    setCrossDropTarget(null);
    setDragArmedId(null);
  };

  const commitDrop = () => {
    if (!dragged) {
      resetDrag();
      return;
    }
    const nextColumns = {} as Record<Col, T[]>;
    for (const col of colNames) {
      nextColumns[col] = [...persistedColumns[col]];
    }

    if (crossDropTarget && crossDropTarget.col !== dragged.fromCol) {
      nextColumns[dragged.fromCol] = nextColumns[dragged.fromCol].filter((x) => x !== dragged.id);
      const targetList = nextColumns[crossDropTarget.col].filter((x) => x !== dragged.id);
      const insertAt = Math.max(0, Math.min(crossDropTarget.index, targetList.length));
      targetList.splice(insertAt, 0, dragged.id);
      nextColumns[crossDropTarget.col] = targetList;
    } else if (liveSameColOrder) {
      nextColumns[dragged.fromCol] = liveSameColOrder;
    }

    const existing = character.uiPrefs?.sectionOrders ?? {};
    const updatedOrders: Record<string, string[]> = { ...existing };
    for (const col of colNames) {
      updatedOrders[columnStorageKeys[col]] = nextColumns[col];
    }

    updateCharacter(character.id, {
      uiPrefs: {
        ...(character.uiPrefs ?? {}),
        sectionOrders: updatedOrders,
      },
    });
    resetDrag();
  };

  const getItemDragProps = (col: Col, id: T) => ({
    draggable: dragArmedId === id,
    onDragStart: (e: React.DragEvent) => {
      if (dragArmedId !== id) {
        e.preventDefault();
        return;
      }
      e.stopPropagation();
      setDragged({ id, fromCol: col });
      setLiveSameColOrder(persistedColumns[col]);
      setCrossDropTarget(null);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `${columnStorageKeys[col]}:${id}`);
    },
    onDragEnter: (e: React.DragEvent) => {
      if (!dragged) return;
      e.preventDefault();
      e.stopPropagation();
      if (col === dragged.fromCol) {
        if (crossDropTarget) setCrossDropTarget(null);
        if (dragged.id !== id) {
          setLiveSameColOrder((cur) => moveItemToTarget(cur ?? persistedColumns[col], dragged.id, id));
        }
      }
    },
    onDragOver: (e: React.DragEvent) => {
      if (!dragged) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
      if (col !== dragged.fromCol) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const idx = persistedColumns[col].indexOf(id);
        if (idx !== -1) {
          const insertIdx = e.clientY < rect.top + rect.height / 2 ? idx : idx + 1;
          setCrossDropTarget((prev) =>
            prev && prev.col === col && prev.index === insertIdx ? prev : { col, index: insertIdx },
          );
        }
      }
    },
    onDrop: (e: React.DragEvent) => {
      if (!dragged) return;
      e.preventDefault();
      e.stopPropagation();
      commitDrop();
    },
    onDragEnd: (e: React.DragEvent) => {
      e.stopPropagation();
      resetDrag();
    },
    onMouseUp: () => {
      if (dragArmedId === id) setDragArmedId(null);
    },
  });

  const getColumnDragProps = (col: Col) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!dragged) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (col === dragged.fromCol) {
        if (crossDropTarget) setCrossDropTarget(null);
      } else {
        setCrossDropTarget((prev) =>
          prev && prev.col === col ? prev : { col, index: persistedColumns[col].length },
        );
      }
    },
    onDrop: (e: React.DragEvent) => {
      if (!dragged) return;
      e.preventDefault();
      commitDrop();
    },
  });

  return {
    columns: displayColumns,
    draggedId: dragged?.id ?? null,
    draggedFromCol: dragged?.fromCol ?? null,
    crossDropTarget,
    armDrag: (id: T) => setDragArmedId(id),
    getItemDragProps,
    getColumnDragProps,
  };
}
