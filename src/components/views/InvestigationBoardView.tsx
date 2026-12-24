import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Character,
  CharacterNotesData,
  InvestigationBoard,
  InvestigationBoardEdge,
  InvestigationBoardNode,
  InvestigationBoardZone,
  InvestigationEdgeAttachment,
  InvestigationEdgeColor,
  NoteImageEntry,
  NoteOrgItemEntry,
  NotePersonEntry,
} from '@/lib/types';
import { useAppStore, uid } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { KeywordText } from '@/components/KeywordText';
import { BoardSketchModal } from './BoardSketchModal';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  FolderPlus,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Link2,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  MousePointer,
  Paperclip,
  PenTool,
  Pencil,
  Pin,
  Plus,
  Search,
  Square,
  StickyNote,
  Trash2,
  Undo2,
  Unlink,
  Upload,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

function pointInPolygon(px: number, py: number, pts: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function compressBoardImageBlob(blob: Blob, maxWidth = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const isPng = blob.type === 'image/png' && blob.size < 250_000;
        resolve(isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(blob);
  });
}

interface Props {
  character: Character;
}

const CARD_W = 200;
const CARD_MIN_H = 68;
const GROUP_HEADER_H = 54;
const MEMBER_H = 54;
const MEMBER_GAP = 6;
const STACK_PAD_TOP = 8;
const STACK_PAD_BOTTOM = 10;
const NESTED_STACK_PAD_TOP = 6;
const NESTED_STACK_PAD_BOTTOM = 6;

const EDGE_COLORS: Record<
  InvestigationEdgeColor,
  { label: string; stroke: string; badgeBg: string; badgeBorder: string; badgeText: string; dot: string }
> = {
  oxblood: {
    label: 'Oxblood Red',
    stroke: '#8b2635',
    badgeBg: '#f3d87a',
    badgeBorder: '#8b2635',
    badgeText: '#2a1f16',
    dot: '#8b2635',
  },
  royal: {
    label: 'Royal Blue',
    stroke: '#254e7a',
    badgeBg: '#dce8f6',
    badgeBorder: '#254e7a',
    badgeText: '#1c3554',
    dot: '#254e7a',
  },
  forest: {
    label: 'Forest Green',
    stroke: '#2f5d3a',
    badgeBg: '#d8ecd9',
    badgeBorder: '#2f5d3a',
    badgeText: '#1e3e26',
    dot: '#2f5d3a',
  },
  gold: {
    label: 'Amber Gold',
    stroke: '#a67608',
    badgeBg: '#faecc2',
    badgeBorder: '#a67608',
    badgeText: '#4a3204',
    dot: '#b8860b',
  },
  ink: {
    label: 'Dark Ink',
    stroke: '#2a1f16',
    badgeBg: '#efe5ce',
    badgeBorder: '#2a1f16',
    badgeText: '#2a1f16',
    dot: '#2a1f16',
  },
};

const ZONE_COLORS: Record<
  InvestigationEdgeColor,
  { fill: string; border: string; headerBg: string; headerText: string; minimapFill: string }
> = {
  forest: {
    fill: 'rgba(47, 93, 58, 0.09)',
    border: 'rgba(47, 93, 58, 0.55)',
    headerBg: 'rgba(47, 93, 58, 0.9)',
    headerText: '#f7f1e3',
    minimapFill: 'rgba(47, 93, 58, 0.22)',
  },
  royal: {
    fill: 'rgba(37, 78, 122, 0.09)',
    border: 'rgba(37, 78, 122, 0.55)',
    headerBg: 'rgba(37, 78, 122, 0.9)',
    headerText: '#f7f1e3',
    minimapFill: 'rgba(37, 78, 122, 0.22)',
  },
  gold: {
    fill: 'rgba(184, 134, 11, 0.11)',
    border: 'rgba(166, 118, 8, 0.6)',
    headerBg: 'rgba(146, 102, 6, 0.92)',
    headerText: '#f7f1e3',
    minimapFill: 'rgba(184, 134, 11, 0.24)',
  },
  oxblood: {
    fill: 'rgba(139, 38, 53, 0.09)',
    border: 'rgba(139, 38, 53, 0.55)',
    headerBg: 'rgba(139, 38, 53, 0.9)',
    headerText: '#f7f1e3',
    minimapFill: 'rgba(139, 38, 53, 0.22)',
  },
  ink: {
    fill: 'rgba(42, 31, 22, 0.07)',
    border: 'rgba(42, 31, 22, 0.45)',
    headerBg: 'rgba(42, 31, 22, 0.88)',
    headerText: '#f7f1e3',
    minimapFill: 'rgba(42, 31, 22, 0.18)',
  },
};

const ATTITUDE_STYLES: Record<string, string> = {
  ally: 'bg-forest/15 text-forest border-forest/40',
  neutral: 'bg-ink/10 text-ink border-ink/30',
  enemy: 'bg-oxblood/15 text-oxblood-deep border-oxblood/40',
  unknown: 'bg-gold/20 text-amber-900 border-amber-700/40',
};

const ORG_KINDS: { value: NoteOrgItemEntry['kind']; label: string }[] = [
  { value: 'organization', label: 'Organization' },
  { value: 'place', label: 'Place' },
  { value: 'item', label: 'Item / Clue' },
  { value: 'quest', label: 'Quest' },
  { value: 'other', label: 'Other' },
];

interface ResolvedNodeInfo {
  title: string;
  subtitle?: string;
  notes?: string;
  badge: string;
  badgeCls: string;
  imageUrl?: string;
  missing?: boolean;
}

