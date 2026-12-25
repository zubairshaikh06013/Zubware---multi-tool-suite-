import { FFmpeg } from '@ffmpeg/ffmpeg';
import {
  applyWatermarkRemovalToRoi,
  computeTightRoi,
  type DetectedWatermark,
} from './geminiWatermarkEngine';

const ENGINE_BASE = '/video-engine/0.12.10';
const MAX_INPUT_BYTES = 150 * 1024 * 1024; // 150 MB browser safety cap
const MAX_ROI_BUFFER_BYTES = 220 * 1024 * 1024; // Keep mobile Safari/Chrome well below OOM

export interface VideoProbeInfo {
  width: number;
  height: number;
  fps: number;
  duration: number;
  hasAudio: boolean;
}

export interface VideoRemovalResult {
  blob: Blob;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
  frameCount: number;
  audioCopied: boolean;
}

export interface VideoRemovalCallbacks {
  signal: AbortSignal;
  onProgress: (percent: number) => void;
  onStatus: (message: string) => void;
}

function safeExt(filename: string): string {
  const m = /\.([a-z0-9]{2,5})$/i.exec(filename);
  return m ? m[1].toLowerCase() : 'mp4';
}

function parseProbeLogs(logs: string[], fallback: { width: number; height: number; duration: number }): VideoProbeInfo {
  const joined = logs.join('\n');
  let width = fallback.width;
  let height = fallback.height;
  let fps = 30;
  let duration = fallback.duration;
  const hasAudio = /Stream #\d+:\d+[^:\n]*:\s*Audio:/i.test(joined);

  const durMatch = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(joined);
  if (durMatch) {
    const parsed = Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3]);
    if (Number.isFinite(parsed) && parsed > 0) duration = parsed;
  }

  const videoLine = logs.find(line => /Stream #\d+:\d+[^:\n]*:\s*Video:/i.test(line)) || '';
  const dimMatch = /,\s*(\d{2,5})x(\d{2,5})(?:\s|,|\[)/.exec(videoLine);
  if (dimMatch) {
    const pw = Number(dimMatch[1]);
    const ph = Number(dimMatch[2]);
    if (pw > 0 && ph > 0) {
      width = pw;
      height = ph;
    }
  }

  const fpsMatch = /(\d+(?:\.\d+)?)\s*(?:fps|tbr)\b/i.exec(videoLine);
  if (fpsMatch) {
    const parsedFps = Number(fpsMatch[1]);
    if (Number.isFinite(parsedFps) && parsedFps >= 1 && parsedFps <= 240) {
      fps = parsedFps;
    }
  }

  return { width, height, fps, duration, hasAudio };
}

/**
 * Loads Zubware's local split-WASM FFmpeg core (single-threaded, no SharedArrayBuffer required,
 * fully compatible with Cloudflare Pages' 25 MiB asset limit and mobile browsers).
 */
async function loadLocalFfmpeg(
  signal: AbortSignal,
  onStatus: (msg: string) => void,
): Promise<{ ffmpeg: FFmpeg; wasmURL: string }> {
  const ffmpeg = new FFmpeg();
  const downloadAbort = new AbortController();
  const onAbort = () => {
    downloadAbort.abort();
    ffmpeg.terminate();
  };
  signal.addEventListener('abort', onAbort, { once: true });

  try {
    signal.throwIfAborted();
    onStatus('Loading local video engine (~31 MB on first use). Your video stays on this device.');
    const manifestRes = await fetch(`${ENGINE_BASE}/manifest.json`, { signal: downloadAbort.signal });
    if (!manifestRes.ok) {
      throw new Error('Could not load the local video engine. Check your connection and retry.');
    }
    const manifest = (await manifestRes.json()) as { parts: string[]; bytes: number };
    const buffers = await Promise.all(
      manifest.parts.map(async name => {
        const res = await fetch(`${ENGINE_BASE}/${name}`, { signal: downloadAbort.signal });
        if (!res.ok) throw new Error('Video engine download failed. Retry with a stable connection.');
        return res.arrayBuffer();
      }),
    );
    const wasmBlob = new Blob(buffers, { type: 'application/wasm' });
    if (wasmBlob.size !== manifest.bytes) {
      throw new Error('Video engine download was incomplete. Please retry.');
    }
    const wasmURL = URL.createObjectURL(wasmBlob);
    signal.throwIfAborted();
    await ffmpeg.load({
      classWorkerURL: `${ENGINE_BASE}/worker.js`,
      coreURL: `${location.origin}${ENGINE_BASE}/ffmpeg-core.js`,
      wasmURL,
    });
    return { ffmpeg, wasmURL };
  } finally {
    signal.removeEventListener('abort', onAbort);
  }
}

/**
 * Removes the detected Gemini corner watermark from every frame of a video locally in the browser
 * using exact reverse alpha blending on the tight watermark ROI, preserving original resolution,
 * frame rate, and audio track in an MP4 export.
 */
export async function processVideoWatermarkRemoval(
  file: File,
  detected: DetectedWatermark,
  fallbackMeta: { width: number; height: number; duration: number },
  callbacks: VideoRemovalCallbacks,
): Promise<VideoRemovalResult> {
  const { signal, onProgress, onStatus } = callbacks;
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Browser video processing supports files up to 150 MB. Trim or choose a smaller clip.');
  }

  let ffmpeg: FFmpeg | undefined;
  let wasmURL: string | undefined;
  const abortHandler = () => {
    ffmpeg?.terminate();
  };
  signal.addEventListener('abort', abortHandler, { once: true });

  const inputName = `input.${safeExt(file.name)}`;
  const roiRawName = 'roi.raw';
  const roiCleanName = 'roi_clean.raw';
  const outputName = 'output.mp4';

  try {
    onProgress(3);
    const loaded = await loadLocalFfmpeg(signal, onStatus);
    ffmpeg = loaded.ffmpeg;
    wasmURL = loaded.wasmURL;

    signal.throwIfAborted();
    onProgress(10);
    onStatus('Reading video metadata locally…');
    await ffmpeg.writeFile(inputName, new Uint8Array(await file.arrayBuffer()));

    // 1) Probe exact resolution, FPS, duration, and audio presence
    const probeLogs: string[] = [];
    const logListener = ({ message }: { message: string }) => {
      probeLogs.push(message);
    };
    ffmpeg.on('log', logListener);
    await ffmpeg.exec(['-i', inputName]).catch(() => 1);
    ffmpeg.off('log', logListener);

    const probe = parseProbeLogs(probeLogs, fallbackMeta);
    const width = probe.width || fallbackMeta.width;
    const height = probe.height || fallbackMeta.height;
    const duration = probe.duration || fallbackMeta.duration || 1;
    const roi = computeTightRoi(detected, width, height);

    const frameBytes = roi.w * roi.h * 4;
    const estFrames = Math.max(1, Math.ceil(duration * probe.fps));
    if (frameBytes * estFrames > MAX_ROI_BUFFER_BYTES) {
      throw new Error(
        'This video is too long for in-browser frame memory. Try a shorter clip (under ~2 minutes at 30fps).',
      );
    }

    // 2) Extract ONLY the tight watermark ROI patch as raw RGBA frames
    signal.throwIfAborted();
    onProgress(15);
    onStatus(`Extracting ${roi.w}×${roi.h} watermark region across frames…`);

    let currentPhase: 'extract' | 'encode' = 'extract';
    ffmpeg.on('progress', ({ time }) => {
      if (!Number.isFinite(time) || time < 0) return;
      const frac = Math.min(1, Math.max(0, time / 1e6 / duration));
      if (currentPhase === 'extract') {
        onProgress(15 + Math.round(frac * 25)); // 15 -> 40%
      } else {
        onProgress(65 + Math.round(frac * 33)); // 65 -> 98%
      }
    });

    const extractCode = await ffmpeg.exec(
      [
        '-i',
        inputName,
        '-map',
        '0:v:0',
        '-vf',
        `crop=${roi.w}:${roi.h}:${roi.x}:${roi.y}`,
        '-vsync',
        '0',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        roiRawName,
      ],
      6 * 60 * 1000,
    );
    if (extractCode !== 0) {
      throw new Error('Could not decode video frames in this browser. Try a standard H.264 MP4 clip.');
    }

    signal.throwIfAborted();
    const rawData = await ffmpeg.readFile(roiRawName);
    if (!(rawData instanceof Uint8Array) || rawData.length < frameBytes) {
      throw new Error('No video frames were extracted from this file.');
    }
    await ffmpeg.deleteFile(roiRawName).catch(() => {});

    // 3) Run exact reverse alpha blending on every single ROI frame
    const frameCount = Math.floor(rawData.length / frameBytes);
    onProgress(42);
    onStatus(`Removing Gemini star from ${frameCount} frames (reverse alpha blending)…`);

    for (let f = 0; f < frameCount; f++) {
      signal.throwIfAborted();
      const offset = f * frameBytes;
      const frameView = rawData.subarray(offset, offset + frameBytes);
      applyWatermarkRemovalToRoi(frameView, roi.w, roi.h, roi.x, roi.y, detected, true);
      if ((f & 31) === 31) {
        onProgress(42 + Math.round(((f + 1) / frameCount) * 20)); // 42 -> 62%
        await new Promise(r => setTimeout(r, 0));
      }
    }

    signal.throwIfAborted();
    onProgress(64);
    onStatus('Compositing cleaned frames and preserving original resolution, FPS & audio…');
    await ffmpeg.writeFile(roiCleanName, rawData);

    // Derive exact frame rate for the raw ROI stream so overlay stays 1-to-1 frame-locked
    const measuredFps = duration > 0 ? frameCount / duration : probe.fps;
    const effectiveFps =
      Math.abs(measuredFps - probe.fps) <= Math.max(0.8, probe.fps * 0.03)
        ? probe.fps
        : Number(measuredFps.toFixed(3));
    const fpsStr = String(effectiveFps);

    // Ensure even dimensions for yuv420p compatibility if input happens to have odd dimensions
    const needsEvenPad = width % 2 !== 0 || height % 2 !== 0;
    const filterGraph = needsEvenPad
      ? `[0:v][1:v]overlay=${roi.x}:${roi.y}:eof_action=pass,pad=ceil(iw/2)*2:ceil(ih/2)*2`
      : `[0:v][1:v]overlay=${roi.x}:${roi.y}:eof_action=pass`;

    const buildEncodeArgs = (audioCodecArgs: string[]) => [
      '-i',
      inputName,
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${roi.w}x${roi.h}`,
      '-r',
      fpsStr,
      '-i',
      roiCleanName,
      '-filter_complex',
      filterGraph,
      '-map',
      '0:a:0?',
      '-r',
      fpsStr,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '18',
      '-pix_fmt',
      'yuv420p',
      ...audioCodecArgs,
      '-movflags',
      '+faststart',
      outputName,
    ];

    currentPhase = 'encode';
    let audioCopied = probe.hasAudio;
    let encodeCode = await ffmpeg.exec(buildEncodeArgs(['-c:a', 'copy']), 8 * 60 * 1000);

    // If audio stream copy fails (e.g. WebM Opus or PCM audio into MP4), re-encode audio to AAC
    if (encodeCode !== 0 && probe.hasAudio) {
      signal.throwIfAborted();
      audioCopied = false;
      onStatus('Converting audio track to AAC for universal MP4 playback…');
      await ffmpeg.deleteFile(outputName).catch(() => {});
      encodeCode = await ffmpeg.exec(buildEncodeArgs(['-c:a', 'aac', '-b:a', '192k']), 8 * 60 * 1000);
    }

    if (encodeCode !== 0) {
      throw new Error('MP4 export failed or timed out. Try a shorter clip or standard MP4 video.');
    }

    signal.throwIfAborted();
    const outData = await ffmpeg.readFile(outputName);
    if (!(outData instanceof Uint8Array) || outData.length === 0) {
      throw new Error('The encoder produced an empty MP4 file.');
    }

    onProgress(100);
    return {
      blob: new Blob([new Uint8Array(outData)], { type: 'video/mp4' }),
      width,
      height,
      fps: effectiveFps,
      hasAudio: probe.hasAudio,
      frameCount,
      audioCopied,
    };
  } catch (err) {
    if (signal.aborted) {
      throw new Error('Video processing cancelled.');
    }
    throw err instanceof Error
      ? err
      : new Error('Local video watermark removal failed. Try another clip.');
  } finally {
    signal.removeEventListener('abort', abortHandler);
    ffmpeg?.terminate();
    if (wasmURL) URL.revokeObjectURL(wasmURL);
  }
}
