const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('emotionAPI', {
  analyze: async (text) => {
    return await ipcRenderer.invoke('analyze-emotion', text);
  }
});
