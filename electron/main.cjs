const { app, BrowserWindow, shell } = require('electron');
const fs = require('fs');
const path = require('path');

function resolveServerUrl() {
  if (process.env.PAPA_PAU_SERVER_URL && process.env.PAPA_PAU_SERVER_URL.trim()) {
    return process.env.PAPA_PAU_SERVER_URL.trim().replace(/\/+$/, '');
  }
  try {
    const cfgPath = path.join(__dirname, 'server-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (parsed && typeof parsed.url === 'string' && parsed.url.trim()) {
        return parsed.url.trim().replace(/\/+$/, '');
      }
    }
  } catch {
    // Fallback to default URL
  }
  return 'https://papapau3d.onrender.com';
}

const SERVER_URL = resolveServerUrl();

let mainWindow = null;

function resolveAppAsset(...segments) {
  const appRoot = app.getAppPath();
  const candidate = path.join(appRoot, ...segments);
  if (fs.existsSync(candidate)) return candidate;
  return path.join(__dirname, '..', ...segments);
}

async function loadLiveServer(win) {
  if (!win || win.isDestroyed()) return;
  try {
    // Clear HTTP cache and any previously registered Service Workers / CacheStorage
    // while keeping cookies and localStorage so saved accounts stay logged in.
    await win.webContents.session.clearCache();
    await win.webContents.session.clearStorageData({
      storages: ['serviceworkers', 'cachestorage'],
    });
  } catch {
    // Continue loading even if cache cleanup fails
  }
  if (!win || win.isDestroyed()) return;
  win.loadURL(SERVER_URL, {
    extraHeaders: 'pragma: no-cache\nCache-Control: no-cache, no-store, must-revalidate',
  });
}

function createWindow() {
  const iconPath = resolveAppAsset('public', 'pwa-512x512.png');
  const offlinePath = resolveAppAsset('public', 'offline.html');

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
    if (
      input.type === 'keyDown' &&
      (input.key === 'F5' || ((input.control || input.meta) && input.key.toLowerCase() === 'r')) &&
      mainWindow
    ) {
      event.preventDefault();
      void loadLiveServer(mainWindow);
    }
  });

  mainWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, _errorDescription, validatedURL, isMainFrame) => {
      if (!isMainFrame || errorCode === -3) return;
      if (validatedURL && validatedURL.startsWith('file://')) return;
      if (mainWindow && fs.existsSync(offlinePath)) {
        mainWindow.loadFile(offlinePath);
      }
    },
  );

  mainWindow.webContents.on('did-navigate', (_event, url, httpResponseCode) => {
    if (
      typeof httpResponseCode === 'number' &&
      httpResponseCode >= 500 &&
      url &&
      !url.startsWith('file://') &&
      mainWindow &&
      fs.existsSync(offlinePath)
    ) {
      mainWindow.loadFile(offlinePath);
    }
  });

  void loadLiveServer(mainWindow);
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

  app.whenReady().then(() => {
    createWindow();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
