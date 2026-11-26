import { FootstepSurface, WeatherType } from './types';

/**
 * Procedural 3D Spatial & Atmospheric Web Audio Synthesizer for THE LOST TREASURE.
 * Zero external audio files — synthesizes surface-aware footsteps (stone/soil/water/snow),
 * dynamic rain & wind ambience, rolling thunder, ceramic urn shatters, cinematic orchestral
 * exploration pad, fantasy slash arcs, stone gate rumble, guardian telegraphs, and fanfare.
 */
export class AdventureAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;

  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;

  private padOscillators: OscillatorNode[] = [];
  private padGain: GainNode | null = null;

  private masterVolume = 0.7;
  private musicVolume = 0.55;
  private sfxVolume = 0.85;
  private muted = false;
  private ambienceRunning = false;
  private userUnlocked = false;
  private currentWeather: WeatherType = 'clear';
  private isPaused = false;

  public unlockFromUserGesture(): void {
    this.userUnlocked = true;
    this.ensureContext();
    if (!this.ambienceRunning) {
      this.startAmbience();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this.userUnlocked) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public configure(
    masterVolume: number,
    muted: boolean,
    musicVolume = this.musicVolume,
    sfxVolume = this.sfxVolume
  ): void {
    this.masterVolume = Math.max(0, Math.min(1, masterVolume));
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.muted = muted;
    if (this.ctx && this.masterGain && this.musicGain && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, now, 0.04);
      this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.05);
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.05);
    }
  }

  public startAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.musicGain || this.ambienceRunning) return;

    // 1. Forest wind & distant waterfall bed (brown noise)
    const bufferSize = ctx.sampleRate * 3;
    const brownBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const bData = brownBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      bData[i] = last * 1.45;
    }

    const src = ctx.createBufferSource();
    src.buffer = brownBuf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.value = 0.09;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start();

    this.ambienceSource = src;
    this.ambienceFilter = filter;
    this.ambienceGain = gain;

    // 2. Dynamic Rain Shower Bed (filtered pink/white noise, quiet unless raining/storming)
    const rainBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const rData = rainBuf.getChannelData(0);
    for (let i = 0; i < rData.length; i++) {
      rData[i] = (Math.random() * 2 - 1) * 0.6;
    }
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1850;
    rainFilter.Q.value = 0.7;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.sfxGain);
    rainSrc.start();

    this.rainSource = rainSrc;
    this.rainGain = rainGain;

    // 3. Subtle Cinematic Orchestral Exploration Pad (warm D2 + A2 + F3 strings drone)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 420;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.055;
    padFilter.connect(padGain);
    padGain.connect(this.musicGain);

    const chordFreqs = [73.42, 110.0, 146.83, 220.0];
    this.padOscillators = chordFreqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4.5;
      osc.connect(padFilter);
      osc.start();
      return osc;
    });
    this.padGain = padGain;

    this.ambienceRunning = true;
    this.applyWeatherLevels();
  }

  private applyWeatherLevels(): void {
    if (!this.ctx || !this.ambienceGain || !this.ambienceFilter || !this.rainGain || !this.padGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (this.isPaused) {
      this.ambienceGain.gain.setTargetAtTime(0, now, 0.12);
      this.rainGain.gain.setTargetAtTime(0, now, 0.12);
      this.padGain.gain.setTargetAtTime(0.025, now, 0.2);
      return;
    }

    const windVol =
      this.currentWeather === 'storm'
        ? 0.17
        : this.currentWeather === 'rain'
        ? 0.12
        : this.currentWeather === 'mist'
        ? 0.1
        : 0.085;
    const windCutoff = this.currentWeather === 'storm' ? 620 : this.currentWeather === 'rain' ? 460 : 340;
    const rainVol =
      this.currentWeather === 'storm' ? 0.14 : this.currentWeather === 'rain' ? 0.095 : 0;

    this.ambienceGain.gain.setTargetAtTime(windVol, now, 0.35);
    this.ambienceFilter.frequency.setTargetAtTime(windCutoff, now, 0.35);
    this.rainGain.gain.setTargetAtTime(rainVol, now, 0.45);
    this.padGain.gain.setTargetAtTime(0.055, now, 0.25);
  }

  public setWeatherAmbience(weather: WeatherType): void {
    if (this.currentWeather === weather) return;
    this.currentWeather = weather;
    this.applyWeatherLevels();
  }

  public pauseAmbience(paused: boolean): void {
    this.isPaused = paused;
    this.applyWeatherLevels();
  }

  public playFootstep(surface: FootstepSurface | boolean = 'soil', sprint = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;

    const resolvedSurface: FootstepSurface =
      typeof surface === 'boolean' ? (surface ? 'water' : 'soil') : surface;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = 0.9 + Math.random() * 0.2;

    if (resolvedSurface === 'water') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
      gain.gain.setValueAtTime(sprint ? 0.16 : 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (resolvedSurface === 'stone') {
      osc.type = 'square';
      osc.frequency.setValueAtTime((sprint ? 195 : 165) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.055);
      gain.gain.setValueAtTime(sprint ? 0.11 : 0.068, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else if (resolvedSurface === 'snow') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
      gain.gain.setValueAtTime(sprint ? 0.1 : 0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime((sprint ? 115 : 88) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.075);
      gain.gain.setValueAtTime(sprint ? 0.14 : 0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playThunderCrack(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const dur = 2.2;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      const env = Math.pow(1 - i / data.length, 1.8);
      data[i] = last * 3.5 * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(65, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playUrnShatter(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // Crisp ceramic crunch + faint golden relic glint
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.22), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.2);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);

    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, now + 0.04);
    chime.frequency.exponentialRampToValueAtTime(1320, now + 0.26);
    cGain.gain.setValueAtTime(0.11, now + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    chime.connect(cGain);
    cGain.connect(this.sfxGain);
    chime.start(now + 0.04);
    chime.stop(now + 0.29);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.13);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playLand(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSwimStroke(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const dur = 0.24;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + dur);
    bp.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playClimbGrip(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.09), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.9);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450;
    bp.Q.value = 2.0;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playAmbientBirdCall(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const baseFreq = 2150 + Math.random() * 950;
    for (let n = 0; n < 2; n++) {
      const start = now + n * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (n === 0 ? 1.24 : 0.86), start + 0.11);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.13);
    }
  }

  public playFantasyAttack(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const pitch = 0.94 + Math.random() * 0.12;

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(120 * pitch, now + 0.18);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880 * pitch, now);
    osc2.frequency.exponentialRampToValueAtTime(520 * pitch, now + 0.22);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.24);
    osc2.stop(now + 0.24);
  }

  public playHitImpact(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 145 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (heavy ? 0.22 : 0.14));
    gain.gain.setValueAtTime(heavy ? 0.34 : 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.16));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playMonsterTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(85, now);
    osc.frequency.linearRampToValueAtTime(190, now + 0.48);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  public playClueChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.16, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.44);
    });
  }

  public playStoneGateOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.linearRampToValueAtTime(42, now + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playVehicleEnginePulse(kind: 'jeep' | 'boat', speedRatio: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const clamped = Math.max(0, Math.min(1, speedRatio));
    osc.type = kind === 'jeep' ? 'sawtooth' : 'triangle';
    const baseFreq = kind === 'jeep' ? 46 + clamped * 68 : 62 + clamped * 82;
    osc.frequency.setValueAtTime(baseFreq, now);
    filter.type = 'lowpass';
    filter.frequency.value = kind === 'jeep' ? 190 + clamped * 260 : 280 + clamped * 320;
    gain.gain.setValueAtTime(0.055 + clamped * 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playLocationDiscovered(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public dispose(): void {
    try {
      this.ambienceSource?.stop();
      this.rainSource?.stop();
      for (const osc of this.padOscillators) osc.stop();
    } catch {
      // ignore
    }
    this.ambienceSource = null;
    this.rainSource = null;
    this.padOscillators = [];
    this.ambienceRunning = false;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
