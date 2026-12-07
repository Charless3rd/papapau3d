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
export type AimAssistStrength = 'off' | 'light' | 'strong';

export type KeybindActionId =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'dash'
  | 'kratosLight'
  | 'kratosHeavy'
  | 'cycleWeapon'
  | 'detonateSticky'
  | 'weaponWheel'
  | 'cameraMode'
  | 'toggleCursor'
  | 'runicLight'
  | 'runicHeavy'
  | 'runicSpecial'
  | 'spartanRage'
  | 's1'
  | 's2'
  | 's3'
  | 's4'
  | 's5'
  | 's6'
  | 's7'
  | 's8'
  | 's9'
  | 's10';

export type KeybindsMap = Record<KeybindActionId, string>;

export const DEFAULT_KEYBINDS: KeybindsMap = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'Space',
  dash: 'ShiftLeft',
  kratosLight: 'Mouse0',
  kratosHeavy: 'ShiftLeft',
  cycleWeapon: 'KeyC',
  detonateSticky: 'KeyG',
  weaponWheel: 'Tab',
  cameraMode: 'KeyV',
  toggleCursor: 'KeyT',
  runicLight: 'KeyQ',
  runicHeavy: 'KeyE',
  runicSpecial: 'KeyR',
  spartanRage: 'KeyF',
  s1: 'KeyQ',
  s2: 'KeyE',
  s3: 'KeyR',
  s4: 'KeyF',
  s5: 'KeyX',
  s6: 'KeyZ',
  s7: 'KeyH',
  s8: 'KeyB',
  s9: 'KeyY',
  s10: 'KeyU',
};

export interface KeybindMetaItem {
  id: KeybindActionId;
  label: string;
  desc: string;
  group: 'movement' | 'kratos' | 'soloSkills';
}

export const KEYBIND_META: KeybindMetaItem[] = [
  { id: 'moveUp', label: 'Mover para Frente', desc: 'Avança na direção da câmera', group: 'movement' },
  { id: 'moveDown', label: 'Mover para Trás', desc: 'Recua o personagem', group: 'movement' },
  { id: 'moveLeft', label: 'Mover para Esquerda', desc: 'Desloca para a esquerda', group: 'movement' },
  { id: 'moveRight', label: 'Mover para Direita', desc: 'Desloca para a direita', group: 'movement' },
  { id: 'jump', label: 'Pular', desc: 'Salto com física e gravidade real', group: 'movement' },
  { id: 'dash', label: 'Bote / Esquiva', desc: 'Usado na Fase 1 sem armas', group: 'movement' },
  { id: 'weaponWheel', label: 'Roda de Armas', desc: 'Segure para abrir a Roda / Toque para trocar', group: 'movement' },
  { id: 'cycleWeapon', label: 'Próxima Arma', desc: 'Alterna para a arma seguinte', group: 'movement' },
  { id: 'detonateSticky', label: 'Detonar Bomba Adesiva (C4)', desc: 'Detona todas as C4 plantadas estilo GTA V', group: 'movement' },
  { id: 'cameraMode', label: 'Trocar Câmera', desc: 'Alterna câmeras GTA, 1ª Pessoa e Fixas', group: 'movement' },
  { id: 'toggleCursor', label: 'Soltar / Travar Cursor', desc: 'Solta o cursor do mouse para clicar no HUD ou trava de volta na câmera', group: 'movement' },

  { id: 'kratosLight', label: 'Ataque Leve (Kratos)', desc: 'Combo rápido corpo a corpo (God of War)', group: 'kratos' },
  { id: 'kratosHeavy', label: 'Ataque Pesado (Kratos)', desc: 'Golpe devastador com impacto e atordoamento', group: 'kratos' },
  { id: 'runicLight', label: 'Ataque Rúnico Leve', desc: 'Habilidade rúnica rápida da arma equipada', group: 'kratos' },
  { id: 'runicHeavy', label: 'Ataque Rúnico Pesado', desc: 'Golpe rúnico em área da arma equipada', group: 'kratos' },
  { id: 'runicSpecial', label: 'Arremesso / Técnica', desc: 'Arremessa Leviatã/Draupnir ou Impacto Espartano', group: 'kratos' },
  { id: 'spartanRage', label: 'Fúria Espartana', desc: 'Ativa Fúria com dano bônus e cura por golpe', group: 'kratos' },

  { id: 's1', label: 'Habilidade 1 (Solo)', desc: 'Vórtice / Chuva de Balas 360°', group: 'soloSkills' },
  { id: 's2', label: 'Habilidade 2 (Solo)', desc: 'Grito Sônico / Granadas Fragmentadas', group: 'soloSkills' },
  { id: 's3', label: 'Habilidade 3 (Solo)', desc: 'Fúria Ancestral / Escudo de Plasma', group: 'soloSkills' },
  { id: 's4', label: 'Habilidade 4 (Solo)', desc: 'Ímpeto Predador / Ataque Orbital', group: 'soloSkills' },
  { id: 's5', label: 'Habilidade 5 (Solo)', desc: 'Terremoto Sísmico / Descarga PEM', group: 'soloSkills' },
  { id: 's6', label: 'Habilidade 6 (Solo)', desc: 'Imã Cósmico / Sobrecarga Laser', group: 'soloSkills' },
  { id: 's7', label: 'Habilidade 7 (Solo)', desc: 'Espinhos Alfa / Mísseis Guiados', group: 'soloSkills' },
  { id: 's8', label: 'Habilidade 8 (Solo)', desc: 'Regeneração / Drones Sentinelas', group: 'soloSkills' },
  { id: 's9', label: 'Habilidade 9 (Solo)', desc: 'Eclipse Sombrio / Buraco Negro', group: 'soloSkills' },
  { id: 's10', label: 'Habilidade 10 (Solo)', desc: 'Rugido do Colosso / Supernova', group: 'soloSkills' },
];

