import type { StateStorage } from 'zustand/middleware';
import type { Character, Library } from './types';

export const STORAGE_KEY = 'dnd2024-vault';
const IDB_NAME = 'dnd2024-codex-db';
const IDB_STORE = 'vault';

// =====================================================================
// 1. IndexedDB + LocalStorage Hybrid Persistence with Debounced Writes
// =====================================================================

let dbPromise: Promise<IDBDatabase> | null = null;

function openCodexDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbPromise = null;
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

export async function idbGet(key: string): Promise<string | null> {
  try {
    const db = await openCodexDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function idbSet(key: string, value: string): Promise<void> {
  try {
    const db = await openCodexDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore IndexedDB errors in private browsing
  }
}

export async function idbRemove(key: string): Promise<void> {
  try {
    const db = await openCodexDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore IndexedDB errors
  }
}

let pendingWrite: { name: string; value: string } | null = null;
let writeTimer: ReturnType<typeof setTimeout> | null = null;
let flushListenersAttached = false;

function flushPendingWrite() {
  if (!pendingWrite) return;
  const { name, value } = pendingWrite;
  pendingWrite = null;
  if (writeTimer) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
  try {
    window.localStorage.setItem(name, value);
  } catch {
    // If localStorage 5MB quota is exceeded, remove the stale localStorage copy
    // so IndexedDB (which holds the full, up-to-date vault) is read on next reload.
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore
    }
  }
  void idbSet(name, value);
  if (autoSyncLinkedFile && activeFileHandle) {
    void writeToLinkedFileSilent(value);
  }
}

export const codexStorage: StateStorage = {
  getItem: (name: string): string | null | Promise<string | null> => {
    if (typeof window === 'undefined') return null;
    if (pendingWrite && pendingWrite.name === name) {
      return pendingWrite.value;
    }
    const local = window.localStorage.getItem(name);
    if (local) {
      // Only backfill IndexedDB if IndexedDB has no copy yet (never overwrite newer IDB data)
      void idbGet(name).then((existing) => {
        if (!existing) void idbSet(name, local);
      });
      return local;
    }
    return idbGet(name);
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined') return;
    if (!flushListenersAttached) {
      flushListenersAttached = true;
      window.addEventListener('beforeunload', flushPendingWrite);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushPendingWrite();
      });
    }
    pendingWrite = { name, value };
    if (writeTimer) clearTimeout(writeTimer);
    writeTimer = setTimeout(flushPendingWrite, 150);
  },
  removeItem: (name: string): void => {
    if (typeof window === 'undefined') return;
    pendingWrite = null;
    if (writeTimer) {
      clearTimeout(writeTimer);
      writeTimer = null;
    }
    window.localStorage.removeItem(name);
    void idbRemove(name);
  },
};

// =====================================================================
// 2. Linked Local File Sync (File System Access API — OneDrive / Cloud)
// =====================================================================

let activeFileHandle: any = null;
let autoSyncLinkedFile = false;
const fileHandleListeners = new Set<() => void>();

function notifyFileHandleListeners() {
  fileHandleListeners.forEach((fn) => fn());
}

export function subscribeLinkedFile(listener: () => void): () => void {
  fileHandleListeners.add(listener);
  return () => fileHandleListeners.delete(listener);
}

export function getLinkedFileInfo(): {
  supported: boolean;
  fileName: string | null;
  autoSync: boolean;
} {
  const supported =
    typeof window !== 'undefined' &&
    'showSaveFilePicker' in window &&
    'showOpenFilePicker' in window;
  return {
    supported,
    fileName: activeFileHandle?.name ?? null,
    autoSync: autoSyncLinkedFile,
  };
}

export function setLinkedFileAutoSync(enabled: boolean) {
  autoSyncLinkedFile = enabled;
  notifyFileHandleListeners();
}

export function unlinkLocalFile() {
  activeFileHandle = null;
  autoSyncLinkedFile = false;
  notifyFileHandleListeners();
}

