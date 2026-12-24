import type { InvestigationEdgeColor, NoteOrgItemEntry } from '@/lib/types';

export const CARD_W = 200;
export const CARD_MIN_H = 68;
export const GROUP_HEADER_H = 54;
export const MEMBER_H = 54;
export const MEMBER_GAP = 6;
export const STACK_PAD_TOP = 8;
export const STACK_PAD_BOTTOM = 10;
export const NESTED_STACK_PAD_TOP = 6;
export const NESTED_STACK_PAD_BOTTOM = 6;

export const EDGE_COLORS: Record<
  InvestigationEdgeColor,
  {
    label: string;
    stroke: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    dot: string;
  }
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

export const ZONE_COLORS: Record<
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

export const ATTITUDE_STYLES: Record<string, string> = {
  ally: 'bg-forest/15 text-forest border-forest/40',
  neutral: 'bg-ink/10 text-ink border-ink/30',
  enemy: 'bg-oxblood/15 text-oxblood-deep border-oxblood/40',
  unknown: 'bg-gold/20 text-amber-900 border-amber-700/40',
};

export const ORG_KINDS: { value: NoteOrgItemEntry['kind']; label: string }[] = [
  { value: 'organization', label: 'Organization' },
  { value: 'place', label: 'Place' },
  { value: 'item', label: 'Item / Clue' },
  { value: 'quest', label: 'Quest' },
  { value: 'other', label: 'Other' },
];

export interface ResolvedNodeInfo {
  title: string;
  subtitle?: string;
  notes?: string;
  badge: string;
  badgeCls: string;
  imageUrl?: string;
  missing?: boolean;
}

export function pointInPolygon(px: number, py: number, pts: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function compressBoardImageBlob(blob: Blob, maxWidth = 1280): Promise<string> {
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
