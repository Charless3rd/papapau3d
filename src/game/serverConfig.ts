const SERVER_OVERRIDE_KEY = 'papapau3d_server_url_v1';

export const DEFAULT_NATIVE_SERVER_URL = 'https://papapau3d.onrender.com';

const ENV_SERVER_URL =
  (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';

export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  };
  if (typeof win.Capacitor?.isNativePlatform === 'function') {
    return win.Capacitor.isNativePlatform();
  }
  return (
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'ionic:'
  );
}

export function isDesktopElectronApp(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    papaPauDesktop?: { isDesktop?: boolean };
  };
  return Boolean(win.papaPauDesktop?.isDesktop) || /electron/i.test(navigator.userAgent);
}

export function getSavedServerOverride(): string {
  try {
    return (localStorage.getItem(SERVER_OVERRIDE_KEY) || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function setSavedServerOverride(url: string): string {
  const normalized = url.trim().replace(/\/+$/, '');
  try {
    if (normalized) {
      localStorage.setItem(SERVER_OVERRIDE_KEY, normalized);
    } else {
      localStorage.removeItem(SERVER_OVERRIDE_KEY);
    }
  } catch {
    // Ignore storage error
  }
  return normalized;
}

export function getServerBase(): string {
  const override = getSavedServerOverride();
  if (override) return override;
  if (ENV_SERVER_URL) return ENV_SERVER_URL;
  if (isNativeCapacitorApp() || isDesktopElectronApp()) {
    return DEFAULT_NATIVE_SERVER_URL;
  }
  return '';
}

export function hasRemoteServerConfigured(): boolean {
  if (getServerBase()) return true;
  if (typeof window === 'undefined') return false;
  // On standard web or Electron local Express server, relative /api & /ws hit the host server
  return !isNativeCapacitorApp();
}
