import React, { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, Trash2, ExternalLink, Image as ImageIcon } from 'lucide-react';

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
};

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
  const [pickerNotice, setPickerNotice] = useState('');
  const idRef = useRef(0);
  const urlsRef = useRef(new Set<string>());
  const inputRef = useRef<HTMLInputElement>(null);
  const batchInputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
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
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
      urlsRef.current.clear();
    };
  }, []);

  const patch = (id: number, changes: Partial<Item>) => {
    if (mountedRef.current) setItems(current => current.map(item => item.id === id ? { ...item, ...changes } : item));
  };

  const process = async (item: Item, hint?: Hint) => {
    revoke(item.outputUrl);
    patch(item.id, { output: undefined, outputUrl: undefined, status: 'Processing photo…', manual: false, showOriginal: true });
    try {
      const image = await loadImage(item.originalUrl);
      const width = image.naturalWidth, height = image.naturalHeight;
      if (!width || !height || width * height > 50_000_000) throw Error('Image is too large for safe processing on this device.');
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw Error('Canvas is unavailable on this device.');
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, width, height);
      const { removeSparkle } = await import('../../../lib/video/geminiImageEngine.js');
      // Exact original algorithm, including its manual fallback and
      // PNG-versus-lossy handling. Nothing is uploaded.
      const result = removeSparkle(pixels.data, width, height, hint || null, item.file.type !== 'image/png');
      if (!result?.ok) {
        patch(item.id, { width, height, showOriginal: true, manual: true, status: 'No standard star found. Tap the visible mark on the photo to target it manually.' });
        return;
      }
      ctx.putImageData(pixels, 0, 0);
      const output = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export is unavailable.')), 'image/png'));
      canvas.width = canvas.height = 1;
      if (!mountedRef.current) return;
      patch(item.id, {
        width, height, output, outputUrl: registerUrl(output), showOriginal: false, manual: false,
        exact: Boolean('exact' in result && result.exact),
        status: 'exact' in result && result.exact ? 'Star removed. PNG ready.' : 'Manual estimate ready. Compare the result before saving.',
      });
    } catch (err) {
      patch(item.id, { status: err instanceof Error ? err.message : 'Could not process photo.', manual: false });
    }
  };

  const addFiles = async (files: File[]) => {
    if (!files.length) return;
    if (busyRef.current) { setPickerNotice('Wait for the current photo to finish, then choose another.'); return; }
    busyRef.current = true; setBusy(true);
    setPickerNotice(`${files.length} photo${files.length === 1 ? '' : 's'} selected locally.`);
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

  const change = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    void addFiles(files);
  };

  // The real, visible native HTML file input is the primary control. The
  // optional button invokes the same picker synchronously from a user tap.
  const openNativePicker = () => {
    const input = inputRef.current;
    if (!input) return;
    try {
      if (typeof input.showPicker === 'function') input.showPicker();
      else input.click();
    } catch {
      input.click();
    }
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
  return <div className="space-y-4">
    <div className="rounded-2xl border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3"
      onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); void addFiles(Array.from(e.dataTransfer.files)); }}>
      <label htmlFor="gemini-image-file-input" className="block font-semibold text-sm text-slate-900 dark:text-white">Select a photo</label>
      <input
        id="gemini-image-file-input" ref={inputRef} type="file" accept="image/*"
        aria-label="Select a photo" onChange={change}
        className="block w-full min-h-[48px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-2 text-sm text-slate-800 dark:text-slate-100 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:font-semibold file:text-white"
      />
      <button type="button" onClick={openNativePicker} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white text-sm font-semibold">
        <ImageIcon className="w-4 h-4" /> Open phone gallery / files
      </button>
      <details className="text-xs text-slate-600 dark:text-slate-300">
        <summary className="cursor-pointer min-h-[32px] leading-8 font-medium">Select multiple photos</summary>
        <input ref={batchInputRef} type="file" id="gemini-image-batch-input" accept="image/*" multiple aria-label="Select multiple photos" onChange={change}
          className="block max-w-full w-full min-h-[44px] rounded-lg border border-slate-300 bg-white dark:bg-slate-900 text-sm px-2 py-2 file:mr-2 file:px-3 file:py-2" />
      </details>
      <p className="text-xs text-slate-600 dark:text-slate-300" role="status">{busy ? 'Processing on your device…' : pickerNotice || 'JPG, PNG, WebP · photos stay on your device.'}</p>
    </div>
    {ready > 1 && <button type="button" onClick={zip} disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-3 text-white font-semibold text-sm">Download all as ZIP ({ready})</button>}
    {items.map(item => <article key={item.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-sm font-semibold">{item.file.name}</span>
        <button type="button" disabled={busy} aria-label="Remove photo" onClick={() => { revoke(item.originalUrl); revoke(item.outputUrl); setItems(current => current.filter(i => i.id !== item.id)); }}><Trash2 className="w-5 h-5 text-slate-500" /></button>
      </div>
      <img src={item.showOriginal || !item.outputUrl ? item.originalUrl : item.outputUrl} alt={item.showOriginal ? 'Original photo' : 'Processed photo'}
        onClick={e => void manuallyPick(e, item)}
        className={`block max-w-full max-h-[55vh] w-auto h-auto mx-auto rounded-lg ${item.manual ? 'cursor-crosshair' : ''}`} />
      <p role="status" className={`text-sm ${item.output ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>{item.status}</p>
      <div className="flex flex-wrap gap-2">
        {item.output && <>
          <button type="button" onClick={() => download(item.output!, outputName(item.file.name))} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm text-white font-semibold"><Download className="w-4 h-4" />Download PNG</button>
          <button type="button" onClick={() => patch(item.id, { showOriginal: !item.showOriginal })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{item.showOriginal ? 'Show cleaned' : 'Show original'}</button>
        </>}
        {item.width && <button type="button" disabled={busy} onClick={() => patch(item.id, { showOriginal: true, manual: true, status: 'Tap the visible star on this original photo.' })} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"><RefreshCw className="w-4 h-4" /> Pick star manually</button>}
      </div>
    </article>)}
    <p className="text-xs text-slate-500 dark:text-slate-400">If your in-app browser blocks file selection, open this page in the Chrome or Safari app. The <a className="underline inline-flex items-center gap-1" href="/tools/gemini-star-remover.html">original standalone image tool <ExternalLink className="w-3 h-3" /></a> is also available.</p>
  </div>;
}
