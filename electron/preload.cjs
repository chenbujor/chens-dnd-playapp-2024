const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('codexDesktop', {
  isDesktop: true,
  googleSignIn: (clientId) => ipcRenderer.invoke('google-oauth-signin', clientId),
});
