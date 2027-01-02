import React from 'react';

const root='/resources/imessage-demo';
/** Reproducible fictional sample screenshots from the actual tool and its downloaded PDF. */
export function IMessagePdfGuide() {
 return <section aria-labelledby="imessage-real-example" className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-8 space-y-6 text-slate-700 dark:text-slate-300">
   <div>
     <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Real export example</span>
     <h2 id="imessage-real-example" className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">From an iMessage chat.db conversation to a printable PDF</h2>
     <p className="mt-3 text-sm leading-relaxed">Select <strong>Try synthetic sample conversations</strong> above to see how the tool works before opening your messages. The sample is a real, fictional SQLite database with three conversations and 12 records. Jordan's conversation has six records, including a readable archived text, a deliberately unsupported archive, multiline text and an emoji. It does not contain customer messages.</p>
   </div>
   <div className="grid md:grid-cols-2 gap-4">
     <figure className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 space-y-3">
       <figcaption className="font-bold text-sm">1. Review the conversation preview</figcaption>
       <a href={root+'/preview.webp'} target="_blank" rel="noopener noreferrer" className="block"><img width={354} height={741} alt="Real Zubware phone-width preview of the six fictional Jordan messages, including recovered and unsupported record counts and readable UTC timestamps" src={root+'/preview.webp'} loading="lazy" decoding="async" className="w-full max-w-[354px] mx-auto h-auto rounded-lg bg-white"/></a>
       <p className="text-xs leading-relaxed">Actual 390px browser screenshot, cropped to the preview. Review the displayed count, identifiers and missing-text markers before generating a PDF.</p>
     </figure>
     <figure className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 space-y-3">
       <figcaption className="font-bold text-sm">2. Save the printable A4 transcript</figcaption>
       <a href={root+'/sample-transcript.pdf'} target="_blank" rel="noopener noreferrer" className="block"><img width={900} height={1273} alt="Actual downloaded Jordan sample transcript PDF showing six messages, UTC timestamps, multiline text, and the unsupported archive notice" src={root+'/pdf-page.webp'} loading="lazy" decoding="async" className="w-full max-w-[430px] mx-auto h-auto rounded-lg bg-white"/></a>
       <p className="text-xs leading-relaxed">The displayed page is rendered from the actual downloaded PDF. Recorded sender identifiers, readable text, timestamps and unavailable-content markers are printed in chronological order.</p>
     </figure>
   </div>
   <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 p-4 space-y-3">
     <h3 className="font-bold text-base text-slate-900 dark:text-white">Measured sample result</h3>
     <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
       <div><dt className="text-xs opacity-80">Input SQLite file</dt><dd className="font-bold">28.67 KB</dd></div>
       <div><dt className="text-xs opacity-80">Output PDF</dt><dd className="font-bold">171.96 KB</dd></div>
       <div><dt className="text-xs opacity-80">Selected records</dt><dd className="font-bold">6</dd></div>
       <div><dt className="text-xs opacity-80">Paper / resolution</dt><dd className="font-bold">A4 / 216 DPI</dd></div>
     </dl>
     <p className="text-xs leading-relaxed">In our Chromium phone-width simulation, the input contained 28,672 bytes and the one-page output contained exactly 171,964 bytes, matching the download panel. Font rendering and creation metadata may change individual output sizes; file sizes need not match between SQLite and an image-based PDF. Physical mobile devices and customer databases were not used in this test.</p>
     <a className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 underline" href={root+'/sample-transcript.pdf'} download>Download this actual fictional sample PDF</a>
   </div>
   <div className="space-y-3">
     <h3 className="text-lg font-bold text-slate-900 dark:text-white">How to get a consistent standalone chat.db copy</h3>
     <p className="text-sm leading-relaxed">On macOS, Apple Messages commonly stores its SQLite database at <code className="break-all rounded bg-slate-100 dark:bg-slate-800 px-1">~/Library/Messages/chat.db</code>. The current messages may also reside in <code>chat.db-wal</code> (the write-ahead log). Simply copying the main file while Messages is using it may miss recent transactions. Obtain a consistent standalone snapshot from your own authorized account or backup.</p>
     <ol className="list-decimal pl-5 space-y-2 text-sm leading-relaxed">
       <li>When only a short conversation is needed and you can use Messages on a Mac, open it and use Command-P to print. This is Apple's native option; the print dialog may let you save a PDF directly.</li>
       <li>For an extracted database or a larger conversation, use SQLite's online backup facility (or a trusted SQLite backup utility) to save a separate consistent snapshot. If you're using Terminal, the example commands below require a readable Messages file and the SQLite command-line utility. They open the source read-only, create a new destination folder, and change the journal mode only on the copied database.</li>
     </ol>
     <pre className="overflow-x-auto rounded-lg bg-slate-950 text-slate-100 p-3 text-xs leading-relaxed"><code>{'outdir=$(mktemp -d "$HOME/Desktop/messages-export.XXXXXX") &&\n'+
       'sqlite3 -readonly "$HOME/Library/Messages/chat.db" ".backup \\"$outdir/chat-copy.db\\"" &&\n'+
       'sqlite3 "$outdir/chat-copy.db" "PRAGMA journal_mode=DELETE; PRAGMA quick_check;" &&\n'+
       'printf "%s\\n" "$outdir/chat-copy.db"'}</code></pre>
     <p className="text-xs leading-relaxed">If permission or backup errors occur, stop and use an already-authorized snapshot. Only proceed when the backup command succeeds, journal mode returns <code>delete</code> and the quick check reports <code>ok</code>. Do not alter the live database or delete its WAL files. Select the new chat-copy.db in Zubware; it stays on your device. A WAL-header notice is not proof of missing records, but it is a reason to check how the copy was made.</p>
   </div>
   <div className="space-y-3">
     <h3 className="text-lg font-bold text-slate-900 dark:text-white">Why an iMessage export may be incomplete</h3>
     <div className="grid sm:grid-cols-2 gap-3 text-sm leading-relaxed">
       <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 p-4"><h4 className="font-bold text-emerald-700 dark:text-emerald-300">Readable rows</h4><p className="mt-2">The converter reads the linked conversation records, stored sender identifiers and timestamps. It recognizes plain text and two known archived string layouts. Search also covers supported decoded text; filters use complete UTC calendar days.</p></div>
       <div className="rounded-xl border border-amber-200 dark:border-amber-800 p-4"><h4 className="font-bold text-amber-800 dark:text-amber-300">Explicit limitations</h4><p className="mt-2">Unsupported archives and omitted attachments are marked rather than silently replaced. Media, reactions, rich formatting, edits, deleted messages, contact name lookups, live iPhone connections and encrypted backups are not reconstructed or imported.</p></div>
     </div>
     <p className="text-sm leading-relaxed">The output is an image-based reference copy and not a searchable or authenticated forensic record. Keep the original database and relevant WAL data. The tool limits each input to 50 MB, lists the most recent 1,000 conversations and exports at most 2,000 selected records and 200 pages, subject to text limits and a 50 MB compressed-page memory budget. Use a date or text filter for long conversations. You can cancel a long PDF generation and retry with fewer records.</p>
   </div>
   <div className="text-sm leading-relaxed">
     <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">Official reference documentation</h3>
     <ul className="list-disc pl-5 space-y-1">
       <li><a href="https://support.apple.com/en-euro/guide/messages/ichtc78b3bff/mac" className="text-indigo-700 dark:text-indigo-300 underline" target="_blank" rel="noopener noreferrer">Apple Messages keyboard shortcuts (print a conversation)</a></li>
       <li><a href="https://sqlite.org/wal.html" className="text-indigo-700 dark:text-indigo-300 underline" target="_blank" rel="noopener noreferrer">SQLite write-ahead logging and checkpoints</a></li>
       <li><a href="https://sqlite.org/backup.html" className="text-indigo-700 dark:text-indigo-300 underline" target="_blank" rel="noopener noreferrer">SQLite online backup and snapshot explanation</a></li>
       <li><a href="https://sqlite.org/cli.html" className="text-indigo-700 dark:text-indigo-300 underline" target="_blank" rel="noopener noreferrer">SQLite shell command reference</a></li>
     </ul>
   </div>
 </section>;
}
