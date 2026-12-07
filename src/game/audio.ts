import { WEAPONS, type WeaponDef } from './weapons';
import type { KratosRunicArchetype, KratosRunicSlot, KratosWeaponId } from './kratos';

const THEME_BGM_PATH = '/assets/aistudio/musicafundo_cabc1a06.ogg';
const WEAPON_BY_ID = new Map<string, WeaponDef>(WEAPONS.map((w) => [w.id, w]));

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private sfxComp: DynamicsCompressorNode | null = null;
  private whiteNoiseBuf: AudioBuffer | null = null;
  private pinkNoiseBuf: AudioBuffer | null = null;
  private crackleNoiseBuf: AudioBuffer | null = null;
  private softClipCurve: Float32Array<ArrayBuffer> | null = null;

  private muted = false;
  private musicEnabled = true;
  private hitSoundEnabled = true;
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
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.015);
    }
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.musicVolume;
    }
  }

  public setHitSoundEnabled(enabled: boolean): void {
    this.hitSoundEnabled = Boolean(enabled);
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
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.ensureAudioResources();
    }
    this.startMusic();
  }

  private ensureAudioResources(): AudioNode | null {
    if (!this.ctx) return null;
    if (!this.sfxComp || !this.sfxBus) {
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 14;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.14;

      const bus = this.ctx.createGain();
      bus.gain.value = this.muted ? 0 : this.sfxVolume;
      bus.connect(comp);
      comp.connect(this.ctx.destination);

      this.sfxBus = bus;
      this.sfxComp = comp;
    }

    if (!this.whiteNoiseBuf) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 1.4);
      const wb = this.ctx.createBuffer(1, len, sr);
      const wd = wb.getChannelData(0);
      for (let i = 0; i < len; i++) {
        wd[i] = Math.random() * 2 - 1;
      }
      this.whiteNoiseBuf = wb;

      // Paul Kellet pink-noise approximation for warm gunpowder & explosions
      const pb = this.ctx.createBuffer(1, len, sr);
      const pd = pb.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        pd[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.14));
        b6 = white * 0.115926;
      }
      this.pinkNoiseBuf = pb;

      // Sparse crackle/debris buffer
      const cb = this.ctx.createBuffer(1, sr, sr);
      const cd = cb.getChannelData(0);
      for (let i = 0; i < sr; i++) {
        cd[i] = Math.random() < 0.018 ? (Math.random() * 2 - 1) * 0.95 : (Math.random() * 2 - 1) * 0.05;
      }
      this.crackleNoiseBuf = cb;
    }

    if (!this.softClipCurve) {
      const n = 512;
      const buf = new ArrayBuffer(n * 4);
      const curve = new Float32Array(buf);
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = Math.tanh(x * 3.2);
      }
      this.softClipCurve = curve;
    }

    return this.sfxBus;
  }

  private getOutputBus(): AudioNode | null {
    if (!this.ctx || this.muted || this.sfxVolume <= 0.01) return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ensureAudioResources();
  }

  private playFilteredNoise(
    dest: AudioNode,
    buf: AudioBuffer,
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    drive = false,
  ): void {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    // Randomize buffer offset so rapid shots don't phase-lock identically
    const maxOffset = Math.max(0, buf.duration - duration - 0.05);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(30, freqStart), startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + duration);
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), startTime + Math.min(0.004, duration * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    if (drive && this.softClipCurve) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.softClipCurve;
      filter.connect(shaper);
      shaper.connect(gain);
    } else {
      filter.connect(gain);
    }
    gain.connect(dest);

    src.start(startTime, offset, duration + 0.02);
    src.stop(startTime + duration + 0.03);
  }

  private playToneBurst(
    dest: AudioNode,
    type: OscillatorType,
    startTime: number,
    duration: number,
    fStart: number,
    fEnd: number,
    peakGain: number,
    attack = 0.002,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, fStart), startTime);
    if (fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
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
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.01);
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
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    const pitchScale = Math.max(0.58, 1.12 - Math.min(25, size) * 0.018);

    // Organic low gulp + subtle bite transient + warm harmonic chime
    this.playToneBurst(out, 'triangle', now, 0.14, 155 * pitchScale, 390 * pitchScale, 0.22, 0.005);
    this.playToneBurst(out, 'sine', now + 0.015, 0.16, 310 * pitchScale, 520 * pitchScale, 0.11, 0.008);
    this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.065, 'bandpass', 620, 260, 1.6, 0.14);
  }

  public playWeaponSwitch(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf) return;
    const now = this.ctx.currentTime;
    // Two-stage tactical magazine/bolt lock click
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.024, 'bandpass', 2400, 1600, 2.8, 0.16);
    this.playToneBurst(out, 'triangle', now, 0.025, 1100, 420, 0.09, 0.001);
    this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.055, 0.03, 'bandpass', 3200, 2100, 3.2, 0.18);
    this.playToneBurst(out, 'sine', now + 0.055, 0.035, 1650, 740, 0.1, 0.001);
  }

  public playExplosion(intensity = 1): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.pinkNoiseBuf || !this.whiteNoiseBuf || !this.crackleNoiseBuf) return;
    const now = this.ctx.currentTime;
    const sc = Math.max(0.65, Math.min(1.6, intensity));

    // 1. Razor-sharp initial detonation shockwave transient
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.055, 'highpass', 1800, 520, 0.8, 0.56, true);
    // 2. Deep chest-thumping sub-bass pressure drop
    this.playToneBurst(out, 'sine', now, 0.42 * sc, 108, 19, 0.72, 0.002);
    this.playToneBurst(out, 'triangle', now, 0.22, 165, 28, 0.42, 0.002);
    // 3. Rolling low fireball roar with soft saturation
    this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.01, 0.98 * sc, 'lowpass', 1750, 72, 0.7, 0.64, true);
    // 4. Shrapnel / secondary debris crackle & distant outdoor rumble echo
    this.playFilteredNoise(out, this.crackleNoiseBuf, now + 0.07, 0.85 * sc, 'bandpass', 2600, 780, 1.15, 0.3);
    this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.14, 0.7 * sc, 'lowpass', 580, 95, 0.8, 0.26);
  }

  public playFireworkBurst(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf || !this.crackleNoiseBuf || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    // Deep sky-shell mortar pop + luminous shimmer + rapid multi-crackle tail
    this.playToneBurst(out, 'sine', now, 0.16, 175, 42, 0.52, 0.002);
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.09, 'bandpass', 2800, 950, 0.9, 0.48, true);
    this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.01, 0.42, 'lowpass', 1800, 220, 0.8, 0.34);
    for (let i = 0; i < 6; i++) {
      const t = now + 0.05 + i * 0.058 + Math.random() * 0.025;
      this.playFilteredNoise(out, this.crackleNoiseBuf, t, 0.09, 'bandpass', 3400 + Math.random() * 1400, 1600, 2.2, 0.28);
      this.playToneBurst(out, 'triangle', t, 0.045, 2200 + Math.random() * 1200, 880, 0.08, 0.001);
    }
  }

  public playJump(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    this.playToneBurst(out, 'sine', now, 0.14, 130, 310, 0.2, 0.006);
    this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.12, 'bandpass', 420, 980, 1.4, 0.16);
  }

  public playLand(strength = 1): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    const s = Math.max(0.5, Math.min(1.5, strength));
    this.playToneBurst(out, 'sine', now, 0.14, 110, 32, 0.28 * s, 0.002);
    this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.12, 'lowpass', 650, 140, 0.8, 0.24 * s);
  }

  public playKratosAttack(weaponId: KratosWeaponId, heavy = false): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    const jitter = (heavy ? 0.84 : 0.96) + Math.random() * 0.08;
    const gainBoost = heavy ? 1.25 : 1.0;

    if (weaponId === 'leviathan_axe') {
      // Heavy frost axe spin whoosh + crystalline ice chime
      this.playToneBurst(out, 'sine', now, heavy ? 0.24 : 0.16, 160 * jitter, 42, 0.42 * gainBoost, 0.003);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, heavy ? 0.3 : 0.22, 'bandpass', 680 * jitter, 180, 1.1, 0.36 * gainBoost, true);
      this.playToneBurst(out, 'triangle', now + 0.02, 0.2, 1760 * jitter, 2480, 0.15, 0.005);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.02, 0.16, 'highpass', 3600, 1800, 1.5, 0.22);
    } else if (weaponId === 'blades_of_chaos') {
      // Clattering metallic chains + fierce Spartan fire lash
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.055, 'bandpass', 3800 * jitter, 2400, 3.0, 0.3 * gainBoost);
      this.playToneBurst(out, 'sawtooth', now, heavy ? 0.22 : 0.14, 240 * jitter, 64, 0.28 * gainBoost, 0.002);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.01, heavy ? 0.3 : 0.22, 'bandpass', 1450 * jitter, 280, 0.9, 0.42 * gainBoost, true);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.04, 0.06, 'bandpass', 4200, 2900, 3.2, 0.2);
    } else if (weaponId === 'draupnir_spear') {
      // High-velocity golden spear sonic snap + metallic ring
      this.playToneBurst(out, 'sine', now, heavy ? 0.16 : 0.1, 320 * jitter, 76, 0.32 * gainBoost, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, heavy ? 0.2 : 0.13, 'bandpass', 4200 * jitter, 1100, 1.3, 0.36 * gainBoost, true);
      this.playToneBurst(out, 'triangle', now + 0.01, 0.18, 1380 * jitter, 980, 0.18, 0.002);
    } else {
      // Blade of Olympus: thunderous divine energy cleave
      this.playToneBurst(out, 'sine', now, heavy ? 0.36 : 0.28, 145 * jitter, 28, 0.56 * gainBoost, 0.002);
      this.playToneBurst(out, 'sawtooth', now, 0.28, 620 * jitter, 110, 0.3 * gainBoost, 0.003);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.34, 'bandpass', 3600, 420, 1.1, 0.48 * gainBoost, true);
      this.playToneBurst(out, 'triangle', now + 0.02, 0.28, 980 * jitter, 1960, 0.18, 0.005);
    }
    if (heavy) {
      this.playToneBurst(out, 'sine', now + 0.02, 0.26, 95, 28, 0.48, 0.002);
    }
  }

  public playKratosRunic(
    weaponId: KratosWeaponId,
    slot: KratosRunicSlot,
    archetype?: KratosRunicArchetype,
  ): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    if (slot === 'r4') {
      // Spartan Rage: thunderous war cry sub-drop + roaring fire burst
      this.playToneBurst(out, 'sawtooth', now, 0.55, 190, 58, 0.42, 0.01);
      this.playToneBurst(out, 'sine', now, 0.52, 118, 30, 0.62, 0.004);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.65, 'lowpass', 2400, 140, 0.9, 0.54, true);
      return;
    }

    const isHeavy = slot === 'r2';
    this.playKratosAttack(weaponId, isHeavy);

    if (archetype === 'beam') {
      // Sustained elemental ray charge + crackling harmonic sweep
      const root = weaponId === 'leviathan_axe' ? 680 : weaponId === 'blade_of_olympus' ? 860 : 540;
      this.playToneBurst(out, 'sawtooth', now, 0.72, root, root * 1.45, 0.24, 0.02);
      this.playToneBurst(out, 'sine', now + 0.04, 0.68, root * 0.5, root * 0.75, 0.34, 0.02);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.72, 'bandpass', 2400, 3200, 1.8, 0.36, true);
    } else if (archetype === 'vortex') {
      // Swirling cyclone wind whoosh + deep vortex drone
      this.playToneBurst(out, 'triangle', now, 0.95, 140, 310, 0.36, 0.04);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.98, 'bandpass', 420, 1450, 2.2, 0.48, true);
      this.playToneBurst(out, 'sine', now + 0.12, 0.65, 92, 48, 0.44, 0.02);
    } else if (archetype === 'rain') {
      // Skyward summon chime + descending whistling barrage
      [523.25, 659.25, 783.99].forEach((f, i) => {
        this.playToneBurst(out, 'sine', now + i * 0.05, 0.28, f, f * 1.18, 0.16, 0.005);
      });
      this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.12, 0.55, 'highpass', 1800, 550, 1.1, 0.36, true);
    } else if (archetype === 'slam') {
      // Leap wind + massive ground-shattering sub impact
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.16, 'bandpass', 600, 1400, 1.0, 0.24);
      this.playToneBurst(out, 'sine', now + 0.18, 0.45, 130, 26, 0.68, 0.002);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.18, 0.46, 'lowpass', 1800, 110, 0.8, 0.55, true);
    } else if (archetype === 'spin') {
      // Rhythmic triple whirlwind chopper swishes
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.18;
        this.playFilteredNoise(out, this.whiteNoiseBuf, t, 0.16, 'bandpass', 950 + i * 160, 2100, 1.5, 0.32, true);
        this.playToneBurst(out, 'triangle', t, 0.14, 340 + i * 55, 190, 0.18, 0.005);
      }
    } else if (archetype === 'dash') {
      // High-speed blitz + crisp cross-slash finale
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.26, 'bandpass', 1200, 3800, 1.4, 0.42, true);
      this.playToneBurst(out, 'sawtooth', now + 0.22, 0.2, 620, 220, 0.28, 0.003);
    } else if (archetype === 'throw') {
      // Spinning boomerang axe whoosh + frost crystal chime
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.36, 'bandpass', 1600, 820, 2.4, 0.34, true);
      this.playToneBurst(out, 'sine', now + 0.03, 0.38, 1046.5, 1568, 0.2, 0.008);
    } else if (archetype === 'siphon') {
      // Radiant Olympus harmonic chord + sacred pulse
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this.playToneBurst(out, 'sine', now + i * 0.04, 0.65, f, f * 1.02, 0.18, 0.015);
      });
      this.playToneBurst(out, 'sine', now, 0.55, 140, 60, 0.45, 0.01);
    } else if (archetype === 'barrage') {
      // Rapid triple burst staccato
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.09;
        this.playToneBurst(out, 'sawtooth', t, 0.13, 460 + i * 90, 180, 0.22, 0.002);
        this.playFilteredNoise(out, this.whiteNoiseBuf, t, 0.11, 'bandpass', 2200, 750, 1.3, 0.28, true);
      }
    } else {
      // Advancing wave / fissure surge
      const chimeBase = isHeavy ? 392 : 523.25;
      this.playToneBurst(out, 'sine', now + 0.02, 0.32, chimeBase, chimeBase * 1.5, 0.2, 0.01);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.04, 0.36, 'bandpass', 1400, 320, 1.2, 0.38, true);
    }
  }

  public playKratosUpgrade(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf) return;
    const now = this.ctx.currentTime;
    // Dwarven Brok/Sindri forge hammer strike on anvil + harmonic ascent
    this.playToneBurst(out, 'triangle', now, 0.32, 1320, 1280, 0.32, 0.001);
    this.playToneBurst(out, 'sine', now, 0.24, 220, 62, 0.42, 0.001);
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.12, 'bandpass', 3800, 1900, 2.2, 0.34, true);
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this.playToneBurst(out, 'sine', now + 0.09 + idx * 0.06, 0.3, f, f * 1.004, 0.14, 0.006);
    });
  }

  public playGunshot(w: WeaponDef): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    const id = w.id;
    const jitter = 0.96 + Math.random() * 0.08;

    // Supersonic ballistic whip crack + slapback echo helper for authentic outdoor gunfire
    const addBallisticCrack = (strength = 1, echoTail = true) => {
      this.playFilteredNoise(out, this.whiteNoiseBuf!, now, 0.024, 'bandpass', 4600 * jitter, 1900, 1.05, 0.56 * strength, true);
      if (echoTail) {
        this.playFilteredNoise(out, this.pinkNoiseBuf!, now + 0.048, 0.24, 'lowpass', 1200, 160, 0.7, 0.18 * strength);
      }
    };

    // 1. Special Sci-Fi / Pyro / Suppressed Signatures
    if (id === 'pdw_combate') {
      // Suppressed Tactical PDW: stealthy sub-thwip + metallic bolt cycle
      this.playToneBurst(out, 'sine', now, 0.055, 220 * jitter, 68, 0.24, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.068, 'lowpass', 1450 * jitter, 420, 1.1, 0.28);
      this.playToneBurst(out, 'triangle', now + 0.014, 0.022, 2750 * jitter, 1450, 0.09, 0.001);
      return;
    }

    if (id === 'up_n_atomizer') {
      this.playToneBurst(out, 'sine', now, 0.19, 1080 * jitter, 92, 0.42, 0.002);
      this.playToneBurst(out, 'triangle', now, 0.14, 1920 * jitter, 240, 0.22, 0.002);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.13, 'bandpass', 2600, 520, 3.0, 0.24, true);
      return;
    }

    if (id === 'canhao_eletrico' || id === 'rifle_magnetico') {
      // Railgun: electromagnetic capacitor snap + supersonic whip + deep shock
      this.playToneBurst(out, 'sawtooth', now, 0.22, 1650 * jitter, 75, 0.34, 0.001);
      this.playToneBurst(out, 'sine', now, 0.24, 150, 32, 0.48, 0.002);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.28, 'bandpass', 4200, 620, 1.4, 0.46, true);
      addBallisticCrack(1.1, true);
      return;
    }

    if (id === 'lanca_chamas') {
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.16, 'bandpass', 620 * jitter, 240, 0.9, 0.36, true);
      this.playToneBurst(out, 'sawtooth', now, 0.09, 130 * jitter, 65, 0.14, 0.003);
      return;
    }

    if (w.category === 'throwables') {
      this.playToneBurst(out, 'sine', now, 0.11, 320 * jitter, 120, 0.22, 0.004);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.14, 'bandpass', 1100, 420, 1.2, 0.24);
      if (id === 'bomba_adesiva') {
        this.playToneBurst(out, 'sine', now + 0.04, 0.05, 1950, 1950, 0.12, 0.001);
      }
      return;
    }

    if (id === 'pistola_choque' || id === 'lanca_pem_compacto' || id === 'pistola_plasma') {
      this.playToneBurst(out, 'sine', now, 0.18, id === 'pistola_choque' ? 980 * jitter : id === 'pistola_plasma' ? 1180 * jitter : 840 * jitter, 110, 0.36, 0.002);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.15, 'bandpass', 2400, 480, 4.2, 0.28);
      return;
    }

    if (id === 'arauto_da_viuva' || id === 'carabina_el_strickler') {
      // Alien / El Strickler plasma repeater
      this.playToneBurst(out, 'sawtooth', now, 0.085, 920 * jitter, 165, 0.18, 0.001);
      this.playToneBurst(out, 'sine', now, 0.075, 240 * jitter, 72, 0.22, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.07, 'bandpass', 2600, 880, 2.2, 0.16);
      return;
    }

    if (id === 'lanca_fogos_artificio' || id === 'pistola_sinalizadora') {
      const isFlare = id === 'pistola_sinalizadora';
      this.playToneBurst(out, 'sine', now, isFlare ? 0.14 : 0.2, 230 * jitter, 58, 0.34, 0.003);
      this.playToneBurst(out, 'triangle', now + 0.02, isFlare ? 0.18 : 0.34, 520 * jitter, 1680, 0.16, 0.01);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, isFlare ? 0.2 : 0.38, 'bandpass', 2400, 5200, 1.6, 0.32);
      return;
    }

    if (id === 'lanca_foguetes' || id === 'lanca_misseis_teleguiado') {
      // Pressurized rocket tube ignition + roaring tail whoosh
      this.playToneBurst(out, 'sine', now, 0.18, 135 * jitter, 42, 0.46, 0.003);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.44, 'bandpass', 720, 2400, 0.9, 0.48, true);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.02, 0.38, 'highpass', 1100, 480, 0.8, 0.26);
      return;
    }

    if (id === 'lanca_granadas' || id === 'lanca_granadas_compacto') {
      // Hollow metallic *thoomp* grenade launcher pop
      this.playToneBurst(out, 'sine', now, 0.16, 195 * jitter, 44, 0.52, 0.002);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.19, 'bandpass', 540 * jitter, 150, 2.1, 0.38, true);
      this.playToneBurst(out, 'triangle', now + 0.01, 0.055, 680, 260, 0.14, 0.002);
      return;
    }

    if (id === 'minigun' || id === 'admin_minigun') {
      // Fast rotary 7.62mm staccato bark + mechanical click
      const isAdmin = id === 'admin_minigun';
      this.playToneBurst(out, 'sine', now, 0.058, 195 * jitter, 50, isAdmin ? 0.26 : 0.3, 0.001);
      this.playToneBurst(out, 'sawtooth', now, 0.045, 220 * jitter, 92, 0.12, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.075, 'bandpass', 1850 * jitter, 540, 0.95, 0.34, true);
      addBallisticCrack(0.55, false);
      return;
    }

    // 2. Snipers (.50 BMG / Marksman / Musket)
    if (w.category === 'snipers' || id === 'mosquete') {
      const isHeavy50 = id === 'rifle_precisao_pesado_mk2' || id === 'fuzil_precisao';
      const isMusket = id === 'mosquete';
      const dur = isHeavy50 ? 0.62 : 0.48;
      // Sub-bass cannon chest slam
      this.playToneBurst(out, 'sine', now, isHeavy50 ? 0.24 : 0.17, (isHeavy50 ? 112 : 142) * jitter, 24, isHeavy50 ? 0.68 : 0.56, 0.001);
      // Supersonic crack transient + wide canyon echo
      addBallisticCrack(isHeavy50 ? 1.25 : 1.05, true);
      // Gunpowder body + long outdoor reflection echo tail
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.004, dur, 'lowpass', isHeavy50 ? 3100 : 2600, 160, 0.7, isHeavy50 ? 0.68 : 0.58, true);
      // Metallic chamber ring
      this.playToneBurst(out, 'triangle', now + 0.015, 0.09, isMusket ? 520 : 1280 * jitter, 480, 0.12, 0.002);
      if (id === 'rifle_precisao' || isHeavy50) {
        this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.28, 0.045, 'bandpass', 3200, 2100, 2.8, 0.12);
      }
      return;
    }

    // 3. Shotguns (12-gauge blast + delayed pump rack on pump models)
    if (w.category === 'shotguns') {
      const isDoubleOrHeavy = id === 'escopeta_cano_duplo' || id === 'escopeta_pesada' || id === 'escopeta_cano_serrado';
      const isPump = id === 'escopeta_pump_mk2' || id === 'escopeta_combate' || id === 'escopeta_bullpup';
      this.playToneBurst(out, 'sine', now, 0.19, (isDoubleOrHeavy ? 128 : 150) * jitter, 28, 0.6, 0.001);
      addBallisticCrack(1.0, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.004, isDoubleOrHeavy ? 0.36 : 0.29, 'lowpass', 2200, 135, 0.65, 0.62, true);
      if (isPump) {
        this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.19, 0.04, 'bandpass', 2800, 1900, 2.6, 0.13);
        this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.25, 0.038, 'bandpass', 3400, 2300, 2.8, 0.14);
      }
      return;
    }

    // 4. LMGs (Heavy belt-fed 5.56 / 7.62 punch + link clatter)
    if (w.category === 'lmgs') {
      const isHeavy = id === 'metralhadora_combate_mk2' || id === 'arauto_infernal';
      this.playToneBurst(out, 'sine', now, 0.1, (isHeavy ? 150 : 174) * jitter, 38, 0.42, 0.001);
      addBallisticCrack(0.8, false);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, 0.19, 'lowpass', 2500, 220, 0.75, 0.46, true);
      this.playToneBurst(out, 'triangle', now + 0.01, 0.032, 2300 * jitter, 1100, 0.09, 0.001);
      return;
    }

    // 5. Assault Rifles (Sharp supersonic rifle whip + distinct AK vs NATO body + outdoor slapback)
    if (w.category === 'assault_rifles') {
      const is762 =
        id === 'rifle_assalto_mk2' ||
        id === 'rifle_compacto' ||
        id === 'rifle_pesado' ||
        id === 'rifle_batalha';
      this.playToneBurst(out, 'sine', now, 0.09, (is762 ? 160 : 188) * jitter, 40, 0.42, 0.001);
      addBallisticCrack(0.95, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, 0.18, 'lowpass', is762 ? 2200 : 2750, 210, 0.75, 0.46, true);
      this.playToneBurst(out, 'triangle', now + 0.012, 0.025, 2500 * jitter, 1200, 0.085, 0.001);
      return;
    }

    // 6. SMGs (Compact high-rate pistol-caliber crack + fast bolt snap)
    if (w.category === 'smgs') {
      this.playToneBurst(out, 'sine', now, 0.068, 210 * jitter, 56, 0.32, 0.001);
      addBallisticCrack(0.7, false);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, 0.115, 'lowpass', 2350, 300, 0.8, 0.34, true);
      this.playToneBurst(out, 'triangle', now + 0.01, 0.02, 2900 * jitter, 1500, 0.07, 0.001);
      return;
    }

    // 7. Pistols & Revolvers (Magnum .50/.44 vs crisp 9mm/.45)
    const isHandCannon =
      id === 'revolver_pesado_mk2' ||
      id === 'revolver_dupla_acao' ||
      id === 'revolver_marinha' ||
      id === 'pistola_50' ||
      id === 'pistola_pesada' ||
      id === 'pistola_perico' ||
      id === 'pistola_precisao';

    if (isHandCannon) {
      this.playToneBurst(out, 'sine', now, 0.15, 155 * jitter, 32, 0.54, 0.001);
      addBallisticCrack(1.05, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.004, 0.28, 'lowpass', 2550, 195, 0.7, 0.52, true);
      this.playToneBurst(out, 'triangle', now + 0.014, 0.065, 1950 * jitter, 760, 0.12, 0.001);
    } else {
      const isAp = id === 'pistola_automatica' || id === 'pistola_ap';
      this.playToneBurst(out, 'sine', now, 0.08, 220 * jitter, 52, isAp ? 0.3 : 0.38, 0.001);
      addBallisticCrack(isAp ? 0.65 : 0.85, !isAp);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, isAp ? 0.11 : 0.16, 'lowpass', 2400, 270, 0.78, isAp ? 0.34 : 0.4, true);
      this.playToneBurst(out, 'triangle', now + 0.012, 0.024, 2600 * jitter, 1300, 0.08, 0.001);
    }
  }

  public playSkill(type: string): void {
    if (type.startsWith('shoot_')) {
      const weaponId = type.slice('shoot_'.length);
      const w = WEAPON_BY_ID.get(weaponId);
      if (w) {
        this.playGunshot(w);
        return;
      }
    }

    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.pinkNoiseBuf || !this.whiteNoiseBuf) return;
    const now = this.ctx.currentTime;

    if (type === 'vortex' || type === 'magnet' || type === 'blackhole') {
      const isBh = type === 'blackhole';
      this.playToneBurst(out, 'sine', now, 0.45, isBh ? 110 : 185, isBh ? 36 : 460, 0.28, 0.02);
      this.playToneBurst(out, 'triangle', now, 0.42, isBh ? 165 : 275, isBh ? 54 : 690, 0.14, 0.03);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.44, 'bandpass', isBh ? 320 : 540, isBh ? 140 : 1200, 2.4, 0.22);
    } else if (type === 'scream' || type === 'emp' || type === 'supernova') {
      const isNova = type === 'supernova';
      const isEmp = type === 'emp';
      this.playToneBurst(out, isEmp ? 'sine' : 'sawtooth', now, 0.48, isNova ? 880 : isEmp ? 1240 : 620, isNova ? 52 : 95, 0.26, 0.004);
      this.playToneBurst(out, 'sine', now, 0.36, 135, 30, 0.4, 0.003);
      this.playFilteredNoise(
        out,
        isEmp ? this.whiteNoiseBuf : this.pinkNoiseBuf,
        now,
        0.52,
        'bandpass',
        isEmp ? 3600 : 1900,
        isEmp ? 320 : 160,
        1.2,
        0.38,
        true,
      );
    } else if (type === 'quake' || type === 'thorns') {
      this.playToneBurst(out, 'sine', now, 0.46, 125, 28, 0.5, 0.003);
      this.playToneBurst(out, 'triangle', now, 0.34, 210, 44, 0.28, 0.002);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.5, 'lowpass', 920, 85, 0.75, 0.42, true);
    } else if (type === 'surge' || type === 'overdrive' || type === 'drones' || type === 'regen') {
      const isRegen = type === 'regen';
      this.playToneBurst(out, isRegen ? 'sine' : 'sawtooth', now, 0.32, isRegen ? 260 : 190, isRegen ? 660 : 880, 0.2, 0.01);
      this.playToneBurst(out, 'sine', now + 0.03, 0.32, isRegen ? 390 : 285, isRegen ? 990 : 1180, 0.14, 0.015);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.26, 'bandpass', 600, 2600, 1.8, 0.15);
    } else {
      this.playToneBurst(out, 'triangle', now, 0.34, 150, 380, 0.22, 0.005);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.28, 'bandpass', 800, 340, 1.4, 0.18);
    }
  }

  public playHit(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.pinkNoiseBuf || !this.whiteNoiseBuf) return;
    const now = this.ctx.currentTime;
    // Visceral body thud + crisp armor impact crunch
    this.playToneBurst(out, 'sine', now, 0.18, 138, 34, 0.44, 0.002);
    this.playToneBurst(out, 'triangle', now, 0.11, 220, 56, 0.22, 0.001);
    this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.16, 'lowpass', 1450, 180, 0.85, 0.34, true);
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.05, 'bandpass', 2400, 900, 1.5, 0.2);
  }

  public playHitmarker(isKill = false): void {
    if (!this.hitSoundEnabled) return;
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf) return;
    const now = this.ctx.currentTime;
    this.playToneBurst(out, 'triangle', now, 0.045, isKill ? 2100 : 1750, isKill ? 980 : 1200, isKill ? 0.22 : 0.14, 0.001);
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.032, 'bandpass', 3200, 1600, 1.8, isKill ? 0.14 : 0.08);
    if (isKill) {
      this.playToneBurst(out, 'sine', now + 0.02, 0.08, 420, 210, 0.18, 0.002);
    }
  }

  public playStickyBeep(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playToneBurst(out, 'sine', now, 0.055, 2150, 2150, 0.14, 0.001);
  }

  public playStickyDetonate(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    // GTA-style C4 clacker double-beep + blast punch
    this.playToneBurst(out, 'square', now, 0.038, 2400, 2400, 0.14, 0.001);
    this.playToneBurst(out, 'square', now + 0.048, 0.045, 2900, 2900, 0.16, 0.001);
    this.playToneBurst(out, 'sine', now + 0.07, 0.28, 120, 24, 0.6, 0.002);
    this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.07, 0.42, 'lowpass', 1800, 90, 0.7, 0.56, true);
  }

  public playMineArm(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playToneBurst(out, 'sine', now, 0.06, 980, 1480, 0.14, 0.002);
  }

  public playSmokeHiss(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf) return;
    const now = this.ctx.currentTime;
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.55, 'highpass', 1800, 900, 1.1, 0.24);
  }

  public playWallImpact(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf) return;
    const now = this.ctx.currentTime;
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.045, 'bandpass', 1900, 750, 1.4, 0.065);
    this.playToneBurst(out, 'triangle', now, 0.035, 320, 110, 0.04, 0.001);
  }

  public playMilestone(): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx) return;
    const notes = [329.63, 440, 554.37, 659.25, 830.61];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = this.ctx.currentTime + idx * 0.065;
      this.playToneBurst(out, 'sine', start, 0.32, freq, freq * 1.004, 0.15, 0.008);
      this.playToneBurst(out, 'triangle', start, 0.22, freq * 2, freq * 2, 0.045, 0.008);
    });
  }

  public dispose(): void {
    this.unbindGestureUnlock();
    this.stopMusic();
    if (this.bgmAudio) {
      this.bgmAudio.src = '';
      this.bgmAudio = null;
    }
    this.sfxBus = null;
    this.sfxComp = null;
    this.whiteNoiseBuf = null;
    this.pinkNoiseBuf = null;
    this.crackleNoiseBuf = null;
    this.softClipCurve = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
