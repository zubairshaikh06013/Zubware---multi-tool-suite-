import React from 'react';

export function PriorityToolExamples({toolId}: {toolId: string}) {
  const examples: Record<string, {title:string; intro:string; rows:{task:string; settings:string; result:string}[]; note:string}> = {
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
