const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, shell } = require('electron');

const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const USER_PROGRESS_FILE = () => path.join(app.getPath('userData'), 'netgit-academy-progress.json');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    title: 'NetGit Academy Desktop',
    backgroundColor: '#0E0E12',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const indexPath = path.join(DIST_DIR, 'index.html');
  win.loadFile(indexPath);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

ipcMain.handle('netgit:readOfflinePack', () => {
  const packPath = path.join(DIST_DIR, 'offline-lab-pack.json');
  if (!fs.existsSync(packPath)) return null;
  return fs.readFileSync(packPath, 'utf8');
});

ipcMain.handle('netgit:saveLocalProgress', (_event, jsonText) => {
  try {
    fs.writeFileSync(USER_PROGRESS_FILE(), String(jsonText), 'utf8');
    return { ok: true };
  } catch (err) {
    return { ok: false, message: String(err) };
  }
});

ipcMain.handle('netgit:loadLocalProgress', () => {
  const file = USER_PROGRESS_FILE();
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, 'utf8');
});

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
