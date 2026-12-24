import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Character,
  CharacterNotesData,
  NoteImageEntry,
  NoteOrgItemEntry,
  NotePersonEntry,
} from '@/lib/types';
import { useAppStore, uid } from '@/lib/store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { buildMasonrySegments, mergeVisibleOrder, moveItemToTarget } from '@/lib/masonryLayout';
import { startTouchHoldDrag } from '@/lib/useSectionOrder';
import {
  Building2,
  Camera,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Columns2,
  Eraser,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Network,
  NotebookPen,
  PenTool,
  Plus,
  Search,
  Trash2,
  Undo2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
const InvestigationBoardView = lazy(() =>
  import('./InvestigationBoardView').then((m) => ({ default: m.InvestigationBoardView })),
);

interface Props {
  character: Character;
}

type NoteWidgetId = 'general' | 'people' | 'orgs' | 'sketchpad' | 'images';

interface NoteWidgetMeta {
  id: NoteWidgetId;
  label: string;
  shortLabel: string;
  icon: typeof NotebookPen;
  defaultWidth: 'full' | 'half';
}

const ALL_NOTE_WIDGETS: NoteWidgetMeta[] = [
  { id: 'general', label: 'General Notes', shortLabel: 'General Notes', icon: NotebookPen, defaultWidth: 'full' },
  { id: 'people', label: 'People & NPCs', shortLabel: 'People', icon: Users, defaultWidth: 'half' },
  { id: 'orgs', label: 'Organizations, Places & Stuff', shortLabel: 'Orgs & Stuff', icon: Building2, defaultWidth: 'half' },
  { id: 'sketchpad', label: 'Drawing Pad (Sketchbook)', shortLabel: 'Drawing Pad', icon: PenTool, defaultWidth: 'half' },
  { id: 'images', label: 'Pictures & Clippings', shortLabel: 'Pictures', icon: ImageIcon, defaultWidth: 'half' },
];

const NOTE_WIDGET_BY_ID = new Map<NoteWidgetId, NoteWidgetMeta>(
  ALL_NOTE_WIDGETS.map((w) => [w.id, w]),
);
const DEFAULT_NOTE_ORDER: NoteWidgetId[] = ALL_NOTE_WIDGETS.map((w) => w.id);

const ATTITUDE_STYLES: Record<NonNullable<NotePersonEntry['attitude']>, { label: string; cls: string }> = {
  ally: { label: 'Ally', cls: 'border-forest/50 bg-forest/15 text-forest' },
  neutral: { label: 'Neutral', cls: 'border-ink/30 bg-parchment text-ink-faded' },
  enemy: { label: 'Enemy', cls: 'border-oxblood/50 bg-oxblood/15 text-oxblood-deep' },
  unknown: { label: 'Unknown', cls: 'border-amber-700/40 bg-gold/20 text-amber-900' },
};

const ORG_KINDS: { value: NoteOrgItemEntry['kind']; label: string }[] = [
  { value: 'organization', label: 'Organization' },
  { value: 'place', label: 'Place' },
  { value: 'item', label: 'Item / Clue' },
  { value: 'quest', label: 'Quest' },
  { value: 'other', label: 'Other' },
];

const PEN_COLORS = [
  { label: 'Ink', value: '#2a1f16' },
  { label: 'Oxblood', value: '#8b2635' },
  { label: 'Royal', value: '#254e7a' },
  { label: 'Forest', value: '#2f5d3a' },
  { label: 'Gold', value: '#b8860b' },
  { label: 'Parchment (Background)', value: '#f8f2e4' },
];

const BRUSH_SIZES = [2, 4, 8, 14];

/** Compresses/downscales an image Blob/File to a lean dataUrl (max 1280px wide) so local storage stays fast. */
function compressImageBlob(blob: Blob, maxWidth = 1280): Promise<string> {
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
        // Preserve PNG transparency if small PNG, otherwise JPEG for compact size
        const isPng = blob.type === 'image/png' && blob.size < 250_000;
        resolve(isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(blob);
  });
}

