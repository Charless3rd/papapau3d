const { app, BrowserWindow, shell } = require('electron');
const http = require('http');
const net = require('net');
const path = require('path');
const { pathToFileURL } = require('url');

let mainWindow = null;

function findAvailablePort(preferredPort) {
  return new Promise((resolve, reject) => {
    const tester = net.createServer();
    tester.once('error', () => {
      const fallback = net.createServer();
      fallback.once('error', reject);
      fallback.listen(0, '127.0.0.1', () => {
        const addr = fallback.address();
        const port = typeof addr === 'object' && addr ? addr.port : 3000;
        fallback.close(() => resolve(port));
      });
    });
    tester.listen(preferredPort, '127.0.0.1', () => {
      tester.close(() => resolve(preferredPort));
    });
  });
}

function waitForHealth(url, timeoutMs = 15000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
          return;
        }
        retry();
      });
      req.on('error', retry);
      req.setTimeout(1000, () => {
        req.destroy();
        retry();
      });
    };

    const retry = () => {
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('Tempo esgotado iniciando servidor local do jogo.'));
        return;
      }
      setTimeout(check, 150);
    };

    check();
  });
}

async function startEmbeddedServer() {
  const appRoot = app.getAppPath();
  const distDir = path.join(appRoot, 'dist');
  const serverEntry = path.join(appRoot, 'dist-electron', 'server.mjs');
  const port = await findAvailablePort(3000);

  process.env.NODE_ENV = 'production';
  process.env.HOST = '127.0.0.1';
  process.env.PORT = String(port);
  process.env.DATA_DIR = path.join(app.getPath('userData'), 'data');
  process.env.DIST_DIR = distDir;

  await import(pathToFileURL(serverEntry).href);
  await waitForHealth(`http://127.0.0.1:${port}/api/health`);
  return `http://127.0.0.1:${port}`;
}

function createWindow(startUrl) {
  const appRoot = app.getAppPath();
  const iconPath = path.join(appRoot, 'dist', 'pwa-512x512.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 760,
    minWidth: 960,
    minHeight: 600,
    title: 'Papa-Pau 3D: Floresta Noturna & Exu Bolinha',
    backgroundColor: '#09090b',
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11' && mainWindow) {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  mainWindow.loadURL(startUrl);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    const startUrl = await startEmbeddedServer();
    createWindow(startUrl);
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
