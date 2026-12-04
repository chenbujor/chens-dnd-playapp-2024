import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useAppStore,
  exportAllJson,
  exportLibraryJson,
  exportCharacterJson,
  downloadJson,
} from '@/lib/store';
import {
  encodeShareCode,
  decodeShareCodeOrJson,
  getLinkedFileInfo,
  subscribeLinkedFile,
  linkAndSaveLocalFile,
  saveToCurrentLinkedFile,
  openAndLinkLocalFile,
  setLinkedFileAutoSync,
  unlinkLocalFile,
} from '@/lib/storage';
import {
  getGoogleDriveState,
  subscribeGoogleDrive,
  isGoogleDriveSignedIn,
  setGoogleClientId,
  setGoogleAutoSync,
  signInGoogleDrive,
  signOutGoogleDrive,
  pushToGoogleDrive,
  pullFromGoogleDrive,
} from '@/lib/googleDriveSync';
import {
  Cloud,
  Download,
  Upload,
  Copy,
  Check,
  HardDrive,
  Share2,
  FolderSync,
  Sparkles,
  FileJson,
  Link2,
  Unlink,
  RefreshCw,
  LogIn,
  LogOut,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface TransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCharacterId?: string;
}

export const TransferDialog = ({
  open,
  onOpenChange,
  defaultCharacterId,
}: TransferDialogProps) => {
  const characters = useAppStore((s) => s.characters);
  const library = useAppStore((s) => s.library);
  const importBundle = useAppStore((s) => s.importBundle);

  const [tab, setTab] = useState<'file' | 'code' | 'cloud' | 'gdrive'>('file');
  const [gdrive, setGdrive] = useState(getGoogleDriveState());
  const [showGdriveHelp, setShowGdriveHelp] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [shareScope, setShareScope] = useState<string>(defaultCharacterId ? `char:${defaultCharacterId}` : 'full');
  const [shareCode, setShareCode] = useState('');
  const [generatingCode, setGeneratingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [linkedInfo, setLinkedInfo] = useState(getLinkedFileInfo());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const charList = Object.values(characters).sort((a, b) => b.updatedAt - a.updatedAt);
  const totalLibCount =
    library.classes.length +
    library.species.length +
    library.backgrounds.length +
    library.features.length +
    library.spells.length +
    library.items.length +
    library.basicActions.length +
    library.glossary.length;

  useEffect(() => {
    const unsubFile = subscribeLinkedFile(() => setLinkedInfo(getLinkedFileInfo()));
    const unsubDrive = subscribeGoogleDrive(() => setGdrive(getGoogleDriveState()));
    return () => {
      unsubFile();
      unsubDrive();
    };
  }, []);

  useEffect(() => {
    if (defaultCharacterId) {
      setShareScope(`char:${defaultCharacterId}`);
    }
  }, [defaultCharacterId]);

  // Generate compressed Share Code whenever tab === 'code' or shareScope changes
  useEffect(() => {
    if (!open || tab !== 'code') return;
    let cancelled = false;
    setGeneratingCode(true);
    const buildPayload = () => {
      if (shareScope === 'full') return exportAllJson();
      if (shareScope === 'library') return exportLibraryJson();
      if (shareScope.startsWith('char:')) {
        const cid = shareScope.slice('char:'.length);
        return exportCharacterJson(cid) ?? exportAllJson();
      }
      return exportAllJson();
    };
    encodeShareCode(buildPayload())
      .then((code) => {
        if (!cancelled) {
          setShareCode(code);
          setGeneratingCode(false);
        }
      })
      .catch(() => {
        if (!cancelled) setGeneratingCode(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, tab, shareScope, characters, library]);

  const handleImportRawText = async (text: string, sourceLabel = 'backup') => {
    try {
      const parsed = await decodeShareCodeOrJson(text);
      const { charactersImported, libraryEntriesAdded } = importBundle(parsed, importMode);
      toast.success(
        `Imported from ${sourceLabel}: ${charactersImported} character${charactersImported === 1 ? '' : 's'}, ${libraryEntriesAdded} new library entr${libraryEntriesAdded === 1 ? 'y' : 'ies'} (${importMode === 'merge' ? 'Smart Merge' : 'Replaced'})`,
      );
      setPasteInput('');
      onOpenChange(false);
    } catch (e) {
      toast.error(`Import failed: ${(e as Error).message}`);
    }
  };

  const handleFileUpload = async (file: File) => {
    const text = await file.text();
    await handleImportRawText(text, file.name);
  };

  const handleCopyCode = async () => {
    if (!shareCode) return;
    await navigator.clipboard.writeText(shareCode);
    setCopiedCode(true);
    toast.success('Copied compressed Share Code to clipboard');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = async () => {
    if (!shareCode) return;
    const url = `${window.location.origin}${window.location.pathname}#import=${shareCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    toast.success('Copied direct import link to clipboard');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto border-2 border-ink/40 bg-parchment p-5 sm:p-6 text-ink shadow-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-ink flex items-center gap-2">
            <Share2 className="h-5 w-5 text-oxblood-deep" />
            Local Storage &amp; Cross-Device Transfer
          </DialogTitle>
          <DialogDescription className="font-script text-base italic text-ink-faded">
            Your vault ({charList.length} character{charList.length === 1 ? '' : 's'}, {totalLibCount} library entries) is saved locally in IndexedDB + LocalStorage. Transfer it anywhere below.
          </DialogDescription>
        </DialogHeader>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-ink/20 pb-2">
          <button
            type="button"
            onClick={() => setTab('file')}
            className={cn(
              'flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-display text-xs transition-colors',
              tab === 'file'
                ? 'bg-oxblood text-primary-foreground'
                : 'bg-parchment-light text-ink-faded hover:bg-secondary',
            )}
          >
            <FileJson className="h-3.5 w-3.5" /> 1. Portable Vault File (.json)
          </button>
          <button
            type="button"
            onClick={() => setTab('code')}
            className={cn(
              'flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-display text-xs transition-colors',
              tab === 'code'
                ? 'bg-oxblood text-primary-foreground'
                : 'bg-parchment-light text-ink-faded hover:bg-secondary',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" /> 2. Instant Share Code / Link
          </button>
          <button
            type="button"
            onClick={() => setTab('cloud')}
            className={cn(
              'flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-display text-xs transition-colors',
              tab === 'cloud'
                ? 'bg-oxblood text-primary-foreground'
                : 'bg-parchment-light text-ink-faded hover:bg-secondary',
            )}
          >
            <FolderSync className="h-3.5 w-3.5" /> 3. Local Sync File
          </button>
          <button
            type="button"
            onClick={() => setTab('gdrive')}
            className={cn(
              'flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-display text-xs transition-colors',
              tab === 'gdrive'
                ? 'bg-oxblood text-primary-foreground'
                : 'bg-parchment-light text-ink-faded hover:bg-secondary',
            )}
          >
            <Cloud className="h-3.5 w-3.5" /> 4. Google Drive Sync
          </button>
        </div>

        {/* Import Mode Selector (applies to all import methods) */}
        <div className="rounded-sm border border-ink/25 bg-parchment-light p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-display text-ink">When importing onto this device:</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setImportMode('merge')}
              className={cn(
                'rounded-sm border px-2.5 py-1 transition-colors',
                importMode === 'merge'
                  ? 'border-oxblood bg-oxblood/15 text-oxblood-deep font-semibold'
                  : 'border-ink/30 text-ink-faded hover:text-ink',
              )}
            >
              Smart Merge (Keep existing + add/update)
            </button>
            <button
              type="button"
              onClick={() => setImportMode('replace')}
              className={cn(
                'rounded-sm border px-2.5 py-1 transition-colors',
                importMode === 'replace'
                  ? 'border-oxblood bg-oxblood/15 text-oxblood-deep font-semibold'
                  : 'border-ink/30 text-ink-faded hover:text-ink',
              )}
            >
              Replace Entire Vault
            </button>
          </div>
        </div>

        {/* TAB 1: PORTABLE FILE */}
        {tab === 'file' && (
          <div className="space-y-4">
            <section className="parchment-panel rounded-md p-4 space-y-3">
              <div className="relative z-10 space-y-2.5">
                <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                  <Download className="h-4 w-4" /> Export to File
                </h3>
                <p className="text-xs text-ink-faded">
                  Download a self-contained <code className="font-mono">.codex.json</code> file to send via email, Discord, USB, or cloud drive.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      downloadJson(`adventurers-codex-full-${new Date().toISOString().slice(0, 10)}.codex.json`, exportAllJson());
                      toast.success('Exported Full Vault (Characters + Codex Library)');
                    }}
                    className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                  >
                    <Download className="mr-1.5 h-4 w-4" /> Full Vault ({charList.length} Heroes + Library)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      downloadJson(`codex-library-${new Date().toISOString().slice(0, 10)}.codex.json`, exportLibraryJson());
                      toast.success('Exported Codex Library');
                    }}
                    className="border-ink/40 bg-parchment-light hover:bg-secondary"
                  >
                    <Download className="mr-1.5 h-4 w-4" /> Codex Library Only
                  </Button>
                </div>

                {charList.length > 0 && (
                  <div className="pt-2 border-t border-ink/15">
                    <div className="text-[0.65rem] uppercase tracking-wider text-ink-faded mb-1.5">
                      Or export a single character (includes their custom class/species/background):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {charList.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            const json = exportCharacterJson(c.id);
                            if (json) {
                              downloadJson(`${c.name.replace(/\s+/g, '_')}.codex.json`, json);
                              toast.success(`Exported ${c.name}`);
                            }
                          }}
                          className="rounded-sm border border-ink/30 bg-parchment-light px-2.5 py-1 text-xs font-display hover:bg-secondary"
                        >
                          {c.name} (Lv {c.level})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="parchment-panel rounded-md p-4">
              <div className="relative z-10 space-y-2.5">
                <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                  <Upload className="h-4 w-4" /> Import from File
                </h3>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFileUpload(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-md border-2 border-dashed border-ink/35 bg-parchment-light/70 p-6 text-center hover:border-oxblood hover:bg-secondary/40 transition-colors"
                >
                  <Upload className="mx-auto h-7 w-7 text-oxblood-deep mb-1.5" />
                  <p className="font-display text-sm text-ink">
                    Click to choose a <code className="font-mono">.json</code> file or drag &amp; drop it here
                  </p>
                  <p className="text-xs italic text-ink-faded mt-0.5">
                    Supports Full Vaults, Single Characters, or Library-only bundles
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFileUpload(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: SHARE CODE / LINK */}
        {tab === 'code' && (
          <div className="space-y-4">
            <section className="parchment-panel rounded-md p-4 space-y-3">
              <div className="relative z-10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm text-oxblood-deep">
                    Generate Compressed Share Code
                  </h3>
                  <select
                    value={shareScope}
                    onChange={(e) => setShareScope(e.target.value)}
                    className="rounded-sm border border-ink/40 bg-parchment-light px-2.5 py-1 text-xs font-display"
                  >
                    <option value="full">Full Vault (All Characters + Library)</option>
                    <option value="library">Codex Library Only</option>
                    {charList.map((c) => (
                      <option key={c.id} value={`char:${c.id}`}>
                        Character: {c.name} (Lv {c.level})
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-ink-faded">
                  Compresses your data using deflate compression into a single copy-pasteable string. Send it via any chat app or notes app to another device!
                </p>
                <div className="flex gap-1.5">
                  <Input
                    readOnly
                    value={generatingCode ? 'Compressing...' : shareCode}
                    className="font-mono text-xs bg-parchment-light"
                    onClick={(e) => (e.currentTarget as HTMLInputElement).select()}
                  />
                  <Button
                    type="button"
                    onClick={handleCopyCode}
                    disabled={generatingCode || !shareCode}
                    className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep shrink-0"
                  >
                    {copiedCode ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
                    Copy Code
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyLink}
                    disabled={generatingCode || !shareCode}
                    className="border-ink/40 bg-parchment-light hover:bg-secondary shrink-0"
                    title="Copy a URL with the compressed bundle embedded in #import=..."
                  >
                    {copiedLink ? <Check className="mr-1 h-4 w-4" /> : <Link2 className="mr-1 h-4 w-4" />}
                    Copy Link
                  </Button>
                </div>
              </div>
            </section>

            <section className="parchment-panel rounded-md p-4">
              <div className="relative z-10 space-y-2.5">
                <h3 className="font-display text-sm text-oxblood-deep">
                  Redeem Share Code or JSON Paste
                </h3>
                <p className="text-xs text-ink-faded">
                  Paste a <code className="font-mono">codex1z:...</code> Share Code, a share link, or raw JSON from another device:
                </p>
                <textarea
                  value={pasteInput}
                  onChange={(e) => setPasteInput(e.target.value)}
                  placeholder="Paste codex1z:... code or JSON here..."
                  rows={3}
                  className="w-full rounded-sm border border-ink/40 bg-parchment-light p-2 font-mono text-xs"
                />
                <Button
                  type="button"
                  disabled={!pasteInput.trim()}
                  onClick={() => void handleImportRawText(pasteInput, 'Share Code')}
                  className="w-full bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
                >
                  <Upload className="mr-1.5 h-4 w-4" /> Import Pasted Code ({importMode === 'merge' ? 'Smart Merge' : 'Replace'})
                </Button>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: CLOUD FOLDER / LOCAL DISK AUTO-SYNC */}
        {tab === 'cloud' && (
          <div className="space-y-4">
            <section className="parchment-panel rounded-md p-4">
              <div className="relative z-10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                    <HardDrive className="h-4 w-4" /> Link a File in OneDrive / Dropbox / Google Drive / USB
                  </h3>
                  {linkedInfo.fileName && (
                    <span className="rounded-sm border border-forest/50 bg-forest/15 px-2 py-0.5 text-xs font-display text-forest">
                      Linked: {linkedInfo.fileName}
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-faded leading-relaxed">
                  Want automatic cross-PC sync without a server? Link a <code className="font-mono">.codex.json</code> file inside your <strong>OneDrive</strong>, <strong>Google Drive</strong>, or <strong>Dropbox</strong> folder. While linked, every change you make in the app automatically writes directly to that file on disk!
                </p>

                {!linkedInfo.supported ? (
                  <p className="text-xs italic text-oxblood-deep">
                    Direct file linking requires a Chromium browser (Edge, Chrome, Brave, Opera). On Safari/Firefox/Mobile, use the Portable File or Share Code tabs above.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        onClick={async () => {
                          try {
                            const name = await linkAndSaveLocalFile(exportAllJson());
                            toast.success(`Linked & saved to "${name}" (Auto-Sync enabled)`);
                          } catch (e) {
                            if ((e as Error)?.name !== 'AbortError') {
                              toast.error((e as Error).message);
                            }
                          }
                        }}
                        className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep"
                      >
                        <FolderSync className="mr-1.5 h-4 w-4" /> Create / Link Vault File on Disk...
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={async () => {
                          try {
                            const { fileName, text } = await openAndLinkLocalFile();
                            await handleImportRawText(text, fileName);
                          } catch (e) {
                            if ((e as Error)?.name !== 'AbortError') {
                              toast.error((e as Error).message);
                            }
                          }
                        }}
                        className="border-ink/40 bg-parchment-light hover:bg-secondary"
                      >
                        <Upload className="mr-1.5 h-4 w-4" /> Open &amp; Link Existing File...
                      </Button>
                    </div>

                    {linkedInfo.fileName && (
                      <div className="rounded-sm border border-ink/25 bg-parchment-light p-3 flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-medium text-ink">
                          <input
                            type="checkbox"
                            checked={linkedInfo.autoSync}
                            onChange={(e) => setLinkedFileAutoSync(e.target.checked)}
                            className="accent-oxblood h-3.5 w-3.5"
                          />
                          Auto-save changes to <strong>{linkedInfo.fileName}</strong>
                        </label>
                        <div className="flex gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              try {
                                const name = await saveToCurrentLinkedFile(exportAllJson());
                                toast.success(`Saved vault to ${name}`);
                              } catch (e) {
                                toast.error((e as Error).message);
                              }
                            }}
                            className="h-7 text-xs border-ink/40"
                          >
                            Save Now
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              unlinkLocalFile();
                              toast.info('Unlinked local file');
                            }}
                            className="h-7 text-xs border-oxblood/40 text-oxblood-deep"
                          >
                            <Unlink className="mr-1 h-3 w-3" /> Unlink
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: GOOGLE DRIVE SYNC */}
        {tab === 'gdrive' && (
          <div className="space-y-3">
            <section className="parchment-panel rounded-md p-4 space-y-3">
              <div className="relative z-10 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-display text-sm text-oxblood-deep flex items-center gap-1.5">
                    <Cloud className="h-4 w-4" /> Google Drive Cloud Sync
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowGdriveHelp((v) => !v)}
                    className="text-xs font-display text-oxblood-deep hover:underline"
                  >
                    {showGdriveHelp ? 'Hide Setup Guide' : 'How to get a free Client ID?'}
                  </button>
                </div>

                <p className="text-ink-faded leading-relaxed">
                  Syncs your full vault (all characters, homebrew library, pictures, drawings &amp; Investigation Boards) to a private{' '}
                  <code className="font-mono text-ink">chens-dnd-playapp-2024-sync.json</code> file in your own Google Drive.
                  Works on both this Desktop App and your phone when your PC is off.
                </p>

                {showGdriveHelp && (
                  <div className="rounded-sm border border-oxblood/35 bg-parchment-light p-3 space-y-1.5 text-[0.72rem] leading-relaxed">
                    <div className="font-display font-semibold text-oxblood-deep">
                      One-Time 5-Minute Google Cloud Setup (Free)
                    </div>
                    <ol className="list-decimal pl-4 space-y-1 text-ink">
                      <li>
                        Open <strong>console.cloud.google.com</strong> → create a new project (e.g. <em>Chen&apos;s D&amp;D Playapp 2024</em>).
                      </li>
                      <li>
                        Go to <strong>APIs &amp; Services → Library</strong> → search <strong>Google Drive API</strong> → click <strong>Enable</strong>.
                      </li>
                      <li>
                        Go to <strong>Google Auth Platform / OAuth consent screen</strong> → Audience: <strong>External</strong> (Testing) → add your Gmail under <strong>Test users</strong>.
                      </li>
                      <li>
                        Go to <strong>Clients / Credentials → Create OAuth client ID</strong> → Application type: <strong>Web application</strong>.
                      </li>
                      <li>
                        Add Authorized redirect URI: <code className="font-mono bg-parchment px-1">http://127.0.0.1:48291/oauth</code> (for this Desktop App) and Authorized JavaScript origin <code className="font-mono bg-parchment px-1">http://localhost:8080</code> (plus your hosted phone URL later).
                      </li>
                      <li>
                        Copy the <strong>Client ID</strong> (ends in <code className="font-mono">.apps.googleusercontent.com</code>) and paste it below.
                      </li>
                    </ol>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-display text-[0.68rem] uppercase tracking-wider text-ink-faded">
                    Google OAuth Client ID
                  </label>
                  <Input
                    value={gdrive.clientId}
                    onChange={(e) => setGoogleClientId(e.target.value)}
                    placeholder="1234567890-abcdefg.apps.googleusercontent.com"
                    className="h-8 font-mono text-xs bg-parchment-light"
                  />
                </div>

                {gdrive.lastError && (
                  <div className="rounded-sm border border-oxblood/50 bg-oxblood/10 px-2.5 py-1.5 text-oxblood-deep">
                    {gdrive.lastError}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!isGoogleDriveSignedIn() ? (
                    <Button
                      type="button"
                      disabled={gdrive.syncing || !gdrive.clientId.trim()}
                      onClick={async () => {
                        const ok = await signInGoogleDrive();
                        if (ok) toast.success('Signed in to Google Drive!');
                      }}
                      className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
                    >
                      <LogIn className="mr-1.5 h-4 w-4" />
                      {gdrive.syncing ? 'Signing in...' : 'Sign in with Google'}
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        disabled={gdrive.syncing}
                        onClick={async () => {
                          try {
                            await pushToGoogleDrive();
                            toast.success('Pushed full vault to Google Drive');
                          } catch (e) {
                            toast.error((e as Error).message);
                          }
                        }}
                        className="bg-oxblood text-primary-foreground hover:bg-oxblood-deep font-display"
                      >
                        <Upload className="mr-1.5 h-3.5 w-3.5" />
                        {gdrive.syncing ? 'Syncing...' : 'Push to Drive'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={gdrive.syncing}
                        onClick={async () => {
                          try {
                            const res = await pullFromGoogleDrive(importMode);
                            toast.success(
                              `Pulled from Google Drive (${res.charactersImported} hero(es), ${res.libraryEntriesAdded} library entries)`,
                            );
                          } catch (e) {
                            toast.error((e as Error).message);
                          }
                        }}
                        className="border-forest/50 bg-parchment-light text-forest hover:bg-forest/10 font-display"
                      >
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Pull from Drive
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          signOutGoogleDrive();
                          toast.info('Signed out of Google Drive');
                        }}
                        className="border-ink/35 bg-parchment-light text-ink-faded hover:text-oxblood-deep"
                      >
                        <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign Out
                      </Button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-2.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gdrive.autoSync}
                      onChange={(e) => setGoogleAutoSync(e.target.checked)}
                      className="h-3.5 w-3.5 accent-oxblood"
                    />
                    <span>Auto-push changes to Google Drive while signed in</span>
                  </label>
                  {gdrive.lastSyncedAt && (
                    <span className="text-[0.68rem] text-forest font-display">
                      Last synced: {new Date(gdrive.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
