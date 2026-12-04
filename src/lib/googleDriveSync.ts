import { exportAllJson, useAppStore } from './store';

const STORAGE_KEY = 'codex-gdrive-sync-v1';
const SYNC_FILENAME = 'chens-dnd-playapp-2024-sync.json';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const DEFAULT_GOOGLE_CLIENT_ID =
  '318953428127-8og1pq6vjle3u0itrih0s7dfkhcjqudd.apps.googleusercontent.com';

export interface GoogleDriveSyncState {
  clientId: string;
  accessToken: string | null;
  tokenExpiry: number; // epoch ms
  autoSync: boolean;
  fileId: string | null;
  lastSyncedAt: number | null;
  lastError: string | null;
  syncing: boolean;
}

declare global {
  interface Window {
    codexDesktop?: {
      isDesktop: boolean;
      googleSignIn: (clientId: string) => Promise<{ accessToken: string; expiresIn: number }>;
    };
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; expires_in?: number; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
}

function loadPersisted(): GoogleDriveSyncState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GoogleDriveSyncState>;
      return {
        clientId: parsed.clientId?.trim() || DEFAULT_GOOGLE_CLIENT_ID,
        accessToken: parsed.accessToken ?? null,
        tokenExpiry: parsed.tokenExpiry ?? 0,
        autoSync: Boolean(parsed.autoSync),
        fileId: parsed.fileId ?? null,
        lastSyncedAt: parsed.lastSyncedAt ?? null,
        lastError: null,
        syncing: false,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    clientId: DEFAULT_GOOGLE_CLIENT_ID,
    accessToken: null,
    tokenExpiry: 0,
    autoSync: true,
    fileId: null,
    lastSyncedAt: null,
    lastError: null,
    syncing: false,
  };
}

let state: GoogleDriveSyncState = loadPersisted();
const listeners = new Set<() => void>();
let isApplyingRemote = false;
let autoPushTimer: number | null = null;

function notify() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        clientId: state.clientId,
        accessToken: state.accessToken,
        tokenExpiry: state.tokenExpiry,
        autoSync: state.autoSync,
        fileId: state.fileId,
        lastSyncedAt: state.lastSyncedAt,
      }),
    );
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn());
}

function setState(patch: Partial<GoogleDriveSyncState>) {
  state = { ...state, ...patch };
  notify();
}

export function getGoogleDriveState(): GoogleDriveSyncState {
  return state;
}

export function subscribeGoogleDrive(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isGoogleDriveSignedIn(): boolean {
  return Boolean(state.accessToken && Date.now() < state.tokenExpiry - 30_000);
}

export function setGoogleClientId(clientId: string) {
  setState({ clientId: clientId.trim(), lastError: null });
}

export function setGoogleAutoSync(autoSync: boolean) {
  setState({ autoSync });
}

export function signOutGoogleDrive() {
  setState({
    accessToken: null,
    tokenExpiry: 0,
    lastError: null,
  });
}

// Dynamically load Google Identity Services script for Web / Samsung PWA mode
function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.getElementById('google-gsi-client');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script')));
      return;
    }
    const script = document.createElement('script');
    script.id = 'google-gsi-client';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script (check internet connection)'));
    document.head.appendChild(script);
  });
}

/**
 * Sign in to Google Drive (works in both Electron Desktop via loopback OAuth AND Web/Samsung PWA via GIS).
 */
export async function signInGoogleDrive(): Promise<boolean> {
  const clientId = state.clientId.trim();
  if (!clientId) {
    setState({ lastError: 'Please paste your Google OAuth Client ID first.' });
    return false;
  }

  setState({ lastError: null, syncing: true });
  try {
    if (window.codexDesktop?.googleSignIn) {
      const { accessToken, expiresIn } = await window.codexDesktop.googleSignIn(clientId);
      setState({
        accessToken,
        tokenExpiry: Date.now() + (expiresIn || 3600) * 1000,
        syncing: false,
        lastError: null,
      });
      return true;
    }

    // Web / Samsung browser path
    await loadGisScript();
    const token = await new Promise<{ accessToken: string; expiresIn: number }>((resolve, reject) => {
      const client = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: clientId,
        scope: DRIVE_SCOPE,
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            reject(new Error(resp.error || 'Google sign-in was cancelled'));
            return;
          }
          resolve({
            accessToken: resp.access_token,
            expiresIn: resp.expires_in ?? 3600,
          });
        },
      });
      client.requestAccessToken({ prompt: '' });
    });

    setState({
      accessToken: token.accessToken,
      tokenExpiry: Date.now() + token.expiresIn * 1000,
      syncing: false,
      lastError: null,
    });
    return true;
  } catch (err) {
    setState({
      syncing: false,
      lastError: err instanceof Error ? err.message : 'Google Sign-In failed',
    });
    return false;
  }
}

