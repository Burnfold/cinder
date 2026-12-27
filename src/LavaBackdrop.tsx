import React, { useEffect, useRef, useState } from "react";
import type { BladesSectionId, LavaSpeed } from "./bladesTypes";

interface Palette {
  base: [number, number, number];
  mid: [number, number, number];
  glow: [number, number, number];
  accent: [number, number, number];
}

const SECTION_LAVA_MAP: Record<BladesSectionId, keyof typeof LAVA_PALETTES> = {
  home: "abyss",
  family: "bronze",
  library: "indigo",
};

const LAVA_SPEEDS: Record<LavaSpeed, number> = {
  calm: 0.55,
  flow: 1.0,
  lively: 1.7,
};

const LAVA_PALETTES = {
  abyss: {
    base: [0.018, 0.03, 0.062],
    mid: [0.09, 0.22, 0.44],
    glow: [0.28, 0.6, 0.88],
    accent: [0.18, 0.34, 0.64],
  } as Palette,
  bronze: {
    base: [0.055, 0.03, 0.018],
    mid: [0.46, 0.22, 0.08],
    glow: [0.92, 0.5, 0.18],
    accent: [0.68, 0.26, 0.1],
  } as Palette,
  indigo: {
    base: [0.025, 0.024, 0.062],
    mid: [0.16, 0.18, 0.48],
    glow: [0.42, 0.46, 0.9],
    accent: [0.28, 0.16, 0.52],
  } as Palette,
  ember: {
    base: [0.045, 0.018, 0.022],
    mid: [0.44, 0.1, 0.09],
    glow: [0.92, 0.34, 0.16],
    accent: [0.54, 0.14, 0.22],
  } as Palette,
};

function hexToRgb01(hex: string): [number, number, number] {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return [0.35, 0.62, 0.9];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return [0.35, 0.62, 0.9];
  }
  return [r, g, b];
}

function resolvePalette(bgId: string, sectionId: BladesSectionId, accentHex: string): Palette {
  if (bgId === "midnight-abyss-lava") return LAVA_PALETTES.abyss;
  if (bgId === "warm-bronze-lava") return LAVA_PALETTES.bronze;
  if (bgId === "deep-indigo-lava") return LAVA_PALETTES.indigo;
  if (bgId === "crimson-ember-lava") return LAVA_PALETTES.ember;
  if (bgId === "adaptive-lava") {
    const rgb = hexToRgb01(accentHex);
    return {
      base: [rgb[0] * 0.08, rgb[1] * 0.06, rgb[2] * 0.07],
      mid: [rgb[0] * 0.56, rgb[1] * 0.44, rgb[2] * 0.38],
      glow: [Math.min(1, rgb[0] * 1.12), Math.min(1, rgb[1] * 0.92), Math.min(1, rgb[2] * 0.78)],
      accent: [rgb[0] * 0.72, rgb[1] * 0.36, rgb[2] * 0.3],
    };
  }
  return LAVA_PALETTES[SECTION_LAVA_MAP[sectionId] || "abyss"];
}

function lerpVec(cur: [number, number, number], tgt: [number, number, number], t: number): void {
  cur[0] += (tgt[0] - cur[0]) * t;
  cur[1] += (tgt[1] - cur[1]) * t;
  cur[2] += (tgt[2] - cur[2]) * t;
}

function rgbCss(v: [number, number, number], a: number): string {
  return `rgba(${Math.round(v[0] * 255)}, ${Math.round(v[1] * 255)}, ${Math.round(v[2] * 255)}, ${a})`;
}

