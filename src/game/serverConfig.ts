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

export function getServerBase(): string {
  if (ENV_SERVER_URL) return ENV_SERVER_URL;
  if (isNativeCapacitorApp() || isDesktopElectronApp()) {
    return DEFAULT_NATIVE_SERVER_URL;
  }
  return '';
}

export function hasRemoteServerConfigured(): boolean {
  if (getServerBase()) return true;
  if (typeof window === 'undefined') return false;
  return !isNativeCapacitorApp();
}
