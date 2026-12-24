import { useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  APP_THEMES,
  APP_WALLPAPERS,
  compressWallpaperFile,
  getPatternCss,
  getResolvedThemePalette,
  useAppTheme,
  type ThemeColorOverrides,
} from '@/lib/theme';
import {
  Check,
  Dices,
  Heart,
  Image as ImageIcon,
  Moon,
  Palette,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const COLOR_SLOTS: {
  key: keyof ThemeColorOverrides;
  label: string;
  swatchIndex: 0 | 1 | 2 | 3 | 4;
}[] = [
  { key: 'background', label: 'Background', swatchIndex: 0 },
  { key: 'card', label: 'Card Surface', swatchIndex: 1 },
  { key: 'accent', label: 'Primary Accent', swatchIndex: 2 },
  { key: 'highlight', label: 'Gold / Trim', swatchIndex: 3 },
  { key: 'ink', label: 'Text / Ink', swatchIndex: 4 },
];

export const ThemePickerDialog = ({ open, onOpenChange }: Props) => {
  const [cfg, updateTheme] = useAppTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const palette = getResolvedThemePalette(cfg);
  const hasOverrides = Boolean(
    cfg.colorOverrides && Object.values(cfg.colorOverrides).some(Boolean),
  );

  const setColorSlot = (key: keyof ThemeColorOverrides, hex: string | undefined) => {
    const next: ThemeColorOverrides = { ...(cfg.colorOverrides ?? {}) };
    if (hex) next[key] = hex;
    else delete next[key];
    updateTheme({
      colorOverrides: Object.keys(next).length > 0 ? next : undefined,
    });
  };

  const handleUploadWallpaper = async (file: File) => {
    try {
      const dataUrl = await compressWallpaperFile(file);
      updateTheme({
        wallpaperId: 'custom',
        customWallpaperDataUrl: dataUrl,
        wallpaperOpacity: Math.max(0.22, Math.min(0.45, cfg.wallpaperOpacity)),
      });
      toast.success('Custom wallpaper applied!');
    } catch (e) {
      toast.error((e as Error).message || 'Failed to load wallpaper');
    }
  };

  const previewPattern =
    palette.resolvedWallpaper === 'custom' && cfg.customWallpaperDataUrl
      ? {
          image: `url("${cfg.customWallpaperDataUrl}")`,
          size: 'cover',
          repeat: 'no-repeat',
          position: 'center center',
          opacity: cfg.wallpaperOpacity,
        }
      : (() => {
          const pat = getPatternCss(
            palette.resolvedWallpaper === 'custom' ? 'none' : palette.resolvedWallpaper,
            palette.isDark,
          );
          return {
            image: pat.image,
            size: pat.size,
            repeat: pat.repeat,
            position: 'top left',
            opacity: palette.resolvedWallpaper === 'none' ? 0 : Math.min(1, cfg.wallpaperOpacity * 1.6),
          };
        })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-parchment border-ink/35">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-oxblood-deep flex items-center gap-2">
            <Palette className="h-5 w-5" /> Themes &amp; Wallpapers
          </DialogTitle>
          <DialogDescription className="text-xs text-ink-faded">
            Start from a preset or mix &amp; match any colors and wallpaper patterns. Changes preview live and save automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {/* LIVE MINI PREVIEW SCREEN */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs uppercase tracking-wider text-ink-faded">
                Live Preview
              </span>
              {hasOverrides && (
                <span className="rounded-sm border border-gold/60 bg-gold/15 px-1.5 py-0.2 text-[0.6rem] font-display uppercase text-ink">
                  Custom Mix
                </span>
              )}
            </div>
            <div
              className="relative rounded-md border-2 overflow-hidden shadow-md"
              style={{
                backgroundColor: palette.background,
                borderColor: palette.highlight,
              }}
            >
              {/* Wallpaper overlay inside preview */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage: previewPattern.image,
                  backgroundSize: previewPattern.size,
                  backgroundRepeat: previewPattern.repeat,
                  backgroundPosition: previewPattern.position,
                  opacity: previewPattern.opacity,
                }}
              />
              {/* Mini App Header */}
              <div
                className="relative z-10 flex items-center justify-between px-3 py-1.5 border-b"
                style={{
                  backgroundColor: palette.card,
                  borderColor: `${palette.highlight}55`,
                  color: palette.ink,
                }}
              >
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                  <span className="font-display text-xs font-bold tracking-wide">
                    Chen&apos;s D&amp;D Playapp 2024
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="rounded-sm px-1.5 py-0.5 text-[0.6rem] font-display font-semibold"
                    style={{
                      backgroundColor: palette.accent,
                      color: palette.isDark ? '#141210' : '#f7f1e3',
                    }}
                  >
                    + New Hero
                  </span>
                  <span
                    className="h-5 w-5 rounded-sm flex items-center justify-center border"
                    style={{
                      backgroundColor: palette.background,
                      borderColor: `${palette.ink}33`,
                      color: palette.accent,
                    }}
                  >
                    <Dices className="h-3 w-3" />
                  </span>
                </div>
              </div>

              {/* Mini Sheet Body */}
              <div className="relative z-10 p-3 grid grid-cols-1 sm:grid-cols-[1.35fr_1fr] gap-2.5">
                <div
                  className="rounded-sm border p-2.5 space-y-1.5 shadow-sm"
                  style={{
                    backgroundColor: palette.card,
                    borderColor: `${palette.highlight}66`,
                    color: palette.ink,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-xs font-bold leading-tight">
                        Lyra Vale
                      </div>
                      <div className="text-[0.62rem] opacity-75">
                        Level 5 Fey Wanderer Ranger
                      </div>
                    </div>
                    <span
                      className="rounded-sm px-1.5 py-0.5 text-[0.58rem] font-display font-bold uppercase border"
                      style={{
                        borderColor: palette.highlight,
                        color: palette.accent,
                        backgroundColor: `${palette.highlight}22`,
                      }}
                    >
                      PB +3
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-0.5 text-[0.64rem]">
                    <span
                      className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono font-bold"
                      style={{
                        backgroundColor: palette.background,
                        color: palette.accent,
                      }}
                    >
                      <Heart className="h-2.5 w-2.5" /> 44/44
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono font-bold"
                      style={{
                        backgroundColor: palette.background,
                        color: palette.ink,
                      }}
                    >
                      <Shield className="h-2.5 w-2.5" style={{ color: palette.highlight }} /> AC 16
                    </span>
                    <span className="ml-auto text-[0.6rem] italic opacity-70">
                      Longbow +8 · 150/600 ft
                    </span>
                  </div>
                </div>

                <div
                  className="rounded-sm border p-2.5 flex flex-col justify-between gap-1.5 shadow-sm"
                  style={{
                    backgroundColor: palette.card,
                    borderColor: `${palette.ink}28`,
                    color: palette.ink,
                  }}
                >
                  <div
                    className="font-display text-[0.65rem] font-bold uppercase tracking-wider border-b pb-0.5"
                    style={{ borderColor: `${palette.accent}55`, color: palette.accent }}
                  >
                    Quick Actions
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {['Attack', 'Hunter\'s Mark', 'Dreadful Strikes'].map((lbl) => (
                      <span
                        key={lbl}
                        className="rounded-sm border px-1.5 py-0.5 text-[0.58rem] font-display"
                        style={{
                          backgroundColor: palette.background,
                          borderColor: `${palette.highlight}66`,
                        }}
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 1. Base Theme Presets */}
          <div className="space-y-2 border-t border-ink/15 pt-3.5">
            <div className="font-display text-xs uppercase tracking-wider text-ink-faded">
              Base Theme Presets
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {APP_THEMES.map((t) => {
                const active = cfg.themeId === t.id && !hasOverrides;
                const isBase = cfg.themeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateTheme({ themeId: t.id, colorOverrides: undefined })}
                    className={cn(
                      'rounded-md border-2 p-2 text-left transition-all flex items-center gap-2.5 bg-parchment-light hover:border-oxblood/70',
                      active
                        ? 'border-oxblood ring-2 ring-oxblood/25'
                        : isBase
                        ? 'border-oxblood/60'
                        : 'border-ink/25',
                    )}
                  >
                    <div
                      className="h-9 w-12 rounded-sm border border-black/20 shrink-0 overflow-hidden flex flex-col shadow-inner"
                      style={{ backgroundColor: t.swatches[0] }}
                    >
                      <div
                        className="h-3 w-full flex items-center justify-end px-1 gap-0.5"
                        style={{ backgroundColor: t.swatches[2] }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: t.swatches[3] }}
                        />
                      </div>
                      <div className="flex-1 p-0.5 flex items-center justify-center">
                        <div
                          className="h-full w-full rounded-[2px] border border-black/15"
                          style={{ backgroundColor: t.swatches[1] }}
                        />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold text-ink truncate">
                          {t.name}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-sm border border-ink/20 bg-parchment px-1 py-0.2 text-[0.55rem] uppercase text-ink-faded shrink-0">
                          {t.mode === 'dark' ? (
                            <>
                              <Moon className="h-2.5 w-2.5" /> Dark
                            </>
                          ) : (
                            <>
                              <Sun className="h-2.5 w-2.5" /> Light
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-[0.64rem] text-ink-faded leading-tight truncate mt-0.5">
                        {t.subtitle}
                      </p>
                    </div>

                    {isBase && (
                      <span className="h-4 w-4 rounded-full bg-oxblood text-primary-foreground flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Mix & Match Custom Color Picker */}
          <div className="space-y-2 border-t border-ink/15 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-xs uppercase tracking-wider text-ink-faded">
                Mix &amp; Match Colors
              </div>
              {hasOverrides && (
                <button
                  type="button"
                  onClick={() => updateTheme({ colorOverrides: undefined })}
                  className="text-[0.68rem] font-display text-oxblood-deep hover:underline"
                >
                  Clear custom colors
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {COLOR_SLOTS.map((slot) => {
                const currentHex = palette[slot.key];
                const isCustom = Boolean(cfg.colorOverrides?.[slot.key]);
                return (
                  <div
                    key={slot.key}
                    className={cn(
                      'rounded-sm border p-2 bg-parchment-light space-y-1.5',
                      isCustom ? 'border-oxblood/60' : 'border-ink/25',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-[0.64rem] font-semibold text-ink truncate">
                        {slot.label}
                      </span>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => setColorSlot(slot.key, undefined)}
                          className="text-ink-faded hover:text-oxblood-deep"
                          title={`Reset ${slot.label} to base theme`}
                        >
                          <RotateCcw className="h-2.5 w-2.5" />
                        </button>
                      )}
                    </div>

                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="color"
                        value={currentHex}
                        onChange={(e) => setColorSlot(slot.key, e.target.value)}
                        className="h-6 w-8 rounded border border-ink/30 bg-transparent cursor-pointer p-0 shrink-0"
                        title={`Pick custom ${slot.label} color`}
                      />
                      <span className="font-mono text-[0.62rem] text-ink-faded uppercase truncate">
                        {currentHex}
                      </span>
                    </label>

                    {/* Quick pick from any of the 6 themes for this part */}
                    <div className="flex items-center justify-between gap-0.5 pt-0.5">
                      {APP_THEMES.map((t) => {
                        const dotHex = t.swatches[slot.swatchIndex];
                        const picked = currentHex.toLowerCase() === dotHex.toLowerCase();
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setColorSlot(slot.key, dotHex)}
                            title={`${t.name} ${slot.label}`}
                            className={cn(
                              'h-3.5 w-3.5 rounded-full border transition-transform hover:scale-125',
                              picked ? 'border-oxblood scale-110 ring-1 ring-gold' : 'border-black/25',
                            )}
                            style={{ backgroundColor: dotHex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Visual Pattern & Wallpaper Picker */}
          <div className="space-y-2 border-t border-ink/15 pt-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="font-display text-xs uppercase tracking-wider text-ink-faded">
                Wallpaper Pattern &amp; Image
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  className="h-7 px-2.5 text-xs border-ink/35 bg-parchment-light hover:bg-secondary gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload Custom Image
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadWallpaper(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {APP_WALLPAPERS.map((w) => {
                const active = cfg.wallpaperId === w.id;
                const resolvedKind =
                  w.id === 'default'
                    ? (APP_THEMES.find((t) => t.id === cfg.themeId)?.defaultWallpaper ?? 'cartographer')
                    : w.id;
                const thumbPat = getPatternCss(resolvedKind, palette.isDark);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => updateTheme({ wallpaperId: w.id })}
                    className={cn(
                      'rounded-sm border overflow-hidden text-left transition-all bg-parchment-light hover:border-oxblood/60 flex flex-col',
                      active
                        ? 'border-oxblood ring-1 ring-oxblood'
                        : 'border-ink/25',
                    )}
                  >
                    {/* Live Pattern Thumbnail */}
                    <div
                      className="h-10 w-full relative border-b border-ink/15"
                      style={{ backgroundColor: palette.background }}
                    >
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundImage: thumbPat.image,
                          backgroundSize: thumbPat.size,
                          backgroundRepeat: thumbPat.repeat,
                          opacity: resolvedKind === 'none' ? 0 : 0.9,
                        }}
                      />
                      {active && (
                        <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-oxblood text-primary-foreground flex items-center justify-center shadow-sm">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-1.5">
                      <div className="font-display text-[0.68rem] font-semibold text-ink truncate">
                        {w.name}
                      </div>
                      <div className="text-[0.58rem] text-ink-faded truncate">
                        {w.description}
                      </div>
                    </div>
                  </button>
                );
              })}

              {cfg.customWallpaperDataUrl && (
                <div
                  className={cn(
                    'rounded-sm border p-2 text-left transition-all bg-parchment-light flex items-center justify-between gap-2 col-span-2 sm:col-span-4',
                    cfg.wallpaperId === 'custom'
                      ? 'border-oxblood ring-1 ring-oxblood bg-oxblood/5'
                      : 'border-ink/25',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => updateTheme({ wallpaperId: 'custom' })}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <img
                      src={cfg.customWallpaperDataUrl}
                      alt="Custom wallpaper"
                      className="h-9 w-14 rounded-sm object-cover border border-ink/25 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-xs font-semibold text-ink flex items-center gap-1">
                        <ImageIcon className="h-3.5 w-3.5 text-oxblood-deep" />
                        Custom Uploaded Wallpaper
                        {cfg.wallpaperId === 'custom' && (
                          <Check className="h-3.5 w-3.5 text-oxblood-deep" />
                        )}
                      </div>
                      <div className="text-[0.64rem] text-ink-faded">
                        Stored locally in this app
                      </div>
                    </div>
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      updateTheme({
                        wallpaperId: 'default',
                        customWallpaperDataUrl: undefined,
                      })
                    }
                    className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                    title="Remove custom wallpaper"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>

            {/* Opacity / Intensity slider */}
            {cfg.wallpaperId !== 'none' && (
              <div className="pt-1 flex items-center gap-3 text-xs">
                <span className="font-display text-[0.68rem] uppercase tracking-wider text-ink-faded shrink-0">
                  Wallpaper Visibility
                </span>
                <input
                  type="range"
                  min={8}
                  max={80}
                  value={Math.round(cfg.wallpaperOpacity * 100)}
                  onChange={(e) =>
                    updateTheme({ wallpaperOpacity: parseInt(e.target.value, 10) / 100 })
                  }
                  className="flex-1 accent-oxblood"
                />
                <span className="font-mono text-xs text-ink w-9 text-right">
                  {Math.round(cfg.wallpaperOpacity * 100)}%
                </span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-ink/15 pt-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                updateTheme({
                  themeId: 'parchment',
                  wallpaperId: 'default',
                  wallpaperOpacity: 0.32,
                  colorOverrides: undefined,
                });
                toast.success('Reset to Classic Parchment theme');
              }}
              className="h-7 text-xs border-ink/30 bg-parchment-light gap-1"
            >
              <RotateCcw className="h-3 w-3" /> Reset Default
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-7 px-4 text-xs bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
            >
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
