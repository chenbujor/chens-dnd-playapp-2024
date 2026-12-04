import { useEffect, useRef, useState } from 'react';
import type { NoteImageEntry } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Eraser, PenTool, Trash2, Undo2, X } from 'lucide-react';

const PEN_COLORS = [
  { label: 'Ink', value: '#2a1f16' },
  { label: 'Oxblood', value: '#8b2635' },
  { label: 'Royal', value: '#254e7a' },
  { label: 'Forest', value: '#2f5d3a' },
  { label: 'Gold', value: '#b8860b' },
  { label: 'Parchment (Background)', value: '#f8f2e4' },
];

const BRUSH_SIZES = [2, 4, 8, 14];
const CANVAS_W = 960;
const CANVAS_H = 540;

interface Props {
  images: NoteImageEntry[];
  initialBgImageId?: string;
  initialTitle?: string;
  onClose: () => void;
  onSaveNew: (dataUrl: string, title: string) => void;
  onReplaceExisting?: (imageId: string, dataUrl: string, title: string) => void;
}

export const BoardSketchModal = ({
  images,
  initialBgImageId,
  initialTitle,
  onClose,
  onSaveNew,
  onReplaceExisting,
}: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const [title, setTitle] = useState(
    initialTitle || `Sketch ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
  );
  const [bgImageId, setBgImageId] = useState<string>(initialBgImageId ?? '');
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState(PEN_COLORS[0].value);
  const [brushSize, setBrushSize] = useState(4);
  const [undoStack, setUndoStack] = useState<string[]>([]);

  const bgImage = bgImageId ? images.find((i) => i.id === bgImageId) : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const pushUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setUndoStack((prev) => [...prev.slice(-19), canvas.toDataURL('image/png')]);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    pushUndo();
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    lastPtRef.current = pt;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = penColor;
    }
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (tool === 'eraser' ? brushSize * 2.4 : brushSize) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getCanvasPoint(e);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = brushSize * 2.4;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = brushSize;
    }
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevUrl = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new window.Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = prevUrl;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    pushUndo();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const flattenCanvas = (): Promise<string> => {
    return new Promise((resolve) => {
      const strokeCanvas = canvasRef.current;
      const out = document.createElement('canvas');
      out.width = CANVAS_W;
      out.height = CANVAS_H;
      const ctx = out.getContext('2d');
      if (!ctx || !strokeCanvas) {
        resolve(strokeCanvas?.toDataURL('image/png') ?? '');
        return;
      }
      // Fill warm parchment base
      ctx.fillStyle = '#f8f2e4';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      const finish = () => {
        ctx.drawImage(strokeCanvas, 0, 0, CANVAS_W, CANVAS_H);
        resolve(out.toDataURL('image/jpeg', 0.88));
      };

      if (bgImage) {
        const img = new window.Image();
        img.onload = () => {
          const scale = Math.min(CANVAS_W / img.width, CANVAS_H / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (CANVAS_W - dw) / 2, (CANVAS_H - dh) / 2, dw, dh);
          finish();
        };
        img.onerror = finish;
        img.src = bgImage.dataUrl;
      } else {
        finish();
      }
    });
  };

  const handleSave = async (replace: boolean) => {
    const dataUrl = await flattenCanvas();
    const cleanTitle = title.trim() || 'Sketch';
    if (replace && bgImageId && onReplaceExisting) {
      onReplaceExisting(bgImageId, dataUrl, cleanTitle);
    } else {
      onSaveNew(dataUrl, cleanTitle);
    }
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl parchment-card rounded-md p-3 flex flex-col gap-2.5 shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <PenTool className="h-4 w-4 text-oxblood-deep shrink-0" />
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Drawing title..."
              className="h-7 max-w-xs text-xs font-display bg-parchment-light"
            />
            {images.length > 0 && (
              <select
                value={bgImageId}
                onChange={(e) => setBgImageId(e.target.value)}
                className="h-7 rounded-sm border border-ink/35 bg-parchment-light px-2 text-xs"
                title="Optional background picture to draw over"
              >
                <option value="">Blank Parchment</option>
                {images.map((im) => (
                  <option key={im.id} value={im.id}>
                    Draw over: {im.title || 'Picture'}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-ink-faded hover:text-oxblood-deep"
            title="Close (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawing Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-ink/20 bg-parchment-light px-2.5 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-sm border border-ink/30 bg-parchment p-0.5">
              <button
                type="button"
                onClick={() => setTool('pen')}
                className={cn(
                  'rounded-sm px-2 py-0.5 inline-flex items-center gap-1 font-display text-xs',
                  tool === 'pen' ? 'bg-oxblood text-primary-foreground' : 'text-ink-faded hover:text-ink',
                )}
              >
                <PenTool className="h-3 w-3" /> Pen
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                className={cn(
                  'rounded-sm px-2 py-0.5 inline-flex items-center gap-1 font-display text-xs',
                  tool === 'eraser' ? 'bg-oxblood text-primary-foreground' : 'text-ink-faded hover:text-ink',
                )}
              >
                <Eraser className="h-3 w-3" /> Eraser
              </button>
            </div>

            <div className="flex items-center gap-1">
              {PEN_COLORS.map((pc) => (
                <button
                  key={pc.value}
                  type="button"
                  onClick={() => {
                    setPenColor(pc.value);
                    setTool('pen');
                  }}
                  title={pc.label}
                  className={cn(
                    'h-5 w-5 rounded-full border-2 transition-transform',
                    tool === 'pen' && penColor === pc.value
                      ? 'border-oxblood scale-110 ring-1 ring-oxblood'
                      : 'border-ink/40',
                  )}
                  style={{ backgroundColor: pc.value }}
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
                    'h-6 w-6 rounded-sm border flex items-center justify-center',
                    brushSize === sz
                      ? 'border-oxblood bg-oxblood/15'
                      : 'border-ink/25 bg-parchment hover:border-ink/50',
                  )}
                  title={`Brush size ${sz}`}
                >
                  <span
                    className="rounded-full bg-ink block"
                    style={{ width: Math.min(14, sz + 2), height: Math.min(14, sz + 2) }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              className="h-7 px-2 text-xs border-ink/30 gap-1"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleClear}
              className="h-7 px-2 text-xs border-ink/30 gap-1"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </Button>
          </div>
        </div>

        {/* Canvas Area (transparent stroke layer over parchment or chosen background picture) */}
        <div className="relative rounded-sm border-2 border-ink/35 overflow-hidden bg-[#f8f2e4] aspect-video w-full">
          {bgImage && (
            <img
              src={bgImage.dataUrl}
              alt={bgImage.title || 'Background'}
              draggable={false}
              className="pointer-events-none select-none absolute inset-0 h-full w-full object-contain"
            />
          )}
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative z-10 h-full w-full touch-none cursor-crosshair"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onClose} className="h-8 px-3 text-xs">
            Cancel
          </Button>
          {bgImageId && onReplaceExisting && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleSave(true)}
              className="h-8 px-3 text-xs border-oxblood/50 text-oxblood-deep hover:bg-oxblood/10 font-display"
            >
              Update Existing Picture
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => void handleSave(false)}
            className="h-8 px-3 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
          >
            Save &amp; Pin to Board
          </Button>
        </div>
      </div>
    </div>
  );
};
