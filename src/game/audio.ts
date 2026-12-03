import { WEAPONS, type WeaponDef } from './weapons';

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

    // 1. Sub-bass concussive pressure thump
    this.playToneBurst(out, 'sine', now, 0.34 * sc, 118, 22, 0.62, 0.003);
    this.playToneBurst(out, 'triangle', now, 0.18, 165, 34, 0.35, 0.002);
    // 2. Sharp detonation shock transient
    this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.12, 'lowpass', 4800, 720, 0.7, 0.45, true);
    // 3. Rolling low fireball rumble
    this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.015, 0.85 * sc, 'lowpass', 1450, 88, 0.65, 0.56, true);
    // 4. Shrapnel/debris crackle tail
    this.playFilteredNoise(out, this.crackleNoiseBuf, now + 0.08, 0.72 * sc, 'bandpass', 2400, 900, 1.1, 0.24);
  }

  public playGunshot(w: WeaponDef): void {
    const out = this.getOutputBus();
    if (!out || !this.ctx || !this.whiteNoiseBuf || !this.pinkNoiseBuf) return;
    const now = this.ctx.currentTime;
    const id = w.id;
    const jitter = 0.965 + Math.random() * 0.07;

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

    if (id === 'canhao_eletrico') {
      // Railgun: electromagnetic capacitor snap + supersonic whip + deep shock
      this.playToneBurst(out, 'sawtooth', now, 0.22, 1650 * jitter, 75, 0.34, 0.001);
      this.playToneBurst(out, 'sine', now, 0.24, 150, 32, 0.48, 0.002);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.28, 'bandpass', 4200, 620, 1.4, 0.46, true);
      return;
    }

    if (id === 'pistola_choque' || id === 'lanca_pem_compacto') {
      this.playToneBurst(out, 'sine', now, 0.18, id === 'pistola_choque' ? 980 * jitter : 840 * jitter, 110, 0.36, 0.002);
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
      this.playToneBurst(out, 'triangle', now + 0.02, isFlare ? 0.18 : 0.28, 480 * jitter, 1320, 0.14, 0.01);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, isFlare ? 0.2 : 0.32, 'bandpass', 2400, 4600, 1.6, 0.28);
      return;
    }

    if (id === 'lanca_foguetes' || id === 'lanca_misseis_teleguiado') {
      // Pressurized rocket tube ignition + roaring tail whoosh
      this.playToneBurst(out, 'sine', now, 0.18, 135 * jitter, 42, 0.44, 0.003);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.42, 'bandpass', 720, 2400, 0.9, 0.46, true);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.02, 0.36, 'highpass', 1100, 480, 0.8, 0.24);
      return;
    }

    if (id === 'lanca_granadas' || id === 'lanca_granadas_compacto') {
      // Hollow metallic *thoomp* grenade launcher pop
      this.playToneBurst(out, 'sine', now, 0.15, 195 * jitter, 46, 0.48, 0.002);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now, 0.18, 'bandpass', 520 * jitter, 160, 2.2, 0.36, true);
      this.playToneBurst(out, 'triangle', now + 0.01, 0.05, 620, 280, 0.12, 0.002);
      return;
    }

    if (id === 'minigun' || id === 'admin_minigun') {
      // Fast rotary 7.62mm staccato bark + subtle electric motor drive
      const isAdmin = id === 'admin_minigun';
      this.playToneBurst(out, 'sine', now, 0.058, 195 * jitter, 52, isAdmin ? 0.24 : 0.28, 0.001);
      this.playToneBurst(out, 'sawtooth', now, 0.045, 220 * jitter, 92, 0.11, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.075, 'bandpass', 1550 * jitter, 520, 1.0, 0.3, true);
      return;
    }

    // 2. Snipers (.50 BMG / Marksman / Musket)
    if (w.category === 'snipers' || id === 'mosquete') {
      const isHeavy50 = id === 'rifle_precisao_pesado_mk2' || id === 'fuzil_precisao';
      const isMusket = id === 'mosquete';
      const dur = isHeavy50 ? 0.56 : 0.44;
      // Sub-bass cannon chest slam
      this.playToneBurst(out, 'sine', now, isHeavy50 ? 0.22 : 0.16, (isHeavy50 ? 115 : 145) * jitter, 26, isHeavy50 ? 0.62 : 0.52, 0.001);
      // Supersonic crack transient
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.055, 'bandpass', 3600 * jitter, 1250, 0.85, 0.58, true);
      // Gunpowder body + long outdoor reflection echo tail
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.004, dur, 'lowpass', isHeavy50 ? 2900 : 2500, 180, 0.7, isHeavy50 ? 0.64 : 0.54, true);
      // Metallic chamber ring
      this.playToneBurst(out, 'triangle', now + 0.015, 0.09, isMusket ? 520 : 1280 * jitter, 480, 0.11, 0.002);
      if (id === 'rifle_precisao' || isHeavy50) {
        // Crisp bolt cycle cue after shot
        this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.28, 0.045, 'bandpass', 3200, 2100, 2.8, 0.1);
      }
      return;
    }

    // 3. Shotguns (12-gauge blast + delayed pump rack on pump models)
    if (w.category === 'shotguns') {
      const isDoubleOrHeavy = id === 'escopeta_cano_duplo' || id === 'escopeta_pesada' || id === 'escopeta_cano_serrado';
      const isPump = id === 'escopeta_pump_mk2' || id === 'escopeta_combate' || id === 'escopeta_bullpup';
      // Huge low-end chest boom
      this.playToneBurst(out, 'sine', now, 0.18, (isDoubleOrHeavy ? 132 : 155) * jitter, 30, 0.56, 0.001);
      // Sharp muzzle crack
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.06, 'bandpass', 2400 * jitter, 850, 0.7, 0.52, true);
      // Wide roaring 12-gauge propellant blast
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.005, isDoubleOrHeavy ? 0.34 : 0.27, 'lowpass', 2100, 145, 0.65, 0.58, true);
      if (isPump) {
        this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.19, 0.04, 'bandpass', 2800, 1900, 2.6, 0.12);
        this.playFilteredNoise(out, this.whiteNoiseBuf, now + 0.25, 0.038, 'bandpass', 3400, 2300, 2.8, 0.13);
      }
      return;
    }

    // 4. LMGs (Heavy belt-fed 5.56 / 7.62 punch + link clatter)
    if (w.category === 'lmgs') {
      const isHeavy = id === 'metralhadora_combate_mk2' || id === 'arauto_infernal';
      this.playToneBurst(out, 'sine', now, 0.095, (isHeavy ? 155 : 178) * jitter, 42, 0.38, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.042, 'bandpass', 2800 * jitter, 1150, 0.9, 0.38, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, 0.17, 'lowpass', 2350, 240, 0.75, 0.42, true);
      this.playToneBurst(out, 'triangle', now + 0.01, 0.032, 2200 * jitter, 1100, 0.08, 0.001);
      return;
    }

    // 5. Assault Rifles (Sharp supersonic rifle whip + distinct AK vs NATO body)
    if (w.category === 'assault_rifles') {
      const is762 =
        id === 'rifle_assalto_mk2' ||
        id === 'rifle_compacto' ||
        id === 'rifle_pesado' ||
        id === 'rifle_batalha';
      this.playToneBurst(out, 'sine', now, 0.085, (is762 ? 165 : 192) * jitter, 44, 0.36, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.038, 'bandpass', (is762 ? 2500 : 3200) * jitter, 1100, 0.9, 0.4, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, 0.16, 'lowpass', is762 ? 2100 : 2600, 230, 0.75, 0.42, true);
      this.playToneBurst(out, 'triangle', now + 0.012, 0.025, 2400 * jitter, 1200, 0.075, 0.001);
      return;
    }

    // 6. SMGs (Compact high-rate pistol-caliber crack + fast bolt snap)
    if (w.category === 'smgs') {
      this.playToneBurst(out, 'sine', now, 0.062, 215 * jitter, 62, 0.28, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.03, 'bandpass', 2700 * jitter, 1250, 1.0, 0.32, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, 0.105, 'lowpass', 2200, 320, 0.8, 0.3, true);
      this.playToneBurst(out, 'triangle', now + 0.01, 0.02, 2900 * jitter, 1500, 0.065, 0.001);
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
      this.playToneBurst(out, 'sine', now, 0.14, 160 * jitter, 36, 0.5, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.048, 'bandpass', 3100 * jitter, 1100, 0.85, 0.52, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.004, 0.26, 'lowpass', 2400, 210, 0.7, 0.48, true);
      this.playToneBurst(out, 'triangle', now + 0.014, 0.065, 1950 * jitter, 760, 0.11, 0.001);
    } else {
      const isAp = id === 'pistola_automatica' || id === 'pistola_ap';
      this.playToneBurst(out, 'sine', now, 0.075, 225 * jitter, 58, isAp ? 0.27 : 0.34, 0.001);
      this.playFilteredNoise(out, this.whiteNoiseBuf, now, 0.032, 'bandpass', 2950 * jitter, 1180, 0.95, isAp ? 0.31 : 0.4, true);
      this.playFilteredNoise(out, this.pinkNoiseBuf, now + 0.003, isAp ? 0.105 : 0.15, 'lowpass', 2250, 290, 0.78, isAp ? 0.3 : 0.36, true);
      this.playToneBurst(out, 'triangle', now + 0.012, 0.024, 2600 * jitter, 1300, 0.075, 0.001);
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