async function writeToLinkedFileSilent(rawJsonOrPayload: string) {
  if (!activeFileHandle) return;
  try {
    // If rawJsonOrPayload is Zustand's wrapper, format a clean CodexBundle
    let out = rawJsonOrPayload;
    try {
      const parsed = JSON.parse(rawJsonOrPayload);
      if (parsed?.state?.characters && parsed?.state?.library) {
        out = JSON.stringify(
          {
            format: 'dnd2024-codex',
            version: 3,
            exportedAt: new Date().toISOString(),
            characters: parsed.state.characters,
            library: parsed.state.library,
          },
          null,
          2,
        );
      }
    } catch {
      // use as-is
    }
    const writable = await activeFileHandle.createWritable();
    await writable.write(out);
    await writable.close();
  } catch {
    // ignore background write failure if permission revoked
  }
}

export async function linkAndSaveLocalFile(bundleJson: string): Promise<string> {
  const w = window as any;
  if (!w.showSaveFilePicker) {
    throw new Error('Your browser does not support direct local file linking. Use Download File instead.');
  }
  const handle = await w.showSaveFilePicker({
    suggestedName: 'adventurers-codex.json',
    types: [
      {
        description: 'Adventurer Codex Vault (.json)',
        accept: { 'application/json': ['.json'] },
      },
    ],
  });
  activeFileHandle = handle;
  autoSyncLinkedFile = true;
  const writable = await handle.createWritable();
  await writable.write(bundleJson);
  await writable.close();
  notifyFileHandleListeners();
  return handle.name as string;
}

export async function saveToCurrentLinkedFile(bundleJson: string): Promise<string> {
  if (!activeFileHandle) {
    return linkAndSaveLocalFile(bundleJson);
  }
  const writable = await activeFileHandle.createWritable();
  await writable.write(bundleJson);
  await writable.close();
  return activeFileHandle.name as string;
}

export async function openAndLinkLocalFile(): Promise<{ fileName: string; text: string }> {
  const w = window as any;
  if (!w.showOpenFilePicker) {
    throw new Error('Your browser does not support direct local file linking. Use Upload File instead.');
  }
  const [handle] = await w.showOpenFilePicker({
    multiple: false,
    types: [
      {
        description: 'Adventurer Codex Vault (.json)',
        accept: { 'application/json': ['.json'] },
      },
    ],
  });
  activeFileHandle = handle;
  const file = await handle.getFile();
  const text = await file.text();
  notifyFileHandleListeners();
  return { fileName: handle.name as string, text };
}

// =====================================================================
// 3. Portable Bundles & Compressed Share Codes (codex1:...)
// =====================================================================

export interface CodexBundle {
  format: 'dnd2024-codex';
  version: number;
  exportedAt: string;
  scope: 'full' | 'character' | 'library';
  characters?: Record<string, Character>;
  library?: Partial<Library>;
}

function uint8ToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUint8(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Compress a CodexBundle or JSON string into a compact `codex1:...` Share Code
 * using native CompressionStream('deflate-raw').
 */
export async function encodeShareCode(jsonString: string): Promise<string> {
  const rawBytes = new TextEncoder().encode(jsonString);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const compressedBuffer = await new Response(cs.readable).arrayBuffer();
      return `codex1z:${uint8ToBase64Url(new Uint8Array(compressedBuffer))}`;
    } catch {
      // fallback to uncompressed
    }
  }
  return `codex1u:${uint8ToBase64Url(rawBytes)}`;
}

/**
 * Decode either a `codex1z:...` / `codex1u:...` Share Code, a full URL containing
 * `#import=codex1...`, or raw JSON text into a parsed object.
 */
export async function decodeShareCodeOrJson(input: string): Promise<any> {
  let trimmed = input.trim();
  if (!trimmed) throw new Error('Empty import data');

  // If the user pasted a full URL containing #import=... or ?import=...
  const hashMatch = /[?#&]import=(codex1[zu]:[A-Za-z0-9_-]+)/.exec(trimmed);
  if (hashMatch) {
    trimmed = hashMatch[1];
  }

  if (trimmed.startsWith('codex1z:')) {
    const payload = trimmed.slice('codex1z:'.length);
    const compressed = base64UrlToUint8(payload);
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('This browser does not support DecompressionStream');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressed);
    writer.close();
    const decompressedBuffer = await new Response(ds.readable).arrayBuffer();
    const text = new TextDecoder().decode(decompressedBuffer);
    return JSON.parse(text);
  }

  if (trimmed.startsWith('codex1u:')) {
    const payload = trimmed.slice('codex1u:'.length);
    const rawBytes = base64UrlToUint8(payload);
    const text = new TextDecoder().decode(rawBytes);
    return JSON.parse(text);
  }

  return JSON.parse(trimmed);
}
