import { Button } from '@/components/ui/button';
import { PenTool, X } from 'lucide-react';

export interface LightboxImageInfo {
  title: string;
  url: string;
  description?: string;
  imageId?: string;
}

interface BoardLightboxProps {
  image: LightboxImageInfo;
  onClose: () => void;
  onDrawOver: (imageId: string, title: string) => void;
}

export const BoardLightbox = ({ image, onClose, onDrawOver }: BoardLightboxProps) => (
  <div
    onClick={onClose}
    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative max-w-4xl max-h-[90vh] parchment-card rounded-md p-3 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-sm text-ink">{image.title}</span>
        <div className="flex items-center gap-1.5">
          {image.imageId && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onDrawOver(image.imageId!, image.title)}
              className="h-7 px-2 text-xs border-ink/30 gap-1"
            >
              <PenTool className="h-3 w-3" /> Draw Over
            </Button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-ink-faded hover:text-oxblood-deep"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <img
        src={image.url}
        alt={image.title}
        className="max-h-[74vh] max-w-full object-contain rounded-sm"
      />
      {image.description && (
        <p className="text-xs text-ink-faded whitespace-pre-wrap px-1">{image.description}</p>
      )}
    </div>
  </div>
);
