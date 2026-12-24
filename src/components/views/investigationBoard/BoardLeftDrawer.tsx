import type React from 'react';
import type { NoteImageEntry, NoteOrgItemEntry, NotePersonEntry } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  GripVertical,
  Image as ImageIcon,
  Layers,
  Map as MapIcon,
  PenTool,
  Plus,
  StickyNote,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ORG_KINDS } from './constants';

export type CreatingCustomKind = 'custom' | 'group' | 'person' | 'org' | null;

interface BoardLeftDrawerProps {
  creatingCustom: CreatingCustomKind;
  setCreatingCustom: (k: CreatingCustomKind) => void;
  draftTitle: string;
  setDraftTitle: (v: string) => void;
  draftSubtitle: string;
  setDraftSubtitle: (v: string) => void;
  draftNotes: string;
  setDraftNotes: (v: string) => void;
  draftOrgKind: NoteOrgItemEntry['kind'];
  setDraftOrgKind: (v: NoteOrgItemEntry['kind']) => void;
  trayFilter: string;
  setTrayFilter: (v: string) => void;
  trayQ: string;
  people: NotePersonEntry[];
  orgsAndStuff: NoteOrgItemEntry[];
  images: NoteImageEntry[];
  pinnedRefSet: Set<string>;
  picFileInputRef: React.RefObject<HTMLInputElement>;
  onClose: () => void;
  onCreateZone: () => void;
  onCreateCard: () => void;
  onOpenSketch: () => void;
  onAddPictureFromBlob: (blob: Blob, title: string) => void | Promise<void>;
  onPinExisting: (kind: 'person' | 'org' | 'image', refId: string) => void;
}

export const BoardLeftDrawer = ({
  creatingCustom,
  setCreatingCustom,
  draftTitle,
  setDraftTitle,
  draftSubtitle,
  setDraftSubtitle,
  draftNotes,
  setDraftNotes,
  draftOrgKind,
  setDraftOrgKind,
  trayFilter,
  setTrayFilter,
  trayQ,
  people,
  orgsAndStuff,
  images,
  pinnedRefSet,
  picFileInputRef,
  onClose,
  onCreateZone,
  onCreateCard,
  onOpenSketch,
  onAddPictureFromBlob,
  onPinExisting,
}: BoardLeftDrawerProps) => (
  <aside className="absolute left-0 top-0 bottom-0 z-30 w-64 max-w-[85vw] border-r border-ink/30 bg-parchment-light/95 shadow-xl flex flex-col overflow-hidden">
    <div className="p-2 border-b border-ink/15 space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="font-display text-xs text-oxblood-deep">Pin or Create Cards</span>
        <button type="button" onClick={onClose} className="text-ink-faded hover:text-ink">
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
          onClick={onCreateZone}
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
          onClick={onOpenSketch}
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
                void onAddPictureFromBlob(f, f.name.replace(/\.[^.]+$/, ''));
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
            <button
              type="button"
              onClick={() => setCreatingCustom(null)}
              className="text-ink-faded hover:text-ink"
            >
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
              placeholder={
                creatingCustom === 'person' ? 'Role / Title (optional)' : 'Short subtitle (optional)'
              }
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
            onClick={onCreateCard}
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
                    onClick={() => onPinExisting('person', p.id)}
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
                    onClick={() => onPinExisting('org', o.id)}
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
                    onClick={() => onPinExisting('image', img.id)}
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
);
