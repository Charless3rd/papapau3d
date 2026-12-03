export type QualityScale = 'low' | 'medium' | 'high' | 'ultra';
export type FpsTarget = 'unlimited' | '60' | '30';
export type RenderDistancePreset = 'short' | 'medium' | 'far';
export type ParticleDensityPreset = 'off' | 'low' | 'normal' | 'high';
export type CrosshairStyle = 'tactical' | 'cross' | 'dot' | 'circle';
export type CrosshairSize = 'small' | 'medium' | 'large';
export type CrosshairColorMode =
  | 'weapon'
  | '#34d399'
  | '#facc15'
  | '#ef4444'
  | '#38bdf8'
  | '#ffffff';
export type TouchControlsMode = 'auto' | 'always' | 'off';

export interface GraphicsSettings {
  // Gráficos & Desempenho
  potatoMode: boolean;
  cap30Fps: boolean;
  fpsLimit: FpsTarget;
  shadows: boolean;
  resolutionScale: QualityScale;
  renderDistance: RenderDistancePreset;
  particleDensity: ParticleDensityPreset;
  atmosphereFx: boolean;
  brightness: number;

  // Câmera & Mira
  thirdPersonFov: number;
  firstPersonFov: number;
  cameraShakeScale: number;
  mouseSensitivity: number;
  invertLookY: boolean;
  crosshairStyle: CrosshairStyle;
  crosshairSize: CrosshairSize;
  crosshairColor: CrosshairColorMode;
  showCrosshairThirdPerson: boolean;

  // Controles & Combate
  touchControlsMode: TouchControlsMode;
  touchSensitivity: number;
  touchControlScale: number;
  vibrationEnabled: boolean;
  floatingTextsEnabled: boolean;
  autoAdvancePhase: boolean;

  // Áudio
  sfxVolume: number;
  musicVolume: number;

  // Interface & Sistema
  showFpsCounter: boolean;
  showPlayerTags: boolean;
  showChatBubbles: boolean;
  hudOpacity: number;
  compactHud: boolean;
}

const SETTINGS_STORAGE_KEY = 'papapau3d_graphics_settings_v1';

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  potatoMode: false,
  cap30Fps: false,
  fpsLimit: 'unlimited',
  shadows: true,
  resolutionScale: 'high',
  renderDistance: 'medium',
  particleDensity: 'normal',
  atmosphereFx: true,
  brightness: 1.15,

  thirdPersonFov: 54,
  firstPersonFov: 68,
  cameraShakeScale: 1,
  mouseSensitivity: 1,
  invertLookY: false,
  crosshairStyle: 'tactical',
  crosshairSize: 'medium',
  crosshairColor: 'weapon',
  showCrosshairThirdPerson: false,

  touchControlsMode: 'auto',
  touchSensitivity: 1,
  touchControlScale: 1,
  vibrationEnabled: true,
  floatingTextsEnabled: true,
  autoAdvancePhase: false,

  sfxVolume: 1,
  musicVolume: 0.45,

  showFpsCounter: false,
  showPlayerTags: true,
  showChatBubbles: true,
  hudOpacity: 1,
  compactHud: false,
};

