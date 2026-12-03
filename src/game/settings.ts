export interface GraphicsSettings {
  potatoMode: boolean;
  cap30Fps: boolean;
  shadows: boolean;
}

const SETTINGS_STORAGE_KEY = 'papapau3d_graphics_settings_v1';

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  potatoMode: false,
  cap30Fps: false,
  shadows: true,
};

export function isMobileHardware(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (hasTouch && window.innerWidth < 1024);
}

export function loadGraphicsSettings(): GraphicsSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GRAPHICS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GraphicsSettings>;
    return {
      potatoMode: Boolean(parsed.potatoMode),
      cap30Fps: Boolean(parsed.cap30Fps),
      shadows: parsed.shadows !== undefined ? Boolean(parsed.shadows) : true,
    };
  } catch {
    return { ...DEFAULT_GRAPHICS_SETTINGS };
  }
}

export function saveGraphicsSettings(settings: GraphicsSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}
