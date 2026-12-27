export type CinderFinalCue =
  | "focus"
  | "confirm"
  | "back"
  | "tab"
  | "modalOpen"
  | "modalClose"
  | "launch"
  | "toast";

export interface CinderFinalNoiseBuffers {
  white: AudioBuffer;
  pink: AudioBuffer;
  microClick: AudioBuffer;
}

export interface CinderFinalPlayOptions {
  rapidGainMult?: number;
  rapidDecayMult?: number;
  rapidCutoffMult?: number;
  rapidPitchSemi?: number;
  deckSafeBack?: boolean;
}

export interface EmberGraph {
  dryBus: GainNode;
  wetSend: GainNode;
  masterGain: GainNode;
  noises: CinderFinalNoiseBuffers;
}

interface CueSculpt {
  pitch: number;
  length: number;
  warmth: number;
  click: number;
  body: number;
  air: number;
  gainDb: number;
}

interface CueContext {
  ctx: AudioContext;
  dryBus: GainNode;
  wetSend: GainNode;
  noises: CinderFinalNoiseBuffers;
  t0: number;
  pitchRatio: number;
  lenScale: number;
  warmthCutoffMult: number;
  clickScale: number;
  bodyScale: number;
  wetScale: number;
  cueGain: number;
  route: (node: AudioNode, pan?: number, wet?: number) => () => void;
}

interface ToneOpts {
  freq: number;
  endFreq?: number;
  type?: OscillatorType;
  attack?: number;
  decay?: number;
  gain?: number;
  lp?: number;
  q?: number;
  glideTime?: number;
  pan?: number;
  wet?: number;
}

interface NoiseOpts {
  color?: "white" | "pink" | "microClick";
  filterType?: BiquadFilterType;
  freq?: number;
  endFreq?: number;
  q?: number;
  attack?: number;
  decay?: number;
  gain?: number;
  pan?: number;
  wet?: number;
  isBody?: boolean;
}

const NEUTRAL_SCULPT: CueSculpt = {
  pitch: 0,
  length: 1,
  warmth: 0,
  click: 0,
  body: 0,
  air: 0,
  gainDb: 0,
};

const FOCUS_BAKED_SCULPT: CueSculpt = {
  pitch: -7,
  length: 1.45,
  warmth: 0.6,
  click: 0,
  body: 0,
  air: 0,
  gainDb: 0,
};

const TOAST_BAKED_SCULPT: CueSculpt = {
  pitch: 0,
  length: 1.6,
  warmth: 0.85,
  click: 0,
  body: 0.6,
  air: 0,
  gainDb: -3,
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

function semiToRatio(semi: number): number {
  return Math.pow(2, semi / 12);
}

function seededNoise(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCinderFinalNoiseBuffers(ctx: AudioContext): CinderFinalNoiseBuffers {
  const sr = ctx.sampleRate || 48000;
  const rng = seededNoise(133742);

  const whiteLen = Math.floor(sr * 1.2);
  const white = ctx.createBuffer(1, whiteLen, sr);
  const wd = white.getChannelData(0);
  for (let i = 0; i < whiteLen; i++) {
    wd[i] = rng() * 2 - 1;
  }

  const pink = ctx.createBuffer(1, whiteLen, sr);
  const pd = pink.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let j = 0; j < whiteLen; j++) {
    const w = rng() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    pd[j] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.14;
    b6 = w * 0.115926;
  }

  const clickLen = Math.max(64, Math.floor(sr * 0.014));
  const microClick = ctx.createBuffer(1, clickLen, sr);
  const cd = microClick.getChannelData(0);
  for (let k = 0; k < clickLen; k++) {
    const p = k / clickLen;
    const env = Math.sin(Math.min(1, p * 4.5) * Math.PI * 0.5) * Math.pow(1 - p, 3.2);
    cd[k] = (rng() * 2 - 1) * env;
  }

  return { white, pink, microClick };
}

export function createCinderFinalRoomIR(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate || 48000;
  const dur = 0.34;
  const len = Math.floor(sr * dur);
  const ir = ctx.createBuffer(2, len, sr);
  const earlyMs = [9, 17, 24, 33, 46];
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    const rng = seededNoise(9001 + ch * 7919);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const attack = Math.min(1, t / 0.012);
      const decay = Math.pow(1 - i / len, 2.75);
      const raw = (rng() * 2 - 1) * attack * decay * 0.36;
      lp = lp * 0.68 + raw * 0.32;
      data[i] = lp;
    }
    for (let e = 0; e < earlyMs.length; e++) {
      const offset = Math.floor(((earlyMs[e] + ch * 2.5) / 1000) * sr);
      if (offset < len) {
        const amp = (0.34 - e * 0.05) * (e % 2 === 0 ? 1 : -0.75);
        data[offset] += amp;
        if (offset + 1 < len) data[offset + 1] += amp * 0.45;
      }
    }
  }
  return ir;
}

