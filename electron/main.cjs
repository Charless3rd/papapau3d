const { app, BrowserWindow, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const SERVER_URL = (
  process.env.PAPA_PAU_SERVER_URL || 'https://papapau3d.onrender.com'
)
  .trim()
  .replace(/\/+$/, '');

let mainWindow = null;

function resolveAppAsset(...segments) {
  const appRoot = app.getAppPath();
  const candidate = path.join(appRoot, ...segments);
  if (fs.existsSync(candidate)) return candidate;
  return path.join(__dirname, '..', ...segments);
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
    if (input.type === 'keyDown' && input.key === 'F5' && mainWindow) {
      event.preventDefault();
      mainWindow.loadURL(SERVER_URL);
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

  mainWindow.loadURL(SERVER_URL);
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
