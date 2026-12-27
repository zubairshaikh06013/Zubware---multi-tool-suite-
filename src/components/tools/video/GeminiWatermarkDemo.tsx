import React from 'react';

const ROOT = '/resources/gemini-demo';

/** Public, reproducible test fixtures. No customer files are used. */
export function GeminiWatermarkDemo() {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4" aria-label="Watermark removal demonstration">
      <section className="rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900 p-3 sm:p-5 space-y-4" aria-labelledby="gemini-quick-guide-title">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Quick start</span>
          <h2 id="gemini-quick-guide-title" className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white">How to use Gemini Watermark Remover</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Follow these three illustrated steps, or watch the 13-second preview. The illustrations show the controls to look for above.</p>
        </div>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_250px] items-start">
          <ol className="grid gap-3 md:grid-cols-3">
            {[
              { title: 'Choose your file', image: 'guide-choose.svg', alt: 'Illustration of the image and video upload controls with the Choose File button', text: 'Select the Image or Video tab, tap Choose File and select your own authorized media. You can also try the built-in sample.' },
              { title: 'Check the preview', image: 'guide-preview.svg', alt: 'Original and processed sample corners side by side', text: 'The tool checks for the visible corner mark. Compare Original and Result, inspect the detected image area enlarged, or switch Showing Before and Showing After on video. Adjust the target manually if needed.' },
              { title: 'Export and download', image: 'guide-download.svg', alt: 'Illustration of Download PNG, Remove Watermark and Export MP4, and Download Clean MP4 controls', text: 'For images, keep PNG or choose JPG/WebP, then tap Download. For videos, tap Remove Watermark & Export MP4, wait until ready, then tap Download Clean MP4.' },
            ].map(({title,image,alt,text},index) => (
              <li key={title} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2">
                <img src={`${ROOT}/${image}`} width={600} height={340} loading="lazy" decoding="async" alt={alt} className="block w-full rounded-lg bg-slate-50 object-contain" />
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><span className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-indigo-600 text-white">{index + 1}</span>{title}</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
              </li>
            ))}
          </ol>
          <figure className="w-full max-w-[250px] mx-auto space-y-2">
            <figcaption className="text-sm font-bold text-slate-900 dark:text-white">Watch the quick preview · 13s</figcaption>
            <video controls playsInline preload="none" poster={`${ROOT}/quick-preview-poster.webp`} width={1080} height={1920} className="block w-full rounded-xl bg-slate-950" aria-label="13-second captioned Gemini watermark remover preview">
              <source src={`${ROOT}/quick-preview.mp4`} type="video/mp4" />
              <a href={`${ROOT}/quick-preview.mp4`}>Watch the preview video</a>
            </video>
            <p className="text-xs text-slate-500 dark:text-slate-400">Silent, captioned demo using our original simulated sample.</p>
          </figure>
        </div>
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">Larger or longer videos may take more time. Keep this tab open while exporting. Use only media you own or are authorized to edit.</p>
      </section>
      <div className="space-y-1">
        <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Controlled test</span>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">See the visible star before and after</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">This original Zubware illustration has a simulated supported corner sparkle. The processed result is from our actual image engine, zoomed to the same corner. No customer images are used. To run the same test yourself, use <strong>Try sample image</strong> in the Image tab, or <strong>Try sample video</strong> in the Video tab. The sample is processed through the real engine on your device.</p>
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
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-left text-xs sm:text-sm text-slate-700 dark:text-slate-200">
          <caption className="p-3 text-left font-semibold text-slate-900 dark:text-white">Recorded controlled test results</caption>
          <thead className="bg-slate-50 dark:bg-slate-800"><tr><th scope="col" className="p-2">Fixture</th><th scope="col" className="p-2">Input</th><th scope="col" className="p-2">Output</th></tr></thead>
          <tbody><tr className="border-t border-slate-200 dark:border-slate-700"><th scope="row" className="p-2 font-medium">Image (1024 × 768)</th><td className="p-2">66,293 bytes</td><td className="p-2">72,001 bytes (PNG)</td></tr>
          <tr className="border-t border-slate-200 dark:border-slate-700"><th scope="row" className="p-2 font-medium">Video (720 × 1280, 24 fps)</th><td className="p-2">198,518 bytes</td><td className="p-2">168,313 bytes (MP4)</td></tr></tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">These recorded sizes describe the downloadable fixtures above, not a promise of compression. The image is larger after PNG export even though dimensions stay the same.</p>
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 space-y-1">
        <h3 className="font-semibold">Do you need a remover for a new Gemini creation?</h3>
        <p>Google has a Media watermark setting for eligible Gemini Apps accounts that controls visible marks on future creations. In India, South Korea and Vietnam, Google currently limits the setting to AI Ultra subscribers. It does not rewrite your existing downloads. <a href="https://support.google.com/gemini/answer/17405358?hl=en-IN" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-300 underline">Check Google's official availability and instructions.</a> Keep AI disclosure requirements in mind.</p>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">Controlled examples show known visible patterns, not a guarantee for every input. Review your own original and output, and follow applicable AI-content disclosure rules.</p>
    </section>
  );
}
