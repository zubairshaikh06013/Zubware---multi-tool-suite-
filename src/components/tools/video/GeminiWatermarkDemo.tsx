import React from 'react';

const ROOT = '/resources/gemini-demo';

/** Public, reproducible test fixtures. No customer files are used. */
export function GeminiWatermarkDemo() {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4" aria-label="Watermark removal demonstration">
      <div className="space-y-1">
        <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Controlled test</span>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">See the visible star before and after</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">This original Zubware illustration has a simulated supported corner sparkle. The processed result is from our actual image engine, zoomed to the same corner. No customer images are used.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
        {[
          { label: 'Before', image: 'before.webp', alt: 'Corner of the test illustration with the simulated white sparkle' },
          { label: 'After', image: 'after.webp', alt: 'The same test illustration corner after local watermark processing' },
        ].map(({label,image,alt}) => (
          <figure key={label} className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800">
            <figcaption className="px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">{label}</figcaption>
            <img src={`${ROOT}/${image}`} width={190} height={190} loading="lazy" decoding="async" alt={alt} className="block w-full aspect-square object-contain" />
          </figure>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-3 text-xs sm:text-sm">
        <a href={`${ROOT}/sample-input.png`} download className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 font-semibold text-indigo-600 dark:text-indigo-300">Download test image</a>
        <a href={`${ROOT}/sample-output.png`} download className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 font-semibold text-indigo-600 dark:text-indigo-300">Download test result</a>
      </div>
      <details className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 sm:p-4">
        <summary className="cursor-pointer font-semibold text-sm text-slate-800 dark:text-slate-100">View the 720p video test (3 seconds)</summary>
        <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">An original animation with a simulated corner sparkle. We exported the processed version through the video tool at 720 × 1280, 24 fps. This demonstration has no audio. The cropped stills show the same frame; light compression traces can remain.</p>
        <div className="grid grid-cols-2 gap-3 mt-3 max-w-md mx-auto">
          {[
            {label:'Original animation', video:'sample-video-input.mp4', corner:'video-input-corner.webp'},
            {label:'Processed MP4', video:'sample-video-output.mp4', corner:'video-output-corner.webp'}
          ].map(({label,video,corner}) => (
            <figure key={video} className="space-y-1">
              <figcaption className="text-xs font-bold text-slate-800 dark:text-slate-200">{label}</figcaption>
              <img src={`${ROOT}/${corner}`} width={180} height={180} loading="lazy" decoding="async" alt={`${label}: zoomed corner at one second`} className="w-full rounded-lg" />
              <video controls playsInline muted preload="none" width={720} height={1280} className="w-full max-h-72 bg-slate-950 rounded-lg" aria-label={label}>
                <source src={`${ROOT}/${video}`} type="video/mp4" />
              </video>
              <a href={`${ROOT}/${video}`} download className="block text-xs text-indigo-600 dark:text-indigo-300 underline">Download MP4</a>
            </figure>
          ))}
        </div>
      </details>
      <p className="text-xs text-slate-500 dark:text-slate-400">Controlled examples show known visible patterns, not a guarantee for every input. Review your own original and output, and follow applicable AI-content disclosure rules.</p>
    </section>
  );
}
