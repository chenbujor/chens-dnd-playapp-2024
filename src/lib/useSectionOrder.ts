import { useMemo, useRef, useState } from 'react';
import type { Character } from '@/lib/types';
import { useAppStore } from '@/lib/store';
import { moveItemToTarget } from '@/lib/masonryLayout';

const TOUCH_HOLD_MS = 350;
const TOUCH_MOVE_CANCEL_PX = 10;

function isInteractiveTouchTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('input, textarea, select, a, [contenteditable="true"]'));
}

export interface TouchHoldDragCallbacks {
  onActivate: () => void;
  onMove: (clientX: number, clientY: number) => void;
  onEnd: () => void;
}

/**
 * Reusable mobile tap-and-hold (350ms) drag initiator.
 * Cancels cleanly if the user scrolls before 350ms; once activated, vibrates briefly
 * and streams pointer coordinates until finger lift, auto-scrolling near screen edges.
 */
export function startTouchHoldDrag(
  e: React.TouchEvent,
  callbacks: TouchHoldDragCallbacks,
  options?: { allowInteractive?: boolean },
) {
  if (e.touches.length !== 1) return;
  if (!options?.allowInteractive && isInteractiveTouchTarget(e.target)) return;

  const t0 = e.touches[0];
  const startX = t0.clientX;
  const startY = t0.clientY;
  let activated = false;
  let finished = false;
  let timerId: number | null = null;

  const cleanup = () => {
    if (finished) return;
    finished = true;
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    window.removeEventListener('touchmove', onWindowTouchMove);
    window.removeEventListener('touchend', onWindowTouchEnd);
    window.removeEventListener('touchcancel', onWindowTouchEnd);
  };

  const onWindowTouchMove = (ev: TouchEvent) => {
    if (ev.touches.length !== 1) {
      if (activated) callbacks.onEnd();
      cleanup();
      return;
    }
    const t = ev.touches[0];
    if (!activated) {
      if (Math.hypot(t.clientX - startX, t.clientY - startY) > TOUCH_MOVE_CANCEL_PX) {
        cleanup();
      }
      return;
    }
    ev.preventDefault();
    // Gentle edge auto-scroll while holding & dragging near top/bottom of phone screen
    const margin = 64;
    if (t.clientY < margin) {
      window.scrollBy(0, -10);
    } else if (t.clientY > window.innerHeight - margin) {
      window.scrollBy(0, 10);
    }
    callbacks.onMove(t.clientX, t.clientY);
  };

  const onWindowTouchEnd = () => {
    if (activated) {
      callbacks.onEnd();
    }
    cleanup();
  };

  timerId = window.setTimeout(() => {
    if (finished) return;
    activated = true;
    try {
      navigator.vibrate?.(25);
    } catch {
      // ignore unsupported vibrate
    }
    callbacks.onActivate();
  }, TOUCH_HOLD_MS);

  window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
  window.addEventListener('touchend', onWindowTouchEnd);
  window.addEventListener('touchcancel', onWindowTouchEnd);
}

/**
 * Reusable live-WYSIWYG drag-and-reorder hook persisted per character in `uiPrefs.sectionOrders[listKey]`.
 * Supports desktop HTML5 drag-and-drop AND mobile tap-and-hold (350ms) drag-and-reorder.
 */
