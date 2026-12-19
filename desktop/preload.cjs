if (location.protocol === 'file:') {
  const { contextBridge, ipcRenderer } = require('electron');
  contextBridge.exposeInMainWorld('activateDesktop', code => ipcRenderer.invoke('activate', code));
  contextBridge.exposeInMainWorld('createWorkshop', (name, password) => ipcRenderer.invoke('initialize', name, password));
}