async function ensureToken(): Promise<string> {
  if (isGoogleDriveSignedIn() && state.accessToken) {
    return state.accessToken;
  }
  const ok = await signInGoogleDrive();
  if (!ok || !state.accessToken) {
    throw new Error(state.lastError || 'Not signed in to Google Drive');
  }
  return state.accessToken;
}

async function findSyncFile(
  token: string,
): Promise<{ id: string; modifiedTime?: string } | null> {
  const q = encodeURIComponent(`name = '${SYNC_FILENAME}' and trashed = false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (res.status === 401) {
    setState({ accessToken: null, tokenExpiry: 0 });
    throw new Error('Google session expired — please click Sign in with Google again.');
  }
  if (!res.ok) {
    throw new Error(`Google Drive search failed (${res.status})`);
  }
  const data = (await res.json()) as { files?: { id: string; modifiedTime?: string }[] };
  return data.files?.[0] ?? null;
}

/**
 * Push the full local vault (characters + homebrew library + boards + pictures) to Google Drive.
 */
export async function pushToGoogleDrive(): Promise<void> {
  setState({ syncing: true, lastError: null });
  try {
    const token = await ensureToken();
    let fileId = state.fileId;
    if (!fileId) {
      const existing = await findSyncFile(token);
      fileId = existing?.id ?? null;
    }

    const payload = exportAllJson();
    const boundary = `codex_sync_${Date.now()}`;
    const metadata = fileId
      ? { name: SYNC_FILENAME, mimeType: 'application/json' }
      : { name: SYNC_FILENAME, mimeType: 'application/json' };

    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json\r\n\r\n` +
      `${payload}\r\n` +
      `--${boundary}--`;

    const url = fileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart&fields=id,modifiedTime`
      : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;

    const res = await fetch(url, {
      method: fileId ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    });

    if (res.status === 401) {
      setState({ accessToken: null, tokenExpiry: 0, syncing: false, lastError: 'Session expired — sign in again.' });
      throw new Error('Google session expired — please sign in again.');
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Upload failed (${res.status}): ${txt.slice(0, 120)}`);
    }

    const saved = (await res.json()) as { id: string };
    setState({
      fileId: saved.id,
      lastSyncedAt: Date.now(),
      syncing: false,
      lastError: null,
    });
  } catch (err) {
    setState({
      syncing: false,
      lastError: err instanceof Error ? err.message : 'Push to Google Drive failed',
    });
    throw err;
  }
}

/**
 * Pull the vault from Google Drive and import it into the local store.
 */
export async function pullFromGoogleDrive(
  mode: 'replace' | 'merge' = 'replace',
): Promise<{ charactersImported: number; libraryEntriesAdded: number }> {
  setState({ syncing: true, lastError: null });
  try {
    const token = await ensureToken();
    const existing = await findSyncFile(token);
    if (!existing) {
      setState({ syncing: false, lastError: 'No sync file found in Google Drive yet. Click Push to Drive first.' });
      throw new Error('No sync file found in Google Drive yet.');
    }

    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${existing.id}?alt=media`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (res.status === 401) {
      setState({ accessToken: null, tokenExpiry: 0, syncing: false, lastError: 'Session expired — sign in again.' });
      throw new Error('Google session expired — please sign in again.');
    }
    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }

    const parsed = await res.json();
    isApplyingRemote = true;
    let result: { charactersImported: number; libraryEntriesAdded: number };
    try {
      result = useAppStore.getState().importBundle(parsed, mode);
    } finally {
      window.setTimeout(() => {
        isApplyingRemote = false;
      }, 500);
    }

    setState({
      fileId: existing.id,
      lastSyncedAt: Date.now(),
      syncing: false,
      lastError: null,
    });
    return result;
  } catch (err) {
    setState({
      syncing: false,
      lastError: err instanceof Error ? err.message : 'Pull from Google Drive failed',
    });
    throw err;
  }
}

// Auto-push debounced 4s after store changes when signed in and autoSync is enabled
let autoSyncWired = false;
export function initGoogleDriveAutoSync() {
  if (autoSyncWired) return;
  autoSyncWired = true;
  useAppStore.subscribe((next, prev) => {
    if (isApplyingRemote) return;
    if (next.characters === prev.characters && next.library === prev.library) return;
    if (!state.autoSync || !isGoogleDriveSignedIn()) return;
    if (autoPushTimer !== null) window.clearTimeout(autoPushTimer);
    autoPushTimer = window.setTimeout(() => {
      autoPushTimer = null;
      if (state.autoSync && isGoogleDriveSignedIn() && !state.syncing) {
        void pushToGoogleDrive().catch(() => {
          // error stored in state.lastError
        });
      }
    }, 4000);
  });
}