export function formatKeyCodeLabel(code: string): string {
  if (!code) return '?';
  if (code === 'Mouse0') return 'LMB';
  if (code === 'Mouse1') return 'MMB';
  if (code === 'Mouse2') return 'RMB';
  if (code === 'Space') return 'ESPAÇO';
  if (code === 'ShiftLeft') return 'L-SHIFT';
  if (code === 'ShiftRight') return 'R-SHIFT';
  if (code === 'ControlLeft') return 'L-CTRL';
  if (code === 'ControlRight') return 'R-CTRL';
  if (code === 'AltLeft') return 'L-ALT';
  if (code === 'AltRight') return 'R-ALT';
  if (code === 'Tab') return 'TAB';
  if (code === 'Enter') return 'ENTER';
  if (code === 'Backspace') return 'BACK';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code.startsWith('Numpad')) return `NUM${code.slice(6)}`;
  return code.toUpperCase().slice(0, 7);
}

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
  cameraSmoothness: number;
  mouseSensitivity: number;
  adsSensitivityMult: number;
  invertLookY: boolean;
  aimAssistStrength: AimAssistStrength;
  crosshairStyle: CrosshairStyle;
  crosshairSize: CrosshairSize;
  crosshairColor: CrosshairColorMode;
  showCrosshairThirdPerson: boolean;
  showCrosshairBloom: boolean;

  // Controles & Combate
  touchControlsMode: TouchControlsMode;
  touchSensitivity: number;
  touchControlScale: number;
  vibrationEnabled: boolean;
  autoSprint: boolean;
  floatingTextsEnabled: boolean;
  autoAdvancePhase: boolean;
  screenFlashFx: boolean;
  keybinds: KeybindsMap;

  // Áudio
  sfxVolume: number;
  musicVolume: number;
  hitSoundEnabled: boolean;

  // Interface & Sistema
  showFpsCounter: boolean;
  showPlayerTags: boolean;
  showChatBubbles: boolean;
  showKillFeed: boolean;
  hudOpacity: number;
  hudScale: number;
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
  cameraSmoothness: 1.0,
  mouseSensitivity: 1,
  adsSensitivityMult: 0.65,
  invertLookY: false,
  aimAssistStrength: 'light',
  crosshairStyle: 'tactical',
  crosshairSize: 'medium',
  crosshairColor: 'weapon',
  showCrosshairThirdPerson: false,
  showCrosshairBloom: true,

  touchControlsMode: 'auto',
  touchSensitivity: 1,
  touchControlScale: 1,
  vibrationEnabled: true,
  autoSprint: false,
  floatingTextsEnabled: true,
  autoAdvancePhase: false,
  screenFlashFx: true,
  keybinds: { ...DEFAULT_KEYBINDS },

  sfxVolume: 1,
  musicVolume: 0.45,
  hitSoundEnabled: true,

  showFpsCounter: false,
  showPlayerTags: true,
  showChatBubbles: true,
  showKillFeed: true,
  hudOpacity: 1,
  hudScale: 1.0,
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

