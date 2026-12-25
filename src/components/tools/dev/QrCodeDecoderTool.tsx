import React, { useState, useRef, useEffect } from 'react';
import { QrCode, Upload, Copy, Check, AlertCircle, Trash2, Link } from 'lucide-react';
import jsQR from 'jsqr';

export const QrCodeDecoderTool: React.FC<{ onShowToast: (msg: string) => void }> = ({ onShowToast }) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [decodedData, setDecodedData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [sampleType, setSampleType] = useState<'text' | 'url' | 'wifi'>('text');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scanRunRef = useRef(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    scanRunRef.current++;
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
  }, []);

  const resetCopy = () => {
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = null;
    setCopied(false);
  };

  const decodeQrImage = (file: File) => {
    const run = ++scanRunRef.current;
    const isCurrent = () => run === scanRunRef.current;
    const fail = (message: string) => {
      if (!isCurrent()) return;
      setScanning(false);
      setError(message);
    };
    resetCopy();
    setImageSrc(null);
    setError(null);
    setDecodedData(null);
    setScanning(false);
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file containing a QR code.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Image is too large. Choose an image smaller than 15 MB.');
      return;
    }

    setScanning(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      if (!isCurrent()) return;
      const src = e.target?.result as string;
      setImageSrc(src);

      const img = new Image();
      img.onload = () => {
        if (!isCurrent()) return;
        const canvas = canvasRef.current || document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          fail('Could not initialize 2D canvas context.');
          return;
        }

        if (!img.width || !img.height || img.width * img.height > 24_000_000) {
          fail('Image dimensions are too large to scan safely. Resize the image and try again.');
          return;
        }
        canvas.width = img.width;
        canvas.height = img.height;
        let code;
        try {
          ctx.drawImage(img, 0, 0, img.width, img.height);
          const imageData = ctx.getImageData(0, 0, img.width, img.height);
          code = jsQR(imageData.data, imageData.width, imageData.height);
        } catch {
          fail('Unable to read this image. Try a clearer PNG or JPEG screenshot.');
          return;
        }

        setScanning(false);
        if (code && code.data) {
          setDecodedData(code.data);
          onShowToast('Successfully decoded QR Code!');
        } else {
          setError('No valid QR code detected in the uploaded image.');
        }
      };
      img.onerror = () => fail('Could not load this image. Try PNG, JPEG or WebP.');
      img.src = src;
    };
    reader.onerror = () => fail('Could not read the selected file. Please try again.');
    reader.readAsDataURL(file);
  };

  const trySample = async () => {
    const run = ++scanRunRef.current;
    setScanning(true);
    setError(null);
    setDecodedData(null);
    setImageSrc(null);
    resetCopy();
    try {
      const { default: QRCode } = await import('qrcode');
      if (run !== scanRunRef.current) return;
      const sample = document.createElement('canvas');
      const payloads = { text: 'Zubware sample: QR code read successfully', url: 'https://example.com/', wifi: 'WIFI:T:WPA;S:SampleNetwork;P:example-only;;' };
      await QRCode.toCanvas(sample, payloads[sampleType], { width: 320, margin: 4 });
      sample.toBlob(blob => {
        if (run !== scanRunRef.current) return;
        if (blob) decodeQrImage(new File([blob], 'sample.png', { type: 'image/png' }));
        else {
          setScanning(false);
          setError('Sample unavailable. Choose an image instead.');
        }
      }, 'image/png');
    } catch {
      if (run !== scanRunRef.current) return;
      setScanning(false);
      setError('Could not load the sample. Choose an image instead.');
    }
  };

  const handleCopy = () => {
    if (!decodedData) return;
    const run = scanRunRef.current;
    navigator.clipboard.writeText(decodedData).then(() => {
      if (run !== scanRunRef.current) return;
      resetCopy();
      setCopied(true);
      onShowToast('Copied decoded QR content!');
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      if (run === scanRunRef.current) setError('Clipboard access was blocked. Select the decoded text and copy it manually.');
    });
  };

  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <QrCode className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            QR Code Scanner for Screenshots and Images
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Choose a saved image on your phone or paste a screenshot on your computer. The scan runs in your browser without using the camera.
          </p>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Dropzone */}
        <div className="space-y-4">
          <label htmlFor="qr-decoder-image" className="text-xs font-bold text-slate-700 dark:text-slate-300">Upload Image File</label>
          <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) decodeQrImage(file); }} className="glass-card p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-500 transition-all text-center space-y-3 cursor-pointer relative">
            <input
              id="qr-decoder-image"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) decodeQrImage(file);
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Choose or drop a QR code image</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Supports common browser-readable image formats; maximum 15 MB</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div tabIndex={0} role="group" aria-label="Paste a QR screenshot"
              className="flex-1 min-w-40 rounded-xl border border-dashed border-indigo-400 p-3 text-sm focus:ring-2 focus:ring-indigo-500"
              onPaste={event => {
                const file = Array.from(event.clipboardData.files).find(item => item.type.startsWith('image/'));
                event.preventDefault();
                if (file) decodeQrImage(file);
                else onShowToast('Copy an image first, then paste here.');
              }}>
              Click here and paste a screenshot (Ctrl+V or ⌘V)
            </div>
            <label className="text-sm font-semibold">Sample QR type
              <select aria-label="Sample QR type" value={sampleType} onChange={e=>setSampleType(e.target.value as typeof sampleType)} className="ml-2 p-2 rounded-lg border bg-white dark:bg-slate-900">
                <option value="text">Plain text</option><option value="url">Example website</option><option value="wifi">Fictional Wi-Fi data</option>
              </select>
            </label>
            <button type="button" disabled={scanning} onClick={trySample}
              className="min-h-11 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50">
              Scan a sample QR
            </button>
          </div>
          {imageSrc && (
            <div className="p-4 glass-card rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img src={imageSrc} alt="Uploaded QR" className="w-16 h-16 object-contain rounded-xl border" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">QR Code Image</span>
              </div>
              <button
                onClick={() => {
                  scanRunRef.current++;
                  resetCopy();
                  setScanning(false);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                  setImageSrc(null);
                  setDecodedData(null);
                  setError(null);
                  onShowToast('Cleared uploaded image');
                }}
                aria-label="Clear uploaded QR image"
                className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-xl cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Decoded Output */}
        <div className="space-y-4" aria-busy={scanning} aria-live="polite">
          <label className="text-xs font-bold text-indigo-600 dark:text-indigo-400">QR scan result</label>

          {scanning && <p role="status" className="text-sm text-slate-500">Reading QR image…</p>}
          {error && (
            <div role="alert" className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              {error}
            </div>
          )}

          {decodedData ? (
            <div className="glass-card p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 font-mono text-xs break-all leading-relaxed text-slate-900 dark:text-white border border-slate-200/60 dark:border-slate-800">
                {decodedData}
              </div>

              <div className="flex items-center justify-end gap-2">
                {/^https?:\/\//i.test(decodedData) && (
                  <a
                    href={decodedData}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Link className="w-3.5 h-3.5" /> Open Link
                  </a>
                )}
                <button
                  onClick={handleCopy}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Decoded Text'}
                </button>
              </div>
            </div>
          ) : (
            !error && (
              <div className="p-8 text-center text-xs text-slate-400 font-bold glass-card rounded-2xl border border-slate-200/80 dark:border-slate-800">
                Upload a QR code image to display the decoded text or payload URL here.
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
