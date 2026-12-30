import { setGdsJpegDpi } from '../../../lib/gdsJpeg';
import { GdsResizeGuide, gdsSizes } from '../../seo/GdsResizeGuide';
import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  Lock,
  Unlock,
  Sliders,
  Crop,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  HardDrive,
  Maximize2
} from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { UniversalFileUpload } from '../../common/UniversalFileUpload';
import { formatBytes } from '../../../lib/pdfUtils';

import { signatureFit, whitenSignaturePaper } from '../../../lib/signatureAppearance';
import { encodeCanvasBlob } from '../../../lib/canvasEncoding';
import { signatureSizeIssue, encodeSignatureJpeg } from '../../../lib/signatureFileSize';

type Unit = 'px' | 'cm' | 'mm' | 'in';

const DPI = 96; // Standard screen/web DPI for conversions

export const SignatureResizerTool: React.FC<{ onShowToast: (msg: string) => void }> = ({ onShowToast }) => {
  const { t } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);

  // Original specs
  const [origWidth, setOrigWidth] = useState(0);
  const [origHeight, setOrigHeight] = useState(0);
  const [origSize, setOrigSize] = useState(0);

  // Dimension settings
  const [unit, setUnit] = useState<Unit>('px');
  const [targetWidth, setTargetWidth] = useState<number>(300);
  const [targetHeight, setTargetHeight] = useState<number>(100);
  const [aspectLocked, setAspectLocked] = useState(true);

  // Options
  const [cropMargins, setCropMargins] = useState(true);
  const [backgroundMode, setBackgroundMode] = useState<'transparent' | 'white'>('transparent');
  const [exportFormat, setExportFormat] = useState<'png' | 'jpeg'>('png');
  const [maxKbLimit, setMaxKbLimit] = useState<number | null>(null);
  const [minKbLimit, setMinKbLimit] = useState<number | null>(null);

  // Output result
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputDataUrl, setOutputDataUrl] = useState<string>('');

  const [preserveShape, setPreserveShape] = useState(true);
  const signature = gdsSizes.signature;
  const gdsSignature = targetWidth === signature.width && targetHeight === signature.height &&
    minKbLimit === signature.min && maxKbLimit === signature.max && exportFormat === 'jpeg' && preserveShape;
  // Retain dimensions intentionally selected before uploading any file.
  const retainSelectedSize = useRef(false);
  const [cleanPaper, setCleanPaper] = useState(false);
  const [paperThreshold, setPaperThreshold] = useState(235);

  const [exportError, setExportError] = useState('');

  const uploadVersion = useRef(0);
  useEffect(() => () => { uploadVersion.current += 1; }, []);

  const handleFileSelected = (files: File[]) => {
    if (!files || files.length === 0) return;
    const selected = files[0];
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type) || !selected.size || selected.size > 25 * 1024 * 1024) {
      onShowToast('Select a JPG, PNG or WebP image up to 25 MB.');
      return;
    }

    const version = ++uploadVersion.current;
    const fail = () => { if (version === uploadVersion.current) onShowToast('Unable to read this image. Try a different JPG, PNG or WebP file.'); };
    const img = new Image();
    const reader = new FileReader();
    reader.onerror = fail;
    img.onerror = fail;
    reader.onload = (e) => {
      img.onload = () => {
        if (version !== uploadVersion.current) return;
        if (img.width * img.height > 16000000 || img.width > 8192 || img.height > 8192) {
          onShowToast('Please use an image up to 16 megapixels and 8192 pixels per side.');
          return;
        }
        setFile(selected);
        setImgElement(img);
        setOrigWidth(img.width);
        setOrigHeight(img.height);
        setOrigSize(selected.size);

        if (!retainSelectedSize.current) {
          setTargetWidth(img.width);
          setTargetHeight(img.height);
        }
        onShowToast(`Image loaded: ${img.width} × ${img.height} px`);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(selected);
  };

  // A synthetic demo image, not a person's signature. Never sent to a server.
  const handleSample = async () => {
    const version = ++uploadVersion.current;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 280;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.fillStyle = '#f3f2ee';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#17274b';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(90, 160);
      ctx.bezierCurveTo(120, 40, 200, 220, 260, 90);
      ctx.bezierCurveTo(300, 40, 280, 200, 400, 130);
      ctx.bezierCurveTo(480, 80, 450, 190, 610, 120);
      ctx.stroke();
      ctx.font = 'bold 34px sans-serif';
      ctx.fillStyle = '#17274b';
      ctx.fillText('DEMO ONLY', 240, 220);
      const blob = await encodeCanvasBlob(canvas, 'image/png', 1);
      if (version === uploadVersion.current) handleFileSelected([new File([blob], 'zubware-demo-only.png', { type: 'image/png' })]);
    } catch {
      if (version === uploadVersion.current) onShowToast('Could not create sample image. Please try again.');
    }
  };

  // Unit conversion helpers
  const toPx = (val: number, u: Unit): number => {
    if (u === 'px') return val;
    if (u === 'in') return Math.round(val * DPI);
    if (u === 'cm') return Math.round((val / 2.54) * DPI);
    if (u === 'mm') return Math.round((val / 25.4) * DPI);
    return val;
  };

  const fromPx = (px: number, u: Unit): number => {
    if (u === 'px') return px;
    if (u === 'in') return Number((px / DPI).toFixed(2));
    if (u === 'cm') return Number(((px / DPI) * 2.54).toFixed(2));
    if (u === 'mm') return Math.round((px / DPI) * 25.4);
    return px;
  };

  const handleWidthChange = (val: number) => {
    const px = toPx(val, unit);
    setTargetWidth(px);
    if (aspectLocked && origWidth > 0 && origHeight > 0) {
      const ratio = origHeight / origWidth;
      setTargetHeight(Math.round(px * ratio));
    }
  };

  const handleHeightChange = (val: number) => {
    const px = toPx(val, unit);
    setTargetHeight(px);
    if (aspectLocked && origWidth > 0 && origHeight > 0) {
      const ratio = origWidth / origHeight;
      setTargetWidth(Math.round(px * ratio));
    }
  };

  const applyPreset = (w: number, h: number) => {
    retainSelectedSize.current = true;
    setUnit('px');
    setAspectLocked(false);
    setTargetWidth(w);
    setTargetHeight(h);
    onShowToast(`Preset set to ${w} × ${h} px`);
  };

  const applyPercentage = (pct: number) => {
    if (!imgElement) return;
    const w = Math.round((origWidth * pct) / 100);
    const h = Math.round((origHeight * pct) / 100);
    setTargetWidth(w);
    setTargetHeight(h);
    onShowToast(`Scaled to ${pct}%`);
  };

  // Generate Resized Image Canvas
  useEffect(() => {
    setOutputBlob(null);
    setOutputDataUrl('');
    setExportError('');
    if (!imgElement) return;
    if (![targetWidth, targetHeight].every(n => Number.isInteger(n) && n >= 1 && n <= 8192) || targetWidth * targetHeight > 16000000) return;
    let cancelled = false;
    let previewUrl = '';

    let sourceCanvas = document.createElement('canvas');
    sourceCanvas.width = imgElement.width;
    sourceCanvas.height = imgElement.height;
    const sCtx = sourceCanvas.getContext('2d');
    if (!sCtx) return;
    sCtx.drawImage(imgElement, 0, 0);
    if (cleanPaper) {
      const pixels = sCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
      whitenSignaturePaper(pixels.data, paperThreshold);
      sCtx.putImageData(pixels, 0, 0);
    }

    let workingCanvas = sourceCanvas;

    // Optional Trim Margin
    if (cropMargins) {
      const imgData = sCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
      const data = imgData.data;
      let minX = sourceCanvas.width;
      let minY = sourceCanvas.height;
      let maxX = 0;
      let maxY = 0;
      let hasContent = false;

      for (let y = 0; y < sourceCanvas.height; y++) {
        for (let x = 0; x < sourceCanvas.width; x++) {
          const idx = (y * sourceCanvas.width + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const a = data[idx + 3];

          // If pixel is not transparent and not pure white
          const isNotWhite = r < 240 || g < 240 || b < 240;
          if (a > 20 && isNotWhite) {
            hasContent = true;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (hasContent) {
        const pad = 8;
        const cropX = Math.max(0, minX - pad);
        const cropY = Math.max(0, minY - pad);
        const cropW = Math.min(sourceCanvas.width - cropX, maxX + 1 + pad - cropX);
        const cropH = Math.min(sourceCanvas.height - cropY, maxY + 1 + pad - cropY);

        const trimmed = document.createElement('canvas');
        trimmed.width = cropW;
        trimmed.height = cropH;
        const tCtx = trimmed.getContext('2d');
        if (tCtx) {
          tCtx.drawImage(sourceCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
          workingCanvas = trimmed;
        }
      }
    }

    // Final Output Canvas with Target Dimensions
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = targetWidth;
    finalCanvas.height = targetHeight;
    const fCtx = finalCanvas.getContext('2d');
    if (!fCtx) return;

    if (backgroundMode === 'white' || exportFormat === 'jpeg') {
      fCtx.fillStyle = '#ffffff';
      fCtx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
    }

    // High quality bicubic scaling
    fCtx.imageSmoothingEnabled = true;
    fCtx.imageSmoothingQuality = 'high';
    const fit = preserveShape ? signatureFit(workingCanvas.width, workingCanvas.height, finalCanvas.width, finalCanvas.height) : { x: 0, y: 0, width: finalCanvas.width, height: finalCanvas.height };
    fCtx.drawImage(workingCanvas, fit.x, fit.y, fit.width, fit.height);

    // Convert to Blob with file size limit check if requested
    const mime = exportFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
    const encode = (quality: number) => encodeCanvasBlob(finalCanvas, mime, quality);
    const result = exportFormat === 'jpeg' ? encodeSignatureJpeg(encode, maxKbLimit) : encode(1);
    result.then(blob => gdsSignature ? setGdsJpegDpi(blob) : blob).then(blob => {
      if (cancelled) return;
      setOutputBlob(blob);
      previewUrl = URL.createObjectURL(blob);
      setOutputDataUrl(previewUrl);
    }).catch(() => {
      if (!cancelled) setExportError('फ़ाइल नहीं बन पाई। छोटा साइज़ चुनें या दूसरी फ़ोटो लगाएँ।');
    });
    return () => {
      cancelled = true;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [imgElement, targetWidth, targetHeight, cropMargins, backgroundMode, exportFormat, maxKbLimit, preserveShape, cleanPaper, paperThreshold, gdsSignature]);

  const sizeIssue = signatureSizeIssue(outputBlob?.size ?? 0, minKbLimit, maxKbLimit);

  const handleDownload = () => {
    if (!outputBlob || !file) return;
    if (signatureSizeIssue(outputBlob.size, minKbLimit, maxKbLimit)) {
      onShowToast('The exported file is outside your selected size range. Check the size warning before downloading.');
      return;
    }
    const ext = exportFormat === 'jpeg' ? 'jpg' : 'png';
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const url = URL.createObjectURL(outputBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}-resized-${targetWidth}x${targetHeight}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    onShowToast('Resized signature downloaded.');
  };

  const handleReset = () => {
    uploadVersion.current += 1;
    setFile(null);
    setImgElement(null);
    setOutputBlob(null);
    setOutputDataUrl('');
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <GdsResizeGuide kind="signature" active={gdsSignature} onApply={() => {
        setUnit('px');
        applyPreset(signature.width, signature.height);
        setPreserveShape(true);
        setExportFormat('jpeg');
        setMinKbLimit(signature.min);
        setMaxKbLimit(signature.max);
      }} />
      <section aria-label="Quick signature resize sizes" className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/20 p-4 space-y-3">
        <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Signature Resize - 10KB, 20KB, 50KB, 100KB</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">Choose a maximum size (1 KB = 1,000 bytes), then upload your signature. Confirm your form's required pixel dimensions and format before submitting.</p>
        <div className="flex flex-wrap gap-2">
          {[10, 20, 50, 100].map(kb => (
            <button key={kb} type="button" onClick={() => { setMinKbLimit(null); setMaxKbLimit(kb); setExportFormat('jpeg'); }}
              className={`px-3 py-2 rounded-xl text-xs font-bold border ${minKbLimit === null && maxKbLimit === kb && exportFormat === 'jpeg' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-slate-700 text-indigo-700 dark:text-indigo-300'}`}>
              Signature under {kb}KB
            </button>
          ))}
          <button type="button" onClick={() => { setMinKbLimit(10); setMaxKbLimit(20); setExportFormat('jpeg'); }}
            className={`px-3 py-2 rounded-xl text-xs font-bold border ${minKbLimit === 10 && maxKbLimit === 20 && exportFormat === 'jpeg' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-slate-700 text-indigo-700 dark:text-indigo-300'}`}>
            Signature between 10KB and 20KB
          </button>
        </div>
        <div className="border-t border-indigo-200/70 dark:border-indigo-800 pt-3 space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Choose dimensions before upload (examples, not official requirements)</p>
          <div className="flex flex-wrap gap-2">
            {[[140, 60], [200, 80], [300, 100]].map(([w, h]) => (
              <button key={w} type="button" onClick={() => { applyPreset(w, h); setPreserveShape(true); }}
                className={`px-3 py-2 rounded-xl text-xs font-bold border ${targetWidth === w && targetHeight === h && !aspectLocked ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-slate-700 text-indigo-700 dark:text-indigo-300'}`}>
                {w} × {h} px
              </button>
            ))}
            <button type="button" onClick={() => { applyPreset(140, 60); setPreserveShape(true); setExportFormat('jpeg'); setMinKbLimit(null); setMaxKbLimit(20); }}
              className="px-3 py-2 rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
              140 × 60 px JPG under 20KB
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300">{minKbLimit !== null ? `Checking ${minKbLimit} KB minimum${maxKbLimit !== null ? ` and ${maxKbLimit} KB maximum` : ''}.` : 'Minimum size is optional.'} A range checks the actual exported bytes; it does not guarantee the image can meet both limits at your required dimensions.</p>
        <nav aria-label="Related form tools" className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold">
          <a href="/image-resizer" className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2">Photo Resize 20KB-50KB</a>
          <a href="/pdf-compressor" className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2">Compress PDF to 200KB</a>
          <a href="/photo-signature-joiner" className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2">Join Photo and Signature</a>
        </nav>
      </section>
      {/* Privacy Notice */}
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-200/60 dark:border-emerald-800/40">
        <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>Files are processed locally in your browser and are not uploaded to Zubware&apos;s servers.</span>
      </div>

      {!imgElement ? (
        <div className="space-y-3">
        <UniversalFileUpload
          accept="image/jpeg,image/png,image/webp"
          multiple={false}
          maxSizeMB={25}
          title="Drop your signature image here to resize"
          subtitle="Supports PNG, JPG, WebP signatures with instant dimension & KB size adjustments"
          fileTypeSupportText="Client-Side • Preserves transparency"
          onFilesSelected={handleFileSelected}
        />
        <div className="text-center">
          <button type="button" onClick={handleSample} className="px-4 py-2 rounded-xl text-sm font-semibold border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950">Try demo signature image</button>
          <p className="text-xs text-slate-500 mt-2">A fictional test image marked DEMO ONLY. Use your own signature for applications.</p>
        </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Controls Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 5 Cols: Resize Parameters */}
            <div className="lg:col-span-5 space-y-5">
              <div className="glass-card p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-600" /> Dimensions
                  </h3>
                  {/* Unit Selector */}
                  <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 text-xs font-bold">
                    {(['px', 'cm', 'mm', 'in'] as Unit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`px-2 py-1 rounded cursor-pointer ${
                          unit === u ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Width & Height Inputs with Lock */}
                <div className="grid grid-cols-5 items-center gap-2">
                  <div className="col-span-2">
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      Width ({unit})
                    </label>
                    <input
                      type="number"
                      aria-label={`Width in ${unit}`}
                      min={0} step={unit === 'px' ? 1 : 0.01}
                      value={fromPx(targetWidth, unit)}
                      onChange={(e) => handleWidthChange(parseFloat(e.target.value) || 0)}
                      className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="col-span-1 flex justify-center pt-5">
                    <button
                      type="button"
                      onClick={() => setAspectLocked(!aspectLocked)}
                      className={`p-2 rounded-xl cursor-pointer ${
                        aspectLocked
                          ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                      title={aspectLocked ? 'Lock Aspect Ratio' : 'Unlock Aspect Ratio'}
                    >
                      {aspectLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="col-span-2">
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      Height ({unit})
                    </label>
                    <input
                      type="number"
                      aria-label={`Height in ${unit}`}
                      min={0} step={unit === 'px' ? 1 : 0.01}
                      value={fromPx(targetHeight, unit)}
                      onChange={(e) => handleHeightChange(parseFloat(e.target.value) || 0)}
                      className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {unit !== 'px' && <p className="text-xs text-slate-500">cm, mm और inch की गणना 96 DPI पर होती है। फ़ॉर्म में pixels दिए हों तो px चुनें।</p>}
                {(![targetWidth, targetHeight].every(n => Number.isInteger(n) && n >= 1 && n <= 8192) || targetWidth * targetHeight > 16000000) && <p role="alert" className="text-xs text-red-600">Enter whole-pixel dimensions from 1 to 8192, up to 16 megapixels total.</p>}
                {/* Scale Percentage Chips */}
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1.5">Quick Scale</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[25, 50, 75, 100, 150, 200].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => applyPercentage(pct)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Official Exam & Form Presets */}
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1.5">Example dimensions — check your form</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPreset(140, 60)}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-left hover:border-indigo-500 text-xs cursor-pointer"
                    >
                      <div className="font-bold text-slate-900 dark:text-white">Compact signature</div>
                      <div className="text-[10px] text-slate-500">140 × 60 px</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(200, 100)}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-left hover:border-indigo-500 text-xs cursor-pointer"
                    >
                      <div className="font-bold text-slate-900 dark:text-white">Wide signature</div>
                      <div className="text-[10px] text-slate-500">200 × 100 px</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(300, 100)}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-left hover:border-indigo-500 text-xs cursor-pointer"
                    >
                      <div className="font-bold text-slate-900 dark:text-white">High-Res Doc</div>
                      <div className="text-[10px] text-slate-500">300 × 100 px</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(120, 40)}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-left hover:border-indigo-500 text-xs cursor-pointer"
                    >
                      <div className="font-bold text-slate-900 dark:text-white">Small Stamp</div>
                      <div className="text-[10px] text-slate-500">120 × 40 px</div>
                    </button>
                  </div>
                </div>

                <hr className="border-slate-200/60 dark:border-slate-800" />

                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <label className="flex gap-2"><input type="checkbox" checked={preserveShape} onChange={e => setPreserveShape(e.target.checked)} /> Keep signature shape — fit inside target dimensions</label>
                  <p>फ़ाइल का pixel size वही रहेगा। यह विकल्प signature को खींचने के बजाय खाली जगह जोड़ता है।</p>
                  <label className="flex gap-2"><input type="checkbox" checked={cleanPaper} onChange={e => setCleanPaper(e.target.checked)} /> Clean light paper background to white</label>
                  {cleanPaper && <label className="block">Paper cutoff: {paperThreshold}<input className="block w-full" type="range" min="180" max="250" value={paperThreshold} onChange={e => setPaperThreshold(Number(e.target.value))} /></label>}
                  <p>Paper cleanup हल्के grey pixels को सफेद करता है। हल्की लिखावट मिटे तो cutoff बढ़ाएँ या इसे बंद करें। Dark shadows नहीं हटेंगे।</p>
                </div>
                {/* Additional Formatting */}
                <div className="space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cropMargins}
                      onChange={(e) => setCropMargins(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Auto-crop empty edges before resizing
                    </span>
                  </label>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Background:</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setBackgroundMode('transparent')}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer font-bold ${
                          backgroundMode === 'transparent' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      >
                        Preserve Transparency
                      </button>
                      <button
                        type="button"
                        onClick={() => setBackgroundMode('white')}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer font-bold ${
                          backgroundMode === 'white' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      >
                        Solid White
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Format:</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setExportFormat('png')}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer font-bold ${
                          exportFormat === 'png' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      >
                        PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportFormat('jpeg')}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer font-bold ${
                          exportFormat === 'jpeg' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      >
                        JPG
                      </button>
                    </div>
                  </div>

                  <section aria-label="Signature upload instructions" className="rounded-xl p-3 bg-indigo-50/70 dark:bg-indigo-950/30 space-y-2">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Signature Resize for Indian Exam Forms</h3>
                    <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      <li>Check the official application notice for signature dimensions, file format and minimum/maximum KB.</li>
                      <li>Upload a clear image of your signature and crop unnecessary white margins if required.</li>
                      <li>Choose the correct width, height and JPG/PNG format. Use a KB limit only if your form specifies one.</li>
                      <li>Review the preview and resulting file size before downloading. An over-limit result cannot be downloaded.</li>
                    </ol>
                    <p className="text-xs text-amber-800 dark:text-amber-300">These are general resizing controls, not verified official SSC, UPSC, IBPS or state-exam presets. Requirements vary by notification and year.</p>
                  </section>

                  {/* Target File Size Cap (KB) */}
                  <div>
                    <label className="block text-xs text-slate-700 dark:text-slate-300 mb-2">
                      Minimum file size (KB, optional)
                      <input type="number" min="1" max="10000" step="1" value={minKbLimit ?? ''} placeholder="No minimum"
                        onChange={e => { const value = Number(e.target.value); setMinKbLimit(e.target.value === '' || !Number.isFinite(value) || value <= 0 ? null : Math.min(10000, Math.round(value))); }}
                        className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-800 p-2 bg-white dark:bg-slate-900" />
                    </label>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      Target File Size Limit (Optional): {maxKbLimit ? `${maxKbLimit} KB` : 'No Limit'}
                    </label>
                    <label className="block text-xs text-slate-700 dark:text-slate-300 mb-2">
                      अधिकतम फ़ाइल साइज़ (KB)
                      <input type="number" min="1" max="10000" step="1" value={maxKbLimit ?? ''}
                        placeholder="कोई सीमा नहीं"
                        onChange={e => {
                          const value = Number(e.target.value);
                          setMaxKbLimit(e.target.value === '' || !Number.isFinite(value) || value <= 0 ? null : Math.min(10000, Math.max(1, Math.round(value))));
                        }}
                        className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-800 p-2 bg-white dark:bg-slate-900" />
                    </label>
                    <p className="text-xs text-slate-500 mb-2">1 KB = 1,000 bytes। सीमा अधिकतम साइज़ है, बिल्कुल उतना साइज़ होने की गारंटी नहीं। JPG में quality घट सकती है; PNG का साइज़ केवल जाँचा जाता है।</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[10, 20, 50, 100].map((kb) => (
                        <button
                          key={kb}
                          type="button"
                          onClick={() => {
                            setMinKbLimit(null);
                            setMaxKbLimit(maxKbLimit === kb ? null : kb);
                            if (maxKbLimit !== kb) setExportFormat('jpeg'); // limit works via JPEG compression
                          }}
                          className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                            maxKbLimit === kb
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          &lt; {kb} KB
                        </button>
                      ))}
                      {maxKbLimit && (
                        <button
                          type="button"
                          onClick={() => { setMinKbLimit(null); setMaxKbLimit(null); }}
                          className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-600 text-xs font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Live Before & After Preview */}
            <div className="lg:col-span-7 space-y-4">
              <div className="glass-card p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Preview & Output Comparison
                  </h4>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold cursor-pointer"
                  >
                    Change Image
                  </button>
                </div>

                {/* Specs Metric Badges */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Original File</span>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {origWidth} × {origHeight} px • {formatBytes(origSize, 2)} ({origSize.toLocaleString()} bytes)
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
                    <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 block mb-0.5">
                      Resized Output
                    </span>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {targetWidth} × {targetHeight} px • {outputBlob ? `${(outputBlob.size / 1000).toFixed(2)} KB (${outputBlob.size.toLocaleString()} bytes)` : '...'}
                    </div>
                  </div>
                </div>

                {/* Preview Box */}
                <div className="p-6 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center min-h-[220px]">
                  {outputDataUrl ? (
                    <img
                      src={outputDataUrl}
                      alt="Resized signature"
                      className="max-h-48 max-w-full object-contain shadow-sm rounded-lg"
                      style={{
                        backgroundColor: backgroundMode === 'white' ? '#ffffff' : 'transparent'
                      }}
                    />
                  ) : (
                    <div role={exportError ? 'alert' : 'status'} className="text-slate-500 text-xs">{exportError || 'Rendering preview...'}</div>
                  )}
                </div>

                {sizeIssue === 'invalid-range' && <p role="alert" className="text-xs font-semibold text-rose-600">Minimum KB must be less than or equal to maximum KB.</p>}
                {outputBlob && sizeIssue === 'below-minimum' && <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">File is below the {minKbLimit} KB minimum. JPG export already uses the highest quality that fits the maximum. Try a more detailed original or remove the minimum only if your form allows it. Required pixel dimensions are unchanged.</p>}
                {outputBlob && sizeIssue === null && (minKbLimit !== null || maxKbLimit !== null) && <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">File size is within your selected limits. Also check dimensions, format and signature clarity.</p>}
                {maxKbLimit && outputBlob && sizeIssue === 'above-maximum' && (
                  <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    File is larger than the selected {maxKbLimit} KB limit. Reduce dimensions to meet the form requirement.
                  </p>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!outputBlob || sizeIssue !== null}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-2 cursor-pointer transition-all disabled:opacity-40"
                  >
                    <Download className="w-4 h-4" /> Download Resized Signature
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