function makeSoftClipCurve(): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * 1.15) / Math.tanh(1.15);
  }
  return curve;
}

export function createEmberGraph(ctx: AudioContext, initialVolume: number): EmberGraph {
  const dryBus = ctx.createGain();
  dryBus.gain.value = 0.92;

  const wetSend = ctx.createGain();
  wetSend.gain.value = 1.0;

  const convolver = ctx.createConvolver();
  convolver.buffer = createCinderFinalRoomIR(ctx);

  const wetLp = ctx.createBiquadFilter();
  wetLp.type = "lowpass";
  wetLp.frequency.value = 3400;
  wetLp.Q.value = 0.6;

  const wetBus = ctx.createGain();
  wetBus.gain.value = 0.34;

  const sumBus = ctx.createGain();
  sumBus.gain.value = 1.0;

  const eqHp = ctx.createBiquadFilter();
  eqHp.type = "highpass";
  eqHp.frequency.value = 22;
  eqHp.Q.value = 0.65;

  const eqLp = ctx.createBiquadFilter();
  eqLp.type = "lowpass";
  eqLp.frequency.value = 14500;
  eqLp.Q.value = 0.6;

  const masterGain = ctx.createGain();
  masterGain.gain.value = clamp(initialVolume, 0, 1);

  const shaper = ctx.createWaveShaper();
  shaper.curve = makeSoftClipCurve();
  shaper.oversample = "none";

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.knee.value = 18;
  comp.ratio.value = 3.2;
  comp.attack.value = 0.004;
  comp.release.value = 0.14;

  dryBus.connect(sumBus);
  wetSend.connect(convolver);
  convolver.connect(wetLp);
  wetLp.connect(wetBus);
  wetBus.connect(sumBus);

  sumBus.connect(eqHp);
  eqHp.connect(eqLp);
  eqLp.connect(masterGain);
  masterGain.connect(shaper);
  shaper.connect(comp);
  comp.connect(ctx.destination);

  const noises = createCinderFinalNoiseBuffers(ctx);
  return { dryBus, wetSend, masterGain, noises };
}

