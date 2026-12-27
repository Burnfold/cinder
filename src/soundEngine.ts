import { findModuleExport } from "@decky/ui";
import type { SoundPackId } from "./bladesTypes";
import {
  createEmberGraph,
  playCinderFinalCue,
  type CinderFinalPlayOptions,
  type EmberGraph,
} from "./emberPack";

export type SoundCue =
  | "focus"
  | "confirm"
  | "back"
  | "tab"
  | "modalOpen"
  | "modalClose"
  | "launch"
  | "toast";

export interface SoundConfig {
  pack: SoundPackId;
  sfxVol: number;
  ambId: string;
  ambUrl: string;
  ambVol: number;
  paused: boolean;
  ducked?: boolean;
  deckSafeBack?: boolean;
}

function makeGaplessLoopBuffer(ctx: AudioContext, decoded: AudioBuffer): AudioBuffer {
  const sr = decoded.sampleRate || 48000;
  const chCount = decoded.numberOfChannels || 1;
  const len = decoded.length;
  const scanCap = Math.min(Math.floor(sr * 0.15), Math.floor(len * 0.1));
  const thresh = 0.0008;

  const chData: Float32Array[] = [];
  for (let c = 0; c < chCount; c++) {
    chData.push(decoded.getChannelData(c));
  }

  let startIdx = 0;
  for (let i = 0; i < scanCap; i++) {
    let loud = false;
    for (let c = 0; c < chCount; c++) {
      if (Math.abs(chData[c][i]) > thresh) {
        loud = true;
        break;
      }
    }
    if (loud) {
      startIdx = i;
      break;
    }
  }

  let endIdx = len - 1;
  const backLimit = Math.max(startIdx + 1024, len - scanCap);
  for (let i = len - 1; i >= backLimit; i--) {
    let loud = false;
    for (let c = 0; c < chCount; c++) {
      if (Math.abs(chData[c][i]) > thresh) {
        loud = true;
        break;
      }
    }
    if (loud) {
      endIdx = i;
      break;
    }
  }

  const trimmedLen = Math.max(1024, endIdx - startIdx + 1);
  const xfade = Math.min(Math.floor(sr * 0.024), Math.floor(trimmedLen * 0.05));
  const outLen = Math.max(1024, trimmedLen - xfade);
  const out = ctx.createBuffer(chCount, outLen, sr);

  for (let c = 0; c < chCount; c++) {
    const src = chData[c];
    const dst = out.getChannelData(c);
    for (let i = 0; i < outLen; i++) {
      if (i < xfade) {
        const p = i / xfade;
        const wHead = Math.sin(0.5 * Math.PI * p);
        const wTail = Math.cos(0.5 * Math.PI * p);
        dst[i] = src[startIdx + i] * wHead + src[startIdx + outLen + i] * wTail;
      } else {
        dst[i] = src[startIdx + i];
      }
    }
  }
  return out;
}

class CinderSoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private theaterConv: ConvolverNode | null = null;
  private theaterWet: GainNode | null = null;
  private cozyConv: ConvolverNode | null = null;
  private cozyWet: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private emberGraph: EmberGraph | null = null;
  private ambGain: GainNode | null = null;
  private ambSource: AudioBufferSourceNode | null = null;
  private ambBufferUrl = "";
  private ambBuffer: AudioBuffer | null = null;
  private ambLoadSeq = 0;
  private ambFadeStopTimer: number | null = null;
  private resumeCheckTimer: number | null = null;

  private pack: SoundPackId = "ember";
  private sfxVol = 0.55;
  private ambUrl = "";
  private ambVol = 0.1;
  private paused = false;
  private ducked = false;
  private deckSafeBack = false;
  private focusStep = 0;

  private audioEl: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private activeSrc = "";
  private lastPlayTs = new Map<string, number>();
  private lastAnyCue: { kind: SoundCue; ts: number } | null = null;
  private lastEmberFocusAt = 0;
  private emberRapidStreak = 0;
  private emberRapidResetTimer: number | null = null;
  private steamHookActive = false;
  private restoreSteamHook: (() => void) | null = null;

  public isSteamHookActive(): boolean {
    return this.steamHookActive;
  }

  private mapSteamAudioUrl(rawUrl: string): SoundCue | null {
    const u = String(rawUrl || "").toLowerCase();
    if (!u) return null;
    if (
      u.includes("deck_ui_navigation") ||
      u.includes("deck_ui_tile_scroll") ||
      u.includes("deck_ui_misc_10") ||
      u.includes("deck_ui_misc_01") ||
      u.includes("deck_ui_misc_08") ||
      u.includes("deck_ui_typing")
    ) {
      return "focus";
    }
    if (
      u.includes("deck_ui_default_activation") ||
      u.includes("deck_ui_into_game_detail") ||
      u.includes("confirmation_positive") ||
      u.includes("deck_ui_switch_toggle_on") ||
      u.includes("deck_ui_slider_up")
    ) {
      return "confirm";
    }
    if (
      u.includes("deck_ui_out_of_game_detail") ||
      u.includes("deck_ui_hide_modal") ||
      u.includes("confirmation_negative") ||
      u.includes("deck_ui_switch_toggle_off") ||
      u.includes("deck_ui_slider_down") ||
      u.includes("bumper_end") ||
      u.includes("deck_ui_bumper_end")
    ) {
      return "back";
    }
    if (u.includes("deck_ui_tab_transition") || u.includes("deck_ui_side_menu_fly_in")) {
      return "tab";
    }
    if (u.includes("deck_ui_show_modal")) {
      return "modalOpen";
    }
    if (u.includes("deck_ui_side_menu_fly_out")) {
      return "modalClose";
    }
    if (u.includes("deck_ui_launch_game")) {
      return "launch";
    }
    if (u.includes("deck_ui_toast") || u.includes("deck_ui_message_toast")) {
      return "toast";
    }
    return null;
  }

  private syncSteamAudioHook(enable: boolean) {
    if (!enable) {
      if (this.restoreSteamHook) {
        try {
          this.restoreSteamHook();
        } catch (err) {
          console.warn("[Cinder:Audio] Error restoring Steam PlayAudioURL:", err);
        }
        this.restoreSteamHook = null;
      }
      this.steamHookActive = false;
      return;
    }

    if (this.steamHookActive) return;

    try {
      const audioParent = findModuleExport(
        (e: any) => Boolean(e && typeof e === "object" && e.GamepadUIAudio?.m_AudioPlaybackManager)
      );
      const mgr =
        audioParent?.GamepadUIAudio?.m_AudioPlaybackManager ||
        findModuleExport(
          (e: any) => Boolean(e && typeof e === "object" && e.m_AudioPlaybackManager?.PlayAudioURL)
        )?.m_AudioPlaybackManager;

      if (!mgr) {
        console.warn("[Cinder:Audio] Steam GamepadUIAudio manager not found; using Cinder-only cues");
        return;
      }

      const target =
        Object.prototype.hasOwnProperty.call(mgr, "PlayAudioURL") && typeof mgr.PlayAudioURL === "function"
          ? mgr
          : Object.getPrototypeOf(mgr);
      const origFn = target?.PlayAudioURL;
      if (typeof origFn !== "function") {
        console.warn("[Cinder:Audio] Steam PlayAudioURL not patchable; using Cinder-only cues");
        return;
      }

      const engine = this;
      const wrapped = function (this: any, ...args: any[]) {
        try {
          if (engine.pack !== "off") {
            const cue = engine.mapSteamAudioUrl(args[0]);
            if (cue) {
              engine.play(cue);
              return;
            }
          }
        } catch (err) {
          console.warn("[Cinder:Audio] PlayAudioURL redirect error:", err);
        }
        return origFn.apply(this, args);
      };

      target.PlayAudioURL = wrapped;
      this.steamHookActive = true;
      this.restoreSteamHook = () => {
        if (target.PlayAudioURL === wrapped) {
          target.PlayAudioURL = origFn;
        }
      };
    } catch (err) {
      console.warn("[Cinder:Audio] Failed attaching Steam audio hook:", err);
      this.steamHookActive = false;
    }
  }

  private buildRoomIR(
    c: AudioContext,
    durationSec: number,
    preDelayMs: number,
    decayRate: number,
    lpHz: number,
    earlyPairs: Array<[number, number, number]>
  ): AudioBuffer {
    const sr = c.sampleRate;
    const len = Math.floor(sr * durationSec);
    const buf = c.createBuffer(2, len, sr);
    const pre = Math.floor(sr * (preDelayMs / 1000));
    let lpL = 0;
    let lpR = 0;
    const alpha = Math.min(0.95, Math.max(0.05, 1 - Math.exp((-2 * Math.PI * lpHz) / sr)));

    const chL = buf.getChannelData(0);
    const chR = buf.getChannelData(1);

    for (const [ms, ampL, ampR] of earlyPairs) {
      const idx = Math.floor(sr * (ms / 1000));
      if (idx > 0 && idx < len) {
        chL[idx] += ampL;
        chR[idx] += ampR;
      }
    }

    for (let i = pre; i < len; i++) {
      const t = (i - pre) / sr;
      const env = Math.exp(-t * decayRate);
      const nL = (Math.random() * 2 - 1) * env * 0.24;
      const nR = (Math.random() * 2 - 1) * env * 0.24;
      lpL += alpha * (nL - lpL);
      lpR += alpha * (nR - lpR);
      chL[i] += lpL;
      chR[i] += lpR;
    }

    let maxPk = 0.001;
    for (let i = 0; i < len; i++) {
      const a = Math.abs(chL[i]);
      const b = Math.abs(chR[i]);
      if (a > maxPk) maxPk = a;
      if (b > maxPk) maxPk = b;
    }
    const norm = 0.65 / maxPk;
    for (let i = 0; i < len; i++) {
      chL[i] *= norm;
      chR[i] *= norm;
    }
    return buf;
  }

  private ensure(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        const c = new AC();
        this.ctx = c;

        const sfxGain = c.createGain();
        sfxGain.gain.value = this.sfxVol;
        sfxGain.connect(c.destination);
        this.sfxGain = sfxGain;

        const dryBus = c.createGain();
        dryBus.gain.value = 1.0;
        dryBus.connect(sfxGain);
        this.dryBus = dryBus;

        // Legacy theater/cozy convolvers are created lazily only when a non-Ember pack is played
        const len = c.sampleRate;
        const nb = c.createBuffer(1, len, c.sampleRate);
        const data = nb.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.996 * b0 + w * 0.032;
          b1 = 0.98 * b1 + w * 0.042;
          b2 = 0.93 * b2 + w * 0.068;
          data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.22) * 1.15));
        }
        this.noiseBuf = nb;
        this.emberGraph = createEmberGraph(c, this.sfxVol);

        const ambGain = c.createGain();
        ambGain.gain.value = 0;
        ambGain.connect(c.destination);
        this.ambGain = ambGain;
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch((err) => {
          console.warn("[Cinder:Audio] AudioContext resume skipped:", err);
        });
      }
      return this.ctx;
    } catch (err) {
      console.warn("[Cinder:Audio] Failed initializing audio context:", err);
      return null;
    }
  }

  private ensureLegacyRoom(room: "theater" | "cozy"): ConvolverNode | null {
    const c = this.ctx;
    const sfxGain = this.sfxGain;
    if (!c || !sfxGain) return null;
    if (room === "cozy") {
      if (!this.cozyConv) {
        const cConv = c.createConvolver();
        cConv.buffer = this.buildRoomIR(c, 0.42, 6, 8.5, 1800, [
          [6.5, 0.44, 0.28],
          [11.4, 0.24, 0.39],
          [17.8, 0.26, 0.17],
          [24.5, 0.15, 0.24],
        ]);
        const cWet = c.createGain();
        cWet.gain.value = 0.72;
        cConv.connect(cWet);
        cWet.connect(sfxGain);
        this.cozyConv = cConv;
        this.cozyWet = cWet;
      }
      return this.cozyConv;
    }
    if (!this.theaterConv) {
      const tConv = c.createConvolver();
      tConv.buffer = this.buildRoomIR(c, 0.85, 9, 5.2, 2600, [
        [9.5, 0.42, 0.24],
        [14.2, 0.22, 0.38],
        [21.0, 0.3, 0.18],
        [27.8, 0.16, 0.28],
        [34.6, 0.22, 0.15],
        [42.0, 0.12, 0.19],
      ]);
      const tWet = c.createGain();
      tWet.gain.value = 0.82;
      tConv.connect(tWet);
      tWet.connect(sfxGain);
      this.theaterConv = tConv;
      this.theaterWet = tWet;
    }
    return this.theaterConv;
  }

  private route(node: AudioNode, wetAmt: number, room: "theater" | "cozy") {
    if (!this.ctx || !this.dryBus) return;
    node.connect(this.dryBus);
    if (wetAmt > 0) {
      const conv = this.ensureLegacyRoom(room);
      if (!conv) return;
      const send = this.ctx.createGain();
      send.gain.value = wetAmt;
      node.connect(send);
      send.connect(conv);
    }
  }

  private bodyTone(
    freq: number,
    opts: {
      delay?: number;
      atk?: number;
      dur?: number;
      toFreq?: number;
      lp?: number;
      toLp?: number;
      gain?: number;
      wet?: number;
      room?: "theater" | "cozy";
    } = {}
  ) {
    const c = this.ensure();
    if (!c) return;
    const t0 = c.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.12;
    const atk = Math.min(opts.atk ?? 0.01, dur * 0.45);
    const peak = opts.gain ?? 0.14;

    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.toFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, opts.toFreq), t0 + dur);
    }

    const flt = c.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(opts.lp ?? 1400, t0);
    if (opts.toLp) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(120, opts.toLp), t0 + dur);
    }
    flt.Q.value = 0.7;

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(flt);
    flt.connect(g);
    this.route(g, opts.wet ?? 0.45, opts.room || "theater");
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private air(
    filterFreq: number,
    opts: {
      delay?: number;
      atk?: number;
      dur?: number;
      toFreq?: number;
      q?: number;
      gain?: number;
      wet?: number;
      room?: "theater" | "cozy";
    } = {}
  ) {
    const c = this.ensure();
    if (!c || !this.noiseBuf) return;
    const t0 = c.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.08;
    const atk = Math.min(opts.atk ?? 0.006, dur * 0.45);
    const peak = opts.gain ?? 0.06;

    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = c.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(filterFreq, t0);
    if (opts.toFreq) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(90, opts.toFreq), t0 + dur);
    }
    flt.Q.value = opts.q ?? 1.4;

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(flt);
    flt.connect(g);
    this.route(g, opts.wet ?? 0.45, opts.room || "theater");
    src.start(t0, Math.random() * 0.5, dur + 0.02);
  }

  public play(kind: SoundCue, overridePack?: SoundPackId) {
    const activePack = overridePack ?? this.pack;
    if (activePack === "off" || this.sfxVol <= 0.001) return;
    if (!overridePack) {
      const now = performance.now();
      const prev = this.lastPlayTs.get(kind) || 0;
      const minGap = activePack === "ember" && kind === "focus" ? 85 : 65;
      if (now - prev < minGap) return;
      if (this.lastAnyCue) {
        const dt = now - this.lastAnyCue.ts;
        if (this.lastAnyCue.kind === "launch" && dt < 180 && kind !== "launch") {
          return;
        }
        if (
          (this.lastAnyCue.kind === "tab" ||
            this.lastAnyCue.kind === "modalOpen" ||
            this.lastAnyCue.kind === "modalClose") &&
          dt < 100 &&
          (kind === "focus" || kind === "confirm" || kind === "back")
        ) {
          return;
        }
      }
      this.lastPlayTs.set(kind, now);
      this.lastAnyCue = { kind, ts: now };
    }
    const c = this.ensure();
    if (!c) return;

    if (activePack === "ember") {
      if (!this.emberGraph) return;
      const rapidOpts: CinderFinalPlayOptions = {
        rapidGainMult: 1,
        rapidDecayMult: 1,
        rapidCutoffMult: 1,
        rapidPitchSemi: 0,
        deckSafeBack: this.deckSafeBack,
      };
      if (kind === "focus" && !overridePack) {
        const nowMs = performance.now();
        const dt = nowMs - this.lastEmberFocusAt;
        if (this.lastEmberFocusAt > 0 && dt < 180) {
          this.emberRapidStreak = Math.min(24, this.emberRapidStreak + 1);
        } else {
          this.emberRapidStreak = 0;
        }
        this.lastEmberFocusAt = nowMs;

        if (this.emberRapidResetTimer !== null) {
          window.clearTimeout(this.emberRapidResetTimer);
        }
        this.emberRapidResetTimer = window.setTimeout(() => {
          this.emberRapidStreak = 0;
          this.emberRapidResetTimer = null;
        }, 230);

        if (this.emberRapidStreak > 0) {
          const norm = Math.min(1, this.emberRapidStreak / 6);
          rapidOpts.rapidGainMult = 1 - 0.28 * norm;
          rapidOpts.rapidDecayMult = 1 - 0.34 * norm;
          rapidOpts.rapidCutoffMult = 1 - 0.15 * norm;
          rapidOpts.rapidPitchSemi = ((Math.random() * 2 - 1) * 10) / 100;
        }
      }
      playCinderFinalCue(
        c,
        this.emberGraph.dryBus,
        this.emberGraph.wetSend,
        this.emberGraph.noises,
        kind,
        rapidOpts
      );
      return;
    }

    this.focusStep = (this.focusStep + 1) % 4;
    const drift = [0.985, 1.0, 1.018, 0.994][this.focusStep];

    if (activePack === "theater") {
      if (kind === "focus") {
        this.bodyTone(350 * drift, { toFreq: 305 * drift, atk: 0.008, dur: 0.095, lp: 1200, gain: 0.14, wet: 0.42, room: "theater" });
        this.air(2100 * drift, { atk: 0.002, dur: 0.016, q: 2.0, gain: 0.028, wet: 0.48, room: "theater" });
      } else if (kind === "confirm") {
        this.bodyTone(392, { atk: 0.014, dur: 0.28, lp: 1800, gain: 0.14, wet: 0.65, room: "theater" });
        this.bodyTone(523.25, { delay: 0.022, atk: 0.016, dur: 0.32, lp: 1800, gain: 0.11, wet: 0.68, room: "theater" });
        this.air(1600, { toFreq: 2400, atk: 0.012, dur: 0.14, q: 1.3, gain: 0.032, wet: 0.62, room: "theater" });
      } else if (kind === "back") {
        this.bodyTone(440, { toFreq: 310, atk: 0.018, dur: 0.24, lp: 1400, gain: 0.125, wet: 0.58, room: "theater" });
        this.air(1100, { toFreq: 580, atk: 0.012, dur: 0.16, q: 1.4, gain: 0.038, wet: 0.58, room: "theater" });
      } else if (kind === "tab") {
        this.air(280, { toFreq: 720, atk: 0.055, dur: 0.26, q: 1.1, gain: 0.085, wet: 0.62, room: "theater" });
        this.bodyTone(310, { toFreq: 370, atk: 0.035, dur: 0.22, lp: 1100, gain: 0.085, wet: 0.62, room: "theater" });
      } else if (kind === "modalOpen") {
        this.bodyTone(330, { toFreq: 465, atk: 0.02, dur: 0.24, lp: 1450, gain: 0.11, wet: 0.6, room: "theater" });
        this.air(620, { toFreq: 1380, atk: 0.028, dur: 0.2, q: 1.2, gain: 0.042, wet: 0.6, room: "theater" });
      } else if (kind === "modalClose") {
        this.bodyTone(430, { toFreq: 275, atk: 0.018, dur: 0.22, lp: 1200, gain: 0.1, wet: 0.52, room: "theater" });
        this.air(1200, { toFreq: 520, atk: 0.02, dur: 0.16, q: 1.2, gain: 0.036, wet: 0.52, room: "theater" });
      } else if (kind === "launch") {
        this.bodyTone(73.42, { atk: 0.085, dur: 1.1, lp: 420, toLp: 640, gain: 0.2, wet: 0.72, room: "theater" });
        this.bodyTone(146.83, { delay: 0.02, atk: 0.09, dur: 1.05, lp: 900, gain: 0.12, wet: 0.75, room: "theater" });
        this.bodyTone(220, { delay: 0.045, atk: 0.11, dur: 0.98, lp: 1400, toLp: 520, gain: 0.095, wet: 0.78, room: "theater" });
        this.bodyTone(329.63, { delay: 0.07, atk: 0.12, dur: 0.95, lp: 1300, toLp: 500, gain: 0.07, wet: 0.8, room: "theater" });
        this.air(420, { toFreq: 1250, atk: 0.12, dur: 0.68, q: 0.9, gain: 0.06, wet: 0.78, room: "theater" });
      } else if (kind === "toast") {
        this.bodyTone(523.25, { atk: 0.014, dur: 0.26, lp: 1500, gain: 0.11, wet: 0.55, room: "theater" });
        this.bodyTone(440, { delay: 0.13, atk: 0.014, dur: 0.34, lp: 1400, gain: 0.1, wet: 0.58, room: "theater" });
      }
    } else if (activePack === "hearth") {
      if (kind === "focus") {
        this.bodyTone(275 * drift, { toFreq: 225 * drift, atk: 0.009, dur: 0.085, lp: 920, gain: 0.15, wet: 0.36, room: "cozy" });
        this.air(950 * drift, { atk: 0.003, dur: 0.018, q: 1.5, gain: 0.032, wet: 0.36, room: "cozy" });
      } else if (kind === "confirm") {
        this.bodyTone(293.66, { atk: 0.014, dur: 0.24, lp: 1300, gain: 0.145, wet: 0.55, room: "cozy" });
        this.bodyTone(440, { delay: 0.028, atk: 0.016, dur: 0.28, lp: 1300, gain: 0.105, wet: 0.58, room: "cozy" });
      } else if (kind === "back") {
        this.bodyTone(330, { toFreq: 220, atk: 0.016, dur: 0.22, lp: 950, gain: 0.135, wet: 0.48, room: "cozy" });
      } else if (kind === "tab") {
        this.air(220, { toFreq: 540, atk: 0.05, dur: 0.22, q: 1.1, gain: 0.095, wet: 0.5, room: "cozy" });
        this.bodyTone(240, { toFreq: 290, atk: 0.03, dur: 0.18, lp: 880, gain: 0.08, wet: 0.5, room: "cozy" });
      } else if (kind === "modalOpen") {
        this.bodyTone(261.63, { toFreq: 349.23, atk: 0.022, dur: 0.22, lp: 1080, gain: 0.115, wet: 0.52, room: "cozy" });
        this.air(420, { toFreq: 860, atk: 0.025, dur: 0.18, q: 1.1, gain: 0.042, wet: 0.52, room: "cozy" });
      } else if (kind === "modalClose") {
        this.bodyTone(329.63, { toFreq: 220, atk: 0.018, dur: 0.2, lp: 920, gain: 0.11, wet: 0.46, room: "cozy" });
      } else if (kind === "launch") {
        this.bodyTone(65.41, { atk: 0.09, dur: 1.08, lp: 380, gain: 0.22, wet: 0.68, room: "theater" });
        this.bodyTone(130.81, { delay: 0.02, atk: 0.09, dur: 1.02, lp: 720, gain: 0.13, wet: 0.7, room: "theater" });
        this.bodyTone(196, { delay: 0.05, atk: 0.11, dur: 0.96, lp: 950, gain: 0.1, wet: 0.72, room: "theater" });
        this.bodyTone(293.66, { delay: 0.08, atk: 0.12, dur: 0.92, lp: 950, gain: 0.075, wet: 0.74, room: "theater" });
      } else if (kind === "toast") {
        this.bodyTone(392, { atk: 0.014, dur: 0.26, lp: 1100, gain: 0.12, wet: 0.48, room: "cozy" });
        this.bodyTone(329.63, { delay: 0.14, atk: 0.015, dur: 0.32, lp: 1050, gain: 0.105, wet: 0.5, room: "cozy" });
      }
    } else if (activePack === "horizon") {
      if (kind === "focus") {
        this.bodyTone(420 * drift, { toFreq: 310 * drift, atk: 0.005, dur: 0.06, lp: 1600, gain: 0.115, wet: 0.3, room: "cozy" });
        this.air(2600 * drift, { atk: 0.0015, dur: 0.012, q: 2.2, gain: 0.032, wet: 0.34, room: "cozy" });
      } else if (kind === "confirm") {
        this.bodyTone(466.16, { atk: 0.009, dur: 0.16, lp: 2200, gain: 0.115, wet: 0.46, room: "cozy" });
        this.bodyTone(622.25, { delay: 0.028, atk: 0.01, dur: 0.21, lp: 2200, gain: 0.095, wet: 0.48, room: "cozy" });
      } else if (kind === "back") {
        this.bodyTone(480, { toFreq: 300, atk: 0.01, dur: 0.16, lp: 1800, gain: 0.105, wet: 0.4, room: "cozy" });
      } else if (kind === "tab") {
        this.air(480, { toFreq: 1350, atk: 0.03, dur: 0.17, q: 1.3, gain: 0.072, wet: 0.44, room: "cozy" });
        this.bodyTone(380, { toFreq: 460, atk: 0.02, dur: 0.14, lp: 1600, gain: 0.062, wet: 0.42, room: "cozy" });
      } else if (kind === "modalOpen") {
        this.bodyTone(392, { toFreq: 554, atk: 0.012, dur: 0.16, lp: 1900, gain: 0.095, wet: 0.42, room: "cozy" });
      } else if (kind === "modalClose") {
        this.bodyTone(520, { toFreq: 340, atk: 0.012, dur: 0.14, lp: 1600, gain: 0.09, wet: 0.38, room: "cozy" });
      } else if (kind === "launch") {
        this.bodyTone(82.41, { atk: 0.06, dur: 0.92, lp: 520, gain: 0.18, wet: 0.62, room: "theater" });
        this.bodyTone(164.81, { delay: 0.02, atk: 0.065, dur: 0.88, lp: 1100, gain: 0.11, wet: 0.64, room: "theater" });
        this.bodyTone(329.63, { delay: 0.045, atk: 0.08, dur: 0.82, lp: 1600, gain: 0.08, wet: 0.66, room: "theater" });
        this.bodyTone(493.88, { delay: 0.07, atk: 0.09, dur: 0.8, lp: 1600, gain: 0.055, wet: 0.68, room: "theater" });
      } else if (kind === "toast") {
        this.bodyTone(587.33, { atk: 0.008, dur: 0.18, lp: 1600, gain: 0.1, wet: 0.42, room: "cozy" });
        this.bodyTone(493.88, { delay: 0.11, atk: 0.009, dur: 0.24, lp: 1600, gain: 0.09, wet: 0.44, room: "cozy" });
      }
    } else if (activePack === "nocturne") {
      if (kind === "focus") {
        this.bodyTone(195 * drift, { toFreq: 155 * drift, atk: 0.01, dur: 0.08, lp: 620, gain: 0.135, wet: 0.38, room: "cozy" });
      } else if (kind === "confirm") {
        this.bodyTone(220, { atk: 0.016, dur: 0.26, lp: 780, gain: 0.14, wet: 0.56, room: "cozy" });
        this.bodyTone(293.66, { delay: 0.032, atk: 0.018, dur: 0.29, lp: 780, gain: 0.1, wet: 0.58, room: "cozy" });
      } else if (kind === "back") {
        this.bodyTone(240, { toFreq: 165, atk: 0.018, dur: 0.22, lp: 640, gain: 0.125, wet: 0.46, room: "cozy" });
      } else if (kind === "tab") {
        this.air(180, { toFreq: 420, atk: 0.06, dur: 0.24, q: 1.0, gain: 0.088, wet: 0.5, room: "cozy" });
        this.bodyTone(165, { toFreq: 205, atk: 0.035, dur: 0.19, lp: 580, gain: 0.08, wet: 0.5, room: "cozy" });
      } else if (kind === "modalOpen") {
        this.bodyTone(196, { toFreq: 261.63, atk: 0.024, dur: 0.22, lp: 680, gain: 0.105, wet: 0.5, room: "cozy" });
      } else if (kind === "modalClose") {
        this.bodyTone(246.94, { toFreq: 164.81, atk: 0.02, dur: 0.2, lp: 620, gain: 0.1, wet: 0.46, room: "cozy" });
      } else if (kind === "launch") {
        this.bodyTone(55, { atk: 0.095, dur: 1.15, lp: 320, gain: 0.24, wet: 0.68, room: "theater" });
        this.bodyTone(110, { delay: 0.025, atk: 0.095, dur: 1.08, lp: 540, gain: 0.135, wet: 0.72, room: "theater" });
        this.bodyTone(164.81, { delay: 0.055, atk: 0.11, dur: 1.02, lp: 580, gain: 0.095, wet: 0.74, room: "theater" });
      } else if (kind === "toast") {
        this.bodyTone(293.66, { atk: 0.016, dur: 0.26, lp: 720, gain: 0.115, wet: 0.48, room: "cozy" });
        this.bodyTone(246.94, { delay: 0.14, atk: 0.018, dur: 0.32, lp: 680, gain: 0.105, wet: 0.5, room: "cozy" });
      }
    }
  }

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private rampAmbience(targetVol: number, pauseWhenZero: boolean) {
    const el = this.audioEl;
    if (!el) return;
    this.clearFade();
    const startVol = el.volume;
    const clampedTarget = Math.max(0, Math.min(1, targetVol));
    if (Math.abs(startVol - clampedTarget) < 0.005) {
      el.volume = clampedTarget;
      if (pauseWhenZero && clampedTarget === 0) el.pause();
      return;
    }
    const steps = 14;
    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step += 1;
      const p = Math.min(1, step / steps);
      el.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * p));
      if (p >= 1) {
        this.clearFade();
        if (pauseWhenZero && clampedTarget === 0) {
          el.pause();
        }
      }
    }, 32);
  }

  private stopWebAudioAmbienceImmediate() {
    if (this.ambFadeStopTimer !== null) {
      window.clearTimeout(this.ambFadeStopTimer);
      this.ambFadeStopTimer = null;
    }
    if (this.ambSource) {
      try {
        this.ambSource.stop();
      } catch {
        // already stopped
      }
      try {
        this.ambSource.disconnect();
      } catch {
        // already disconnected
      }
      this.ambSource = null;
    }
  }

  private stopAmbienceSmooth() {
    this.ambLoadSeq += 1;
    if (this.ambFadeStopTimer !== null) {
      window.clearTimeout(this.ambFadeStopTimer);
      this.ambFadeStopTimer = null;
    }
    if (this.ctx && this.ambGain && this.ambSource) {
      try {
        this.ambGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      } catch (err) {
        console.warn("[Cinder:Audio] Ambience fade-out skipped:", err);
      }
      this.ambFadeStopTimer = window.setTimeout(() => {
        this.ambFadeStopTimer = null;
        if (this.paused || !this.ambUrl || this.ambVol <= 0.001) {
          this.stopWebAudioAmbienceImmediate();
        }
      }, 360);
    }
    if (this.audioEl && !this.audioEl.paused) {
      this.rampAmbience(0, true);
    }
  }

  private startHtmlAudioFallback(wantUrl: string) {
    try {
      if (!this.audioEl) {
        const el = new Audio();
        el.loop = true;
        el.preload = "auto";
        el.volume = 0;
        this.audioEl = el;
      }
      const el = this.audioEl;
      if (this.activeSrc !== wantUrl) {
        this.activeSrc = wantUrl;
        el.src = wantUrl;
        el.volume = 0;
        el.play()
          .then(() => {
            if (!this.paused && this.ambUrl === wantUrl) {
              this.rampAmbience(this.ambVol, false);
            }
          })
          .catch((err) => {
            console.warn("[Cinder:Audio] Ambience playback blocked:", err);
          });
      } else if (el.paused) {
        el.volume = 0;
        el.play()
          .then(() => {
            if (!this.paused && this.ambUrl === wantUrl) {
              this.rampAmbience(this.ambVol, false);
            }
          })
          .catch((err) => {
            console.warn("[Cinder:Audio] Ambience resume skipped:", err);
          });
      } else {
        this.rampAmbience(this.ambVol, false);
      }
    } catch (err) {
      console.warn("[Cinder:Audio] HTMLAudio ambience fallback error:", err);
    }
  }

  private async startWebAudioAmbience(url: string) {
    const seq = ++this.ambLoadSeq;
    const c = this.ensure();
    if (!c || !this.ambGain) {
      this.startHtmlAudioFallback(url);
      return;
    }

    if (this.ambFadeStopTimer !== null) {
      window.clearTimeout(this.ambFadeStopTimer);
      this.ambFadeStopTimer = null;
    }

    if (this.audioEl && !this.audioEl.paused) {
      this.clearFade();
      this.audioEl.pause();
    }

    try {
      let cleanBuf: AudioBuffer;
      if (this.ambBuffer && this.ambBufferUrl === url) {
        cleanBuf = this.ambBuffer;
      } else {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const rawBytes = await resp.arrayBuffer();
        const decoded = await c.decodeAudioData(rawBytes);
        cleanBuf = makeGaplessLoopBuffer(c, decoded);
        if (seq !== this.ambLoadSeq) return;
        this.ambBufferUrl = url;
        this.ambBuffer = cleanBuf;
      }

      if (seq !== this.ambLoadSeq || this.paused || this.ambUrl !== url || this.ambVol <= 0.001) {
        return;
      }
      if (!this.ctx || !this.ambGain) return;

      this.stopWebAudioAmbienceImmediate();
      const src = this.ctx.createBufferSource();
      src.buffer = cleanBuf;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = cleanBuf.duration;
      src.connect(this.ambGain);
      this.ambGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.ambGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      src.start(0);
      this.ambSource = src;
      this.ambGain.gain.setTargetAtTime(this.ambVol, this.ctx.currentTime, 0.14);
    } catch (err) {
      if (seq !== this.ambLoadSeq) return;
      console.warn("[Cinder:Audio] WebAudio ambience decode failed, falling back to HTMLAudio:", err);
      this.startHtmlAudioFallback(url);
    }
  }

  public configure(cfg: SoundConfig) {
    this.pack = cfg.pack || "ember";
    this.sfxVol = Math.max(0, Math.min(1, cfg.sfxVol));
    if (this.sfxGain) {
      this.sfxGain.gain.value = this.sfxVol;
    }
    if (this.emberGraph) {
      if (this.ctx) {
        this.emberGraph.masterGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.015);
      } else {
        this.emberGraph.masterGain.gain.value = this.sfxVol;
      }
    }
    this.ambVol = Math.max(0, Math.min(1, cfg.ambVol));
    this.paused = Boolean(cfg.paused);
    this.deckSafeBack = Boolean(cfg.deckSafeBack);
    const prevDucked = this.ducked;
    this.ducked = Boolean(cfg.ducked);
    this.syncSteamAudioHook(this.pack !== "off");

    const wantUrl = cfg.ambId === "off" ? "" : cfg.ambUrl || "";
    const urlChanged = wantUrl !== this.ambUrl;
    this.ambUrl = wantUrl;

    if (!wantUrl || this.paused || this.ambVol <= 0.001) {
      this.stopAmbienceSmooth();
      return;
    }

    if (this.ambFadeStopTimer !== null) {
      window.clearTimeout(this.ambFadeStopTimer);
      this.ambFadeStopTimer = null;
    }

    if (this.ducked) {
      if (this.ctx && this.ambGain && this.ambSource) {
        try {
          const now = this.ctx.currentTime;
          const cur = Math.max(0.0001, this.ambGain.gain.value);
          this.ambGain.gain.cancelScheduledValues(now);
          this.ambGain.gain.setValueAtTime(cur, now);
          this.ambGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
        } catch (err) {
          console.warn("[Cinder:Audio] Ambience duck fade-out skipped:", err);
        }
      }
      if (this.audioEl && !this.audioEl.paused) {
        this.rampAmbience(0, false);
      }
      return;
    }

    if (!urlChanged && this.ambSource && this.ctx && this.ambGain && this.ambBufferUrl === wantUrl) {
      try {
        const now = this.ctx.currentTime;
        const cur = Math.max(0.0001, this.ambGain.gain.value);
        this.ambGain.gain.cancelScheduledValues(now);
        this.ambGain.gain.setValueAtTime(cur, now);
        this.ambGain.gain.linearRampToValueAtTime(this.ambVol, now + (prevDucked ? 0.65 : 0.16));
      } catch (err) {
        console.warn("[Cinder:Audio] Ambience fade-in skipped:", err);
      }
      return;
    }

    if (!urlChanged && this.audioEl && !this.audioEl.paused) {
      this.rampAmbience(this.ambVol, false);
      return;
    }

    void this.startWebAudioAmbience(wantUrl);
  }

  public configureGlobalSfx(pack: SoundPackId, sfxVol: number) {
    this.pack = pack || "ember";
    this.sfxVol = Math.max(0, Math.min(1, sfxVol));
    if (this.sfxGain) {
      this.sfxGain.gain.value = this.sfxVol;
    }
    if (this.emberGraph) {
      if (this.ctx) {
        this.emberGraph.masterGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.015);
      } else {
        this.emberGraph.masterGain.gain.value = this.sfxVol;
      }
    }
    this.syncSteamAudioHook(this.pack !== "off");
  }

  public pauseAmbience() {
    this.paused = true;
    this.stopAmbienceSmooth();
  }

  private resetAudioGraphOnly() {
    this.stopWebAudioAmbienceImmediate();
    if (this.ctx) {
      const deadCtx = this.ctx;
      this.ctx = null;
      deadCtx.close().catch((err) => {
        console.warn("[Cinder:Audio] Dead AudioContext close skipped:", err);
      });
    }
    this.sfxGain = null;
    this.dryBus = null;
    this.theaterConv = null;
    this.theaterWet = null;
    this.cozyConv = null;
    this.cozyWet = null;
    this.noiseBuf = null;
    this.emberGraph = null;
    this.ambGain = null;
    this.ambBuffer = null;
    this.ambBufferUrl = "";
  }

  public handleSystemResume() {
    const wantsAmb = Boolean(!this.paused && this.ambUrl && this.ambVol > 0.001);
    if (this.pack === "off" && !wantsAmb && !this.ctx) return;

    if (this.ctx) {
      const tBefore = this.ctx.currentTime;
      this.ctx.resume().catch((err) => {
        console.warn("[Cinder:Audio] Resume after sleep skipped:", err);
      });
      if (this.resumeCheckTimer !== null) {
        window.clearTimeout(this.resumeCheckTimer);
      }
      this.resumeCheckTimer = window.setTimeout(() => {
        this.resumeCheckTimer = null;
        const stillDead =
          !this.ctx ||
          this.ctx.state !== "running" ||
          Math.abs(this.ctx.currentTime - tBefore) < 0.01;
        if (stillDead) {
          this.resetAudioGraphOnly();
          this.ensure();
          if (!this.paused && this.ambUrl && this.ambVol > 0.001) {
            void this.startWebAudioAmbience(this.ambUrl);
          }
          return;
        }
        if (!this.paused && this.ambUrl && this.ambVol > 0.001) {
          if (this.ducked) {
            if (this.ambGain && this.ctx) {
              this.ambGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
            }
          } else if (!this.ambSource) {
            if (!this.audioEl || this.audioEl.paused) {
              void this.startWebAudioAmbience(this.ambUrl);
            }
          } else if (this.ambGain && this.ctx) {
            this.ambGain.gain.setTargetAtTime(this.ambVol, this.ctx.currentTime, 0.12);
          }
        }
      }, 280);
    } else if (wantsAmb && !this.ducked) {
      void this.startWebAudioAmbience(this.ambUrl);
    }
  }

  public dispose() {
    this.syncSteamAudioHook(false);
    this.clearFade();
    this.ambLoadSeq += 1;
    if (this.resumeCheckTimer !== null) {
      window.clearTimeout(this.resumeCheckTimer);
      this.resumeCheckTimer = null;
    }
    if (this.emberRapidResetTimer !== null) {
      window.clearTimeout(this.emberRapidResetTimer);
      this.emberRapidResetTimer = null;
    }
    this.emberRapidStreak = 0;
    this.lastEmberFocusAt = 0;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.src = "";
      } catch (err) {
        console.warn("[Cinder:Audio] Error stopping ambience element:", err);
      }
      this.audioEl = null;
      this.activeSrc = "";
    }
    this.resetAudioGraphOnly();
  }
}

export const cinderAudio = new CinderSoundEngine();
