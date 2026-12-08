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

export function isAndroidWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent) && /;\s*wv\)/i.test(navigator.userAgent);
}

export function isEmbeddedAppShell(): boolean {
  return isNativeCapacitorApp() || isDesktopElectronApp() || isAndroidWebView();
}

export function getServerBase(): string {
  if (ENV_SERVER_URL) return ENV_SERVER_URL;
  if (isNativeCapacitorApp() || isDesktopElectronApp()) {
    return DEFAULT_NATIVE_SERVER_URL;
  }
  return '';
}

export type OAuthProviderId = 'google' | 'github' | 'facebook' | 'twitter';

export function getGoogleHandoffLaunchUrl(
  handoffId: string,
  provider: OAuthProviderId = 'google',
): string {
  const base =
    getServerBase() || (typeof window !== 'undefined' ? window.location.origin : DEFAULT_NATIVE_SERVER_URL);
  const url = new URL('/', base);
  url.searchParams.set('google_handoff', handoffId);
  if (provider !== 'google') {
    url.searchParams.set('provider', provider);
  }

  // In Capacitor Android, Bridge.launchIntent opens the external system browser
  // whenever the URL scheme or host differs from appUrl (https://...).
  // Using http:// triggers Android Chrome externally while keeping the APK WebView
  // on the game screen, and the server upgrades Chrome to https:// automatically.
  if ((isNativeCapacitorApp() || isAndroidWebView()) && url.protocol === 'https:') {
    url.protocol = 'http:';
  }
  return url.toString();
}

export function hasRemoteServerConfigured(): boolean {
  if (getServerBase()) return true;
  if (typeof window === 'undefined') return false;
  return !isNativeCapacitorApp();
}