export const NotesView = ({ character: c }: Props) => {
  const update = useAppStore((s) => s.updateCharacter);
  const sheetEditMode = useAppStore((s) => s.sheetEditMode);
  const notesData = c.notesData ?? {};
  const people = notesData.people ?? [];
  const orgsAndStuff = notesData.orgsAndStuff ?? [];
  const images = notesData.images ?? [];
  const layout = notesData.layout;

  const [dragArmedId, setDragArmedId] = useState<NoteWidgetId | null>(null);
  const [draggedId, setDraggedId] = useState<NoteWidgetId | null>(null);
  const [liveOrder, setLiveOrder] = useState<NoteWidgetId[] | null>(null);

  // Filters
  const [peopleSearch, setPeopleSearch] = useState('');
  const [orgSearch, setOrgSearch] = useState('');
  const [orgKindFilter, setOrgKindFilter] = useState<NoteOrgItemEntry['kind'] | 'all'>('all');

  // Lightbox image preview
  const [lightboxImg, setLightboxImg] = useState<NoteImageEntry | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sketchpad state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState(PEN_COLORS[0].value);
  const [brushSize, setBrushSize] = useState(4);
  const [undoStack, setUndoStack] = useState<string[]>([]);

  const patchNotesData = (patch: Partial<CharacterNotesData>) => {
    update(c.id, {
      notesData: {
        ...(c.notesData ?? {}),
        ...patch,
      },
    });
  };

  // Layout helpers
  const orderedIds = useMemo<NoteWidgetId[]>(() => {
    const saved = (layout?.order ?? []).filter((id): id is NoteWidgetId =>
      NOTE_WIDGET_BY_ID.has(id as NoteWidgetId),
    );
    const seen = new Set<NoteWidgetId>(saved);
    return [...saved, ...DEFAULT_NOTE_ORDER.filter((id) => !seen.has(id))];
  }, [layout?.order]);

  const hiddenSet = useMemo(
    () => new Set<NoteWidgetId>((layout?.hidden ?? []) as NoteWidgetId[]),
    [layout?.hidden],
  );
  const collapsedSet = useMemo(
    () => new Set<NoteWidgetId>((layout?.collapsed ?? []) as NoteWidgetId[]),
    [layout?.collapsed],
  );
  const widths = layout?.widths ?? {};

  const patchLayout = (patch: Partial<NonNullable<CharacterNotesData['layout']>>) => {
    patchNotesData({
      layout: {
        order: orderedIds,
        hidden: Array.from(hiddenSet),
        collapsed: Array.from(collapsedSet),
        widths,
        ...patch,
      },
    });
  };

  const getWidth = (id: NoteWidgetId): 'full' | 'half' =>
    widths[id] ?? NOTE_WIDGET_BY_ID.get(id)?.defaultWidth ?? 'full';

  const toggleHidden = (id: NoteWidgetId) => {
    const next = new Set(hiddenSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    patchLayout({ hidden: Array.from(next) });
  };

  const toggleCollapsed = (id: NoteWidgetId) => {
    const next = new Set(collapsedSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    patchLayout({ collapsed: Array.from(next) });
  };

  const toggleWidth = (id: NoteWidgetId) => {
    patchLayout({ widths: { ...widths, [id]: getWidth(id) === 'full' ? 'half' : 'full' } });
  };

  const liveOrderRef = useRef<NoteWidgetId[] | null>(null);
  liveOrderRef.current = liveOrder;

  const commitLiveOrder = () => {
    const order = liveOrderRef.current;
    if (order) {
      patchLayout({ order: mergeVisibleOrder(orderedIds, order, hiddenSet) });
    }
    liveOrderRef.current = null;
    setDraggedId(null);
    setLiveOrder(null);
    setDragArmedId(null);
  };

  const sketchBgImage = useMemo(
    () =>
      notesData.sketchBackgroundImageId
        ? images.find((im) => im.id === notesData.sketchBackgroundImageId)
        : undefined,
    [images, notesData.sketchBackgroundImageId],
  );

  // Load saved sketch strokes onto transparent canvas when character changes or sketchpad mounts/uncollapses
  const isSketchVisible = !hiddenSet.has('sketchpad') && !collapsedSet.has('sketchpad');
  useEffect(() => {
    if (!isSketchVisible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (notesData.sketchDataUrl) {
      const img = new window.Image();
      img.onload = () => {
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = notesData.sketchDataUrl;
    }
  }, [c.id, isSketchVisible, notesData.sketchDataUrl]);

  const handleLoadPictureToSketchpad = (img: NoteImageEntry) => {
    const nextHidden = Array.from(hiddenSet).filter((id) => id !== 'sketchpad');
    const nextCollapsed = Array.from(collapsedSet).filter((id) => id !== 'sketchpad');
    patchNotesData({
      sketchBackgroundImageId: img.id,
      layout: {
        order: orderedIds,
        hidden: nextHidden,
        collapsed: nextCollapsed,
        widths,
      },
    });
    toast.success(`Loaded "${img.title || 'Picture'}" into Drawing Pad`);
  };

  const addImageFromBlob = async (blob: Blob, defaultTitle?: string) => {
    try {
      const dataUrl = await compressImageBlob(blob);
      const entry: NoteImageEntry = {
        id: uid(),
        title: defaultTitle || `Picture ${images.length + 1}`,
        dataUrl,
        createdAt: Date.now(),
      };
      patchNotesData({ images: [entry, ...images] });
      toast.success(`Added "${entry.title}" to Pictures`);
    } catch {
      toast.error('Could not import image');
    }
  };

  // Global Ctrl+V clipboard image paste listener while on the Notes Panels view
  useEffect(() => {
    if ((notesData.viewMode ?? 'panels') === 'board') return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            void addImageFromBlob(blob, `Clipboard ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const handlePasteButton = async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.read) {
        toast.info('Press Ctrl+V anywhere on this tab to paste an image from your clipboard.');
        return;
      }
      const clipItems = await navigator.clipboard.read();
      for (const ci of clipItems) {
        const imgType = ci.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await ci.getType(imgType);
          await addImageFromBlob(blob, `Clipboard ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
          return;
        }
      }
      toast.info('No image found in clipboard. Copy an image first or press Ctrl+V.');
    } catch {
      toast.info('Clipboard access blocked — press Ctrl+V anywhere on this tab to paste an image.');
    }
  };

  // Canvas pointer handlers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    // Snapshot for undo before starting stroke
    setUndoStack((prev) => [...prev.slice(-14), canvas.toDataURL('image/png')]);
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    lastPtRef.current = pt;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.beginPath();
      ctx.fillStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : penColor;
      ctx.arc(pt.x, pt.y, (tool === 'eraser' ? brushSize * 2 : brushSize) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    const prev = lastPtRef.current ?? pt;
    ctx.save();
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : penColor;
    ctx.lineWidth = tool === 'eraser' ? brushSize * 2.2 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handleCanvasUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      patchNotesData({ sketchDataUrl: canvas.toDataURL('image/png') });
    }
  };

  const handleUndoSketch = () => {
    const canvas = canvasRef.current;
    if (!canvas || undoStack.length === 0) return;
    const prevUrl = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new window.Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      patchNotesData({ sketchDataUrl: prevUrl });
    };
    img.src = prevUrl;
  };

  const handleClearSketch = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setUndoStack((prev) => [...prev.slice(-14), canvas.toDataURL('image/png')]);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    patchNotesData({ sketchDataUrl: undefined });
  };

  const handleSaveSketchToGallery = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const saveFlattened = (bgImgEl?: HTMLImageElement) => {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      const octx = out.getContext('2d');
      if (!octx) return;
      octx.fillStyle = '#f8f2e4';
      octx.fillRect(0, 0, out.width, out.height);
      if (bgImgEl && bgImgEl.naturalWidth > 0 && bgImgEl.naturalHeight > 0) {
        const scale = Math.min(out.width / bgImgEl.naturalWidth, out.height / bgImgEl.naturalHeight);
        const dw = bgImgEl.naturalWidth * scale;
        const dh = bgImgEl.naturalHeight * scale;
        const dx = (out.width - dw) / 2;
        const dy = (out.height - dh) / 2;
        octx.drawImage(bgImgEl, dx, dy, dw, dh);
      }
      octx.drawImage(canvas, 0, 0);
      const entry: NoteImageEntry = {
        id: uid(),
        title: sketchBgImage
          ? `${sketchBgImage.title || 'Picture'} (Annotated)`
          : `Sketch ${new Date().toLocaleDateString()}`,
        dataUrl: out.toDataURL('image/png'),
        createdAt: Date.now(),
      };
      patchNotesData({ images: [entry, ...images] });
      toast.success('Saved sketch to Pictures & Clippings');
    };

    if (sketchBgImage) {
      const bgEl = new window.Image();
      bgEl.onload = () => saveFlattened(bgEl);
      bgEl.onerror = () => saveFlattened();
      bgEl.src = sketchBgImage.dataUrl;
    } else {
      saveFlattened();
    }
  };

  // People CRUD
  const addPerson = () => {
    const next: NotePersonEntry = {
      id: uid(),
      name: '',
      role: '',
      location: '',
      attitude: 'neutral',
      notes: '',
    };
    patchNotesData({ people: [next, ...people] });
  };
  const updatePerson = (pid: string, patch: Partial<NotePersonEntry>) => {
    patchNotesData({ people: people.map((p) => (p.id === pid ? { ...p, ...patch } : p)) });
  };
  const removePerson = (pid: string) => {
    patchNotesData({ people: people.filter((p) => p.id !== pid) });
  };

  // Orgs & Stuff CRUD
  const addOrgItem = () => {
    const next: NoteOrgItemEntry = {
      id: uid(),
      name: '',
      kind: orgKindFilter === 'all' ? 'organization' : orgKindFilter,
      details: '',
    };
    patchNotesData({ orgsAndStuff: [next, ...orgsAndStuff] });
  };
  const updateOrgItem = (oid: string, patch: Partial<NoteOrgItemEntry>) => {
    patchNotesData({
      orgsAndStuff: orgsAndStuff.map((o) => (o.id === oid ? { ...o, ...patch } : o)),
    });
  };
  const removeOrgItem = (oid: string) => {
    patchNotesData({ orgsAndStuff: orgsAndStuff.filter((o) => o.id !== oid) });
  };

  const visibleIds = orderedIds.filter((id) => !hiddenSet.has(id));
  const hiddenIds = orderedIds.filter((id) => hiddenSet.has(id));

  const filteredPeople = people.filter((p) => {
    const q = peopleSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.role ?? '').toLowerCase().includes(q) ||
      (p.location ?? '').toLowerCase().includes(q) ||
      (p.notes ?? '').toLowerCase().includes(q)
    );
  });

  const filteredOrgs = orgsAndStuff.filter((o) => {
    if (orgKindFilter !== 'all' && o.kind !== orgKindFilter) return false;
    const q = orgSearch.trim().toLowerCase();
    if (!q) return true;
    return o.name.toLowerCase().includes(q) || (o.details ?? '').toLowerCase().includes(q);
  });

  const renderWidgetBody = (id: NoteWidgetId) => {
    switch (id) {
      case 'general':
        return (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="italic text-ink-faded">
                Session log, plot hooks, clues, and character thoughts.
              </span>
              <button
                type="button"
                onClick={() => {
                  const stamp = `\n--- Session (${new Date().toLocaleDateString()}) ---\n`;
                  update(c.id, { notes: (c.notes ?? '') + stamp });
                }}
                className="rounded-sm border border-ink/30 bg-parchment-light px-2 py-0.5 text-[0.65rem] font-display text-ink-faded hover:text-oxblood-deep"
              >
                + Session Header
              </button>
            </div>
            <textarea
              value={c.notes ?? ''}
              onChange={(e) => update(c.id, { notes: e.target.value })}
              rows={7}
              placeholder="Write general campaign notes, reminders, rumors, or backstory..."
              className="w-full rounded-sm border border-ink/30 bg-parchment-light p-2.5 font-script text-sm text-ink focus:outline-none focus:ring-1 focus:ring-oxblood"
            />
          </div>
        );

      case 'people':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative flex-1 min-w-[140px]">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faded" />
                <Input
                  value={peopleSearch}
                  onChange={(e) => setPeopleSearch(e.target.value)}
                  placeholder="Search people..."
                  className="h-7 pl-7 text-xs bg-parchment-light"
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={addPerson}
                className="h-7 px-2.5 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
              >
                <Plus className="mr-1 h-3 w-3" /> Add Person
              </Button>
            </div>
            {filteredPeople.length === 0 ? (
              <p className="text-xs italic text-ink-faded">
                {people.length === 0 ? 'No people recorded yet. Track NPCs, allies, patrons, and rivals here.' : 'No matching people.'}
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredPeople.map((p) => {
                  const att = ATTITUDE_STYLES[p.attitude ?? 'neutral'];
                  return (
                    <div key={p.id} className="stat-block rounded-sm p-2 space-y-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Input
                          value={p.name}
                          onChange={(e) => updatePerson(p.id, { name: e.target.value })}
                          placeholder="Name (e.g. Volo, Lord Neverember)"
                          className="h-7 flex-1 min-w-[130px] font-display text-sm bg-parchment-light"
                        />
                        <select
                          value={p.attitude ?? 'neutral'}
                          onChange={(e) =>
                            updatePerson(p.id, {
                              attitude: e.target.value as NotePersonEntry['attitude'],
                            })
                          }
                          className={cn(
                            'h-7 rounded-sm border px-1.5 text-[0.68rem] font-display font-semibold',
                            att.cls,
                          )}
                        >
                          <option value="ally">Ally</option>
                          <option value="neutral">Neutral</option>
                          <option value="enemy">Enemy</option>
                          <option value="unknown">Unknown</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => removePerson(p.id)}
                          className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                          title="Remove person"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <Input
                          value={p.role ?? ''}
                          onChange={(e) => updatePerson(p.id, { role: e.target.value })}
                          placeholder="Role / Title"
                          className="h-6 text-xs bg-parchment-light"
                        />
                        <Input
                          value={p.location ?? ''}
                          onChange={(e) => updatePerson(p.id, { location: e.target.value })}
                          placeholder="Location / Faction"
                          className="h-6 text-xs bg-parchment-light"
                        />
                      </div>
                      <textarea
                        value={p.notes ?? ''}
                        onChange={(e) => updatePerson(p.id, { notes: e.target.value })}
                        rows={2}
                        placeholder="Details, debts, appearance, secrets..."
                        className="w-full rounded-sm border border-ink/25 bg-parchment-light p-1.5 text-xs text-ink"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'orgs':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative flex-1 min-w-[120px]">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faded" />
                <Input
                  value={orgSearch}
                  onChange={(e) => setOrgSearch(e.target.value)}
                  placeholder="Search orgs & stuff..."
                  className="h-7 pl-7 text-xs bg-parchment-light"
                />
              </div>
              <select
                value={orgKindFilter}
                onChange={(e) => setOrgKindFilter(e.target.value as NoteOrgItemEntry['kind'] | 'all')}
                className="h-7 rounded-sm border border-ink/35 bg-parchment-light px-1.5 text-xs"
              >
                <option value="all">All Types</option>
                {ORG_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>{k.label}</option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                onClick={addOrgItem}
                className="h-7 px-2.5 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
              >
                <Plus className="mr-1 h-3 w-3" /> Add Entry
              </Button>
            </div>
            {filteredOrgs.length === 0 ? (
              <p className="text-xs italic text-ink-faded">
                {orgsAndStuff.length === 0 ? 'No organizations, places, quests, or stuff listed yet.' : 'No matching entries.'}
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredOrgs.map((o) => (
                  <div key={o.id} className="stat-block rounded-sm p-2 space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Input
                        value={o.name}
                        onChange={(e) => updateOrgItem(o.id, { name: e.target.value })}
                        placeholder="Name (e.g. Harpers, The Yawning Portal, Mysterious Key)"
                        className="h-7 flex-1 min-w-[140px] font-display text-sm bg-parchment-light"
                      />
                      <select
                        value={o.kind}
                        onChange={(e) =>
                          updateOrgItem(o.id, { kind: e.target.value as NoteOrgItemEntry['kind'] })
                        }
                        className="h-7 rounded-sm border border-ink/35 bg-parchment px-1.5 text-[0.68rem] font-display text-oxblood-deep"
                      >
                        {ORG_KINDS.map((k) => (
                          <option key={k.value} value={k.value}>{k.label}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeOrgItem(o.id)}
                        className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                        title="Remove entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      value={o.details ?? ''}
                      onChange={(e) => updateOrgItem(o.id, { details: e.target.value })}
                      rows={2}
                      placeholder="Goals, members, clues, location, rewards..."
                      className="w-full rounded-sm border border-ink/25 bg-parchment-light p-1.5 text-xs text-ink"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'sketchpad':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setTool('pen')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-display',
                  tool === 'pen'
                    ? 'border-oxblood bg-oxblood text-primary-foreground'
                    : 'border-ink/30 bg-parchment-light text-ink-faded',
                )}
              >
                <PenTool className="h-3 w-3" /> Pen
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-display',
                  tool === 'eraser'
                    ? 'border-oxblood bg-oxblood text-primary-foreground'
                    : 'border-ink/30 bg-parchment-light text-ink-faded',
                )}
              >
                <Eraser className="h-3 w-3" /> Eraser
              </button>

              <div className="flex items-center gap-1 px-1">
                {PEN_COLORS.map((col) => (
                  <button
                    key={col.value}
                    type="button"
                    onClick={() => {
                      setPenColor(col.value);
                      setTool('pen');
                    }}
                    title={col.label}
                    className={cn(
                      'h-4 w-4 rounded-full border transition-transform',
                      penColor === col.value && tool === 'pen'
                        ? 'scale-125 ring-2 ring-oxblood border-parchment'
                        : 'border-ink/40',
                    )}
                    style={{ backgroundColor: col.value }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1">
                {BRUSH_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setBrushSize(sz)}
                    className={cn(
                      'rounded-sm border px-1.5 py-0.2 text-[0.62rem] font-mono',
                      brushSize === sz
                        ? 'border-ink bg-ink text-parchment'
                        : 'border-ink/30 bg-parchment-light text-ink-faded',
                    )}
                  >
                    {sz}px
                  </button>
                ))}
              </div>

              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  disabled={undoStack.length === 0}
                  onClick={handleUndoSketch}
                  className="rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-ink-faded hover:text-ink disabled:opacity-35"
                  title="Undo last stroke"
                >
                  <Undo2 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveSketchToGallery}
                  className="inline-flex items-center gap-1 rounded-sm border border-forest/50 bg-forest/15 px-2 py-0.5 font-display text-[0.65rem] font-semibold text-forest hover:bg-forest hover:text-primary-foreground transition-colors"
                  title="Snapshot this sketch into Pictures & Clippings"
                >
                  <Camera className="h-3 w-3" /> Save to Pictures
                </button>
                <button
                  type="button"
                  onClick={handleClearSketch}
                  className="rounded-sm border border-oxblood/40 bg-parchment-light px-1.5 py-0.5 text-[0.65rem] font-display text-oxblood-deep hover:bg-oxblood/10"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Background Picture Selector (from Pictures & Clippings) */}
            {images.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[0.65rem] font-display uppercase tracking-wider text-ink-faded">
                  Background:
                </span>
                <select
                  value={notesData.sketchBackgroundImageId ?? ''}
                  onChange={(e) =>
                    patchNotesData({ sketchBackgroundImageId: e.target.value || undefined })
                  }
                  className="h-6 max-w-[220px] rounded-sm border border-ink/30 bg-parchment-light px-1.5 text-xs text-ink"
                >
                  <option value="">— Blank Parchment —</option>
                  {images.map((im) => (
                    <option key={im.id} value={im.id}>
                      {im.title || 'Untitled Picture'}
                    </option>
                  ))}
                </select>
                {sketchBgImage && (
                  <button
                    type="button"
                    onClick={() => patchNotesData({ sketchBackgroundImageId: undefined })}
                    className="inline-flex items-center gap-0.5 rounded-sm border border-ink/30 bg-parchment-light px-1.5 py-0.5 text-[0.62rem] text-ink-faded hover:text-oxblood-deep"
                    title="Remove background picture"
                  >
                    <X className="h-3 w-3" /> Remove
                  </button>
                )}
              </div>
            )}

            <div className="relative rounded-sm border border-ink/35 bg-[#f8f2e4] overflow-hidden shadow-inner">
              {sketchBgImage && (
                <img
                  src={sketchBgImage.dataUrl}
                  alt={sketchBgImage.title ?? 'Sketch background'}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
                />
              )}
              <canvas
                ref={canvasRef}
                width={800}
                height={420}
                onPointerDown={handleCanvasDown}
                onPointerMove={handleCanvasMove}
                onPointerUp={handleCanvasUp}
                onPointerCancel={handleCanvasUp}
                className="relative z-10 w-full h-[280px] sm:h-[340px] touch-none cursor-crosshair block bg-transparent"
              />
            </div>
            <p className="text-[0.65rem] italic text-ink-faded">
              {sketchBgImage
                ? `Drawing on top of "${sketchBgImage.title || 'Picture'}". Eraser removes only your strokes; Save to Pictures flattens them together.`
                : 'Draw maps, symbols, or puzzles with mouse, stylus, or touch — auto-saved to your character sheet.'}
            </p>
          </div>
        );

      case 'images':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                onClick={handlePasteButton}
                className="h-7 px-2.5 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
              >
                <ClipboardPaste className="mr-1 h-3.5 w-3.5" /> Paste from Clipboard
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="h-7 px-2.5 text-xs border-ink/35 bg-parchment-light hover:bg-secondary font-display"
              >
                <Upload className="mr-1 h-3.5 w-3.5" /> Upload Image
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void addImageFromBlob(file, file.name.replace(/\.[^.]+$/, ''));
                  }
                  e.target.value = '';
                }}
              />
              <span className="text-[0.65rem] italic text-ink-faded">
                Tip: Press <kbd className="rounded border border-ink/30 px-1 font-mono text-[0.6rem]">Ctrl+V</kbd> anywhere on Notes to paste a screenshot.
              </span>
            </div>

            {images.length === 0 ? (
              <div className="rounded-sm border border-dashed border-ink/30 bg-parchment-light/50 p-6 text-center text-xs italic text-ink-faded">
                No pictures yet. Paste a map, handout, or NPC portrait with Ctrl+V or upload an image.
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {images.map((img) => (
                  <div key={img.id} className="stat-block rounded-sm p-1.5 space-y-1.5">
                    <div
                      onClick={() => setLightboxImg(img)}
                      className="cursor-zoom-in rounded-sm overflow-hidden border border-ink/20 bg-parchment-light aspect-video flex items-center justify-center"
                      title="Click to enlarge"
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.title ?? 'Note picture'}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <Input
                        value={img.title ?? ''}
                        onChange={(e) =>
                          patchNotesData({
                            images: images.map((im) =>
                              im.id === img.id ? { ...im, title: e.target.value } : im,
                            ),
                          })
                        }
                        placeholder="Caption..."
                        className="h-6 flex-1 text-xs bg-parchment-light"
                      />
                      <button
                        type="button"
                        onClick={() => handleLoadPictureToSketchpad(img)}
                        className={cn(
                          'rounded p-1 transition-colors',
                          notesData.sketchBackgroundImageId === img.id
                            ? 'bg-oxblood text-primary-foreground'
                            : 'text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10',
                        )}
                        title="Draw on top of this picture in Drawing Pad"
                      >
                        <PenTool className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patchNotesData({
                            images: images.filter((im) => im.id !== img.id),
                            sketchBackgroundImageId:
                              notesData.sketchBackgroundImageId === img.id
                                ? undefined
                                : notesData.sketchBackgroundImageId,
                          })
                        }
                        className="rounded p-1 text-ink-faded hover:text-oxblood-deep hover:bg-oxblood/10"
                        title="Delete picture"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      value={img.description ?? ''}
                      onChange={(e) =>
                        patchNotesData({
                          images: images.map((im) =>
                            im.id === img.id ? { ...im, description: e.target.value } : im,
                          ),
                        })
                      }
                      placeholder="Description / notes (synced with Investigation Board)..."
                      rows={2}
                      className="w-full rounded-sm border border-ink/25 bg-parchment-light px-2 py-1 text-[0.7rem] text-ink placeholder:text-ink-faded/70 focus:outline-none focus:ring-1 focus:ring-oxblood"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
    }
  };

  const viewMode = notesData.viewMode ?? 'panels';
  const boardCount = notesData.boards?.length ?? 0;

  return (
    <div className="space-y-3">
      {/* View Switcher: Panels View vs Investigation Board */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center rounded-sm border border-ink/35 bg-parchment-light p-0.5 shadow-sm">
          <button
            type="button"
            onClick={() => patchNotesData({ viewMode: 'panels' })}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-display text-xs transition-colors',
              viewMode === 'panels'
                ? 'bg-oxblood text-primary-foreground font-semibold'
                : 'text-ink-faded hover:text-ink',
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Panels View
          </button>
          <button
            type="button"
            onClick={() => patchNotesData({ viewMode: 'board' })}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-display text-xs transition-colors',
              viewMode === 'board'
                ? 'bg-oxblood text-primary-foreground font-semibold'
                : 'text-ink-faded hover:text-ink',
            )}
          >
            <Network className="h-3.5 w-3.5" />
            Investigation Board
            {boardCount > 1 && (
              <span className="rounded-sm bg-parchment/20 px-1 text-[0.62rem] font-mono">
                {boardCount}
              </span>
            )}
          </button>
        </div>
        {viewMode === 'board' && (
          <span className="text-[0.68rem] italic text-ink-faded">
            {sheetEditMode
              ? 'Edit Mode: drag cards, drop onto groups to stack, click link icons to draw strings.'
              : 'Drag cards to arrange, drag background to pan, scroll to zoom, click any card to inspect.'}
          </span>
        )}
      </div>

      {viewMode === 'board' ? (
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm font-display text-ink-faded">
              Loading Investigation Board…
            </div>
          }
        >
          <InvestigationBoardView character={c} />
        </Suspense>
      ) : (
      <>
      {/* Always-Draggable Masonry Notes Layout (Zero Row Gaps + Live Drag Preview) */}
      {visibleIds.length === 0 ? (
        <div className="parchment-panel rounded-md p-8 text-center space-y-2">
          <p className="text-sm italic text-ink-faded">All note panels are hidden.</p>
          <Button size="sm" onClick={() => patchLayout({ hidden: [] })} className="bg-oxblood text-primary-foreground">
            Show All Panels
          </Button>
        </div>
      ) : (
        (() => {
          const displayIds = liveOrder ?? visibleIds;
          const segments = buildMasonrySegments(displayIds, getWidth);

          const renderNoteCard = (id: NoteWidgetId) => {
            const meta = NOTE_WIDGET_BY_ID.get(id)!;
            const Icon = meta.icon;
            const isCollapsed = collapsedSet.has(id);
            const width = getWidth(id);
            const isDragging = draggedId === id;

            return (
              <section
                key={id}
                data-dnd-note={id}
                draggable={dragArmedId === id}
                onDragStart={(e) => {
                  if (dragArmedId !== id) {
                    e.preventDefault();
                    return;
                  }
                  setDraggedId(id);
                  liveOrderRef.current = visibleIds;
                  setLiveOrder(visibleIds);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', id);
                }}
                onDragEnter={(e) => {
                  if (!draggedId || draggedId === id) return;
                  e.preventDefault();
                  setLiveOrder((cur) => {
                    const next = moveItemToTarget(cur ?? visibleIds, draggedId, id);
                    liveOrderRef.current = next;
                    return next;
                  });
                }}
                onDragOver={(e) => {
                  if (!draggedId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  commitLiveOrder();
                }}
                onDragEnd={() => {
                  liveOrderRef.current = null;
                  setDraggedId(null);
                  setLiveOrder(null);
                  setDragArmedId(null);
                }}
                onMouseUp={() => {
                  if (dragArmedId === id) setDragArmedId(null);
                }}
                onTouchStart={(e) => {
                  startTouchHoldDrag(e, {
                    onActivate: () => {
                      setDraggedId(id);
                      liveOrderRef.current = visibleIds;
                      setLiveOrder(visibleIds);
                    },
                    onMove: (clientX, clientY) => {
                      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
                      const targetId = el?.closest('[data-dnd-note]')?.getAttribute('data-dnd-note') as NoteWidgetId | null;
                      if (targetId && targetId !== id) {
                        setLiveOrder((cur) => {
                          const next = moveItemToTarget(cur ?? visibleIds, id, targetId);
                          liveOrderRef.current = next;
                          return next;
                        });
                      }
                    },
                    onEnd: () => commitLiveOrder(),
                  });
                }}
                className={cn(
                  'parchment-panel rounded-md p-3 transition-all',
                  isDragging &&
                    'ring-2 ring-dashed ring-oxblood border-oxblood bg-oxblood/5 opacity-80 shadow-md',
                )}
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        onMouseDown={() => setDragArmedId(id)}
                        className="cursor-grab active:cursor-grabbing text-ink-faded hover:text-oxblood-deep select-none"
                        title="Drag to reorder"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                      <button
                        type="button"
                        onMouseDown={() => setDragArmedId(id)}
                        onClick={() => toggleCollapsed(id)}
                        className="flex items-center gap-1.5 text-left font-display text-sm text-oxblood-deep hover:opacity-80 select-none cursor-pointer"
                        title="Click to minimize/expand, or drag to reorder"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="h-4 w-4 text-ink-faded shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-ink-faded shrink-0" />
                        )}
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{meta.label}</span>
                      </button>
                      {isDragging && (
                        <span className="rounded-sm bg-oxblood px-1.5 py-0.5 text-[0.6rem] font-display uppercase tracking-wider text-primary-foreground">
                          Drop here
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleWidth(id)}
                        className="rounded-sm border border-ink/25 bg-parchment-light p-1 text-ink-faded hover:text-ink hover:bg-secondary"
                        title={width === 'full' ? 'Switch to half width' : 'Switch to full width'}
                      >
                        {width === 'full' ? (
                          <Columns2 className="h-3 w-3" />
                        ) : (
                          <Maximize2 className="h-3 w-3" />
                        )}
                      </button>
                      {sheetEditMode && (
                        <button
                          type="button"
                          onClick={() => toggleHidden(id)}
                          className="rounded-sm border border-ink/25 bg-parchment-light p-1 text-ink-faded hover:text-oxblood-deep hover:border-oxblood/40"
                          title={`Hide ${meta.label}`}
                        >
                          <EyeOff className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {!isCollapsed && (
                    <>
                      <div className="ink-divider my-2" />
                      {renderWidgetBody(id)}
                    </>
                  )}
                </div>
              </section>
            );
          };

          return (
            <div
              className="space-y-3"
              onDragOver={(e) => {
                if (draggedId) e.preventDefault();
              }}
              onDrop={(e) => {
                if (draggedId) {
                  e.preventDefault();
                  commitLiveOrder();
                }
              }}
            >
              {segments.map((seg, sIdx) =>
                seg.kind === 'full' ? (
                  <div key={seg.id}>{renderNoteCard(seg.id)}</div>
                ) : (
                  <div key={`pair-${sIdx}`} className="grid gap-3 lg:grid-cols-2 items-start">
                    <div className="space-y-3">{seg.left.map(renderNoteCard)}</div>
                    <div className="space-y-3">{seg.right.map(renderNoteCard)}</div>
                  </div>
                ),
              )}
            </div>
          );
        })()
      )}

      {/* Unhide Hidden Panels Bar at Bottom (visible in Edit Mode) */}
      {sheetEditMode && hiddenIds.length > 0 && visibleIds.length > 0 && (
        <div className="rounded-md border border-dashed border-ink/30 bg-parchment-light/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-[0.7rem] uppercase tracking-wider text-ink-faded">
              Hidden Panels:
            </span>
            {hiddenIds.map((id) => {
              const meta = NOTE_WIDGET_BY_ID.get(id)!;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleHidden(id)}
                  className="inline-flex items-center gap-1 rounded-sm border border-ink/30 bg-parchment px-2 py-0.5 text-xs font-display text-ink hover:border-oxblood/50 hover:text-oxblood-deep"
                  title={`Unhide ${meta.label}`}
                >
                  <Plus className="h-3 w-3" /> {meta.shortLabel}
                </button>
              );
            })}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => patchLayout({ hidden: [] })}
            className="h-6 px-2 text-[0.7rem] font-display border-ink/35 bg-parchment hover:bg-secondary"
          >
            <Eye className="mr-1 h-3 w-3" /> Show All
          </Button>
        </div>
      )}
      </>
      )}

      {/* Lightbox Modal for Enlarged Pictures */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] parchment-card rounded-md p-3 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm text-ink">{lightboxImg.title || 'Picture'}</span>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                className="rounded p-1 text-ink-faded hover:text-oxblood-deep"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={lightboxImg.dataUrl}
              alt={lightboxImg.title ?? 'Enlarged picture'}
              className="max-h-[74vh] max-w-full object-contain rounded-sm"
            />
            {lightboxImg.description && (
              <p className="text-xs text-ink-faded whitespace-pre-wrap px-1">
                {lightboxImg.description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
