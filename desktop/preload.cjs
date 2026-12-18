if (location.protocol === 'file:') {
  const { contextBridge, ipcRenderer } = require('electron');
  contextBridge.exposeInMainWorld('createWorkshop', (name, password) => ipcRenderer.invoke('initialize', name, password));
}
