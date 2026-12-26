import React, { useEffect, useRef, useState } from 'react';
import { Download, Trash2, ExternalLink, Sparkles, CheckCircle2, Crosshair, Upload, ShieldCheck, Loader2 } from 'lucide-react';

import { fetchGeminiDemoFixture } from '../../../lib/video/geminiDemoFixtures';

type Hint = { x: number; y: number };
type Item = {
  id: number;
  file: File;
  originalUrl: string;
  outputUrl?: string;
  output?: Blob;
  width?: number;
  height?: number;
  status: string;
  exact?: boolean;
  showOriginal?: boolean;
  manual?: boolean;
  processing?: boolean;
};

type DetectionResult = { ok: boolean; exact?: boolean; adaptive?: boolean };
async function detectInWorker(pixels: ImageData, hint: Hint | undefined, lossy: boolean): Promise<{ result: DetectionResult; pixels?: ImageData; png?: Blob }> {
  let worker: Worker;
  try { worker = new Worker(new URL('../../../lib/video/geminiImageWorker.js', import.meta.url), { type: 'module' }); }
  catch {
    const { removeSparkleAdaptive } = await import('../../../lib/video/geminiImageEngine.js');
    return { result: removeSparkleAdaptive(pixels.data, pixels.width, pixels.height, hint || null, lossy), pixels };
  }
  const { width, height } = pixels;
  return new Promise((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); worker.terminate(); };
    const timer = window.setTimeout(() => { cleanup(); reject(new Error('Detection took too long. Try again with a smaller image.')); }, 90000);
    worker.onmessage = ({ data }) => {
      cleanup();
      if (data.error) reject(new Error(data.error));
      else if (data.png) resolve({ result: data.result, png: data.png });
      else resolve({ result: data.result, pixels: new ImageData(new Uint8ClampedArray(data.buffer), width, height) });
    };
    worker.onerror = () => { cleanup(); reject(new Error('Image processing could not start. Please retry.')); };
    worker.postMessage({ buffer: pixels.data.buffer, width, height, hint: hint || null, lossy }, [pixels.data.buffer]);
  });
}

function formatFileSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
}

