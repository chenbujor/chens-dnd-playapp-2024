import { useEffect, useState } from 'react';

export type AppThemeId =
  | 'parchment'
  | 'midnight-arcane'
  | 'crimson-dungeon'
  | 'emerald-feywild'
  | 'shadowfell-slate'
  | 'astral-grimoire';

export type AppWallpaperId =
  | 'default'
  | 'none'
  | 'hex-grid'
  | 'cartographer'
  | 'starlight'
  | 'dungeon-stone'
  | 'dot-grid'
  | 'arcane-diamond'
  | 'custom';

export interface ThemeColorOverrides {
  /** Page / canvas background (#rrggbb) */
  background?: string;
  /** Card / panel surface (#rrggbb) */
  card?: string;
  /** Primary accent / buttons / crimson headers (#rrggbb) */
  accent?: string;
  /** Secondary highlight / gold trim (#rrggbb) */
  highlight?: string;
  /** Primary text / ink (#rrggbb) */
  ink?: string;
}

export interface AppThemeConfig {
  themeId: AppThemeId;
  wallpaperId: AppWallpaperId;
  customWallpaperDataUrl?: string;
  /** 0.08 to 0.80 — controls intensity of pattern or custom wallpaper image */
  wallpaperOpacity: number;
  /** Optional per-part color overrides layered on top of the selected base theme */
  colorOverrides?: ThemeColorOverrides;
}

export interface ThemeMeta {
  id: AppThemeId;
  name: string;
  subtitle: string;
  mode: 'light' | 'dark';
  /** Default hex palette: [background, card, accent, highlight, ink] */
  swatches: [string, string, string, string, string];
  defaultWallpaper: Exclude<AppWallpaperId, 'default' | 'custom'>;
}

export const APP_THEMES: ThemeMeta[] = [
  {
    id: 'parchment',
    name: 'Classic Parchment',
    subtitle: 'Aged vellum, oxblood ink & burnished gold',
    mode: 'light',
    swatches: ['#e8dec8', '#f4ecdc', '#7a1f28', '#bd8b28', '#191006'],
    defaultWallpaper: 'cartographer',
  },
  {
    id: 'emerald-feywild',
    name: 'Emerald Feywild',
    subtitle: 'Misty moss vellum, sylvan green & sunlit amber',
    mode: 'light',
    swatches: ['#dce5d8', '#edf3ea', '#1e5b3a', '#c28a24', '#0b1e14'],
    defaultWallpaper: 'cartographer',
  },
  {
    id: 'astral-grimoire',
    name: 'Astral Grimoire',
    subtitle: 'Pale lilac parchment, imperial plum & gold',
    mode: 'light',
    swatches: ['#e6e0ee', '#f3eff9', '#5a2678', '#b88826', '#1a0e26'],
    defaultWallpaper: 'starlight',
  },
  {
    id: 'midnight-arcane',
    name: 'Midnight Arcane',
    subtitle: 'Deep astral indigo, starlight gold & sapphire',
    mode: 'dark',
    swatches: ['#101626', '#192238', '#d4a345', '#5b8ef0', '#efe8d8'],
    defaultWallpaper: 'starlight',
  },
  {
    id: 'crimson-dungeon',
    name: 'Crimson Dungeon',
    subtitle: 'Basalt stone, ember crimson & antique brass',
    mode: 'dark',
    swatches: ['#161214', '#221a1d', '#c9434d', '#d69c3e', '#efe6d8'],
    defaultWallpaper: 'dungeon-stone',
  },
  {
    id: 'shadowfell-slate',
    name: 'Shadowfell Slate',
    subtitle: 'Mist-touched charcoal, silver ink & spectral teal',
    mode: 'dark',
    swatches: ['#151a1e', '#1f262c', '#4ea89e', '#d1b56b', '#e5ecf0'],
    defaultWallpaper: 'hex-grid',
  },
];

export interface WallpaperMeta {
  id: Exclude<AppWallpaperId, 'custom'>;
  name: string;
  description: string;
}