const FRAG_SHADER = `
  precision mediump float;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec3 uBase;
  uniform vec3 uMid;
  uniform vec3 uGlow;
  uniform vec3 uAccent;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.52; mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = rot * p * 1.92; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float t = uTime * 0.24;
    vec2 q = vec2(fbm(p * 1.25 + vec2(0.0, -t * 0.9)), fbm(p * 1.25 + vec2(4.2, t * 0.7)));
    vec2 r = vec2(fbm(p * 1.1 + 1.8 * q + vec2(1.7, -t * 1.1)), fbm(p * 1.1 + 1.8 * q + vec2(8.3, t * 0.65)));
    float field = fbm(p * 1.05 + 1.65 * r + vec2(0.0, -t * 0.5));
    vec2 wp = p + (q - 0.5) * 0.42;
    float blobs = 0.0;
    blobs += 0.17 / (dot(wp - vec2(sin(t * 0.95) * 0.62, sin(t * 0.62 + 0.4) * 0.34), wp - vec2(sin(t * 0.95) * 0.62, sin(t * 0.62 + 0.4) * 0.34)) + 0.13);
    blobs += 0.15 / (dot(wp - vec2(cos(t * 0.78 + 1.8) * 0.58, cos(t * 0.54 + 2.1) * 0.36), wp - vec2(cos(t * 0.78 + 1.8) * 0.58, cos(t * 0.54 + 2.1) * 0.36)) + 0.14);
    blobs += 0.14 / (dot(wp - vec2(sin(t * 1.15 + 3.1) * 0.44, cos(t * 0.72 + 0.9) * 0.30), wp - vec2(sin(t * 1.15 + 3.1) * 0.44, cos(t * 0.72 + 0.9) * 0.30)) + 0.12);
    blobs += 0.13 / (dot(wp - vec2(cos(t * 0.65 + 4.4) * 0.72, sin(t * 0.85 + 2.6) * 0.26), wp - vec2(cos(t * 0.65 + 4.4) * 0.72, sin(t * 0.85 + 2.6) * 0.26)) + 0.15);
    blobs += 0.12 / (dot(wp - vec2(sin(t * 0.52 + 5.2) * 0.28, sin(t * 0.92 + 4.8) * 0.40), wp - vec2(sin(t * 0.52 + 5.2) * 0.28, sin(t * 0.92 + 4.8) * 0.40)) + 0.14);
    float body = smoothstep(1.35, 3.35, blobs + field * 1.25);
    float crest = smoothstep(2.45, 4.15, blobs + field * 1.45);
    float pocket = smoothstep(0.35, 0.85, r.x * field);
    vec3 col = mix(uBase, uMid, body * 0.92);
    col = mix(col, uAccent, pocket * body * 0.65);
    col = mix(col, uGlow, crest * 0.78);
    col *= 0.86 + 0.22 * (1.0 - length(p * vec2(0.55, 0.78)));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface LavaBackdropProps {
  bgId: string;
  sectionId: BladesSectionId;
  lavaSpeed: LavaSpeed;
  accentHex: string;
  spotlightUrl: string;
  videoUrl: string;
  posterUrl: string;
  paused: boolean;
}

export const LavaBackdrop: React.FC<LavaBackdropProps> = ({
  bgId,
  sectionId,
  lavaSpeed,
  accentHex,
  spotlightUrl,
  videoUrl,
  posterUrl,
  paused,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const pausedRef = useRef(paused);
  const speedRef = useRef(lavaSpeed);
  const targetRef = useRef<Palette>({
    base: [...LAVA_PALETTES.abyss.base],
    mid: [...LAVA_PALETTES.abyss.mid],
    glow: [...LAVA_PALETTES.abyss.glow],
    accent: [...LAVA_PALETTES.abyss.accent],
  });
  const curRef = useRef<Palette>({
    base: [...LAVA_PALETTES.abyss.base],
    mid: [...LAVA_PALETTES.abyss.mid],
    glow: [...LAVA_PALETTES.abyss.glow],
    accent: [...LAVA_PALETTES.abyss.accent],
  });
  const engineRef = useRef<{
    backend: "webgl" | "2d" | "none";
    gl: WebGLRenderingContext | null;
    ctx2d: CanvasRenderingContext2D | null;
    prog: WebGLProgram | null;
    vs: WebGLShader | null;
    fs: WebGLShader | null;
    buf: WebGLBuffer | null;
    uniforms: {
      uRes: WebGLUniformLocation | null;
      uTime: WebGLUniformLocation | null;
      uBase: WebGLUniformLocation | null;
      uMid: WebGLUniformLocation | null;
      uGlow: WebGLUniformLocation | null;
      uAccent: WebGLUniformLocation | null;
    } | null;
    time: number;
    lastTick: number;
    lastDraw: number;
  }>({
    backend: "none",
    gl: null,
    ctx2d: null,
    prog: null,
    vs: null,
    fs: null,
    buf: null,
    uniforms: null,
    time: 4.8,
    lastTick: 0,
    lastDraw: 0,
  });

  const bgMode: "lava" | "video-blur" | "spotlight" | "pure-black" =
    bgId === "pure-black"
      ? "pure-black"
      : bgId === "spotlight"
      ? "spotlight"
      : bgId === "video-blur" && videoUrl
      ? "video-blur"
      : "lava";

  const bgModeRef = useRef(bgMode);
  bgModeRef.current = bgMode;
  pausedRef.current = paused;
  speedRef.current = lavaSpeed;

  const [spotBuf, setSpotBuf] = useState<0 | 1>(0);
  const [spotUrls, setSpotUrls] = useState<[string, string]>([spotlightUrl, ""]);
  const lastSpotRef = useRef(spotlightUrl);

  useEffect(() => {
    const nextPalette = resolvePalette(bgId, sectionId, accentHex);
    targetRef.current = {
      base: [...nextPalette.base],
      mid: [...nextPalette.mid],
      glow: [...nextPalette.glow],
      accent: [...nextPalette.accent],
    };
  }, [bgId, sectionId, accentHex]);

  useEffect(() => {
    if (bgMode !== "spotlight" || !spotlightUrl || spotlightUrl === lastSpotRef.current) return;
    lastSpotRef.current = spotlightUrl;
    const next: 0 | 1 = spotBuf === 0 ? 1 : 0;
    setSpotUrls((prev) => {
      const copy: [string, string] = [prev[0], prev[1]];
      copy[next] = spotlightUrl;
      return copy;
    });
    setSpotBuf(next);
  }, [bgMode, spotlightUrl, spotBuf]);

  const drawFrameRef = useRef<(ts: number) => void>(() => {});

  // Initialize WebGL1 once and cleanly release GPU resources on unmount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const eng = engineRef.current;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
      });
    } catch (err) {
      console.warn("[Cinder:Lava] WebGL context unavailable, using Canvas2D:", err);
      gl = null;
    }

    if (gl) {
      const vs = gl.createShader(gl.VERTEX_SHADER);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      const prog = gl.createProgram();
      if (vs && fs && prog) {
        gl.shaderSource(vs, "attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }");
        gl.compileShader(vs);
        gl.shaderSource(fs, FRAG_SHADER);
        gl.compileShader(fs);
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.useProgram(prog);
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          const loc = gl.getAttribLocation(prog, "aPos");
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          eng.gl = gl;
          eng.prog = prog;
          eng.vs = vs;
          eng.fs = fs;
          eng.buf = buf;
          eng.backend = "webgl";
          eng.uniforms = {
            uRes: gl.getUniformLocation(prog, "uRes"),
            uTime: gl.getUniformLocation(prog, "uTime"),
            uBase: gl.getUniformLocation(prog, "uBase"),
            uMid: gl.getUniformLocation(prog, "uMid"),
            uGlow: gl.getUniformLocation(prog, "uGlow"),
            uAccent: gl.getUniformLocation(prog, "uAccent"),
          };
        } else {
          console.warn("[Cinder:Lava] Shader link failed, falling back to Canvas2D.");
        }
      }
    }

    if (eng.backend === "none") {
      eng.ctx2d = canvas.getContext("2d");
      eng.backend = "2d";
    }

    const initPalette = resolvePalette(bgId, sectionId, accentHex);
    targetRef.current = {
      base: [...initPalette.base],
      mid: [...initPalette.mid],
      glow: [...initPalette.glow],
      accent: [...initPalette.accent],
    };
    curRef.current = {
      base: [...initPalette.base],
      mid: [...initPalette.mid],
      glow: [...initPalette.glow],
      accent: [...initPalette.accent],
    };

    const renderOneFrame = () => {
      if (eng.backend === "webgl" && eng.gl && eng.uniforms) {
        const g = eng.gl;
        g.viewport(0, 0, canvas.width, canvas.height);
        g.uniform2f(eng.uniforms.uRes, canvas.width, canvas.height);
        g.uniform1f(eng.uniforms.uTime, eng.time);
        g.uniform3fv(eng.uniforms.uBase, curRef.current.base);
        g.uniform3fv(eng.uniforms.uMid, curRef.current.mid);
        g.uniform3fv(eng.uniforms.uGlow, curRef.current.glow);
        g.uniform3fv(eng.uniforms.uAccent, curRef.current.accent);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      } else if (eng.ctx2d) {
        const ctx = eng.ctx2d;
        const w = canvas.width;
        const h = canvas.height;
        const t = eng.time * 0.48;
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = rgbCss(curRef.current.base, 1);
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 6; i++) {
          const cx = w * (0.5 + 0.36 * Math.sin(t * (0.5 + i * 0.11) + i * 1.3));
          const cy = h * (0.5 + 0.34 * Math.cos(t * (0.4 + i * 0.09) + i * 1.7));
          const rad = w * (0.24 + 0.09 * Math.sin(t + i));
          const col = i % 3 === 0 ? curRef.current.glow : i % 2 === 0 ? curRef.current.mid : curRef.current.accent;
          const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
          grad.addColorStop(0, rgbCss(col, 0.5));
          grad.addColorStop(1, rgbCss(col, 0));
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }
      }
    };

    const tick = (ts: number) => {
      if (pausedRef.current || bgModeRef.current === "spotlight" || bgModeRef.current === "pure-black") {
        rafRef.current = null;
        return;
      }
      if (eng.lastTick === 0) eng.lastTick = ts;
      const elapsedSinceDraw = ts - eng.lastDraw;
      // Throttle internal shader renders to ~24 fps for low GPU & battery overhead
      if (elapsedSinceDraw >= 42 || eng.lastDraw === 0) {
        const dt = Math.min(0.08, Math.max(0.001, (ts - eng.lastTick) / 1000));
        eng.lastTick = ts;
        eng.lastDraw = ts;
        eng.time += dt * (LAVA_SPEEDS[speedRef.current] || 1.0);
        const lerpAmt = Math.min(1, dt * 2.6);
        lerpVec(curRef.current.base, targetRef.current.base, lerpAmt);
        lerpVec(curRef.current.mid, targetRef.current.mid, lerpAmt);
        lerpVec(curRef.current.glow, targetRef.current.glow, lerpAmt);
        lerpVec(curRef.current.accent, targetRef.current.accent, lerpAmt);
        renderOneFrame();
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    drawFrameRef.current = tick;

    // Always draw one frame immediately so the canvas is never solid black
    renderOneFrame();

    if (!pausedRef.current && bgModeRef.current !== "spotlight" && bgModeRef.current !== "pure-black") {
      eng.lastTick = performance.now();
      eng.lastDraw = 0;
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (eng.gl) {
        try {
          if (eng.buf) eng.gl.deleteBuffer(eng.buf);
          if (eng.prog) eng.gl.deleteProgram(eng.prog);
          if (eng.vs) eng.gl.deleteShader(eng.vs);
          if (eng.fs) eng.gl.deleteShader(eng.fs);
          eng.gl.getExtension("WEBGL_lose_context")?.loseContext();
        } catch (err) {
          console.warn("[Cinder:Lava] Error releasing WebGL context:", err);
        }
      }
      eng.gl = null;
      eng.ctx2d = null;
      eng.prog = null;
      eng.vs = null;
      eng.fs = null;
      eng.buf = null;
      eng.uniforms = null;
      eng.backend = "none";
    };
  }, []);

  // Completely stop RAF when hidden, in-game, or in Spotlight mode; resume cleanly when back
  useEffect(() => {
    const eng = engineRef.current;
    if (paused || bgMode === "spotlight" || bgMode === "pure-black") {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    } else if (rafRef.current === null && eng.backend !== "none") {
      eng.lastTick = performance.now();
      eng.lastDraw = 0;
      rafRef.current = requestAnimationFrame(drawFrameRef.current);
    }
  }, [paused, bgMode]);

  // Keep optional blurred video loop paused whenever hidden or in-game
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    if (!paused && bgMode === "video-blur" && videoUrl) {
      vid.play().catch((err) => {
        console.warn("[Cinder:Video] Autoplay skipped:", err);
      });
    } else {
      vid.pause();
    }
  }, [paused, bgMode, videoUrl]);

  return (
    <div className="bh-bg-canvas" data-bg-mode={bgMode} aria-hidden="true">
      <canvas ref={canvasRef} className="bh-lava-canvas" width={240} height={135} />
      <div className="bh-lava-vignette" />
      <div className="bh-bg-spotlight">
        <div
          className={`bh-bg-spot-layer${spotBuf === 0 ? " is-active" : ""}`}
          style={{ backgroundImage: spotUrls[0] ? `url("${spotUrls[0]}")` : "none" }}
        />
        <div
          className={`bh-bg-spot-layer${spotBuf === 1 ? " is-active" : ""}`}
          style={{ backgroundImage: spotUrls[1] ? `url("${spotUrls[1]}")` : "none" }}
        />
      </div>
      {bgMode === "video-blur" && videoUrl ? (
        <video
          key={videoUrl}
          ref={videoRef}
          className="bh-bg-video"
          src={videoUrl}
          poster={posterUrl || undefined}
          autoPlay
          loop
          muted
          playsInline
        />
      ) : null}
      <div className="bh-bg-scrim" />
    </div>
  );
};
