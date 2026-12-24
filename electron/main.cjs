const { app, BrowserWindow, Menu, clipboard, ipcMain, shell } = require('electron');
const http = require('http');
const path = require('path');
const fs = require('fs');

const APP_TITLE = "Chen's D&D Playapp 2024";
app.setName(APP_TITLE);

// Track Electron shell file mtimes so Ctrl+R can auto-relaunch if main/preload changed
const mainFilePath = __filename;
const preloadFilePath = path.join(__dirname, 'preload.cjs');
const getMtime = (p) => {
  try {
    return fs.statSync(p).mtimeMs;
  } catch {
    return 0;
  }
};
const startupMainMtime = getMtime(mainFilePath);
const startupPreloadMtime = getMtime(preloadFilePath);
const hasElectronShellChanged = () =>
  getMtime(mainFilePath) !== startupMainMtime || getMtime(preloadFilePath) !== startupPreloadMtime;

// Store persistent data in %APPDATA%\Chen's D&D Playapp 2024
const userDataDir = path.join(app.getPath('appData'), "Chen's D&D Playapp 2024");
app.setPath('userData', userDataDir);

const windowStateFile = path.join(userDataDir, 'window-state.json');

function loadWindowState() {
  try {
    const raw = fs.readFileSync(windowStateFile, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      width: typeof parsed.width === 'number' ? Math.max(900, parsed.width) : 1380,
      height: typeof parsed.height === 'number' ? Math.max(650, parsed.height) : 880,
      isMaximized: Boolean(parsed.isMaximized),
      zoomLevel: typeof parsed.zoomLevel === 'number' ? parsed.zoomLevel : 0,
      lastHash: typeof parsed.lastHash === 'string' ? parsed.lastHash : '',
    };
  } catch {
    return { width: 1380, height: 880, isMaximized: false, zoomLevel: 0, lastHash: '' };
  }
}

function saveWindowState(win) {
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    const zoomLevel = win.webContents.getZoomLevel();
    let lastHash = '';
    try {
      const currentUrl = win.webContents.getURL();
      if (currentUrl) {
        lastHash = new URL(currentUrl).hash || '';
      }
    } catch {
      // ignore URL parse errors
    }
    fs.writeFileSync(
      windowStateFile,
      JSON.stringify({ width: bounds.width, height: bounds.height, isMaximized, zoomLevel, lastHash }, null, 2),
      'utf8',
    );
  } catch {
    // ignore state save errors
  }
}

function createWindow() {
  const state = loadWindowState();
  const iconPath = path.join(__dirname, '..', 'public', 'app-icon.ico');

  const win = new BrowserWindow({
    title: APP_TITLE,
    width: state.width,
    height: state.height,
    minWidth: 860,
    minHeight: 600,
    backgroundColor: '#f5ecd7',
    autoHideMenuBar: true,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (state.isMaximized) {
    win.maximize();
  }

  win.on('page-title-updated', (e) => {
    e.preventDefault();
    win.setTitle(APP_TITLE);
  });

  win.on('close', () => saveWindowState(win));

  // Restore saved zoom & support browser-like zoom (Ctrl+=/- /0 and Ctrl+Mouse Wheel)
  let currentZoom = state.zoomLevel;

  const setZoom = (level) => {
    currentZoom = Math.max(-4, Math.min(5, Math.round(level * 10) / 10));
    win.webContents.setZoomLevel(currentZoom);
    saveWindowState(win);
  };

  const adjustZoom = (delta) => {
    setZoom(currentZoom + delta);
  };

  win.webContents.on('did-finish-load', () => {
    win.webContents.setZoomLevel(currentZoom);
  });

  win.webContents.on('zoom-changed', (_e, zoomDirection) => {
    adjustZoom(zoomDirection === 'in' ? 0.5 : -0.5);
  });

  const handleSmartReload = () => {
    saveWindowState(win);
    if (hasElectronShellChanged()) {
      app.releaseSingleInstanceLock();
      app.relaunch();
      app.exit(0);
    } else {
      win.webContents.reloadIgnoringCache();
    }
  };

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;

    if ((input.alt && !input.control && !input.meta && input.key === 'Enter') || input.key === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
      return;
    }

    if (input.key === 'F5' || ((input.control || input.meta) && input.key.toLowerCase() === 'r')) {
      event.preventDefault();
      handleSmartReload();
      return;
    }

    if (input.control || input.meta) {
      if (input.key === '=' || input.key === '+') {
        event.preventDefault();
        adjustZoom(0.5);
      } else if (input.key === '-' || input.key === '_') {
        event.preventDefault();
        adjustZoom(-0.5);
      } else if (input.key === '0') {
        event.preventDefault();
        setZoom(0);
      }
    }
  });

  // Browser-like right-click context menu (Cut / Copy / Paste / Select All / Spellcheck / Copy Link)
  win.webContents.on('context-menu', (_event, params) => {
    const template = [];

    if (params.misspelledWord && params.dictionarySuggestions?.length) {
      for (const suggestion of params.dictionarySuggestions.slice(0, 5)) {
        template.push({
          label: suggestion,
          click: () => win.webContents.replaceMisspelling(suggestion),
        });
      }
      template.push({ type: 'separator' });
    }

    if (params.isEditable) {
      template.push(
        { role: 'undo', enabled: params.editFlags.canUndo },
        { role: 'redo', enabled: params.editFlags.canRedo },
        { type: 'separator' },
        { role: 'cut', enabled: params.editFlags.canCut },
        { role: 'copy', enabled: params.editFlags.canCopy },
        { role: 'paste', enabled: params.editFlags.canPaste },
        { role: 'pasteAndMatchStyle', label: 'Paste as Plain Text', enabled: params.editFlags.canPaste },
        { role: 'delete', enabled: params.editFlags.canDelete },
        { type: 'separator' },
        { role: 'selectAll', enabled: params.editFlags.canSelectAll },
      );
    } else if (params.selectionText && params.selectionText.trim().length > 0) {
      template.push({ role: 'copy' });
    }

    if (params.linkURL) {
      if (template.length > 0) template.push({ type: 'separator' });
      template.push({
        label: 'Copy Link Address',
        click: () => clipboard.writeText(params.linkURL),
      });
    }

    if (template.length > 0) {
      Menu.buildFromTemplate(template).popup({ window: win });
    }
  });

  // Open external links in default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  win.webContents.on('did-navigate-in-page', () => {
    saveWindowState(win);
  });

  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
  const initialHash = state.lastHash ? state.lastHash.replace(/^#/, '') : '';
  win.loadFile(distIndex, initialHash ? { hash: initialHash } : undefined);
}

