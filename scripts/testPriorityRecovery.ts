import assert from 'node:assert/strict';
import {ALPHABETS,randomLetters,reverseText,quoteEstimate} from '../src/lib/priorityToolLogic';
import {calendarAge,parseCalendarDate} from '../src/lib/calendarAge';
import {isToolIndexed} from '../src/lib/indexingConfig';
for (const filter of ['all','vowels','consonants'] as const) {
  const all=ALPHABETS[filter];
  for (let i=0;i<20;i++) {
    const unique=randomLetters(filter,'mixed',100,false);
    assert.equal(unique.length,all.length);
    assert.equal(new Set(unique.map(v=>v.toUpperCase())).size,all.length);
    assert.ok(unique.every(v=>all.includes(v.toUpperCase())));
    const repeated=randomLetters(filter,'lower',100,true);
    assert.equal(repeated.length,100);
    assert.ok(repeated.every(v=>all.toLowerCase().includes(v)));
  }
}
assert.equal(reverseText('hello world','char',true),'dlrow olleh');
assert.equal(reverseText('hello world','word',true),'world hello');
assert.equal(reverseText('First\r\nSecond\r\nThird','line',true),'Third\r\nSecond\r\nFirst');
assert.equal(reverseText('ab\r\ncd','char',true),'ba\r\ndc');
assert.equal(reverseText('Café 👩‍💻','char',true),'👩‍💻 éfaC');
assert.equal(quoteEstimate(100,90,2,1)?.converted,8730);
assert.equal(quoteEstimate(100,90,0,0)?.converted,9000);
assert.equal(quoteEstimate(100,90,101,0),null);
assert.equal(quoteEstimate(2,90,0,3)?.exceedsAmount,true);
assert.equal(quoteEstimate(100,0,0,0),null);
const dob=parseCalendarDate('2004-02-29')!;
assert.deepEqual(['2026-02-27','2026-02-28','2026-03-01'].map(v=>calendarAge(dob,parseCalendarDate(v)!)!.years),[21,22,22]);
for(const id of ['csv-to-json','crop-image','youtube-title-generator','age-calculator','currency-calculator','text-reverser','qr-code-decoder','random-letter-generator']) assert.equal(isToolIndexed(id),true,id);
assert.equal(isToolIndexed('image-to-pdf'),false);
console.log('Priority recovery: verified letter pools, Unicode reversal, manual quote fees, leap-day example and focused indexing batch.');
