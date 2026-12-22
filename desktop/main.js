const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, shell } = require('electron');

const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const USER_PROGRESS_FILE = () => path.join(app.getPath('userData'), 'netgit-academy-progress.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

let localServer = null;

function startOfflineAssetServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let target = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        target = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      localServer = server;
      resolve(typeof addr === 'object' && addr ? addr.port : 4173);
    });
  });
}

async function createMainWindow() {
  const port = await startOfflineAssetServer();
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

  win.loadURL(`http://127.0.0.1:${port}/`);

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
  if (localServer) {
    localServer.close();
    localServer = null;
  }
  if (process.platform !== 'darwin') app.quit();
});