export const APP_WALLPAPERS: WallpaperMeta[] = [
  { id: 'default', name: 'Theme Default', description: 'Matches the base theme' },
  { id: 'cartographer', name: 'Cartographer Grid', description: 'Map lines & crosshairs' },
  { id: 'hex-grid', name: 'Tabletop Hex Map', description: 'Classic overland hexes' },
  { id: 'starlight', name: 'Starlight Astral', description: 'Constellations & rings' },
  { id: 'dungeon-stone', name: 'Dungeon Masonry', description: 'Carved stone courses' },
  { id: 'dot-grid', name: 'Journal Dot Grid', description: 'Subtle campaign dots' },
  { id: 'arcane-diamond', name: 'Arcane Lattice', description: 'Diamond filigree mesh' },
  { id: 'none', name: 'Clean Gradient', description: 'No pattern overlay' },
];

const STORAGE_KEY = 'codex-app-theme-v1';

const DEFAULT_CONFIG: AppThemeConfig = {
  themeId: 'parchment',
  wallpaperId: 'default',
  wallpaperOpacity: 0.32,
};

const OVERRIDE_CSS_VARS = [
  '--background',
  '--parchment',
  '--parchment-dark',
  '--body-bg-image',
  '--card',
  '--popover',
  '--parchment-light',
  '--secondary',
  '--muted',
  '--border',
  '--input',
  '--gradient-parchment',
  '--gradient-aged',
  '--primary',
  '--primary-foreground',
  '--oxblood',
  '--oxblood-deep',
  '--ring',
  '--gold',
  '--gold-light',
  '--accent',
  '--accent-foreground',
  '--foreground',
  '--card-foreground',
  '--popover-foreground',
  '--ink',
  '--ink-faded',
  '--muted-foreground',
];

function hexToHslObj(hex: string): { h: number; s: number; l: number } | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      default:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

const fmtHsl = (h: number, s: number, l: number) =>
  `${h} ${Math.max(0, Math.min(100, Math.round(s)))}% ${Math.max(0, Math.min(100, Math.round(l)))}%`;

function makeSvgDataUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}")`;
}

export function getPatternCss(
  wallpaper: Exclude<AppWallpaperId, 'default' | 'custom'>,
  isDark: boolean,
): { image: string; size: string; repeat: string } {
  const stroke = isDark ? 'rgba(235, 224, 200, 0.30)' : 'rgba(62, 42, 22, 0.24)';
  const accent = isDark ? 'rgba(218, 175, 88, 0.38)' : 'rgba(139, 38, 53, 0.24)';

  if (wallpaper === 'none') {
    return { image: 'none', size: 'auto', repeat: 'repeat' };
  }
  if (wallpaper === 'cartographer') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
      <path d="M96 0H0V96" fill="none" stroke="${stroke}" stroke-width="0.7"/>
      <path d="M48 0V96M0 48H96" fill="none" stroke="${stroke}" stroke-width="0.35" stroke-dasharray="3 4"/>
      <path d="M44 48h8M48 44v8" stroke="${accent}" stroke-width="0.9"/>
      <circle cx="0" cy="0" r="2" fill="none" stroke="${accent}" stroke-width="0.8"/>
    </svg>`;
    return { image: makeSvgDataUrl(svg), size: '96px 96px', repeat: 'repeat' };
  }
  if (wallpaper === 'hex-grid') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="98" viewBox="0 0 56 98">
      <path d="M28 0L56 16.33V49L28 65.33L0 49V16.33Z M28 65.33V98 M0 49L-28 65.33 M56 49L84 65.33" fill="none" stroke="${stroke}" stroke-width="0.85"/>
    </svg>`;
    return { image: makeSvgDataUrl(svg), size: '56px 98px', repeat: 'repeat' };
  }
  if (wallpaper === 'starlight') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140">
      <circle cx="20" cy="28" r="1.3" fill="${accent}"/>
      <circle cx="88" cy="18" r="0.9" fill="${stroke}"/>
      <circle cx="118" cy="64" r="1.4" fill="${accent}"/>
      <circle cx="46" cy="82" r="1" fill="${stroke}"/>
      <circle cx="14" cy="116" r="0.9" fill="${stroke}"/>
      <circle cx="98" cy="118" r="1.1" fill="${accent}"/>
      <path d="M20 28L88 18L118 64L46 82Z" fill="none" stroke="${stroke}" stroke-width="0.45" stroke-dasharray="2 5"/>
      <circle cx="70" cy="70" r="24" fill="none" stroke="${accent}" stroke-width="0.45" stroke-dasharray="3 6"/>
    </svg>`;
    return { image: makeSvgDataUrl(svg), size: '140px 140px', repeat: 'repeat' };
  }
  if (wallpaper === 'dot-grid') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="1.2" fill="${stroke}"/>
    </svg>`;
    return { image: makeSvgDataUrl(svg), size: '24px 24px', repeat: 'repeat' };
  }
  if (wallpaper === 'arcane-diamond') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
      <path d="M24 0L48 24L24 48L0 24Z" fill="none" stroke="${stroke}" stroke-width="0.7"/>
      <circle cx="24" cy="24" r="2" fill="none" stroke="${accent}" stroke-width="0.8"/>
    </svg>`;
    return { image: makeSvgDataUrl(svg), size: '48px 48px', repeat: 'repeat' };
  }
  // dungeon-stone
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60" viewBox="0 0 120 60">
    <path d="M0 0H120M0 30H120M0 0V30M60 0V30M30 30V60M90 30V60" fill="none" stroke="${stroke}" stroke-width="0.8"/>
    <rect x="4" y="4" width="52" height="22" fill="none" stroke="${stroke}" stroke-width="0.3" opacity="0.4"/>
    <rect x="34" y="34" width="52" height="22" fill="none" stroke="${stroke}" stroke-width="0.3" opacity="0.4"/>
  </svg>`;
  return { image: makeSvgDataUrl(svg), size: '120px 60px', repeat: 'repeat' };
}