function makeCueContext(
  ctx: AudioContext,
  dryBus: GainNode,
  wetSend: GainNode,
  noises: CinderFinalNoiseBuffers,
  startTime: number,
  sculpt: CueSculpt,
  opts?: CinderFinalPlayOptions
): CueContext {
  const rapidGain = opts?.rapidGainMult ?? 1;
  const rapidDecay = opts?.rapidDecayMult ?? 1;
  const rapidCutoff = opts?.rapidCutoffMult ?? 1;
  const rapidPitch = opts?.rapidPitchSemi ?? 0;

  const pitchRatio = semiToRatio(sculpt.pitch + rapidPitch);
  const lenScale = sculpt.length * rapidDecay;
  const warmthCutoffMult = Math.pow(2, -sculpt.warmth * 0.88) * rapidCutoff;
  const clickScale = clamp(1 + sculpt.click * 0.9, 0.08, 2.2);
  const bodyScale = clamp(1 + sculpt.body * 0.72, 0.12, 2.1);
  const wetScale = clamp(1 + sculpt.air * 0.95, 0.05, 2.4);
  const cueGain = dbToGain(sculpt.gainDb) * rapidGain;

  const route = (node: AudioNode, pan = 0, wet = 0.16): (() => void) => {
    let target: AudioNode = node;
    let panner: StereoPannerNode | null = null;
    if (typeof ctx.createStereoPanner === "function" && Math.abs(pan) > 0.001) {
      panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      node.connect(panner);
      target = panner;
    }
    target.connect(dryBus);
    let send: GainNode | null = null;
    const wAmt = clamp(wet * wetScale, 0, 1.35);
    if (wAmt > 0.005) {
      send = ctx.createGain();
      send.gain.value = wAmt;
      target.connect(send);
      send.connect(wetSend);
    }
    return () => {
      try {
        if (send) {
          target.disconnect(send);
          send.disconnect();
        }
      } catch {
        // already disconnected
      }
      try {
        target.disconnect(dryBus);
      } catch {
        // already disconnected
      }
      try {
        if (panner) {
          node.disconnect(panner);
          panner.disconnect();
        }
      } catch {
        // already disconnected
      }
    };
  };

  return {
    ctx,
    dryBus,
    wetSend,
    noises,
    t0: startTime,
    pitchRatio,
    lenScale,
    warmthCutoffMult,
    clickScale,
    bodyScale,
    wetScale,
    cueGain,
    route,
  };
}

function playTone(c: CueContext, offset: number, opts: ToneOpts): void {
  const t = c.t0 + offset;
  const freq = clamp(opts.freq * c.pitchRatio, 32, 12000);
  const endFreq = opts.endFreq ? clamp(opts.endFreq * c.pitchRatio, 28, 12000) : null;
  const attack = Math.max(0.001, (opts.attack ?? 0.004) * (0.65 + 0.35 * c.lenScale));
  const decay = Math.max(0.014, (opts.decay ?? 0.12) * c.lenScale);
  const gainVal = (opts.gain ?? 0.2) * c.bodyScale * c.cueGain;
  if (gainVal < 0.0005) return;

  const osc = c.ctx.createOscillator();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq && Math.abs(endFreq - freq) > 0.5) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(24, endFreq),
      t + Math.min(decay, opts.glideTime ?? decay * 0.85)
    );
  }

  const env = c.ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(gainVal, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);

  const filt = c.ctx.createBiquadFilter();
  filt.type = "lowpass";
  filt.frequency.setValueAtTime(clamp((opts.lp ?? 6200) * c.warmthCutoffMult, 280, 14000), t);
  filt.Q.value = opts.q ?? 0.6;

  osc.connect(filt);
  filt.connect(env);
  const cleanupRoute = c.route(env, opts.pan ?? 0, opts.wet ?? 0.16);

  osc.onended = () => {
    try { osc.disconnect(); } catch { /* noop */ }
    try { filt.disconnect(); } catch { /* noop */ }
    try { env.disconnect(); } catch { /* noop */ }
    cleanupRoute();
  };
  osc.start(t);
  osc.stop(t + attack + decay + 0.03);
}

