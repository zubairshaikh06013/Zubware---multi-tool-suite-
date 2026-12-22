import React from 'react';

export const gdsSizes = {
  photo: { width: 320, height: 400, min: 30, max: 100 },
  signature: { width: 300, height: 120, min: 20, max: 100 },
} as const;

export function centeredCrop(w: number, h: number, ratio: number) {
  const width = Math.min(w, h * ratio);
  const height = Math.min(h, w / ratio);
  return { x: (w - width) / 2, y: (h - height) / 2, width, height };
}

type Props = { kind: keyof typeof gdsSizes; onApply?: () => void; active?: boolean; disabled?: boolean };
export function GdsResizeGuide({ kind, onApply, active, disabled }: Props) {
  const photo = kind === 'photo';
  const size = gdsSizes[kind];
  return (
    <section id="gds" aria-label="India Post GDS resize settings" className="rounded-2xl border border-indigo-200 dark:border-indigo-800 p-4 space-y-2 text-sm">
      <h2 className="font-bold text-base">India Post GDS {kind} resizer</h2>
      <p>July 2026 Schedule II · 96 DPI · JPG {size.min}–{size.max} KB · Recommended {size.width} × {size.height} px</p>
      {onApply && <button type="button" disabled={disabled} aria-pressed={!!active} onClick={onApply}
        className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 min-h-11 text-white font-semibold disabled:opacity-50">
        {active ? 'GDS settings applied' : 'Apply GDS ' + kind + ' settings'}
      </button>}
      <details>
        <summary className="cursor-pointer font-semibold py-2">Check your {kind} before uploading</summary>
        <p>{photo
          ? 'The preset crops from the centre to 4:5. Use a centred portrait with a light background. Check that your entire face is visible and fills roughly 70–80% of the photo.'
          : 'Use black or blue ink on white paper. The 5:2 canvas keeps the pen strokes in proportion. Check both ends of your signature for clipping.'}</p>
        <p className="mt-2">Check the exported KB size. If it is too small, start with a clearer original. The GDS preset writes 96 DPI to the JPG, within the 72–150 DPI range. Check the latest notice before applying.</p>
        <a className="underline" href="https://www.indiapost.gov.in/gdsonlineengagement/pdf/descriptive-notification.pdf#page=23" target="_blank" rel="noopener noreferrer">India Post notification, pages 22–23 (PDF)</a>
      </details>
      <a className="block underline text-indigo-700 dark:text-indigo-300" href={photo ? '/signature-resizer#gds' : '/image-resizer#gds'}>
        {photo ? 'Resize the signature separately (20–100 KB)' : 'Resize the photo separately (30–100 KB)'}
      </a>
    </section>
  );
}