export function useSectionOrder<T extends string>(
  character: Character,
  listKey: string,
  defaultIds: readonly T[],
  enabled = true,
) {
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const [dragArmedId, setDragArmedId] = useState<T | null>(null);
  const [draggedId, setDraggedId] = useState<T | null>(null);
  const [liveOrder, setLiveOrder] = useState<T[] | null>(null);
  const liveOrderRef = useRef<T[] | null>(null);
  liveOrderRef.current = liveOrder;

  const savedRaw = character.uiPrefs?.sectionOrders?.[listKey];
  const persistedOrder = useMemo<T[]>(() => {
    const valid = new Set<string>(defaultIds);
    const saved = (savedRaw ?? []).filter((id): id is T => valid.has(id));
    const seen = new Set<T>(saved);
    return [...saved, ...defaultIds.filter((id) => !seen.has(id))];
  }, [savedRaw, defaultIds]);

  const persistedOrderRef = useRef(persistedOrder);
  persistedOrderRef.current = persistedOrder;

  const displayOrder = liveOrder ?? persistedOrder;

  const commitOrder = () => {
    const orderToSave = liveOrderRef.current;
    if (orderToSave) {
      const existing = character.uiPrefs?.sectionOrders ?? {};
      updateCharacter(character.id, {
        uiPrefs: {
          ...(character.uiPrefs ?? {}),
          sectionOrders: {
            ...existing,
            [listKey]: orderToSave,
          },
        },
      });
    }
    liveOrderRef.current = null;
    setDraggedId(null);
    setLiveOrder(null);
    setDragArmedId(null);
  };

  const getItemDragProps = (id: T) => {
    if (!enabled) {
      return {
        draggable: false,
      };
    }
    return {
      'data-dnd-list': listKey,
      'data-dnd-item': id,
      draggable: dragArmedId === id,
      onDragStart: (e: React.DragEvent) => {
        if (dragArmedId !== id) {
          e.preventDefault();
          return;
        }
        e.stopPropagation();
        setDraggedId(id);
        liveOrderRef.current = persistedOrder;
        setLiveOrder(persistedOrder);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', `${listKey}:${id}`);
      },
      onDragEnter: (e: React.DragEvent) => {
        if (!draggedId || draggedId === id) return;
        e.preventDefault();
        e.stopPropagation();
        setLiveOrder((cur) => {
          const next = moveItemToTarget(cur ?? persistedOrder, draggedId, id);
          liveOrderRef.current = next;
          return next;
        });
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
        liveOrderRef.current = null;
        setDraggedId(null);
        setLiveOrder(null);
        setDragArmedId(null);
      },
      onMouseUp: () => {
        if (dragArmedId === id) setDragArmedId(null);
      },
      onTouchStart: (e: React.TouchEvent) => {
        startTouchHoldDrag(e, {
          onActivate: () => {
            setDraggedId(id);
            liveOrderRef.current = persistedOrderRef.current;
            setLiveOrder(persistedOrderRef.current);
          },
          onMove: (clientX, clientY) => {
            const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
            const targetEl = el?.closest(`[data-dnd-list="${listKey}"]`) as HTMLElement | null;
            const targetId = targetEl?.getAttribute('data-dnd-item') as T | null;
            if (targetId && targetId !== id) {
              setLiveOrder((cur) => {
                const next = moveItemToTarget(cur ?? persistedOrderRef.current, id, targetId);
                liveOrderRef.current = next;
                return next;
              });
            }
          },
          onEnd: () => {
            commitOrder();
          },
        });
      },
    };
  };

  const containerDragProps = enabled
    ? {
        onDragOver: (e: React.DragEvent) => {
          if (draggedId) e.preventDefault();
        },
        onDrop: (e: React.DragEvent) => {
          if (draggedId) {
            e.preventDefault();
            commitOrder();
          }
        },
      }
    : {};

  return {
    orderedIds: displayOrder,
    draggedId,
    armDrag: (id: T) => {
      if (enabled) setDragArmedId(id);
    },
    getItemDragProps,
    containerDragProps,
  };
}

/**
 * Multi-column drag-and-reorder hook persisted per character in `uiPrefs.sectionOrders`.
 * Supports live reordering within a column and dragging panels across columns (e.g., Left / Middle / Right),
 * on both desktop (HTML5 drag) and mobile (tap-and-hold 350ms).
 */
