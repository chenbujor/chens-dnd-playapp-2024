import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAppStore, exportAllJson, exportCharacterJson, downloadJson } from '@/lib/store';
import { decodeShareCodeOrJson } from '@/lib/storage';
import { proficiencyBonus } from '@/lib/rules';
import { useEffect, useState } from 'react';
import { Plus, Download, Trash2, ScrollText, Sparkles, BookMarked, Share2, Terminal, Palette } from 'lucide-react';
import { toast } from 'sonner';
import { CharacterCreatorDialog } from '@/components/CharacterCreatorDialog';
import { TransferDialog } from '@/components/TransferDialog';
import { CodexConsoleDialog } from '@/components/CodexConsoleDialog';
import { ThemePickerDialog } from '@/components/ThemePickerDialog';
import { RollEngineTrigger } from '@/components/RollEngineFloating';

const Library = () => {
  const navigate = useNavigate();
  const characters = useAppStore((s) => s.characters);
  const libraryClasses = useAppStore((s) => s.library.classes);
  const deleteCharacter = useAppStore((s) => s.deleteCharacter);
  const importBundle = useAppStore((s) => s.importBundle);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferCharId, setTransferCharId] = useState<string | undefined>(undefined);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const list = Object.values(characters).sort((a, b) => b.updatedAt - a.updatedAt);

  // Auto-detect #import=codex1... share links when opening the app on another device
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith('#import=')) return;
    const rawCode = decodeURIComponent(hash.slice('#import='.length)).trim();
    if (!rawCode) return;

    let cancelled = false;
    (async () => {
      try {
        const json = await decodeShareCodeOrJson(rawCode);
        if (cancelled) return;
        const res = importBundle(json, 'merge');
        const parts: string[] = [];
        if (res.charactersImported > 0) {
          parts.push(`${res.charactersImported} character${res.charactersImported === 1 ? '' : 's'}`);
        }
        if (res.libraryEntriesAdded > 0) {
          parts.push(`${res.libraryEntriesAdded} library entries`);
        }
        toast.success(`Imported shared link (${parts.join(' & ') || 'vault synced'})`);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) {
        if (!cancelled) {
          toast.error(`Shared link import failed: ${(e as Error).message}`);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [importBundle]);

  const handleCreate = () => {
    setCreatorOpen(true);
  };

  const handleOpenVaultTransfer = () => {
    setTransferCharId(undefined);
    setTransferOpen(true);
  };

  const handleOpenCharacterTransfer = (charId: string) => {
    setTransferCharId(charId);
    setTransferOpen(true);
  };

  const handleQuickBackup = () => {
    downloadJson(`adventurers-codex-vault-${new Date().toISOString().slice(0, 10)}.codex.json`, exportAllJson());
    toast.success('Downloaded full vault backup (.codex.json)');
  };

  return (
    <div className="min-h-screen">
      <header className="relative border-b border-ink/20 bg-gradient-aged">
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setThemeOpen(true)}
            className="h-9 px-2.5 border-ink/35 bg-parchment-light/90 hover:bg-secondary text-ink font-display text-xs gap-1.5 shadow-sm"
            title="Change App Theme & Wallpaper"
          >
            <Palette className="h-4 w-4 text-oxblood-deep" />
            <span className="hidden sm:inline">Themes</span>
          </Button>
          <RollEngineTrigger compact />
        </div>
        <div className="container py-5 sm:py-10">
          <div className="flex flex-col items-center gap-1.5 sm:gap-2 text-center">
            <Sparkles className="h-6 w-6 sm:h-7 sm:w-7 text-oxblood-deep" />
            <h1 className="font-display text-2xl sm:text-5xl font-bold text-ink tracking-wide leading-tight">
              Chen's D&amp;D Playapp 2024
            </h1>
            <p className="font-script text-sm sm:text-lg italic text-ink-faded">
              A personal vault of heroes &amp; homebrew — D&amp;D 2024 character manager
            </p>
          </div>
        </div>
      </header>

      <main className="container py-5 sm:py-10 space-y-5 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
          <h2 className="font-display text-xl sm:text-2xl text-ink">Your Characters</h2>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            <Button onClick={handleCreate} className="col-span-2 sm:col-span-1 bg-oxblood text-primary-foreground hover:bg-oxblood-deep">
              <Plus className="mr-1.5 h-4 w-4" /> New Character
            </Button>
            <Link to="/library" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto border-ink/40 bg-parchment-light hover:bg-secondary">
                <BookMarked className="mr-1.5 h-4 w-4" /> Codex Library
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={handleOpenVaultTransfer}
              className="w-full sm:w-auto border-oxblood/50 bg-parchment-light text-oxblood-deep hover:bg-oxblood/10"
            >
              <Share2 className="mr-1.5 h-4 w-4" /> Sync &amp; Transfer
            </Button>
            <Button
              variant="outline"
              onClick={() => setConsoleOpen(true)}
              className="w-full sm:w-auto border-ink/40 bg-parchment-light hover:bg-secondary font-mono text-xs"
              title="Open Codex Command Prompt (Ctrl+`)"
            >
              <Terminal className="mr-1.5 h-4 w-4" /> Console
            </Button>
            <Button
              variant="outline"
              onClick={handleQuickBackup}
              className="w-full sm:w-auto border-ink/40 bg-parchment-light hover:bg-secondary"
              title="1-click download of characters + Codex Library"
            >
              <Download className="mr-1.5 h-4 w-4" /> Quick Backup
            </Button>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="parchment-panel rounded-md p-12 text-center">
            <div className="relative z-10">
              <ScrollText className="mx-auto mb-3 h-12 w-12 text-ink/40" />
              <p className="font-display text-xl text-ink">An empty codex awaits.</p>
              <p className="mt-2 text-ink-faded">
                Create your first character or transfer an existing vault from another device.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  onClick={handleCreate}
                  className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                >
                  <Plus className="mr-1.5 h-4 w-4" /> Create Your First Character
                </Button>
                <Button
                  variant="outline"
                  onClick={handleOpenVaultTransfer}
                  className="border-ink/40 bg-parchment-light hover:bg-secondary"
                >
                  <Share2 className="mr-1.5 h-4 w-4" /> Import / Transfer Vault
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => {
              const cls = libraryClasses?.find((x) => x.id === c.classId);
              const pb = proficiencyBonus(c.level);
              return (
                <div key={c.id} className="parchment-panel rounded-md p-5 animate-fade-in">
                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/character/${c.id}`} className="block flex-1 group">
                        <h3 className="font-display text-2xl text-ink group-hover:text-oxblood-deep transition-colors">
                          {c.name}
                        </h3>
                        <p className="text-sm text-ink-faded italic">
                          Level {c.level} {c.species} {cls?.name ?? 'Adventurer'}
                        </p>
                      </Link>
                      <div className="flex gap-1">
                        <button
                          aria-label="Share or Transfer Character"
                          title="Share code, link, or portable character bundle"
                          className="rounded p-1.5 text-ink/60 hover:bg-secondary hover:text-oxblood-deep"
                          onClick={() => handleOpenCharacterTransfer(c.id)}
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                        <button
                          aria-label="Download Character Bundle"
                          title="Download character + class/species/background (.codex.json)"
                          className="rounded p-1.5 text-ink/60 hover:bg-secondary hover:text-ink"
                          onClick={() => {
                            const json = exportCharacterJson(c.id);
                            if (json) {
                              downloadJson(
                                `${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.codex.json`,
                                json,
                              );
                              toast.success(`Exported ${c.name}`);
                            }
                          }}
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          aria-label="Delete"
                          title="Delete character"
                          className="rounded p-1.5 text-ink/60 hover:bg-destructive hover:text-destructive-foreground"
                          onClick={() => {
                            if (confirm(`Delete "${c.name}"? This cannot be undone.`)) {
                              deleteCharacter(c.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="ink-divider my-3" />
                    <div className="grid grid-cols-3 gap-2 text-center text-sm">
                      <div className="stat-block rounded-sm p-2">
                        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">PB</div>
                        <div className="font-display text-lg text-ink">+{pb}</div>
                      </div>
                      <div className="stat-block rounded-sm p-2">
                        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">HP</div>
                        <div className="font-display text-lg text-ink">{c.hpCurrent}</div>
                      </div>
                      <div className="stat-block rounded-sm p-2">
                        <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded">AC</div>
                        <div className="font-display text-lg text-ink">{c.ac ?? '—'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="pt-8 text-center text-xs text-ink-faded">
          Stored locally in IndexedDB · Use Sync &amp; Transfer for portable .codex.json files, compressed Share Codes, or Live Cloud Folder sync
        </p>
      </main>

      <CharacterCreatorDialog
        open={creatorOpen}
        onOpenChange={setCreatorOpen}
        onCreated={(id) => navigate(`/character/${id}`)}
      />

      <TransferDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        defaultCharacterId={transferCharId}
      />

      <CodexConsoleDialog open={consoleOpen} onOpenChange={setConsoleOpen} />
      <ThemePickerDialog open={themeOpen} onOpenChange={setThemeOpen} />
    </div>
  );
};

export default Library;
