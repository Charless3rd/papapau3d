import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { getServerBase, isDesktopElectronApp, isNativeCapacitorApp } from './game/serverConfig';
import './index.css';

const CURRENT_BUILD_ID = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

async function clearServiceWorkersAndCaches(): Promise<boolean> {
  let hadController = false;
  try {
    if ('serviceWorker' in navigator) {
      hadController = Boolean(navigator.serviceWorker.controller);
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Ignore storage/SW errors
  }
  return hadController;
}

async function checkLiveSiteVersion(): Promise<void> {
  if (import.meta.env.DEV || CURRENT_BUILD_ID === 'dev') return;
  try {
    const base = getServerBase();
    const res = await fetch(`${base}/api/version?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return;
    const data = (await res.json()) as { buildId?: string };
    const remoteId = typeof data?.buildId === 'string' ? data.buildId.trim() : '';
    if (!remoteId || remoteId === 'dev' || remoteId === CURRENT_BUILD_ID) return;

    // Never kick the player out mid-match; wait until they are on MENU / GAMEOVER or initial boot.
    const status = document.body?.dataset?.gameStatus;
    if (status === 'PLAYING') return;

    try {
      if (sessionStorage.getItem('papapau_reload_build') === remoteId) return;
      sessionStorage.setItem('papapau_reload_build', remoteId);
    } catch {
      // Ignore sessionStorage failures
    }

    await clearServiceWorkersAndCaches();
    window.location.reload();
  } catch {
    // Offline or server still waking up
  }
}

function setupLiveAutoUpdate(): void {
  if (typeof window === 'undefined') return;

  const isNativeWrapper = isNativeCapacitorApp() || isDesktopElectronApp();
  if (isNativeWrapper) {
    // Native APK and EXE load the live website directly and must never stay trapped
    // in a stale PWA Service Worker cache.
    void clearServiceWorkersAndCaches().then((hadController) => {
      if (!hadController) return;
      try {
        if (sessionStorage.getItem('papapau_sw_purged') === '1') return;
        sessionStorage.setItem('papapau_sw_purged', '1');
      } catch {
        // Ignore sessionStorage errors
      }
      window.location.reload();
    });
  } else if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      if (document.body?.dataset?.gameStatus === 'PLAYING') return;
      reloading = true;
      window.location.reload();
    });
  }

  void checkLiveSiteVersion();

  let lastCheckAt = Date.now();
  const maybeCheck = () => {
    const now = Date.now();
    if (now - lastCheckAt < 45_000) return;
    lastCheckAt = now;
    void checkLiveSiteVersion();
  };

  window.addEventListener('focus', maybeCheck);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      maybeCheck();
    }
  });
}

setupLiveAutoUpdate();

createRoot(document.getElementById('root')!).render(<App />);