function playNoise(c: CueContext, offset: number, opts: NoiseOpts): void {
  const t = c.t0 + offset;
  const color = opts.color ?? "pink";
  const buf = c.noises[color];
  const attack = Math.max(0.001, (opts.attack ?? 0.002) * (0.65 + 0.35 * c.lenScale));
  const decay = Math.max(0.009, (opts.decay ?? 0.04) * c.lenScale);
  const scaleRole = opts.isBody ? c.bodyScale : c.clickScale;
  const gainVal = (opts.gain ?? 0.12) * scaleRole * c.cueGain;
  if (gainVal < 0.0005) return;

  const src = c.ctx.createBufferSource();
  src.buffer = buf;
  if (color !== "microClick") {
    src.loop = true;
  }

  const filt = c.ctx.createBiquadFilter();
  filt.type = opts.filterType ?? "bandpass";
  const fStart = clamp((opts.freq ?? 1800) * c.warmthCutoffMult * (0.85 + 0.15 * c.pitchRatio), 140, 11000);
  filt.frequency.setValueAtTime(fStart, t);
  if (opts.endFreq) {
    const fEnd = clamp(opts.endFreq * c.warmthCutoffMult * (0.85 + 0.15 * c.pitchRatio), 120, 11000);
    filt.frequency.exponentialRampToValueAtTime(Math.max(100, fEnd), t + attack + decay);
  }
  filt.Q.value = opts.q ?? 1.4;

  const env = c.ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(gainVal, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);

  src.connect(filt);
  filt.connect(env);
  const cleanupRoute = c.route(env, opts.pan ?? 0, opts.wet ?? 0.1);

  src.onended = () => {
    try { src.disconnect(); } catch { /* noop */ }
    try { filt.disconnect(); } catch { /* noop */ }
    try { env.disconnect(); } catch { /* noop */ }
    cleanupRoute();
  };
  src.start(t);
  const stopDur =
    color === "microClick" ? Math.min(buf.duration, attack + decay + 0.02) : attack + decay + 0.03;
  src.stop(t + stopDur);
}

