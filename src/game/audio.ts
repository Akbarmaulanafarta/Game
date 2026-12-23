type WeatherAudioMode = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow' | 'blizzard';

interface WeatherAudioNodes {
  master: GainNode;
  rainPinkSrc: AudioBufferSourceNode;
  rainPinkFilter: BiquadFilterNode;
  rainPinkGain: GainNode;
  rainBrownSrc: AudioBufferSourceNode;
  rainBrownFilter: BiquadFilterNode;
  rainBrownGain: GainNode;
  windSrc: AudioBufferSourceNode;
  windFilter: BiquadFilterNode;
  windGain: GainNode;
  windLfo: OscillatorNode;
  windLfoGain: GainNode;
}

type MusicMood = 'title' | 'day' | 'night' | 'interior' | 'danger' | 'off';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public musicEnabled = (() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem('elaria_bgm_v1') : null;
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  })();

  // Lightweight procedural RPG soundtrack state (zero external assets, Web Audio synthesis)
  private musicMood: MusicMood = 'off';
  private musicTimer = 0.25;
  private musicStep = 0;
  private musicGain: GainNode | null = null;

  // Persistent weather ambience graph (reused across frames, never recreated per frame)
  private weatherNodes: WeatherAudioNodes | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private weatherMode: WeatherAudioMode = 'clear';
  private weatherIndoor = false;
  private weatherPaused = false;
  private weatherLowFx = false;
  private weatherTornadoActive = false;
  private weatherNight = false;
  private weatherDropletTimer = 0.45;
  private nightCricketTimer = 1.8;
  private weatherTargetKey = '';
  private lastThunderTimeSec = -99;
  private activeThunderVoices = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureNoiseBuffers(ctx: AudioContext): void {
    const sampleRate = ctx.sampleRate || 44100;
    const durationSec = 3.5;
    const len = Math.floor(sampleRate * durationSec);
    const fadeLen = Math.min(Math.floor(sampleRate * 0.08), Math.floor(len * 0.1));

    if (!this.pinkNoiseBuffer) {
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      // Paul Kellet pink noise filter for warm, velvety rain hiss
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
      // Crossfade loop seam so looping never clicks
      for (let i = 0; i < fadeLen; i++) {
        const t = i / fadeLen;
        data[len - fadeLen + i] = data[len - fadeLen + i] * (1 - t) + data[i] * t;
      }
      this.pinkNoiseBuffer = buf;
    }

    if (!this.brownNoiseBuffer) {
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.024 * white) / 1.024;
        data[i] = Math.max(-0.95, Math.min(0.95, lastOut * 2.8));
      }
      for (let i = 0; i < fadeLen; i++) {
        const t = i / fadeLen;
        data[len - fadeLen + i] = data[len - fadeLen + i] * (1 - t) + data[i] * t;
      }
      this.brownNoiseBuffer = buf;
    }
  }

  private ensureWeatherNodes(ctx: AudioContext): WeatherAudioNodes {
    if (this.weatherNodes) return this.weatherNodes;
    this.ensureNoiseBuffers(ctx);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.connect(ctx.destination);

    // Gentle rain body (pink noise -> soft low-pass)
    const rainPinkSrc = ctx.createBufferSource();
    rainPinkSrc.buffer = this.pinkNoiseBuffer;
    rainPinkSrc.loop = true;
    const rainPinkFilter = ctx.createBiquadFilter();
    rainPinkFilter.type = 'lowpass';
    rainPinkFilter.frequency.setValueAtTime(1500, ctx.currentTime);
    rainPinkFilter.Q.setValueAtTime(0.55, ctx.currentTime);
    const rainPinkGain = ctx.createGain();
    rainPinkGain.gain.setValueAtTime(0, ctx.currentTime);
    rainPinkSrc.connect(rainPinkFilter).connect(rainPinkGain).connect(master);

    // Warm ASMR rain bed (brown noise -> deep low-pass)
    const rainBrownSrc = ctx.createBufferSource();
    rainBrownSrc.buffer = this.brownNoiseBuffer;
    rainBrownSrc.loop = true;
    const rainBrownFilter = ctx.createBiquadFilter();
    rainBrownFilter.type = 'lowpass';
    rainBrownFilter.frequency.setValueAtTime(640, ctx.currentTime);
    rainBrownFilter.Q.setValueAtTime(0.5, ctx.currentTime);
    const rainBrownGain = ctx.createGain();
    rainBrownGain.gain.setValueAtTime(0, ctx.currentTime);
    rainBrownSrc.connect(rainBrownFilter).connect(rainBrownGain).connect(master);

    // Storm wind layer (pink noise -> sweeping band-pass)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkNoiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(380, ctx.currentTime);
    windFilter.Q.setValueAtTime(2.0, ctx.currentTime);
    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0, ctx.currentTime);
    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.15, ctx.currentTime);
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.setValueAtTime(160, ctx.currentTime);
    windLfo.connect(windLfoGain).connect(windFilter.frequency);
    windSrc.connect(windFilter).connect(windGain).connect(master);

    rainPinkSrc.start();
    rainBrownSrc.start();
    windSrc.start();
    windLfo.start();

    this.weatherNodes = {
      master,
      rainPinkSrc,
      rainPinkFilter,
      rainPinkGain,
      rainBrownSrc,
      rainBrownFilter,
      rainBrownGain,
      windSrc,
      windFilter,
      windGain,
      windLfo,
      windLfoGain,
    };
    return this.weatherNodes;
  }

  private applyWeatherTargets(force = false): void {
    if (!this.ctx || !this.weatherNodes) return;
    const shouldSilence = this.muted || this.weatherPaused || this.weatherLowFx;
    const isRain = this.weatherMode === 'rain';
    const isStorm = this.weatherMode === 'storm';
    const isBlizzard = this.weatherMode === 'blizzard';
    const indoor = this.weatherIndoor;
    const tornado = this.weatherTornadoActive && !indoor;
    const key = `${shouldSilence ? 1 : 0}|${this.weatherMode}|${indoor ? 1 : 0}|${tornado ? 1 : 0}`;
    if (!force && key === this.weatherTargetKey) return;
    this.weatherTargetKey = key;

    const now = this.ctx.currentTime;
    const n = this.weatherNodes;
    // Smooth exponential crossfade (~1.4s to reach ~95% target) avoids clicks
    const tc = shouldSilence ? 0.22 : 0.46;

    const masterTarget = shouldSilence ? 0 : isRain || isStorm || isBlizzard || tornado ? 1 : 0;
    let rainPinkTarget = 0;
    let rainPinkFreq = indoor ? 680 : 1550;
    let rainBrownTarget = 0;
    let rainBrownFreq = indoor ? 320 : 620;
    let windTarget = 0;
    let windFreq = indoor ? 190 : 390;
    let windLfoAmp = indoor ? 70 : 190;
    let windLfoRate = 0.16;

    if (isRain) {
      // Calm ASMR rain: soft velvety noise bed, zero thunder, zero harsh wind whistle
      rainPinkTarget = indoor ? 0.085 : 0.145;
      rainPinkFreq = indoor ? 640 : 1480;
      rainBrownTarget = indoor ? 0.075 : 0.105;
      rainBrownFreq = indoor ? 310 : 580;
      windTarget = 0;
    } else if (isStorm || tornado) {
      // Dramatic storm rain + sweeping wind gusts
      rainPinkTarget = indoor ? 0.15 : 0.27;
      rainPinkFreq = indoor ? 860 : 2450;
      rainBrownTarget = indoor ? 0.11 : 0.175;
      rainBrownFreq = indoor ? 420 : 840;
      windTarget = tornado ? 0.3 : indoor ? 0.07 : 0.17;
      windFreq = tornado ? 460 : indoor ? 200 : 390;
      windLfoAmp = tornado ? 240 : indoor ? 85 : 195;
      windLfoRate = tornado ? 0.28 : 0.18;
    } else if (isBlizzard) {
      // Gentle whistling snow-wind (no rain droplets, heavily muffled indoors)
      rainPinkTarget = 0;
      rainBrownTarget = indoor ? 0.025 : 0.055;
      rainBrownFreq = indoor ? 200 : 380;
      windTarget = indoor ? 0.048 : 0.165;
      windFreq = indoor ? 240 : 540;
      windLfoAmp = indoor ? 75 : 220;
      windLfoRate = 0.13;
    }

    n.master.gain.cancelScheduledValues(now);
    n.master.gain.setTargetAtTime(masterTarget, now, tc);
    n.rainPinkGain.gain.cancelScheduledValues(now);
    n.rainPinkGain.gain.setTargetAtTime(rainPinkTarget, now, tc);
    n.rainPinkFilter.frequency.cancelScheduledValues(now);
    n.rainPinkFilter.frequency.setTargetAtTime(rainPinkFreq, now, tc * 0.8);
    n.rainBrownGain.gain.cancelScheduledValues(now);
    n.rainBrownGain.gain.setTargetAtTime(rainBrownTarget, now, tc);
    n.rainBrownFilter.frequency.cancelScheduledValues(now);
    n.rainBrownFilter.frequency.setTargetAtTime(rainBrownFreq, now, tc * 0.8);
    n.windGain.gain.cancelScheduledValues(now);
    n.windGain.gain.setTargetAtTime(windTarget, now, tc * 1.1);
    n.windFilter.frequency.cancelScheduledValues(now);
    n.windFilter.frequency.setTargetAtTime(windFreq, now, tc);
    n.windLfoGain.gain.cancelScheduledValues(now);
    n.windLfoGain.gain.setTargetAtTime(windLfoAmp, now, tc);
    n.windLfo.frequency.cancelScheduledValues(now);
    n.windLfo.frequency.setTargetAtTime(windLfoRate, now, tc);
  }

  public syncWeatherAmbience(opts: {
    weather: WeatherAudioMode;
    isIndoor: boolean;
    paused: boolean;
    lowFx: boolean;
    tornadoActive?: boolean;
    isNight?: boolean;
  }): void {
    this.weatherMode = opts.weather;
    this.weatherIndoor = opts.isIndoor;
    this.weatherPaused = opts.paused;
    this.weatherLowFx = opts.lowFx;
    this.weatherTornadoActive = Boolean(opts.tornadoActive);
    if (typeof opts.isNight === 'boolean') this.weatherNight = opts.isNight;

    const needsAudio =
      !this.muted &&
      !this.weatherPaused &&
      !this.weatherLowFx &&
      (this.weatherMode === 'rain' || this.weatherMode === 'storm' || this.weatherMode === 'blizzard' || this.weatherTornadoActive);

    // Do not lazily create an AudioContext until weather audio is actually needed & allowed
    if (!this.ctx) {
      if (!needsAudio) return;
      // Wait for user unlock gesture if suspended/blocked; still safe to stay silent until unlocked
      return;
    }

    if (this.ctx.state === 'running' && !this.weatherNodes && needsAudio) {
      this.ensureWeatherNodes(this.ctx);
      this.applyWeatherTargets(true);
      return;
    }
    this.applyWeatherTargets(false);
  }

  public stepWeatherAmbience(dt: number): void {
    if (this.muted || this.weatherPaused || this.weatherLowFx) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    // Quiet night cricket ambience (natural intervals, softens during rain/storm or indoors)
    if (this.weatherNight && this.weatherMode !== 'snow' && this.weatherMode !== 'blizzard') {
      this.nightCricketTimer -= dt;
      if (this.nightCricketTimer <= 0) {
        const isRainy = this.weatherMode === 'rain' || this.weatherMode === 'storm';
        this.nightCricketTimer = isRainy
          ? 2.8 + Math.random() * 4.2
          : 1.45 + Math.random() * 2.9;
        const ctx = this.ctx;
        const baseT = ctx.currentTime + 0.01;
        const indoorAtten = this.weatherIndoor ? 0.3 : 1.0;
        const weatherAtten = this.weatherMode === 'storm' ? 0.16 : this.weatherMode === 'rain' ? 0.25 : 1.0;
        const peak = 0.0095 * indoorAtten * weatherAtten;
        if (peak >= 0.0009) {
          const pulses = Math.random() < 0.38 ? 4 : 3;
          const baseFreq = 3750 + Math.random() * 560;
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(baseFreq, baseT);
          filter.Q.setValueAtTime(this.weatherIndoor ? 3.5 : 6.0, baseT);
          filter.connect(ctx.destination);
          for (let p = 0; p < pulses; p++) {
            const pt = baseT + p * 0.072;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(baseFreq + (p % 2) * 35, pt);
            g.gain.setValueAtTime(0.0001, pt);
            g.gain.linearRampToValueAtTime(peak, pt + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, pt + 0.056);
            osc.connect(g).connect(filter);
            osc.start(pt);
            osc.stop(pt + 0.062);
          }
          // Slightly varied second distant chirp response on calm nights
          if (!isRainy && !this.weatherIndoor && Math.random() < 0.35) {
            const replyT = baseT + 0.42 + Math.random() * 0.28;
            const rf = baseFreq * (0.91 + Math.random() * 0.12);
            for (let p = 0; p < 2; p++) {
              const pt = replyT + p * 0.078;
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(rf, pt);
              g.gain.setValueAtTime(0.0001, pt);
              g.gain.linearRampToValueAtTime(peak * 0.55, pt + 0.012);
              g.gain.exponentialRampToValueAtTime(0.0001, pt + 0.054);
              osc.connect(g).connect(filter);
              osc.start(pt);
              osc.stop(pt + 0.06);
            }
          }
        }
      }
    }

    if (!this.weatherNodes) return;
    if (this.weatherMode !== 'rain' && this.weatherMode !== 'storm') return;

    // Gentle low-gain droplet variation (keeps ASMR rain organic without thunder or harshness)
    this.weatherDropletTimer -= dt;
    if (this.weatherDropletTimer > 0) return;
    const isStorm = this.weatherMode === 'storm';
    this.weatherDropletTimer = isStorm ? 0.22 + Math.random() * 0.42 : 0.36 + Math.random() * 0.72;

    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = this.weatherIndoor ? 560 + Math.random() * 520 : 880 + Math.random() * 980;
    const peakGain = this.weatherIndoor
      ? isStorm ? 0.008 : 0.005
      : isStorm ? 0.011 : 0.0075;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.56, t + 0.048);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    osc.connect(gain).connect(this.weatherNodes.master);
    osc.start(t);
    osc.stop(t + 0.062);
  }

  public setAppHidden(hidden: boolean): void {
    if (!this.ctx || !this.weatherNodes) return;
    const now = this.ctx.currentTime;
    if (hidden) {
      this.weatherNodes.master.gain.cancelScheduledValues(now);
      this.weatherNodes.master.gain.setTargetAtTime(0, now, 0.12);
      this.weatherTargetKey = '';
    } else {
      this.applyWeatherTargets(true);
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'running' && !this.weatherNodes && !this.weatherLowFx) {
      if (this.weatherMode === 'rain' || this.weatherMode === 'storm' || this.weatherMode === 'blizzard' || this.weatherTornadoActive) {
        this.ensureWeatherNodes(ctx);
        this.applyWeatherTargets(true);
      }
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyWeatherTargets(true);
    if (this.musicGain && this.ctx) {
      const target = this.muted || !this.musicEnabled ? 0 : 0.085;
      try {
        this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      } catch {
        // ignore audio scheduling edge cases
      }
    }
    return this.muted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('elaria_bgm_v1', this.musicEnabled ? '1' : '0');
      }
    } catch {
      // ignore storage failure
    }
    if (this.musicGain && this.ctx) {
      const target = this.muted || !this.musicEnabled ? 0 : 0.085;
      try {
        this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
      } catch {
        // ignore audio scheduling edge cases
      }
    }
    return this.musicEnabled;
  }

  public syncMusic(mood: MusicMood): void {
    if (this.musicMood !== mood) {
      this.musicMood = mood;
      this.musicTimer = Math.min(this.musicTimer, 0.35);
    }
  }

  private ensureMusicBus(ctx: AudioContext): GainNode {
    if (this.musicGain) return this.musicGain;
    const g = ctx.createGain();
    g.gain.setValueAtTime(this.muted || !this.musicEnabled ? 0 : 0.085, ctx.currentTime);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1650, ctx.currentTime);
    g.connect(lp).connect(ctx.destination);
    this.musicGain = g;
    return g;
  }

  private playMusicNote(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
    delay = 0
  ): void {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(volume, start + Math.min(0.08, duration * 0.22));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env).connect(bus);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }

  public stepMusic(dt: number): void {
    if (this.muted || !this.musicEnabled || this.musicMood === 'off') return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.musicTimer -= Math.min(dt, 0.2);
    if (this.musicTimer > 0) return;

    const ctx = this.ctx;
    const bus = this.ensureMusicBus(ctx);
    const targetGain = this.musicMood === 'interior' ? 0.068 : this.musicMood === 'danger' ? 0.09 : 0.085;
    bus.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.2);

    const bar = Math.floor(this.musicStep / 4) % 4;
    const beat = this.musicStep % 4;
    this.musicStep += 1;

    if (this.musicMood === 'title') {
      // Nostalgic isekai awakening: Dmaj7 -> Bm7 -> Gmaj7 -> A6
      const chords = [
        [293.66, 369.99, 440.0, 554.37],
        [246.94, 293.66, 369.99, 440.0],
        [196.0, 246.94, 293.66, 369.99],
        [220.0, 277.18, 329.63, 369.99],
      ];
      const mel = [739.99, 659.25, 587.33, 554.37, 659.25, 587.33, 493.88, 554.37];
      const ch = chords[bar];
      if (beat === 0) {
        this.playMusicNote(ctx, bus, ch[0] * 0.5, 3.6, 0.22, 'sine');
        this.playMusicNote(ctx, bus, ch[1], 3.2, 0.12, 'triangle', 0.08);
        this.playMusicNote(ctx, bus, ch[2], 3.0, 0.11, 'sine', 0.16);
      }
      if (beat === 1 || beat === 3) {
        this.playMusicNote(ctx, bus, ch[3], 1.7, 0.1, 'sine', 0.05);
      }
      if (beat === 0 || beat === 2) {
        const mf = mel[(bar * 2 + (beat === 2 ? 1 : 0)) % mel.length];
        this.playMusicNote(ctx, bus, mf, 1.85, 0.095, 'sine', 0.18);
      }
      this.musicTimer = 0.95;
      return;
    }

    if (this.musicMood === 'day') {
      // Warm peaceful exploration folk-lute: G -> Em -> C -> D
      const chords = [
        [196.0, 246.94, 293.66, 392.0],
        [164.81, 196.0, 246.94, 329.63],
        [130.81, 196.0, 246.94, 329.63],
        [146.83, 220.0, 293.66, 369.99],
      ];
      const arpPattern = [0, 2, 1, 3];
      const melody = [
        [587.33, 0, 659.25, 587.33],
        [493.88, 0, 587.33, 493.88],
        [523.25, 493.88, 440.0, 392.0],
        [440.0, 0, 587.33, 493.88],
      ];
      const ch = chords[bar];
      if (beat === 0) {
        this.playMusicNote(ctx, bus, ch[0], 2.5, 0.18, 'sine');
      }
      this.playMusicNote(ctx, bus, ch[arpPattern[beat]], 1.05, 0.095, 'triangle');
      const m = melody[bar][beat];
      if (m > 0 && (this.musicStep % 8 !== 3)) {
        this.playMusicNote(ctx, bus, m, 1.25, 0.085, 'sine', 0.06);
      }
      this.musicTimer = 0.68;
      return;
    }

    if (this.musicMood === 'night') {
      // Mysterious calm starlight celesta: Em9 -> Cmaj7 -> Am9 -> Bsus4
      const chords = [
        [164.81, 246.94, 293.66, 369.99],
        [130.81, 196.0, 246.94, 329.63],
        [110.0, 164.81, 246.94, 293.66],
        [123.47, 185.0, 246.94, 329.63],
      ];
      const ch = chords[bar];
      if (beat === 0) {
        this.playMusicNote(ctx, bus, ch[0], 3.8, 0.17, 'sine');
        this.playMusicNote(ctx, bus, ch[2], 3.2, 0.08, 'sine', 0.25);
      }
      if (beat === 2) {
        this.playMusicNote(ctx, bus, ch[3] * 2, 1.9, 0.06, 'sine', 0.04);
      } else if (beat === 3 && bar % 2 === 1) {
        this.playMusicNote(ctx, bus, ch[1] * 2, 1.5, 0.055, 'sine', 0.12);
      }
      this.musicTimer = 0.92;
      return;
    }

    if (this.musicMood === 'interior') {
      // Cozy hearth lullaby: Fmaj7 -> Dm7 -> Bbmaj7 -> C6
      const chords = [
        [174.61, 220.0, 261.63, 329.63],
        [146.83, 174.61, 220.0, 261.63],
        [116.54, 174.61, 220.0, 293.66],
        [130.81, 196.0, 220.0, 261.63],
      ];
      const ch = chords[bar];
      if (beat === 0) {
        this.playMusicNote(ctx, bus, ch[0], 3.1, 0.16, 'sine');
      }
      this.playMusicNote(ctx, bus, ch[1 + (beat % 3)], 1.25, 0.08, 'triangle', 0.04);
      this.musicTimer = 0.82;
      return;
    }

    // 'danger' — tense subtle pulse: Dm -> Bb -> Gm -> A
    const roots = [146.83, 116.54, 98.0, 110.0];
    const highs = [293.66, 233.08, 220.0, 277.18];
    const r = roots[bar];
    const h = highs[bar];
    this.playMusicNote(ctx, bus, beat % 2 === 0 ? r * 0.5 : r, 0.36, beat % 2 === 0 ? 0.24 : 0.12, 'triangle');
    if (beat === 0 || beat === 3) {
      this.playMusicNote(ctx, bus, h, 0.44, 0.1, 'sine', 0.02);
    }
    this.musicTimer = 0.4;
  }

  public playChop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165 + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(58, t + 0.09);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);

    const crack = ctx.createOscillator();
    const cGain = ctx.createGain();
    crack.type = 'square';
    crack.frequency.setValueAtTime(420, t);
    crack.frequency.exponentialRampToValueAtTime(190, t + 0.03);
    cGain.gain.setValueAtTime(0.05, t);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    crack.connect(cGain).connect(ctx.destination);
    crack.start(t);
    crack.stop(t + 0.04);
  }

  public playMine(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    const base = 780 + Math.random() * 160;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 0.55, t + 0.08);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playForage(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.075);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [280, 420, 220].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const st = t + i * 0.04;
      osc.frequency.setValueAtTime(freq, st);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, st + 0.06);
      gain.gain.setValueAtTime(0.07, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.09);
    });
  }

  public playSlash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.09);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playHit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(68, t + 0.1);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  public playSwing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 0.085);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  public playDodge(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.11);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playPickup(rare = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = rare ? [659, 880, 1175] : [523, 698];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = t + idx * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(rare ? 0.1 : 0.07, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [988, 1319].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const st = t + idx * 0.06;
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.08, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.2);
    });
  }

  public playFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523, 659, 784, 1047].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.075;
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.11, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.3);
    });
  }

  public playBreak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playStep(surface: 'grass' | 'sand' | 'wood' | 'stone'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = surface === 'wood' ? 'triangle' : 'sine';
    const f =
      surface === 'wood' ? 140 : surface === 'stone' ? 230 : surface === 'sand' ? 170 : 110;
    osc.frequency.setValueAtTime(f + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.04);
    gain.gain.setValueAtTime(0.022, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playCraft(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [392, 494, 587, 784].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.055;
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.1, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.21);
    });
  }

  public playEat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [280, 360].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const st = t + idx * 0.09;
      osc.frequency.setValueAtTime(freq, st);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, st + 0.06);
      gain.gain.setValueAtTime(0.08, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.09);
    });
  }

  public playRest(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [262, 330, 392, 523].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const st = t + idx * 0.11;
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.075, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.46);
    });
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.035);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.045);
  }

  public playFireCrackle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190 + Math.random() * 280, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.025);
    gain.gain.setValueAtTime(0.014, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.032);
  }

  public playGate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.linearRampToValueAtTime(210, t + 0.11);
    osc.frequency.linearRampToValueAtTime(130, t + 0.2);
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.23);
  }

  public playStormThunder(force = false): void {
    if (this.muted || this.weatherPaused || this.weatherLowFx) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Cooldown & voice limit to avoid clipping or thunder spam
    if (!force && (t - this.lastThunderTimeSec < 5.5 || this.activeThunderVoices >= 2)) return;
    if (this.activeThunderVoices >= 2) return;
    this.lastThunderTimeSec = t;
    this.activeThunderVoices++;
    this.ensureNoiseBuffers(ctx);

    const indoor = this.weatherIndoor;
    const duration = 1.65 + Math.random() * 0.9;
    const outGain = ctx.createGain();
    const peak = indoor ? 0.14 : 0.24;
    outGain.gain.setValueAtTime(0.0001, t);
    outGain.gain.linearRampToValueAtTime(peak, t + 0.08 + Math.random() * 0.12);
    outGain.gain.exponentialRampToValueAtTime(peak * 0.42, t + duration * 0.48);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(indoor ? 160 : 320, t);
    lpf.frequency.exponentialRampToValueAtTime(indoor ? 65 : 95, t + duration);

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.brownNoiseBuffer;
    noiseSrc.loop = true;
    noiseSrc.connect(lpf).connect(outGain).connect(ctx.destination);
    noiseSrc.start(t, Math.random() * 1.5);
    noiseSrc.stop(t + duration + 0.08);

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(64, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 1.05);
    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.linearRampToValueAtTime(indoor ? 0.045 : 0.075, t + 0.09);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    sub.connect(subGain).connect(ctx.destination);
    sub.start(t);
    sub.stop(t + 1.2);

    noiseSrc.onended = () => {
      this.activeThunderVoices = Math.max(0, this.activeThunderVoices - 1);
    };
  }

  public playThunder(): void {
    this.playStormThunder(true);
  }

  public playDive(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.25);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playStalkerWhisper(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.linearRampToValueAtTime(58, t + 0.65);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.05, t + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.75);
  }

  public playStalkerAlert(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140 - i * 30, t + i * 0.14);
      osc.frequency.exponentialRampToValueAtTime(48, t + i * 0.14 + 0.18);
      gain.gain.setValueAtTime(0.055, t + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.14);
      osc.stop(t + i * 0.14 + 0.22);
    }
  }

  public playAchievement(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.08);
      gain.gain.setValueAtTime(0.06, t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.3);
    });
  }

  public playLevelUp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [440, 554, 659, 880];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t + idx * 0.07);
      gain.gain.setValueAtTime(0.032, t + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.26);
    });
  }

  public playBossRoar(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.7);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.78);
  }

  public playBuildHammer(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.06);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playWarningBell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const st = t + i * 0.28;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(520, st);
      harm.frequency.setValueAtTime(1040, st);
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(0.11, st + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.42);
      osc.connect(gain);
      harm.connect(gain);
      gain.connect(ctx.destination);
      osc.start(st);
      harm.start(st);
      osc.stop(st + 0.45);
      harm.stop(st + 0.45);
    }
  }

  public playBansheeWail(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, t);
    osc.frequency.exponentialRampToValueAtTime(290, t + 0.95);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.05);
  }

  public playPanicPulse(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const st = t + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(72 - i * 14, st);
      osc.frequency.exponentialRampToValueAtTime(36, st + 0.18);
      gain.gain.setValueAtTime(0.06, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.22);
    }
  }

  public playSummonGhost(lowFx = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freqs = lowFx ? [220, 440] : [196, 294, 392, 587];
    freqs.forEach((f, idx) => {
      const st = t + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.8, st);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, st + 0.34);
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(lowFx ? 0.045 : 0.07, st + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.38);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.4);
    });
  }

  public playGhostAttack(kind: 'soldier' | 'archer' | 'knight' | 'mage'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === 'mage') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.14);
      gain.gain.setValueAtTime(0.032, t);
    } else if (kind === 'archer') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.08);
      gain.gain.setValueAtTime(0.025, t);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'knight' ? 160 : 240, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.09);
      gain.gain.setValueAtTime(0.022, t);
    }
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playGhostDespawn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.25);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playSaveOk(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523, 659].forEach((f, idx) => {
      const st = t + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, st);
      gain.gain.setValueAtTime(0.04, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.15);
    });
  }

  public playSaveError(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.linearRampToValueAtTime(135, t + 0.22);
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playCancel(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.08);
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playSpiritPortal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [262, 330, 392, 523].forEach((f, idx) => {
      const st = t + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, st);
      osc.frequency.exponentialRampToValueAtTime(f * 1.18, st + 0.42);
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(0.055, st + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.48);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.5);
    });
  }

  public playKuntilanakChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(610, t + 0.48);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.042, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.54);
  }

  public playSpiritBossRoar(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.65);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.08, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.72);
  }

  public playSpiritHarvest(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [587, 784].forEach((f, idx) => {
      const st = t + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, st);
      gain.gain.setValueAtTime(0.04, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.18);
    });
  }
}

export const sound = new SoundEngine();