/** Returns the effective hex palette for the current config (base theme + any custom overrides). */
export function getResolvedThemePalette(cfg: AppThemeConfig): {
  background: string;
  card: string;
  accent: string;
  highlight: string;
  ink: string;
  isDark: boolean;
  resolvedWallpaper: Exclude<AppWallpaperId, 'default'>;
} {
  const meta = APP_THEMES.find((t) => t.id === cfg.themeId) ?? APP_THEMES[0];
  const ov = cfg.colorOverrides ?? {};
  const background = ov.background || meta.swatches[0];
  const card = ov.card || meta.swatches[1];
  const accent = ov.accent || meta.swatches[2];
  const highlight = ov.highlight || meta.swatches[3];
  const ink = ov.ink || meta.swatches[4];
  const bgHsl = hexToHslObj(background);
  const isDark = bgHsl ? bgHsl.l < 45 : meta.mode === 'dark';
  const resolvedWallpaper: Exclude<AppWallpaperId, 'default'> =
    cfg.wallpaperId === 'default'
      ? meta.defaultWallpaper
      : cfg.wallpaperId === 'custom' && !cfg.customWallpaperDataUrl
      ? meta.defaultWallpaper
      : cfg.wallpaperId;
  return { background, card, accent, highlight, ink, isDark, resolvedWallpaper };
}