export function isMobileHardware(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const hasTouch =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    Boolean(window.matchMedia?.('(any-pointer: coarse)')?.matches);
  return /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle|PlayBook/i.test(ua) || (hasTouch && window.innerWidth <= 1366);
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function loadGraphicsSettings(): GraphicsSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GRAPHICS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GraphicsSettings>;
    const cap30 = Boolean(parsed.cap30Fps);
    const fpsLimit: FpsTarget =
      parsed.fpsLimit === '30' || parsed.fpsLimit === '60' || parsed.fpsLimit === 'unlimited'
        ? parsed.fpsLimit
        : cap30
          ? '30'
          : 'unlimited';

    const resolutionScale: QualityScale =
      parsed.resolutionScale === 'low' ||
      parsed.resolutionScale === 'medium' ||
      parsed.resolutionScale === 'high' ||
      parsed.resolutionScale === 'ultra'
        ? parsed.resolutionScale
        : DEFAULT_GRAPHICS_SETTINGS.resolutionScale;

    const renderDistance: RenderDistancePreset =
      parsed.renderDistance === 'short' ||
      parsed.renderDistance === 'medium' ||
      parsed.renderDistance === 'far'
        ? parsed.renderDistance
        : DEFAULT_GRAPHICS_SETTINGS.renderDistance;

    const particleDensity: ParticleDensityPreset =
      parsed.particleDensity === 'off' ||
      parsed.particleDensity === 'low' ||
      parsed.particleDensity === 'normal' ||
      parsed.particleDensity === 'high'
        ? parsed.particleDensity
        : DEFAULT_GRAPHICS_SETTINGS.particleDensity;

    const crosshairStyle: CrosshairStyle =
      parsed.crosshairStyle === 'tactical' ||
      parsed.crosshairStyle === 'cross' ||
      parsed.crosshairStyle === 'dot' ||
      parsed.crosshairStyle === 'circle'
        ? parsed.crosshairStyle
        : DEFAULT_GRAPHICS_SETTINGS.crosshairStyle;

    const crosshairSize: CrosshairSize =
      parsed.crosshairSize === 'small' ||
      parsed.crosshairSize === 'medium' ||
      parsed.crosshairSize === 'large'
        ? parsed.crosshairSize
        : DEFAULT_GRAPHICS_SETTINGS.crosshairSize;

    const crosshairColor: CrosshairColorMode =
      parsed.crosshairColor === 'weapon' ||
      parsed.crosshairColor === '#34d399' ||
      parsed.crosshairColor === '#facc15' ||
      parsed.crosshairColor === '#ef4444' ||
      parsed.crosshairColor === '#38bdf8' ||
      parsed.crosshairColor === '#ffffff'
        ? parsed.crosshairColor
        : DEFAULT_GRAPHICS_SETTINGS.crosshairColor;

    const touchControlsMode: TouchControlsMode =
      parsed.touchControlsMode === 'auto' ||
      parsed.touchControlsMode === 'always' ||
      parsed.touchControlsMode === 'off'
        ? parsed.touchControlsMode
        : DEFAULT_GRAPHICS_SETTINGS.touchControlsMode;

    return {
      potatoMode: Boolean(parsed.potatoMode),
      cap30Fps: fpsLimit === '30',
      fpsLimit,
      shadows: parsed.shadows !== undefined ? Boolean(parsed.shadows) : true,
      resolutionScale,
      renderDistance,
      particleDensity,
      atmosphereFx:
        parsed.atmosphereFx !== undefined
          ? Boolean(parsed.atmosphereFx)
          : DEFAULT_GRAPHICS_SETTINGS.atmosphereFx,
      brightness: clampNum(parsed.brightness, DEFAULT_GRAPHICS_SETTINGS.brightness, 0.75, 1.55),

      thirdPersonFov: clampNum(
        parsed.thirdPersonFov,
        DEFAULT_GRAPHICS_SETTINGS.thirdPersonFov,
        44,
        75,
      ),
      firstPersonFov: clampNum(
        parsed.firstPersonFov,
        DEFAULT_GRAPHICS_SETTINGS.firstPersonFov,
        55,
        95,
      ),
      cameraShakeScale: clampNum(
        parsed.cameraShakeScale,
        DEFAULT_GRAPHICS_SETTINGS.cameraShakeScale,
        0,
        1.5,
      ),
      mouseSensitivity: clampNum(
        parsed.mouseSensitivity,
        DEFAULT_GRAPHICS_SETTINGS.mouseSensitivity,
        0.3,
        2.5,
      ),
      invertLookY: Boolean(parsed.invertLookY),
      crosshairStyle,
      crosshairSize,
      crosshairColor,
      showCrosshairThirdPerson: Boolean(parsed.showCrosshairThirdPerson),

      touchControlsMode,
      touchSensitivity: clampNum(
        parsed.touchSensitivity,
        DEFAULT_GRAPHICS_SETTINGS.touchSensitivity,
        0.4,
        2.2,
      ),
      touchControlScale: clampNum(
        parsed.touchControlScale,
        DEFAULT_GRAPHICS_SETTINGS.touchControlScale,
        0.8,
        1.3,
      ),
      vibrationEnabled:
        parsed.vibrationEnabled !== undefined
          ? Boolean(parsed.vibrationEnabled)
          : DEFAULT_GRAPHICS_SETTINGS.vibrationEnabled,
      floatingTextsEnabled:
        parsed.floatingTextsEnabled !== undefined
          ? Boolean(parsed.floatingTextsEnabled)
          : DEFAULT_GRAPHICS_SETTINGS.floatingTextsEnabled,
      autoAdvancePhase: Boolean(parsed.autoAdvancePhase),

      sfxVolume: clampNum(parsed.sfxVolume, DEFAULT_GRAPHICS_SETTINGS.sfxVolume, 0, 1),
      musicVolume: clampNum(parsed.musicVolume, DEFAULT_GRAPHICS_SETTINGS.musicVolume, 0, 1),

      showFpsCounter: Boolean(parsed.showFpsCounter),
      showPlayerTags:
        parsed.showPlayerTags !== undefined
          ? Boolean(parsed.showPlayerTags)
          : DEFAULT_GRAPHICS_SETTINGS.showPlayerTags,
      showChatBubbles:
        parsed.showChatBubbles !== undefined
          ? Boolean(parsed.showChatBubbles)
          : DEFAULT_GRAPHICS_SETTINGS.showChatBubbles,
      hudOpacity: clampNum(parsed.hudOpacity, DEFAULT_GRAPHICS_SETTINGS.hudOpacity, 0.6, 1),
      compactHud: Boolean(parsed.compactHud),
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
