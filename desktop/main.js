const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, shell } = require('electron');

const USER_PROGRESS_FILE = () => path.join(app.getPath('userData'), 'netgit-academy-progress.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

let localServer = null;

function getDistCandidates() {
  const candidates = [];
  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, 'dist'));
  }
  try {
    if (app && typeof app.getAppPath === 'function') {
      candidates.push(path.join(app.getAppPath(), 'dist'));
    }
  } catch {
    // Ignore if app path is not initialized yet
  }
  candidates.push(path.join(__dirname, 'dist'));
  candidates.push(path.resolve(__dirname, '..', 'dist'));
  return [...new Set(candidates.filter(Boolean))];
}

function resolveDistDir() {
  const candidates = getDistCandidates();
  for (const dir of candidates) {
    try {
      const indexFile = path.join(dir, 'index.html');
      if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) {
        return { distDir: dir, candidates };
      }
    } catch {
      // Ignore unreadable candidate and continue fallback chain
    }
  }
  return { distDir: null, candidates };
}

function renderMissingBundleHtml(candidates) {
  const rows = candidates
    .map((c) => `<li><code>${String(path.join(c, 'index.html')).replace(/</g, '&lt;')}</code></li>`)
    .join('');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>NetGit Academy Desktop — Bundle Not Found</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #F8F9FA; color: #111827; margin: 0; padding: 48px 24px; }
    .card { max-width: 640px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 10px; padding: 28px; }
    h1 { margin: 0 0 10px; font-size: 18px; }
    p { font-size: 14px; color: #4B5563; line-height: 1.5; }
    code { font-family: ui-monospace, Menlo, monospace; font-size: 12px; background: #F3F4F6; padding: 2px 6px; border-radius: 4px; color: #111827; }
    ul { padding-left: 18px; color: #4B5563; font-size: 13px; }
    li { margin-bottom: 6px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>NetGit Academy Desktop could not locate the UI bundle</h1>
    <p>No packaged <code>dist/index.html</code> file was found at startup. Rebuild the desktop bundle using <code>npm run build:desktop</code> before packaging.</p>
    <p>Checked paths:</p>
    <ul>${rows}</ul>
  </div>
</body>
</html>`;
}

async function isDevServerReachable(devUrl) {
  return new Promise((resolve) => {
    try {
      const req = http.get(devUrl, { timeout: 900 }, (res) => {
        res.resume();
        resolve((res.statusCode || 500) < 500);
      });
      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

function startOfflineAssetServer(distDir, checkedCandidates) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (!distDir) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderMissingBundleHtml(checkedCandidates));
        return;
      }

      try {
        const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
        const normalized = path.normalize(reqPath).replace(/^([/\\]*\.\.[/\\])+/, '');
        const rel = normalized.replace(/^[/\\]+/, '');
        let target = path.join(distDir, rel === '' ? 'index.html' : rel);

        if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
          target = path.join(distDir, 'index.html');
        }

        if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderMissingBundleHtml(checkedCandidates));
          return;
        }

        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        const stream = fs.createReadStream(target);
        stream.on('error', (err) => {
          if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          }
          res.end(`Failed to read asset: ${err.message}`);
        });
        stream.pipe(res);
      } catch (err) {
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        }
        res.end(renderMissingBundleHtml(checkedCandidates));
      }
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      localServer = server;
      resolve(typeof addr === 'object' && addr ? addr.port : 4173);
    });
  });
}

async function createMainWindow() {
  const { distDir, candidates } = resolveDistDir();
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    title: 'NetGit Academy Desktop',
    backgroundColor: '#F8F9FA',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.NETGIT_DEV_URL;
  if (!distDir && devUrl && (await isDevServerReachable(devUrl))) {
    win.loadURL(devUrl);
  } else {
    const port = await startOfflineAssetServer(distDir, candidates);
    win.loadURL(`http://127.0.0.1:${port}/`);
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

ipcMain.handle('netgit:readOfflinePack', () => {
  const { distDir } = resolveDistDir();
  const packCandidates = [
    distDir ? path.join(distDir, 'offline-lab-pack.json') : '',
    path.join(__dirname, 'dist-pack', 'netgit-academy-offline-pack.json'),
    process.resourcesPath ? path.join(process.resourcesPath, 'dist', 'offline-lab-pack.json') : '',
  ].filter(Boolean);

  for (const candidate of packCandidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return fs.readFileSync(candidate, 'utf8');
      }
    } catch {
      // Ignore unreadable candidate
    }
  }
  return null;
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
  try {
    const file = USER_PROGRESS_FILE();
    if (!fs.existsSync(file)) return null;
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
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
