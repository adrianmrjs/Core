const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    getLinks: () => ipcRenderer.invoke('get-links'),
    saveLinks: (data) => ipcRenderer.invoke('save-links', data),
    selectFile: () => ipcRenderer.invoke('select-file'),
    exportData: () => ipcRenderer.invoke('export-data'),
    importData: () => ipcRenderer.invoke('import-data'),
    openExternal: (url) => ipcRenderer.invoke('open-external', url),
    openPath: (path) => ipcRenderer.invoke('open-path', path),
    hideWindow: () => ipcRenderer.send('hide-window'),
    
    showContextMenu: (id) => ipcRenderer.send('show-context-menu', id),
    onContextAction: (callback) => ipcRenderer.on('context-action', (_event, action, id) => callback(action, id)),
    
    onThemeChanged: (callback) => ipcRenderer.on('system-theme-changed', (_event, isDark) => callback(isDark)),
    onLauncherClosed: (callback) => ipcRenderer.on('launcher-closed', () => callback()),
    onLauncherOpened: (callback) => ipcRenderer.on('launcher-opened', () => callback())
});