// Procedural Web Audio API Cosmic & Planetary Sound Engine
// Combines deep-space ambience, convolution reverb, and planet-specific
// NASA-inspired sonification & artistic soundscapes.

const PLANET_PROFILES = {
  sun: {
    label: 'The Sun — Solar Plasma & Flare Resonance',
    baseFreq: 48,
    chord: [1, 1.5, 2.02],
    oscType: 'sawtooth',
    filterFreq: 190,
    noiseType: 'brown',
    noiseFilterFreq: 140,
    noiseQ: 1.8,
    noiseGain: 0.34,
    lfoRate: 0.18,
    lfoDepth: 85,
    shimmer: false,
    radioSweep: false,
    crackle: 0.16,
  },
  mercury: {
    label: 'Mercury — Metallic Regolith & Exosphere',
    baseFreq: 146.83, // D3
    chord: [1, 1.618, 2.41], // Subtle metallic/inharmonic partials
    oscType: 'sine',
    filterFreq: 680,
    noiseType: 'pink',
    noiseFilterFreq: 1400,
    noiseQ: 3.5,
    noiseGain: 0.08,
    lfoRate: 0.25,
    lfoDepth: 120,
    shimmer: true,
    radioSweep: false,
    crackle: 0,
  },
  venus: {
    label: 'Venus — Dense Sulfuric Wind & Pressure Drone',
    baseFreq: 65.41, // C2
    chord: [1, 1.498, 2.01],
    oscType: 'triangle',
    filterFreq: 240,
    noiseType: 'brown',
    noiseFilterFreq: 310,
    noiseQ: 2.2,
    noiseGain: 0.28,
    lfoRate: 0.12,
    lfoDepth: 110,
    shimmer: false,
    radioSweep: false,
    crackle: 0,
  },
  earth: {
    label: 'Earth — Peaceful Magnetosphere & Breeze',
    baseFreq: 130.81, // C3
    chord: [1, 1.25, 1.5, 1.875], // Warm Cmaj7
    oscType: 'sine',
    filterFreq: 520,
    noiseType: 'pink',
    noiseFilterFreq: 480,
    noiseQ: 0.9,
    noiseGain: 0.12,
    lfoRate: 0.09,
    lfoDepth: 95,
    shimmer: true,
    radioSweep: false,
    crackle: 0,
  },
  mars: {
    label: 'Mars — Arid Martian Dust & Wind',
    baseFreq: 73.42, // D2
    chord: [1, 1.5, 2.25],
    oscType: 'triangle',
    filterFreq: 320,
    noiseType: 'pink',
    noiseFilterFreq: 560,
    noiseQ: 4.2,
    noiseGain: 0.22,
    lfoRate: 0.22,
    lfoDepth: 220,
    shimmer: false,
    radioSweep: false,
    crackle: 0,
  },
  'asteroid-belt': {
    label: 'Asteroid Belt — Deep Void & Drifting Dust',
    baseFreq: 61.74, // B1
    chord: [1, 1.414, 2.0],
    oscType: 'sine',
    filterFreq: 280,
    noiseType: 'pink',
    noiseFilterFreq: 900,
    noiseQ: 2.5,
    noiseGain: 0.07,
    lfoRate: 0.15,
    lfoDepth: 90,
    shimmer: false,
    radioSweep: false,
    crackle: 0.06,
  },
  jupiter: {
    label: 'Jupiter — Great Red Spot & Radio Emissions',
    baseFreq: 43.65, // F1
    chord: [1, 1.5, 2.0, 2.98],
    oscType: 'sawtooth',
    filterFreq: 165,
    noiseType: 'brown',
    noiseFilterFreq: 190,
    noiseQ: 2.8,
    noiseGain: 0.32,
    lfoRate: 0.32,
    lfoDepth: 95,
    shimmer: false,
    radioSweep: true,
    crackle: 0.05,
  },
  saturn: {
    label: 'Saturn — Resonant Rings & Cassini SKR',
    baseFreq: 58.27, // A#1
    chord: [1, 1.5, 2.0, 3.01],
    oscType: 'sine',
    filterFreq: 420,
    noiseType: 'pink',
    noiseFilterFreq: 1150,
    noiseQ: 5.5,
    noiseGain: 0.11,
    lfoRate: 0.14,
    lfoDepth: 180,
    shimmer: true,
    radioSweep: true,
    crackle: 0,
  },
  uranus: {
    label: 'Uranus — Cold Ice-Giant Horizon',
    baseFreq: 98.0, // G2
    chord: [1, 1.333, 2.0],
    oscType: 'sine',
    filterFreq: 460,
    noiseType: 'pink',
    noiseFilterFreq: 820,
    noiseQ: 1.6,
    noiseGain: 0.14,
    lfoRate: 0.1,
    lfoDepth: 140,
    shimmer: true,
    radioSweep: false,
    crackle: 0,
  },
  neptune: {
    label: 'Neptune — Deep Azure Supersonic Winds',
    baseFreq: 51.91, // G#1
    chord: [1, 1.5, 2.33],
    oscType: 'triangle',
    filterFreq: 260,
    noiseType: 'brown',
    noiseFilterFreq: 420,
    noiseQ: 3.2,
    noiseGain: 0.26,
    lfoRate: 0.26,
    lfoDepth: 190,
    shimmer: false,
    radioSweep: true,
    crackle: 0,
  },
};