export function playCinderFinalCue(
  ctx: AudioContext,
  dryBus: GainNode,
  wetSend: GainNode,
  noises: CinderFinalNoiseBuffers,
  cue: CinderFinalCue,
  opts?: CinderFinalPlayOptions
): void {
  const startTime = ctx.currentTime + 0.002;

  if (cue === "focus") {
    const c = makeCueContext(ctx, dryBus, wetSend, noises, startTime, FOCUS_BAKED_SCULPT, opts);
    playNoise(c, 0, {
      color: "pink",
      filterType: "bandpass",
      freq: 760,
      endFreq: 500,
      q: 1.1,
      attack: 0.002,
      decay: 0.014,
      gain: 0.032,
      wet: 0.12,
    });
    playTone(c, 0, {
      freq: 415.0,
      endFreq: 396.0,
      type: "sine",
      attack: 0.002,
      decay: 0.032,
      gain: 0.165,
      lp: 1550,
      glideTime: 0.022,
      wet: 0.14,
    });
    playTone(c, 0, {
      freq: 207.5,
      type: "sine",
      attack: 0.002,
      decay: 0.026,
      gain: 0.055,
      lp: 740,
      wet: 0.1,
    });
    return;
  }

  if (cue === "confirm" || cue === "modalOpen") {
    const c = makeCueContext(ctx, dryBus, wetSend, noises, startTime, NEUTRAL_SCULPT, opts);
    playTone(c, 0, {
      freq: 82.41,
      endFreq: 123.47,
      type: "sine",
      attack: 0.03,
      decay: 0.34,
      gain: 0.3,
      lp: 440,
      wet: 0.3,
    });
    playTone(c, 0.05, {
      freq: 246.94,
      type: "sine",
      attack: 0.022,
      decay: 0.34,
      gain: 0.11,
      lp: 960,
      wet: 0.36,
    });
    return;
  }

  if (cue === "back" || cue === "modalClose") {
    const c = makeCueContext(ctx, dryBus, wetSend, noises, startTime, NEUTRAL_SCULPT, opts);
    playTone(c, 0, {
      freq: 146.83,
      endFreq: 76.0,
      type: "sine",
      attack: 0.012,
      decay: 0.24,
      gain: 0.28,
      lp: 460,
      wet: 0.24,
    });
    if (opts?.deckSafeBack) {
      playTone(c, 0, {
        freq: 293.66,
        endFreq: 152.0,
        type: "triangle",
        attack: 0.01,
        decay: 0.17,
        gain: 0.08,
        lp: 580,
        glideTime: 0.12,
        wet: 0.22,
      });
    }
    return;
  }

  if (cue === "tab") {
    const c = makeCueContext(ctx, dryBus, wetSend, noises, startTime, NEUTRAL_SCULPT, opts);
    playNoise(c, 0, {
      color: "pink",
      filterType: "bandpass",
      freq: 320,
      endFreq: 960,
      q: 0.95,
      attack: 0.028,
      decay: 0.11,
      gain: 0.16,
      pan: -0.15,
      wet: 0.24,
    });
    playTone(c, 0.01, {
      freq: 146.83,
      endFreq: 220.0,
      type: "sine",
      attack: 0.014,
      decay: 0.16,
      gain: 0.17,
      lp: 720,
      glideTime: 0.1,
      pan: 0.1,
      wet: 0.26,
    });
    return;
  }

  if (cue === "launch") {
    const c = makeCueContext(ctx, dryBus, wetSend, noises, startTime, NEUTRAL_SCULPT, opts);
    playTone(c, 0, { freq: 110.0, type: "sine", attack: 0.04, decay: 0.28, gain: 0.15, lp: 760, wet: 0.34 });
    playTone(c, 0, { freq: 164.81, type: "triangle", attack: 0.04, decay: 0.28, gain: 0.1, lp: 760, wet: 0.34 });
    playTone(c, 0, { freq: 246.94, type: "sine", attack: 0.04, decay: 0.28, gain: 0.08, lp: 760, wet: 0.34 });
    playNoise(c, 0.12, {
      color: "pink",
      filterType: "bandpass",
      freq: 280,
      endFreq: 1300,
      q: 0.85,
      attack: 0.08,
      decay: 0.38,
      gain: 0.11,
      wet: 0.36,
    });
    playTone(c, 0.165, { freq: 82.41, type: "sine", attack: 0.03, decay: 0.72, gain: 0.22, lp: 380, wet: 0.32 });
    playTone(c, 0.165, { freq: 146.83, type: "triangle", attack: 0.03, decay: 0.72, gain: 0.14, lp: 780, wet: 0.36 });
    playTone(c, 0.17, { freq: 220.0, type: "sine", attack: 0.03, decay: 0.72, gain: 0.13, lp: 1200, pan: -0.14, wet: 0.4 });
    playTone(c, 0.18, { freq: 293.66, type: "sine", attack: 0.03, decay: 0.72, gain: 0.115, lp: 1500, pan: 0.14, wet: 0.42 });
    playTone(c, 0.195, { freq: 440.0, type: "sine", attack: 0.035, decay: 0.74, gain: 0.08, lp: 1750, pan: 0, wet: 0.44 });
    return;
  }

  if (cue === "toast") {
    const c = makeCueContext(ctx, dryBus, wetSend, noises, startTime, TOAST_BAKED_SCULPT, opts);
    playTone(c, 0, {
      freq: 640.5,
      type: "sine",
      attack: 0.002,
      decay: 0.092,
      gain: 0.15,
      lp: 2250,
      pan: -0.08,
      wet: 0.22,
    });
    playTone(c, 0.098, {
      freq: 427.5,
      type: "sine",
      attack: 0.002,
      decay: 0.125,
      gain: 0.135,
      lp: 1800,
      pan: 0.08,
      wet: 0.28,
    });
    playTone(c, 0.22, {
      freq: 427.5,
      type: "sine",
      attack: 0.008,
      decay: 0.19,
      gain: 0.042,
      lp: 1500,
      pan: -0.14,
      wet: 0.48,
    });
    playTone(c, 0.34, {
      freq: 640.5,
      type: "sine",
      attack: 0.02,
      decay: 0.22,
      gain: 0.018,
      lp: 1650,
      pan: 0.14,
      wet: 0.52,
    });
  }
}
