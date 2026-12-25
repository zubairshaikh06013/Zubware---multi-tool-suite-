import React from 'react';

export function PriorityToolExamples({toolId}: {toolId: string}) {
  const examples: Record<string, {title:string; intro:string; rows:{task:string; settings:string; result:string}[]; note:string}> = {
    'ats-resume-checker': {
      title: 'Resume keyword match: test a non-technical job',
      intro: 'Try the fictional retail example, which has customer service and inventory experience in the resume, but not cash handling or Excel. Enter those four required skills yourself. The result is simple selected-term coverage, not an employer score.',
      rows:[
        {task:'Customer service',settings:'Listed in sample resume',result:'Matched'},
        {task:'Inventory',settings:'Listed in sample resume',result:'Matched'},
        {task:'Cash handling and Excel',settings:'Not listed',result:'Two missing terms; review actual experience'},
        {task:'Coverage calculation',settings:'2 matched ÷ 4 selected',result:'50% selected keyword coverage'},
      ],
      note:'Without custom terms, the software-focused heuristic remains available. Neither mode tests an employer system, reads visual layout reliably, or verifies whether someone has a skill. Use the checklist to improve truthful wording.',
    },
    'xml-validator': {
      title: 'XML syntax checker examples: valid, incorrect and mixed text',
      intro: 'Paste one example at a time. This tool checks well-formedness in your browser and reports parser errors; it does not validate a destination-specific schema, sitemap policy, or service contract.',
      rows:[
        {task:'Valid nested element',settings:'<root><item>42</item></root>',result:'Well-formed'},
        {task:'Mismatched closing tag',settings:'<root><item>42</root>',result:'Syntax error; close item before root'},
        {task:'Escaped ampersand',settings:'<root>Tea &amp; coffee</root>',result:'Well-formed; use &amp; instead of bare &'},
        {task:'Mixed text',settings:'<p>Hello <b>world</b> !</p>',result:'Formatting keeps the existing mixed text spaces'},
      ],
      note:'Format and Minify only adjust inter-element whitespace where possible, and serialization can normalize syntax. CDATA, mixed text and xml:space="preserve" are protected. Keep the original; never reformat a digital signature or whitespace-sensitive document blindly.',
    },
    'random-name-picker': {
      title: 'Random name picker: choose one entry per person or per line',
      intro: 'Paste one name or item on each line, then pick a name. Review the count and remove duplicates first if each exact name should occur only once; a repeated line otherwise represents another entry.',
      rows:[
        {task:'Three different names',settings:'Asha / Ben / Chen, one per line',result:'Each line has a one-in-three chance'},
        {task:'Duplicate line',settings:'Asha / Asha / Ben',result:'Asha: two of three entries'},
        {task:'Remove duplicate lines',settings:'Asha / Asha / Ben → remove duplicates',result:'Asha / Ben, each one entry'},
        {task:'Draw without replacement',settings:'Turn on remove chosen entry',result:'Selected entry removed once; session history retained'},
      ],
      note:'Final selection uses rejection sampling over the Web Crypto random number source. Animation is for display. This is a casual classroom and decision tool, not an independently audited drawing service.',
    },
    'name-picker-wheel': {
      title: 'Spin a wheel with equal-size entries',
      intro: 'One nonempty line creates one slice. The wheel selects an entry first, then animates so the pointer stops in that slice. It requires at least two entries to spin.',
      rows:[
        {task:'Pick a classroom topic',settings:'Reading / Science / Art',result:'Three equal slices'},
        {task:'Duplicate detection',settings:'Red / Red / Blue → remove duplicate lines',result:'Two equal slices'},
        {task:'Choose without replacement',settings:'Enable automatic removal',result:'The selected entry disappears after the spin'},
        {task:'Review results',settings:'Spin again and inspect history',result:'A numbered record of completed spins in this session'},
      ],
      note:'A duplicate line represents a separate chance, not a distinct person. Long lists make labels small. Use the text-based Random Name Picker for large lists. Not designed for paid or regulated prize drawings.',
    },
    'handwriting-to-text': {
      title: 'Handwriting OCR: check your image before trusting the transcription',
      intro: 'Try the original printed OCR test sample to see if the English recognition engine loads. It is a printed baseline, not evidence of cursive accuracy. Upload your own clear handwritten note for a real handwriting test.',
      rows:[
        {task:'Baseline',settings:'Try printed OCR test sample',result:'Expected text includes MEETING NOTES and Review the sample text.'},
        {task:'Clear black pen on white paper',settings:'Crop unnecessary margins and try High Contrast',result:'Review each recognized word and punctuation mark'},
        {task:'Faint pencil or shadows',settings:'Try contrast off and improve lighting',result:'Compare both outputs; mistakes are possible'},
      ],
      note:'English text recognition runs in the browser; model files are hosted on Zubware and downloaded on first use. Maximum image size is 15 MB and 24 megapixels. Engine confidence is an estimate, not measured accuracy. Keep the image and edit the output before copying or downloading.',
    },
    'currency-calculator': {
      title: 'Currency conversion example: compare a quoted rate, not a market prediction',
      intro: 'Suppose a provider quotes 90 INR per USD. Enter 100 USD and 90 as the direct quote, then add only the fees the provider deducts from the sent amount. These are invented practice rates, not current exchange rates.',
      rows: [
        {task:'No separate fee',settings:'100 USD; rate 90; fee 0',result:'9,000 INR'},
        {task:'2% fee plus 1 USD',settings:'100 USD; rate 90; 2%; fixed fee 1 USD',result:'8,730 INR (97 USD converted)'},
        {task:'Compare a different quote',settings:'100 USD; rate 89; fee 0',result:'8,900 INR'},
      ],
      note:'Formula: (amount − percentage fee − fixed fee) × destination units per source unit. A receiving-bank fee or a charge added on top of the sent amount follows another method. Check the provider’s terms; the estimates do not represent a live quote.',
    },
    'random-letter-generator': {
      title:'Random alphabet picker: choose the draw for your activity',
      intro:'Choose how many letters you want and whether repeats are allowed. Use the presets to try the generator immediately. It selects from the English A–Z alphabet with equal probability, rather than game-specific tile frequencies.',
      rows:[
        {task:'One starting letter for a word game',settings:'One letter preset',result:'One letter from A–Z'},
        {task:'Vowel spelling drill',settings:'All 5 vowels preset',result:'A, E, I, O, U in a random order'},
        {task:'Shuffle the alphabet',settings:'Shuffle A–Z preset',result:'26 letters; each appears once'},
        {task:'Create a repeatable-length practice list',settings:'100 letters; allow repeats',result:'100 randomly drawn letters (not necessarily distinct)'},
      ],
      note:'Without repeats, the pool size is 26 letters, 5 vowels or 21 consonants. Mixed case still counts the same base letter as one letter. This is a classroom and game utility, not a secure password generator.',
    },
    'text-reverser': {
      title:'Backwards text examples: reverse letters, words or lines',
      intro:'Different modes produce different results. Choose the output you need rather than reversing everything by default. Try the examples above without pasting personal text.',
      rows:[
        {task:'Reverse letters',settings:'hello world → Reverse Characters',result:'dlrow olleh'},
        {task:'Reverse words',settings:'hello world → Reverse Words',result:'world hello'},
        {task:'Reverse a list',settings:'First / Second / Third on separate lines → Reverse Line Order',result:'Third / Second / First'},
        {task:'Keep a combined accent and emoji intact',settings:'Café 👩‍💻 → Reverse Characters',result:'👩‍💻 éfaC'},
      ],
      note:'Preserve Line Breaks reverses each line in place for character or word mode. In current browsers with Unicode grapheme support, combining accents and joined emoji stay together when reversed. Older browsers fall back to code-point reversal. This is not an upside-down font generator.',
    },
  };
  const guide = examples[toolId];
  if (!guide) return null;
  return <section className="glass-panel p-6 sm:p-8 rounded-3xl space-y-4" aria-label={guide.title}>
    <h2 className="text-xl font-bold">{guide.title}</h2>
    <p>{guide.intro}</p>
    <div className="overflow-x-auto"><table className="w-full text-sm text-left">
      <thead><tr className="border-b"><th scope="col" className="p-2">Task</th><th scope="col" className="p-2">Settings</th><th scope="col" className="p-2">Expected result</th></tr></thead>
      <tbody>{guide.rows.map(row=><tr key={row.task} className="border-b border-slate-200 dark:border-slate-700"><th scope="row" className="p-2">{row.task}</th><td className="p-2">{row.settings}</td><td className="p-2">{row.result}</td></tr>)}</tbody>
    </table></div>
    <p className="text-sm text-slate-600 dark:text-slate-300">{guide.note}</p>
  </section>;
}
