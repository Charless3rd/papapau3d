const THEME_BGM_PATH = '/assets/aistudio/musicafundo_cabc1a06.ogg';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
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
    audio.volume = 0.45;
    this.bgmAudio = audio;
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
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = Math.max(90, 240 - size * 3);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.13);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSkill(type: string): void {
    if (!this.ctx || this.muted) return;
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
      osc.type = type === 'shoot_plasma' ? 'sine' : 'square';
      const startFreq =
        type === 'shoot_rocket'
          ? 170
          : type === 'shoot_admin_minigun'
            ? 580
            : type === 'shoot_micro_smg'
              ? 520
              : type === 'shoot_minigun'
                ? 410
                : type === 'shoot_plasma'
                  ? 840
                  : 340;
      const endFreq = type === 'shoot_plasma' ? 240 : 75;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.09);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.3);
    }
    gain.gain.setValueAtTime(
      type === 'shoot_micro_smg' || type === 'shoot_minigun' || type === 'shoot_admin_minigun' ? 0.07 : 0.13,
      now,
    );
    gain.gain.exponentialRampToValueAtTime(0.001, now + (type.startsWith('shoot') ? 0.11 : 0.42));
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (type.startsWith('shoot') ? 0.12 : 0.44));
  }

  public playHit(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playMilestone(): void {
    if (!this.ctx || this.muted) return;
    [330, 440, 554.37, 659.25].forEach((freq, idx) => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.13, now);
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
