const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__NETGIT_DESKTOP__', {
  platform: process.platform,
  arch: process.arch,
  offlineCapable: true,
  readOfflinePack: () => ipcRenderer.invoke('netgit:readOfflinePack'),
  saveLocalProgress: (jsonText) => ipcRenderer.invoke('netgit:saveLocalProgress', jsonText),
  loadLocalProgress: () => ipcRenderer.invoke('netgit:loadLocalProgress'),
});
