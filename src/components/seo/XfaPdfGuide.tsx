import React from 'react';

const source = '/resources/xfa-demo';
/** This visual comparison uses the public synthetic sample and the actual engine output. */
export function XfaPdfGuide() {
  return (
    <section aria-labelledby="xfa-real-example" className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-6 text-slate-700 dark:text-slate-300">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Real conversion example</span>
        <h2 id="xfa-real-example" className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">What happens when you convert a “Please wait…” PDF?</h2>
        <p className="mt-3 text-sm leading-relaxed">Use the built-in sample to test the tool without selecting a private document. It is a real dynamic XFA PDF with two saved fictional answers. A regular PDF viewer may show only its warning page. Zubware reads the form layout, shows the pages it can render, and saves those page images into a regular PDF.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {title:'Before: standard viewer',image:'before.webp',alt:'Original sample PDF showing Please wait and a viewer compatibility error',desc:'The fallback PDF page does not show the saved form data.'},
          {title:'After: Zubware conversion',image:'after.webp',alt:'Converted sample page with the field labels Name and Request and their values Alex Example and Test form content',desc:'The supported XFA form and its saved answers are visible in the static copy.'}
        ].map(x=><figure key={x.title} className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800">
          <figcaption className="text-sm font-bold p-3">{x.title}</figcaption>
          <img src={source+'/'+x.image} width={960} height={372} alt={x.alt} loading="lazy" decoding="async" className="w-full h-auto bg-white"/>
          <p className="p-3 text-xs leading-relaxed">{x.desc}</p>
        </figure>)}
      </div>
      <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 p-4 space-y-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Measured on this sample, not an estimate</h3>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div><dt className="text-xs opacity-80">Input</dt><dd className="font-bold">3.48 KB</dd></div>
          <div><dt className="text-xs opacity-80">Output</dt><dd className="font-bold">38.63 KB</dd></div>
          <div><dt className="text-xs opacity-80">Page size</dt><dd className="font-bold">8.5 × 11 in</dd></div>
          <div><dt className="text-xs opacity-80">Raster quality</dt><dd className="font-bold">216 DPI</dd></div>
        </dl>
        <p className="text-xs leading-relaxed">In our Chromium test, the output was 38,630 bytes and matched the size shown in the tool. Its embedded image matched the preview pixel-for-pixel. Your output size and effective DPI may differ because fonts, browser rendering and document size vary. The illustrations above show the same cropped portion of the original and result.</p>
        <a className="text-sm font-semibold underline text-indigo-700 dark:text-indigo-300" href={source+'/sample-dynamic-form.pdf'} download>Download the original test PDF</a>
      </div>
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Choose the right solution for your PDF</h3>
        <div className="grid sm:grid-cols-2 gap-3 mt-3 text-sm leading-relaxed">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 p-4"><h4 className="font-bold text-emerald-700 dark:text-emerald-300">Use Zubware for reading or printing</h4><p className="mt-2">When a downloaded dynamic form will not display on a phone or in a browser, try the viewer. Review each page, zoom in on small text and existing values, then download a compatible reference copy. No account or file upload is needed.</p></div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 p-4"><h4 className="font-bold text-amber-800 dark:text-amber-300">Use a compatible desktop viewer for official forms</h4><p className="mt-2">Keep the original when the form needs interactive fields, calculations, validation barcodes, signatures or submission. A flattened reading copy cannot replace the original. Follow the issuing organization's instructions.</p></div>
        </div>
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">If a file still will not open</h3>
        <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
          <li><strong>Chrome, Edge or email preview:</strong> save the actual PDF attachment or download link; do not print the warning page or upload a screenshot.</li>
          <li><strong>Android or iPhone:</strong> try the original from Downloads or Files. Keep the tab open while rendering. Large forms may need a desktop browser.</li>
          <li><strong>Password prompt:</strong> enter the known authorized PDF password. Documents that prohibit printing cannot be exported.</li>
          <li><strong>Missing or distorted content:</strong> stop rather than relying on an incomplete copy. Some fonts, complex layouts and script-controlled sections need the original desktop XFA reader.</li>
        </ul>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Page dimensions, output size and print quality</h3>
        <p className="mt-2 text-sm leading-relaxed">File size and paper size are different. A dynamic form may store only XML and a one-page warning, while the compatible file contains images of multiple rendered pages. It can be larger or smaller. The tool verifies that the exported page count and paper dimensions match the rendered layout; the output is not necessarily identical to Adobe Reader. The preview shows page dimensions, pixel dimensions and estimated DPI. Rendering targets 216 DPI subject to memory and printing restrictions, and the output uses lossless PNG page images. Exact byte counts are shown alongside decimal KB/MB.</p>
      </div>
      <div className="text-sm leading-relaxed">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Official troubleshooting references</h3>
        <ul className="list-disc pl-5 space-y-1">
          <li><a className="text-indigo-700 dark:text-indigo-300 underline" href="https://helpx.adobe.com/acrobat/mobile/e-sign-documents/pdf-forms.html" target="_blank" rel="noopener noreferrer">Adobe: XFA support in Acrobat on mobile</a></li>
          <li><a className="text-indigo-700 dark:text-indigo-300 underline" href="https://teamdynamix.umich.edu/TDClient/30/Portal/KB/Article/14446/Fixing-Please-wait-PDF-Content-Issues-in-Browsers" target="_blank" rel="noopener noreferrer">University of Michigan: PDF “Please wait” browser error</a></li>
          <li><a className="text-indigo-700 dark:text-indigo-300 underline" href="https://ircc.canada.ca/english/helpcentre/answer.asp?qnum=767&amp;top=23" target="_blank" rel="noopener noreferrer">IRCC: application-form validation and barcodes</a></li>
        </ul>
      </div>
    </section>
  );
}