function sanitizeKeybinds(raw: unknown): KeybindsMap {
  const next: KeybindsMap = { ...DEFAULT_KEYBINDS };
  if (!raw || typeof raw !== 'object') return next;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_KEYBINDS) as KeybindActionId[]) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0 && val.length <= 24) {
      next[key] = val.trim();
    }
  }
  if (obj.toggleCursor === undefined && next.s8 === 'KeyT') {
    next.s8 = 'KeyB';
  }
  return next;
}

export function loadGraphicsSettings(): GraphicsSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_GRAPHICS_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
    }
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

    const aimAssistStrength: AimAssistStrength =
      parsed.aimAssistStrength === 'off' ||
      parsed.aimAssistStrength === 'light' ||
      parsed.aimAssistStrength === 'strong'
        ? parsed.aimAssistStrength
        : DEFAULT_GRAPHICS_SETTINGS.aimAssistStrength;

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
      cameraSmoothness: clampNum(
        parsed.cameraSmoothness,
        DEFAULT_GRAPHICS_SETTINGS.cameraSmoothness,
        0.4,
        1.6,
      ),
      mouseSensitivity: clampNum(
        parsed.mouseSensitivity,
        DEFAULT_GRAPHICS_SETTINGS.mouseSensitivity,
        0.3,
        2.5,
      ),
      adsSensitivityMult: clampNum(
        parsed.adsSensitivityMult,
        DEFAULT_GRAPHICS_SETTINGS.adsSensitivityMult,
        0.3,
        1.2,
      ),
      invertLookY: Boolean(parsed.invertLookY),
      aimAssistStrength,
      crosshairStyle,
      crosshairSize,
      crosshairColor,
      showCrosshairThirdPerson: Boolean(parsed.showCrosshairThirdPerson),
      showCrosshairBloom:
        parsed.showCrosshairBloom !== undefined
          ? Boolean(parsed.showCrosshairBloom)
          : DEFAULT_GRAPHICS_SETTINGS.showCrosshairBloom,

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
      autoSprint: Boolean(parsed.autoSprint),
      floatingTextsEnabled:
        parsed.floatingTextsEnabled !== undefined
          ? Boolean(parsed.floatingTextsEnabled)
          : DEFAULT_GRAPHICS_SETTINGS.floatingTextsEnabled,
      autoAdvancePhase: Boolean(parsed.autoAdvancePhase),
      screenFlashFx:
        parsed.screenFlashFx !== undefined
          ? Boolean(parsed.screenFlashFx)
          : DEFAULT_GRAPHICS_SETTINGS.screenFlashFx,
      keybinds: sanitizeKeybinds(parsed.keybinds),

      sfxVolume: clampNum(parsed.sfxVolume, DEFAULT_GRAPHICS_SETTINGS.sfxVolume, 0, 1),
      musicVolume: clampNum(parsed.musicVolume, DEFAULT_GRAPHICS_SETTINGS.musicVolume, 0, 1),
      hitSoundEnabled:
        parsed.hitSoundEnabled !== undefined
          ? Boolean(parsed.hitSoundEnabled)
          : DEFAULT_GRAPHICS_SETTINGS.hitSoundEnabled,

      showFpsCounter: Boolean(parsed.showFpsCounter),
      showPlayerTags:
        parsed.showPlayerTags !== undefined
          ? Boolean(parsed.showPlayerTags)
          : DEFAULT_GRAPHICS_SETTINGS.showPlayerTags,
      showChatBubbles:
        parsed.showChatBubbles !== undefined
          ? Boolean(parsed.showChatBubbles)
          : DEFAULT_GRAPHICS_SETTINGS.showChatBubbles,
      showKillFeed:
        parsed.showKillFeed !== undefined
          ? Boolean(parsed.showKillFeed)
          : DEFAULT_GRAPHICS_SETTINGS.showKillFeed,
      hudOpacity: clampNum(parsed.hudOpacity, DEFAULT_GRAPHICS_SETTINGS.hudOpacity, 0.6, 1),
      hudScale: clampNum(parsed.hudScale, DEFAULT_GRAPHICS_SETTINGS.hudScale, 0.85, 1.15),
      compactHud: Boolean(parsed.compactHud),
    };
  } catch {
    return { ...DEFAULT_GRAPHICS_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  }
}

export function saveGraphicsSettings(settings: GraphicsSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}
