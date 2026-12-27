export type GeminiImageFormat = 'png' | 'jpeg' | 'webp';
export const GEMINI_IMAGE_FORMATS = {
  png: { mime: 'image/png', label: 'PNG', extension: 'png' },
  jpeg: { mime: 'image/jpeg', label: 'JPG', extension: 'jpg' },
  webp: { mime: 'image/webp', label: 'WebP', extension: 'webp' },
} as const;
export const GEMINI_IMAGE_QUALITY = 0.92;

export function geminiImageOutputName(name: string, format: GeminiImageFormat = 'png') {
  return (name.replace(/\.[^.]+$/, '') || 'image') + '-no-star.' + GEMINI_IMAGE_FORMATS[format].extension;
}

export function geminiInspectionCrop(width: number, height: number, target: { x: number; y: number; size: number }) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
      ![target.x, target.y, target.size].every(Number.isFinite) || target.size <= 0) return null;
  const side = Math.max(1, Math.min(width, height, Math.round(Math.max(120, target.size * 3))));
  const x = Math.max(0, Math.min(width - side, Math.round(target.x - side / 2)));
  const y = Math.max(0, Math.min(height - side, Math.round(target.y - side / 2)));
  return { x, y, side };
}

/** Convert the lossless processed master, never the original, and keep its decoded dimensions. */
export async function encodeGeminiImage(image: HTMLImageElement, format: Exclude<GeminiImageFormat, 'png'>): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx || !canvas.width || !canvas.height) throw new Error('Image export is unavailable.');
    // JPEG has no alpha channel: use white instead of a surprise black background.
    if (format === 'jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.drawImage(image, 0, 0);
    const mime = GEMINI_IMAGE_FORMATS[format].mime;
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob?.type === mime && blob.size > 0
        ? resolve(blob)
        : reject(new Error(GEMINI_IMAGE_FORMATS[format].label + ' export is not supported by this browser. PNG is still available.')),
      mime, GEMINI_IMAGE_QUALITY));
  } finally {
    canvas.width = canvas.height = 1;
  }
}