export const InvestigationBoardView = ({ character: c }: Props) => {
  const update = useAppStore((s) => s.updateCharacter);
  const allCharacters = useAppStore((s) => s.characters);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const setSheetEditMode = useAppStore((s) => s.setSheetEditMode);
  const otherCharacters = useMemo(
    () => Object.values(allCharacters).filter((ch) => ch.id !== c.id),
    [allCharacters, c.id],
  );

  const notesData: CharacterNotesData = c.notesData ?? {};
  const people = notesData.people ?? [];
  const orgsAndStuff = notesData.orgsAndStuff ?? [];
  const images = notesData.images ?? [];
  const storedBoards = notesData.boards ?? [];

  const patchNotesData = useCallback(
    (patch: Partial<CharacterNotesData>) => {
      update(c.id, {
        notesData: {
          ...(c.notesData ?? {}),
          ...patch,
        },
      });
    },
    [c.id, c.notesData, update],
  );

  // Active board (lazily uses a default board if none exist yet)
  const fallbackBoard = useMemo<InvestigationBoard>(
    () => ({
      id: 'board-default',
      name: 'Campaign Board 1',
      nodes: [],
      edges: [],
      viewport: { x: 80, y: 80, zoom: 1 },
    }),
    [],
  );

  const boards = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
  const activeBoard =
    boards.find((b) => b.id === notesData.activeBoardId) ?? boards[0];

  const [undoStack, setUndoStack] = useState<InvestigationBoard[]>([]);

  const updateActiveBoard = useCallback(
    (updater: (board: InvestigationBoard) => InvestigationBoard, recordUndo = true) => {
      const currentList = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
      const currentBoard = currentList.find((b) => b.id === activeBoard.id) ?? activeBoard;
      if (recordUndo) {
        const snapshot: InvestigationBoard = {
          ...currentBoard,
          nodes: currentBoard.nodes.map((n) => ({
            ...n,
            memberIds: n.memberIds ? [...n.memberIds] : undefined,
          })),
          edges: currentBoard.edges.map((e) => ({ ...e })),
          zones: currentBoard.zones ? currentBoard.zones.map((z) => ({ ...z })) : undefined,
          viewport: currentBoard.viewport ? { ...currentBoard.viewport } : undefined,
        };
        setUndoStack((prev) => [...prev.slice(-29), snapshot]);
      }
      const nextList = currentList.map((b) => (b.id === activeBoard.id ? updater(b) : b));
      patchNotesData({ boards: nextList, activeBoardId: activeBoard.id });
    },
    [storedBoards, fallbackBoard, activeBoard, patchNotesData],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevBoard = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    const currentList = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
    const nextList = currentList.map((b) => (b.id === activeBoard.id ? prevBoard : b));
    patchNotesData({ boards: nextList, activeBoardId: activeBoard.id });
  }, [undoStack, storedBoards, fallbackBoard, activeBoard.id, patchNotesData]);

  // Viewport state (world -> screen: screen = world * zoom + offset)
  const [viewport, setViewport] = useState<{ x: number; y: number; zoom: number }>(
    () => activeBoard.viewport ?? { x: 80, y: 80, zoom: 1 },
  );
  const lastBoardIdRef = useRef(activeBoard.id);
  useEffect(() => {
    if (lastBoardIdRef.current !== activeBoard.id) {
      lastBoardIdRef.current = activeBoard.id;
      setViewport(activeBoard.viewport ?? { x: 80, y: 80, zoom: 1 });
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setSelectedZoneId(null);
      setConnectingFromId(null);
      setUndoStack([]);
    }
  }, [activeBoard.id, activeBoard.viewport]);

  // UI state
  const canvasRef = useRef<HTMLDivElement>(null);
  const inspectorRef = useRef<HTMLElement>(null);
  const picFileInputRef = useRef<HTMLInputElement>(null);
  const mapFileInputRef = useRef<HTMLInputElement>(null);
  const [deckMenuDragOver, setDeckMenuDragOver] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ imageId?: string; title: string; url: string; description?: string } | null>(null);
  const [sketchModal, setSketchModal] = useState<{ bgImageId?: string; title?: string } | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [inspectedAttachment, setInspectedAttachment] = useState<{
    att: InvestigationEdgeAttachment;
    edgeId: string;
  } | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const justFinishedConnectRef = useRef(false);
  const justDraggedNodeRef = useRef(false);
  const [showOldConnections, setShowOldConnections] = useState(false);
  const [showHiddenNodes, setShowHiddenNodes] = useState(false);
  const [showMinimap, setShowMinimap] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPinTray, setShowPinTray] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);
  const [mobileInspectorExpanded, setMobileInspectorExpanded] = useState(false);
  const [showMapConfig, setShowMapConfig] = useState(false);
  const [showTransferBar, setShowTransferBar] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [pulseNodeId, setPulseNodeId] = useState<string | null>(null);

  // Board management UI state
  const [renamingBoard, setRenamingBoard] = useState(false);
  const [boardNameDraft, setBoardNameDraft] = useState('');

  // Quick-create modal/panel in Pin Tray
  const [trayFilter, setTrayFilter] = useState('');
  const [creatingCustom, setCreatingCustom] = useState<null | 'custom' | 'group' | 'person' | 'org'>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftOrgKind, setDraftOrgKind] = useState<NoteOrgItemEntry['kind']>('organization');
  const [draftNotes, setDraftNotes] = useState('');

  // Connecting state (Edit Mode — supports single or mass connection)
  const [connectingFromId, setConnectingFromId] = useState<string | null>(null);
  const [connectingFromIds, setConnectingFromIds] = useState<string[] | null>(null);
  const [massEditEdgeIds, setMassEditEdgeIds] = useState<string[] | null>(null);
  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number } | null>(null);

  // Multi-select tool state (Edit Mode)
  const [toolMode, setToolMode] = useState<'pan' | 'box' | 'lasso'>('pan');
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(() => new Set());
  const [boxSelect, setBoxSelect] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [lassoPoints, setLassoPoints] = useState<{ x: number; y: number }[] | null>(null);
  const selectAdditiveRef = useRef(false);

  // Dragging state (pan or node drag)
  const panDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const nodeDragRef = useRef<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
    groupIds: string[];
  } | null>(null);
  const [draggingNodePos, setDraggingNodePos] = useState<{
    id: string;
    x: number;
    y: number;
    dx: number;
    dy: number;
    groupIds: string[];
  } | null>(null);
  const zoneDragRef = useRef<{
    mode: 'move' | 'resize';
    resizeEdge?: 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
    zoneId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    moved: boolean;
    carriedNodeIds: string[];
    carriedZoneIds: string[];
  } | null>(null);
  const [draggingZoneState, setDraggingZoneState] = useState<{
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    dx: number;
    dy: number;
    carriedNodeIds: string[];
    carriedZoneIds: string[];
  } | null>(null);
  const edgeLabelDragRef = useRef<{
    edgeId: string;
    ax: number;
    ay: number;
    cx: number;
    cy: number;
    bx: number;
    by: number;
    curved: boolean;
    startClientX: number;
    startClientY: number;
    moved: boolean;
  } | null>(null);
  const [draggingEdgeLabel, setDraggingEdgeLabel] = useState<{
    edgeId: string;
    t: number;
  } | null>(null);
  const [hoverGroupId, setHoverGroupId] = useState<string | null>(null);
  const [hoverDeckId, setHoverDeckId] = useState<string | null>(null);
  const [draggingDeckCardId, setDraggingDeckCardId] = useState<string | null>(null);
  const [deckDragOverIdx, setDeckDragOverIdx] = useState<number | null>(null);
  const [draggingGroupMember, setDraggingGroupMember] = useState<{
    groupId: string;
    memberId: string;
  } | null>(null);
  const [groupMemberDropIdx, setGroupMemberDropIdx] = useState<{
    groupId: string;
    idx: number;
  } | null>(null);

  // Cancel edit-only tools when leaving Edit Mode (keep Move/Box/Lasso selection usable in Play Mode!)
  useEffect(() => {
    if (!sheetEditMode) {
      setConnectingFromId(null);
      setConnectingFromIds(null);
      setMassEditEdgeIds(null);
      setShowPinTray(false);
      setShowMapConfig(false);
      setRenamingBoard(false);
    }
  }, [sheetEditMode]);

  // Keyboard shortcuts: Escape cancels connecting/selection, Delete/Backspace removes selected cards or edge, Ctrl+Z undoes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConnectingFromId(null);
        setConnectingFromIds(null);
        setMassEditEdgeIds(null);
        setSearchFocused(false);
        setSelectedNodeIds(new Set());
        setToolMode('pan');
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (!sheetEditMode) return;

      // Delete key while hovering a connection ALWAYS deletes it, even if the label input auto-focused
      if (e.key === 'Delete' && hoveredEdgeId) {
        e.preventDefault();
        const targetEdgeId = hoveredEdgeId;
        updateActiveBoard((b) => ({
          ...b,
          edges: b.edges.filter((ed) => ed.id !== targetEdgeId),
        }));
        setHoveredEdgeId(null);
        if (selectedEdgeId === targetEdgeId) setSelectedEdgeId(null);
        return;
      }

      // Delete key while focused in the connection label input (with nothing to forward-delete) deletes the connection
      if (e.key === 'Delete' && selectedEdgeId && target?.getAttribute('data-edge-label-input') === '1') {
        const inp = target as HTMLInputElement;
        if (inp.selectionStart === inp.value.length && inp.selectionEnd === inp.value.length) {
          e.preventDefault();
          const targetEdgeId = selectedEdgeId;
          updateActiveBoard((b) => ({
            ...b,
            edges: b.edges.filter((ed) => ed.id !== targetEdgeId),
          }));
          setSelectedEdgeId(null);
          return;
        }
      }

      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (undoStack.length > 0) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (hoveredEdgeId) {
          e.preventDefault();
          const targetEdgeId = hoveredEdgeId;
          updateActiveBoard((b) => ({
            ...b,
            edges: b.edges.filter((ed) => ed.id !== targetEdgeId),
          }));
          setHoveredEdgeId(null);
          if (selectedEdgeId === targetEdgeId) setSelectedEdgeId(null);
        } else if (selectedNodeIds.size > 0) {
          e.preventDefault();
          const toDelete = new Set<string>(selectedNodeIds);
          // Also remove any cards nested inside deleted decks or groups
          for (const id of selectedNodeIds) {
            const n = activeBoard.nodes.find((x) => x.id === id);
            if (n?.isDeck && n.deckCardIds) {
              for (const cid of n.deckCardIds) toDelete.add(cid);
            }
          }
          updateActiveBoard((b) => ({
            ...b,
            nodes: b.nodes
              .filter((n) => !toDelete.has(n.id))
              .map((n) => ({
                ...n,
                memberIds: n.memberIds?.filter((m) => !toDelete.has(m)),
                deckCardIds: n.deckCardIds?.filter((m) => !toDelete.has(m)),
              })),
            edges: b.edges.filter(
              (ed) => !toDelete.has(ed.fromNodeId) && !toDelete.has(ed.toNodeId),
            ),
          }));
          setSelectedNodeIds(new Set());
          setSelectedNodeId(null);
        } else if (selectedNodeId) {
          e.preventDefault();
          const targetNode = activeBoard.nodes.find((x) => x.id === selectedNodeId);
          const toDelete = new Set<string>([selectedNodeId]);
          if (targetNode?.isDeck && targetNode.deckCardIds) {
            for (const cid of targetNode.deckCardIds) toDelete.add(cid);
          }
          updateActiveBoard((b) => ({
            ...b,
            nodes: b.nodes
              .filter((n) => !toDelete.has(n.id))
              .map((n) => ({
                ...n,
                memberIds: n.memberIds?.filter((m) => !toDelete.has(m)),
                deckCardIds: n.deckCardIds?.filter((m) => !toDelete.has(m)),
              })),
            edges: b.edges.filter(
              (ed) => !toDelete.has(ed.fromNodeId) && !toDelete.has(ed.toNodeId),
            ),
          }));
          setSelectedNodeId(null);
        } else if (selectedEdgeId) {
          e.preventDefault();
          updateActiveBoard((b) => ({
            ...b,
            edges: b.edges.filter((ed) => ed.id !== selectedEdgeId),
          }));
          setSelectedEdgeId(null);
        } else if (selectedZoneId) {
          e.preventDefault();
          const zId = selectedZoneId;
          updateActiveBoard((b) => ({
            ...b,
            zones: (b.zones ?? []).filter((z) => z.id !== zId),
            edges: b.edges.filter((ed) => ed.fromNodeId !== zId && ed.toNodeId !== zId),
          }));
          setSelectedZoneId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetEditMode, hoveredEdgeId, selectedNodeId, selectedNodeIds, selectedEdgeId, activeBoard.nodes, undoStack.length, handleUndo, updateActiveBoard]);

  // Build quick lookup maps
  const nodeMap = useMemo(() => {
    const m = new Map<string, InvestigationBoardNode>();
    for (const n of activeBoard.nodes) m.set(n.id, n);
    return m;
  }, [activeBoard.nodes]);

  const zoneMap = useMemo(() => {
    const m = new Map<string, InvestigationBoardZone>();
    for (const z of activeBoard.zones ?? []) m.set(z.id, z);
    return m;
  }, [activeBoard.zones]);

  const getZoneRect = useCallback(
    (z: InvestigationBoardZone) => {
      if (draggingZoneState) {
        if (draggingZoneState.id === z.id) {
          return {
            x: draggingZoneState.x,
            y: draggingZoneState.y,
            width: draggingZoneState.width,
            height: draggingZoneState.height,
          };
        }
        if (draggingZoneState.carriedZoneIds.includes(z.id)) {
          return {
            x: z.x + draggingZoneState.dx,
            y: z.y + draggingZoneState.dy,
            width: z.width,
            height: z.height,
          };
        }
      }
      return { x: z.x, y: z.y, width: z.width, height: z.height };
    },
    [draggingZoneState],
  );

  // Map memberId -> parentGroupId
  const memberToGroup = useMemo(() => {
    const m = new Map<string, { groupId: string; index: number }>();
    for (const n of activeBoard.nodes) {
      if (n.isGroup && n.memberIds?.length) {
        n.memberIds.forEach((mid, idx) => {
          if (nodeMap.has(mid) && mid !== n.id) {
            m.set(mid, { groupId: n.id, index: idx });
          }
        });
      }
    }
    return m;
  }, [activeBoard.nodes, nodeMap]);

  // Walk ancestor groups upward from a node (cycle-safe)
  const getAncestorGroupIds = useCallback(
    (nodeId: string): string[] => {
      const chain: string[] = [];
      const visited = new Set<string>([nodeId]);
      let cur = memberToGroup.get(nodeId)?.groupId;
      while (cur && !visited.has(cur)) {
        chain.push(cur);
        visited.add(cur);
        cur = memberToGroup.get(cur)?.groupId;
      }
      return chain;
    },
    [memberToGroup],
  );

  // True if ancestorId is an ancestor group of nodeId (or equals nodeId)
  const isAncestorOf = useCallback(
    (ancestorId: string, nodeId: string): boolean => {
      if (ancestorId === nodeId) return true;
      return getAncestorGroupIds(nodeId).includes(ancestorId);
    },
    [getAncestorGroupIds],
  );

  // Nested (inside) groups expand ONLY when they (or one of their descendants, or an edge to a descendant) are selected
  const isNestedGroupExpanded = useCallback(
    (groupId: string): boolean => {
      if (selectedNodeId && (selectedNodeId === groupId || isAncestorOf(groupId, selectedNodeId))) {
        return true;
      }
      if (selectedEdgeId) {
        const selEdge = activeBoard.edges.find((e) => e.id === selectedEdgeId);
        if (
          selEdge &&
          ((selEdge.fromNodeId !== groupId && isAncestorOf(groupId, selEdge.fromNodeId)) ||
            (selEdge.toNodeId !== groupId && isAncestorOf(groupId, selEdge.toNodeId)))
        ) {
          return true;
        }
      }
      return false;
    },
    [selectedNodeId, selectedEdgeId, activeBoard.edges, isAncestorOf],
  );

  // True if nodeId lives inside a nested (2nd-level or deeper) group that is currently NOT expanded
  const isNodeInsideCollapsedNestedGroup = useCallback(
    (nodeId: string): boolean => {
      for (const gid of getAncestorGroupIds(nodeId)) {
        if (memberToGroup.has(gid) && !isNestedGroupExpanded(gid)) {
          return true;
        }
      }
      return false;
    },
    [getAncestorGroupIds, memberToGroup, isNestedGroupExpanded],
  );

  // Recursive rendered height of a member row inside a group (including expanded nested groups)
  const getMemberRenderedHeight = useCallback(
    (node: InvestigationBoardNode, depth = 1): number => {
      if (!node.isGroup || depth > 8) return MEMBER_H;
      if (!isNestedGroupExpanded(node.id)) return MEMBER_H;
      const kids = (node.memberIds ?? [])
        .map((id) => nodeMap.get(id))
        .filter((x): x is InvestigationBoardNode => Boolean(x) && x.id !== node.id);
      if (kids.length === 0) {
        return MEMBER_H + NESTED_STACK_PAD_TOP + 28 + NESTED_STACK_PAD_BOTTOM;
      }
      const kidsH =
        kids.reduce((sum, k) => sum + getMemberRenderedHeight(k, depth + 1), 0) +
        Math.max(0, kids.length - 1) * MEMBER_GAP;
      return MEMBER_H + NESTED_STACK_PAD_TOP + kidsH + NESTED_STACK_PAD_BOTTOM;
    },
    [isNestedGroupExpanded, nodeMap],
  );

  // Rendered height of a top-level group stack
  const getTopLevelGroupHeight = useCallback(
    (group: InvestigationBoardNode): number => {
      if (!group.isGroup || group.collapsed || !group.memberIds?.length) {
        return GROUP_HEADER_H + 24;
      }
      const kids = group.memberIds
        .map((id) => nodeMap.get(id))
        .filter((x): x is InvestigationBoardNode => Boolean(x) && x.id !== group.id);
      if (kids.length === 0) return GROUP_HEADER_H + 24;
      const kidsH =
        kids.reduce((sum, k) => sum + getMemberRenderedHeight(k, 1), 0) +
        Math.max(0, kids.length - 1) * MEMBER_GAP;
      return GROUP_HEADER_H + STACK_PAD_TOP + kidsH + STACK_PAD_BOTTOM;
    },
    [nodeMap, getMemberRenderedHeight],
  );

  // Map cardId -> parentDeckId
  const cardToDeck = useMemo(() => {
    const m = new Map<string, string>();
    for (const n of activeBoard.nodes) {
      if (n.isDeck && n.deckCardIds?.length) {
        for (const cid of n.deckCardIds) {
          if (nodeMap.has(cid) && cid !== n.id) {
            m.set(cid, n.id);
          }
        }
      }
    }
    return m;
  }, [activeBoard.nodes, nodeMap]);

  // Free-floating (top-level) nodes
  const topLevelNodes = useMemo(
    () => activeBoard.nodes.filter((n) => !memberToGroup.has(n.id) && !cardToDeck.has(n.id)),
    [activeBoard.nodes, memberToGroup, cardToDeck],
  );

  // Find the deepest visible group (including currently expanded nested groups) under (wx, wy), excluding cycles
  const findDropGroupAt = useCallback(
    (wx: number, wy: number, draggedId: string, excludeGroupId?: string): string | null => {
      const drillNested = (
        parent: InvestigationBoardNode,
        startY: number,
        depth: number,
      ): string => {
        if (depth > 8) return parent.id;
        const kids = (parent.memberIds ?? [])
          .map((id) => nodeMap.get(id))
          .filter((x): x is InvestigationBoardNode => Boolean(x) && x.id !== parent.id);
        let curY = startY;
        for (const kid of kids) {
          const kh = getMemberRenderedHeight(kid, depth);
          if (
            kid.isGroup &&
            isNestedGroupExpanded(kid.id) &&
            kid.id !== draggedId &&
            kid.id !== excludeGroupId &&
            !isAncestorOf(draggedId, kid.id) &&
            wy >= curY &&
            wy <= curY + kh
          ) {
            return drillNested(kid, curY + MEMBER_H + NESTED_STACK_PAD_TOP, depth + 1);
          }
          curY += kh + MEMBER_GAP;
        }
        return parent.id;
      };

      for (const other of topLevelNodes) {
        if (
          other.id === draggedId ||
          other.id === excludeGroupId ||
          !other.isGroup ||
          other.hidden ||
          isAncestorOf(draggedId, other.id)
        ) {
          continue;
        }
        const gh = getTopLevelGroupHeight(other);
        if (wx >= other.x && wx <= other.x + CARD_W && wy >= other.y && wy <= other.y + gh) {
          if (!other.collapsed && other.memberIds?.length) {
            return drillNested(other, other.y + GROUP_HEADER_H + STACK_PAD_TOP, 1);
          }
          return other.id;
        }
      }
      return null;
    },
    [topLevelNodes, nodeMap, getTopLevelGroupHeight, getMemberRenderedHeight, isNestedGroupExpanded, isAncestorOf],
  );

  // Effective position of a top-level node (accounting for single, multi-select, or parent zone live drag)
  const getNodePos = useCallback(
    (node: InvestigationBoardNode) => {
      if (draggingNodePos) {
        if (draggingNodePos.id === node.id) {
          return { x: draggingNodePos.x, y: draggingNodePos.y };
        }
        if (draggingNodePos.groupIds.includes(node.id)) {
          return { x: node.x + draggingNodePos.dx, y: node.y + draggingNodePos.dy };
        }
      }
      if (draggingZoneState && draggingZoneState.carriedNodeIds.includes(node.id)) {
        return { x: node.x + draggingZoneState.dx, y: node.y + draggingZoneState.dy };
      }
      return { x: node.x, y: node.y };
    },
    [draggingNodePos, draggingZoneState],
  );

  // Resolve synced or custom node display info
  const resolveNode = useCallback(
    (node: InvestigationBoardNode): ResolvedNodeInfo => {
      if (node.kind === 'person') {
        const p = people.find((x) => x.id === node.refId);
        if (!p) {
          return {
            title: node.title || '(Deleted Person)',
            badge: 'Person',
            badgeCls: 'bg-ink/10 text-ink-faded border-ink/25',
            missing: true,
          };
        }
        const imgId = p.imageId ?? node.imageId;
        const img = imgId ? images.find((i) => i.id === imgId) : undefined;
        return {
          title: p.name,
          subtitle: [p.role, p.location].filter(Boolean).join(' · ') || undefined,
          notes: p.notes,
          badge: p.attitude ? p.attitude : 'Person',
          badgeCls: ATTITUDE_STYLES[p.attitude ?? 'neutral'] ?? ATTITUDE_STYLES.neutral,
          imageUrl: img?.dataUrl,
        };
      }
      if (node.kind === 'org') {
        const o = orgsAndStuff.find((x) => x.id === node.refId);
        if (!o) {
          return {
            title: node.title || '(Deleted Entry)',
            badge: 'Entry',
            badgeCls: 'bg-ink/10 text-ink-faded border-ink/25',
            missing: true,
          };
        }
        const imgId = o.imageId ?? node.imageId;
        const img = imgId ? images.find((i) => i.id === imgId) : undefined;
        return {
          title: o.name,
          notes: o.details,
          badge: o.kind,
          badgeCls:
            o.kind === 'organization'
              ? 'bg-royal/15 text-royal border-royal/40'
              : o.kind === 'place'
              ? 'bg-forest/15 text-forest border-forest/40'
              : o.kind === 'quest'
              ? 'bg-oxblood/15 text-oxblood-deep border-oxblood/40'
              : 'bg-gold/20 text-amber-900 border-amber-700/40',
          imageUrl: img?.dataUrl,
        };
      }
      if (node.kind === 'image') {
        const img = images.find((i) => i.id === node.refId);
        return {
          title: img?.title || node.title || 'Picture',
          subtitle: node.subtitle,
          notes: img?.description ?? node.notes,
          badge: 'Picture',
          badgeCls: 'bg-gold/20 text-amber-900 border-amber-700/40',
          imageUrl: img?.dataUrl,
          missing: !img,
        };
      }
      const img = node.imageId ? images.find((i) => i.id === node.imageId) : undefined;
      return {
        title: node.title || (node.isPin ? 'Cork Pin' : node.isGroup ? 'Untitled Group' : 'Untitled Card'),
        subtitle: node.subtitle,
        notes: node.notes,
        badge: node.isPin ? 'Cork Pin' : node.isGroup ? 'Group' : 'Clue / Note',
        badgeCls: node.isPin || node.isGroup
          ? 'bg-oxblood/15 text-oxblood-deep border-oxblood/40'
          : 'bg-gold/25 text-ink border-amber-700/40',
        imageUrl: img?.dataUrl,
      };
    },
    [people, orgsAndStuff, images],
  );

  // Resolve an article attached directly to a connection
  const resolveAttachment = useCallback(
    (att: InvestigationEdgeAttachment): ResolvedNodeInfo => {
      if (att.kind === 'node') {
        const n = nodeMap.get(att.refId);
        if (n) return resolveNode(n);
        return {
          title: '(Removed Card)',
          badge: 'Card',
          badgeCls: 'bg-ink/10 text-ink-faded border-ink/25',
          missing: true,
        };
      }
      return resolveNode({
        id: `att-${att.kind}-${att.refId}`,
        kind: att.kind,
        refId: att.refId,
        x: 0,
        y: 0,
      });
    },
    [nodeMap, resolveNode],
  );

  // Compute world anchor for any node or spatial zone
  const getNodeAnchor = useCallback(
    (nodeId: string, towardX?: number): { x: number; y: number } | null => {
      const zone = zoneMap.get(nodeId);
      if (zone) {
        const zr = getZoneRect(zone);
        return { x: zr.x + 14, y: zr.y + 12 };
      }
      const node = nodeMap.get(nodeId);
      if (!node) return null;
      const directDeckId = cardToDeck.get(nodeId);
      if (directDeckId) {
        const deck = nodeMap.get(directDeckId);
        if (!deck) return null;
        const dPos = getNodePos(deck);
        return { x: dPos.x + CARD_W / 2, y: dPos.y + 4 };
      }
      const ancestors = getAncestorGroupIds(nodeId);
      if (ancestors.length > 0) {
        // Path from root top-level group down to nodeId
        const pathDown = [...ancestors.reverse(), nodeId];
        const rootGroup = nodeMap.get(pathDown[0]);
        if (!rootGroup) return null;
        const groupDeckId = cardToDeck.get(rootGroup.id);
        if (groupDeckId) {
          const deck = nodeMap.get(groupDeckId);
          if (!deck) return null;
          const dPos = getNodePos(deck);
          return { x: dPos.x + CARD_W / 2, y: dPos.y + 4 };
        }
        const gPos = getNodePos(rootGroup);
        if (rootGroup.collapsed) {
          return { x: gPos.x + CARD_W / 2, y: gPos.y + 8 };
        }
        const gCenterX = gPos.x + CARD_W / 2;
        const anchorX =
          towardX !== undefined && towardX < gCenterX ? gPos.x + 6 : gPos.x + CARD_W - 6;

        let curY = gPos.y + GROUP_HEADER_H + STACK_PAD_TOP;
        for (let level = 0; level < pathDown.length - 1; level++) {
          const parentId = pathDown[level];
          const childId = pathDown[level + 1];
          const parentNode = nodeMap.get(parentId);
          if (!parentNode) break;
          const siblings = (parentNode.memberIds ?? [])
            .map((sid) => nodeMap.get(sid))
            .filter((x): x is InvestigationBoardNode => Boolean(x) && x.id !== parentId);
          for (const sib of siblings) {
            if (sib.id === childId) break;
            curY += getMemberRenderedHeight(sib, level + 1) + MEMBER_GAP;
          }
          // If this child is an intermediate nested group that is currently collapsed, anchor to it
          const isTarget = level + 1 === pathDown.length - 1;
          if (!isTarget) {
            if (!isNestedGroupExpanded(childId)) {
              return { x: anchorX, y: curY + MEMBER_H / 2 };
            }
            curY += MEMBER_H + NESTED_STACK_PAD_TOP;
          }
        }
        return { x: anchorX, y: curY + MEMBER_H / 2 };
      }
      const pos = getNodePos(node);
      if (node.isPin) return { x: pos.x, y: pos.y };
      return { x: pos.x + CARD_W / 2, y: node.isDeck ? pos.y + 4 : pos.y + 8 };
    },
    [nodeMap, zoneMap, getZoneRect, cardToDeck, getNodePos, getAncestorGroupIds, getMemberRenderedHeight, isNestedGroupExpanded],
  );

  // Center of viewport in world coordinates
  const getViewportCenterWorld = useCallback(() => {
    const el = canvasRef.current;
    const w = el ? el.clientWidth : 900;
    const h = el ? el.clientHeight : 600;
    return {
      x: (w / 2 - viewport.x) / viewport.zoom - CARD_W / 2,
      y: (h / 2 - viewport.y) / viewport.zoom - 40,
    };
  }, [viewport]);

  // Pan camera smoothly to center on a node or spatial zone
  const focusNode = useCallback(
    (nodeId: string) => {
      const targetZone = zoneMap.get(nodeId);
      if (targetZone) {
        if (targetZone.hidden) setShowHiddenNodes(true);
        if (targetZone.old) setShowOldConnections(true);
        const el = canvasRef.current;
        if (!el) return;
        const zr = getZoneRect(targetZone);
        const cx = zr.x + zr.width / 2;
        const cy = zr.y + zr.height / 2;
        const nextZoom = Math.max(viewport.zoom, 0.75);
        setViewport({
          x: el.clientWidth / 2 - cx * nextZoom,
          y: el.clientHeight / 2 - cy * nextZoom,
          zoom: nextZoom,
        });
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setMassEditEdgeIds(null);
        setSelectedZoneId(targetZone.id);
        return;
      }
      const targetNode = nodeMap.get(nodeId);
      const ancestorIds = getAncestorGroupIds(nodeId);
      const ancestorNodes = ancestorIds
        .map((id) => nodeMap.get(id))
        .filter((x): x is InvestigationBoardNode => Boolean(x));
      const rootId = ancestorIds.length > 0 ? ancestorIds[ancestorIds.length - 1] : nodeId;
      const deckId = cardToDeck.get(nodeId) ?? cardToDeck.get(rootId);
      const parentDeck = deckId ? nodeMap.get(deckId) : undefined;
      if (targetNode?.hidden || ancestorNodes.some((g) => g.hidden) || parentDeck?.hidden) {
        setShowHiddenNodes(true);
      }
      if (targetNode?.old || ancestorNodes.some((g) => g.old) || parentDeck?.old) {
        setShowOldConnections(true);
      }
      const anchor = getNodeAnchor(nodeId);
      const el = canvasRef.current;
      if (!anchor || !el) return;
      const nextZoom = Math.max(viewport.zoom, 0.85);
      const nextVp = {
        x: el.clientWidth / 2 - anchor.x * nextZoom,
        y: el.clientHeight / 2 - anchor.y * nextZoom,
        zoom: nextZoom,
      };
      setViewport(nextVp);
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
      setPulseNodeId(nodeId);
      window.setTimeout(() => setPulseNodeId((cur) => (cur === nodeId ? null : cur)), 1400);
    },
    [getNodeAnchor, viewport.zoom, nodeMap, zoneMap, getZoneRect, getAncestorGroupIds, cardToDeck],
  );

  // Fit all visible nodes in view
  const fitAll = useCallback(() => {
    const el = canvasRef.current;
    if (!el) return;
    const fitList = topLevelNodes.filter(
      (n) => (showHiddenNodes || !n.hidden) && (showOldConnections || !n.old),
    );
    if (fitList.length === 0) {
      setViewport({ x: 80, y: 80, zoom: 1 });
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of fitList) {
      const stackExtra =
        n.isGroup && !n.collapsed && n.memberIds?.length
          ? getTopLevelGroupHeight(n)
          : CARD_MIN_H + 36;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + CARD_W);
      maxY = Math.max(maxY, n.y + stackExtra);
    }
    const pad = 60;
    const bw = Math.max(200, maxX - minX + pad * 2);
    const bh = Math.max(200, maxY - minY + pad * 2);
    const zoom = Math.max(0.2, Math.min(1.25, Math.min(el.clientWidth / bw, el.clientHeight / bh)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setViewport({
      x: el.clientWidth / 2 - cx * zoom,
      y: el.clientHeight / 2 - cy * zoom,
      zoom,
    });
  }, [topLevelNodes]);

  // Ref to latest cycleDeck for the non-passive native wheel listener
  const cycleDeckRef = useRef<(deckId: string, delta: 1 | -1) => void>(() => {});
  // Ref to latest viewport for native multi-touch pinch-to-zoom
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const updateActiveBoardRef = useRef(updateActiveBoard);
  updateActiveBoardRef.current = updateActiveBoard;
  const pinchRef = useRef<{
    startDist: number;
    startMidX: number;
    startMidY: number;
    origX: number;
    origY: number;
    origZoom: number;
  } | null>(null);
  // Pending tap-and-hold (350ms) card drag on mobile touch
  const touchHoldNodeRef = useRef<{
    timerId: number;
    pointerId: number;
    nodeId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    groupIds: string[];
  } | null>(null);

  const clearTouchHoldNode = () => {
    if (touchHoldNodeRef.current) {
      window.clearTimeout(touchHoldNodeRef.current.timerId);
      touchHoldNodeRef.current = null;
    }
  };

  // Non-passive native wheel & multi-touch pinch-to-zoom listeners so scrolling/pinching NEVER zooms or scrolls the whole app
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const target = e.target as HTMLElement | null;
      const deckEl = target?.closest('[data-deck-id]') as HTMLElement | null;
      if (deckEl) {
        const deckId = deckEl.getAttribute('data-deck-id');
        if (deckId) {
          cycleDeckRef.current(deckId, e.deltaY > 0 ? 1 : -1);
          return;
        }
      }
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      setViewport((vp) => {
        const nextZoom = Math.max(0.15, Math.min(2.2, vp.zoom * factor));
        const worldX = (mouseX - vp.x) / vp.zoom;
        const worldY = (mouseY - vp.y) / vp.zoom;
        return {
          x: mouseX - worldX * nextZoom,
          y: mouseY - worldY * nextZoom,
          zoom: nextZoom,
        };
      });
    };

    const getTouchMetrics = (touches: TouchList) => {
      const rect = el.getBoundingClientRect();
      const t0 = touches[0];
      const t1 = touches[1];
      const dx = t1.clientX - t0.clientX;
      const dy = t1.clientY - t0.clientY;
      return {
        dist: Math.max(10, Math.hypot(dx, dy)),
        midX: (t0.clientX + t1.clientX) / 2 - rect.left,
        midY: (t0.clientY + t1.clientY) / 2 - rect.top,
      };
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        // Cancel any single-finger pan, pending touch-hold, or node drag so pinching stays rock-solid
        clearTouchHoldNode();
        panDragRef.current = null;
        nodeDragRef.current = null;
        setDraggingNodePos(null);
        const { dist, midX, midY } = getTouchMetrics(e.touches);
        const vp = viewportRef.current;
        pinchRef.current = {
          startDist: dist,
          startMidX: midX,
          startMidY: midY,
          origX: vp.x,
          origY: vp.y,
          origZoom: vp.zoom,
        };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 && pinchRef.current) {
        e.preventDefault();
        const p = pinchRef.current;
        const { dist, midX, midY } = getTouchMetrics(e.touches);
        const nextZoom = Math.max(0.15, Math.min(2.2, p.origZoom * (dist / p.startDist)));
        const worldX = (p.startMidX - p.origX) / p.origZoom;
        const worldY = (p.startMidY - p.origY) / p.origZoom;
        setViewport({
          x: midX - worldX * nextZoom,
          y: midY - worldY * nextZoom,
          zoom: nextZoom,
        });
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (pinchRef.current && e.touches.length < 2) {
        pinchRef.current = null;
        const vp = viewportRef.current;
        updateActiveBoardRef.current((b) => ({ ...b, viewport: vp }), false);
      }
    };

    el.addEventListener('wheel', onNativeWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('wheel', onNativeWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  // Never show both Left Pin Tray and Right Inspector at the same time (keeps canvas clearly visible!)
  useEffect(() => {
    if (selectedNodeId || selectedEdgeId || selectedZoneId || (massEditEdgeIds && massEditEdgeIds.length > 0)) {
      setShowPinTray(false);
    } else {
      setMobileInspectorExpanded(false);
    }
  }, [selectedNodeId, selectedEdgeId, selectedZoneId, massEditEdgeIds]);

  // Canvas pointer down -> Shift+Click cork pin, pan, box select, or lasso select
  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (pinchRef.current) return;
    if (e.button !== 0 && e.button !== 1) return;
    const el = canvasRef.current;

    // Shift + Left-Click in Edit Mode: drop a Cork Pin at this exact spot (and connect if in Connect Mode!)
    if (
      sheetEditMode &&
      e.button === 0 &&
      e.shiftKey &&
      el &&
      (connectingFromId || connectingFromIds || toolMode === 'pan')
    ) {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const wx = Math.round((e.clientX - rect.left - viewport.x) / viewport.zoom);
      const wy = Math.round((e.clientY - rect.top - viewport.y) / viewport.zoom);
      const pinNode: InvestigationBoardNode = {
        id: `pin-${uid()}`,
        kind: 'custom',
        isPin: true,
        title: '',
        x: wx,
        y: wy,
        color: 'oxblood',
      };
      if (connectingFromIds && connectingFromIds.length > 0) {
        const newEdges: InvestigationBoardEdge[] = connectingFromIds.map((fromId) => ({
          id: `edge-${uid()}`,
          fromNodeId: fromId,
          toNodeId: pinNode.id,
          label: '',
          color: 'oxblood',
          style: 'solid',
          arrow: 'none',
        }));
        updateActiveBoard((b) => ({
          ...b,
          nodes: [...b.nodes, pinNode],
          edges: [...b.edges, ...newEdges],
        }));
        setConnectingFromIds(null);
        setSelectedNodeIds(new Set());
        setSelectedNodeId(pinNode.id);
        setSelectedEdgeId(null);
        setSelectedZoneId(null);
        setMassEditEdgeIds(null);
      } else if (connectingFromId) {
        const newEdge: InvestigationBoardEdge = {
          id: `edge-${uid()}`,
          fromNodeId: connectingFromId,
          toNodeId: pinNode.id,
          label: '',
          color: 'oxblood',
          style: 'solid',
          arrow: 'none',
        };
        updateActiveBoard((b) => ({
          ...b,
          nodes: [...b.nodes, pinNode],
          edges: [...b.edges, newEdge],
        }));
        setConnectingFromId(null);
        setSelectedNodeId(pinNode.id);
        setSelectedEdgeId(null);
        setSelectedZoneId(null);
        setMassEditEdgeIds(null);
      } else {
        updateActiveBoard((b) => ({
          ...b,
          nodes: [...b.nodes, pinNode],
        }));
        setSelectedNodeIds(new Set());
        setSelectedNodeId(pinNode.id);
        setSelectedEdgeId(null);
        setSelectedZoneId(null);
        setMassEditEdgeIds(null);
      }
      return;
    }

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    // While connecting, allow dragging to pan/navigate across the board (only a clean tap without dragging cancels Connect Mode on pointerUp)
    if (connectingFromId || connectingFromIds) {
      panDragRef.current = {
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: viewport.x,
        origY: viewport.y,
        moved: false,
      };
      return;
    }

    // Box or Lasso selection on left-click (usable in both Play Mode & Edit Mode)
    if (e.button === 0 && (toolMode === 'box' || toolMode === 'lasso') && el) {
      const rect = el.getBoundingClientRect();
      const wx = (e.clientX - rect.left - viewport.x) / viewport.zoom;
      const wy = (e.clientY - rect.top - viewport.y) / viewport.zoom;
      selectAdditiveRef.current = e.shiftKey;
      if (toolMode === 'box') {
        setBoxSelect({ x1: wx, y1: wy, x2: wx, y2: wy });
      } else {
        setLassoPoints([{ x: wx, y: wy }]);
      }
      return;
    }

    panDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: viewport.x,
      origY: viewport.y,
      moved: false,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    if (pinchRef.current) return;
    if (touchHoldNodeRef.current && e.pointerId === touchHoldNodeRef.current.pointerId) {
      const h = touchHoldNodeRef.current;
      if (Math.hypot(e.clientX - h.startClientX, e.clientY - h.startClientY) > 8) {
        // Finger moved before 350ms hold completed -> smoothly pan the board instead of dragging the card!
        clearTouchHoldNode();
        panDragRef.current = {
          startClientX: h.startClientX,
          startClientY: h.startClientY,
          origX: viewportRef.current.x,
          origY: viewportRef.current.y,
          moved: true,
        };
      } else {
        return;
      }
    }
    const el = canvasRef.current;
    if ((connectingFromId || connectingFromIds) && el) {
      const rect = el.getBoundingClientRect();
      setCursorWorld({
        x: (e.clientX - rect.left - viewport.x) / viewport.zoom,
        y: (e.clientY - rect.top - viewport.y) / viewport.zoom,
      });
    }

    if (boxSelect && el) {
      const rect = el.getBoundingClientRect();
      const wx = (e.clientX - rect.left - viewport.x) / viewport.zoom;
      const wy = (e.clientY - rect.top - viewport.y) / viewport.zoom;
      setBoxSelect((prev) => (prev ? { ...prev, x2: wx, y2: wy } : null));
      return;
    }

    if (lassoPoints && el) {
      const rect = el.getBoundingClientRect();
      const wx = (e.clientX - rect.left - viewport.x) / viewport.zoom;
      const wy = (e.clientY - rect.top - viewport.y) / viewport.zoom;
      setLassoPoints((prev) => {
        if (!prev) return null;
        const last = prev[prev.length - 1];
        if (last && Math.hypot(wx - last.x, wy - last.y) < 6) return prev;
        return [...prev, { x: wx, y: wy }];
      });
      return;
    }

    if (edgeLabelDragRef.current && el) {
      const ld = edgeLabelDragRef.current;
      if (Math.hypot(e.clientX - ld.startClientX, e.clientY - ld.startClientY) > 3) {
        ld.moved = true;
      }
      const rect = el.getBoundingClientRect();
      const wx = (e.clientX - rect.left - viewport.x) / viewport.zoom;
      const wy = (e.clientY - rect.top - viewport.y) / viewport.zoom;
      let bestT = 0.5;
      if (!ld.curved) {
        const vx = ld.bx - ld.ax;
        const vy = ld.by - ld.ay;
        const denom = vx * vx + vy * vy;
        bestT = denom > 1e-4 ? ((wx - ld.ax) * vx + (wy - ld.ay) * vy) / denom : 0.5;
        bestT = Math.max(0.1, Math.min(0.9, bestT));
      } else {
        let bestDist = Infinity;
        for (let i = 10; i <= 90; i += 2) {
          const t = i / 100;
          const omt = 1 - t;
          const px = omt * omt * ld.ax + 2 * omt * t * ld.cx + t * t * ld.bx;
          const py = omt * omt * ld.ay + 2 * omt * t * ld.cy + t * t * ld.by;
          const d2 = (wx - px) * (wx - px) + (wy - py) * (wy - py);
          if (d2 < bestDist) {
            bestDist = d2;
            bestT = t;
          }
        }
      }
      setDraggingEdgeLabel({ edgeId: ld.edgeId, t: Math.round(bestT * 100) / 100 });
      return;
    }

    if (zoneDragRef.current) {
      const zd = zoneDragRef.current;
      const dx = Math.round((e.clientX - zd.startClientX) / viewport.zoom);
      const dy = Math.round((e.clientY - zd.startClientY) / viewport.zoom);
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) zd.moved = true;
      if (zd.mode === 'move') {
        setDraggingZoneState({
          id: zd.zoneId,
          x: zd.origX + dx,
          y: zd.origY + dy,
          width: zd.origW,
          height: zd.origH,
          dx,
          dy,
          carriedNodeIds: zd.carriedNodeIds,
          carriedZoneIds: zd.carriedZoneIds,
        });
      } else {
        const edge = zd.resizeEdge ?? 'se';
        let nextX = zd.origX;
        let nextY = zd.origY;
        let nextW = zd.origW;
        let nextH = zd.origH;
        if (edge.includes('e')) {
          nextW = Math.max(240, zd.origW + dx);
        }
        if (edge.includes('w')) {
          nextW = Math.max(240, zd.origW - dx);
          nextX = zd.origX + (zd.origW - nextW);
        }
        if (edge.includes('s')) {
          nextH = Math.max(160, zd.origH + dy);
        }
        if (edge.includes('n')) {
          nextH = Math.max(160, zd.origH - dy);
          nextY = zd.origY + (zd.origH - nextH);
        }
        setDraggingZoneState({
          id: zd.zoneId,
          x: nextX,
          y: nextY,
          width: nextW,
          height: nextH,
          dx: 0,
          dy: 0,
          carriedNodeIds: [],
          carriedZoneIds: [],
        });
      }
      return;
    }

    if (nodeDragRef.current) {
      const d = nodeDragRef.current;
      const dx = Math.round((e.clientX - d.startClientX) / viewport.zoom);
      const dy = Math.round((e.clientY - d.startClientY) / viewport.zoom);
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
      const nx = d.origX + dx;
      const ny = d.origY + dy;
      setDraggingNodePos({ id: d.nodeId, x: nx, y: ny, dx, dy, groupIds: d.groupIds });

      // Check if dragging over a Card Deck (add into deck) or over a Group Stack (stack member)
      const draggedNode = nodeMap.get(d.nodeId);
      const dragSet = new Set(d.groupIds);
      const centerX = nx + CARD_W / 2;
      const centerY = ny + 32;

      let foundDeck: string | null = null;
      if (draggedNode) {
        // 1. Check if pointer is over the open Deck Inspector sidebar
        const selDeck = selectedNodeId ? nodeMap.get(selectedNodeId) : undefined;
        if (selDeck?.isDeck && !dragSet.has(selDeck.id) && inspectorRef.current) {
          const iRect = inspectorRef.current.getBoundingClientRect();
          if (
            e.clientX >= iRect.left &&
            e.clientX <= iRect.right &&
            e.clientY >= iRect.top &&
            e.clientY <= iRect.bottom
          ) {
            foundDeck = selDeck.id;
          }
        }
        // 2. Otherwise check if dragged card center is over any Deck on the canvas
        if (!foundDeck) {
          for (const other of topLevelNodes) {
            if (dragSet.has(other.id) || !other.isDeck || other.hidden) continue;
            if (
              centerX >= other.x &&
              centerX <= other.x + CARD_W &&
              centerY >= other.y - 12 &&
              centerY <= other.y + 130
            ) {
              foundDeck = other.id;
              break;
            }
          }
        }
      }
      setHoverDeckId(foundDeck);

      if (!foundDeck && d.groupIds.length <= 1 && draggedNode && !draggedNode.isDeck) {
        setHoverGroupId(findDropGroupAt(centerX, centerY, d.nodeId));
      } else {
        setHoverGroupId(null);
      }
      return;
    }

    if (panDragRef.current) {
      const p = panDragRef.current;
      const dx = e.clientX - p.startClientX;
      const dy = e.clientY - p.startClientY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) p.moved = true;
      setViewport((vp) => ({ ...vp, x: p.origX + dx, y: p.origY + dy }));
    }
  };

  const handleCanvasPointerUp = () => {
    clearTouchHoldNode();
    if (boxSelect) {
      const minX = Math.min(boxSelect.x1, boxSelect.x2);
      const maxX = Math.max(boxSelect.x1, boxSelect.x2);
      const minY = Math.min(boxSelect.y1, boxSelect.y2);
      const maxY = Math.max(boxSelect.y1, boxSelect.y2);
      setBoxSelect(null);
      if (maxX - minX > 6 || maxY - minY > 6) {
        const next = selectAdditiveRef.current ? new Set(selectedNodeIds) : new Set<string>();
        for (const n of topLevelNodes) {
          if (!showHiddenNodes && n.hidden) continue;
          const nh = n.isGroup && !n.collapsed && n.memberIds?.length
            ? getTopLevelGroupHeight(n)
            : 96;
          const overlaps = n.x <= maxX && n.x + CARD_W >= minX && n.y <= maxY && n.y + nh >= minY;
          if (overlaps) next.add(n.id);
        }
        setSelectedNodeIds(next);
        if (next.size > 0) {
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
        }
      } else if (!selectAdditiveRef.current) {
        setSelectedNodeIds(new Set());
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
      return;
    }

    if (lassoPoints) {
      const pts = lassoPoints;
      setLassoPoints(null);
      if (pts.length >= 3) {
        const next = selectAdditiveRef.current ? new Set(selectedNodeIds) : new Set<string>();
        for (const n of topLevelNodes) {
          if (!showHiddenNodes && n.hidden) continue;
          const cx = n.x + CARD_W / 2;
          const cy = n.y + 42;
          if (pointInPolygon(cx, cy, pts)) next.add(n.id);
        }
        setSelectedNodeIds(next);
        if (next.size > 0) {
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
        }
      } else if (!selectAdditiveRef.current) {
        setSelectedNodeIds(new Set());
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
      return;
    }

    if (edgeLabelDragRef.current) {
      const ld = edgeLabelDragRef.current;
      edgeLabelDragRef.current = null;
      const finalLabel = draggingEdgeLabel;
      setDraggingEdgeLabel(null);
      if (ld.moved && finalLabel) {
        justDraggedNodeRef.current = true;
        updateActiveBoard((b) => ({
          ...b,
          edges: b.edges.map((ed) =>
            ed.id === ld.edgeId ? { ...ed, labelPos: finalLabel.t } : ed,
          ),
        }));
      }
      return;
    }

    if (zoneDragRef.current) {
      const zd = zoneDragRef.current;
      zoneDragRef.current = null;
      const finalZone = draggingZoneState;
      setDraggingZoneState(null);
      if (zd.moved && finalZone) {
        const carriedSet = new Set(finalZone.carriedNodeIds);
        const carriedZonesSet = new Set(finalZone.carriedZoneIds);
        updateActiveBoard((b) => ({
          ...b,
          zones: (b.zones ?? []).map((z) => {
            if (z.id === zd.zoneId) {
              return { ...z, x: finalZone.x, y: finalZone.y, width: finalZone.width, height: finalZone.height };
            }
            if (carriedZonesSet.has(z.id)) {
              return { ...z, x: z.x + finalZone.dx, y: z.y + finalZone.dy };
            }
            return z;
          }),
          nodes:
            carriedSet.size > 0
              ? b.nodes.map((n) =>
                  carriedSet.has(n.id)
                    ? { ...n, x: n.x + finalZone.dx, y: n.y + finalZone.dy }
                    : n,
                )
              : b.nodes,
        }));
      }
      return;
    }

    if (nodeDragRef.current) {
      const d = nodeDragRef.current;
      nodeDragRef.current = null;
      const finalPos = draggingNodePos;
      const targetGroup = hoverGroupId;
      const targetDeck = hoverDeckId;
      setDraggingNodePos(null);
      setHoverGroupId(null);
      setHoverDeckId(null);

      if (d.moved) {
        justDraggedNodeRef.current = true;
        if (targetDeck && !d.groupIds.includes(targetDeck)) {
          // Drop card(s) into existing Card Deck, saving their pre-drag relative (dx, dy) offsets
          const deck = nodeMap.get(targetDeck);
          if (deck) {
            const toAdd = d.groupIds.filter((id) => {
              const n = nodeMap.get(id);
              return Boolean(n && id !== targetDeck);
            });
            const decksToGroup = new Set(
              toAdd.filter((id) => Boolean(nodeMap.get(id)?.isDeck)),
            );
            if (toAdd.length > 0) {
              updateActiveBoard((b) => ({
                ...b,
                nodes: b.nodes.map((n) => {
                  if (decksToGroup.has(n.id)) {
                    return {
                      ...n,
                      isDeck: false,
                      isGroup: true,
                      memberIds: [...(n.deckCardIds ?? [])],
                      deckCardIds: [],
                      wasDeckBeforeNesting: true,
                    };
                  }
                  if (n.id !== targetDeck) return n;
                  const existing = n.deckCardIds ?? [];
                  const nextIds = [...existing, ...toAdd.filter((id) => !existing.includes(id))];
                  const nextOffsets = { ...(n.deckOffsets ?? {}) };
                  for (const id of toAdd) {
                    const src = nodeMap.get(id);
                    if (src) {
                      nextOffsets[id] = {
                        dx: Math.round(src.x - n.x),
                        dy: Math.round(src.y - n.y),
                      };
                    }
                  }
                  return {
                    ...n,
                    deckCardIds: nextIds,
                    deckOffsets: nextOffsets,
                    deckActiveIndex: nextIds.length - 1,
                  };
                }),
              }));
              setSelectedNodeIds(new Set());
              setSelectedNodeId(targetDeck);
            }
          }
        } else if (
          targetGroup &&
          targetGroup !== d.nodeId &&
          !isAncestorOf(d.nodeId, targetGroup) &&
          d.groupIds.length <= 1
        ) {
          // Stack this node into targetGroup
          updateActiveBoard((b) => ({
            ...b,
            nodes: b.nodes.map((n) =>
              n.id === targetGroup
                ? {
                    ...n,
                    isGroup: true,
                    collapsed: false,
                    memberIds: [...(n.memberIds ?? []).filter((m) => m !== d.nodeId), d.nodeId],
                  }
                : n,
            ),
          }));
        } else if (finalPos) {
          const moveSet = new Set(finalPos.groupIds);
          updateActiveBoard((b) => ({
            ...b,
            nodes: b.nodes.map((n) => {
              if (n.id === d.nodeId) return { ...n, x: finalPos.x, y: finalPos.y };
              if (moveSet.has(n.id)) return { ...n, x: n.x + finalPos.dx, y: n.y + finalPos.dy };
              return n;
            }),
          }));
        }
      }
      return;
    }

    if (panDragRef.current) {
      const p = panDragRef.current;
      panDragRef.current = null;
      if (!p.moved) {
        if (connectingFromId || connectingFromIds) {
          setConnectingFromId(null);
          setConnectingFromIds(null);
        } else {
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
          setSelectedZoneId(null);
          setSelectedNodeIds(new Set());
        }
      } else {
        // Persist viewport (without cluttering undo history)
        updateActiveBoard((b) => ({ ...b, viewport }), false);
      }
    }
  };

  // Start dragging a top-level node (or all multi-selected nodes together)
  const handleNodePointerDown = (e: React.PointerEvent, node: InvestigationBoardNode) => {
    if (pinchRef.current) return;
    if (e.button !== 0) return;
    e.stopPropagation();

    if (connectingFromId || connectingFromIds) {
      justFinishedConnectRef.current = true;
      // When connecting to a Deck, target its currently visible active card (if any)
      if (node.isDeck && node.deckCardIds?.length) {
        const cards = node.deckCardIds.filter((cid) => nodeMap.has(cid));
        if (cards.length > 0) {
          const activeIdx = ((node.deckActiveIndex ?? 0) % cards.length + cards.length) % cards.length;
          finishConnection(cards[activeIdx]);
          return;
        }
      }
      finishConnection(node.id);
      return;
    }

    const groupIds = selectedNodeIds.has(node.id) ? Array.from(selectedNodeIds) : [node.id];

    // On mobile touch: require a 350ms tap-and-hold to pick up & drag a card.
    // Moving before 350ms seamlessly pans the board instead; quick tap selects/opens the card.
    if (e.pointerType === 'touch') {
      clearTouchHoldNode();
      const pointerId = e.pointerId;
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const origX = node.x;
      const origY = node.y;
      const timerId = window.setTimeout(() => {
        if (!touchHoldNodeRef.current || touchHoldNodeRef.current.pointerId !== pointerId) return;
        touchHoldNodeRef.current = null;
        try {
          navigator.vibrate?.(25);
        } catch {
          // ignore unsupported vibrate
        }
        nodeDragRef.current = {
          nodeId: node.id,
          startClientX,
          startClientY,
          origX,
          origY,
          moved: true,
          groupIds,
        };
        setDraggingNodePos({ id: node.id, x: origX, y: origY, dx: 0, dy: 0, groupIds });
      }, 350);
      touchHoldNodeRef.current = {
        timerId,
        pointerId,
        nodeId: node.id,
        startClientX,
        startClientY,
        origX,
        origY,
        groupIds,
      };
      return;
    }

    nodeDragRef.current = {
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
      groupIds,
    };
  };

  const handleNodeClick = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (justFinishedConnectRef.current) {
      justFinishedConnectRef.current = false;
      return;
    }
    if (justDraggedNodeRef.current) {
      justDraggedNodeRef.current = false;
      return;
    }
    if (connectingFromId || connectingFromIds) {
      finishConnection(nodeId);
      return;
    }
    const isMultiClick =
      (e.shiftKey || toolMode === 'box' || toolMode === 'lasso') &&
      !memberToGroup.has(nodeId);
    if (isMultiClick) {
      setSelectedNodeIds((prev) => {
        const next = new Set(prev);
        // Carry over an already-focused top-level card so Click A → Shift+Click B selects both A & B
        if (selectedNodeId && !memberToGroup.has(selectedNodeId) && next.size === 0) {
          next.add(selectedNodeId);
        }
        if (next.has(nodeId)) next.delete(nodeId);
        else next.add(nodeId);
        return next;
      });
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      return;
    }
    setSelectedNodeIds(new Set());
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null);
    setSelectedZoneId(null);
    setMassEditEdgeIds(null);
  };

  // Connection helpers
  const startConnection = (e: React.MouseEvent, fromNodeId: string) => {
    e.stopPropagation();
    if (!sheetEditMode) return;
    setConnectingFromIds(null);
    setConnectingFromId(fromNodeId);
    const anchor = getNodeAnchor(fromNodeId);
    if (anchor) setCursorWorld(anchor);
  };

  const startMassConnection = () => {
    if (!sheetEditMode || selectedNodeIds.size === 0) return;
    const ids = Array.from(selectedNodeIds);
    setConnectingFromId(null);
    setConnectingFromIds(ids);
    const firstAnchor = getNodeAnchor(ids[0]);
    if (firstAnchor) setCursorWorld(firstAnchor);
  };

  const finishConnection = (toNodeId: string) => {
    if (connectingFromIds && connectingFromIds.length > 0) {
      const sources = connectingFromIds.filter((fid) => fid !== toNodeId);
      if (sources.length === 0) {
        setConnectingFromIds(null);
        return;
      }
      const newEdges: InvestigationBoardEdge[] = sources.map((fromId) => ({
        id: `edge-${uid()}`,
        fromNodeId: fromId,
        toNodeId,
        label: '',
        color: 'oxblood',
        style: 'solid',
        arrow: 'none',
      }));
      updateActiveBoard((b) => ({
        ...b,
        edges: [...b.edges, ...newEdges],
      }));
      setConnectingFromIds(null);
      setSelectedNodeIds(new Set());
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setMassEditEdgeIds(newEdges.map((e) => e.id));
      return;
    }

    if (!connectingFromId || connectingFromId === toNodeId) {
      setConnectingFromId(null);
      return;
    }
    const newEdge: InvestigationBoardEdge = {
      id: `edge-${uid()}`,
      fromNodeId: connectingFromId,
      toNodeId,
      label: '',
      color: 'oxblood',
      style: 'solid',
      arrow: 'none',
    };
    updateActiveBoard((b) => ({
      ...b,
      edges: [...b.edges, newEdge],
    }));
    setConnectingFromId(null);
    setMassEditEdgeIds(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(newEdge.id);
  };

  // Pin existing article onto active board (optionally at specific world coordinates)
  const pinExisting = (
    kind: 'person' | 'org' | 'image',
    refId: string,
    coords?: { x: number; y: number },
    asGroup = false,
  ) => {
    const existing = activeBoard.nodes.find((n) => n.kind === kind && n.refId === refId);
    if (existing) {
      if (coords) {
        updateActiveBoard((b) => ({
          ...b,
          nodes: b.nodes.map((n) => {
            if (n.id === existing.id) return { ...n, x: Math.round(coords.x), y: Math.round(coords.y) };
            if (n.memberIds?.includes(existing.id)) {
              return { ...n, memberIds: n.memberIds.filter((m) => m !== existing.id) };
            }
            return n;
          }),
        }));
        setSelectedNodeId(existing.id);
        setSelectedEdgeId(null);
      } else {
        focusNode(existing.id);
      }
      return;
    }
    const center = coords ?? getViewportCenterWorld();
    const jitter = coords ? 0 : ((activeBoard.nodes.length * 29) % 90) - 45;
    const node: InvestigationBoardNode = {
      id: `node-${uid()}`,
      kind,
      refId,
      x: Math.round(center.x + jitter),
      y: Math.round(center.y + jitter),
      isGroup: asGroup || (kind === 'org' && orgsAndStuff.find((o) => o.id === refId)?.kind === 'organization'),
      memberIds: [],
    };

    // If dropped directly over a Card Deck or Group Stack, nest inside it
    let dropDeckId: string | null = null;
    let dropGroupId: string | null = null;
    if (coords) {
      const cx = coords.x + CARD_W / 2;
      const cy = coords.y + 32;
      for (const other of topLevelNodes) {
        if (other.hidden) continue;
        if (other.isDeck) {
          if (cx >= other.x && cx <= other.x + CARD_W && cy >= other.y - 12 && cy <= other.y + 130) {
            dropDeckId = other.id;
            break;
          }
        }
      }
      if (!dropDeckId) {
        dropGroupId = findDropGroupAt(cx, cy, node.id);
      }
    }

    updateActiveBoard((b) => ({
      ...b,
      nodes: [
        ...b.nodes.map((n) => {
          if (dropDeckId && n.id === dropDeckId) {
            const nextIds = [...(n.deckCardIds ?? []), node.id];
            return {
              ...n,
              deckCardIds: nextIds,
              deckOffsets: {
                ...(n.deckOffsets ?? {}),
                [node.id]: { dx: 36 * nextIds.length, dy: 24 * nextIds.length },
              },
              deckActiveIndex: nextIds.length - 1,
            };
          }
          if (dropGroupId && n.id === dropGroupId) {
            return { ...n, isGroup: true, collapsed: false, memberIds: [...(n.memberIds ?? []), node.id] };
          }
          return n;
        }),
        node,
      ],
    }));
    setSelectedNodeId(dropDeckId ?? node.id);
    setSelectedEdgeId(null);
  };

  // Add a picture from a Blob/File (upload, drag-drop, or Ctrl+V paste), save to notesData.images, and pin onto the board (or set as Map BG)
  const addPictureFromBlob = useCallback(
    async (
      blob: Blob,
      defaultTitle?: string,
      opts?: { coords?: { x: number; y: number }; setAsMapBg?: boolean },
    ) => {
      try {
        const dataUrl = await compressBoardImageBlob(blob);
        const newImg: NoteImageEntry = {
          id: uid(),
          title:
            defaultTitle ||
            `Picture ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          dataUrl,
          createdAt: Date.now(),
        };
        const currentList = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
        if (opts?.setAsMapBg) {
          const nextBoards = currentList.map((b) =>
            b.id === activeBoard.id ? { ...b, backgroundImageId: newImg.id } : b,
          );
          patchNotesData({
            images: [newImg, ...images],
            boards: nextBoards,
            activeBoardId: activeBoard.id,
          });
          toast.success(`Set "${newImg.title}" as board map background`);
        } else {
          const center = opts?.coords ?? getViewportCenterWorld();
          const jitter = opts?.coords ? 0 : ((activeBoard.nodes.length * 27) % 80) - 40;
          const newNode: InvestigationBoardNode = {
            id: `node-${uid()}`,
            kind: 'image',
            refId: newImg.id,
            x: Math.round(center.x + jitter),
            y: Math.round(center.y + jitter),
          };
          const nextBoards = currentList.map((b) =>
            b.id === activeBoard.id ? { ...b, nodes: [...b.nodes, newNode] } : b,
          );
          patchNotesData({
            images: [newImg, ...images],
            boards: nextBoards,
            activeBoardId: activeBoard.id,
          });
          setSelectedNodeId(newNode.id);
          setSelectedEdgeId(null);
          toast.success(`Pinned "${newImg.title}" to board`);
        }
      } catch {
        toast.error('Could not load that image');
      }
    },
    [storedBoards, fallbackBoard, activeBoard.id, activeBoard.nodes.length, images, patchNotesData, getViewportCenterWorld],
  );

  // Global Ctrl+V clipboard image paste listener while on the Investigation Board
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            void addPictureFromBlob(
              blob,
              `Clipboard ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            );
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addPictureFromBlob]);

  // Handle direct drag-drop from the Pin Tray, Deck list, Group Stack members, or OS image files onto the canvas
  const handleCanvasDragOver = (e: React.DragEvent) => {
    if (
      e.dataTransfer.types.includes('application/x-codex-deck-card') ||
      e.dataTransfer.types.includes('application/x-codex-group-member')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      return;
    }
    if (
      e.dataTransfer.types.includes('Files') ||
      (sheetEditMode && e.dataTransfer.types.includes('application/x-codex-pin'))
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    const el = canvasRef.current;
    if (!el) return;

    // -1. Image file(s) dragged straight from the user's computer onto the board
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const imgFiles = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
      if (imgFiles.length > 0) {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const baseX = (e.clientX - rect.left - viewport.x) / viewport.zoom - CARD_W / 2;
        const baseY = (e.clientY - rect.top - viewport.y) / viewport.zoom - 28;
        imgFiles.forEach((f, idx) => {
          void addPictureFromBlob(f, f.name.replace(/\.[^.]+$/, ''), {
            coords: { x: baseX + idx * 32, y: baseY + idx * 32 },
          });
        });
        return;
      }
    }

    // 0. Member dragged freely out of a Group Stack onto the board (or onto another Group/Deck)
    const groupMemberRaw = e.dataTransfer.getData('application/x-codex-group-member');
    if (groupMemberRaw) {
      e.preventDefault();
      setDraggingGroupMember(null);
      setGroupMemberDropIdx(null);
      try {
        const { groupId, memberId } = JSON.parse(groupMemberRaw) as {
          groupId: string;
          memberId: string;
        };
        const rect = el.getBoundingClientRect();
        const worldX = Math.round((e.clientX - rect.left - viewport.x) / viewport.zoom - CARD_W / 2);
        const worldY = Math.round((e.clientY - rect.top - viewport.y) / viewport.zoom - 28);

        const cx = worldX + CARD_W / 2;
        const cy = worldY + 32;
        let targetDeckId: string | null = null;
        let targetGroupId: string | null = null;
        for (const other of topLevelNodes) {
          if (other.id === groupId || other.id === memberId || other.hidden) continue;
          if (other.isDeck) {
            if (cx >= other.x && cx <= other.x + CARD_W && cy >= other.y - 12 && cy <= other.y + 130) {
              targetDeckId = other.id;
              break;
            }
          }
        }
        if (!targetDeckId) {
          targetGroupId = findDropGroupAt(cx, cy, memberId, groupId);
        }

        updateActiveBoard((b) => ({
          ...b,
          nodes: b.nodes.map((n) => {
            if (n.id === groupId) {
              return { ...n, memberIds: (n.memberIds ?? []).filter((m) => m !== memberId) };
            }
            if (n.id === memberId) {
              return { ...n, x: worldX, y: worldY, hidden: false };
            }
            if (targetDeckId && n.id === targetDeckId) {
              const nextIds = [...(n.deckCardIds ?? []).filter((x) => x !== memberId), memberId];
              return {
                ...n,
                deckCardIds: nextIds,
                deckOffsets: {
                  ...(n.deckOffsets ?? {}),
                  [memberId]: { dx: worldX - n.x, dy: worldY - n.y },
                },
                deckActiveIndex: nextIds.length - 1,
              };
            }
            if (targetGroupId && n.id === targetGroupId) {
              return {
                ...n,
                isGroup: true,
                collapsed: false,
                memberIds: [...(n.memberIds ?? []).filter((x) => x !== memberId), memberId],
              };
            }
            return n;
          }),
        }));
        setSelectedNodeId(targetDeckId ?? memberId);
        setSelectedEdgeId(null);
      } catch {
        // ignore invalid drag data
      }
      return;
    }

    // 1. Card dragged out of "Cards in Deck" list onto the board
    const deckCardRaw = e.dataTransfer.getData('application/x-codex-deck-card');
    if (deckCardRaw) {
      e.preventDefault();
      setDraggingDeckCardId(null);
      setDeckDragOverIdx(null);
      try {
        const { deckId, cardId } = JSON.parse(deckCardRaw) as { deckId: string; cardId: string };
        const rect = el.getBoundingClientRect();
        const worldX = Math.round((e.clientX - rect.left - viewport.x) / viewport.zoom - CARD_W / 2);
        const worldY = Math.round((e.clientY - rect.top - viewport.y) / viewport.zoom - 28);

        // Check if dropped onto another Deck or a Group Stack
        const cx = worldX + CARD_W / 2;
        const cy = worldY + 32;
        let targetDeckId: string | null = null;
        let targetGroupId: string | null = null;
        for (const other of topLevelNodes) {
          if (other.id === deckId || other.id === cardId || other.hidden) continue;
          if (other.isDeck) {
            if (cx >= other.x && cx <= other.x + CARD_W && cy >= other.y - 12 && cy <= other.y + 130) {
              targetDeckId = other.id;
              break;
            }
          }
        }
        if (!targetDeckId) {
          targetGroupId = findDropGroupAt(cx, cy, cardId);
        }

        const srcDeck = nodeMap.get(deckId);
        const remaining = (srcDeck?.deckCardIds ?? []).filter((cid) => cid !== cardId);
        updateActiveBoard((b) => ({
          ...b,
          nodes: b.nodes
            .filter((n) => !(n.id === deckId && remaining.length === 0))
            .map((n) => {
              if (n.id === deckId) {
                return {
                  ...n,
                  deckCardIds: remaining,
                  deckActiveIndex: Math.min(n.deckActiveIndex ?? 0, Math.max(0, remaining.length - 1)),
                };
              }
              if (n.id === cardId) {
                return targetDeckId || targetGroupId
                  ? { ...n, x: worldX, y: worldY, hidden: false }
                  : restoreIfWasNestedDeck({ ...n, x: worldX, y: worldY, hidden: false });
              }
              if (targetDeckId && n.id === targetDeckId) {
                const nextIds = [...(n.deckCardIds ?? []).filter((x) => x !== cardId), cardId];
                return {
                  ...n,
                  deckCardIds: nextIds,
                  deckOffsets: {
                    ...(n.deckOffsets ?? {}),
                    [cardId]: { dx: worldX - n.x, dy: worldY - n.y },
                  },
                  deckActiveIndex: nextIds.length - 1,
                };
              }
              if (targetGroupId && n.id === targetGroupId) {
                return {
                  ...n,
                  isGroup: true,
                  collapsed: false,
                  memberIds: [...(n.memberIds ?? []).filter((x) => x !== cardId), cardId],
                };
              }
              return n;
            }),
        }));
        setSelectedNodeId(targetDeckId ?? cardId);
        setSelectedEdgeId(null);
      } catch {
        // ignore invalid drag data
      }
      return;
    }

    // 2. Pin Tray item dropped onto the board
    if (!sheetEditMode) return;
    const raw = e.dataTransfer.getData('application/x-codex-pin');
    if (!raw) return;
    e.preventDefault();
    try {
      const parsed = JSON.parse(raw) as { kind: 'person' | 'org' | 'image'; refId: string };
      const rect = el.getBoundingClientRect();
      const worldX = (e.clientX - rect.left - viewport.x) / viewport.zoom - CARD_W / 2;
      const worldY = (e.clientY - rect.top - viewport.y) / viewport.zoom - 28;
      pinExisting(parsed.kind, parsed.refId, { x: worldX, y: worldY });
    } catch {
      // ignore invalid drag data
    }
  };

  // Copy or move the active board (plus all referenced synced notes & images) to another character
  const handleTransferBoard = (mode: 'copy' | 'move') => {
    const targetId = transferTargetId || otherCharacters[0]?.id;
    const targetChar = targetId ? allCharacters[targetId] : undefined;
    if (!targetChar) return;

    const targetNotes = targetChar.notesData ?? {};
    const nextPeople = [...(targetNotes.people ?? [])];
    const nextOrgs = [...(targetNotes.orgsAndStuff ?? [])];
    const nextImages = [...(targetNotes.images ?? [])];

    const ensureImage = (imgId?: string) => {
      if (!imgId) return;
      if (nextImages.some((i) => i.id === imgId)) return;
      const srcImg = images.find((i) => i.id === imgId);
      if (srcImg) nextImages.push({ ...srcImg });
    };

    ensureImage(activeBoard.backgroundImageId);

    for (const node of activeBoard.nodes) {
      ensureImage(node.imageId);
      if (node.kind === 'person' && node.refId) {
        const srcP = people.find((p) => p.id === node.refId);
        if (srcP) {
          ensureImage(srcP.imageId);
          if (!nextPeople.some((p) => p.id === srcP.id)) {
            nextPeople.push({ ...srcP });
          }
        }
      } else if (node.kind === 'org' && node.refId) {
        const srcO = orgsAndStuff.find((o) => o.id === node.refId);
        if (srcO) {
          ensureImage(srcO.imageId);
          if (!nextOrgs.some((o) => o.id === srcO.id)) {
            nextOrgs.push({ ...srcO });
          }
        }
      } else if (node.kind === 'image' && node.refId) {
        ensureImage(node.refId);
      }
    }

    const copiedBoard: InvestigationBoard = {
      ...activeBoard,
      id: `board-${uid()}`,
      nodes: activeBoard.nodes.map((n) => ({
        ...n,
        memberIds: n.memberIds ? [...n.memberIds] : undefined,
      })),
      edges: activeBoard.edges.map((e) => ({ ...e })),
      viewport: activeBoard.viewport ? { ...activeBoard.viewport } : undefined,
    };

    const targetBoards = [...(targetNotes.boards ?? []), copiedBoard];
    update(targetChar.id, {
      notesData: {
        ...targetNotes,
        people: nextPeople,
        orgsAndStuff: nextOrgs,
        images: nextImages,
        boards: targetBoards,
        activeBoardId: copiedBoard.id,
      },
    });

    if (mode === 'move') {
      const remaining = boards.filter((b) => b.id !== activeBoard.id);
      if (remaining.length > 0) {
        patchNotesData({ boards: remaining, activeBoardId: remaining[0].id });
      } else {
        const fresh: InvestigationBoard = {
          id: `board-${uid()}`,
          name: 'Campaign Board 1',
          nodes: [],
          edges: [],
          viewport: { x: 80, y: 80, zoom: 1 },
        };
        patchNotesData({ boards: [fresh], activeBoardId: fresh.id });
      }
      toast.success(`Moved "${activeBoard.name}" to ${targetChar.name}`);
    } else {
      toast.success(`Copied "${activeBoard.name}" to ${targetChar.name}`);
    }
    setShowTransferBar(false);
  };

  // Create new card (board-only or synced) and pin it
  const handleCreateCard = () => {
    const title = draftTitle.trim();
    if (!title || !creatingCustom) return;
    const center = getViewportCenterWorld();
    const jitter = ((activeBoard.nodes.length * 23) % 80) - 40;

    if (creatingCustom === 'person') {
      const personId = uid();
      const newPerson: NotePersonEntry = {
        id: personId,
        name: title,
        role: draftSubtitle.trim() || undefined,
        attitude: 'neutral',
        notes: draftNotes.trim() || undefined,
      };
      const node: InvestigationBoardNode = {
        id: `node-${uid()}`,
        kind: 'person',
        refId: personId,
        x: Math.round(center.x + jitter),
        y: Math.round(center.y + jitter),
      };
      const currentList = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
      const nextBoards = currentList.map((b) =>
        b.id === activeBoard.id ? { ...b, nodes: [...b.nodes, node] } : b,
      );
      patchNotesData({
        people: [...people, newPerson],
        boards: nextBoards,
        activeBoardId: activeBoard.id,
      });
      setSelectedNodeId(node.id);
    } else if (creatingCustom === 'org') {
      const orgId = uid();
      const newOrg: NoteOrgItemEntry = {
        id: orgId,
        name: title,
        kind: draftOrgKind,
        details: draftNotes.trim() || undefined,
      };
      const node: InvestigationBoardNode = {
        id: `node-${uid()}`,
        kind: 'org',
        refId: orgId,
        x: Math.round(center.x + jitter),
        y: Math.round(center.y + jitter),
        isGroup: draftOrgKind === 'organization',
        memberIds: [],
      };
      const currentList = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
      const nextBoards = currentList.map((b) =>
        b.id === activeBoard.id ? { ...b, nodes: [...b.nodes, node] } : b,
      );
      patchNotesData({
        orgsAndStuff: [...orgsAndStuff, newOrg],
        boards: nextBoards,
        activeBoardId: activeBoard.id,
      });
      setSelectedNodeId(node.id);
    } else {
      const node: InvestigationBoardNode = {
        id: `node-${uid()}`,
        kind: 'custom',
        title,
        subtitle: draftSubtitle.trim() || undefined,
        notes: draftNotes.trim() || undefined,
        x: Math.round(center.x + jitter),
        y: Math.round(center.y + jitter),
        isGroup: creatingCustom === 'group',
        memberIds: creatingCustom === 'group' ? [] : undefined,
      };
      updateActiveBoard((b) => ({ ...b, nodes: [...b.nodes, node] }));
      setSelectedNodeId(node.id);
    }

    setDraftTitle('');
    setDraftSubtitle('');
    setDraftNotes('');
    setCreatingCustom(null);
  };

  // Unstack a member from its parent group
  const unstackMember = (groupId: string, memberId: string) => {
    const ancestors = getAncestorGroupIds(groupId);
    const rootGroup = nodeMap.get(ancestors.length > 0 ? ancestors[ancestors.length - 1] : groupId);
    const gx = rootGroup ? rootGroup.x + CARD_W + 36 : 120;
    const gy = rootGroup ? rootGroup.y + 20 : 120;
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => {
        if (n.id === groupId) {
          return { ...n, memberIds: (n.memberIds ?? []).filter((m) => m !== memberId) };
        }
        if (n.id === memberId) {
          return { ...n, x: gx, y: gy };
        }
        return n;
      }),
    }));
  };

  // Remove node from board (keeps synced People/Orgs intact!)
  const removeNodeFromBoard = (nodeId: string) => {
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes
        .filter((n) => n.id !== nodeId)
        .map((n) =>
          n.memberIds?.includes(nodeId)
            ? { ...n, memberIds: n.memberIds.filter((m) => m !== nodeId) }
            : n,
        ),
      edges: b.edges.filter((e) => e.fromNodeId !== nodeId && e.toNodeId !== nodeId),
    }));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  // Toggle hidden state on a card, group stack, or deck
  const toggleNodeHidden = (nodeId: string) => {
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => (n.id === nodeId ? { ...n, hidden: !n.hidden } : n)),
    }));
    if (!showHiddenNodes && selectedNodeId === nodeId) {
      const cur = nodeMap.get(nodeId);
      if (cur && !cur.hidden) setSelectedNodeId(null);
    }
  };

  // Helper: if a node was a Deck temporarily converted to a Group while nested inside an outer Deck, restore it back to a Deck
  const restoreIfWasNestedDeck = (n: InvestigationBoardNode): InvestigationBoardNode =>
    n.wasDeckBeforeNesting
      ? {
          ...n,
          isDeck: true,
          isGroup: false,
          deckCardIds: [...(n.memberIds ?? [])],
          memberIds: [],
          deckActiveIndex: n.deckActiveIndex ?? 0,
          wasDeckBeforeNesting: undefined,
        }
      : n;

  // Bundle selected top-level cards (including Groups and other Decks) into a single Card Deck, saving relative (dx, dy) offsets.
  // Any selected Deck temporarily becomes a Group inside the outer Deck and automatically becomes a Deck again when undecked!
  const createDeckFromIds = (rawIds: string[]) => {
    const picked: InvestigationBoardNode[] = [];
    const seen = new Set<string>();
    const offsets: Record<string, { dx: number; dy: number }> = {};
    const decksToConvertToGroup = new Set<string>();

    for (const id of rawIds) {
      const n = nodeMap.get(id);
      if (!n || seen.has(n.id)) continue;
      seen.add(n.id);
      picked.push(n);
      if (n.isDeck) decksToConvertToGroup.add(n.id);
    }

    if (picked.length < 2) return;

    let sumX = 0;
    let sumY = 0;
    for (const p of picked) {
      sumX += p.x;
      sumY += p.y;
    }
    const anchorX = Math.round(sumX / picked.length);
    const anchorY = Math.round(sumY / picked.length);

    for (const p of picked) {
      offsets[p.id] = {
        dx: Math.round(p.x - anchorX),
        dy: Math.round(p.y - anchorY),
      };
    }

    const deckNode: InvestigationBoardNode = {
      id: `deck-${uid()}`,
      kind: 'custom',
      title: `Deck (${picked.length})`,
      x: anchorX,
      y: anchorY,
      isDeck: true,
      deckCardIds: picked.map((p) => p.id),
      deckActiveIndex: 0,
      deckOffsets: offsets,
    };

    updateActiveBoard((b) => ({
      ...b,
      nodes: [
        ...b.nodes.map((n) =>
          decksToConvertToGroup.has(n.id)
            ? {
                ...n,
                isDeck: false,
                isGroup: true,
                memberIds: [...(n.deckCardIds ?? [])],
                deckCardIds: [],
                wasDeckBeforeNesting: true,
              }
            : n,
        ),
        deckNode,
      ],
    }));
    setSelectedNodeIds(new Set());
    setSelectedNodeId(deckNode.id);
    setSelectedEdgeId(null);
  };

  // Undeck a Card Deck, restoring every card in its original spatial pattern around the deck's CURRENT position
  // (and turning any temporarily-grouped nested Decks back into Decks!)
  const undeckNode = (deckId: string) => {
    const deck = nodeMap.get(deckId);
    if (!deck || !deck.isDeck) return;
    const cardIds = deck.deckCardIds ?? [];
    const cardSet = new Set(cardIds);
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes
        .filter((n) => n.id !== deckId)
        .map((n) => {
          if (!cardSet.has(n.id)) return n;
          const idx = cardIds.indexOf(n.id);
          const off = deck.deckOffsets?.[n.id];
          return restoreIfWasNestedDeck({
            ...n,
            x: Math.round(deck.x + (off ? off.dx : idx * 28)),
            y: Math.round(deck.y + (off ? off.dy : idx * 28)),
            hidden: false,
          });
        }),
      edges: b.edges.filter((e) => e.fromNodeId !== deckId && e.toNodeId !== deckId),
    }));
    setSelectedNodeId(null);
    setSelectedNodeIds(new Set(cardIds));
  };

  // Toggle a Group Stack ↔ Card Deck in place (preserves title, position, and all connections)
  const toggleGroupDeckMode = (nodeId: string) => {
    const node = nodeMap.get(nodeId);
    if (!node) return;
    if (node.isDeck) {
      const cards = [...(node.deckCardIds ?? [])];
      updateActiveBoard((b) => ({
        ...b,
        nodes: b.nodes.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                isDeck: false,
                isGroup: true,
                collapsed: false,
                memberIds: cards,
                deckCardIds: [],
              }
            : n,
        ),
      }));
    } else if (node.isGroup) {
      const members = [...(node.memberIds ?? [])];
      updateActiveBoard((b) => ({
        ...b,
        nodes: b.nodes.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                isGroup: false,
                isDeck: true,
                deckCardIds: members,
                deckActiveIndex: 0,
                memberIds: [],
              }
            : n,
        ),
      }));
    }
  };

  // Cycle the active visible card inside a Deck (mouse wheel or arrows; does not clutter undo stack)
  const cycleDeck = (deckId: string, delta: 1 | -1) => {
    const deck = nodeMap.get(deckId);
    if (!deck || !deck.isDeck || !deck.deckCardIds?.length) return;
    const len = deck.deckCardIds.length;
    const cur = ((deck.deckActiveIndex ?? 0) % len + len) % len;
    const nextIdx = (cur + delta + len) % len;
    updateActiveBoard(
      (b) => ({
        ...b,
        nodes: b.nodes.map((n) => (n.id === deckId ? { ...n, deckActiveIndex: nextIdx } : n)),
      }),
      false,
    );
  };
  cycleDeckRef.current = cycleDeck;

  // Pop a single card out of a Deck right next to it (auto-dissolves deck if <=1 card remains)
  const popCardFromDeck = (deckId: string, cardId: string) => {
    const deck = nodeMap.get(deckId);
    if (!deck || !deck.isDeck) return;
    const remaining = (deck.deckCardIds ?? []).filter((cid) => cid !== cardId);
    if (remaining.length <= 1) {
      undeckNode(deckId);
      return;
    }
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => {
        if (n.id === deckId) {
          return {
            ...n,
            deckCardIds: remaining,
            deckActiveIndex: Math.min(n.deckActiveIndex ?? 0, remaining.length - 1),
          };
        }
        if (n.id === cardId) {
          return restoreIfWasNestedDeck({ ...n, x: deck.x + CARD_W + 32, y: deck.y });
        }
        return n;
      }),
    }));
  };

  const bulkHideSelected = () => {
    if (selectedNodeIds.size === 0) return;
    const ids = new Set(selectedNodeIds);
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => (ids.has(n.id) ? { ...n, hidden: true } : n)),
    }));
    setSelectedNodeIds(new Set());
  };

  const bulkUnhideSelected = () => {
    if (selectedNodeIds.size === 0) return;
    const ids = new Set(selectedNodeIds);
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => (ids.has(n.id) ? { ...n, hidden: false } : n)),
    }));
  };

  const bulkUndeckSelected = () => {
    const decks = Array.from(selectedNodeIds)
      .map((id) => nodeMap.get(id))
      .filter((n): n is InvestigationBoardNode => Boolean(n?.isDeck));
    if (decks.length === 0) return;

    const deckIdsToRemove = new Set(decks.map((d) => d.id));
    const restoredPositions = new Map<string, { x: number; y: number }>();
    const nextSelected = new Set<string>(
      Array.from(selectedNodeIds).filter((id) => !deckIdsToRemove.has(id)),
    );

    for (const deck of decks) {
      const cardIds = deck.deckCardIds ?? [];
      cardIds.forEach((cid, idx) => {
        const off = deck.deckOffsets?.[cid];
        restoredPositions.set(cid, {
          x: Math.round(deck.x + (off ? off.dx : idx * 28)),
          y: Math.round(deck.y + (off ? off.dy : idx * 28)),
        });
        nextSelected.add(cid);
      });
    }

    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes
        .filter((n) => !deckIdsToRemove.has(n.id))
        .map((n) => {
          const pos = restoredPositions.get(n.id);
          return pos ? restoreIfWasNestedDeck({ ...n, x: pos.x, y: pos.y, hidden: false }) : n;
        }),
      edges: b.edges.filter(
        (e) => !deckIdsToRemove.has(e.fromNodeId) && !deckIdsToRemove.has(e.toNodeId),
      ),
    }));
    setSelectedNodeId(null);
    setSelectedNodeIds(nextSelected);
  };

  const bulkDeleteSelected = () => {
    if (selectedNodeIds.size === 0) return;
    const toDelete = new Set<string>(selectedNodeIds);
    for (const id of selectedNodeIds) {
      const n = nodeMap.get(id);
      if (n?.isDeck && n.deckCardIds) {
        for (const cid of n.deckCardIds) toDelete.add(cid);
      }
    }
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes
        .filter((n) => !toDelete.has(n.id))
        .map((n) => ({
          ...n,
          memberIds: n.memberIds?.filter((m) => !toDelete.has(m)),
          deckCardIds: n.deckCardIds?.filter((m) => !toDelete.has(m)),
        })),
      edges: b.edges.filter((ed) => !toDelete.has(ed.fromNodeId) && !toDelete.has(ed.toNodeId)),
    }));
    setSelectedNodeIds(new Set());
    setSelectedNodeId(null);
  };

  // Toggle Old / Resolved state on a card, group stack, or deck
  const toggleNodeOld = (nodeId: string) => {
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => (n.id === nodeId ? { ...n, old: !n.old } : n)),
    }));
    if (!showOldConnections && selectedNodeId === nodeId) {
      const cur = nodeMap.get(nodeId);
      if (cur && !cur.old) setSelectedNodeId(null);
    }
  };

  const bulkSetOld = (nextOld: boolean) => {
    if (selectedNodeIds.size === 0) return;
    const ids = new Set(selectedNodeIds);
    updateActiveBoard((b) => ({
      ...b,
      nodes: b.nodes.map((n) => (ids.has(n.id) ? { ...n, old: nextOld } : n)),
    }));
    if (nextOld && !showOldConnections) setSelectedNodeIds(new Set());
  };

  // True if this node/zone, any ancestor group, or its parent deck is marked Old / Resolved
  const isNodeOld = useCallback(
    (nodeId: string): boolean => {
      const z = zoneMap.get(nodeId);
      if (z) return Boolean(z.old);
      const n = nodeMap.get(nodeId);
      if (!n) return false;
      if (n.old) return true;
      const deckId = cardToDeck.get(nodeId);
      if (deckId && nodeMap.get(deckId)?.old) return true;
      const ancestors = getAncestorGroupIds(nodeId);
      for (const gid of ancestors) {
        if (nodeMap.get(gid)?.old) return true;
        const gDeckId = cardToDeck.get(gid);
        if (gDeckId && nodeMap.get(gDeckId)?.old) return true;
      }
      return false;
    },
    [nodeMap, zoneMap, getAncestorGroupIds, cardToDeck],
  );

  // True if this node/zone, any ancestor group, or its parent deck is marked hidden
  const isNodeHidden = useCallback(
    (nodeId: string): boolean => {
      const z = zoneMap.get(nodeId);
      if (z) return Boolean(z.hidden);
      const n = nodeMap.get(nodeId);
      if (!n) return false;
      if (n.hidden) return true;
      const deckId = cardToDeck.get(nodeId);
      if (deckId && nodeMap.get(deckId)?.hidden) return true;
      const ancestors = getAncestorGroupIds(nodeId);
      for (const gid of ancestors) {
        if (nodeMap.get(gid)?.hidden) return true;
        const gDeckId = cardToDeck.get(gid);
        if (gDeckId && nodeMap.get(gDeckId)?.hidden) return true;
      }
      return false;
    },
    [nodeMap, zoneMap, getAncestorGroupIds, cardToDeck],
  );

  const visibleTopLevelNodes = useMemo(
    () =>
      topLevelNodes.filter(
        (n) => (showHiddenNodes || !n.hidden) && (showOldConnections || !n.old),
      ),
    [topLevelNodes, showHiddenNodes, showOldConnections],
  );

  const hiddenNodesCount = useMemo(
    () =>
      topLevelNodes.filter((n) => n.hidden).length +
      activeBoard.edges.filter((e) => e.hidden).length,
    [topLevelNodes, activeBoard.edges],
  );

  // Helper to resolve which Deck (if any) contains a node (directly or via any ancestor group)
  const getContainingDeckId = useCallback(
    (nodeId: string): string | undefined => {
      const direct = cardToDeck.get(nodeId);
      if (direct) return direct;
      for (const gid of getAncestorGroupIds(nodeId)) {
        const dId = cardToDeck.get(gid);
        if (dId) return dId;
      }
      return undefined;
    },
    [cardToDeck, getAncestorGroupIds],
  );

  // True if this node is not in a Deck, or is the currently visible active card (or descendant of it) in its Deck
  const isActiveInDeck = useCallback(
    (nodeId: string): boolean => {
      const deckId = getContainingDeckId(nodeId);
      if (!deckId) return true;
      const deck = nodeMap.get(deckId);
      if (!deck || !deck.isDeck) return true;
      const cards = (deck.deckCardIds ?? []).filter((cid) => nodeMap.has(cid));
      if (cards.length === 0) return false;
      const activeIdx = ((deck.deckActiveIndex ?? 0) % cards.length + cards.length) % cards.length;
      const activeCardId = cards[activeIdx];
      return nodeId === activeCardId || isAncestorOf(activeCardId, nodeId);
    },
    [getContainingDeckId, nodeMap, isAncestorOf],
  );

  // Visible edges (respecting Show Old, Hidden Nodes/Edges, internal Deck edges, and active Deck card)
  const visibleEdges = useMemo(
    () =>
      activeBoard.edges.filter((e) => {
        if (!showOldConnections && (e.old || isNodeOld(e.fromNodeId) || isNodeOld(e.toNodeId))) {
          return false;
        }
        if (!showHiddenNodes && e.hidden) return false;
        if (!showHiddenNodes && (isNodeHidden(e.fromNodeId) || isNodeHidden(e.toNodeId))) {
          return false;
        }
        const deckA = getContainingDeckId(e.fromNodeId);
        const deckB = getContainingDeckId(e.toNodeId);
        if (deckA && deckA === deckB) return false;
        if (!isActiveInDeck(e.fromNodeId) || !isActiveInDeck(e.toNodeId)) return false;
        if (
          isNodeInsideCollapsedNestedGroup(e.fromNodeId) ||
          isNodeInsideCollapsedNestedGroup(e.toNodeId)
        ) {
          return false;
        }
        return true;
      }),
    [
      activeBoard.edges,
      showOldConnections,
      showHiddenNodes,
      isNodeOld,
      isNodeHidden,
      getContainingDeckId,
      isActiveInDeck,
      isNodeInsideCollapsedNestedGroup,
    ],
  );
  const oldEdgesCount = useMemo(
    () =>
      activeBoard.edges.filter((e) => e.old).length +
      topLevelNodes.filter((n) => n.old).length,
    [activeBoard.edges, topLevelNodes],
  );

  // Compute perpendicular curve offset for parallel visible edges between the same pair of cards
  // First edge stays straight (0); 2nd curves one way (+64), 3rd the other (-64), etc.
  const edgeCurveOffsets = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const e of visibleEdges) {
      const a = e.fromNodeId < e.toNodeId ? e.fromNodeId : e.toNodeId;
      const b = e.fromNodeId < e.toNodeId ? e.toNodeId : e.fromNodeId;
      const key = `${a}::${b}`;
      const list = groups.get(key) ?? [];
      list.push(e.id);
      groups.set(key, list);
    }
    const offsets = new Map<string, number>();
    for (const ids of groups.values()) {
      ids.forEach((id, idx) => {
        if (idx === 0) {
          offsets.set(id, 0);
        } else {
          const tier = Math.ceil(idx / 2);
          const sign = idx % 2 === 1 ? 1 : -1;
          offsets.set(id, sign * tier * 64);
        }
      });
    }
    return offsets;
  }, [visibleEdges]);

  // Highlighted neighborhood when a node is selected or hovered (in Play Mode)
  const activeHighlightId = selectedNodeId ?? (!sheetEditMode ? hoveredNodeId : null);
  const highlightedNodeIds = useMemo(() => {
    if (!activeHighlightId) return null;
    const set = new Set<string>([activeHighlightId]);
    // Also include all ancestor groups if a nested member is highlighted
    for (const gid of getAncestorGroupIds(activeHighlightId)) set.add(gid);
    // Include all descendants if a group is highlighted
    const addDescendants = (gid: string, visited = new Set<string>()) => {
      const gn = nodeMap.get(gid);
      if (!gn?.isGroup || !gn.memberIds) return;
      for (const mid of gn.memberIds) {
        if (visited.has(mid)) continue;
        visited.add(mid);
        set.add(mid);
        addDescendants(mid, visited);
      }
    };
    addDescendants(activeHighlightId);
    for (const e of visibleEdges) {
      if (e.fromNodeId === activeHighlightId) set.add(e.toNodeId);
      if (e.toNodeId === activeHighlightId) set.add(e.fromNodeId);
    }
    return set;
  }, [activeHighlightId, getAncestorGroupIds, nodeMap, visibleEdges]);

  // Search results across active board nodes
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return activeBoard.nodes
      .map((n) => ({ node: n, info: resolveNode(n) }))
      .filter(
        ({ info }) =>
          info.title.toLowerCase().includes(q) ||
          (info.subtitle ?? '').toLowerCase().includes(q) ||
          (info.notes ?? '').toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [searchQuery, activeBoard.nodes, resolveNode]);

  // Board CRUD
  const handleCreateBoard = () => {
    const currentList = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
    const next: InvestigationBoard = {
      id: `board-${uid()}`,
      name: `Board ${currentList.length + 1}`,
      nodes: [],
      edges: [],
      viewport: { x: 80, y: 80, zoom: 1 },
    };
    patchNotesData({ boards: [...currentList, next], activeBoardId: next.id });
  };

  const handleDeleteBoard = () => {
    if (boards.length <= 1) return;
    const nextList = boards.filter((b) => b.id !== activeBoard.id);
    patchNotesData({ boards: nextList, activeBoardId: nextList[0].id });
  };

  const handleSaveBoardName = () => {
    const trimmed = boardNameDraft.trim();
    if (trimmed) {
      updateActiveBoard((b) => ({ ...b, name: trimmed }));
    }
    setRenamingBoard(false);
  };

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) ?? null : null;
  const selectedEdge = selectedEdgeId
    ? activeBoard.edges.find((e) => e.id === selectedEdgeId) ?? null
    : null;
  const visibleZones = useMemo(
    () =>
      (activeBoard.zones ?? [])
        .filter((z) => (showHiddenNodes || !z.hidden) && (showOldConnections || !z.old))
        // Render larger zones (Districts) beneath smaller nested zones (Buildings/Rooms) so every header stays clickable
        .sort((a, b) => b.width * b.height - a.width * a.height),
    [activeBoard.zones, showHiddenNodes, showOldConnections],
  );
  const selectedZone = selectedZoneId
    ? (activeBoard.zones ?? []).find((z) => z.id === selectedZoneId) ?? null
    : null;

  const resolveZoneTitle = useCallback(
    (z: InvestigationBoardZone) => {
      const synced = z.refOrgId ? orgsAndStuff.find((o) => o.id === z.refOrgId) : undefined;
      return synced?.name || z.title || 'Untitled Zone';
    },
    [orgsAndStuff],
  );

  const resolveEndpointTitle = useCallback(
    (id: string): string => {
      const n = nodeMap.get(id);
      if (n) return resolveNode(n).title;
      const z = zoneMap.get(id);
      if (z) return resolveZoneTitle(z);
      return 'Unknown';
    },
    [nodeMap, zoneMap, resolveNode, resolveZoneTitle],
  );

  const getNodesInsideZone = (z: InvestigationBoardZone) =>
    topLevelNodes.filter((n) => {
      if (!showHiddenNodes && n.hidden) return false;
      if (!showOldConnections && n.old) return false;
      const cx = n.isPin ? n.x : n.x + CARD_W / 2;
      const cy = n.isPin ? n.y : n.y + 34;
      return cx >= z.x && cx <= z.x + z.width && cy >= z.y && cy <= z.y + z.height;
    });

  const getSubZonesInsideZone = (z: InvestigationBoardZone) => {
    const myArea = z.width * z.height;
    return visibleZones.filter((other) => {
      if (other.id === z.id) return false;
      if (other.width * other.height >= myArea) return false;
      const cx = other.x + other.width / 2;
      const cy = other.y + other.height / 2;
      return cx >= z.x && cx <= z.x + z.width && cy >= z.y && cy <= z.y + z.height;
    });
  };

  const createZoneAtCenter = (opts?: {
    title?: string;
    subtitle?: string;
    notes?: string;
    refOrgId?: string;
    color?: InvestigationEdgeColor;
  }) => {
    const center = getViewportCenterWorld();
    const w = 480;
    const h = 340;
    const zone: InvestigationBoardZone = {
      id: `zone-${uid()}`,
      title: opts?.title || 'New Place / Zone',
      subtitle: opts?.subtitle,
      notes: opts?.notes,
      refOrgId: opts?.refOrgId,
      x: Math.round(center.x - w / 2 + CARD_W / 2),
      y: Math.round(center.y - h / 2 + 40),
      width: w,
      height: h,
      color: opts?.color ?? 'forest',
    };
    updateActiveBoard((b) => ({
      ...b,
      zones: [...(b.zones ?? []), zone],
    }));
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setMassEditEdgeIds(null);
    setSelectedZoneId(zone.id);
  };

  const startZoneDrag = (
    e: React.PointerEvent,
    zone: InvestigationBoardZone,
    mode: 'move' | 'resize',
    resizeEdge?: 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw',
  ) => {
    if (!sheetEditMode || e.button !== 0) return;
    e.stopPropagation();
    const myArea = zone.width * zone.height;
    const carriedNodeIds =
      mode === 'move' && !e.altKey
        ? topLevelNodes
            .filter((n) => {
              const cx = n.isPin ? n.x : n.x + CARD_W / 2;
              const cy = n.isPin ? n.y : n.y + 34;
              return cx >= zone.x && cx <= zone.x + zone.width && cy >= zone.y && cy <= zone.y + zone.height;
            })
            .map((n) => n.id)
        : [];
    const carriedZoneIds =
      mode === 'move' && !e.altKey
        ? (activeBoard.zones ?? [])
            .filter((other) => {
              if (other.id === zone.id) return false;
              if (other.width * other.height >= myArea) return false;
              const cx = other.x + other.width / 2;
              const cy = other.y + other.height / 2;
              return cx >= zone.x && cx <= zone.x + zone.width && cy >= zone.y && cy <= zone.y + zone.height;
            })
            .map((z) => z.id)
        : [];
    zoneDragRef.current = {
      mode,
      resizeEdge,
      zoneId: zone.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: zone.x,
      origY: zone.y,
      origW: zone.width,
      origH: zone.height,
      moved: false,
      carriedNodeIds,
      carriedZoneIds,
    };
  };

  const bgImage = activeBoard.backgroundImageId
    ? images.find((i) => i.id === activeBoard.backgroundImageId)
    : undefined;

  // Cross-board appearances for selected synced node
  const otherBoardsForSelected = useMemo(() => {
    if (!selectedNode || !selectedNode.refId) return [];
    return boards
      .filter((b) => b.id !== activeBoard.id)
      .map((b) => {
        const match = b.nodes.find(
          (n) => n.kind === selectedNode.kind && n.refId === selectedNode.refId,
        );
        return match ? { board: b, nodeId: match.id } : null;
      })
      .filter((x): x is { board: InvestigationBoard; nodeId: string } => Boolean(x));
  }, [selectedNode, boards, activeBoard.id]);

  // Minimap calculations
  const minimapBounds = useMemo(() => {
    const el = canvasRef.current;
    const vw = el ? el.clientWidth : 900;
    const vh = el ? el.clientHeight : 600;
    const camMinX = -viewport.x / viewport.zoom;
    const camMinY = -viewport.y / viewport.zoom;
    const camMaxX = (vw - viewport.x) / viewport.zoom;
    const camMaxY = (vh - viewport.y) / viewport.zoom;

    let minX = camMinX;
    let minY = camMinY;
    let maxX = camMaxX;
    let maxY = camMaxY;
    for (const n of topLevelNodes) {
      minX = Math.min(minX, n.x - 40);
      minY = Math.min(minY, n.y - 40);
      maxX = Math.max(maxX, n.x + CARD_W + 40);
      maxY = Math.max(maxY, n.y + 180);
    }
    const pad = 80;
    return {
      minX: minX - pad,
      minY: minY - pad,
      width: Math.max(400, maxX - minX + pad * 2),
      height: Math.max(300, maxY - minY + pad * 2),
      camMinX,
      camMinY,
      camW: camMaxX - camMinX,
      camH: camMaxY - camMinY,
    };
  }, [topLevelNodes, viewport]);

  const handleMinimapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const el = canvasRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const targetWorldX = minimapBounds.minX + rx * minimapBounds.width;
    const targetWorldY = minimapBounds.minY + ry * minimapBounds.height;
    setViewport((vp) => ({
      ...vp,
      x: el.clientWidth / 2 - targetWorldX * vp.zoom,
      y: el.clientHeight / 2 - targetWorldY * vp.zoom,
    }));
  };

  // Pin tray filtered lists
  const trayQ = trayFilter.trim().toLowerCase();
  const pinnedRefSet = useMemo(() => {
    const s = new Set<string>();
    for (const n of activeBoard.nodes) {
      if (n.refId) s.add(`${n.kind}:${n.refId}`);
    }
    return s;
  }, [activeBoard.nodes]);

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden',
        isFullscreen
          ? 'fixed inset-0 z-50 bg-parchment'
          : 'parchment-panel rounded-md',
      )}
    >
      {/* Top Toolbar — Row 1 stays 100% constant in Play & Edit Mode */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-ink/20 bg-parchment-light/95 px-2.5 py-2">
        {/* Left: Board switcher & Send to Character */}
        <div className="flex flex-wrap items-center gap-1.5">
          {renamingBoard ? (
            <div className="flex items-center gap-1">
              <Input
                value={boardNameDraft}
                onChange={(e) => setBoardNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveBoardName();
                  if (e.key === 'Escape') setRenamingBoard(false);
                }}
                className="h-7 w-44 text-xs bg-parchment"
                autoFocus
              />
              <Button size="sm" onClick={handleSaveBoardName} className="h-7 px-2 text-xs bg-oxblood text-primary-foreground">
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRenamingBoard(false)} className="h-7 px-1.5 text-xs">
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <select
              value={activeBoard.id}
              onChange={(e) => patchNotesData({ activeBoardId: e.target.value })}
              className="h-7 rounded-sm border border-ink/35 bg-parchment px-2 font-display text-xs text-oxblood-deep"
              title="Switch Investigation Board"
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.nodes.length})
                </option>
              ))}
            </select>
          )}

          {otherCharacters.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowTransferBar((v) => !v)}
              className={cn(
                'h-7 px-2 text-xs gap-1 border-ink/30',
                showTransferBar ? 'bg-secondary text-oxblood-deep' : 'bg-parchment text-ink-faded hover:text-ink',
              )}
              title="Copy or move this board to another character"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" /> Send to Character
            </Button>
          )}
        </div>

        {/* Right: Move/Box/Lasso Select, Search / Jump, Zoom, Fit, Minimap */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Select Tool: Move/Pan, Box Select, Lasso Select (usable in Play & Edit Mode) */}
          <div
            className="inline-flex items-center rounded-sm border border-ink/30 bg-parchment p-0.5 text-[0.68rem] font-display"
            title="Select tool: Move/Pan, Box Select, or Lasso Select (Shift+Click toggles individual cards)"
          >
            <button
              type="button"
              onClick={() => setToolMode('pan')}
              className={cn(
                'rounded-sm px-1.5 py-0.5 inline-flex items-center gap-1 transition-colors',
                toolMode === 'pan'
                  ? 'bg-oxblood text-primary-foreground font-semibold'
                  : 'text-ink-faded hover:text-ink',
              )}
              title="Move & Pan (Shift+Click to multi-select)"
            >
              <MousePointer className="h-3 w-3" /> Move
            </button>
            <button
              type="button"
              onClick={() => setToolMode('box')}
              className={cn(
                'rounded-sm px-1.5 py-0.5 inline-flex items-center gap-1 transition-colors',
                toolMode === 'box'
                  ? 'bg-oxblood text-primary-foreground font-semibold'
                  : 'text-ink-faded hover:text-ink',
              )}
              title="Drag a rectangle to select multiple cards"
            >
              <Square className="h-3 w-3" /> Box
            </button>
            <button
              type="button"
              onClick={() => setToolMode('lasso')}
              className={cn(
                'rounded-sm px-1.5 py-0.5 inline-flex items-center gap-1 transition-colors',
                toolMode === 'lasso'
                  ? 'bg-oxblood text-primary-foreground font-semibold'
                  : 'text-ink-faded hover:text-ink',
              )}
              title="Draw a freehand lasso to select multiple cards"
            >
              <PenTool className="h-3 w-3" /> Lasso
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-ink-faded" />
            <Input
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Jump to pin..."
              className="h-7 w-36 sm:w-44 pl-6 pr-2 text-xs bg-parchment"
            />
            {searchFocused && searchMatches.length > 0 && (
              <div className="absolute right-0 top-full mt-1 z-40 w-56 rounded-sm border border-ink/35 bg-parchment-light shadow-lg py-1">
                {searchMatches.map(({ node, info }) => (
                  <button
                    key={node.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      focusNode(node.id);
                      setSearchQuery('');
                      setSearchFocused(false);
                    }}
                    className="w-full px-2.5 py-1.5 text-left hover:bg-secondary/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-display text-ink truncate">{info.title}</span>
                    <span className={cn('rounded-sm border px-1 text-[0.58rem] uppercase shrink-0', info.badgeCls)}>
                      {info.badge}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="inline-flex items-center rounded-sm border border-ink/30 bg-parchment">
            <button
              type="button"
              onClick={() => setViewport((vp) => ({ ...vp, zoom: Math.max(0.15, vp.zoom / 1.2) }))}
              className="p-1 text-ink-faded hover:text-ink"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 text-[0.68rem] font-mono text-ink min-w-[42px] text-center">
              {Math.round(viewport.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setViewport((vp) => ({ ...vp, zoom: Math.min(2.2, vp.zoom * 1.2) }))}
              className="p-1 text-ink-faded hover:text-ink"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={fitAll}
            className="rounded-sm border border-ink/30 bg-parchment px-2 h-7 text-xs text-ink-faded hover:text-ink inline-flex items-center gap-1"
            title="Fit all pins in view"
          >
            <Maximize2 className="h-3 w-3" /> Fit
          </button>

          <button
            type="button"
            onClick={() => setShowMinimap((v) => !v)}
            className={cn(
              'rounded-sm border px-2 h-7 text-xs inline-flex items-center gap-1',
              showMinimap
                ? 'border-oxblood/45 bg-oxblood/10 text-oxblood-deep'
                : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
            )}
            title="Toggle minimap"
          >
            <Compass className="h-3 w-3" /> Map
          </button>

          {isFullscreen && (
            <button
              type="button"
              onClick={() => setSheetEditMode(!sheetEditMode)}
              className={cn(
                'rounded-sm border px-2 h-7 text-xs font-display inline-flex items-center gap-1',
                sheetEditMode
                  ? 'border-oxblood bg-oxblood text-primary-foreground'
                  : 'border-ink/30 bg-parchment text-ink hover:bg-secondary',
              )}
              title="Toggle Edit Mode / Play Mode"
            >
              <Pencil className="h-3 w-3" /> {sheetEditMode ? 'Edit Mode' : 'Play Mode'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className={cn(
              'rounded-sm border px-2 h-7 text-xs font-display inline-flex items-center gap-1',
              isFullscreen
                ? 'border-oxblood bg-oxblood/15 text-oxblood-deep hover:bg-oxblood/25'
                : 'border-ink/30 bg-parchment text-ink-faded hover:text-ink',
            )}
            title={isFullscreen ? 'Exit Full Screen' : 'Open Investigation Board in Full Screen'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" /> Exit Full
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" /> Full Screen
              </>
            )}
          </button>
        </div>
      </div>

      {/* Row 2: Dedicated Edit Mode Toolbar (never shifts Row 1 controls) */}
      {sheetEditMode && (
        <div className="relative z-20 flex flex-wrap items-center gap-1.5 border-b border-ink/20 bg-parchment/90 px-2.5 py-1.5">
          {!renamingBoard && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCreateBoard}
                className="h-7 px-2 text-xs border-ink/30 bg-parchment-light hover:bg-secondary gap-1"
                title="Create a new board"
              >
                <FolderPlus className="h-3.5 w-3.5" /> New Board
              </Button>
              <button
                type="button"
                onClick={() => {
                  setBoardNameDraft(activeBoard.name);
                  setRenamingBoard(true);
                }}
                className="rounded-sm border border-ink/25 bg-parchment-light p-1 text-ink-faded hover:text-oxblood-deep"
                title="Rename board"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {boards.length > 1 && (
                <button
                  type="button"
                  onClick={handleDeleteBoard}
                  className="rounded-sm border border-oxblood/35 bg-parchment-light p-1 text-oxblood-deep hover:bg-oxblood/10"
                  title="Delete current board"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <div className="h-4 w-px bg-ink/20 mx-0.5" />
            </>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setShowPinTray((v) => {
                const next = !v;
                if (next) {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(null);
                  setSelectedZoneId(null);
                  setMassEditEdgeIds(null);
                }
                return next;
              });
            }}
            className={cn(
              'h-7 px-2 text-xs gap-1 font-display',
              showPinTray
                ? 'bg-oxblood text-primary-foreground'
                : 'bg-parchment-light border border-oxblood/45 text-oxblood-deep hover:bg-oxblood/10',
            )}
          >
            <Pin className="h-3.5 w-3.5" /> Pin / Create
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSketchModal({})}
            className="h-7 px-2 text-xs gap-1 border-ink/30 bg-parchment-light text-ink-faded hover:text-oxblood-deep"
            title="Open Drawing Pad to sketch a new picture and pin it to the board"
          >
            <PenTool className="h-3.5 w-3.5" /> Draw
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowMapConfig((v) => !v)}
            className={cn(
              'h-7 px-2 text-xs gap-1 border-ink/30',
              showMapConfig ? 'bg-secondary text-oxblood-deep' : 'bg-parchment-light text-ink-faded hover:text-ink',
            )}
            title="Optional background map image"
          >
            <MapIcon className="h-3.5 w-3.5" /> Map BG
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className="h-7 px-2 text-xs gap-1 border-ink/30 bg-parchment-light text-ink-faded hover:text-ink disabled:opacity-40"
            title="Undo last board change (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </Button>
        </div>
      )}

      {/* Optional Map Background Bar (Edit Mode) */}
      {sheetEditMode && showMapConfig && (
        <div className="relative z-20 flex flex-wrap items-center gap-3 border-b border-ink/20 bg-parchment px-3 py-1.5 text-xs">
          <label className="flex items-center gap-1.5">
            <span className="font-display text-oxblood-deep">Background Map:</span>
            <select
              value={activeBoard.backgroundImageId ?? ''}
              onChange={(e) =>
                updateActiveBoard((b) => ({
                  ...b,
                  backgroundImageId: e.target.value || undefined,
                }))
              }
              className="h-7 rounded-sm border border-ink/35 bg-parchment-light px-2 text-xs"
            >
              <option value="">Blank Parchment (Default)</option>
              {images.map((img) => (
                <option key={img.id} value={img.id}>
                  {img.title || 'Untitled Picture'}
                </option>
              ))}
            </select>
          </label>
          {activeBoard.backgroundImageId && (
            <>
              <label className="flex items-center gap-1.5 text-ink-faded">
                <span>Opacity</span>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={activeBoard.backgroundOpacity ?? 0.55}
                  onChange={(e) =>
                    updateActiveBoard((b) => ({
                      ...b,
                      backgroundOpacity: parseFloat(e.target.value),
                    }))
                  }
                  className="w-20 accent-oxblood"
                />
              </label>
              <label className="flex items-center gap-1.5 text-ink-faded">
                <span>Scale</span>
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.1}
                  value={activeBoard.backgroundScale ?? 1}
                  onChange={(e) =>
                    updateActiveBoard((b) => ({
                      ...b,
                      backgroundScale: parseFloat(e.target.value),
                    }))
                  }
                  className="w-20 accent-oxblood"
                />
              </label>
            </>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => mapFileInputRef.current?.click()}
            className="h-7 px-2 text-xs border-ink/30 bg-parchment-light hover:bg-secondary gap-1"
          >
            <Upload className="h-3 w-3" /> Upload Map
          </Button>
          <input
            ref={mapFileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                void addPictureFromBlob(f, f.name.replace(/\.[^.]+$/, ''), { setAsMapBg: true });
              }
              e.target.value = '';
            }}
          />
          <span className="text-[0.66rem] italic text-ink-faded">
            Or pick any picture you&apos;ve uploaded or pasted.
          </span>
        </div>
      )}

      {/* Transfer Board to Another Character Bar */}
      {showTransferBar && otherCharacters.length > 0 && (
        <div className="relative z-20 flex flex-wrap items-center gap-2 border-b border-ink/20 bg-parchment px-3 py-1.5 text-xs">
          <span className="font-display text-oxblood-deep">Send "{activeBoard.name}" to:</span>
          <select
            value={transferTargetId || otherCharacters[0]?.id || ''}
            onChange={(e) => setTransferTargetId(e.target.value)}
            className="h-7 rounded-sm border border-ink/35 bg-parchment-light px-2 text-xs"
          >
            {otherCharacters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.name} (Lv {ch.level})
              </option>
            ))}
          </select>
          <Button
            type="button"
            size="sm"
            onClick={() => handleTransferBoard('copy')}
            className="h-7 px-2.5 text-xs bg-forest text-primary-foreground hover:bg-forest/85 font-display"
          >
            Copy Board
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleTransferBoard('move')}
            className="h-7 px-2.5 text-xs border-oxblood/50 text-oxblood-deep hover:bg-oxblood/10 font-display"
          >
            Move Board
          </Button>
          <span className="text-[0.66rem] italic text-ink-faded">
            Synced People, Orgs &amp; Pictures on this board are copied along automatically.
          </span>
          <button
            type="button"
            onClick={() => setShowTransferBar(false)}
            className="ml-auto text-ink-faded hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Connecting Banner (single or mass) */}
      {(connectingFromId || connectingFromIds) && (
        <div className="relative z-20 flex items-center justify-between gap-2 bg-oxblood px-3 py-1 text-xs text-primary-foreground">
          <span>
            {connectingFromIds ? (
              <>
                <strong>Mass connecting {connectingFromIds.length} cards</strong> — click any target card, member, or zone (or <strong>Shift+Click</strong> anywhere to drop a pin · Esc to cancel).
              </>
            ) : (
              <>
                <strong>Drawing connection from "{resolveEndpointTitle(connectingFromId!)}"</strong> — click any card, member, or zone (or <strong>Shift+Click</strong> anywhere to drop a pin · Esc to cancel).
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              setConnectingFromId(null);
              setConnectingFromIds(null);
            }}
            className="rounded border border-primary-foreground/40 px-2 py-0.5 text-[0.68rem] hover:bg-primary-foreground/15"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Main Canvas + Side Drawers */}
      <div
        className={cn(
          'relative flex flex-1 overflow-hidden',
          isFullscreen ? 'min-h-0' : 'min-h-[620px] h-[72vh]',
        )}
      >
        {/* Left Pin / Create Floating Overlay Drawer (Edit Mode) */}
        {sheetEditMode && showPinTray && (
          <aside className="absolute left-0 top-0 bottom-0 z-30 w-64 max-w-[85vw] border-r border-ink/30 bg-parchment-light/95 shadow-xl flex flex-col overflow-hidden">
            <div className="p-2 border-b border-ink/15 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs text-oxblood-deep">Pin or Create Cards</span>
                <button
                  type="button"
                  onClick={() => setShowPinTray(false)}
                  className="text-ink-faded hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setCreatingCustom('custom')}
                  className="rounded-sm border border-amber-700/40 bg-gold/15 px-1.5 py-1 text-[0.65rem] font-display text-ink hover:bg-gold/25 flex items-center justify-center gap-1"
                >
                  <StickyNote className="h-3 w-3" /> Board Card
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingCustom('group')}
                  className="rounded-sm border border-oxblood/45 bg-oxblood/10 px-1.5 py-1 text-[0.65rem] font-display text-oxblood-deep hover:bg-oxblood/20 flex items-center justify-center gap-1"
                >
                  <Layers className="h-3 w-3" /> Group Stack
                </button>
                <button
                  type="button"
                  onClick={() => createZoneAtCenter()}
                  className="col-span-2 rounded-sm border border-forest/50 bg-forest/12 px-1.5 py-1 text-[0.65rem] font-display text-forest hover:bg-forest/20 flex items-center justify-center gap-1"
                  title="Add a resizable spatial backdrop region (e.g. City, District, Tavern) beneath cards & groups"
                >
                  <MapIcon className="h-3 w-3" /> + Place / Spatial Zone
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingCustom('person')}
                  className="rounded-sm border border-ink/30 bg-parchment px-1.5 py-1 text-[0.65rem] font-display text-ink hover:bg-secondary flex items-center justify-center gap-1"
                >
                  <Users className="h-3 w-3" /> + Person
                </button>
                <button
                  type="button"
                  onClick={() => setCreatingCustom('org')}
                  className="rounded-sm border border-ink/30 bg-parchment px-1.5 py-1 text-[0.65rem] font-display text-ink hover:bg-secondary flex items-center justify-center gap-1"
                >
                  <Plus className="h-3 w-3" /> + Org/Place
                </button>
                <button
                  type="button"
                  onClick={() => picFileInputRef.current?.click()}
                  className="rounded-sm border border-ink/30 bg-parchment px-1.5 py-1 text-[0.65rem] font-display text-ink hover:bg-secondary flex items-center justify-center gap-1"
                  title="Upload picture(s) to pin on the board (you can also Ctrl+V paste or drop image files onto the board!)"
                >
                  <Upload className="h-3 w-3" /> + Picture
                </button>
                <button
                  type="button"
                  onClick={() => setSketchModal({})}
                  className="rounded-sm border border-ink/30 bg-parchment px-1.5 py-1 text-[0.65rem] font-display text-ink hover:bg-secondary flex items-center justify-center gap-1"
                  title="Open Drawing Pad to draw a picture and pin it"
                >
                  <PenTool className="h-3 w-3" /> + Draw
                </button>
                <input
                  ref={picFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files) {
                      Array.from(files).forEach((f) => {
                        void addPictureFromBlob(f, f.name.replace(/\.[^.]+$/, ''));
                      });
                    }
                    e.target.value = '';
                  }}
                />
              </div>
              {creatingCustom && (
                <div className="rounded-sm border border-oxblood/35 bg-parchment p-2 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[0.68rem] uppercase text-oxblood-deep">
                      New{' '}
                      {creatingCustom === 'custom'
                        ? 'Board-Only Card'
                        : creatingCustom === 'group'
                        ? 'Group Stack'
                        : creatingCustom === 'person'
                        ? 'Synced Person'
                        : 'Synced Org / Place'}
                    </span>
                    <button type="button" onClick={() => setCreatingCustom(null)} className="text-ink-faded hover:text-ink">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <Input
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Title / Name"
                    className="h-7 text-xs bg-parchment-light"
                    autoFocus
                  />
                  {creatingCustom === 'org' ? (
                    <select
                      value={draftOrgKind}
                      onChange={(e) => setDraftOrgKind(e.target.value as NoteOrgItemEntry['kind'])}
                      className="h-7 w-full rounded-sm border border-ink/35 bg-parchment-light px-1.5 text-xs"
                    >
                      {ORG_KINDS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      value={draftSubtitle}
                      onChange={(e) => setDraftSubtitle(e.target.value)}
                      placeholder={creatingCustom === 'person' ? 'Role / Title (optional)' : 'Short subtitle (optional)'}
                      className="h-7 text-xs bg-parchment-light"
                    />
                  )}
                  <textarea
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Notes / details (optional)"
                    rows={2}
                    className="w-full rounded-sm border border-ink/30 bg-parchment-light px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-oxblood"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateCard}
                    disabled={!draftTitle.trim()}
                    className="h-7 w-full bg-oxblood text-primary-foreground font-display text-xs"
                  >
                    Add to Board
                  </Button>
                </div>
              )}
              <Input
                value={trayFilter}
                onChange={(e) => setTrayFilter(e.target.value)}
                placeholder="Filter existing notes..."
                className="h-7 text-xs bg-parchment"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-3 text-xs">
              {/* People */}
              <div>
                <div className="text-[0.62rem] font-display uppercase tracking-wider text-oxblood-deep mb-1">
                  People ({people.length})
                </div>
                {people.length === 0 ? (
                  <p className="text-[0.68rem] italic text-ink-faded">No people yet.</p>
                ) : (
                  <div className="space-y-1">
                    {people
                      .filter((p) => !trayQ || p.name.toLowerCase().includes(trayQ))
                      .map((p) => {
                        const pinned = pinnedRefSet.has(`person:${p.id}`);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                'application/x-codex-pin',
                                JSON.stringify({ kind: 'person', refId: p.id }),
                              );
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => pinExisting('person', p.id)}
                            title="Drag onto canvas to place, or click to pin/jump"
                            className={cn(
                              'w-full rounded-sm border px-2 py-1 text-left flex items-center justify-between gap-1.5 transition-colors cursor-grab active:cursor-grabbing',
                              pinned
                                ? 'border-forest/35 bg-forest/10 text-forest'
                                : 'border-ink/20 bg-parchment hover:border-oxblood/45',
                            )}
                          >
                            <span className="flex items-center gap-1 min-w-0">
                              <GripVertical className="h-3 w-3 shrink-0 opacity-50" />
                              <span className="truncate font-display text-[0.72rem]">{p.name}</span>
                            </span>
                            <span className="text-[0.6rem] shrink-0">{pinned ? 'Jump' : '+ Pin'}</span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Orgs / Places / Items / Quests */}
              <div>
                <div className="text-[0.62rem] font-display uppercase tracking-wider text-oxblood-deep mb-1">
                  Orgs, Places &amp; Stuff ({orgsAndStuff.length})
                </div>
                {orgsAndStuff.length === 0 ? (
                  <p className="text-[0.68rem] italic text-ink-faded">No entries yet.</p>
                ) : (
                  <div className="space-y-1">
                    {orgsAndStuff
                      .filter((o) => !trayQ || o.name.toLowerCase().includes(trayQ))
                      .map((o) => {
                        const pinned = pinnedRefSet.has(`org:${o.id}`);
                        return (
                          <button
                            key={o.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                'application/x-codex-pin',
                                JSON.stringify({ kind: 'org', refId: o.id }),
                              );
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => pinExisting('org', o.id)}
                            title="Drag onto canvas to place, or click to pin/jump"
                            className={cn(
                              'w-full rounded-sm border px-2 py-1 text-left flex items-center justify-between gap-1.5 transition-colors cursor-grab active:cursor-grabbing',
                              pinned
                                ? 'border-forest/35 bg-forest/10 text-forest'
                                : 'border-ink/20 bg-parchment hover:border-oxblood/45',
                            )}
                          >
                            <span className="flex items-center gap-1 min-w-0">
                              <GripVertical className="h-3 w-3 shrink-0 opacity-50" />
                              <span className="truncate font-display text-[0.72rem]">{o.name}</span>
                            </span>
                            <span className="text-[0.6rem] shrink-0">{pinned ? 'Jump' : '+ Pin'}</span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Pictures */}
              {images.length > 0 && (
                <div>
                  <div className="text-[0.62rem] font-display uppercase tracking-wider text-oxblood-deep mb-1">
                    Pictures ({images.length})
                  </div>
                  <div className="space-y-1">
                    {images
                      .filter((i) => !trayQ || (i.title ?? 'picture').toLowerCase().includes(trayQ))
                      .map((img) => {
                        const pinned = pinnedRefSet.has(`image:${img.id}`);
                        return (
                          <button
                            key={img.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                'application/x-codex-pin',
                                JSON.stringify({ kind: 'image', refId: img.id }),
                              );
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => pinExisting('image', img.id)}
                            title="Drag onto canvas to place, or click to pin/jump"
                            className={cn(
                              'w-full rounded-sm border px-2 py-1 text-left flex items-center justify-between gap-1.5 transition-colors cursor-grab active:cursor-grabbing',
                              pinned
                                ? 'border-forest/35 bg-forest/10 text-forest'
                                : 'border-ink/20 bg-parchment hover:border-oxblood/45',
                            )}
                          >
                            <span className="truncate font-display text-[0.72rem] flex items-center gap-1">
                              <GripVertical className="h-3 w-3 shrink-0 opacity-50" />
                              <ImageIcon className="h-3 w-3 shrink-0" />
                              {img.title || 'Picture'}
                            </span>
                            <span className="text-[0.6rem] shrink-0">{pinned ? 'Jump' : '+ Pin'}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Unbounded Pan & Zoom Canvas */}
        <div
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onDragOver={handleCanvasDragOver}
          onDrop={handleCanvasDrop}
          className={cn(
            'relative flex-1 overflow-hidden select-none touch-none bg-parchment',
            connectingFromId || toolMode === 'box' || toolMode === 'lasso'
              ? 'cursor-crosshair'
              : panDragRef.current
              ? 'cursor-grabbing'
              : 'cursor-grab',
          )}
          style={{
            backgroundImage: 'radial-gradient(rgba(42, 31, 22, 0.14) 1px, transparent 1px)',
            backgroundSize: `${Math.max(12, 24 * viewport.zoom)}px ${Math.max(12, 24 * viewport.zoom)}px`,
            backgroundPosition: `${viewport.x}px ${viewport.y}px`,
          }}
        >
          {/* World-space transformed container */}
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
            }}
          >
            {/* Optional Background Map Image (blank by default) */}
            {bgImage && (
              <img
                src={bgImage.dataUrl}
                alt={bgImage.title || 'Board map'}
                draggable={false}
                className="pointer-events-none select-none max-w-none rounded shadow-sm"
                style={{
                  opacity: activeBoard.backgroundOpacity ?? 0.55,
                  transform: `scale(${activeBoard.backgroundScale ?? 1})`,
                  transformOrigin: 'top left',
                }}
              />
            )}

            {/* Spatial Zones / Place Regions (rendered beneath all cards & red strings) */}
            {visibleZones.map((zone) => {
              const rect = getZoneRect(zone);
              const zc = ZONE_COLORS[zone.color ?? 'forest'] ?? ZONE_COLORS.forest;
              const syncedPlace = zone.refOrgId
                ? orgsAndStuff.find((o) => o.id === zone.refOrgId)
                : undefined;
              const zTitle = syncedPlace?.name || zone.title || 'Untitled Zone';
              const isSelectedZone = selectedZoneId === zone.id;
              const insideCount = getNodesInsideZone(zone).length;

              return (
                <div
                  key={zone.id}
                  style={{
                    left: rect.x,
                    top: rect.y,
                    width: rect.width,
                    height: rect.height,
                    backgroundColor: zc.fill,
                    borderColor: isSelectedZone ? '#8b2635' : zc.border,
                  }}
                  className={cn(
                    'pointer-events-none absolute z-0 rounded-md border-2 border-dashed transition-shadow',
                    isSelectedZone && 'ring-2 ring-oxblood/40 shadow-md',
                    zone.hidden && 'opacity-50',
                    zone.old && 'opacity-70',
                  )}
                >
                  {/* Draggable / Selectable / Connectable Zone Header Tab */}
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (connectingFromId || connectingFromIds) {
                        justFinishedConnectRef.current = true;
                        finishConnection(zone.id);
                        return;
                      }
                      if (sheetEditMode) startZoneDrag(e, zone, 'move');
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (justFinishedConnectRef.current) {
                        justFinishedConnectRef.current = false;
                        return;
                      }
                      if (connectingFromId || connectingFromIds) {
                        finishConnection(zone.id);
                        return;
                      }
                      setSelectedNodeId(null);
                      setSelectedEdgeId(null);
                      setMassEditEdgeIds(null);
                      setSelectedZoneId(zone.id);
                    }}
                    style={{
                      backgroundColor: zc.headerBg,
                      color: zc.headerText,
                    }}
                    title={
                      connectingFromId || connectingFromIds
                        ? `Click to connect string to "${zTitle}"`
                        : sheetEditMode
                        ? 'Click to inspect · Drag header to move zone + sub-zones & cards inside (Alt+drag moves frame only)'
                        : 'Click to inspect zone'
                    }
                    className={cn(
                      'relative z-10 pointer-events-auto inline-flex items-center gap-1.5 rounded-tl-[4px] rounded-br-md px-2.5 py-1 shadow-sm max-w-full',
                      connectingFromId || connectingFromIds
                        ? 'cursor-crosshair ring-2 ring-gold'
                        : sheetEditMode
                        ? 'cursor-grab active:cursor-grabbing'
                        : 'cursor-pointer',
                    )}
                  >
                    <MapIcon className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span className="font-display text-xs font-bold uppercase tracking-wider truncate">
                      {zTitle}
                    </span>
                    {zone.subtitle && (
                      <span className="text-[0.62rem] opacity-80 truncate">
                        · {zone.subtitle}
                      </span>
                    )}
                    <span className="rounded-sm bg-black/20 px-1.5 py-0.2 text-[0.58rem] font-mono shrink-0">
                      {insideCount}
                    </span>
                    {sheetEditMode && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => startConnection(e, zone.id)}
                        className="rounded p-0.5 text-gold hover:bg-white/15 shrink-0"
                        title={`Connect a string from "${zTitle}"`}
                      >
                        <Link2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {/* All-Edge & Corner Resize Handles (Edit Mode) */}
                  {sheetEditMode && (
                    <>
                      {/* Top, Bottom, Left, Right edge strips */}
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 'n')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag top edge to resize"
                        className="pointer-events-auto absolute -top-1.5 left-3 right-3 h-3 cursor-ns-resize"
                      />
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 's')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag bottom edge to resize"
                        className="pointer-events-auto absolute -bottom-1.5 left-3 right-3 h-3 cursor-ns-resize"
                      />
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 'w')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag left edge to resize"
                        className="pointer-events-auto absolute top-3 bottom-3 -left-1.5 w-3 cursor-ew-resize"
                      />
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 'e')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag right edge to resize"
                        className="pointer-events-auto absolute top-3 bottom-3 -right-1.5 w-3 cursor-ew-resize"
                      />
                      {/* 4 Corner handles */}
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 'nw')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag top-left corner to resize"
                        className="pointer-events-auto absolute -top-1.5 -left-1.5 h-3.5 w-3.5 cursor-nwse-resize"
                      />
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 'ne')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag top-right corner to resize"
                        className="pointer-events-auto absolute -top-1.5 -right-1.5 h-3.5 w-3.5 cursor-nesw-resize"
                      />
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 'sw')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag bottom-left corner to resize"
                        className="pointer-events-auto absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 cursor-nesw-resize"
                      />
                      <div
                        onPointerDown={(e) => startZoneDrag(e, zone, 'resize', 'se')}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag bottom-right corner to resize"
                        className="pointer-events-auto absolute -bottom-1 -right-1 h-5 w-5 cursor-nwse-resize flex items-end justify-end p-1 text-ink/50 hover:text-oxblood-deep"
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" className="opacity-75">
                          <path d="M9 1L1 9M9 5L5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            {/* Top-Level Cards, Group Stacks & Card Decks */}
            {visibleTopLevelNodes.map((node) => {
              const pos = getNodePos(node);
              const isSelected = selectedNodeId === node.id;
              const isMultiSelected = selectedNodeIds.has(node.id);
              const isPulsing = pulseNodeId === node.id;

              // Render Card Deck (takes 1 card's footprint, two stacked vanity rectangles above, scroll wheel cycles)
              if (node.isDeck) {
                const deckCards = (node.deckCardIds ?? [])
                  .map((cid) => nodeMap.get(cid))
                  .filter((cnNode): cnNode is InvestigationBoardNode => Boolean(cnNode));
                const activeIdx =
                  deckCards.length > 0
                    ? ((node.deckActiveIndex ?? 0) % deckCards.length + deckCards.length) %
                      deckCards.length
                    : 0;
                const activeCard = deckCards[activeIdx];
                const activeInfo = activeCard ? resolveNode(activeCard) : resolveNode(node);
                const isDeckDropTarget = hoverDeckId === node.id;

                return (
                  <div
                    key={node.id}
                    data-deck-id={deckCards.length > 1 ? node.id : undefined}
                    onPointerDown={(e) => handleNodePointerDown(e, node)}
                    onClick={(e) => handleNodeClick(e, node.id)}
                    style={{
                      left: pos.x,
                      top: pos.y,
                      width: CARD_W,
                    }}
                    title="Scroll mouse wheel over deck to flip through cards"
                    className={cn(
                      'absolute rounded-sm border-2 bg-parchment-light shadow-md transition-shadow',
                      isDeckDropTarget
                        ? 'border-gold ring-2 ring-gold bg-gold/10 z-20'
                        : isSelected || isMultiSelected
                        ? 'border-oxblood ring-2 ring-oxblood/50 z-20'
                        : node.old
                        ? 'border-royal/75 hover:border-royal z-10'
                        : 'border-ink/70 hover:border-oxblood/80 z-10',
                      node.hidden && 'opacity-55 border-dashed',
                      node.old && 'opacity-80',
                      isPulsing && 'ring-4 ring-gold animate-pulse',
                      'cursor-grab active:cursor-grabbing',
                    )}
                  >
                    {/* Two vanity stacked rectangles above to look like a physical deck */}
                    <div className="pointer-events-none absolute -top-[10px] left-3 right-3 h-[5px] rounded-t-[2px] border border-b-0 border-ink/50 bg-parchment shadow-sm" />
                    <div className="pointer-events-none absolute -top-[5px] left-1.5 right-1.5 h-[5px] rounded-t-[2px] border border-b-0 border-ink/60 bg-parchment-light shadow-sm" />

                    {/* Pushpin at top center (blue when Old/Resolved, oxblood otherwise) */}
                    <div
                      className={cn(
                        'absolute -top-3.5 left-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-parchment-light shadow-sm z-20',
                        node.old ? 'bg-royal' : 'bg-oxblood',
                      )}
                      title="Deck Pin"
                    />

                    {/* Deck Strip: Counter + Cycle Arrows + Edit Controls */}
                    <div className="bg-oxblood-deep text-parchment px-1.5 py-0.5 flex items-center justify-between gap-1 text-[0.6rem] font-display rounded-t-[2px]">
                      <div className="flex items-center gap-0.5 min-w-0">
                        <Layers className="h-3 w-3 text-gold shrink-0" />
                        <span className="truncate uppercase tracking-wider">
                          {node.title || 'Deck'}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            cycleDeck(node.id, -1);
                          }}
                          className="rounded p-0.5 hover:bg-parchment/15"
                          title="Previous card in deck"
                        >
                          <ChevronLeft className="h-3 w-3" />
                        </button>
                        <span className="font-mono text-[0.62rem] px-0.5">
                          {deckCards.length > 0 ? `${activeIdx + 1}/${deckCards.length}` : '0/0'}
                        </span>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            cycleDeck(node.id, 1);
                          }}
                          className="rounded p-0.5 hover:bg-parchment/15"
                          title="Next card in deck"
                        >
                          <ChevronRight className="h-3 w-3" />
                        </button>
                        {sheetEditMode && (
                          <>
                            <button
                              type="button"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                if (connectingFromId || connectingFromIds) {
                                  justFinishedConnectRef.current = true;
                                  finishConnection(node.id);
                                }
                              }}
                              onClick={(e) => {
                                if (connectingFromId || connectingFromIds) return;
                                startConnection(e, node.id);
                              }}
                              className="rounded p-0.5 text-gold hover:bg-parchment/15"
                              title="Connect from/to the whole Deck"
                            >
                              <Link2 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                undeckNode(node.id);
                              }}
                              className="rounded p-0.5 text-gold hover:bg-parchment/15"
                              title="Undeck: restore all cards in their original pattern here"
                            >
                              <Unlink className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleNodeHidden(node.id);
                              }}
                              className="rounded p-0.5 text-parchment/80 hover:text-gold hover:bg-parchment/15"
                              title={node.hidden ? 'Unhide deck' : 'Hide deck'}
                            >
                              {node.hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Active Card Header */}
                    <div className="bg-ink text-parchment px-2 py-1.5 flex items-start justify-between gap-1">
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-xs font-semibold uppercase tracking-wide leading-tight truncate" title={activeInfo.title}>
                          {activeInfo.title}
                        </div>
                        {activeInfo.subtitle && (
                          <div className="text-[0.6rem] text-parchment/75 truncate mt-0.5">
                            {activeInfo.subtitle}
                          </div>
                        )}
                      </div>
                      {sheetEditMode && activeCard && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => startConnection(e, activeCard.id)}
                          className="rounded p-0.5 text-gold hover:bg-parchment/15 shrink-0"
                          title={`Connect from "${activeInfo.title}" (this card inside the deck)`}
                        >
                          <Link2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {/* Active Card Body */}
                    <div className="p-2 space-y-1.5">
                      {activeInfo.imageUrl && (
                        <img
                          src={activeInfo.imageUrl}
                          alt={activeInfo.title}
                          draggable={false}
                          className="w-full max-h-24 object-cover rounded-sm border border-ink/20"
                        />
                      )}
                      <div className="flex items-center justify-between gap-1">
                        <span className={cn('rounded-sm border px-1.5 py-0.2 text-[0.58rem] uppercase font-display', activeInfo.badgeCls)}>
                          {activeInfo.badge}
                        </span>
                        <span className="text-[0.58rem] italic text-ink-faded">
                          Scroll to flip
                        </span>
                      </div>
                      {activeCard?.isGroup && (activeCard.memberIds?.length ?? 0) > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {(activeCard.memberIds ?? []).slice(0, 6).map((mid) => {
                            const mn = nodeMap.get(mid);
                            if (!mn) return null;
                            return (
                              <span
                                key={mid}
                                className="rounded-sm border border-ink/25 bg-parchment px-1 py-0.2 text-[0.58rem] font-display text-ink truncate max-w-[88px]"
                              >
                                {resolveNode(mn).title}
                              </span>
                            );
                          })}
                          {(activeCard.memberIds?.length ?? 0) > 6 && (
                            <span className="text-[0.58rem] italic text-ink-faded">
                              +{(activeCard.memberIds?.length ?? 0) - 6} more
                            </span>
                          )}
                        </div>
                      )}
                      {activeInfo.notes && (
                        <p
                          className={cn(
                            'text-[0.68rem] text-ink-faded leading-snug whitespace-pre-wrap',
                            !isSelected && 'line-clamp-3',
                          )}
                        >
                          {activeInfo.notes}
                        </p>
                      )}
                      {isDeckDropTarget && (
                        <div className="rounded-sm border border-dashed border-oxblood bg-oxblood/10 py-1 text-center text-[0.62rem] font-display text-oxblood-deep">
                          Drop to add to deck
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              const info = resolveNode(node);

              // Render Compact Cork Pin (tactile cork peg + optional label above, no full card body)
              if (node.isPin) {
                const tackColor = node.old
                  ? '#254e7a'
                  : EDGE_COLORS[node.color ?? 'oxblood']?.dot ?? '#8b2635';
                const pinLabel = node.title?.trim();
                return (
                  <div
                    key={node.id}
                    onPointerDown={(e) => handleNodePointerDown(e, node)}
                    onClick={(e) => handleNodeClick(e, node.id)}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId((cur) => (cur === node.id ? null : cur))}
                    style={{ left: pos.x, top: pos.y }}
                    className={cn(
                      'group absolute -translate-x-1/2 -translate-y-1/2 select-none',
                      isSelected || isMultiSelected ? 'z-30' : 'z-20',
                      node.hidden && 'opacity-50',
                      node.old && 'opacity-75',
                      connectingFromId || connectingFromIds
                        ? 'cursor-crosshair'
                        : 'cursor-grab active:cursor-grabbing',
                    )}
                    title={pinLabel || 'Cork Pin (click to name or connect)'}
                  >
                    {/* Floating label ABOVE the cork (absolute so string anchor stays dead-center on the cork) */}
                    {pinLabel && (
                      <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 rounded-sm bg-ink/90 px-1.5 py-0.5 font-display text-[0.65rem] font-semibold text-parchment shadow-sm whitespace-nowrap max-w-[170px] truncate">
                        {pinLabel}
                      </div>
                    )}

                    <div className="relative flex items-center justify-center">
                      <div
                        className={cn(
                          'h-7 w-7 transition-transform relative drop-shadow-[0_2px_2px_rgba(42,31,22,0.45)]',
                          isSelected || isMultiSelected
                            ? 'scale-125 ring-2 ring-gold rounded-full'
                            : 'group-hover:scale-110',
                          isPulsing && 'ring-4 ring-gold rounded-full animate-pulse',
                        )}
                      >
                        <svg viewBox="0 0 28 28" className="h-full w-full block overflow-visible">
                          {/* Soft cast shadow on the board */}
                          <ellipse cx="16.5" cy="15.8" rx="4.2" ry="1.8" transform="rotate(-18 16.5 15.8)" fill="#2a1f16" opacity="0.28" />

                          {/* Pinhole & metallic needle entering exact center (14,14) */}
                          <circle cx="14" cy="14" r="1.4" fill="#2a1f16" opacity="0.65" />
                          <line x1="14" y1="14" x2="18.2" y2="8.8" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                          <line x1="14" y1="14" x2="18.2" y2="8.8" stroke="#475569" strokeWidth="0.7" strokeLinecap="round" />

                          {/* Angled 3D pushpin collar, barrel & domed head */}
                          <g transform="translate(19.6, 7.2) rotate(38)">
                            {/* Lower flange */}
                            <ellipse cx="0" cy="2.1" rx="4.8" ry="2" fill={tackColor} stroke="#f7f1e3" strokeWidth="0.8" />
                            {/* Narrow waist / grip */}
                            <rect x="-2.4" y="-2.4" width="4.8" height="4.4" rx="1.1" fill={tackColor} />
                            {/* Top domed head */}
                            <ellipse cx="0" cy="-2.6" rx="5.5" ry="2.5" fill={tackColor} stroke="#f7f1e3" strokeWidth="0.95" />
                            {/* Specular highlight */}
                            <ellipse cx="-1.5" cy="-3.2" rx="1.9" ry="0.8" fill="#ffffff" opacity="0.58" />
                          </g>
                        </svg>
                      </div>
                      {sheetEditMode && !connectingFromId && !connectingFromIds && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => startConnection(e, node.id)}
                          className={cn(
                            'absolute -right-6 top-1/2 -translate-y-1/2 rounded-full border border-ink/30 bg-parchment-light p-0.5 text-oxblood-deep shadow-sm hover:bg-oxblood hover:text-primary-foreground transition-opacity',
                            isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                          )}
                          title="Connect string from this cork pin"
                        >
                          <Link2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              const isDropTarget = hoverGroupId === node.id;
              const members = node.isGroup
                ? (node.memberIds ?? [])
                    .map((mid) => nodeMap.get(mid))
                    .filter((m): m is InvestigationBoardNode => Boolean(m))
                : [];

              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onClick={(e) => handleNodeClick(e, node.id)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId((cur) => (cur === node.id ? null : cur))}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    width: CARD_W,
                  }}
                  className={cn(
                    'absolute rounded-sm border-2 bg-parchment-light shadow-md transition-shadow',
                    isSelected || isMultiSelected
                      ? 'border-oxblood ring-2 ring-oxblood/50 z-20'
                      : isDropTarget
                      ? 'border-gold ring-2 ring-gold bg-gold/10 z-20'
                      : node.old
                      ? 'border-royal/75 hover:border-royal z-10'
                      : 'border-ink/60 hover:border-oxblood/80 z-10',
                    node.hidden && 'opacity-55 border-dashed',
                    node.old && 'opacity-80',
                    isPulsing && 'ring-4 ring-gold animate-pulse',
                    'cursor-grab active:cursor-grabbing',
                  )}
                >
                  {/* Pushpin at top center (blue when Old/Resolved, oxblood otherwise) */}
                  <div
                    className={cn(
                      'absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-parchment-light shadow-sm z-20',
                      node.old ? 'bg-royal' : 'bg-oxblood',
                    )}
                    title="Pin"
                  />

                  {/* Dark Ink Title Banner (inspired by screenshot) */}
                  <div className="bg-ink text-parchment px-2 pt-2 pb-1.5 rounded-t-[2px]">
                    <div className="flex items-start justify-between gap-1">
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-xs font-semibold uppercase tracking-wide leading-tight truncate" title={info.title}>
                          {info.title}
                        </div>
                        {info.subtitle && (
                          <div className="text-[0.6rem] text-parchment/75 truncate mt-0.5">
                            {info.subtitle}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {node.isGroup && (
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                updateActiveBoard((b) => ({
                                  ...b,
                                  nodes: b.nodes.map((n) =>
                                    n.id === node.id ? { ...n, collapsed: !n.collapsed } : n,
                                  ),
                                }));
                              }}
                              className="rounded p-0.5 text-parchment/80 hover:text-gold"
                              title={node.collapsed ? 'Expand stack' : 'Collapse stack'}
                            >
                              {node.collapsed ? (
                                <ChevronRight className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                            </button>
                        )}
                        {sheetEditMode && (
                          <>
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => startConnection(e, node.id)}
                              className="rounded p-0.5 text-gold hover:bg-parchment/15"
                              title="Connect this card to another"
                            >
                              <Link2 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleNodeHidden(node.id);
                              }}
                              className="rounded p-0.5 text-parchment/75 hover:text-gold hover:bg-parchment/15"
                              title={node.hidden ? 'Unhide this card' : 'Hide this card (and its strings/members)'}
                            >
                              {node.hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Body (non-group or group summary) */}
                  {!node.isGroup ? (
                    <div className="p-2 space-y-1.5">
                      {info.imageUrl && (
                        <img
                          src={info.imageUrl}
                          alt={info.title}
                          draggable={false}
                          className="w-full max-h-28 object-cover rounded-sm border border-ink/20"
                        />
                      )}
                      <div className="flex items-center justify-between gap-1">
                        <span className={cn('rounded-sm border px-1.5 py-0.2 text-[0.58rem] uppercase font-display', info.badgeCls)}>
                          {info.badge}
                        </span>
                        {info.missing && (
                          <span className="text-[0.58rem] italic text-oxblood-deep">Deleted</span>
                        )}
                      </div>
                      {info.notes && (
                        <p
                          className={cn(
                            'text-[0.68rem] text-ink-faded leading-snug whitespace-pre-wrap',
                            !isSelected && 'line-clamp-3',
                          )}
                        >
                          {info.notes}
                        </p>
                      )}
                    </div>
                  ) : (
                    /* Group Stack Members */
                    <div
                      className="px-1.5 bg-parchment/90 rounded-b-[2px]"
                      style={{
                        paddingTop: STACK_PAD_TOP,
                        paddingBottom: STACK_PAD_BOTTOM,
                      }}
                    >
                      {node.collapsed ? (
                        <div className="text-center text-[0.65rem] italic text-ink-faded py-1">
                          {members.length} stacked {members.length === 1 ? 'member' : 'members'} (collapsed)
                        </div>
                      ) : members.length === 0 ? (
                        info.notes?.trim() || info.imageUrl ? (
                          <div className="space-y-1.5 px-0.5 py-0.5">
                            {info.imageUrl && (
                              <img
                                src={info.imageUrl}
                                alt={info.title}
                                draggable={false}
                                className="w-full max-h-24 object-cover rounded-sm border border-ink/20"
                              />
                            )}
                            {info.notes?.trim() && (
                              <p
                                className={cn(
                                  'text-[0.68rem] text-ink-faded leading-snug whitespace-pre-wrap',
                                  !isSelected && 'line-clamp-3',
                                )}
                              >
                                {info.notes}
                              </p>
                            )}
                            {sheetEditMode && (
                              <div className="rounded-sm border border-dashed border-ink/25 py-1 text-center text-[0.58rem] italic text-ink-faded">
                                Drop cards here to stack
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="rounded-sm border border-dashed border-ink/30 py-3 text-center text-[0.65rem] italic text-ink-faded">
                            {sheetEditMode ? 'Drop cards here to stack' : 'Empty group'}
                          </div>
                        )
                      ) : (
                        <div className="flex flex-col" style={{ gap: MEMBER_GAP }}>
                          {(() => {
                            const renderMember = (
                              parentGroup: InvestigationBoardNode,
                              m: InvestigationBoardNode,
                              idx: number,
                              siblings: InvestigationBoardNode[],
                              depth: number,
                            ): React.ReactNode => {
                              const mInfo = resolveNode(m);
                              const mSelected = selectedNodeId === m.id;
                              const isDraggingThisMember = draggingGroupMember?.memberId === m.id;
                              const isMemberDropTarget =
                                groupMemberDropIdx?.groupId === parentGroup.id &&
                                groupMemberDropIdx.idx === idx &&
                                draggingGroupMember?.memberId !== m.id;
                              const subMembers =
                                m.isGroup && depth < 8
                                  ? (m.memberIds ?? [])
                                      .map((sid) => nodeMap.get(sid))
                                      .filter((x): x is InvestigationBoardNode => Boolean(x) && x.id !== m.id)
                                  : [];
                              const nestedExpanded = m.isGroup && isNestedGroupExpanded(m.id);
                              const isNestedDropTarget = m.isGroup && hoverGroupId === m.id;

                              return (
                                <div key={m.id} className="flex flex-col">
                                  <div
                                    draggable={!connectingFromId && !connectingFromIds}
                                    onDragStart={(e) => {
                                      e.stopPropagation();
                                      setDraggingGroupMember({ groupId: parentGroup.id, memberId: m.id });
                                      e.dataTransfer.setData(
                                        'application/x-codex-group-member',
                                        JSON.stringify({ groupId: parentGroup.id, memberId: m.id }),
                                      );
                                      e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onDragOver={(e) => {
                                      if (!draggingGroupMember) return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.dataTransfer.dropEffect = 'move';
                                      if (
                                        groupMemberDropIdx?.groupId !== parentGroup.id ||
                                        groupMemberDropIdx.idx !== idx
                                      ) {
                                        setGroupMemberDropIdx({ groupId: parentGroup.id, idx });
                                      }
                                    }}
                                    onDragLeave={() => {
                                      if (
                                        groupMemberDropIdx?.groupId === parentGroup.id &&
                                        groupMemberDropIdx.idx === idx
                                      ) {
                                        setGroupMemberDropIdx(null);
                                      }
                                    }}
                                    onDrop={(e) => {
                                      if (!draggingGroupMember) return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const src = draggingGroupMember;
                                      setDraggingGroupMember(null);
                                      setGroupMemberDropIdx(null);
                                      if (src.memberId === m.id) return;
                                      if (isAncestorOf(src.memberId, parentGroup.id)) return;

                                      if (src.groupId === parentGroup.id) {
                                        // Reorder within the same group
                                        const curIds = siblings.map((x) => x.id);
                                        const fromIdx = curIds.indexOf(src.memberId);
                                        if (fromIdx === -1) return;
                                        const nextIds = [...curIds];
                                        nextIds.splice(fromIdx, 1);
                                        nextIds.splice(idx, 0, src.memberId);
                                        updateActiveBoard((b) => ({
                                          ...b,
                                          nodes: b.nodes.map((n) =>
                                            n.id === parentGroup.id ? { ...n, memberIds: nextIds } : n,
                                          ),
                                        }));
                                      } else {
                                        // Move directly from another group into this group at idx
                                        updateActiveBoard((b) => ({
                                          ...b,
                                          nodes: b.nodes.map((n) => {
                                            if (n.id === src.groupId) {
                                              return {
                                                ...n,
                                                memberIds: (n.memberIds ?? []).filter(
                                                  (x) => x !== src.memberId,
                                                ),
                                              };
                                            }
                                            if (n.id === parentGroup.id) {
                                              const nextIds = (n.memberIds ?? []).filter(
                                                (x) => x !== src.memberId,
                                              );
                                              nextIds.splice(idx, 0, src.memberId);
                                              return { ...n, memberIds: nextIds };
                                            }
                                            return n;
                                          }),
                                        }));
                                      }
                                    }}
                                    onDragEnd={() => {
                                      setDraggingGroupMember(null);
                                      setGroupMemberDropIdx(null);
                                    }}
                                    onPointerDown={(e) => {
                                      e.stopPropagation();
                                      if (connectingFromId || connectingFromIds) {
                                        justFinishedConnectRef.current = true;
                                        finishConnection(m.id);
                                      }
                                    }}
                                    onClick={(e) => handleNodeClick(e, m.id)}
                                    onMouseEnter={() => setHoveredNodeId(m.id)}
                                    onMouseLeave={() =>
                                      setHoveredNodeId((cur) => (cur === m.id ? null : cur))
                                    }
                                    style={{ height: MEMBER_H }}
                                    title={
                                      m.isGroup
                                        ? 'Click to select & expand nested group · Drag to reorder or unstack'
                                        : 'Drag up/down to reorder, or drag out onto the board'
                                    }
                                    className={cn(
                                      'relative rounded-sm border bg-parchment-light px-1.5 py-1 flex items-center gap-1.5 cursor-grab active:cursor-grabbing transition-all',
                                      m.isGroup && 'border-l-[3px] border-l-oxblood/75',
                                      mSelected
                                        ? 'border-oxblood ring-1 ring-oxblood'
                                        : isNestedDropTarget
                                        ? 'border-gold ring-2 ring-gold bg-gold/10'
                                        : 'border-ink/35 hover:border-oxblood/70',
                                      isDraggingThisMember && 'opacity-45',
                                      isMemberDropTarget && 'ring-2 ring-oxblood border-oxblood',
                                    )}
                                  >
                                    {mInfo.imageUrl ? (
                                      <img
                                        src={mInfo.imageUrl}
                                        alt={mInfo.title}
                                        draggable={false}
                                        className="h-9 w-9 rounded-sm object-cover border border-ink/25 shrink-0"
                                      />
                                    ) : (
                                      <div className="h-9 w-9 rounded-sm bg-ink/10 border border-ink/20 flex items-center justify-center font-display text-xs text-oxblood-deep shrink-0">
                                        {m.isGroup ? (
                                          <Layers className="h-4 w-4 text-oxblood-deep" />
                                        ) : (
                                          mInfo.title.slice(0, 2).toUpperCase()
                                        )}
                                      </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="font-display text-[0.7rem] font-semibold text-ink truncate leading-tight flex items-center gap-1">
                                        <span className="truncate">{mInfo.title}</span>
                                        {m.isGroup &&
                                          (nestedExpanded ? (
                                            <ChevronDown className="h-3 w-3 text-oxblood-deep shrink-0" />
                                          ) : (
                                            <ChevronRight className="h-3 w-3 text-ink-faded shrink-0" />
                                          ))}
                                      </div>
                                      <div className="text-[0.58rem] text-ink-faded truncate">
                                        {m.isGroup
                                          ? `Group · ${subMembers.length} ${subMembers.length === 1 ? 'member' : 'members'}`
                                          : mInfo.subtitle || mInfo.badge}
                                      </div>
                                    </div>
                                    {sheetEditMode && (
                                      <div className="flex flex-col items-center gap-0.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={(e) => startConnection(e, m.id)}
                                          className="rounded p-0.5 text-oxblood-deep hover:bg-oxblood/15"
                                          title="Connect from this member"
                                        >
                                          <Link2 className="h-3 w-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            unstackMember(parentGroup.id, m.id);
                                          }}
                                          className="rounded p-0.5 text-ink-faded hover:text-oxblood-deep"
                                          title="Unstack member"
                                        >
                                          <Unlink className="h-2.5 w-2.5" />
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {/* Nested Group Contents — expanded ONLY when this inside group (or one of its members) is selected */}
                                  {nestedExpanded && (
                                    <div
                                      onDragOver={(e) => {
                                        if (!draggingGroupMember) return;
                                        if (isAncestorOf(draggingGroupMember.memberId, m.id)) return;
                                        e.preventDefault();
                                        e.stopPropagation();
                                        e.dataTransfer.dropEffect = 'move';
                                      }}
                                      onDrop={(e) => {
                                        if (!draggingGroupMember) return;
                                        e.preventDefault();
                                        e.stopPropagation();
                                        const src = draggingGroupMember;
                                        setDraggingGroupMember(null);
                                        setGroupMemberDropIdx(null);
                                        if (src.memberId === m.id || src.groupId === m.id) return;
                                        if (isAncestorOf(src.memberId, m.id)) return;
                                        updateActiveBoard((b) => ({
                                          ...b,
                                          nodes: b.nodes.map((n) => {
                                            if (n.id === src.groupId) {
                                              return {
                                                ...n,
                                                memberIds: (n.memberIds ?? []).filter(
                                                  (x) => x !== src.memberId,
                                                ),
                                              };
                                            }
                                            if (n.id === m.id) {
                                              return {
                                                ...n,
                                                isGroup: true,
                                                memberIds: [
                                                  ...(n.memberIds ?? []).filter((x) => x !== src.memberId),
                                                  src.memberId,
                                                ],
                                              };
                                            }
                                            return n;
                                          }),
                                        }));
                                      }}
                                      style={{
                                        paddingTop: NESTED_STACK_PAD_TOP,
                                        paddingBottom: NESTED_STACK_PAD_BOTTOM,
                                      }}
                                      className={cn(
                                        'ml-2 pl-1.5 pr-0.5 border-l-2 border-oxblood/45 bg-parchment/80 rounded-b-sm',
                                        isNestedDropTarget && 'bg-gold/15 border-gold',
                                      )}
                                    >
                                      {subMembers.length === 0 ? (
                                        mInfo.notes?.trim() ? (
                                          <div className="space-y-1 px-1 py-0.5">
                                            <p className="text-[0.64rem] text-ink-faded leading-snug whitespace-pre-wrap line-clamp-4">
                                              {mInfo.notes}
                                            </p>
                                            {sheetEditMode && (
                                              <div className="rounded-sm border border-dashed border-ink/25 py-0.5 text-center text-[0.56rem] italic text-ink-faded">
                                                Drop cards here
                                              </div>
                                            )}
                                          </div>
                                        ) : (
                                          <div
                                            style={{ height: 28 }}
                                            className="rounded-sm border border-dashed border-ink/30 flex items-center justify-center text-[0.6rem] italic text-ink-faded"
                                          >
                                            {sheetEditMode ? 'Drop cards here' : 'Empty group'}
                                          </div>
                                        )
                                      ) : (
                                        <div className="flex flex-col" style={{ gap: MEMBER_GAP }}>
                                          {subMembers.map((sub, subIdx) =>
                                            renderMember(m, sub, subIdx, subMembers, depth + 1),
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            };

                            return members.map((m, idx) => renderMember(node, m, idx, members, 1));
                          })()}
                        </div>
                      )}
                      {isDropTarget && (
                        <div className="mt-1.5 rounded-sm border border-dashed border-oxblood bg-oxblood/10 py-1 text-center text-[0.62rem] font-display text-oxblood-deep">
                          Drop to stack here
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* SVG Red-String Connections Layer */}
            <svg
              className="pointer-events-none absolute left-0 top-0 overflow-visible z-30"
              width="1"
              height="1"
            >
              <defs>
                {(Object.keys(EDGE_COLORS) as InvestigationEdgeColor[]).map((ck) => (
                  <marker
                    key={ck}
                    id={`arrow-${ck}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={EDGE_COLORS[ck].stroke} />
                  </marker>
                ))}
              </defs>

              {visibleEdges.map((edge) => {
                // First pass anchor lookup to determine left/right side for stacked members
                const roughA = getNodeAnchor(edge.fromNodeId);
                const roughB = getNodeAnchor(edge.toNodeId);
                if (!roughA || !roughB) return null;
                const a = getNodeAnchor(edge.fromNodeId, roughB.x) ?? roughA;
                const b = getNodeAnchor(edge.toNodeId, roughA.x) ?? roughB;

                const isEdgeOld = Boolean(edge.old || isNodeOld(edge.fromNodeId) || isNodeOld(edge.toNodeId));
                const colorKey: InvestigationEdgeColor = isEdgeOld ? 'royal' : (edge.color ?? 'oxblood');
                const palette = EDGE_COLORS[colorKey] ?? EDGE_COLORS.oxblood;
                const isSelected = selectedEdgeId === edge.id;
                const isHovered = hoveredEdgeId === edge.id;
                const curveOffset = edgeCurveOffsets.get(edge.id) ?? 0;

                // Canonical direction so opposite-direction parallel edges bow cleanly apart
                const canonForward = edge.fromNodeId <= edge.toNodeId;
                const dxCanon = canonForward ? b.x - a.x : a.x - b.x;
                const dyCanon = canonForward ? b.y - a.y : a.y - b.y;
                const len = Math.max(1, Math.hypot(dxCanon, dyCanon));
                const nx = -dyCanon / len;
                const ny = dxCanon / len;

                const cx = (a.x + b.x) / 2 + nx * curveOffset;
                const cy = (a.y + b.y) / 2 + ny * curveOffset;
                const pathD =
                  curveOffset === 0
                    ? `M ${a.x} ${a.y} L ${b.x} ${b.y}`
                    : `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;

                // Label position along the line/curve (default 0.5 midpoint, slideable 0.1..0.9)
                const labelT =
                  draggingEdgeLabel?.edgeId === edge.id
                    ? draggingEdgeLabel.t
                    : Math.max(0.1, Math.min(0.9, edge.labelPos ?? 0.5));
                const omt = 1 - labelT;
                const midX =
                  curveOffset === 0
                    ? a.x + (b.x - a.x) * labelT
                    : omt * omt * a.x + 2 * omt * labelT * cx + labelT * labelT * b.x;
                const midY =
                  curveOffset === 0
                    ? a.y + (b.y - a.y) * labelT
                    : omt * omt * a.y + 2 * omt * labelT * cy + labelT * labelT * b.y;
                const angleRad = Math.atan2(b.y - a.y, b.x - a.x);
                let angleDeg = (angleRad * 180) / Math.PI;
                if (angleDeg > 90 || angleDeg < -90) angleDeg += 180;
                const attachments = edge.attachedRefs ?? [];

                return (
                  <g
                    key={edge.id}
                    className={cn((edge.old || edge.hidden) && 'opacity-55')}
                  >
                    {/* Invisible wide click hit area */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      className="pointer-events-auto cursor-pointer"
                      onMouseEnter={() => setHoveredEdgeId(edge.id)}
                      onMouseLeave={() => setHoveredEdgeId((cur) => (cur === edge.id ? null : cur))}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEdgeId(edge.id);
                        setSelectedNodeId(null);
                        setInspectedAttachment(null);
                      }}
                    />
                    {/* Visible string (straight or curved) */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke={palette.stroke}
                      strokeWidth={isSelected ? 4.2 : isHovered ? 3.6 : 2.6}
                      strokeDasharray={edge.style === 'dashed' || edge.old || edge.hidden ? '7 5' : undefined}
                      markerEnd={
                        edge.arrow === 'to' || edge.arrow === 'both'
                          ? `url(#arrow-${colorKey})`
                          : undefined
                      }
                      markerStart={
                        edge.arrow === 'both' ? `url(#arrow-${colorKey})` : undefined
                      }
                      className="pointer-events-none"
                    />
                    {/* Anchor pin dots */}
                    <circle cx={a.x} cy={a.y} r={3.2} fill={palette.stroke} className="pointer-events-none" />
                    <circle cx={b.x} cy={b.y} r={3.2} fill={palette.stroke} className="pointer-events-none" />

                    {/* Slideable label pill along the connection line */}
                    {edge.label && (
                      <g
                        transform={`translate(${midX}, ${midY}) rotate(${curveOffset === 0 && Math.abs(angleDeg) < 35 ? angleDeg : 0})`}
                        className={cn(
                          'pointer-events-auto',
                          sheetEditMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
                        )}
                        onMouseEnter={() => setHoveredEdgeId(edge.id)}
                        onMouseLeave={() => setHoveredEdgeId((cur) => (cur === edge.id ? null : cur))}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          if (sheetEditMode && e.button === 0) {
                            edgeLabelDragRef.current = {
                              edgeId: edge.id,
                              ax: a.x,
                              ay: a.y,
                              cx,
                              cy,
                              bx: b.x,
                              by: b.y,
                              curved: curveOffset !== 0,
                              startClientX: e.clientX,
                              startClientY: e.clientY,
                              moved: false,
                            };
                            canvasRef.current?.setPointerCapture(e.pointerId);
                          }
                        }}
                        onDoubleClick={(e) => {
                          if (!sheetEditMode) return;
                          e.stopPropagation();
                          updateActiveBoard((b) => ({
                            ...b,
                            edges: b.edges.map((ed) =>
                              ed.id === edge.id ? { ...ed, labelPos: 0.5 } : ed,
                            ),
                          }));
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (justDraggedNodeRef.current) {
                            justDraggedNodeRef.current = false;
                            return;
                          }
                          setSelectedEdgeId(edge.id);
                          setSelectedNodeId(null);
                          setSelectedZoneId(null);
                          setInspectedAttachment(null);
                        }}
                      >
                        <title>
                          {sheetEditMode
                            ? 'Drag along the line to slide label · Double-click to re-center'
                            : edge.label}
                        </title>
                        <rect
                          x={-(Math.max(44, edge.label.length * 6.2 + 14)) / 2}
                          y={-10}
                          width={Math.max(44, edge.label.length * 6.2 + 14)}
                          height={20}
                          rx={3}
                          fill={palette.badgeBg}
                          stroke={isSelected ? '#2a1f16' : palette.badgeBorder}
                          strokeWidth={isSelected ? 2 : 1.2}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={palette.badgeText}
                          fontSize="9.5"
                          fontWeight="700"
                          letterSpacing="0.04em"
                          className="font-display uppercase select-none"
                        >
                          {edge.label}
                        </text>
                      </g>
                    )}

                    {/* Attached article / item chips riding on the connection */}
                    {attachments.map((att, aIdx) => {
                      const attInfo = resolveAttachment(att);
                      const chipText = `📎 ${attInfo.title}`;
                      const chipW = Math.max(58, Math.min(165, chipText.length * 5.8 + 14));
                      const yOff = (edge.label ? 19 : 0) + aIdx * 20;
                      return (
                        <g
                          key={`${att.kind}:${att.refId}`}
                          transform={`translate(${midX}, ${midY + yOff})`}
                          className="pointer-events-auto cursor-pointer"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEdgeId(edge.id);
                            setSelectedNodeId(null);
                            setInspectedAttachment({ att, edgeId: edge.id });
                          }}
                        >
                          <rect
                            x={-chipW / 2}
                            y={-9}
                            width={chipW}
                            height={18}
                            rx={3}
                            fill="#f8f2e4"
                            stroke="#8b2635"
                            strokeWidth={1.1}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#2a1f16"
                            fontSize="8.8"
                            fontWeight="600"
                            className="font-display select-none"
                          >
                            {chipText.length > 24 ? `${chipText.slice(0, 23)}…` : chipText}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* Live rubber-band line(s) while connecting */}
              {connectingFromId && cursorWorld && (() => {
                const start = getNodeAnchor(connectingFromId, cursorWorld.x);
                if (!start) return null;
                return (
                  <line
                    x1={start.x}
                    y1={start.y}
                    x2={cursorWorld.x}
                    y2={cursorWorld.y}
                    stroke="#8b2635"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                );
              })()}
              {connectingFromIds && cursorWorld && connectingFromIds.map((fid) => {
                const start = getNodeAnchor(fid, cursorWorld.x);
                if (!start) return null;
                return (
                  <line
                    key={`mass-rubber-${fid}`}
                    x1={start.x}
                    y1={start.y}
                    x2={cursorWorld.x}
                    y2={cursorWorld.y}
                    stroke="#8b2635"
                    strokeWidth={2.2}
                    strokeDasharray="6 4"
                  />
                );
              })}

              {/* Box Select Marquee */}
              {boxSelect && (
                <rect
                  x={Math.min(boxSelect.x1, boxSelect.x2)}
                  y={Math.min(boxSelect.y1, boxSelect.y2)}
                  width={Math.abs(boxSelect.x2 - boxSelect.x1)}
                  height={Math.abs(boxSelect.y2 - boxSelect.y1)}
                  fill="rgba(139, 38, 53, 0.12)"
                  stroke="#8b2635"
                  strokeWidth={2 / viewport.zoom}
                  strokeDasharray={`${6 / viewport.zoom} ${4 / viewport.zoom}`}
                />
              )}

              {/* Lasso Select Polygon */}
              {lassoPoints && lassoPoints.length >= 2 && (
                <polygon
                  points={lassoPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="rgba(139, 38, 53, 0.12)"
                  stroke="#8b2635"
                  strokeWidth={2 / viewport.zoom}
                  strokeDasharray={`${6 / viewport.zoom} ${4 / viewport.zoom}`}
                />
              )}
            </svg>
          </div>

          {/* Floating Multi-Select Action Bar */}
          {selectedNodeIds.size > 0 && (() => {
            const selNodes = Array.from(selectedNodeIds)
              .map((id) => nodeMap.get(id))
              .filter((n): n is InvestigationBoardNode => Boolean(n));
            const hasHidden = selNodes.some((n) => n.hidden);
            const hasVisible = selNodes.some((n) => !n.hidden);
            const hasOld = selNodes.some((n) => n.old);
            const hasActive = selNodes.some((n) => !n.old);
            const hasDecks = selNodes.some((n) => n.isDeck);
            return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center gap-1.5 rounded-sm border-2 border-oxblood bg-parchment-light/95 px-2.5 py-1.5 shadow-lg text-xs"
            >
              <span className="font-display font-semibold text-oxblood-deep">
                {selectedNodeIds.size} selected
              </span>
              <span className="text-[0.65rem] italic text-ink-faded hidden sm:inline">
                (drag any to move together)
              </span>
              {sheetEditMode && (
                <>
                  <div className="h-4 w-px bg-ink/20 mx-0.5" />
                  <Button
                    type="button"
                    size="sm"
                    onClick={startMassConnection}
                    className="h-6 px-2 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display gap-1"
                    title="Connect all selected cards to a single target card with the same label"
                  >
                    <Link2 className="h-3 w-3" /> Connect All
                  </Button>
                  {selectedNodeIds.size >= 2 && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => createDeckFromIds(Array.from(selectedNodeIds))}
                      className="h-6 px-2 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display gap-1"
                      title="Bundle selected cards into a scrollable Deck (remembers their exact layout pattern)"
                    >
                      <Layers className="h-3 w-3" /> Make Deck
                    </Button>
                  )}
                  {hasDecks && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={bulkUndeckSelected}
                      className="h-6 px-2 text-xs border-oxblood/50 bg-parchment text-oxblood-deep hover:bg-oxblood/10 font-display gap-1"
                      title="Undeck selected deck(s), restoring each card's original pattern"
                    >
                      <Unlink className="h-3 w-3" /> Undeck
                    </Button>
                  )}
                  {hasVisible && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={bulkHideSelected}
                      className="h-6 px-2 text-xs border-ink/35 bg-parchment hover:bg-secondary font-display gap-1"
                      title="Hide all selected cards"
                    >
                      <EyeOff className="h-3 w-3" /> Hide
                    </Button>
                  )}
                  {hasHidden && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={bulkUnhideSelected}
                      className="h-6 px-2 text-xs border-forest/45 bg-parchment text-forest hover:bg-forest/10 font-display gap-1"
                      title="Unhide all selected hidden cards"
                    >
                      <Eye className="h-3 w-3" /> Unhide
                    </Button>
                  )}
                  {hasActive && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => bulkSetOld(true)}
                      className="h-6 px-2 text-xs border-royal/45 bg-parchment text-royal hover:bg-royal/10 font-display"
                      title="Mark selected cards/decks/groups as Old / Resolved"
                    >
                      Mark Old
                    </Button>
                  )}
                  {hasOld && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => bulkSetOld(false)}
                      className="h-6 px-2 text-xs border-royal/45 bg-royal/10 text-royal hover:bg-royal/20 font-display"
                      title="Restore selected Old / Resolved items to Active"
                    >
                      Mark Active
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={bulkDeleteSelected}
                    className="h-6 px-2 text-xs border-oxblood/45 text-oxblood-deep hover:bg-oxblood/10 font-display gap-1"
                    title="Remove all selected cards & connections (Delete)"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </Button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedNodeIds(new Set())}
                className="rounded p-0.5 text-ink-faded hover:text-ink"
                title="Clear selection (Esc)"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            );
          })()}

          {/* Empty board hint */}
          {activeBoard.nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="rounded-md border border-ink/25 bg-parchment-light/90 px-5 py-4 text-center max-w-sm shadow-sm">
                <p className="font-display text-sm text-oxblood-deep">
                  {activeBoard.name} is empty
                </p>
                <p className="mt-1 text-xs text-ink-faded">
                  {sheetEditMode
                    ? 'Click "Pin / Create" above to pin your People, Organizations, Places, or board-only clue cards, then draw red-string connections between them.'
                    : 'Enable Edit Mode (top-right) to pin cards, build group stacks, and draw connections.'}
                </p>
              </div>
            </div>
          )}

          {/* Bottom-Left Minimap */}
          {showMinimap && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 left-2.5 z-20 rounded-sm border border-ink/35 bg-parchment-light/95 p-1 shadow-md"
            >
              <svg
                width={156}
                height={104}
                viewBox={`${minimapBounds.minX} ${minimapBounds.minY} ${minimapBounds.width} ${minimapBounds.height}`}
                onClick={handleMinimapClick}
                className="block cursor-pointer bg-parchment rounded-[2px]"
              >
                {/* Spatial Zones */}
                {visibleZones.map((z) => {
                  const zc = ZONE_COLORS[z.color ?? 'forest'] ?? ZONE_COLORS.forest;
                  return (
                    <rect
                      key={z.id}
                      x={z.x}
                      y={z.y}
                      width={z.width}
                      height={z.height}
                      rx={14}
                      fill={zc.minimapFill}
                      stroke={zc.border}
                      strokeWidth={Math.max(4, minimapBounds.width / 140)}
                    />
                  );
                })}
                {/* Edges */}
                {visibleEdges.map((e) => {
                  const a = getNodeAnchor(e.fromNodeId);
                  const b = getNodeAnchor(e.toNodeId);
                  if (!a || !b) return null;
                  return (
                    <line
                      key={e.id}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#8b2635"
                      strokeOpacity={0.5}
                      strokeWidth={Math.max(4, minimapBounds.width / 120)}
                    />
                  );
                })}
                {/* Nodes */}
                {visibleTopLevelNodes.map((n) => (
                  <rect
                    key={n.id}
                    x={n.x}
                    y={n.y}
                    width={CARD_W}
                    height={n.isGroup ? 110 : 72}
                    rx={12}
                    fill={n.id === selectedNodeId ? '#8b2635' : '#2a1f16'}
                    fillOpacity={n.hidden ? 0.35 : 0.8}
                  />
                ))}
                {/* Camera viewport box */}
                <rect
                  x={minimapBounds.camMinX}
                  y={minimapBounds.camMinY}
                  width={minimapBounds.camW}
                  height={minimapBounds.camH}
                  fill="rgba(139, 38, 53, 0.08)"
                  stroke="#8b2635"
                  strokeWidth={Math.max(6, minimapBounds.width / 90)}
                />
              </svg>
            </div>
          )}

          {/* Bottom-Right Toggles: Show Hidden + Show Old Connections */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-2.5 right-2.5 z-20 flex flex-wrap items-center justify-end gap-1.5"
          >
            {(hiddenNodesCount > 0 || showHiddenNodes) && (
              <label className="inline-flex items-center gap-1.5 rounded-sm border border-ink/35 bg-parchment-light/95 px-2.5 py-1.5 text-[0.7rem] font-display uppercase tracking-wider text-ink shadow-md cursor-pointer hover:border-oxblood/60">
                <input
                  type="checkbox"
                  checked={showHiddenNodes}
                  onChange={(e) => setShowHiddenNodes(e.target.checked)}
                  className="h-3.5 w-3.5 accent-oxblood"
                />
                <span>Show Hidden</span>
                {hiddenNodesCount > 0 && (
                  <span className="rounded-sm bg-ink/10 px-1 text-[0.62rem] font-mono">
                    {hiddenNodesCount}
                  </span>
                )}
              </label>
            )}
            <label className="inline-flex items-center gap-1.5 rounded-sm border border-royal/45 bg-parchment-light/95 px-2.5 py-1.5 text-[0.7rem] font-display uppercase tracking-wider text-ink shadow-md cursor-pointer hover:border-royal">
              <input
                type="checkbox"
                checked={showOldConnections}
                onChange={(e) => setShowOldConnections(e.target.checked)}
                className="h-3.5 w-3.5 accent-royal"
              />
              <span>Show Old</span>
              {oldEdgesCount > 0 && (
                <span className="rounded-sm bg-royal/15 text-royal px-1 text-[0.62rem] font-mono">
                  {oldEdgesCount}
                </span>
              )}
            </label>
          </div>
        </div>

        {/* Right Article / Deck / Connection / Zone Inspector Drawer */}
        {(selectedNode || selectedEdge || selectedZone || (massEditEdgeIds && massEditEdgeIds.length > 0)) && (
          <aside
            ref={inspectorRef}
            onDragOver={(e) => {
              if (selectedNode?.isDeck && e.dataTransfer.types.includes('application/x-codex-pin')) {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
                if (!deckMenuDragOver) setDeckMenuDragOver(true);
              }
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDeckMenuDragOver(false);
              }
            }}
            onDrop={(e) => {
              setDeckMenuDragOver(false);
              if (!selectedNode?.isDeck) return;
              const raw = e.dataTransfer.getData('application/x-codex-pin');
              if (!raw) return;
              e.preventDefault();
              e.stopPropagation();
              try {
                const parsed = JSON.parse(raw) as { kind: 'person' | 'org' | 'image'; refId: string };
                const deck = selectedNode;
                const existing = activeBoard.nodes.find(
                  (n) => n.kind === parsed.kind && n.refId === parsed.refId,
                );
                if (existing) {
                  if (existing.id === deck.id || deck.deckCardIds?.includes(existing.id)) return;
                  updateActiveBoard((b) => ({
                    ...b,
                    nodes: b.nodes.map((n) => {
                      if (n.id === deck.id) {
                        const nextIds = [...(n.deckCardIds ?? []), existing.id];
                        return {
                          ...n,
                          deckCardIds: nextIds,
                          deckOffsets: {
                            ...(n.deckOffsets ?? {}),
                            [existing.id]: {
                              dx: Math.round(existing.x - n.x),
                              dy: Math.round(existing.y - n.y),
                            },
                          },
                          deckActiveIndex: nextIds.length - 1,
                        };
                      }
                      if (n.memberIds?.includes(existing.id)) {
                        return { ...n, memberIds: n.memberIds.filter((m) => m !== existing.id) };
                      }
                      return n;
                    }),
                  }));
                } else {
                  const newNode: InvestigationBoardNode = {
                    id: `node-${uid()}`,
                    kind: parsed.kind,
                    refId: parsed.refId,
                    x: deck.x + 36,
                    y: deck.y + 24,
                    isGroup:
                      parsed.kind === 'org' &&
                      orgsAndStuff.find((o) => o.id === parsed.refId)?.kind === 'organization',
                    memberIds: [],
                  };
                  updateActiveBoard((b) => ({
                    ...b,
                    nodes: [
                      ...b.nodes.map((n) => {
                        if (n.id !== deck.id) return n;
                        const nextIds = [...(n.deckCardIds ?? []), newNode.id];
                        return {
                          ...n,
                          deckCardIds: nextIds,
                          deckOffsets: {
                            ...(n.deckOffsets ?? {}),
                            [newNode.id]: { dx: 36 * nextIds.length, dy: 24 * nextIds.length },
                          },
                          deckActiveIndex: nextIds.length - 1,
                        };
                      }),
                      newNode,
                    ],
                  }));
                }
              } catch {
                // ignore invalid drag data
              }
            }}
            className={cn(
              'max-sm:absolute max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:w-full max-sm:border-l-0 max-sm:border-t-2 max-sm:border-oxblood/45 max-sm:shadow-2xl sm:relative sm:z-20 sm:w-72 shrink-0 border-l bg-parchment-light/95 flex flex-col overflow-y-auto p-3 text-xs space-y-3 transition-all',
              mobileInspectorExpanded ? 'max-sm:max-h-[82%]' : 'max-sm:max-h-[45%]',
              selectedNode?.isDeck && (deckMenuDragOver || hoverDeckId === selectedNode.id)
                ? 'border-l-2 border-oxblood bg-oxblood/5'
                : 'border-ink/25',
            )}
          >
            {/* Mobile bottom-sheet size toggle bar */}
            <div className="sm:hidden flex items-center justify-between -mt-1 pb-1 border-b border-ink/15">
              <button
                type="button"
                onClick={() => setMobileInspectorExpanded((e) => !e)}
                className="inline-flex items-center gap-1 text-[0.68rem] font-display text-oxblood-deep"
              >
                {mobileInspectorExpanded ? (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" /> Shrink Panel
                  </>
                ) : (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" /> Expand Panel
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(null);
                  setSelectedZoneId(null);
                  setMassEditEdgeIds(null);
                }}
                className="inline-flex items-center gap-0.5 text-[0.68rem] text-ink-faded"
              >
                <X className="h-3.5 w-3.5" /> Close
              </button>
            </div>
            {selectedNode?.isDeck && (deckMenuDragOver || hoverDeckId === selectedNode.id) && (
              <div className="rounded-sm border-2 border-dashed border-oxblood bg-oxblood/10 px-2 py-2 text-center font-display text-xs text-oxblood-deep pointer-events-none">
                Drop to add into "{selectedNode.title || 'Deck'}"
              </div>
            )}
            {selectedZone && (() => {
              const patchZone = (patch: Partial<InvestigationBoardZone>) => {
                updateActiveBoard((b) => ({
                  ...b,
                  zones: (b.zones ?? []).map((z) =>
                    z.id === selectedZone.id ? { ...z, ...patch } : z,
                  ),
                }));
              };
              const syncedOrg = selectedZone.refOrgId
                ? orgsAndStuff.find((o) => o.id === selectedZone.refOrgId)
                : undefined;
              const insideNodes = getNodesInsideZone(selectedZone);
              const insideSubZones = getSubZonesInsideZone(selectedZone);
              const zoneEdges = activeBoard.edges.filter(
                (e) => e.fromNodeId === selectedZone.id || e.toNodeId === selectedZone.id,
              );

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-sm text-forest flex items-center gap-1.5 leading-tight">
                        <MapIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{syncedOrg?.name || selectedZone.title || 'Spatial Zone'}</span>
                      </div>
                      <span className="mt-1 inline-block rounded-sm border border-forest/40 bg-forest/15 px-1.5 py-0.2 text-[0.6rem] uppercase font-display text-forest">
                        Place / Spatial Zone
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedZoneId(null)}
                      className="text-ink-faded hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {sheetEditMode ? (
                    <div className="space-y-2 border-t border-ink/15 pt-2">
                      <label className="block space-y-0.5">
                        <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                          Link to Notes Place / Org (optional)
                        </span>
                        <select
                          value={selectedZone.refOrgId ?? ''}
                          onChange={(e) => {
                            const oid = e.target.value || undefined;
                            const org = oid ? orgsAndStuff.find((o) => o.id === oid) : undefined;
                            patchZone({
                              refOrgId: oid,
                              ...(org ? { title: org.name, notes: org.details ?? selectedZone.notes } : {}),
                            });
                          }}
                          className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                        >
                          <option value="">— Board-only zone —</option>
                          {orgsAndStuff.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name} ({o.kind})
                            </option>
                          ))}
                        </select>
                      </label>

                      {!syncedOrg && (
                        <Input
                          value={selectedZone.title}
                          onChange={(e) => patchZone({ title: e.target.value })}
                          placeholder="Zone name (e.g. Waterdeep, The Docks)"
                          className="h-7 text-xs bg-parchment"
                        />
                      )}

                      <Input
                        value={selectedZone.subtitle ?? ''}
                        onChange={(e) => patchZone({ subtitle: e.target.value || undefined })}
                        placeholder="Subtitle (e.g. Harbor District)"
                        className="h-7 text-xs bg-parchment"
                      />

                      <div className="space-y-1">
                        <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                          Zone Color
                        </span>
                        <div className="flex items-center gap-1.5">
                          {(Object.keys(EDGE_COLORS) as InvestigationEdgeColor[]).map((ck) => (
                            <button
                              key={ck}
                              type="button"
                              onClick={() => patchZone({ color: ck })}
                              title={EDGE_COLORS[ck].label}
                              className={cn(
                                'h-5 w-5 rounded-full border-2 transition-transform',
                                (selectedZone.color ?? 'forest') === ck
                                  ? 'border-ink scale-110'
                                  : 'border-parchment-light',
                              )}
                              style={{ backgroundColor: EDGE_COLORS[ck].dot }}
                            />
                          ))}
                        </div>
                      </div>

                      <textarea
                        value={syncedOrg ? syncedOrg.details ?? '' : selectedZone.notes ?? ''}
                        onChange={(e) => {
                          if (syncedOrg) {
                            patchNotesData({
                              orgsAndStuff: orgsAndStuff.map((o) =>
                                o.id === syncedOrg.id ? { ...o, details: e.target.value } : o,
                              ),
                            });
                          } else {
                            patchZone({ notes: e.target.value });
                          }
                        }}
                        rows={3}
                        placeholder="Notes about this location or zone..."
                        className="w-full rounded-sm border border-ink/30 bg-parchment p-1.5 text-xs"
                      />

                      <div className="flex items-center gap-3 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedZone.old)}
                            onChange={(e) => patchZone({ old: e.target.checked || undefined })}
                            className="h-3.5 w-3.5 accent-royal"
                          />
                          <span>Old / Resolved</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedZone.hidden)}
                            onChange={(e) => patchZone({ hidden: e.target.checked || undefined })}
                            className="h-3.5 w-3.5 accent-ink"
                          />
                          <span>Hidden</span>
                        </label>
                      </div>

                      <div className="text-[0.65rem] italic text-ink-faded">
                        Tip: Drag the zone header to move the zone + all cards inside. Hold <kbd className="font-mono">Alt</kbd> while dragging to move just the frame. Drag the bottom-right corner to resize.
                      </div>

                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          onClick={(e) => startConnection(e, selectedZone.id)}
                          className="h-7 flex-1 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep gap-1"
                        >
                          <Link2 className="h-3 w-3" /> Connect
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const zId = selectedZone.id;
                            updateActiveBoard((b) => ({
                              ...b,
                              zones: (b.zones ?? []).filter((z) => z.id !== zId),
                              edges: b.edges.filter((ed) => ed.fromNodeId !== zId && ed.toNodeId !== zId),
                            }));
                            setSelectedZoneId(null);
                          }}
                          className="h-7 text-xs border-destructive/45 text-destructive hover:bg-destructive/10 gap-1"
                          title="Delete Zone (keeps cards inside)"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </Button>
                      </div>
                    </div>
                  ) : (
                    (syncedOrg?.details || selectedZone.notes) && (
                      <div className="border-t border-ink/15 pt-2 text-xs text-ink whitespace-pre-wrap leading-relaxed">
                        <KeywordText text={syncedOrg?.details || selectedZone.notes || ''} />
                      </div>
                    )
                  )}

                  {/* Sub-Zones & Cards currently inside this zone */}
                  {insideSubZones.length > 0 && (
                    <div className="border-t border-ink/15 pt-2 space-y-1">
                      <div className="text-[0.62rem] uppercase text-forest font-display">
                        Sub-Zones Inside ({insideSubZones.length})
                      </div>
                      <div className="space-y-1">
                        {insideSubZones.map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => focusNode(sz.id)}
                            className="w-full rounded-sm border border-forest/30 bg-forest/10 px-2 py-1 text-left hover:border-forest flex items-center justify-between gap-1.5"
                          >
                            <span className="font-display text-[0.7rem] text-forest truncate">
                              {resolveZoneTitle(sz)}
                            </span>
                            <span className="text-[0.58rem] uppercase text-ink-faded shrink-0">Zone</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-ink/15 pt-2 space-y-1">
                    <div className="text-[0.62rem] uppercase text-ink-faded font-display">
                      Cards &amp; Groups Inside ({insideNodes.length})
                    </div>
                    {insideNodes.length === 0 ? (
                      <div className="text-[0.68rem] italic text-ink-faded">
                        Drag cards or Organization groups into this zone on the canvas.
                      </div>
                    ) : (
                      <div className="space-y-1 max-h-48 overflow-y-auto">
                        {insideNodes.map((n) => {
                          const nInfo = resolveNode(n);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                setSelectedZoneId(null);
                                focusNode(n.id);
                              }}
                              className="w-full rounded-sm border border-ink/20 bg-parchment px-2 py-1 text-left hover:border-oxblood/60 flex items-center justify-between gap-1.5"
                            >
                              <span className="font-display text-[0.7rem] text-ink truncate">
                                {nInfo.title}
                              </span>
                              <span className="text-[0.58rem] uppercase text-ink-faded shrink-0">
                                {n.isGroup ? `Group (${n.memberIds?.length ?? 0})` : nInfo.badge}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Connections attached to this Zone */}
                  <div className="border-t border-ink/15 pt-2 space-y-1.5">
                    <div className="font-display text-[0.65rem] uppercase tracking-wider text-oxblood-deep">
                      Connections ({zoneEdges.length})
                    </div>
                    {zoneEdges.length === 0 ? (
                      <p className="text-[0.68rem] italic text-ink-faded">No connections yet.</p>
                    ) : (
                      <div className="space-y-1">
                        {zoneEdges.map((edge) => {
                          const otherId =
                            edge.fromNodeId === selectedZone.id ? edge.toNodeId : edge.fromNodeId;
                          const otherTitle = resolveEndpointTitle(otherId);
                          return (
                            <div
                              key={edge.id}
                              className={cn(
                                'rounded-sm border border-ink/20 bg-parchment px-2 py-1 flex items-center justify-between gap-1',
                                edge.old && 'opacity-60',
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => focusNode(otherId)}
                                className="text-left min-w-0 flex-1 hover:text-oxblood-deep"
                              >
                                <div className="font-display text-[0.72rem] truncate">
                                  {otherTitle}
                                </div>
                                {edge.label && (
                                  <div className="text-[0.62rem] text-ink-faded truncate">
                                    {edge.label} {edge.old ? '(Old)' : ''}
                                  </div>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEdgeId(edge.id);
                                  setSelectedZoneId(null);
                                }}
                                className="text-[0.62rem] text-oxblood-deep hover:underline shrink-0"
                              >
                                {sheetEditMode ? 'Edit' : 'View'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
            {massEditEdgeIds && massEditEdgeIds.length > 0 && (() => {
              const idSet = new Set(massEditEdgeIds);
              const batchEdges = activeBoard.edges.filter((e) => idSet.has(e.id));
              if (batchEdges.length === 0) return null;
              const sample = batchEdges[0];
              const toTitle = resolveEndpointTitle(sample.toNodeId);

              const patchAllEdges = (patch: Partial<InvestigationBoardEdge>) => {
                updateActiveBoard((b) => ({
                  ...b,
                  edges: b.edges.map((e) => (idSet.has(e.id) ? { ...e, ...patch } : e)),
                }));
              };

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-display text-sm text-oxblood-deep">
                      Mass Connection ({batchEdges.length})
                    </div>
                    <button
                      type="button"
                      onClick={() => setMassEditEdgeIds(null)}
                      className="text-ink-faded hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="rounded-sm border border-ink/20 bg-parchment p-2 text-[0.7rem] text-ink-faded">
                    Linking <strong className="text-ink">{batchEdges.length} cards</strong> →{' '}
                    <strong className="text-oxblood-deep">{toTitle}</strong>
                  </div>

                  <div className="space-y-2.5">
                    <label className="block space-y-0.5">
                      <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                        Shared Label (applies to all {batchEdges.length})
                      </span>
                      <Input
                        key={massEditEdgeIds.join(',')}
                        value={sample.label ?? ''}
                        onChange={(e) => patchAllEdges({ label: e.target.value })}
                        placeholder="e.g. OPERATES IN, WORKS FOR"
                        className="h-7 text-xs bg-parchment"
                        autoFocus
                      />
                    </label>

                    <div className="space-y-1">
                      <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                        String Color
                      </span>
                      <div className="flex items-center gap-1.5">
                        {(Object.keys(EDGE_COLORS) as InvestigationEdgeColor[]).map((ck) => (
                          <button
                            key={ck}
                            type="button"
                            onClick={() => patchAllEdges({ color: ck })}
                            title={EDGE_COLORS[ck].label}
                            className={cn(
                              'h-5 w-5 rounded-full border-2 transition-transform',
                              (sample.color ?? 'oxblood') === ck
                                ? 'border-ink scale-110'
                                : 'border-parchment-light',
                            )}
                            style={{ backgroundColor: EDGE_COLORS[ck].dot }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="space-y-0.5">
                        <span className="text-[0.62rem] uppercase text-ink-faded font-display">Style</span>
                        <select
                          value={sample.style ?? 'solid'}
                          onChange={(e) =>
                            patchAllEdges({ style: e.target.value as 'solid' | 'dashed' })
                          }
                          className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                        >
                          <option value="solid">Solid</option>
                          <option value="dashed">Dashed</option>
                        </select>
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[0.62rem] uppercase text-ink-faded font-display">Arrow</span>
                        <select
                          value={sample.arrow ?? 'none'}
                          onChange={(e) =>
                            patchAllEdges({ arrow: e.target.value as 'none' | 'to' | 'both' })
                          }
                          className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                        >
                          <option value="none">None</option>
                          <option value="to">A → B</option>
                          <option value="both">A ↔ B</option>
                        </select>
                      </label>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(sample.old)}
                        onChange={(e) => patchAllEdges({ old: e.target.checked })}
                        className="h-3.5 w-3.5 accent-oxblood"
                      />
                      <span>Old / Resolved Connections</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(sample.hidden)}
                        onChange={(e) => patchAllEdges({ hidden: e.target.checked })}
                        className="h-3.5 w-3.5 accent-oxblood"
                      />
                      <span>Hide Connections</span>
                    </label>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        updateActiveBoard((b) => ({
                          ...b,
                          edges: b.edges.filter((e) => !idSet.has(e.id)),
                        }));
                        setMassEditEdgeIds(null);
                      }}
                      className="h-7 w-full border-oxblood/45 text-oxblood-deep hover:bg-oxblood/10 text-xs gap-1"
                    >
                      <Trash2 className="h-3 w-3" /> Delete All {batchEdges.length} Connections
                    </Button>
                  </div>
                </>
              );
            })()}
            {selectedNode && selectedNode.isDeck && (() => {
              const deckCards = (selectedNode.deckCardIds ?? [])
                .map((cid) => nodeMap.get(cid))
                .filter((cnNode): cnNode is InvestigationBoardNode => Boolean(cnNode));
              const activeIdx =
                deckCards.length > 0
                  ? ((selectedNode.deckActiveIndex ?? 0) % deckCards.length + deckCards.length) %
                    deckCards.length
                  : 0;
              const activeCard = deckCards[activeIdx];
              const activeInfo = activeCard ? resolveNode(activeCard) : null;

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{selectedNode.title || 'Card Deck'}</span>
                      </div>
                      <span className="mt-1 inline-block rounded-sm border border-oxblood/40 bg-oxblood/10 px-1.5 py-0.2 text-[0.6rem] uppercase font-display text-oxblood-deep">
                        Deck · {deckCards.length} cards
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(null)}
                      className="text-ink-faded hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleGroupDeckMode(selectedNode.id)}
                    className="h-7 w-full text-xs border-oxblood/45 bg-parchment text-oxblood-deep hover:bg-oxblood/10 font-display gap-1.5"
                    title="Convert this Deck into a vertical Group Stack"
                  >
                    <Users className="h-3.5 w-3.5" /> Turn Deck into Group Stack
                  </Button>

                  {sheetEditMode && (
                    <div className="space-y-2 border-t border-ink/15 pt-2">
                      <Input
                        value={selectedNode.title ?? ''}
                        onChange={(e) =>
                          updateActiveBoard((b) => ({
                            ...b,
                            nodes: b.nodes.map((n) =>
                              n.id === selectedNode.id ? { ...n, title: e.target.value } : n,
                            ),
                          }))
                        }
                        placeholder="Deck name"
                        className="h-7 text-xs bg-parchment"
                      />
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => undeckNode(selectedNode.id)}
                          className="h-7 flex-1 bg-oxblood text-primary-foreground text-xs font-display gap-1"
                          title="Restore all cards in their original spatial pattern at this spot"
                        >
                          <Unlink className="h-3 w-3" /> Undeck (Restore Pattern)
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => toggleNodeHidden(selectedNode.id)}
                          className="h-7 px-2 text-xs border-ink/35"
                          title={selectedNode.hidden ? 'Unhide deck' : 'Hide deck'}
                        >
                          {selectedNode.hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        </Button>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedNode.old)}
                          onChange={() => toggleNodeOld(selectedNode.id)}
                          className="h-3.5 w-3.5 accent-royal"
                        />
                        <span>Old / Resolved Deck</span>
                      </label>
                    </div>
                  )}

                  {/* Active Card Preview */}
                  {activeCard && activeInfo && (
                    <div className="rounded-sm border border-ink/25 bg-parchment p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs text-oxblood-deep truncate">
                          {activeInfo.title}
                        </span>
                        <span className="text-[0.62rem] font-mono text-ink-faded shrink-0">
                          {activeIdx + 1}/{deckCards.length}
                        </span>
                      </div>
                      {activeInfo.imageUrl && (
                        <img
                          src={activeInfo.imageUrl}
                          alt={activeInfo.title}
                          className="w-full max-h-32 object-cover rounded-sm border border-ink/20"
                        />
                      )}
                      {activeInfo.subtitle && (
                        <div className="text-[0.68rem] font-semibold text-ink-faded">
                          {activeInfo.subtitle}
                        </div>
                      )}
                      {activeInfo.notes ? (
                        <div className="text-xs leading-relaxed text-ink whitespace-pre-wrap">
                          <KeywordText text={activeInfo.notes} />
                        </div>
                      ) : (
                        <p className="text-[0.68rem] italic text-ink-faded">No notes.</p>
                      )}
                      {sheetEditMode && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => popCardFromDeck(selectedNode.id, activeCard.id)}
                          className="h-6 w-full text-[0.68rem] border-ink/30"
                        >
                          Pop "{activeInfo.title}" out of Deck
                        </Button>
                      )}
                    </div>
                  )}

                  {/* All Cards in Deck (drag to reorder or drag onto board) */}
                  <div className="border-t border-ink/15 pt-2 space-y-1">
                    <div className="font-display text-[0.65rem] uppercase tracking-wider text-oxblood-deep">
                      Cards in Deck (drag to reorder or onto board)
                    </div>
                    <div className="space-y-1">
                      {deckCards.map((dc, idx) => {
                        const dcInfo = resolveNode(dc);
                        const isDraggingThis = draggingDeckCardId === dc.id;
                        const isDropOver = deckDragOverIdx === idx && draggingDeckCardId !== dc.id;
                        return (
                          <div
                            key={dc.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggingDeckCardId(dc.id);
                              e.dataTransfer.setData(
                                'application/x-codex-deck-card',
                                JSON.stringify({ deckId: selectedNode.id, cardId: dc.id }),
                              );
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragOver={(e) => {
                              if (!draggingDeckCardId) return;
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                              if (deckDragOverIdx !== idx) setDeckDragOverIdx(idx);
                            }}
                            onDragLeave={() => {
                              if (deckDragOverIdx === idx) setDeckDragOverIdx(null);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const fromId = draggingDeckCardId;
                              setDraggingDeckCardId(null);
                              setDeckDragOverIdx(null);
                              if (!fromId || fromId === dc.id) return;
                              const curIds = deckCards.map((x) => x.id);
                              const fromIdx = curIds.indexOf(fromId);
                              if (fromIdx === -1) return;
                              const nextIds = [...curIds];
                              nextIds.splice(fromIdx, 1);
                              nextIds.splice(idx, 0, fromId);
                              updateActiveBoard((b) => ({
                                ...b,
                                nodes: b.nodes.map((n) =>
                                  n.id === selectedNode.id
                                    ? { ...n, deckCardIds: nextIds, deckActiveIndex: idx }
                                    : n,
                                ),
                              }));
                            }}
                            onDragEnd={() => {
                              setDraggingDeckCardId(null);
                              setDeckDragOverIdx(null);
                            }}
                            onClick={() => {
                              if (connectingFromId || connectingFromIds) {
                                finishConnection(dc.id);
                                return;
                              }
                              updateActiveBoard(
                                (b) => ({
                                  ...b,
                                  nodes: b.nodes.map((n) =>
                                    n.id === selectedNode.id ? { ...n, deckActiveIndex: idx } : n,
                                  ),
                                }),
                                false,
                              );
                            }}
                            title={
                              connectingFromId || connectingFromIds
                                ? `Click to connect to "${dcInfo.title}"`
                                : 'Click to flip to this card, drag up/down to reorder, or drag onto the board'
                            }
                            className={cn(
                              'w-full rounded-sm border px-1.5 py-1 text-left flex items-center justify-between gap-1.5 text-xs cursor-grab active:cursor-grabbing transition-all select-none',
                              idx === activeIdx
                                ? 'border-oxblood bg-oxblood/10 text-oxblood-deep font-semibold'
                                : 'border-ink/20 bg-parchment hover:border-oxblood/45',
                              isDraggingThis && 'opacity-50',
                              isDropOver && 'ring-2 ring-oxblood border-oxblood',
                            )}
                          >
                            <span className="flex items-center gap-1 min-w-0">
                              <GripVertical className="h-3 w-3 shrink-0 opacity-50" />
                              <span className="truncate font-display text-[0.72rem]">
                                {idx + 1}. {dcInfo.title}
                              </span>
                            </span>
                            <span className="flex items-center gap-1 shrink-0">
                              <span className="text-[0.58rem] uppercase text-ink-faded">
                                {dcInfo.badge}
                              </span>
                              {sheetEditMode && (
                                <button
                                  type="button"
                                  onClick={(e) => startConnection(e, dc.id)}
                                  className="rounded p-0.5 text-oxblood-deep hover:bg-oxblood/15"
                                  title={`Connect from "${dcInfo.title}"`}
                                >
                                  <Link2 className="h-3 w-3" />
                                </button>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              );
            })()}

            {selectedNode && !selectedNode.isDeck && (() => {
              const info = resolveNode(selectedNode);
              const syncedPerson =
                selectedNode.kind === 'person'
                  ? people.find((p) => p.id === selectedNode.refId)
                  : undefined;
              const syncedOrg =
                selectedNode.kind === 'org'
                  ? orgsAndStuff.find((o) => o.id === selectedNode.refId)
                  : undefined;
              const syncedImage =
                selectedNode.kind === 'image'
                  ? images.find((im) => im.id === selectedNode.refId)
                  : undefined;
              const parentMembership = memberToGroup.get(selectedNode.id);
              const nodeEdges = activeBoard.edges.filter(
                (e) => e.fromNodeId === selectedNode.id || e.toNodeId === selectedNode.id,
              );
              const groupOptions = activeBoard.nodes.filter(
                (n) =>
                  n.isGroup &&
                  n.id !== selectedNode.id &&
                  n.id !== parentMembership?.groupId &&
                  !isAncestorOf(selectedNode.id, n.id) &&
                  !cardToDeck.has(n.id),
              );

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-sm text-oxblood-deep leading-tight">
                        {info.title}
                      </div>
                      <span className={cn('mt-1 inline-block rounded-sm border px-1.5 py-0.2 text-[0.6rem] uppercase font-display', info.badgeCls)}>
                        {info.badge}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(null)}
                      className="text-ink-faded hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {selectedNode.isGroup && !parentMembership && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => toggleGroupDeckMode(selectedNode.id)}
                      className="h-7 w-full text-xs border-oxblood/45 bg-parchment text-oxblood-deep hover:bg-oxblood/10 font-display gap-1.5"
                      title="Convert this Group Stack into a compact scrollable Card Deck"
                    >
                      <Layers className="h-3.5 w-3.5" /> Turn Group into Scrollable Deck
                    </Button>
                  )}

                  {info.imageUrl && (
                    <div className="space-y-1">
                      <img
                        src={info.imageUrl}
                        alt={info.title}
                        onClick={() =>
                          setLightboxImage({
                            imageId: syncedImage?.id ?? syncedPerson?.imageId ?? syncedOrg?.imageId ?? selectedNode.imageId,
                            title: info.title,
                            url: info.imageUrl!,
                            description: info.notes,
                          })
                        }
                        title="Click to enlarge"
                        className="w-full max-h-40 object-cover rounded-sm border border-ink/25 cursor-zoom-in"
                      />
                      {syncedImage && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setSketchModal({
                              bgImageId: syncedImage.id,
                              title: syncedImage.title || 'Annotated Picture',
                            })
                          }
                          className="h-6 w-full text-[0.68rem] border-ink/30 bg-parchment hover:bg-secondary gap-1"
                        >
                          <PenTool className="h-3 w-3" /> Draw Over Picture
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Read vs Edit Fields */}
                  {sheetEditMode ? (
                    <div className="space-y-2 border-t border-ink/15 pt-2">
                      {syncedPerson && (
                        <>
                          <Input
                            value={syncedPerson.name}
                            onChange={(e) =>
                              patchNotesData({
                                people: people.map((p) =>
                                  p.id === syncedPerson.id ? { ...p, name: e.target.value } : p,
                                ),
                              })
                            }
                            placeholder="Name"
                            className="h-7 text-xs bg-parchment"
                          />
                          <Input
                            value={syncedPerson.role ?? ''}
                            onChange={(e) =>
                              patchNotesData({
                                people: people.map((p) =>
                                  p.id === syncedPerson.id ? { ...p, role: e.target.value } : p,
                                ),
                              })
                            }
                            placeholder="Role / Title"
                            className="h-7 text-xs bg-parchment"
                          />
                          <Input
                            value={syncedPerson.location ?? ''}
                            onChange={(e) =>
                              patchNotesData({
                                people: people.map((p) =>
                                  p.id === syncedPerson.id ? { ...p, location: e.target.value } : p,
                                ),
                              })
                            }
                            placeholder="Location"
                            className="h-7 text-xs bg-parchment"
                          />
                          <select
                            value={syncedPerson.attitude ?? 'neutral'}
                            onChange={(e) =>
                              patchNotesData({
                                people: people.map((p) =>
                                  p.id === syncedPerson.id
                                    ? { ...p, attitude: e.target.value as NotePersonEntry['attitude'] }
                                    : p,
                                ),
                              })
                            }
                            className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                          >
                            <option value="ally">Ally</option>
                            <option value="neutral">Neutral</option>
                            <option value="enemy">Enemy</option>
                            <option value="unknown">Unknown</option>
                          </select>
                          <textarea
                            value={syncedPerson.notes ?? ''}
                            onChange={(e) =>
                              patchNotesData({
                                people: people.map((p) =>
                                  p.id === syncedPerson.id ? { ...p, notes: e.target.value } : p,
                                ),
                              })
                            }
                            rows={4}
                            placeholder="Notes (synced with Panels View)"
                            className="w-full rounded-sm border border-ink/30 bg-parchment px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-oxblood"
                          />
                        </>
                      )}

                      {syncedOrg && (
                        <>
                          <Input
                            value={syncedOrg.name}
                            onChange={(e) =>
                              patchNotesData({
                                orgsAndStuff: orgsAndStuff.map((o) =>
                                  o.id === syncedOrg.id ? { ...o, name: e.target.value } : o,
                                ),
                              })
                            }
                            placeholder="Name"
                            className="h-7 text-xs bg-parchment"
                          />
                          <select
                            value={syncedOrg.kind}
                            onChange={(e) =>
                              patchNotesData({
                                orgsAndStuff: orgsAndStuff.map((o) =>
                                  o.id === syncedOrg.id
                                    ? { ...o, kind: e.target.value as NoteOrgItemEntry['kind'] }
                                    : o,
                                ),
                              })
                            }
                            className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                          >
                            {ORG_KINDS.map((k) => (
                              <option key={k.value} value={k.value}>
                                {k.label}
                              </option>
                            ))}
                          </select>
                          <textarea
                            value={syncedOrg.details ?? ''}
                            onChange={(e) =>
                              patchNotesData({
                                orgsAndStuff: orgsAndStuff.map((o) =>
                                  o.id === syncedOrg.id ? { ...o, details: e.target.value } : o,
                                ),
                              })
                            }
                            rows={4}
                            placeholder="Details (synced with Panels View)"
                            className="w-full rounded-sm border border-ink/30 bg-parchment px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-oxblood"
                          />
                        </>
                      )}

                      {syncedImage && (
                        <>
                          <Input
                            value={syncedImage.title ?? ''}
                            onChange={(e) =>
                              patchNotesData({
                                images: images.map((im) =>
                                  im.id === syncedImage.id ? { ...im, title: e.target.value } : im,
                                ),
                              })
                            }
                            placeholder="Picture caption"
                            className="h-7 text-xs bg-parchment"
                          />
                          <textarea
                            value={syncedImage.description ?? ''}
                            onChange={(e) =>
                              patchNotesData({
                                images: images.map((im) =>
                                  im.id === syncedImage.id
                                    ? { ...im, description: e.target.value }
                                    : im,
                                ),
                              })
                            }
                            rows={4}
                            placeholder="Picture description (synced with Panels View)"
                            className="w-full rounded-sm border border-ink/30 bg-parchment px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-oxblood"
                          />
                        </>
                      )}

                      {selectedNode.kind === 'custom' && (
                        <>
                          <Input
                            key={selectedNode.id}
                            autoFocus={Boolean(selectedNode.isPin && !selectedNode.title)}
                            value={selectedNode.title ?? ''}
                            onChange={(e) =>
                              updateActiveBoard((b) => ({
                                ...b,
                                nodes: b.nodes.map((n) =>
                                  n.id === selectedNode.id ? { ...n, title: e.target.value } : n,
                                ),
                              }))
                            }
                            placeholder={selectedNode.isPin ? 'Cork pin label (optional)' : 'Card title'}
                            className="h-7 text-xs bg-parchment"
                          />
                          {selectedNode.isPin && (
                            <div className="space-y-1">
                              <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                                Pin Color
                              </span>
                              <div className="flex items-center gap-1.5">
                                {(Object.keys(EDGE_COLORS) as InvestigationEdgeColor[]).map((ck) => (
                                  <button
                                    key={ck}
                                    type="button"
                                    onClick={() =>
                                      updateActiveBoard((b) => ({
                                        ...b,
                                        nodes: b.nodes.map((n) =>
                                          n.id === selectedNode.id ? { ...n, color: ck } : n,
                                        ),
                                      }))
                                    }
                                    title={EDGE_COLORS[ck].label}
                                    className={cn(
                                      'h-5 w-5 rounded-full border-2 transition-transform',
                                      (selectedNode.color ?? 'oxblood') === ck
                                        ? 'border-ink scale-110'
                                        : 'border-parchment-light',
                                    )}
                                    style={{ backgroundColor: EDGE_COLORS[ck].dot }}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                          <Input
                            value={selectedNode.subtitle ?? ''}
                            onChange={(e) =>
                              updateActiveBoard((b) => ({
                                ...b,
                                nodes: b.nodes.map((n) =>
                                  n.id === selectedNode.id ? { ...n, subtitle: e.target.value } : n,
                                ),
                              }))
                            }
                            placeholder="Subtitle (optional)"
                            className="h-7 text-xs bg-parchment"
                          />
                          <textarea
                            value={selectedNode.notes ?? ''}
                            onChange={(e) =>
                              updateActiveBoard((b) => ({
                                ...b,
                                nodes: b.nodes.map((n) =>
                                  n.id === selectedNode.id ? { ...n, notes: e.target.value } : n,
                                ),
                              }))
                            }
                            rows={4}
                            placeholder="Board-only notes"
                            className="w-full rounded-sm border border-ink/30 bg-parchment px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-oxblood"
                          />
                        </>
                      )}

                      {/* Optional Portrait / Thumbnail picker */}
                      {images.length > 0 && selectedNode.kind !== 'image' && (
                        <label className="block space-y-0.5">
                          <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                            Portrait / Thumbnail (Optional)
                          </span>
                          <select
                            value={
                              (syncedPerson?.imageId ??
                                syncedOrg?.imageId ??
                                selectedNode.imageId) ||
                              ''
                            }
                            onChange={(e) => {
                              const imgId = e.target.value || undefined;
                              if (syncedPerson) {
                                patchNotesData({
                                  people: people.map((p) =>
                                    p.id === syncedPerson.id ? { ...p, imageId: imgId } : p,
                                  ),
                                });
                              } else if (syncedOrg) {
                                patchNotesData({
                                  orgsAndStuff: orgsAndStuff.map((o) =>
                                    o.id === syncedOrg.id ? { ...o, imageId: imgId } : o,
                                  ),
                                });
                              } else {
                                updateActiveBoard((b) => ({
                                  ...b,
                                  nodes: b.nodes.map((n) =>
                                    n.id === selectedNode.id ? { ...n, imageId: imgId } : n,
                                  ),
                                }));
                              }
                            }}
                            className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                          >
                            <option value="">None</option>
                            {images.map((img) => (
                              <option key={img.id} value={img.id}>
                                {img.title || 'Picture'}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      {/* Group Stack & Old/Resolved controls */}
                      <label className="flex items-center gap-2 pt-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedNode.isGroup)}
                          onChange={(e) =>
                            updateActiveBoard((b) => ({
                              ...b,
                              nodes: b.nodes.map((n) =>
                                n.id === selectedNode.id
                                  ? {
                                      ...n,
                                      isGroup: e.target.checked,
                                      memberIds: e.target.checked ? n.memberIds ?? [] : [],
                                    }
                                  : n,
                              ),
                            }))
                          }
                          className="h-3.5 w-3.5 accent-oxblood"
                        />
                        <span className="text-xs">Group Stack (holds member cards / sub-groups)</span>
                      </label>
                      {!parentMembership && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedNode.old)}
                            onChange={() => toggleNodeOld(selectedNode.id)}
                            className="h-3.5 w-3.5 accent-royal"
                          />
                          <span className="text-xs">
                            Old / Resolved {selectedNode.isGroup ? 'Group' : 'Card'}
                          </span>
                        </label>
                      )}

                      {parentMembership && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => unstackMember(parentMembership.groupId, selectedNode.id)}
                          className="h-7 w-full text-xs border-ink/30 gap-1"
                        >
                          <Unlink className="h-3 w-3" /> Unstack from Group
                        </Button>
                      )}
                      {groupOptions.length > 0 && (
                        <label className="block space-y-0.5">
                          <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                            {parentMembership ? 'Move into Another Group' : 'Stack into Group'}
                          </span>
                          <select
                            value=""
                            onChange={(e) => {
                              const gid = e.target.value;
                              if (!gid || isAncestorOf(selectedNode.id, gid)) return;
                              updateActiveBoard((b) => ({
                                ...b,
                                nodes: b.nodes.map((n) => {
                                  if (parentMembership && n.id === parentMembership.groupId) {
                                    return {
                                      ...n,
                                      memberIds: (n.memberIds ?? []).filter((m) => m !== selectedNode.id),
                                    };
                                  }
                                  if (n.id === gid) {
                                    return {
                                      ...n,
                                      isGroup: true,
                                      collapsed: false,
                                      memberIds: [
                                        ...(n.memberIds ?? []).filter((m) => m !== selectedNode.id),
                                        selectedNode.id,
                                      ],
                                    };
                                  }
                                  return n;
                                }),
                              }));
                            }}
                            className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                          >
                            <option value="">— Choose a group —</option>
                            {groupOptions.map((g) => (
                              <option key={g.id} value={g.id}>
                                {resolveNode(g).title}
                                {memberToGroup.has(g.id) ? ' (nested)' : ''}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <div className="flex gap-1.5 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          onClick={(e) => startConnection(e, selectedNode.id)}
                          className="h-7 flex-1 bg-oxblood text-primary-foreground text-xs gap-1"
                        >
                          <Link2 className="h-3 w-3" /> Connect
                        </Button>
                        {!parentMembership && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => toggleNodeHidden(selectedNode.id)}
                            className="h-7 px-2 text-xs border-ink/35 text-ink hover:border-oxblood/50 hover:text-oxblood-deep"
                            title={selectedNode.hidden ? 'Unhide card on board' : 'Hide card (and its strings/members)'}
                          >
                            {selectedNode.hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => removeNodeFromBoard(selectedNode.id)}
                          className="h-7 px-2 text-xs border-oxblood/45 text-oxblood-deep hover:bg-oxblood/10"
                          title="Remove card from this board (synced notes are kept)"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 border-t border-ink/15 pt-2">
                      {info.subtitle && (
                        <div className="text-xs font-semibold text-ink-faded">{info.subtitle}</div>
                      )}
                      {info.notes ? (
                        <div className="text-xs leading-relaxed text-ink whitespace-pre-wrap">
                          <KeywordText text={info.notes} />
                        </div>
                      ) : (
                        <p className="text-[0.7rem] italic text-ink-faded">No notes written yet.</p>
                      )}
                    </div>
                  )}

                  {/* Connections List */}
                  <div className="border-t border-ink/15 pt-2 space-y-1">
                    <div className="font-display text-[0.65rem] uppercase tracking-wider text-oxblood-deep">
                      Connections ({nodeEdges.length})
                    </div>
                    {nodeEdges.length === 0 ? (
                      <p className="text-[0.68rem] italic text-ink-faded">No connections yet.</p>
                    ) : (
                      <div className="space-y-1">
                        {nodeEdges.map((edge) => {
                          const otherId =
                            edge.fromNodeId === selectedNode.id ? edge.toNodeId : edge.fromNodeId;
                          if (!nodeMap.has(otherId) && !zoneMap.has(otherId)) return null;
                          const otherTitle = resolveEndpointTitle(otherId);
                          return (
                            <div
                              key={edge.id}
                              className={cn(
                                'rounded-sm border border-ink/20 bg-parchment px-2 py-1 flex items-center justify-between gap-1',
                                edge.old && 'opacity-60',
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => focusNode(otherId)}
                                className="text-left min-w-0 flex-1 hover:text-oxblood-deep"
                              >
                                <div className="font-display text-[0.72rem] truncate">
                                  {otherTitle}
                                </div>
                                {edge.label && (
                                  <div className="text-[0.62rem] text-ink-faded truncate">
                                    {edge.label} {edge.old ? '(Old)' : ''}
                                  </div>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEdgeId(edge.id);
                                  setSelectedNodeId(null);
                                }}
                                className="text-[0.62rem] text-oxblood-deep hover:underline shrink-0"
                              >
                                {sheetEditMode ? 'Edit' : 'View'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Cross-Board Links */}
                  {otherBoardsForSelected.length > 0 && (
                    <div className="border-t border-ink/15 pt-2 space-y-1">
                      <div className="font-display text-[0.65rem] uppercase tracking-wider text-oxblood-deep">
                        Also on Boards
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {otherBoardsForSelected.map(({ board }) => (
                          <button
                            key={board.id}
                            type="button"
                            onClick={() => patchNotesData({ activeBoardId: board.id })}
                            className="rounded-sm border border-royal/40 bg-royal/10 px-2 py-0.5 text-[0.68rem] font-display text-royal hover:bg-royal/20 inline-flex items-center gap-1"
                          >
                            <Crosshair className="h-3 w-3" /> {board.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            {selectedEdge && (() => {
              const fromTitle = resolveEndpointTitle(selectedEdge.fromNodeId);
              const toTitle = resolveEndpointTitle(selectedEdge.toNodeId);

              const patchEdge = (patch: Partial<InvestigationBoardEdge>) => {
                updateActiveBoard((b) => ({
                  ...b,
                  edges: b.edges.map((e) => (e.id === selectedEdge.id ? { ...e, ...patch } : e)),
                }));
              };

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-display text-sm text-oxblood-deep">Connection</div>
                    <button
                      type="button"
                      onClick={() => setSelectedEdgeId(null)}
                      className="text-ink-faded hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="rounded-sm border border-ink/20 bg-parchment p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => focusNode(selectedEdge.fromNodeId)}
                      className="block font-display text-xs text-ink hover:text-oxblood-deep truncate"
                    >
                      From: {fromTitle}
                    </button>
                    <button
                      type="button"
                      onClick={() => focusNode(selectedEdge.toNodeId)}
                      className="block font-display text-xs text-ink hover:text-oxblood-deep truncate"
                    >
                      To: {toTitle}
                    </button>
                  </div>

                  {sheetEditMode ? (
                    <div className="space-y-2.5">
                      <label className="block space-y-0.5">
                        <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                          Label (e.g. EMPLOYED, POISONED BY)
                        </span>
                        <Input
                          key={selectedEdge.id}
                          data-edge-label-input="1"
                          value={selectedEdge.label ?? ''}
                          onChange={(e) => patchEdge({ label: e.target.value })}
                          placeholder="Connection label"
                          className="h-7 text-xs bg-parchment"
                          autoFocus
                        />
                      </label>

                      <div className="space-y-1">
                        <span className="text-[0.62rem] uppercase text-ink-faded font-display">
                          String Color
                        </span>
                        <div className="flex items-center gap-1.5">
                          {(Object.keys(EDGE_COLORS) as InvestigationEdgeColor[]).map((ck) => (
                            <button
                              key={ck}
                              type="button"
                              onClick={() => patchEdge({ color: ck })}
                              title={EDGE_COLORS[ck].label}
                              className={cn(
                                'h-5 w-5 rounded-full border-2 transition-transform',
                                (selectedEdge.color ?? 'oxblood') === ck
                                  ? 'border-ink scale-110'
                                  : 'border-parchment-light',
                              )}
                              style={{ backgroundColor: EDGE_COLORS[ck].dot }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="space-y-0.5">
                          <span className="text-[0.62rem] uppercase text-ink-faded font-display">Style</span>
                          <select
                            value={selectedEdge.style ?? 'solid'}
                            onChange={(e) =>
                              patchEdge({ style: e.target.value as 'solid' | 'dashed' })
                            }
                            className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                          >
                            <option value="solid">Solid</option>
                            <option value="dashed">Dashed</option>
                          </select>
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[0.62rem] uppercase text-ink-faded font-display">Arrow</span>
                          <select
                            value={selectedEdge.arrow ?? 'none'}
                            onChange={(e) =>
                              patchEdge({ arrow: e.target.value as 'none' | 'to' | 'both' })
                            }
                            className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                          >
                            <option value="none">None</option>
                            <option value="to">A → B</option>
                            <option value="both">A ↔ B</option>
                          </select>
                        </label>
                      </div>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedEdge.old)}
                          onChange={(e) => patchEdge({ old: e.target.checked })}
                          className="h-3.5 w-3.5 accent-oxblood"
                        />
                        <span>Old / Resolved Connection</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedEdge.hidden)}
                          onChange={(e) => {
                            const nextHidden = e.target.checked;
                            patchEdge({ hidden: nextHidden });
                            if (nextHidden && !showHiddenNodes) setSelectedEdgeId(null);
                          }}
                          className="h-3.5 w-3.5 accent-oxblood"
                        />
                        <span>Hide Connection</span>
                      </label>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          updateActiveBoard((b) => ({
                            ...b,
                            edges: b.edges.filter((e) => e.id !== selectedEdge.id),
                          }));
                          setSelectedEdgeId(null);
                          setInspectedAttachment(null);
                        }}
                        className="h-7 w-full border-oxblood/45 text-oxblood-deep hover:bg-oxblood/10 text-xs gap-1"
                      >
                        <Trash2 className="h-3 w-3" /> Delete Connection
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-1 text-xs">
                      <div>
                        <span className="text-ink-faded">Label: </span>
                        <strong>{selectedEdge.label || '(Unlabeled)'}</strong>
                      </div>
                      {selectedEdge.old && (
                        <div className="text-[0.68rem] italic text-ink-faded">
                          Marked as Old / Resolved
                        </div>
                      )}
                    </div>
                  )}

                  {/* Attached Articles / Items on this Connection */}
                  <div className="border-t border-ink/15 pt-2 space-y-1.5">
                    <div className="font-display text-[0.65rem] uppercase tracking-wider text-oxblood-deep flex items-center gap-1">
                      <Paperclip className="h-3 w-3" /> Attached Items / Articles ({(selectedEdge.attachedRefs ?? []).length})
                    </div>
                    {(selectedEdge.attachedRefs ?? []).length > 0 && (
                      <div className="space-y-1">
                        {(selectedEdge.attachedRefs ?? []).map((att) => {
                          const attInfo = resolveAttachment(att);
                          const isViewing =
                            inspectedAttachment?.att.kind === att.kind &&
                            inspectedAttachment?.att.refId === att.refId;
                          return (
                            <div
                              key={`${att.kind}:${att.refId}`}
                              className={cn(
                                'rounded-sm border px-2 py-1 flex items-center justify-between gap-1',
                                isViewing
                                  ? 'border-oxblood bg-oxblood/10'
                                  : 'border-ink/25 bg-parchment',
                              )}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setInspectedAttachment(
                                    isViewing ? null : { att, edgeId: selectedEdge.id },
                                  )
                                }
                                className="min-w-0 flex-1 text-left hover:text-oxblood-deep"
                              >
                                <div className="font-display text-[0.72rem] truncate">
                                  {attInfo.title}
                                </div>
                                <div className="text-[0.58rem] uppercase text-ink-faded">
                                  {attInfo.badge}
                                </div>
                              </button>
                              {sheetEditMode && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchEdge({
                                      attachedRefs: (selectedEdge.attachedRefs ?? []).filter(
                                        (x) => !(x.kind === att.kind && x.refId === att.refId),
                                      ),
                                    })
                                  }
                                  className="rounded p-0.5 text-ink-faded hover:text-oxblood-deep"
                                  title="Detach from connection"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Expanded Preview of Clicked Attached Article */}
                    {inspectedAttachment && inspectedAttachment.edgeId === selectedEdge.id && (() => {
                      const preview = resolveAttachment(inspectedAttachment.att);
                      return (
                        <div className="rounded-sm border border-oxblood/40 bg-parchment p-2 space-y-1.5">
                          <div className="flex items-start justify-between gap-1">
                            <div>
                              <div className="font-display text-xs font-semibold text-oxblood-deep">
                                {preview.title}
                              </div>
                              {preview.subtitle && (
                                <div className="text-[0.65rem] text-ink-faded">{preview.subtitle}</div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setInspectedAttachment(null)}
                              className="text-ink-faded hover:text-ink"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                          {preview.imageUrl && (
                            <img
                              src={preview.imageUrl}
                              alt={preview.title}
                              className="w-full max-h-32 object-cover rounded-sm border border-ink/20"
                            />
                          )}
                          {preview.notes ? (
                            <div className="text-xs leading-relaxed text-ink whitespace-pre-wrap">
                              <KeywordText text={preview.notes} />
                            </div>
                          ) : (
                            <p className="text-[0.68rem] italic text-ink-faded">No description yet.</p>
                          )}
                        </div>
                      );
                    })()}

                    {sheetEditMode && (
                      <select
                        value=""
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          const sep = val.indexOf(':');
                          const kind = val.slice(0, sep) as InvestigationEdgeAttachment['kind'];
                          const refId = val.slice(sep + 1);
                          const cur = selectedEdge.attachedRefs ?? [];
                          if (cur.some((x) => x.kind === kind && x.refId === refId)) return;
                          patchEdge({ attachedRefs: [...cur, { kind, refId }] });
                        }}
                        className="h-7 w-full rounded-sm border border-ink/35 bg-parchment px-1.5 text-xs"
                      >
                        <option value="">+ Attach item, person, org, or card...</option>
                        {orgsAndStuff.length > 0 && (
                          <optgroup label="Items, Places, Orgs & Quests">
                            {orgsAndStuff.map((o) => (
                              <option key={`org:${o.id}`} value={`org:${o.id}`}>
                                {o.name} ({o.kind})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {people.length > 0 && (
                          <optgroup label="People">
                            {people.map((p) => (
                              <option key={`person:${p.id}`} value={`person:${p.id}`}>
                                {p.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {images.length > 0 && (
                          <optgroup label="Pictures">
                            {images.map((im) => (
                              <option key={`image:${im.id}`} value={`image:${im.id}`}>
                                {im.title || 'Picture'}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {activeBoard.nodes.filter((n) => n.kind === 'custom' && !n.isDeck).length > 0 && (
                          <optgroup label="Board-Only Cards">
                            {activeBoard.nodes
                              .filter((n) => n.kind === 'custom' && !n.isDeck)
                              .map((n) => (
                                <option key={`node:${n.id}`} value={`node:${n.id}`}>
                                  {n.title || 'Untitled Card'}
                                </option>
                              ))}
                          </optgroup>
                        )}
                      </select>
                    )}
                  </div>
                </>
              );
            })()}
          </aside>
        )}
      </div>

      {/* Lightbox Modal for Enlarged Pictures */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] parchment-card rounded-md p-3 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm text-ink">{lightboxImage.title}</span>
              <div className="flex items-center gap-1.5">
                {lightboxImage.imageId && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const target = lightboxImage;
                      setLightboxImage(null);
                      setSketchModal({ bgImageId: target.imageId, title: target.title });
                    }}
                    className="h-7 px-2 text-xs border-ink/30 gap-1"
                  >
                    <PenTool className="h-3 w-3" /> Draw Over
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="rounded p-1 text-ink-faded hover:text-oxblood-deep"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title}
              className="max-h-[74vh] max-w-full object-contain rounded-sm"
            />
            {lightboxImage.description && (
              <p className="text-xs text-ink-faded whitespace-pre-wrap px-1">
                {lightboxImage.description}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Drawing Pad Modal (sketch a new picture or draw over an existing one) */}
      {sketchModal && (
        <BoardSketchModal
          images={images}
          initialBgImageId={sketchModal.bgImageId}
          initialTitle={sketchModal.title}
          onClose={() => setSketchModal(null)}
          onSaveNew={(dataUrl, drawTitle) => {
            const newImg: NoteImageEntry = {
              id: uid(),
              title: drawTitle,
              dataUrl,
              createdAt: Date.now(),
            };
            const center = getViewportCenterWorld();
            const jitter = ((activeBoard.nodes.length * 27) % 80) - 40;
            const newNode: InvestigationBoardNode = {
              id: `node-${uid()}`,
              kind: 'image',
              refId: newImg.id,
              x: Math.round(center.x + jitter),
              y: Math.round(center.y + jitter),
            };
            const currentList = storedBoards.length > 0 ? storedBoards : [fallbackBoard];
            const nextBoards = currentList.map((b) =>
              b.id === activeBoard.id ? { ...b, nodes: [...b.nodes, newNode] } : b,
            );
            patchNotesData({
              images: [newImg, ...images],
              boards: nextBoards,
              activeBoardId: activeBoard.id,
            });
            setSelectedNodeId(newNode.id);
            setSelectedEdgeId(null);
            toast.success(`Pinned drawing "${drawTitle}" to board`);
          }}
          onReplaceExisting={(imageId, dataUrl, drawTitle) => {
            patchNotesData({
              images: images.map((im) =>
                im.id === imageId ? { ...im, title: drawTitle, dataUrl } : im,
              ),
            });
            toast.success(`Updated picture "${drawTitle}"`);
          }}
        />
      )}
    </div>
  );
};