export function useMultiColumnOrder<Col extends string, T extends string>(
  character: Character,
  columnStorageKeys: Record<Col, string>,
  defaultColumns: Record<Col, readonly T[]>,
  enabled = true,
) {
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const [dragArmedId, setDragArmedId] = useState<T | null>(null);
  const [dragged, setDragged] = useState<{ id: T; fromCol: Col } | null>(null);
  const [liveSameColOrder, setLiveSameColOrder] = useState<T[] | null>(null);
  const [crossDropTarget, setCrossDropTarget] = useState<{ col: Col; index: number } | null>(null);

  const draggedRef = useRef<{ id: T; fromCol: Col } | null>(null);
  draggedRef.current = dragged;
  const liveSameColOrderRef = useRef<T[] | null>(null);
  liveSameColOrderRef.current = liveSameColOrder;
  const crossDropTargetRef = useRef<{ col: Col; index: number } | null>(null);
  crossDropTargetRef.current = crossDropTarget;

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

  const persistedColumnsRef = useRef(persistedColumns);
  persistedColumnsRef.current = persistedColumns;

  const displayColumns = useMemo<Record<Col, T[]>>(() => {
    if (!dragged || !liveSameColOrder) return persistedColumns;
    return {
      ...persistedColumns,
      [dragged.fromCol]: liveSameColOrder,
    };
  }, [persistedColumns, dragged, liveSameColOrder]);

  const resetDrag = () => {
    draggedRef.current = null;
    liveSameColOrderRef.current = null;
    crossDropTargetRef.current = null;
    setDragged(null);
    setLiveSameColOrder(null);
    setCrossDropTarget(null);
    setDragArmedId(null);
  };

  const commitDrop = () => {
    const curDragged = draggedRef.current;
    if (!curDragged) {
      resetDrag();
      return;
    }
    const curPersisted = persistedColumnsRef.current;
    const curCross = crossDropTargetRef.current;
    const curSame = liveSameColOrderRef.current;

    const nextColumns = {} as Record<Col, T[]>;
    for (const col of colNames) {
      nextColumns[col] = [...curPersisted[col]];
    }

    if (curCross && curCross.col !== curDragged.fromCol) {
      nextColumns[curDragged.fromCol] = nextColumns[curDragged.fromCol].filter((x) => x !== curDragged.id);
      const targetList = nextColumns[curCross.col].filter((x) => x !== curDragged.id);
      const insertAt = Math.max(0, Math.min(curCross.index, targetList.length));
      targetList.splice(insertAt, 0, curDragged.id);
      nextColumns[curCross.col] = targetList;
    } else if (curSame) {
      nextColumns[curDragged.fromCol] = curSame;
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

  const getItemDragProps = (col: Col, id: T) => {
    if (!enabled) {
      return {
        draggable: false,
      };
    }
    return {
      'data-dnd-multicol-col': col,
      'data-dnd-multicol-item': id,
      draggable: dragArmedId === id,
      onDragStart: (e: React.DragEvent) => {
        if (dragArmedId !== id) {
          e.preventDefault();
          return;
        }
        e.stopPropagation();
        const nextDragged = { id, fromCol: col };
        draggedRef.current = nextDragged;
        liveSameColOrderRef.current = persistedColumns[col];
        crossDropTargetRef.current = null;
        setDragged(nextDragged);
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
          if (crossDropTarget) {
            crossDropTargetRef.current = null;
            setCrossDropTarget(null);
          }
          if (dragged.id !== id) {
            setLiveSameColOrder((cur) => {
              const next = moveItemToTarget(cur ?? persistedColumns[col], dragged.id, id);
              liveSameColOrderRef.current = next;
              return next;
            });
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
            setCrossDropTarget((prev) => {
              const next = prev && prev.col === col && prev.index === insertIdx ? prev : { col, index: insertIdx };
              crossDropTargetRef.current = next;
              return next;
            });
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
      onTouchStart: (e: React.TouchEvent) => {
        startTouchHoldDrag(e, {
          onActivate: () => {
            const nextDragged = { id, fromCol: col };
            draggedRef.current = nextDragged;
            liveSameColOrderRef.current = persistedColumnsRef.current[col];
            crossDropTargetRef.current = null;
            setDragged(nextDragged);
            setLiveSameColOrder(persistedColumnsRef.current[col]);
            setCrossDropTarget(null);
          },
          onMove: (clientX, clientY) => {
            const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
            const itemEl = el?.closest('[data-dnd-multicol-item]') as HTMLElement | null;
            if (itemEl) {
              const targetCol = itemEl.getAttribute('data-dnd-multicol-col') as Col | null;
              const targetId = itemEl.getAttribute('data-dnd-multicol-item') as T | null;
              if (targetCol && targetId) {
                if (targetCol === col) {
                  crossDropTargetRef.current = null;
                  setCrossDropTarget(null);
                  if (targetId !== id) {
                    setLiveSameColOrder((cur) => {
                      const next = moveItemToTarget(cur ?? persistedColumnsRef.current[col], id, targetId);
                      liveSameColOrderRef.current = next;
                      return next;
                    });
                  }
                } else {
                  const rect = itemEl.getBoundingClientRect();
                  const idx = persistedColumnsRef.current[targetCol].indexOf(targetId);
                  if (idx !== -1) {
                    const insertIdx = clientY < rect.top + rect.height / 2 ? idx : idx + 1;
                    const next = { col: targetCol, index: insertIdx };
                    crossDropTargetRef.current = next;
                    setCrossDropTarget(next);
                  }
                }
                return;
              }
            }
            const colEl = el?.closest('[data-dnd-multicol-container]') as HTMLElement | null;
            const targetCol = colEl?.getAttribute('data-dnd-multicol-container') as Col | null;
            if (targetCol && targetCol !== col) {
              const next = { col: targetCol, index: persistedColumnsRef.current[targetCol].length };
              crossDropTargetRef.current = next;
              setCrossDropTarget(next);
            }
          },
          onEnd: () => {
            commitDrop();
          },
        });
      },
    };
  };

  const getColumnDragProps = (col: Col) => {
    if (!enabled) return {};
    return {
      'data-dnd-multicol-container': col,
      onDragOver: (e: React.DragEvent) => {
        if (!dragged) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (col === dragged.fromCol) {
          if (crossDropTarget) {
            crossDropTargetRef.current = null;
            setCrossDropTarget(null);
          }
        } else {
          setCrossDropTarget((prev) => {
            const next = prev && prev.col === col ? prev : { col, index: persistedColumns[col].length };
            crossDropTargetRef.current = next;
            return next;
          });
        }
      },
      onDrop: (e: React.DragEvent) => {
        if (!dragged) return;
        e.preventDefault();
        commitDrop();
      },
    };
  };

  return {
    columns: displayColumns,
    draggedId: dragged?.id ?? null,
    draggedFromCol: dragged?.fromCol ?? null,
    crossDropTarget,
    armDrag: (id: T) => {
      if (enabled) setDragArmedId(id);
    },
    getItemDragProps,
    getColumnDragProps,
  };
}
