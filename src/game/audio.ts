import { FootstepSurface, WeatherType, WorldId } from './types';
import { computeVehicleAudioParams } from './rules';

export type SfxPreviewKind = 'jeep' | 'boat' | 'temple_gate' | 'sword' | 'relic';

/**
 * Procedural 3D Spatial & Atmospheric Web Audio Synthesizer for THE LOST TREASURE.
 * Zero external audio files — synthesizes:
 * - Continuous Overland 4x4 Jeep engine rumble, idle chug, gravel tires, ignition, horn & bump
 * - Continuous Expedition Boat outboard motor, propeller flutter, bow wake spray & splash
 * - Multi-layered 3.4s Ancient Temple Gate stone grinding, tectonic rumble, heavy lock thud & reveal
 * - Spatial proximity waterfalls, campfire crackle, underwater lowpass muffling & dive bubbles
 * - Surface-aware footsteps (soil/stone/sand/snow/water), combat, puzzles, clues, NPCs & UI feedback
 */
export class AdventureAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private envMuffleFilter: BiquadFilterNode | null = null;

  // Shared reusable noise buffers (allocated once per AudioContext)
  private brownNoiseBuf: AudioBuffer | null = null;
  private pinkNoiseBuf: AudioBuffer | null = null;
  private whiteNoiseBuf: AudioBuffer | null = null;

  // Continuous atmospheric & spatial beds
  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;

  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;

  private waterfallGain: GainNode | null = null;
  private waterfallSource: AudioBufferSourceNode | null = null;

  private campfireGain: GainNode | null = null;
  private campfireSource: AudioBufferSourceNode | null = null;

  private padOscillators: OscillatorNode[] = [];
  private padGain: GainNode | null = null;

  // Continuous Overland 4x4 Jeep audio rig
  private jeepOsc1: OscillatorNode | null = null;
  private jeepOsc2: OscillatorNode | null = null;
  private jeepSubOsc: OscillatorNode | null = null;
  private jeepChugLfo: OscillatorNode | null = null;
  private jeepFilter: BiquadFilterNode | null = null;
  private jeepEngineGain: GainNode | null = null;
  private jeepTireSource: AudioBufferSourceNode | null = null;
  private jeepTireFilter: BiquadFilterNode | null = null;
  private jeepTireGain: GainNode | null = null;

  // Continuous Expedition Motor Boat audio rig
  private boatOsc1: OscillatorNode | null = null;
  private boatOsc2: OscillatorNode | null = null;
  private boatFlutterLfo: OscillatorNode | null = null;
  private boatFilter: BiquadFilterNode | null = null;
  private boatEngineGain: GainNode | null = null;
  private boatWakeSource: AudioBufferSourceNode | null = null;
  private boatWakeFilter: BiquadFilterNode | null = null;
  private boatWakeGain: GainNode | null = null;

  private masterVolume = 0.7;
  private musicVolume = 0.55;
  private sfxVolume = 0.85;
  private muted = false;
  private ambienceRunning = false;
  private userUnlocked = false;
  private currentWeather: WeatherType = 'clear';
  private currentRegion: WorldId = 'dark_jungle';
  private isPaused = false;
  private isUnderwater = false;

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

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.16;
      this.compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
      this.masterGain.connect(this.compressor);

      this.envMuffleFilter = this.ctx.createBiquadFilter();
      this.envMuffleFilter.type = 'lowpass';
      this.envMuffleFilter.frequency.value = 18000;
      this.envMuffleFilter.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.envMuffleFilter);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      this.createNoiseBuffers(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffers(ctx: AudioContext): void {
    const sr = ctx.sampleRate;

    // 3s Brown noise
    const brownLen = sr * 3;
    const brown = ctx.createBuffer(1, brownLen, sr);
    const bData = brown.getChannelData(0);
    let lastB = 0;
    for (let i = 0; i < brownLen; i++) {
      const white = Math.random() * 2 - 1;
      lastB = (lastB + 0.03 * white) / 1.03;
      bData[i] = lastB * 1.5;
    }
    this.brownNoiseBuf = brown;

    // 2.5s Pink noise (Voss-like 3-pole approximation for waterfalls, tires, stone grind)
    const pinkLen = Math.floor(sr * 2.5);
    const pink = ctx.createBuffer(1, pinkLen, sr);
    const pData = pink.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < pinkLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      pData[i] = (b0 + b1 + b2 + w * 0.18) * 1.35;
    }
    this.pinkNoiseBuf = pink;

    // 2s White noise
    const whiteLen = sr * 2;
    const white = ctx.createBuffer(1, whiteLen, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < whiteLen; i++) {
      wData[i] = (Math.random() * 2 - 1) * 0.7;
    }
    this.whiteNoiseBuf = white;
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
    if (!ctx || !this.sfxGain || !this.musicGain || !this.envMuffleFilter || this.ambienceRunning) {
      return;
    }
    if (!this.brownNoiseBuf || !this.pinkNoiseBuf || !this.whiteNoiseBuf) {
      this.createNoiseBuffers(ctx);
    }

    // 1. Biome Wind & Atmosphere Bed
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.brownNoiseBuf!;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.085;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.sfxGain);
    windSrc.start();

    this.ambienceSource = windSrc;
    this.ambienceFilter = windFilter;
    this.ambienceGain = windGain;

    // 2. Dynamic Rain Shower Bed
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.whiteNoiseBuf!;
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

    // 3. Spatial Cascading Waterfall Roar Bed (modulated by distance)
    const wfSrc = ctx.createBufferSource();
    wfSrc.buffer = this.pinkNoiseBuf!;
    wfSrc.loop = true;

    const wfFilter = ctx.createBiquadFilter();
    wfFilter.type = 'bandpass';
    wfFilter.frequency.value = 540;
    wfFilter.Q.value = 0.55;

    const wfGain = ctx.createGain();
    wfGain.gain.value = 0;

    wfSrc.connect(wfFilter);
    wfFilter.connect(wfGain);
    wfGain.connect(this.sfxGain);
    wfSrc.start();

    this.waterfallSource = wfSrc;
    this.waterfallGain = wfGain;

    // 4. Spatial Expedition Campfire Warm Crackle Bed
    const cfBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const cfData = cfBuf.getChannelData(0);
    for (let i = 0; i < cfData.length; i++) {
      // Sparse organic crackle pops + soft hearth hiss
      const pop = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 1.9 : 0;
      cfData[i] = pop + (Math.random() * 2 - 1) * 0.08;
    }
    const cfSrc = ctx.createBufferSource();
    cfSrc.buffer = cfBuf;
    cfSrc.loop = true;

    const cfFilter = ctx.createBiquadFilter();
    cfFilter.type = 'bandpass';
    cfFilter.frequency.value = 1600;
    cfFilter.Q.value = 0.9;

    const cfGain = ctx.createGain();
    cfGain.gain.value = 0;

    cfSrc.connect(cfFilter);
    cfFilter.connect(cfGain);
    cfGain.connect(this.sfxGain);
    cfSrc.start();

    this.campfireSource = cfSrc;
    this.campfireGain = cfGain;

    // 5. Subtle Cinematic Orchestral Exploration Pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 420;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.052;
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

    // 6. Continuous Overland 4x4 Jeep Engine + Gravel Tire Rig (starts silent until driving)
    this.initJeepAudioRig(ctx);

    // 7. Continuous Expedition Motor Boat Outboard + Bow Wake Rig (starts silent until sailing)
    this.initBoatAudioRig(ctx);

    this.ambienceRunning = true;
    this.applyWeatherLevels();
  }

  private initJeepAudioRig(ctx: AudioContext): void {
    if (!this.sfxGain || !this.pinkNoiseBuf) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    filter.Q.value = 2.4;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 40;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 80;

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 28;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.52;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.72;

    // Subtle 4-cylinder chug amplitude modulation
    const chugLfo = ctx.createOscillator();
    chugLfo.type = 'sine';
    chugLfo.frequency.value = 9;
    const chugDepth = ctx.createGain();
    chugDepth.gain.value = 26;
    chugLfo.connect(chugDepth);
    chugDepth.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(filter);

    filter.connect(engineGain);
    engineGain.connect(this.sfxGain);

    osc1.start();
    osc2.start();
    subOsc.start();
    chugLfo.start();

    this.jeepOsc1 = osc1;
    this.jeepOsc2 = osc2;
    this.jeepSubOsc = subOsc;
    this.jeepChugLfo = chugLfo;
    this.jeepFilter = filter;
    this.jeepEngineGain = engineGain;

    // Tire gravel / dirt roll & skid noise
    const tireSrc = ctx.createBufferSource();
    tireSrc.buffer = this.pinkNoiseBuf;
    tireSrc.loop = true;

    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = 'bandpass';
    tireFilter.frequency.value = 820;
    tireFilter.Q.value = 1.1;

    const tireGain = ctx.createGain();
    tireGain.gain.value = 0;

    tireSrc.connect(tireFilter);
    tireFilter.connect(tireGain);
    tireGain.connect(this.sfxGain);
    tireSrc.start();

    this.jeepTireSource = tireSrc;
    this.jeepTireFilter = tireFilter;
    this.jeepTireGain = tireGain;
  }

  private initBoatAudioRig(ctx: AudioContext): void {
    if (!this.sfxGain || !this.pinkNoiseBuf) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    filter.Q.value = 1.6;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 54;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 108;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.6;

    // Outboard propeller water-flutter LFO
    const flutterLfo = ctx.createOscillator();
    flutterLfo.type = 'sine';
    flutterLfo.frequency.value = 12;
    const flutterDepth = ctx.createGain();
    flutterDepth.gain.value = 38;
    flutterLfo.connect(flutterDepth);
    flutterDepth.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(this.sfxGain);

    osc1.start();
    osc2.start();
    flutterLfo.start();

    this.boatOsc1 = osc1;
    this.boatOsc2 = osc2;
    this.boatFlutterLfo = flutterLfo;
    this.boatFilter = filter;
    this.boatEngineGain = engineGain;

    // Ocean/river bow wake & hull splash spray
    const wakeSrc = ctx.createBufferSource();
    wakeSrc.buffer = this.pinkNoiseBuf;
    wakeSrc.loop = true;

    const wakeFilter = ctx.createBiquadFilter();
    wakeFilter.type = 'bandpass';
    wakeFilter.frequency.value = 950;
    wakeFilter.Q.value = 0.65;

    const wakeGain = ctx.createGain();
    wakeGain.gain.value = 0;

    wakeSrc.connect(wakeFilter);
    wakeFilter.connect(wakeGain);
    wakeGain.connect(this.sfxGain);
    wakeSrc.start();

    this.boatWakeSource = wakeSrc;
    this.boatWakeFilter = wakeFilter;
    this.boatWakeGain = wakeGain;
  }

  /**
   * Updates continuous real-time Jeep 4x4 engine + gravel tires AND Expedition Boat motor + water wake.
   * Called every simulation frame for silky-smooth RPM revving & wake spray modulation.
   */
  public updateContinuousVehicleSound(
    activeVehicle: 'none' | 'jeep' | 'boat',
    speedRatio: number,
    throttleAbs: number,
    steerAbs: number,
    handbrake = false
  ): void {
    if (!this.ctx || !this.ambienceRunning) return;
    const now = this.ctx.currentTime;
    const canPlay = !this.isPaused && !this.muted;

    const jeepParams = computeVehicleAudioParams(
      'jeep',
      speedRatio,
      throttleAbs,
      steerAbs,
      canPlay && activeVehicle === 'jeep',
      handbrake
    );
    if (
      this.jeepOsc1 &&
      this.jeepOsc2 &&
      this.jeepSubOsc &&
      this.jeepChugLfo &&
      this.jeepFilter &&
      this.jeepEngineGain &&
      this.jeepTireFilter &&
      this.jeepTireGain
    ) {
      this.jeepOsc1.frequency.setTargetAtTime(jeepParams.rpmFreq, now, 0.06);
      this.jeepOsc2.frequency.setTargetAtTime(jeepParams.harmonicFreq, now, 0.06);
      this.jeepSubOsc.frequency.setTargetAtTime(jeepParams.rpmFreq * 0.5, now, 0.06);
      this.jeepChugLfo.frequency.setTargetAtTime(jeepParams.lfoRate, now, 0.08);
      this.jeepFilter.frequency.setTargetAtTime(jeepParams.filterCutoff, now, 0.07);
      this.jeepEngineGain.gain.setTargetAtTime(jeepParams.engineGain, now, 0.08);
      this.jeepTireFilter.frequency.setTargetAtTime(jeepParams.surfaceFilterFreq, now, 0.08);
      this.jeepTireGain.gain.setTargetAtTime(jeepParams.surfaceNoiseGain, now, 0.09);
    }

    const boatParams = computeVehicleAudioParams(
      'boat',
      speedRatio,
      throttleAbs,
      steerAbs,
      canPlay && activeVehicle === 'boat',
      handbrake
    );
    if (
      this.boatOsc1 &&
      this.boatOsc2 &&
      this.boatFlutterLfo &&
      this.boatFilter &&
      this.boatEngineGain &&
      this.boatWakeFilter &&
      this.boatWakeGain
    ) {
      this.boatOsc1.frequency.setTargetAtTime(boatParams.rpmFreq, now, 0.07);
      this.boatOsc2.frequency.setTargetAtTime(boatParams.harmonicFreq, now, 0.07);
      this.boatFlutterLfo.frequency.setTargetAtTime(boatParams.lfoRate, now, 0.08);
      this.boatFilter.frequency.setTargetAtTime(boatParams.filterCutoff, now, 0.08);
      this.boatEngineGain.gain.setTargetAtTime(boatParams.engineGain, now, 0.09);
      this.boatWakeFilter.frequency.setTargetAtTime(boatParams.surfaceFilterFreq, now, 0.09);
      this.boatWakeGain.gain.setTargetAtTime(boatParams.surfaceNoiseGain, now, 0.1);
    }
  }

  public updateSpatialEnvironment(
    region: WorldId,
    waterfallGain: number,
    campfireGain: number,
    underwaterCutoff: number,
    isUnderwater: boolean
  ): void {
    const regionChanged = this.currentRegion !== region;
    const waterChanged = this.isUnderwater !== isUnderwater;
    this.currentRegion = region;
    this.isUnderwater = isUnderwater;

    if (!this.ctx || !this.ambienceRunning) return;
    const now = this.ctx.currentTime;
    const active = !this.isPaused && !this.muted;

    if (this.waterfallGain) {
      this.waterfallGain.gain.setTargetAtTime(active ? waterfallGain : 0, now, 0.16);
    }
    if (this.campfireGain) {
      this.campfireGain.gain.setTargetAtTime(active ? campfireGain : 0, now, 0.16);
    }
    if (this.envMuffleFilter) {
      this.envMuffleFilter.frequency.setTargetAtTime(underwaterCutoff, now, 0.14);
    }
    if (regionChanged || waterChanged) {
      this.applyWeatherLevels();
    }
  }

  private applyWeatherLevels(): void {
    if (!this.ctx || !this.ambienceGain || !this.ambienceFilter || !this.rainGain || !this.padGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (this.isPaused) {
      this.ambienceGain.gain.setTargetAtTime(0, now, 0.12);
      this.rainGain.gain.setTargetAtTime(0, now, 0.12);
      this.padGain.gain.setTargetAtTime(0.02, now, 0.2);
      this.waterfallGain?.gain.setTargetAtTime(0, now, 0.1);
      this.campfireGain?.gain.setTargetAtTime(0, now, 0.1);
      this.jeepEngineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.jeepTireGain?.gain.setTargetAtTime(0, now, 0.08);
      this.boatEngineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.boatWakeGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const regionCutoff =
      this.currentRegion === 'frozen_mountain'
        ? 560
        : this.currentRegion === 'lost_desert'
        ? 480
        : this.currentRegion === 'mystery_island'
        ? 420
        : this.currentRegion === 'forgotten_city'
        ? 250
        : 340;

    const windVol = this.isUnderwater
      ? 0.045
      : this.currentWeather === 'storm'
      ? 0.17
      : this.currentWeather === 'rain'
      ? 0.12
      : this.currentWeather === 'mist'
      ? 0.1
      : 0.085;
    const windCutoff = this.isUnderwater
      ? 180
      : this.currentWeather === 'storm'
      ? Math.max(640, regionCutoff)
      : this.currentWeather === 'rain'
      ? Math.max(460, regionCutoff)
      : regionCutoff;
    const rainVol = this.isUnderwater
      ? 0
      : this.currentWeather === 'storm'
      ? 0.14
      : this.currentWeather === 'rain'
      ? 0.095
      : 0;

    this.ambienceGain.gain.setTargetAtTime(windVol, now, 0.35);
    this.ambienceFilter.frequency.setTargetAtTime(windCutoff, now, 0.35);
    this.rainGain.gain.setTargetAtTime(rainVol, now, 0.45);
    this.padGain.gain.setTargetAtTime(this.isUnderwater ? 0.032 : 0.052, now, 0.25);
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

  // ---------------------------------------------------------------------------
  // VEHICLE ONE-SHOT SOUND EFFECTS (Jeep Ignition, Boat Start, Horn, Exit, Bump)
  // ---------------------------------------------------------------------------

  public playJeepIgnition(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // 1. Heavy metal Jeep door latch thud (0.0s)
    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(140, now);
    latchOsc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    latchGain.gain.setValueAtTime(0.28, now);
    latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    latchOsc.connect(latchGain);
    latchGain.connect(this.sfxGain);
    latchOsc.start(now);
    latchOsc.stop(now + 0.11);

    // 2. Starter motor 3 rhythmic crank pulses (0.12s - 0.56s)
    for (let i = 0; i < 3; i++) {
      const t = now + 0.12 + i * 0.14;
      const crank = ctx.createOscillator();
      const cFilter = ctx.createBiquadFilter();
      const cGain = ctx.createGain();
      crank.type = 'sawtooth';
      crank.frequency.setValueAtTime(68, t);
      crank.frequency.linearRampToValueAtTime(98, t + 0.09);
      cFilter.type = 'bandpass';
      cFilter.frequency.value = 320;
      cFilter.Q.value = 2.2;
      cGain.gain.setValueAtTime(0.001, t);
      cGain.gain.linearRampToValueAtTime(0.18, t + 0.04);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      crank.connect(cFilter);
      cFilter.connect(cGain);
      cGain.connect(this.sfxGain);
      crank.start(t);
      crank.stop(t + 0.13);
    }

    // 3. Engine fires up with a punchy 4x4 rev-up bark into idle (0.52s - 1.25s)
    const revStart = now + 0.52;
    const revOsc = ctx.createOscillator();
    const revSub = ctx.createOscillator();
    const revFilter = ctx.createBiquadFilter();
    const revGain = ctx.createGain();

    revOsc.type = 'sawtooth';
    revOsc.frequency.setValueAtTime(48, revStart);
    revOsc.frequency.exponentialRampToValueAtTime(118, revStart + 0.22);
    revOsc.frequency.exponentialRampToValueAtTime(44, revStart + 0.72);

    revSub.type = 'sine';
    revSub.frequency.setValueAtTime(32, revStart);
    revSub.frequency.exponentialRampToValueAtTime(62, revStart + 0.22);
    revSub.frequency.exponentialRampToValueAtTime(30, revStart + 0.72);

    revFilter.type = 'lowpass';
    revFilter.frequency.setValueAtTime(520, revStart);
    revFilter.frequency.exponentialRampToValueAtTime(190, revStart + 0.72);

    revGain.gain.setValueAtTime(0.001, revStart);
    revGain.gain.linearRampToValueAtTime(0.24, revStart + 0.14);
    revGain.gain.exponentialRampToValueAtTime(0.001, revStart + 0.74);

    revOsc.connect(revFilter);
    revSub.connect(revFilter);
    revFilter.connect(revGain);
    revGain.connect(this.sfxGain);
    revOsc.start(revStart);
    revSub.start(revStart);
    revOsc.stop(revStart + 0.76);
    revSub.stop(revStart + 0.76);
  }

  public playBoatStart(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // 1. Water hull step splash
    this.playWaterSplashLayer(ctx, now, 0.28, 760, 0.18);

    // 2. Outboard motor pull-cord zip + sputter catch into marine purr
    const pull = ctx.createOscillator();
    const pGain = ctx.createGain();
    pull.type = 'triangle';
    pull.frequency.setValueAtTime(190, now + 0.08);
    pull.frequency.exponentialRampToValueAtTime(440, now + 0.26);
    pGain.gain.setValueAtTime(0.08, now + 0.08);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    pull.connect(pGain);
    pGain.connect(this.sfxGain);
    pull.start(now + 0.08);
    pull.stop(now + 0.29);

    const revStart = now + 0.26;
    const motor = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(62, revStart);
    motor.frequency.exponentialRampToValueAtTime(132, revStart + 0.2);
    motor.frequency.exponentialRampToValueAtTime(58, revStart + 0.7);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640, revStart);
    filter.frequency.exponentialRampToValueAtTime(260, revStart + 0.7);
    gain.gain.setValueAtTime(0.001, revStart);
    gain.gain.linearRampToValueAtTime(0.2, revStart + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, revStart + 0.72);
    motor.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    motor.start(revStart);
    motor.stop(revStart + 0.74);
  }

  public playVehicleExit(kind: 'jeep' | 'boat'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // Engine power-down wind-off
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = kind === 'jeep' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(kind === 'jeep' ? 62 : 76, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.36);
    filter.type = 'lowpass';
    filter.frequency.value = 210;
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);

    if (kind === 'jeep') {
      // Door close clunk
      const clunk = ctx.createOscillator();
      const cGain = ctx.createGain();
      clunk.type = 'triangle';
      clunk.frequency.setValueAtTime(125, now + 0.24);
      clunk.frequency.exponentialRampToValueAtTime(38, now + 0.34);
      cGain.gain.setValueAtTime(0.22, now + 0.24);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      clunk.connect(cGain);
      cGain.connect(this.sfxGain);
      clunk.start(now + 0.24);
      clunk.stop(now + 0.37);
    } else {
      // Shoreline splash step
      this.playWaterSplashLayer(ctx, now + 0.16, 0.25, 880, 0.16);
    }
  }

  public playJeepHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Dual-tone expedition 4x4 horn (388Hz + 488Hz)
    [388, 488].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'bandpass';
      filter.frequency.value = freq * 2.2;
      filter.Q.value = 1.8;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.025);
      gain.gain.setValueAtTime(0.14, now + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.44);
    });
  }

  public playVehicleBump(intensity = 0.7): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const amp = Math.max(0.25, Math.min(1, intensity));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.16);
    gain.gain.setValueAtTime(0.26 * amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Legacy pulse hook retained for compatibility */
  public playVehicleEnginePulse(kind: 'jeep' | 'boat', speedRatio: number): void {
    if (kind === 'jeep') {
      this.playJeepIgnition();
    } else {
      this.playBoatStart();
    }
    void speedRatio;
  }

  // ---------------------------------------------------------------------------
  // ANCIENT TEMPLE GATE & PUZZLE SOUND EFFECTS
  // ---------------------------------------------------------------------------

  /**
   * Epic 3.4s Ancient Stone Temple Gate Opening Sequence:
   * 1) Ancient stone lock unlatches with a sharp crack
   * 2) Massive limestone slabs grind open with seismic sub-bass vibration
   * 3) Heavy final stone lock-in THUD
   * 4) Mystical golden chamber harmonic reveal chord
   */
  public playStoneGateOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (!this.brownNoiseBuf || !this.pinkNoiseBuf) this.createNoiseBuffers(ctx);
    const now = ctx.currentTime;

    // 1. Heavy stone seal crack & bolt release (0.0s - 0.25s)
    const crackOsc = ctx.createOscillator();
    const crackGain = ctx.createGain();
    crackOsc.type = 'triangle';
    crackOsc.frequency.setValueAtTime(195, now);
    crackOsc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    crackGain.gain.setValueAtTime(0.36, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    crackOsc.connect(crackGain);
    crackGain.connect(this.sfxGain);
    crackOsc.start(now);
    crackOsc.stop(now + 0.22);

    // 2. Massive grinding limestone friction (0.12s - 2.65s)
    const grindSrc = ctx.createBufferSource();
    grindSrc.buffer = this.pinkNoiseBuf!;
    grindSrc.loop = true;

    const grindBand = ctx.createBiquadFilter();
    grindBand.type = 'bandpass';
    grindBand.frequency.setValueAtTime(220, now + 0.12);
    grindBand.frequency.linearRampToValueAtTime(410, now + 1.45);
    grindBand.frequency.linearRampToValueAtTime(165, now + 2.6);
    grindBand.Q.value = 1.9;

    const grindGain = ctx.createGain();
    grindGain.gain.setValueAtTime(0.001, now + 0.1);
    grindGain.gain.linearRampToValueAtTime(0.36, now + 0.45);
    grindGain.gain.setValueAtTime(0.34, now + 2.25);
    grindGain.gain.exponentialRampToValueAtTime(0.001, now + 2.7);

    grindSrc.connect(grindBand);
    grindBand.connect(grindGain);
    grindGain.connect(this.sfxGain);
    grindSrc.start(now + 0.1);
    grindSrc.stop(now + 2.75);

    // 3. Deep tectonic sub-bass stone rumble (0.1s - 2.7s)
    const subOsc = ctx.createOscillator();
    const subOsc2 = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(52, now + 0.1);
    subOsc.frequency.linearRampToValueAtTime(36, now + 2.55);
    subOsc2.type = 'sine';
    subOsc2.frequency.setValueAtTime(38, now + 0.1);
    subOsc2.frequency.linearRampToValueAtTime(28, now + 2.55);
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 135;
    subGain.gain.setValueAtTime(0.001, now + 0.1);
    subGain.gain.linearRampToValueAtTime(0.32, now + 0.35);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.7);

    subOsc.connect(subFilter);
    subOsc2.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(now + 0.1);
    subOsc2.start(now + 0.1);
    subOsc.stop(now + 2.75);
    subOsc2.stop(now + 2.75);

    // 4. Final monumental stone slab settle THUD (2.52s)
    const thudTime = now + 2.52;
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(105, thudTime);
    thud.frequency.exponentialRampToValueAtTime(26, thudTime + 0.34);
    thudGain.gain.setValueAtTime(0.42, thudTime);
    thudGain.gain.exponentialRampToValueAtTime(0.001, thudTime + 0.38);
    thud.connect(thudGain);
    thudGain.connect(this.sfxGain);
    thud.start(thudTime);
    thud.stop(thudTime + 0.4);

    // 5. Ancient Solari golden chamber reveal shimmer (2.58s - 3.55s)
    const revealNotes = [293.66, 440.0, 587.33, 739.99];
    revealNotes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 2.58 + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  public playPuzzleRingTurn(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (!this.pinkNoiseBuf) this.createNoiseBuffers(ctx);
    const now = ctx.currentTime;

    // Short stone-on-stone scrape + solid detent click
    const scrape = ctx.createBufferSource();
    scrape.buffer = this.pinkNoiseBuf!;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(260, now + 0.12);
    bp.Q.value = 2.4;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.22, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    scrape.connect(bp);
    bp.connect(sGain);
    sGain.connect(this.sfxGain);
    scrape.start(now);
    scrape.stop(now + 0.14);

    const clunk = ctx.createOscillator();
    const cGain = ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(260, now + 0.09);
    clunk.frequency.exponentialRampToValueAtTime(92, now + 0.16);
    cGain.gain.setValueAtTime(0.18, now + 0.09);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    clunk.connect(cGain);
    cGain.connect(this.sfxGain);
    clunk.start(now + 0.09);
    clunk.stop(now + 0.18);
  }

  public playPuzzleWrong(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    [110, 103.8].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.82, now + 0.38);
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.44);
    });
  }

  public playTempleLocked(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // ---------------------------------------------------------------------------
  // CHARACTER MOVEMENT, WATER, DIVING & ENVIRONMENTAL SOUND EFFECTS
  // ---------------------------------------------------------------------------

  public playFootstep(surface: FootstepSurface | boolean = 'soil', sprint = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (!this.pinkNoiseBuf) this.createNoiseBuffers(ctx);

    const resolvedSurface: FootstepSurface =
      typeof surface === 'boolean' ? (surface ? 'water' : 'soil') : surface;

    const now = ctx.currentTime;
    const jitter = 0.9 + Math.random() * 0.2;
    const volBoost = sprint ? 1.45 : 1.0;

    if (resolvedSurface === 'water') {
      this.playWaterSplashLayer(ctx, now, 0.14, 980 * jitter, 0.13 * volBoost);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.09);
      gain.gain.setValueAtTime(0.11 * volBoost, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    // Impact body oscillator
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (resolvedSurface === 'stone') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((sprint ? 215 : 175) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.055);
      gain.gain.setValueAtTime(0.085 * volBoost, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else if (resolvedSurface === 'snow' || resolvedSurface === 'sand') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.075);
      gain.gain.setValueAtTime(0.06 * volBoost, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      // Crisp crunch noise layer for sand & snow
      const crunch = ctx.createBufferSource();
      crunch.buffer = this.pinkNoiseBuf!;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = (resolvedSurface === 'snow' ? 2400 : 1450) * jitter;
      bp.Q.value = 1.4;
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.11 * volBoost, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      crunch.connect(bp);
      bp.connect(cGain);
      cGain.connect(this.sfxGain);
      crunch.start(now, Math.random() * 1.2, 0.1);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime((sprint ? 118 : 90) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.075);
      gain.gain.setValueAtTime(0.1 * volBoost, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playCrouchRustle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (!this.pinkNoiseBuf) this.createNoiseBuffers(ctx);
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuf!;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(480, now + 0.12);
    bp.Q.value = 1.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random(), 0.14);
  }

  public playWaterDive(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    this.playWaterSplashLayer(ctx, now, 0.42, 620, 0.24);
    const plunge = ctx.createOscillator();
    const gain = ctx.createGain();
    plunge.type = 'sine';
    plunge.frequency.setValueAtTime(240, now);
    plunge.frequency.exponentialRampToValueAtTime(58, now + 0.32);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    plunge.connect(gain);
    gain.connect(this.sfxGain);
    plunge.start(now);
    plunge.stop(now + 0.36);
  }

  public playWaterSurface(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    this.playWaterSplashLayer(ctx, now, 0.3, 1280, 0.2);
  }

  public playUnderwaterBubbles(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.075;
      const base = 340 + Math.random() * 240;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.85, t + 0.065);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.075);
    }
  }

  private playWaterSplashLayer(
    ctx: AudioContext,
    startTime: number,
    dur: number,
    centerFreq: number,
    peakGain: number
  ): void {
    if (!this.sfxGain) return;
    if (!this.pinkNoiseBuf) this.createNoiseBuffers(ctx);
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuf!;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centerFreq, startTime);
    bp.frequency.exponentialRampToValueAtTime(centerFreq * 0.45, startTime + dur);
    bp.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startTime, Math.random() * 0.8, dur + 0.02);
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
    filter.frequency.setValueAtTime(340, now);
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
    gain.gain.setValueAtTime(0.2, now);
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
    this.playWaterSplashLayer(ctx, now, 0.24, 620, 0.16);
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
    gain.gain.setValueAtTime(0.16, now);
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

  // ---------------------------------------------------------------------------
  // COMBAT, GUARDIANS & HEALTH SOUND EFFECTS
  // ---------------------------------------------------------------------------

  public playFantasyAttack(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (!this.pinkNoiseBuf) this.createNoiseBuffers(ctx);
    const now = ctx.currentTime;

    const pitch = 0.94 + Math.random() * 0.12;
    // Metallic blade whoosh air sweep
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.pinkNoiseBuf!;
    const wBp = ctx.createBiquadFilter();
    wBp.type = 'bandpass';
    wBp.frequency.setValueAtTime(1600 * pitch, now);
    wBp.frequency.exponentialRampToValueAtTime(360, now + 0.18);
    wBp.Q.value = 1.6;
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.24, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    whoosh.connect(wBp);
    wBp.connect(wGain);
    wGain.connect(this.sfxGain);
    whoosh.start(now, Math.random(), 0.21);

    // Steel harmonic ring
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(120 * pitch, now + 0.18);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(980 * pitch, now);
    osc2.frequency.exponentialRampToValueAtTime(560 * pitch, now + 0.22);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.2, now);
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

  public playPlayerHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.24);
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playMonsterTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(82, now);
    osc.frequency.linearRampToValueAtTime(195, now + 0.48);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  public playGuardianDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // Deep guardian collapse boom
    const boom = ctx.createOscillator();
    const bGain = ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.85);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 220;
    bGain.gain.setValueAtTime(0.34, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    boom.connect(lp);
    lp.connect(bGain);
    bGain.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.92);

    // Heroic triumph brass chord
    [293.66, 369.99, 440.0, 587.33].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.25 + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.74);
    });
  }

  public playDefeatChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Somber descending D-minor resolution
    [293.66, 261.63, 220.0, 146.83].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.16;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  // ---------------------------------------------------------------------------
  // RELICS, TREASURES, CAMP, GEAR, TRADE, COMMS & WORLD DISCOVERY SFX
  // ---------------------------------------------------------------------------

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

  public playTreasureChestOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // 1. Ancient heavy bronze lid creak
    const creak = ctx.createOscillator();
    const cGain = ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(165, now);
    creak.frequency.linearRampToValueAtTime(245, now + 0.35);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 480;
    bp.Q.value = 4.0;
    cGain.gain.setValueAtTime(0.14, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    creak.connect(bp);
    bp.connect(cGain);
    cGain.connect(this.sfxGain);
    creak.start(now);
    creak.stop(now + 0.4);

    // 2. Cascading golden relic fanfare
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + 0.24 + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.17, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 1.1);
    });
  }

  public playUnderwaterArtifact(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    this.playUnderwaterBubbles();
    // Ethereal aquatic crystal arpeggio
    [587.33, 739.99, 880.0, 1174.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.08 + idx * 0.1;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  public playHealRestore(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Warm rising sanctuary chord wash
    [329.63, 440.0, 554.37, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.02, t + 0.55);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.62);
    });
  }

  public playGearEquip(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Crisp metallic buckle snap + leather strap thump
    const snap = ctx.createOscillator();
    const sGain = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(980, now);
    snap.frequency.exponentialRampToValueAtTime(420, now + 0.06);
    sGain.gain.setValueAtTime(0.11, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    snap.connect(sGain);
    sGain.connect(this.sfxGain);
    snap.start(now);
    snap.stop(now + 0.08);

    const clack = ctx.createOscillator();
    const cGain = ctx.createGain();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(280, now + 0.06);
    clack.frequency.exponentialRampToValueAtTime(120, now + 0.14);
    cGain.gain.setValueAtTime(0.14, now + 0.06);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    clack.connect(cGain);
    cGain.connect(this.sfxGain);
    clack.start(now + 0.06);
    clack.stop(now + 0.16);
  }

  public playGoldCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [1318.5, 1760.0, 2093.0].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playVehicleUpgrade(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Ratchet wrench clicks + turbo chime
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.065;
      const click = ctx.createOscillator();
      const g = ctx.createGain();
      click.type = 'square';
      click.frequency.setValueAtTime(720 + i * 95, t);
      click.frequency.exponentialRampToValueAtTime(240, t + 0.04);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      click.connect(g);
      g.connect(this.sfxGain);
      click.start(t);
      click.stop(t + 0.05);
    }
    this.playGoldCoin();
  }

  public playTeamPing(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Crisp tactical expedition radio double-chirp
    [880, 1174.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.085;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playNpcGreet(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Friendly warm 2-note acoustic chime
    [392.0, 523.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playWaypointPing(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.12);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playRegionEnter(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Deep warm adventure brass horn swell
    [146.83, 220.0].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      lp.type = 'lowpass';
      lp.frequency.value = 520;
      g.gain.setValueAtTime(0.001, now + idx * 0.05);
      g.gain.linearRampToValueAtTime(0.13, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.05);
      osc.stop(now + 1.2);
    });
  }

  public playWorldEventSpawn(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    // Sky-beam mystic beacon horn
    [293.66, 440.0, 587.33].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  public playAchievementUnlock(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 880.0, 1174.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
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

  /**
   * Audition individual SFX directly from Expedition Settings (Jeep Drive, Boat Sail, Temple Gate, Sword, Relic).
   */
  public playSfxPreview(kind: SfxPreviewKind): void {
    this.unlockFromUserGesture();
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;

    if (kind === 'temple_gate') {
      this.playStoneGateOpen();
      return;
    }
    if (kind === 'sword') {
      this.playFantasyAttack();
      return;
    }
    if (kind === 'relic') {
      this.playTreasureChestOpen();
      return;
    }
    if (kind === 'jeep') {
      this.playJeepIgnition();
      const now = ctx.currentTime + 0.6;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(48, now);
      osc.frequency.linearRampToValueAtTime(104, now + 0.75);
      osc.frequency.linearRampToValueAtTime(62, now + 1.35);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.linearRampToValueAtTime(620, now + 0.75);
      filter.frequency.linearRampToValueAtTime(220, now + 1.35);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.45);
      return;
    }
    if (kind === 'boat') {
      this.playBoatStart();
      this.playWaterSplashLayer(ctx, ctx.currentTime + 0.45, 1.1, 1150, 0.22);
    }
  }

  public dispose(): void {
    const stopNode = (n: AudioScheduledSourceNode | null) => {
      try {
        n?.stop();
      } catch {
        // ignore
      }
    };
    stopNode(this.ambienceSource);
    stopNode(this.rainSource);
    stopNode(this.waterfallSource);
    stopNode(this.campfireSource);
    stopNode(this.jeepOsc1);
    stopNode(this.jeepOsc2);
    stopNode(this.jeepSubOsc);
    stopNode(this.jeepChugLfo);
    stopNode(this.jeepTireSource);
    stopNode(this.boatOsc1);
    stopNode(this.boatOsc2);
    stopNode(this.boatFlutterLfo);
    stopNode(this.boatWakeSource);
    for (const osc of this.padOscillators) stopNode(osc);

    this.ambienceSource = null;
    this.rainSource = null;
    this.waterfallSource = null;
    this.campfireSource = null;
    this.jeepOsc1 = null;
    this.jeepOsc2 = null;
    this.jeepSubOsc = null;
    this.jeepChugLfo = null;
    this.jeepTireSource = null;
    this.boatOsc1 = null;
    this.boatOsc2 = null;
    this.boatFlutterLfo = null;
    this.boatWakeSource = null;
    this.padOscillators = [];
    this.ambienceRunning = false;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
