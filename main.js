const { app, BrowserWindow, globalShortcut, ipcMain, nativeTheme, shell, dialog, Menu } = require('electron');
const fs = require('fs');
const path = require('path');

let win = null;

const documentsPath = app.getPath('documents');
const jsonPath = path.join(documentsPath, 'core-links.json');

const defaultData = { links: [], categories: [] };

function initDatabase() {
  if (!fs.existsSync(jsonPath)) { fs.writeFileSync(jsonPath, JSON.stringify(defaultData, null, 2), 'utf-8'); }
}

app.on('window-all-closed', (e) => { e.preventDefault(); });

function createWindow() {
  if (win !== null) return;
  win = new BrowserWindow({
    width: 1050, height: 740, frame: false, resizable: false, alwaysOnTop: true, transparent: true, backgroundColor: '#00000000', hasShadow: false, center: true, show: false, 
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: path.join(__dirname, 'preload.js') }
  });
  win.loadFile('index.html');

  win.setSkipTaskbar(true); 

  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  initDatabase(); 
  createWindow();

  app.setLoginItemSettings({
    openAtLogin: true,
    path: app.getPath('exe') 
  });

  win.once('ready-to-show', () => { win.show(); win.focus(); win.webContents.send('launcher-opened'); });
  
  globalShortcut.register('Alt+Space', () => {
    if (win) {
      if (win.isVisible() && win.isFocused()) { 
        win.webContents.send('launcher-closed'); 
      } 
      else { 
        // 1. AVISAMOS AL CÓDIGO ANTES DE QUE WINDOWS MUESTRE LA VENTANA
        win.webContents.send('launcher-opened'); 
        win.webContents.send('system-theme-changed', nativeTheme.shouldUseDarkColors); 
        
        if (win.isMinimized()) win.restore();
        win.setAlwaysOnTop(true);
        win.show(); 
        win.focus(); 
      }
    }
  });
});

ipcMain.on('show-context-menu', (event, id) => {
  const template = [
    { label: '⭐ Alternar Favorito', click: () => { event.sender.send('context-action', 'toggle-fav', id); } },
    { label: '✏️ Editar Elemento', click: () => { event.sender.send('context-action', 'edit', id); } },
    { type: 'separator' },
    { label: '❌ Eliminar Elemento', click: () => { event.sender.send('context-action', 'delete', id); } }
  ];
  const menu = Menu.buildFromTemplate(template);
  menu.popup(BrowserWindow.fromWebContents(event.sender));
});

ipcMain.handle('get-links', () => {
  try { return JSON.parse(fs.readFileSync(jsonPath, 'utf-8')); } catch (err) { return defaultData; }
});

ipcMain.handle('save-links', (event, data) => {
  try { fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), 'utf-8'); return true; } catch (err) { return false; }
});

ipcMain.handle('select-file', () => {
  const result = dialog.showOpenDialogSync(win, { title: 'Seleccionar Archivo', properties: ['openFile'], filters: [{ name: 'Ejecutables', extensions: ['exe', 'bat', 'ps1', 'lnk'] }, { name: 'Todos', extensions: ['*'] }] });
  return result ? result[0] : null;
});

ipcMain.handle('export-data', () => {
  try {
    const data = fs.readFileSync(jsonPath, 'utf-8');
    const savePath = dialog.showSaveDialogSync(win, { title: 'Exportar Catálogo Core', defaultPath: 'core-catalogo.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (savePath) { fs.writeFileSync(savePath, data, 'utf-8'); return true; }
  } catch (err) { return false; }
  return false;
});

ipcMain.handle('import-data', () => {
  try {
    const openPath = dialog.showOpenDialogSync(win, { title: 'Importar Catálogo', properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (openPath && openPath[0]) {
      const data = fs.readFileSync(openPath[0], 'utf-8');
      fs.writeFileSync(jsonPath, data, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) { return null; }
  return null;
});

ipcMain.handle('open-external', (event, url) => {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    shell.openExternal(url);
  }
});

ipcMain.handle('open-path', (event, p) => shell.openPath(p));
ipcMain.on('hide-window', () => { if (win) win.hide(); });
app.on('will-quit', () => { globalShortcut.unregisterAll(); });