import React, { useEffect, useRef, useState } from "react";
import type { StoreTrailer } from "./bladesTypes";

interface ParsedPlaylist {
  initUrl: string;
  segments: string[];
}

function resolvePlaylistUrl(rel: string, baseUrl: string): string {
  return new URL(rel.trim(), baseUrl).toString();
}

function parseMediaPlaylist(text: string, playlistUrl: string): ParsedPlaylist {
  let initUrl = "";
  const segments: string[] = [];
  const lines = text.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#EXT-X-MAP:")) {
      const m = line.match(/URI="([^"]+)"/i);
      if (m && m[1]) initUrl = resolvePlaylistUrl(m[1], playlistUrl);
      continue;
    }
    if (line.startsWith("#")) continue;
    segments.push(resolvePlaylistUrl(line, playlistUrl));
  }
  return { initUrl, segments };
}

function pickMasterStreams(
  masterText: string,
  masterUrl: string
): {
  videoUrl: string;
  audioUrl: string;
  videoCodec: string;
  audioCodec: string;
} | null {
  const lines = masterText.split(/\r?\n/);
  let audioUrl = "";
  const variants: { url: string; res: string; bw: number; codecs: string }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith("#EXT-X-MEDIA:") && /TYPE=AUDIO/i.test(line)) {
      const m = line.match(/URI="([^"]+)"/i);
      if (m && m[1] && !audioUrl) {
        audioUrl = resolvePlaylistUrl(m[1], masterUrl);
      }
      continue;
    }
    if (line.startsWith("#EXT-X-STREAM-INF:")) {
      const resMatch = line.match(/RESOLUTION=(\d+x\d+)/i);
      const bwMatch = line.match(/BANDWIDTH=(\d+)/i);
      const codecMatch = line.match(/CODECS="([^"]+)"/i);
      let nextUrl = "";
      for (let j = i + 1; j < lines.length; j++) {
        const candidate = lines[j].trim();
        if (!candidate || candidate.startsWith("#")) continue;
        nextUrl = resolvePlaylistUrl(candidate, masterUrl);
        i = j;
        break;
      }
      if (nextUrl) {
        variants.push({
          url: nextUrl,
          res: resMatch ? resMatch[1] : "",
          bw: bwMatch ? Number(bwMatch[1]) : 0,
          codecs: codecMatch ? codecMatch[1] : "",
        });
      }
    }
  }

  if (variants.length === 0) return null;
  const chosen =
    variants.find((v) => v.res === "1280x720") ||
    variants.find((v) => v.res === "854x480") ||
    variants[0];

  const avcMatch = chosen.codecs.match(/avc1\.[^\s,"]+/i);
  const aacMatch = chosen.codecs.match(/mp4a\.[^\s,"]+/i);
  return {
    videoUrl: chosen.url,
    audioUrl,
    videoCodec: avcMatch ? avcMatch[0] : "avc1.640029",
    audioCodec: aacMatch ? aacMatch[0] : "mp4a.40.2",
  };
}

function getBufferedEnd(sb: SourceBuffer): number {
  if (!sb.buffered || sb.buffered.length === 0) return 0;
  return sb.buffered.end(sb.buffered.length - 1);
}

export interface StoreTrailerPlayerProps {
  trailer: StoreTrailer;
  poster: string;
  muted: boolean;
  className?: string;
  onError?: () => void;
}

export const StoreTrailerPlayer: React.FC<StoreTrailerPlayerProps> = ({
  trailer,
  poster,
  muted,
  className,
  onError,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const directUrl = trailer.mp4 || trailer.webm || "";
  const hlsUrl = !directUrl ? trailer.hls || "" : "";
  const [buffering, setBuffering] = useState(Boolean(hlsUrl || directUrl));

  useEffect(() => {
    const v = videoRef.current;
    if (v) v.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (directUrl) {
      setBuffering(true);
      return;
    }
    if (!hlsUrl) {
      setBuffering(false);
      return;
    }
    if (typeof MediaSource === "undefined") {
      console.warn("[Cinder:Trailer] MediaSource unavailable for HLS playback");
      setBuffering(false);
      onErrorRef.current?.();
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    const ac = new AbortController();
    let cancelled = false;
    let objectUrl = "";
    let ms: MediaSource | null = null;
    let wakeResolver: (() => void) | null = null;

    const wake = () => {
      if (wakeResolver) {
        const fn = wakeResolver;
        wakeResolver = null;
        fn();
      }
    };

    const waitForWakeOrAbort = () =>
      new Promise<void>((resolve) => {
        if (cancelled || ac.signal.aborted) {
          resolve();
          return;
        }
        const timer = window.setTimeout(() => {
          if (wakeResolver === onWake) wakeResolver = null;
          resolve();
        }, 700);
        const onWake = () => {
          window.clearTimeout(timer);
          resolve();
        };
        wakeResolver = onWake;
      });

    const onTimeOrSeek = () => wake();
    video.addEventListener("timeupdate", onTimeOrSeek);
    video.addEventListener("seeking", onTimeOrSeek);

    const fetchBytes = async (url: string): Promise<ArrayBuffer> => {
      const resp = await fetch(url, { signal: ac.signal });
      if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
      return resp.arrayBuffer();
    };

    const appendBuf = (sb: SourceBuffer, data: ArrayBuffer): Promise<void> =>
      new Promise<void>((resolve, reject) => {
        if (cancelled || ac.signal.aborted) {
          resolve();
          return;
        }
        const doAppend = () => {
          if (cancelled || ac.signal.aborted) {
            resolve();
            return;
          }
          const onEnd = () => {
            sb.removeEventListener("updateend", onEnd);
            sb.removeEventListener("error", onErr);
            resolve();
          };
          const onErr = (ev: Event) => {
            sb.removeEventListener("updateend", onEnd);
            sb.removeEventListener("error", onErr);
            reject(new Error(`SourceBuffer error: ${ev.type}`));
          };
          sb.addEventListener("updateend", onEnd);
          sb.addEventListener("error", onErr);
          try {
            sb.appendBuffer(data);
          } catch (err) {
            sb.removeEventListener("updateend", onEnd);
            sb.removeEventListener("error", onErr);
            reject(err);
          }
        };

        if (sb.updating) {
          const waitPrev = () => {
            sb.removeEventListener("updateend", waitPrev);
            doAppend();
          };
          sb.addEventListener("updateend", waitPrev);
        } else {
          doAppend();
        }
      });

    const run = async () => {
      setBuffering(true);
      try {
        const masterResp = await fetch(hlsUrl, { signal: ac.signal });
        if (!masterResp.ok) throw new Error(`Master HLS HTTP ${masterResp.status}`);
        const masterText = await masterResp.text();
        if (cancelled) return;

        const chosen = pickMasterStreams(masterText, hlsUrl);
        if (!chosen) throw new Error("No playable HLS video variant found");

        const videoMime = `video/mp4; codecs="${chosen.videoCodec}"`;
        if (!MediaSource.isTypeSupported(videoMime)) {
          throw new Error(`Unsupported video codec: ${videoMime}`);
        }
        const audioMime = `audio/mp4; codecs="${chosen.audioCodec}"`;
        const canAudio = Boolean(chosen.audioUrl && MediaSource.isTypeSupported(audioMime));

        const [videoPlResp, audioPlResp] = await Promise.all([
          fetch(chosen.videoUrl, { signal: ac.signal }),
          canAudio ? fetch(chosen.audioUrl, { signal: ac.signal }) : Promise.resolve(null),
        ]);
        if (!videoPlResp.ok) throw new Error(`Video playlist HTTP ${videoPlResp.status}`);
        const videoPl = parseMediaPlaylist(await videoPlResp.text(), chosen.videoUrl);
        const audioPl =
          audioPlResp && audioPlResp.ok
            ? parseMediaPlaylist(await audioPlResp.text(), chosen.audioUrl)
            : null;
        if (cancelled) return;

        ms = new MediaSource();
        objectUrl = URL.createObjectURL(ms);
        video.src = objectUrl;
        video.muted = muted;

        await new Promise<void>((resolve, reject) => {
          const onOpen = () => {
            ms?.removeEventListener("sourceopen", onOpen);
            resolve();
          };
          const onAbort = () => {
            ms?.removeEventListener("sourceopen", onOpen);
            reject(new Error("aborted"));
          };
          if (cancelled || ac.signal.aborted) {
            reject(new Error("aborted"));
            return;
          }
          ms?.addEventListener("sourceopen", onOpen);
          ac.signal.addEventListener("abort", onAbort, { once: true });
        });
        if (cancelled || !ms || ms.readyState !== "open") return;

        const videoSb = ms.addSourceBuffer(videoMime);
        const audioSb = audioPl && audioPl.initUrl ? ms.addSourceBuffer(audioMime) : null;

        if (videoPl.initUrl) {
          const vInit = await fetchBytes(videoPl.initUrl);
          if (cancelled) return;
          await appendBuf(videoSb, vInit);
        }
        if (audioSb && audioPl?.initUrl) {
          const aInit = await fetchBytes(audioPl.initUrl);
          if (cancelled) return;
          await appendBuf(audioSb, aInit);
        }

        const total = videoPl.segments.length;
        for (let idx = 0; idx < total; idx++) {
          if (cancelled || ac.signal.aborted || !ms || ms.readyState !== "open") return;

          while (!cancelled && !ac.signal.aborted) {
            const ahead = getBufferedEnd(videoSb) - video.currentTime;
            if (idx < 2 || ahead <= 12) break;
            await waitForWakeOrAbort();
          }
          if (cancelled || ac.signal.aborted || !ms || ms.readyState !== "open") return;

          const vChunkPromise = fetchBytes(videoPl.segments[idx]);
          const aChunkPromise =
            audioSb && audioPl && idx < audioPl.segments.length
              ? fetchBytes(audioPl.segments[idx])
              : Promise.resolve(null);

          const [vChunk, aChunk] = await Promise.all([vChunkPromise, aChunkPromise]);
          if (cancelled || !ms || ms.readyState !== "open") return;
          await appendBuf(videoSb, vChunk);
          if (audioSb && aChunk) {
            await appendBuf(audioSb, aChunk);
          }

          if (idx === 0) {
            setBuffering(false);
            video.play().catch((err) => {
              console.warn("[Cinder:Trailer] Autoplay prevented:", err);
            });
          }
        }

        if (!cancelled && ms && ms.readyState === "open") {
          try {
            ms.endOfStream();
          } catch (err) {
            console.warn("[Cinder:Trailer] endOfStream skipped:", err);
          }
        }
        setBuffering(false);
      } catch (err) {
        if (cancelled || ac.signal.aborted) return;
        console.warn("[Cinder:Trailer] HLS playback failed:", err);
        setBuffering(false);
        onErrorRef.current?.();
      }
    };

    run();

    return () => {
      cancelled = true;
      ac.abort();
      wake();
      video.removeEventListener("timeupdate", onTimeOrSeek);
      video.removeEventListener("seeking", onTimeOrSeek);
      try {
        video.pause();
        video.removeAttribute("src");
        video.load();
      } catch (err) {
        console.warn("[Cinder:Trailer] Video cleanup warning:", err);
      }
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [directUrl, hlsUrl]);

  return (
    <>
      <video
        ref={videoRef}
        className={className}
        src={directUrl || undefined}
        poster={poster}
        autoPlay={Boolean(directUrl)}
        muted={muted}
        playsInline
        loop
        onPlaying={() => setBuffering(false)}
        onWaiting={() => setBuffering(true)}
        onError={() => {
          if (directUrl) {
            console.warn("[Cinder:Trailer] Direct video playback failed:", directUrl);
            setBuffering(false);
            onErrorRef.current?.();
          }
        }}
      />
      {buffering ? <div className="bh-sc-trailer-loading">Loading trailer...</div> : null}
    </>
  );
};
