import { WEAPONS, type WeaponDef } from './weapons';

const THEME_BGM_PATH = '/assets/aistudio/musicafundo_cabc1a06.ogg';
const WEAPON_BY_ID = new Map<string, WeaponDef>(WEAPONS.map((w) => [w.id, w]));

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private sfxVolume = 1.0;
  private musicVolume = 0.45;
  private bgmAudio: HTMLAudioElement | null = null;
  private gestureAttached = false;

  constructor() {
    this.ensureBgmAudio();
    this.bindGestureUnlock();
  }

  private ensureBgmAudio(): void {
    if (this.bgmAudio || typeof Audio === 'undefined') return;
    const audio = new Audio(THEME_BGM_PATH);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.musicVolume;
    this.bgmAudio = audio;
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.musicVolume;
    }
  }

  private onFirstGesture = (): void => {
    this.unbindGestureUnlock();
    this.init();
  };

  private bindGestureUnlock(): void {
    if (this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = true;
    window.addEventListener('pointerdown', this.onFirstGesture, { passive: true });
    window.addEventListener('keydown', this.onFirstGesture, { passive: true });
  }

  private unbindGestureUnlock(): void {
    if (!this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = false;
    window.removeEventListener('pointerdown', this.onFirstGesture);
    window.removeEventListener('keydown', this.onFirstGesture);
  }

  public init(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.startMusic();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = this.muted;
    }
    if (this.muted) this.stopMusic();
    else if (this.musicEnabled) this.startMusic();
    return this.muted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled && !this.muted) this.startMusic();
    else this.stopMusic();
    return this.musicEnabled;
  }

  public startMusic(): void {
    if (this.muted || !this.musicEnabled) return;
    this.ensureBgmAudio();
    if (!this.bgmAudio) return;
    this.bgmAudio.muted = false;
    if (this.bgmAudio.paused) {
      this.bgmAudio.play().catch(() => {
        this.bindGestureUnlock();
      });
    }
  }

  public stopMusic(): void {
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  public playEat(size = 1): void {
    if (!this.ctx || this.muted || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = Math.max(90, 240 - size * 3);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.13);
    gain.gain.setValueAtTime(0.16 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSkill(type: string): void {
    if (!this.ctx || this.muted || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (type === 'vortex' || type === 'magnet' || type === 'blackhole') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'blackhole' ? 120 : type === 'magnet' ? 210 : 160, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'blackhole' ? 45 : type === 'magnet' ? 560 : 420, now + 0.35);
    } else if (type === 'scream' || type === 'emp' || type === 'supernova') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(type === 'supernova' ? 920 : type === 'emp' ? 780 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'supernova' ? 65 : type === 'emp' ? 95 : 140, now + 0.45);
    } else if (type === 'quake' || type === 'thorns') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'thorns' ? 260 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.42);
    } else if (type === 'surge' || type === 'overdrive' || type === 'drones' || type === 'regen') {
      osc.type = type === 'regen' ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(type === 'overdrive' ? 260 : 180, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'overdrive' ? 980 : 760, now + 0.28);
    } else if (type.startsWith('shoot')) {
      const weaponId = type.slice('shoot_'.length);
      const w = WEAPON_BY_ID.get(weaponId);
      const isRapid =
        w?.category === 'smgs' ||
        w?.category === 'lmgs' ||
        Boolean(w?.spinBarrels) ||
        weaponId === 'pistola_automatica';
      if (weaponId === 'up_n_atomizer' || w?.emp || w?.id === 'canhao_eletrico') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(w?.id === 'up_n_atomizer' ? 980 : 860, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.11);
      } else if (w?.firework) {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(1120, now + 0.11);
      } else if (w?.explosive) {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.13);
      } else if (w?.category === 'snipers' || weaponId === 'pistola_precisao') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(760, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
      } else if (w?.category === 'shotguns') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.12);
      } else if (w?.adminOnly) {
        osc.type = 'square';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
      } else if (w?.category === 'pistols') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(430, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
      } else {
        osc.type = 'square';
        osc.frequency.setValueAtTime(isRapid ? 480 : 350, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.085);
      }
      gain.gain.setValueAtTime((isRapid ? 0.068 : 0.125) * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.3);
    }
    gain.gain.setValueAtTime(0.13 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playHit(): void {
    if (!this.ctx || this.muted || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    gain.gain.setValueAtTime(0.18 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playMilestone(): void {
    if (!this.ctx || this.muted || this.sfxVolume <= 0.01) return;
    [330, 440, 554.37, 659.25].forEach((freq, idx) => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.13 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  public dispose(): void {
    this.unbindGestureUnlock();
    this.stopMusic();
    if (this.bgmAudio) {
      this.bgmAudio.src = '';
      this.bgmAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
