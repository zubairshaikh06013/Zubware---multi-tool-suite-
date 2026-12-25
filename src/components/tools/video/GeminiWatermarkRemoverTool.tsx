import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Image as ImageIcon,
  Video as VideoIcon,
  Upload,
  Sparkles,
  Download,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Eye,
  Crosshair,
  CheckCircle2,
  X,
  ExternalLink,
  Scale,
} from 'lucide-react';
import {
  applyWatermarkRemovalFullFrame,
  detectWatermarkForVideo,
  type DetectedWatermark,
  type WatermarkHint,
} from '../../../lib/video/geminiWatermarkEngine';
import {
  processVideoWatermarkRemoval,
  type VideoRemovalResult,
} from '../../../lib/video/geminiVideoProcessor';

type ActiveTab = 'image' | 'video';

interface VideoMetaState {
  width: number;
  height: number;
  duration: number;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanVideoFilename(name: string): string {
  return name.replace(/\.[^.]+$/, '') + '-no-star.mp4';
}

function seekVideoTo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const target = Math.max(0, Math.min(Math.max(0, (video.duration || 0) - 0.05), timeSec));
    if (Math.abs(video.currentTime - target) < 0.02 && video.readyState >= 2) {
      resolve();
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, 5000);
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('Could not read a video frame from this file.'));
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
    };
    video.addEventListener('seeked', onSeeked, { once: true });
    video.addEventListener('error', onError, { once: true });
    video.currentTime = target;
  });
}