// Loopback Google OAuth handler for Electron desktop (opens in system browser, returns token via 127.0.0.1:48291)
const OAUTH_PORT = 48291;
let activeOAuthServer = null;

ipcMain.handle('google-oauth-signin', async (_event, clientId) => {
  if (!clientId || typeof clientId !== 'string') {
    throw new Error('Missing Google OAuth Client ID');
  }
  if (activeOAuthServer) {
    try { activeOAuthServer.close(); } catch { /* ignore */ }
    activeOAuthServer = null;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      if (activeOAuthServer) {
        try { activeOAuthServer.close(); } catch { /* ignore */ }
        activeOAuthServer = null;
      }
      const win = BrowserWindow.getAllWindows()[0];
      if (win) {
        if (win.isMinimized()) win.restore();
        win.focus();
      }
      if (err) reject(err);
      else resolve(result);
    };

    const callbackHtml = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Chen's D&amp;D Playapp 2024 — Google Sign-In</title></head>
<body style="font-family:Georgia,serif;background:#f5ecd7;color:#2a1f16;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
  <div id="msg" style="padding:24px 32px;border:2px solid #8b2635;border-radius:6px;background:#faf5e8;text-align:center;max-width:420px;">
    <h2 style="margin:0 0 8px;color:#6e1d29;">Completing Google Sign-In...</h2>
    <p style="margin:0;font-size:14px;">Please wait a moment.</p>
  </div>
  <script>
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = params.get('access_token');
    const expiresIn = parseInt(params.get('expires_in') || '3600', 10);
    const err = params.get('error');
    fetch('/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken, expiresIn, error: err })
    }).finally(() => {
      document.getElementById('msg').innerHTML = accessToken
        ? '<h2 style="margin:0 0 8px;color:#2f5d3a;">Signed in!</h2><p style="margin:0;font-size:14px;">Google Drive is connected to Chen\\'s D&amp;D Playapp 2024. You can close this tab.</p>'
        : '<h2 style="margin:0 0 8px;color:#8b2635;">Sign-In Cancelled</h2><p style="margin:0;font-size:14px;">' + (err || 'No access token received.') + '</p>';
    });
  </script>
</body>
</html>`;

    const server = http.createServer((req, res) => {
      if (req.method === 'GET' && req.url && req.url.startsWith('/oauth')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(callbackHtml);
        return;
      }
      if (req.method === 'POST' && req.url === '/token') {
        let body = '';
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', () => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end('{"ok":true}');
          try {
            const parsed = JSON.parse(body);
            if (parsed.accessToken) {
              finish(null, { accessToken: parsed.accessToken, expiresIn: parsed.expiresIn || 3600 });
            } else {
              finish(new Error(parsed.error || 'Google Sign-In was cancelled'));
            }
          } catch {
            finish(new Error('Invalid OAuth callback response'));
          }
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });

    activeOAuthServer = server;

    const timeoutId = setTimeout(() => {
      finish(new Error('Google Sign-In timed out. Please try again.'));
    }, 180_000);

    server.on('error', (err) => {
      finish(new Error(`Could not start local OAuth listener on port ${OAUTH_PORT}: ${err.message}`));
    });

    server.listen(OAUTH_PORT, '127.0.0.1', () => {
      const redirectUri = `http://127.0.0.1:${OAUTH_PORT}/oauth`;
      const authUrl =
        'https://accounts.google.com/o/oauth2/v2/auth' +
        `?client_id=${encodeURIComponent(clientId.trim())}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        '&response_type=token' +
        `&scope=${encodeURIComponent('https://www.googleapis.com/auth/drive.file')}` +
        '&prompt=select_account';
      shell.openExternal(authUrl);
    });
  });
});

// Single-instance lock so double-clicking the shortcut focuses the existing window
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const existing = BrowserWindow.getAllWindows()[0];
    if (existing) {
      if (existing.isMinimized()) existing.restore();
      existing.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