function outputName(name: string) { return name.replace(/\.[^.]+$/, '') + '-no-star.png'; }

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This image could not be opened. Try JPG, PNG or WebP.'));
    image.src = url;
  });
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function GeminiImageRemoverTool({ onShowToast }: { onShowToast: (msg: string) => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const idRef = useRef(0);
  const urlsRef = useRef(new Set<string>());
  const [batchMode, setBatchMode] = useState(false);
  const busyRef = useRef(false);
  const demoControllerRef = useRef<AbortController | null>(null);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const mountedRef = useRef(true);
  const registerUrl = (blob: Blob) => {
    const u = URL.createObjectURL(blob); urlsRef.current.add(u); return u;
  };
  const revoke = (url?: string) => {
    if (url) { URL.revokeObjectURL(url); urlsRef.current.delete(url); }
  };
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      demoControllerRef.current?.abort();
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
      urlsRef.current.clear();
    };
  }, []);

  const patch = (id: number, changes: Partial<Item>) => {
    if (mountedRef.current) setItems(current => current.map(item => item.id === id ? { ...item, ...changes } : item));
  };

  const process = async (item: Item, hint?: Hint) => {
    revoke(item.outputUrl);
    patch(item.id, { output: undefined, outputUrl: undefined, status: 'Detecting the star automatically…', processing: true, manual: false, showOriginal: true });
    try {
      const image = await loadImage(item.originalUrl);
      const width = image.naturalWidth, height = image.naturalHeight;
      if (!width || !height || width * height > 25_000_000) throw Error('Image is too large for safe processing on this device.');
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw Error('Canvas is unavailable on this device.');
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, width, height);
      const { result, pixels: processedPixels, png } = await detectInWorker(pixels, hint, item.file.type !== 'image/png');
      if (!result?.ok) {
        patch(item.id, { width, height, showOriginal: true, manual: true, processing: false, status: 'No confident match. Tap the visible star to select it manually.' });
        return;
      }
      let output = png;
      if (!output) {
        if (!processedPixels) throw Error('PNG export is unavailable.');
        ctx.putImageData(processedPixels, 0, 0);
        output = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export is unavailable.')), 'image/png'));
      }
      canvas.width = canvas.height = 1;
      if (!mountedRef.current) return;
      patch(item.id, {
        width, height, output, processing: false, outputUrl: registerUrl(output), showOriginal: false, manual: false,
        exact: Boolean('exact' in result && result.exact),
        status: result.adaptive ? 'Star auto-detected. Review the result before saving.' : result.exact ? 'Star detected and removed. PNG ready.' : 'Estimated removal ready. Compare before saving.',
      });
    } catch (err) {
      patch(item.id, { status: err instanceof Error ? err.message : 'Could not process photo.', manual: false, processing: false });
    }
  };

  const addFiles = async (files: File[]) => {
    if (!files.length) return;
    if (busyRef.current || demoControllerRef.current) { onShowToast('Wait for the current photo to finish, then choose another.'); return; }
    busyRef.current = true; setBusy(true);
    try {
      for (const file of files) {
        if (file.size > 40 * 1024 * 1024) { onShowToast('Choose an image under 40 MB.'); continue; }
        const item: Item = { id: ++idRef.current, file, originalUrl: registerUrl(file), status: 'Reading photo…', showOriginal: true };
        setItems(current => [...current, item]);
        await process(item);
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  const loadDemo = async () => {
    if (busyRef.current || demoControllerRef.current || items.length) return;
    const controller = new AbortController();
    demoControllerRef.current = controller;
    setLoadingDemo(true);
    try {
      const file = await fetchGeminiDemoFixture('image', controller.signal);
      if (!mountedRef.current || controller.signal.aborted) return;
      // Use exactly the same native file and processing path as customer images.
      demoControllerRef.current = null;
      setLoadingDemo(false);
      await addFiles([file]);
    } catch (error) {
      if (!controller.signal.aborted && mountedRef.current) onShowToast(error instanceof Error ? error.message : 'Public demo unavailable.');
    } finally {
      if (demoControllerRef.current === controller) demoControllerRef.current = null;
      if (mountedRef.current) setLoadingDemo(false);
    }
  };

  const change = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    void addFiles(files);
  };

  const manuallyPick = async (event: React.MouseEvent<HTMLImageElement>, item: Item) => {
    if (!item.manual || busyRef.current || !item.width || !item.height) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const hint = { x: Math.round((event.clientX - rect.left) / rect.width * item.width), y: Math.round((event.clientY - rect.top) / rect.height * item.height) };
    busyRef.current = true; setBusy(true);
    try { await process(item, hint); } finally { busyRef.current = false; setBusy(false); }
  };

  const zip = async () => {
    const ready = items.filter(i => i.output);
    if (ready.length < 2 || busyRef.current) return;
    busyRef.current = true; setBusy(true);
    try {
      const { default: JSZip } = await import('jszip');
      const archive = new JSZip();
      const names = new Set<string>();
      for (const item of ready) {
        let name = outputName(item.file.name), index = 2;
        const base = name;
        while (names.has(name)) name = base.replace(/\.png$/, `-${index++}.png`);
        names.add(name); archive.file(name, item.output!);
      }
      download(await archive.generateAsync({ type: 'blob', compression: 'STORE' }), 'clean-images.zip');
    } catch { onShowToast('ZIP export failed. Save each PNG separately.'); }
    finally { busyRef.current = false; setBusy(false); }
  };

  const ready = items.filter(i => i.output).length;
  const inputStyle = "mx-auto block w-[220px] max-w-full min-h-[48px] rounded-xl bg-indigo-600 p-0 text-[0px] text-transparent cursor-pointer shadow-sm file:w-full file:mr-0 file:rounded-xl file:border-0 file:bg-indigo-600 file:px-5 file:py-3.5 file:text-sm file:font-bold file:leading-6 file:text-white file:cursor-pointer hover:file:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50";
  return <div className="space-y-4">
    <section className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 sm:p-6"
      onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); void addFiles(Array.from(e.dataTransfer.files)); }}>
      <div className="text-center flex flex-col items-center gap-2">
        <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/70 text-indigo-600 dark:text-indigo-200 flex items-center justify-center"><Upload className="w-6 h-6" /></div>
        <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">{items.length ? 'Add another image' : 'Choose an image'}</h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">Auto-detect the Gemini star and preview your result.</p>
      </div>
      <div className="mt-4 text-center space-y-2">
        <input id="gemini-image-file-input" type="file" accept="image/*" multiple={batchMode} aria-label={batchMode ? "Choose multiple images" : "Choose an image"} onChange={change} disabled={busy || loadingDemo} className={inputStyle} />
        <p className="text-xs text-slate-500 dark:text-slate-400">JPG · PNG · WebP · or drag and drop</p>
        {!items.length && <p className="text-xs text-slate-600 dark:text-slate-300">No photo handy? <button type="button" disabled={busy || loadingDemo} onClick={() => void loadDemo()} className="font-semibold text-indigo-600 dark:text-indigo-300 underline underline-offset-2 disabled:opacity-50 min-h-[32px]">{loadingDemo ? 'Loading sample…' : 'Try sample image'}</button> (our simulated test image).</p>}
        <label className="inline-flex items-center justify-center gap-2 min-h-[36px] text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={batchMode} disabled={busy || loadingDemo} onChange={e => setBatchMode(e.target.checked)} className="w-4 h-4 accent-indigo-600" /> Select multiple images
        </label>
      </div>
      <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300" role="status">{busy ? <Loader2 className="size-4 animate-spin text-indigo-600" /> : <ShieldCheck className="size-4 text-emerald-600" />}{busy ? 'Processing locally. Your image is not uploaded.' : 'Private, on-device processing. Original resolution.'}</div>
    </section>
    {ready > 1 && <button type="button" onClick={zip} disabled={busy} className="w-full sm:w-auto inline-flex justify-center items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-white font-semibold text-sm"><Download className="w-4 h-4" /> Download all as ZIP ({ready})</button>}
    {items.map(item => <article key={item.id} className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
      <div className="p-3 sm:p-4 flex items-center justify-between gap-3">
        <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900 dark:text-white">{item.file.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">{item.width ? `${item.width} × ${item.height} px · ${formatFileSize(item.file.size)}` : formatFileSize(item.file.size)}</p></div>
        <button className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" type="button" disabled={busy} aria-label="Remove photo" onClick={() => { revoke(item.originalUrl); revoke(item.outputUrl); setItems(current => current.filter(i => i.id !== item.id)); }}><Trash2 className="w-5 h-5 text-slate-500" /></button>
      </div>
      {item.output && <div className="px-3 sm:px-4 pb-3"><div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-sm font-semibold">
        <button type="button" aria-pressed={!!item.showOriginal} className={`flex-1 py-2 rounded-lg ${item.showOriginal ? 'bg-white dark:bg-slate-950 shadow-sm' : 'text-slate-500'}`} onClick={() => patch(item.id,{showOriginal:true})}>Original</button>
        <button type="button" aria-pressed={!item.showOriginal} className={`flex-1 py-2 rounded-lg ${!item.showOriginal ? 'bg-white dark:bg-slate-950 shadow-sm text-indigo-600 dark:text-indigo-300' : 'text-slate-500'}`} onClick={() => patch(item.id,{showOriginal:false,manual:false})}>Result</button>
      </div></div>}
      <div className="relative bg-slate-100 dark:bg-slate-950">
        <img src={item.showOriginal || !item.outputUrl ? item.originalUrl : item.outputUrl} alt={item.showOriginal ? 'Original photo' : 'Processed photo'}
          onClick={e => void manuallyPick(e, item)} className={`block max-w-full max-h-[60vh] w-auto h-auto mx-auto ${item.manual ? 'cursor-crosshair ring-2 ring-inset ring-indigo-500' : ''}`} />
        {item.processing && <div className="absolute inset-0 bg-slate-950/45 grid place-items-center"><div className="rounded-xl bg-white dark:bg-slate-900 px-4 py-3 font-semibold text-xs flex items-center gap-2"><Loader2 className="w-5 h-5 animate-spin text-indigo-600" /> Detecting watermark…</div></div>}
        {item.manual && !item.processing && <span className="absolute top-2 left-2 rounded-lg px-3 py-2 bg-slate-950/85 text-white text-xs pointer-events-none">Tap the star</span>}
      </div>
      <div className="p-3 sm:p-4 space-y-3">
        <p role="status" className={`flex items-center gap-2 text-sm font-medium ${item.output ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
          {item.output ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Sparkles className="w-4 h-4 shrink-0 text-indigo-500" />}{item.status}
        </p>
        {item.output && <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-2.5"><span className="block text-slate-500 dark:text-slate-400">Input file</span><strong className="text-slate-900 dark:text-white text-sm">{formatFileSize(item.file.size)}</strong></div>
          <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-2.5"><span className="block text-slate-500 dark:text-slate-400">Output PNG</span><strong className="text-slate-900 dark:text-white text-sm">{formatFileSize(item.output.size)}</strong></div>
        </div>}
        {item.output && <button type="button" onClick={() => download(item.output!, outputName(item.file.name))} className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-3 text-sm text-white font-bold"><Download className="w-4 h-4" /> Download PNG</button>}
        {item.width && <button type="button" disabled={busy} onClick={() => patch(item.id, { showOriginal: true, manual: true, status: 'Tap the visible star on this original photo.' })} className="w-full min-h-[42px] inline-flex justify-center items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200"><Crosshair className="w-4 h-4" /> Adjust target manually</button>}
      </div>
    </article>)}
    <p className="text-xs text-slate-500 dark:text-slate-400">Having trouble? <a className="underline inline-flex items-center gap-1" href="/tools/gemini-star-remover.html">Open original standalone tool <ExternalLink className="w-3 h-3" /></a>.</p>
  </div>;
}
