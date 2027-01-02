import React from 'react';
import { BASE_URL } from '../../lib/paths';

const source = BASE_URL + 'resources/video-metadata';
/** The visible data below was measured on the public synthetic sample and the live browser's actual download. */
export function VideoMetadataGuide() {
  return (
    <section aria-labelledby="metadata-real-example" className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-7 text-slate-700 dark:text-slate-300" data-testid="video-metadata-guide">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Real before &amp; after test</span>
        <h2 id="metadata-real-example" className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">Remove descriptive video metadata without changing the frames</h2>
        <p className="mt-3 text-sm leading-relaxed">The built-in sample is a one-second silent MP4 test pattern with fictional title, comment and location tags. On 2 January 2027 we downloaded a processed copy from this live tool, inspected both files with FFprobe and compared their encoded packets. You can repeat the experiment using <strong>Try a sample video</strong> above without selecting a private file.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {title:'Before: original MP4', badge:'2 recognized boxes', status:'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',rows:[['Title','Synthetic Zubware test clip'],['Comment','Example private comment (not real user data)'],['Location','+12.3456+045.6789/ (fictional)'],['Encoder tag','Lavf61.7.103']]},
          {title:'After: cleaned MP4', badge:'0 recognized boxes', status:'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',rows:[['Title','Not present'],['Comment','Not present'],['Location','Not present'],['Encoder tag','Not present']]}
        ].map(x=><figure key={x.title} className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800 min-w-0">
          <figcaption className="text-sm font-bold p-3 flex flex-wrap gap-2 items-center justify-between">{x.title}<span className={'text-xs font-semibold rounded-full px-2 py-1 '+x.status}>{x.badge}</span></figcaption>
          <img src={source+'/sample-frame.webp'} width={640} height={360} alt={x.title+' – identical first frame of synthetic coloured video test pattern'} loading="lazy" decoding="async" className="w-full h-auto bg-slate-900"/>
          <dl className="p-3 space-y-2 text-xs">
            {x.rows.map(([label,value])=><div className="grid grid-cols-[5rem_1fr] gap-2" key={label}><dt className="font-semibold opacity-70">{label}</dt><dd className="break-words">{value}</dd></div>)}
          </dl>
        </figure>)}
      </div>
      <p className="text-xs leading-relaxed">Both illustrations intentionally show the same decoded frame. The first-frame bytes matched exactly in our RGB comparison; all 12 encoded video packets also matched, including hashes, timestamps and sizes. Technical format-brand tags were retained. The four descriptive fields shown are measured FFprobe tags, not four separate storage boxes.</p>
      <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 p-4 space-y-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Measured result, not an estimated reduction</h3>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div><dt className="text-xs opacity-80">Input</dt><dd className="font-bold">19,909 B</dd></div>
          <div><dt className="text-xs opacity-80">Actual download</dt><dd className="font-bold">19,909 B</dd></div>
          <div><dt className="text-xs opacity-80">Changed box range</dt><dd className="font-bold">243 B</dd></div>
          <div><dt className="text-xs opacity-80">Media packets matched</dt><dd className="font-bold">12 / 12</dd></div>
        </dl>
        <p className="text-xs leading-relaxed">The output remains exactly 19.91 KB using decimal units. This is intentional: the 208-byte descriptive <code>moov/udta/meta</code> box and 35-byte <code>moov/udta/loci</code> location box are replaced by same-length, zero-filled padding boxes. The video bytes stay in their original positions; this is metadata editing, not compression.</p>
        <div className="flex flex-wrap gap-4 text-sm font-semibold text-indigo-700 dark:text-indigo-300"><a className="underline" href={source+'/sample.mp4'} download>Download original sample video</a><a className="underline" href={source+'/sample-report.json'} download>Download measured test report (JSON)</a></div>
      </div>
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">What should you check before sharing a video?</h3>
        <div className="grid sm:grid-cols-2 gap-3 mt-3 text-sm leading-relaxed">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4"><h4 className="font-bold">A personal clip with location tags</h4><p className="mt-2">Some cameras and editors save location, title or comments in a file's descriptive fields. Inspect a copy you own before sending it. A visible address, GPS trail in a timed track or recognizable landmark is not removed by editing these tags.</p></div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4"><h4 className="font-bold">A screen recording or work-related clip</h4><p className="mt-2">Check whether descriptive titles or comments contain a project name or other unintended details. Keep the original offline and only share a verified copy. Metadata removal does not cover usernames, notifications or confidential material visible in the recording.</p></div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4"><h4 className="font-bold">A video ready for editing</h4><p className="mt-2">A supported MP4/MOV copy can retain encoded audio and video samples without transcoding. Check playback and sound in the destination editor. If your goal is a smaller file, use a video compressor instead.</p></div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 p-4"><h4 className="font-bold text-amber-800 dark:text-amber-300">A signed or provenance-sensitive video</h4><p className="mt-2">Do not edit the only signed original. Recognized Content Credentials are unselected by default. Modifying other file bytes may still invalidate cryptographic binding; optional removal can remove important authenticity information. External credentials may remain discoverable.</p></div>
        </div>
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Where video metadata can live</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/25 p-4 border border-emerald-200 dark:border-emerald-900"><h4 className="font-bold">Inspected supported structures</h4><ul className="list-disc pl-5 mt-2 space-y-1 leading-relaxed"><li>Recognized descriptive MP4/MOV item lists and direct user-data tags.</li><li>Known embedded Adobe XMP or QuickTime XMP boxes.</li><li>Standard top-level C2PA UUID identifiers (not manifest validation).</li></ul></div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700"><h4 className="font-bold">Not covered by this scanner</h4><ul className="list-disc pl-5 mt-2 space-y-1 leading-relaxed"><li>Timed GPS/metadata tracks, technical creation dates, codec side data and arbitrary vendor fields.</li><li>Unknown UUIDs, pre-existing padding outside selected ranges, and external credentials.</li><li>Visible or hidden watermarks, picture/audio contents, AI labels and identification in filenames.</li></ul></div>
        </div>
        <p className="text-sm leading-relaxed">A zero count means none of the supported boxes remain in the inspected locations, not that all metadata or personal information is absent. If your privacy requirements are strict, independently inspect the output and review the frames and audio before sharing.</p>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">MP4, MOV, M4V and fragmented MP4 support</h3>
        <p className="mt-2 text-sm leading-relaxed">The tool reads local container headers in bounded slices. It accepts standalone videos with movie metadata and media payload, including complete fragmented MP4 with initialization metadata in the same file. Separate fragments, WebM, MKV, malformed boxes and compressed QuickTime headers are not supported. Input is limited to 2 GiB, with additional metadata size caps; mobile memory and codec availability differ. Try a small file first, keep the tab open, and check the saved video in your intended player.</p>
      </div>
      <div className="text-sm leading-relaxed">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Technical references</h3>
        <ul className="list-disc pl-5 space-y-1">
          <li><a className="text-indigo-700 dark:text-indigo-300 underline" href="https://developer.apple.com/documentation/quicktime-file-format/metadata_atoms_and_types" target="_blank" rel="noopener noreferrer">Apple: QuickTime metadata atoms and types</a></li>
          <li><a className="text-indigo-700 dark:text-indigo-300 underline" href="https://spec.c2pa.org/specifications/specifications/2.5/specs/ContentCredentials.html" target="_blank" rel="noopener noreferrer">C2PA: Content Credentials specification and standard BMFF box</a></li>
          <li><a className="text-indigo-700 dark:text-indigo-300 underline" href="https://c2pa.org/faqs/" target="_blank" rel="noopener noreferrer">C2PA FAQ: provenance and externally discoverable credentials</a></li>
          <li><a className="text-indigo-700 dark:text-indigo-300 underline" href="https://ffmpeg.org/ffprobe.html" target="_blank" rel="noopener noreferrer">FFprobe documentation: independent container inspection</a></li>
        </ul>
      </div>
    </section>
  );
}