class SpaceAudioEngine {
  constructor() {
    this.ctx = null;
    this.isRunning = false;
    this.masterGain = null;
    this.ambientGain = null;
    this.planetGain = null;
    this.reverbNode = null;

    this.masterVolume = 0.75;
    this.ambientVolume = 0.7;
    this.planetVolume = 0.8;

    this.currentBodyId = 'intro';
    this.planetVoice = null;
    this.pulseTimer = null;
    this.sweepTimer = null;
    this.ambientNodes = [];
  }

  _createImpulseResponse(ctx, duration = 4.2, decay = 2.6) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  _createNoiseBuffer(ctx, type = 'pink', seconds = 4) {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
        out[i] *= 3.2;
      }
    } else {
      // Pink noise (Paul Kellet's refined method)
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  _initGraph() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this._createImpulseResponse(ctx, 4.2, 2.5);

    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.42;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.72;

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = this.ambientVolume * 0.45;

    this.planetGain = ctx.createGain();
    this.planetGain.gain.value = this.planetVolume * 0.45;

    // Route ambient + planet buses -> dry + reverb -> master -> destination
    this.ambientGain.connect(dryGain);
    this.ambientGain.connect(this.reverbNode);
    this.planetGain.connect(dryGain);
    this.planetGain.connect(this.reverbNode);

    this.reverbNode.connect(reverbWet);
    dryGain.connect(this.masterGain);
    reverbWet.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this._buildDeepSpaceAmbience();
  }

  _buildDeepSpaceAmbience() {
    const ctx = this.ctx;
    const ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'lowpass';
    ambFilter.frequency.value = 185;
    ambFilter.Q.value = 1.2;
    ambFilter.connect(this.ambientGain);

    // Slow cosmic filter LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.055;
    lfoGain.gain.value = 70;
    lfo.connect(lfoGain);
    lfoGain.connect(ambFilter.frequency);
    lfo.start();

    // Sub-bass cosmic drone triad (D1, A1, E2)
    const freqs = [36.71, 55.0, 82.41];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 4;
      g.gain.value = idx === 0 ? 0.24 : 0.14;
      osc.connect(g);
      g.connect(ambFilter);
      osc.start();
      this.ambientNodes.push(osc, g);
    });

    // Subtle cosmic air texture
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this._createNoiseBuffer(ctx, 'pink', 5);
    noiseSrc.loop = true;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.value = 260;
    nFilter.Q.value = 0.8;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.08;
    noiseSrc.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.ambientGain);
    noiseSrc.start();
    this.ambientNodes.push(noiseSrc, nFilter, nGain, lfo, lfoGain, ambFilter);

    // Occasional distant celestial pulse
    this.pulseTimer = setInterval(() => {
      if (!this.isRunning || !this.ctx || this.ctx.state !== 'running') return;
      if (Math.random() > 0.55) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const notes = [220, 293.66, 329.63, 440, 523.25];
      osc.type = 'sine';
      osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.035, now + 1.4);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);
      osc.connect(g);
      g.connect(this.reverbNode);
      osc.start(now);
      osc.stop(now + 5.4);
    }, 4500);
  }

  _stopPlanetVoice(fadeSec = 0.8) {
    if (!this.planetVoice || !this.ctx) return;
    const voice = this.planetVoice;
    this.planetVoice = null;
    const now = this.ctx.currentTime;
    try {
      voice.bus.gain.cancelScheduledValues(now);
      voice.bus.gain.setValueAtTime(Math.max(voice.bus.gain.value, 0.0001), now);
      voice.bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Ignore ramp errors
    }
    setTimeout(() => {
      voice.nodes.forEach((n) => {
        try {
          if (typeof n.stop === 'function') n.stop();
          n.disconnect();
        } catch {
          // Ignore already stopped
        }
      });
    }, (fadeSec + 0.15) * 1000);
  }

  _startPlanetVoice(bodyId) {
    const profile = PLANET_PROFILES[bodyId];
    if (!profile || !this.ctx) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.exponentialRampToValueAtTime(1.0, now + 1.1);
    bus.connect(this.planetGain);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = profile.filterFreq;
    filter.Q.value = 1.4;
    filter.connect(bus);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = profile.lfoRate;
    lfoGain.gain.value = profile.lfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const nodes = [bus, filter, lfo, lfoGain];

    // Harmonic / inharmonic planetary chord
    profile.chord.forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? profile.oscType : 'sine';
      osc.frequency.value = profile.baseFreq * mult;
      osc.detune.value = (idx - 1) * 5;
      g.gain.value = idx === 0 ? 0.22 : 0.11;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      nodes.push(osc, g);
    });

    // Atmospheric wind / plasma noise
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this._createNoiseBuffer(ctx, profile.noiseType, 4);
    noiseSrc.loop = true;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.value = profile.noiseFilterFreq;
    nFilter.Q.value = profile.noiseQ;
    const nGain = ctx.createGain();
    nGain.gain.value = profile.noiseGain;
    noiseSrc.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(bus);
    noiseSrc.start();
    nodes.push(noiseSrc, nFilter, nGain);

    // Subtle shimmer for icy/atmospheric worlds
    if (profile.shimmer) {
      const shimOsc = ctx.createOscillator();
      const shimGain = ctx.createGain();
      shimOsc.type = 'sine';
      shimOsc.frequency.value = profile.baseFreq * 4.01;
      shimGain.gain.value = 0.035;
      shimOsc.connect(shimGain);
      shimGain.connect(this.reverbNode);
      shimOsc.start();
      nodes.push(shimOsc, shimGain);
    }

    this.planetVoice = { id: bodyId, bus, nodes };
  }

  _playTransitionSwell() {
    if (!this.isRunning || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(this.ctx, 'pink', 1.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(640, now + 0.7);
    filter.frequency.exponentialRampToValueAtTime(220, now + 1.4);
    filter.Q.value = 2.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.045 * this.planetVolume, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 1.45);
  }

  _startRadioSweepLoop() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
    this.sweepTimer = setInterval(() => {
      if (!this.isRunning || !this.ctx || this.ctx.state !== 'running') return;
      const profile = PLANET_PROFILES[this.currentBodyId];
      if (!profile?.radioSweep) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const startF = 280 + Math.random() * 480;
      const endF = startF * (Math.random() > 0.5 ? 1.6 : 0.55);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + 2.4);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.028 * this.planetVolume, now + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      osc.connect(g);
      g.connect(this.reverbNode);
      osc.start(now);
      osc.stop(now + 2.7);
    }, 3800);
  }

  async start() {
    this._initGraph();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.isRunning = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(Math.max(this.masterVolume, 0.0001), now + 0.9);

    if (PLANET_PROFILES[this.currentBodyId] && !this.planetVoice) {
      this._startPlanetVoice(this.currentBodyId);
    }
    this._startRadioSweepLoop();
  }

  stop() {
    if (!this.ctx || !this.isRunning) return;
    this.isRunning = false;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    this._stopPlanetVoice(0.45);
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
    setTimeout(() => {
      if (!this.isRunning && this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }, 550);
  }

  setBody(bodyId) {
    const next = bodyId || 'overview';
    if (next === this.currentBodyId) return;
    this.currentBodyId = next;

    if (!this.isRunning || !this.ctx) return;

    this._stopPlanetVoice(0.75);
    if (PLANET_PROFILES[next]) {
      this._playTransitionSwell();
      this._startPlanetVoice(next);
    }
  }

  setMasterVolume(val) {
    this.masterVolume = val;
    if (this.ctx && this.masterGain && this.isRunning) {
      this.masterGain.gain.setTargetAtTime(Math.max(val, 0.0001), this.ctx.currentTime, 0.08);
    }
  }

  setAmbientVolume(val) {
    this.ambientVolume = val;
    if (this.ctx && this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(val * 0.45, this.ctx.currentTime, 0.08);
    }
  }

  setPlanetVolume(val) {
    this.planetVolume = val;
    if (this.ctx && this.planetGain) {
      this.planetGain.gain.setTargetAtTime(val * 0.45, this.ctx.currentTime, 0.08);
    }
  }

  getActiveLabel() {
    return PLANET_PROFILES[this.currentBodyId]?.label || 'Deep Space — Cosmic Ambience';
  }
}

export const spaceAudio = new SpaceAudioEngine();