export function loadThemeConfig(): AppThemeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppThemeConfig>;
    const validTheme = APP_THEMES.some((t) => t.id === parsed.themeId)
      ? (parsed.themeId as AppThemeId)
      : 'parchment';
    const validWall: AppWallpaperId =
      parsed.wallpaperId === 'custom' && parsed.customWallpaperDataUrl
        ? 'custom'
        : APP_WALLPAPERS.some((w) => w.id === parsed.wallpaperId)
        ? (parsed.wallpaperId as AppWallpaperId)
        : 'default';
    return {
      themeId: validTheme,
      wallpaperId: validWall,
      customWallpaperDataUrl: parsed.customWallpaperDataUrl,
      wallpaperOpacity:
        typeof parsed.wallpaperOpacity === 'number'
          ? Math.max(0.08, Math.min(0.8, parsed.wallpaperOpacity))
          : 0.32,
      colorOverrides:
        parsed.colorOverrides && typeof parsed.colorOverrides === 'object'
          ? parsed.colorOverrides
          : undefined,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

const listeners = new Set<(cfg: AppThemeConfig) => void>();
let currentConfig: AppThemeConfig = loadThemeConfig();

export function applyThemeConfig(cfg: AppThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const themeMeta = APP_THEMES.find((t) => t.id === cfg.themeId) ?? APP_THEMES[0];
  root.setAttribute('data-theme', themeMeta.id);

  // Clear previous inline color overrides first so base theme CSS tokens shine through
  for (const v of OVERRIDE_CSS_VARS) {
    root.style.removeProperty(v);
  }

  const ov = cfg.colorOverrides;
  const effectiveBg = hexToHslObj(ov?.background || themeMeta.swatches[0]);
  const isDark = effectiveBg ? effectiveBg.l < 45 : themeMeta.mode === 'dark';

  if (ov?.background) {
    const bg = hexToHslObj(ov.background);
    if (bg) {
      root.style.setProperty('--background', fmtHsl(bg.h, bg.s, bg.l));
      root.style.setProperty('--parchment', fmtHsl(bg.h, bg.s, bg.l));
      root.style.setProperty(
        '--parchment-dark',
        fmtHsl(bg.h, bg.s, isDark ? Math.max(4, bg.l - 4) : Math.max(20, bg.l - 10)),
      );
      root.style.setProperty(
        '--body-bg-image',
        `radial-gradient(circle at 20% 10%, hsl(${fmtHsl(bg.h, Math.min(100, bg.s + 10), isDark ? bg.l + 8 : bg.l - 6)} / 0.55) 0, transparent 45%), radial-gradient(circle at 80% 85%, hsl(${fmtHsl(bg.h, Math.min(100, bg.s + 6), isDark ? bg.l + 5 : bg.l - 9)} / 0.45) 0, transparent 48%)`,
      );
    }
  }

  if (ov?.card) {
    const c = hexToHslObj(ov.card);
    if (c) {
      const cDark = c.l < 45;
      root.style.setProperty('--card', fmtHsl(c.h, c.s, c.l));
      root.style.setProperty('--popover', fmtHsl(c.h, c.s, cDark ? c.l + 2 : Math.min(98, c.l + 2)));
      root.style.setProperty('--parchment-light', fmtHsl(c.h, c.s, c.l));
      root.style.setProperty('--secondary', fmtHsl(c.h, Math.max(8, c.s - 4), cDark ? c.l + 6 : c.l - 8));
      root.style.setProperty('--muted', fmtHsl(c.h, Math.max(6, c.s - 6), cDark ? c.l + 4 : c.l - 6));
      root.style.setProperty('--border', fmtHsl(c.h, Math.max(10, c.s - 4), cDark ? Math.min(45, c.l + 14) : Math.max(35, c.l - 28)));
      root.style.setProperty('--input', fmtHsl(c.h, c.s, cDark ? c.l + 5 : c.l - 10));
      root.style.setProperty(
        '--gradient-parchment',
        `linear-gradient(180deg, hsl(${fmtHsl(c.h, c.s, c.l)}), hsl(${fmtHsl(c.h, c.s, cDark ? Math.max(5, c.l - 4) : Math.max(40, c.l - 6))}))`,
      );
      root.style.setProperty(
        '--gradient-aged',
        `radial-gradient(ellipse at top, hsl(${fmtHsl(c.h, c.s, cDark ? c.l + 2 : c.l)}), hsl(${fmtHsl(c.h, c.s, cDark ? Math.max(4, c.l - 5) : Math.max(40, c.l - 8))}))`,
      );
    }
  }

  if (ov?.accent) {
    const a = hexToHslObj(ov.accent);
    if (a) {
      root.style.setProperty('--primary', fmtHsl(a.h, a.s, a.l));
      root.style.setProperty('--primary-foreground', a.l > 55 ? '28 35% 10%' : '40 45% 96%');
      root.style.setProperty('--oxblood', fmtHsl(a.h, a.s, a.l));
      root.style.setProperty(
        '--oxblood-deep',
        fmtHsl(a.h, Math.min(100, a.s + 6), isDark ? Math.min(76, a.l + 10) : Math.max(16, a.l - 8)),
      );
      root.style.setProperty('--ring', fmtHsl(a.h, a.s, a.l));
    }
  }

  if (ov?.highlight) {
    const hi = hexToHslObj(ov.highlight);
    if (hi) {
      root.style.setProperty('--gold', fmtHsl(hi.h, hi.s, hi.l));
      root.style.setProperty('--gold-light', fmtHsl(hi.h, Math.min(100, hi.s + 6), Math.min(82, hi.l + 14)));
      root.style.setProperty('--accent', fmtHsl(hi.h, hi.s, hi.l));
      root.style.setProperty('--accent-foreground', hi.l > 52 ? '28 35% 10%' : '40 45% 96%');
    }
  }

  if (ov?.ink) {
    const ink = hexToHslObj(ov.ink);
    if (ink) {
      root.style.setProperty('--foreground', fmtHsl(ink.h, ink.s, ink.l));
      root.style.setProperty('--card-foreground', fmtHsl(ink.h, ink.s, ink.l));
      root.style.setProperty('--popover-foreground', fmtHsl(ink.h, ink.s, ink.l));
      root.style.setProperty('--ink', fmtHsl(ink.h, ink.s, ink.l));
      const fadedL = ink.l > 50 ? Math.max(45, ink.l - 18) : Math.min(55, ink.l + 20);
      root.style.setProperty('--ink-faded', fmtHsl(ink.h, Math.max(10, ink.s - 12), fadedL));
      root.style.setProperty('--muted-foreground', fmtHsl(ink.h, Math.max(10, ink.s - 14), fadedL));
    }
  }

  if (cfg.wallpaperId === 'custom' && cfg.customWallpaperDataUrl) {
    root.style.setProperty('--app-wallpaper-image', `url("${cfg.customWallpaperDataUrl}")`);
    root.style.setProperty('--app-wallpaper-size', 'cover');
    root.style.setProperty('--app-wallpaper-repeat', 'no-repeat');
    root.style.setProperty('--app-wallpaper-position', 'center center');
    root.style.setProperty('--app-wallpaper-opacity', String(cfg.wallpaperOpacity));
  } else {
    const resolvedWall =
      cfg.wallpaperId === 'default' || cfg.wallpaperId === 'custom'
        ? themeMeta.defaultWallpaper
        : cfg.wallpaperId;
    const pat = getPatternCss(resolvedWall, isDark);
    root.style.setProperty('--app-wallpaper-image', pat.image);
    root.style.setProperty('--app-wallpaper-size', pat.size);
    root.style.setProperty('--app-wallpaper-repeat', pat.repeat);
    root.style.setProperty('--app-wallpaper-position', 'top left');
    root.style.setProperty(
      '--app-wallpaper-opacity',
      resolvedWall === 'none' ? '0' : String(Math.min(1, cfg.wallpaperOpacity * 1.6)),
    );
  }
}

export function setThemeConfig(patch: Partial<AppThemeConfig>): AppThemeConfig {
  currentConfig = { ...currentConfig, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentConfig));
  } catch {
    // Ignore quota errors if a custom image is too large
  }
  applyThemeConfig(currentConfig);
  listeners.forEach((fn) => fn(currentConfig));
  return currentConfig;
}

export function initAppTheme(): void {
  currentConfig = loadThemeConfig();
  applyThemeConfig(currentConfig);
}

export function useAppTheme(): [AppThemeConfig, (patch: Partial<AppThemeConfig>) => void] {
  const [cfg, setCfg] = useState<AppThemeConfig>(currentConfig);
  useEffect(() => {
    const fn = (next: AppThemeConfig) => setCfg(next);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return [cfg, setThemeConfig];
}

export function compressWallpaperFile(file: File, maxDim = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read wallpaper image'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.max(img.width, img.height) > maxDim
          ? maxDim / Math.max(img.width, img.height)
          : 1;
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
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