export function GeminiWatermarkRemoverTool({
  onShowToast,
}: {
  onShowToast: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'video') return 'video';
    }
    return 'image';
  });

  // Keep the supplied HTML byte-for-byte intact. File selection happens in
  // the top-level document so Android Chrome and in-app browsers do not need
  // to open a file chooser from an iframe.
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const iframeResizeRef = useRef<ResizeObserver | null>(null);
  const [iframeHeight, setIframeHeight] = useState(320);
  const [imageReady, setImageReady] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);

  const getImageEngine = useCallback(() => {
    const frameWindow = iframeRef.current?.contentWindow as (Window & {
      addFiles?: (files: File[]) => Promise<void>;
    }) | null;
    return frameWindow && typeof frameWindow.addFiles === 'function'
      ? frameWindow : null;
  }, []);

  const syncIframeThemeAndHeight = useCallback(() => {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc?.documentElement) return;
      doc.documentElement.setAttribute('data-theme',
        document.documentElement.classList.contains('dark') ? 'dark' : 'light');
      const main = doc.querySelector('main');
      // Measure the actual content instead of document.scrollHeight, which
      // includes the iframe's own viewport and can grow on every resize.
      const height = main?.getBoundingClientRect().height || 0;
      if (height > 0) setIframeHeight(Math.max(180, Math.ceil(height + 8)));
    } catch {
      // The standalone link remains usable if the embedded page is blocked.
    }
  }, []);

  useEffect(() => {
    const observer = new MutationObserver(syncIframeThemeAndHeight);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      iframeResizeRef.current?.disconnect();
    };
  }, [syncIframeThemeAndHeight]);

  const handleIframeLoad = useCallback(() => {
    iframeResizeRef.current?.disconnect();
    try {
      const doc = iframeRef.current?.contentDocument;
      const engine = getImageEngine();
      setImageReady(Boolean(engine));
      if (!doc?.body || !engine) return;
      // Hide the duplicate heading and old iframe-only picker in embedded
      // mode. The original standalone document and its source stay unchanged.
      for (const selector of ['main > h1', 'main > .lede', '#drop']) {
        const element = doc.querySelector<HTMLElement>(selector);
        if (element) element.hidden = true;
      }
      const main = doc.querySelector<HTMLElement>('main');
      if (main) {
        main.style.paddingTop = '12px';
        main.style.paddingBottom = '16px';
        const ro = new ResizeObserver(syncIframeThemeAndHeight);
        ro.observe(main);
        iframeResizeRef.current = ro;
      }
      syncIframeThemeAndHeight();
    } catch {
      setImageReady(false);
      // A standalone fallback is always shown below.
    }
  }, [getImageEngine, syncIframeThemeAndHeight]);

  useEffect(() => {
    if (activeTab === 'image') {
      const frame = requestAnimationFrame(syncIframeThemeAndHeight);
      return () => cancelAnimationFrame(frame);
    }
  }, [activeTab, syncIframeThemeAndHeight]);

  const handleImageFiles = async (selected: File[]) => {
    if (imageBusy || !selected.length) return;
    const engine = getImageEngine();
    if (!engine?.addFiles) {
      onShowToast('Image tool is still loading. Try again or open the standalone tool below.');
      return;
    }
    // Some Android providers omit the MIME type. Supply it from the
    // supported filename extension so the original engine accepts the file.
    const imageTypes: Record<string, string> = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
    };
    const files = selected.flatMap(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const type = imageTypes[ext];
      if (file.type.startsWith('image/')) return [file];
      return type ? [new File([file], file.name, { type })] : [];
    });
    if (!files.length) {
      onShowToast('Choose a PNG, JPG or WebP photo.');
      return;
    }
    setImageBusy(true);
    try {
      // The supplied HTML exposes addFiles as a classic-script function.
      // Pass File objects directly, not URLs or network uploads.
      await engine.addFiles(files);
      syncIframeThemeAndHeight();
    } catch {
      onShowToast('Could not open the photos. Try the standalone image tool below.');
    } finally {
      setImageBusy(false);
    }
  };

  // --- Video Tab State ---
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoMeta, setVideoMeta] = useState<VideoMetaState | null>(null);
  const [previewTime, setPreviewTime] = useState<number>(0);
  const [detected, setDetected] = useState<DetectedWatermark | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanMessage, setScanMessage] = useState<string>('');
  const [pickMode, setPickMode] = useState<boolean>(false);
  const [showBefore, setShowBefore] = useState<boolean>(false);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [exportResult, setExportResult] = useState<VideoRemovalResult | null>(null);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [showLicense, setShowLicense] = useState<boolean>(false);

  const hiddenVideoRef = useRef<HTMLVideoElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const beforeFrameRef = useRef<ImageData | null>(null);
  const afterFrameRef = useRef<ImageData | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (exportUrl) URL.revokeObjectURL(exportUrl);
    };
  }, [exportUrl]);

  const paintPreviewCanvas = useCallback(
    (useBefore: boolean, mark: DetectedWatermark | null) => {
      const canvas = previewCanvasRef.current;
      const frame = useBefore ? beforeFrameRef.current : afterFrameRef.current || beforeFrameRef.current;
      if (!canvas || !frame) return;
      if (canvas.width !== frame.width || canvas.height !== frame.height) {
        canvas.width = frame.width;
        canvas.height = frame.height;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.putImageData(frame, 0, 0);

      // Subtle dashed guide on "Before" view so user can verify exact target box
      if (useBefore && mark) {
        const [x0, y0, x1, y1] = mark.box;
        ctx.save();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = Math.max(2, Math.round(frame.width / 400));
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
        ctx.restore();
      }
    },
    [],
  );

  useEffect(() => {
    paintPreviewCanvas(showBefore, detected);
  }, [showBefore, detected, paintPreviewCanvas]);

  const captureCurrentFrame = useCallback((): ImageData | null => {
    const video = hiddenVideoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return null;
    const off = document.createElement('canvas');
    off.width = video.videoWidth;
    off.height = video.videoHeight;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, off.width, off.height);
    return ctx.getImageData(0, 0, off.width, off.height);
  }, []);

  const updatePreviewAtTime = useCallback(
    async (timeSec: number, activeDetection: DetectedWatermark | null) => {
      const video = hiddenVideoRef.current;
      if (!video) return;
      await seekVideoTo(video, timeSec);
      const raw = captureCurrentFrame();
      if (!raw) return;
      beforeFrameRef.current = raw;
      if (activeDetection) {
        const cleaned = new ImageData(new Uint8ClampedArray(raw.data), raw.width, raw.height);
        applyWatermarkRemovalFullFrame(cleaned.data, cleaned.width, cleaned.height, activeDetection, true);
        afterFrameRef.current = cleaned;
      } else {
        afterFrameRef.current = null;
      }
      paintPreviewCanvas(showBefore, activeDetection);
    },
    [captureCurrentFrame, paintPreviewCanvas, showBefore],
  );

  const runAutoDetection = useCallback(
    async (video: HTMLVideoElement, manualHint?: WatermarkHint) => {
      setIsScanning(true);
      setErrorMessage('');
      setScanMessage(
        manualHint
          ? 'Checking tapped position for Gemini watermark…'
          : 'Scanning video frames for the Gemini corner star…',
      );
      try {
        const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
        const sampleTimes = manualHint
          ? [previewTime]
          : [0.15, 0.35, 0.55, 0.75].map(frac => Math.min(Math.max(0, dur - 0.08), dur * frac));

        let bestMatch: DetectedWatermark | null = null;
        let bestFrame: ImageData | null = null;
        let bestTime = sampleTimes[0];

        for (const t of sampleTimes) {
          await seekVideoTo(video, t);
          const frame = captureCurrentFrame();
          if (!frame) continue;
          if (!bestFrame) {
            bestFrame = frame;
            bestTime = t;
          }
          const found = detectWatermarkForVideo(frame.data, frame.width, frame.height, manualHint);
          if (found) {
            const isBetter =
              !bestMatch ||
              (found.exact && !bestMatch.exact) ||
              (found.kind === 'small' && bestMatch.kind === 'small' && found.r < bestMatch.r) ||
              (found.kind === 'big' && bestMatch.kind === 'big' && found.c > bestMatch.c);
            if (isBetter) {
              bestMatch = found;
              bestFrame = frame;
              bestTime = t;
            }
            // Strong exact match found — no need to scan further
            if (found.exact && ((found.kind === 'small' && found.r < 0.25) || (found.kind === 'big' && found.c > 0.45))) {
              break;
            }
          }
        }

        setPreviewTime(bestTime);
        beforeFrameRef.current = bestFrame;
        setDetected(bestMatch);
        setPickMode(!bestMatch);

        if (bestFrame && bestMatch) {
          const cleaned = new ImageData(new Uint8ClampedArray(bestFrame.data), bestFrame.width, bestFrame.height);
          applyWatermarkRemovalFullFrame(cleaned.data, cleaned.width, cleaned.height, bestMatch, true);
          afterFrameRef.current = cleaned;
          setShowBefore(false);
          paintPreviewCanvas(false, bestMatch);
          setScanMessage(
            bestMatch.exact
              ? `Gemini star detected (${bestMatch.size}×${bestMatch.size}px at ${bestMatch.x}, ${bestMatch.y}). Exact reverse alpha blending locked for all frames.`
              : `Custom spot locked at (${bestMatch.x}, ${bestMatch.y}) using neighbor-fill fallback. Hold preview to compare.`,
          );
        } else if (bestFrame) {
          afterFrameRef.current = null;
          setShowBefore(true);
          paintPreviewCanvas(true, null);
          setScanMessage(
            'No standard Gemini star was auto-detected. Tap directly on the watermark in the preview frame to target it manually.',
          );
        }
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to inspect video frames.');
      } finally {
        setIsScanning(false);
      }
    },
    [captureCurrentFrame, paintPreviewCanvas, previewTime],
  );

  const handleVideoFile = (file: File) => {
    if (isProcessing) return;
    if (!file.type.startsWith('video/')) {
      onShowToast('Please select a video file (MP4, WebM, or MOV).');
      return;
    }
    setErrorMessage('');
    setStatusMessage('');
    setExportResult(null);
    if (exportUrl) {
      URL.revokeObjectURL(exportUrl);
      setExportUrl(null);
    }
    setDetected(null);
    setVideoMeta(null);
    setProgress(0);
    setVideoFile(file);
    const nextUrl = URL.createObjectURL(file);
    setVideoUrl(nextUrl);
    onShowToast(`Loaded video: ${file.name}`);
  };

  const handleVideoLoadedMetadata = async () => {
    const video = hiddenVideoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    setVideoMeta({
      width: video.videoWidth,
      height: video.videoHeight,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
    });
    await runAutoDetection(video);
  };

  const handlePreviewCanvasClick = async (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!pickMode || isScanning || isProcessing) return;
    const canvas = previewCanvasRef.current;
    const video = hiddenVideoRef.current;
    if (!canvas || !video) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * canvas.height);
    await runAutoDetection(video, { x, y });
  };

  const handleStartVideoRemoval = async () => {
    if (!videoFile || !videoMeta || !detected || isProcessing) return;
    setIsProcessing(true);
    setErrorMessage('');
    setProgress(0);
    setExportResult(null);
    if (exportUrl) {
      URL.revokeObjectURL(exportUrl);
      setExportUrl(null);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await processVideoWatermarkRemoval(videoFile, detected, videoMeta, {
        signal: controller.signal,
        onProgress: setProgress,
        onStatus: setStatusMessage,
      });
      const outUrl = URL.createObjectURL(result.blob);
      setExportResult(result);
      setExportUrl(outUrl);
      setStatusMessage(
        `Done! Cleaned ${result.frameCount} frames at ${result.width}×${result.height} (${result.fps} fps)${
          result.hasAudio ? (result.audioCopied ? ' with original audio stream copied.' : ' with audio preserved in AAC.') : '.'
        }`,
      );
      onShowToast('Clean MP4 video is ready to download.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Video processing failed.';
      setErrorMessage(msg);
      setStatusMessage('');
    } finally {
      setIsProcessing(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancelProcessing = () => {
    abortControllerRef.current?.abort();
  };

  const handleDownloadMp4 = () => {
    if (!exportUrl || !videoFile) return;
    const a = document.createElement('a');
    a.href = exportUrl;
    a.download = cleanVideoFilename(videoFile.name);
    document.body.appendChild(a);
    a.click();
    a.remove();
    onShowToast(`Saved ${cleanVideoFilename(videoFile.name)}`);
  };

  return (
    <div className="space-y-6">
      {/* Privacy & Authorized Use Banner */}
      <div className="rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
        <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
        <p className="leading-relaxed">
          <strong>Files stay on your device.</strong> Use only media you own or are authorized to edit. This targets visible marks only; hidden SynthID preservation cannot be verified.
        </p>
      </div>

      {/* Mode Switcher Tabs (Image / Video on Same Page) */}
      <div
        role="tablist"
        aria-label="Gemini Watermark Remover Mode"
        className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'image'}
          onClick={() => setActiveTab('image')}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all min-h-[44px] ${
            activeTab === 'image'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ImageIcon className="w-4 h-4 text-amber-500" />
          <span>Image Remover</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'video'}
          onClick={() => setActiveTab('video')}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all min-h-[44px] ${
            activeTab === 'video'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <VideoIcon className="w-4 h-4 text-indigo-500" />
          <span>Video Remover (MP4)</span>
        </button>
      </div>

      {/* TAB 1: IMAGE WATERMARK REMOVER (Unmodified original HTML preserved verbatim) */}
      <div
        role="tabpanel"
        aria-label="Image Watermark Remover"
        className={activeTab === 'image' ? 'block space-y-3' : 'hidden'}
      >
        <label
          className="relative flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/60 px-4 py-5 text-center focus-within:ring-2 focus-within:ring-amber-500 dark:bg-amber-950/20"
          onDragOver={event => event.preventDefault()}
          onDrop={event => {
            event.preventDefault();
            void handleImageFiles(Array.from(event.dataTransfer.files));
          }}
        >
          <input
            id="gemini-image-file-input"
            type="file"
            aria-label="Choose photos"
            accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
            multiple
            disabled={!imageReady || imageBusy}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
            onChange={event => {
              const files = Array.from(event.currentTarget.files || []);
              event.currentTarget.value = '';
              void handleImageFiles(files);
            }}
          />
          <Upload className="h-6 w-6 text-amber-600" />
          <span className="font-bold text-slate-900 dark:text-white">
            {imageBusy ? 'Processing photos…' : imageReady ? 'Choose photos' : 'Loading image tool…'}
          </span>
          <span className="text-xs text-slate-600 dark:text-slate-300">PNG, JPG, WebP · select one or many</span>
        </label>
        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700/80 bg-[#EDF0F5] dark:bg-[#121826] shadow-xs">
          <iframe
            ref={iframeRef}
            src="/tools/gemini-star-remover.html"
            title="Gemini Star Remover — Image Watermark Remover"
            onLoad={handleIframeLoad}
            style={{ height: `${iframeHeight}px` }}
            className="w-full border-0 block transition-[height] duration-200"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 px-1">
          <span>Original single-file image remover preserved unmodified for lossless PNG &amp; batch ZIP export.</span>
          <a
            href="/tools/gemini-star-remover.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <span>Open standalone image tool</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* TAB 2: VIDEO WATERMARK REMOVER (Reuses Exact Reverse Alpha Blending Engine) */}
      <div
        role="tabpanel"
        aria-label="Video Watermark Remover"
        className={activeTab === 'video' ? 'block space-y-6' : 'hidden'}
      >
        {/* Hidden video element used for frame decoding & preview seeking */}
        <video
          ref={hiddenVideoRef}
          src={videoUrl || undefined}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={handleVideoLoadedMetadata}
          className="hidden"
        />

        {/* Upload Dropzone */}
        <div
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleVideoFile(f);
          }}
          className="relative rounded-2xl border-2 border-dashed border-slate-300 focus-within:ring-2 focus-within:ring-amber-500 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-400 bg-slate-50/70 dark:bg-slate-900/60 p-6 sm:p-10 text-center transition-colors"
        >
          <input
            id="gemini-video-file-input"
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            disabled={isProcessing}
            onChange={e => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) handleVideoFile(f);
            }}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
          />
          <label
            htmlFor="gemini-video-file-input"
            className="cursor-pointer flex flex-col items-center gap-3"
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {videoFile ? `Selected: ${videoFile.name}` : 'Select or Drop Your Video'}
              </p>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                MP4, WebM, or MOV · Up to 150 MB · Preserves original resolution, frame rate &amp; audio
              </p>
            </div>
          </label>
        </div>

        {/* Video Frame Preview & Detection Controls */}
        {videoFile && videoMeta && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5 shadow-xs">
            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {videoMeta.width}×{videoMeta.height}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {formatDuration(videoMeta.duration)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {formatBytes(videoFile.size)}
                </span>
                {detected && (
                  <span
                    className={`px-2.5 py-1 rounded-full ${
                      detected.exact
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {detected.exact ? 'Exact Reverse Alpha Blend' : 'Manual Target (Fallback Fill)'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isScanning || isProcessing}
                  onClick={() => setShowBefore(prev => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[36px]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showBefore ? 'Showing Before' : 'Showing After'}</span>
                </button>
                <button
                  type="button"
                  disabled={isScanning || isProcessing}
                  onClick={() => setPickMode(prev => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border min-h-[36px] ${
                    pickMode
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>{pickMode ? 'Tap Star on Frame' : 'Pick Star Manually'}</span>
                </button>
              </div>
            </div>

            {/* Interactive Preview Canvas */}
            <div className="relative rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center">
              <canvas
                ref={previewCanvasRef}
                onClick={handlePreviewCanvasClick}
                onPointerDown={() => {
                  if (!pickMode && detected) setShowBefore(true);
                }}
                onPointerUp={() => {
                  if (!pickMode && detected) setShowBefore(false);
                }}
                onPointerLeave={() => {
                  if (!pickMode && detected) setShowBefore(false);
                }}
                className={`max-h-[55vh] w-auto max-w-full block select-none ${
                  pickMode ? 'cursor-crosshair ring-2 ring-amber-400' : 'cursor-pointer'
                }`}
              />
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold bg-black/70 text-white pointer-events-none">
                {pickMode
                  ? 'Tap directly on the star'
                  : showBefore
                    ? 'Before (Original Frame)'
                    : 'After (Star Removed — Hold to Compare)'}
              </span>
            </div>

            {/* Frame Scrubber */}
            {videoMeta.duration > 0.2 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Inspect frame at timestamp</span>
                  <span className="font-mono">{previewTime.toFixed(2)}s / {videoMeta.duration.toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, videoMeta.duration - 0.05)}
                  step={0.05}
                  value={previewTime}
                  disabled={isProcessing || isScanning}
                  onChange={e => {
                    const nextT = Number(e.target.value);
                    setPreviewTime(nextT);
                    void updatePreviewAtTime(nextT, detected);
                  }}
                  className="w-full accent-indigo-600"
                />
              </div>
            )}

            {/* Scan Status Message */}
            {scanMessage && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{scanMessage}</span>
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={!detected || isScanning || isProcessing}
                onClick={handleStartVideoRemoval}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white shadow-sm transition-colors min-h-[44px]"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing ({progress}%)…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Remove Watermark &amp; Export MP4</span>
                  </>
                )}
              </button>

              {isProcessing && (
                <button
                  type="button"
                  onClick={handleCancelProcessing}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl font-semibold text-sm border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 min-h-[44px]"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              )}
            </div>

            {/* Progress Bar */}
            {(isProcessing || statusMessage) && (
              <div className="space-y-2 pt-1">
                {isProcessing && (
                  <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-200"
                      style={{ width: `${Math.max(3, progress)}%` }}
                    />
                  </div>
                )}
                {statusMessage && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{statusMessage}</p>
                )}
              </div>
            )}

            {/* Error Alert */}
            {errorMessage && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>
        )}

        {/* Exported MP4 Result Card */}
        {exportUrl && exportResult && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5" />
                <span>Clean MP4 Ready</span>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>{exportResult.width}×{exportResult.height}</span>
                <span>·</span>
                <span>{exportResult.fps} fps</span>
                <span>·</span>
                <span>{exportResult.hasAudio ? 'Audio preserved' : 'No audio track'}</span>
                <span>·</span>
                <span>{formatBytes(exportResult.blob.size)}</span>
              </div>
            </div>

            <video
              src={exportUrl}
              controls
              playsInline
              className="w-full max-h-[55vh] rounded-xl bg-black"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownloadMp4}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                <span>Download Clean MP4</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Original Developer Credits & MIT License */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 sm:p-5 text-xs text-slate-600 dark:text-slate-400 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
            <Scale className="w-4 h-4 text-slate-500" />
            <span>Open-Source Credits &amp; MIT License</span>
          </div>
          <button
            type="button"
            onClick={() => setShowLicense(prev => !prev)}
            className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {showLicense ? 'Hide MIT License' : 'View MIT License'}
          </button>
        </div>
        <p className="leading-relaxed">
          Image remover preserved unmodified from the original Sparkle Cleaner tool shared free by{' '}
          <a
            href="https://www.instagram.com/rohitkunte.ai/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-800 dark:text-slate-200 underline underline-offset-2"
          >
            @rohitkunte.ai
          </a>
          . The star opacity maps and reverse alpha blending method are built on open-source work by{' '}
          <a
            href="https://github.com/allenk/GeminiWatermarkTool"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-800 dark:text-slate-200 underline underline-offset-2"
          >
            AllenK (Kwyshell) — GeminiWatermarkTool
          </a>{' '}
          and{' '}
          <a
            href="https://github.com/GargantuaX/gemini-watermark-remover"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-800 dark:text-slate-200 underline underline-offset-2"
          >
            Jad — gemini-watermark-remover
          </a>
          , licensed under the MIT License. Video frame processing on Zubware reuses this exact reverse alpha blending algorithm locally in your browser and targets visible marks only. Hidden SynthID preservation cannot be verified.
        </p>

        {showLicense && (
          <pre className="mt-3 p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] leading-relaxed whitespace-pre-wrap font-mono text-slate-600 dark:text-slate-400">
{`MIT License
Copyright (c) 2024 AllenK (Kwyshell)
Copyright (c) 2025 Jad

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`}
          </pre>
        )}
      </div>
    </div>
  );
}
