import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import {PDFDocument} from 'pdf-lib';
const BASE=process.env.IMESSAGE_TEST_URL || 'http://127.0.0.1:4281/imessage-to-pdf';
const out=process.env.IMESSAGE_TEST_OUT || '/tmp/zb-imessage-test-output';
await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--ignore-certificate-errors','--disable-gpu']});
const page=await browser.newPage();
const client=await page.createCDPSession();
await client.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:out});
await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});
const requests=[];
page.on('request',r=>requests.push({url:r.url(),method:r.method(),body:r.postData()||''}));
const click=async text=>page.evaluate(s=>{
 const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===s);
 if(!b)throw Error('Missing button '+s);if(b.disabled)throw Error('Button disabled '+s);b.click();
},text);
const body=()=>page.evaluate(()=>document.body.innerText);
const waitText=async s=>page.waitForFunction(t=>document.body.innerText.includes(t),{timeout:60000},s);
const choose=async id=>page.select('select[aria-label="Choose conversation"]',String(id));
const input=async(label,value)=>{const select=`input[aria-label="${label}"]`;await page.$eval(select,(el,v)=>{
 const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
 setter.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
},value)};
async function download(name) {
 const output=await page.$eval('[data-testid="imessage-output-bytes"]',el=>Number(el.textContent.match(/\(([\d,]+) bytes\)/)[1].replaceAll(',','')));
 const p=path.join(out,name);await fs.rm(p,{force:true});
 await click('Download PDF');
 for(let i=0;i<200;i++){try{const bytes=await fs.readFile(p);const doc=await PDFDocument.load(bytes);assert.equal(bytes.byteLength,output);assert(doc.getPageCount()>=1);const format=await page.$eval('[data-testid="imessage-output-format"]',el=>el.textContent);assert(format.includes(doc.getPageCount()+' A4 page'));console.log('Downloaded exact bytes:',bytes.byteLength,'pages:',doc.getPageCount(),'dimensions:',doc.getPage(0).getSize());return p;}catch(e){if(e.code!=='ENOENT'&&i===199)throw e;await new Promise(r=>setTimeout(r,100));}}
 throw Error('Download did not appear');
}
try {
 await page.goto(BASE,{waitUntil:'networkidle2',timeout:60000});await page.waitForSelector('input[data-testid="imessage-file"]',{timeout:30000});
 await click('Try synthetic sample conversations');await waitText('3 conversations found');
 await choose(1);await waitText('6 matching messages');
 let t=await body();assert(t.includes('Archived')||t.includes('Stored in attributedBody — example'));assert(t.includes('Unsupported attributedBody format'));assert(t.includes('2026-07-11 14:30:00 UTC'));
 await input('Message text contains','attributedBody');await click('Apply filters');await waitText('1 matching messages');assert((await body()).includes('Stored in attributedBody — example'));
 await click('Reset filters');await waitText('6 matching messages');
 await input('From date (UTC)','2026-07-12');await input('To date (UTC)','2026-07-12');await click('Apply filters');await waitText('3 matching messages');
 await click('Reset filters');await waitText('6 matching messages');
 const view=await page.evaluate(()=>({width:document.documentElement.scrollWidth,view:window.innerWidth}));assert(view.width<=view.view+2,'Mobile page overflows');
 if(process.env.IMESSAGE_CAPTURE_GUIDE){await page.$('[data-testid="imessage-results"]').then(e=>e.screenshot({path:path.join(out,'guide-preview.png')}));}
 await click('Generate printable PDF');await waitText('PDF ready');await download('Jordan-sample-messages.pdf');
 await choose(2);await waitText('4 matching messages');t=await body();assert(t.includes('alex@example.test'));assert(t.includes('sam@example.test'));assert(t.includes('Attachment not included'));assert(t.includes('नमस्ते!'));
 await click('Generate printable PDF');await waitText('PDF ready');await download('Weekend-plans-sample-messages.pdf');
 await click('Start over');
 const fixture=process.env.IMESSAGE_FIXTURE;
 if(fixture){
  await page.$('input[data-testid="imessage-file"]').then(e=>e.uploadFile(fixture));await waitText('1 conversation found');await waitText('4 matching messages');
  t=await body();assert(t.includes('Hello, world'));assert(t.includes('2026-01-01 00:00:00 UTC'));assert(t.includes('2026-01-02 00:00:00 UTC'));assert(t.includes('Attachment not included'));
  await click('Generate printable PDF');await waitText('PDF ready');await download('Fixture-thread-messages.pdf');
  await click('Start over');
 }
 const fixtureDir=process.env.IMESSAGE_QA_FIXTURES;
 if(fixtureDir){
   async function upload(name){
    await page.goto(BASE,{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForSelector('input[data-testid="imessage-file"]',{timeout:30000});
    await page.$('input[data-testid="imessage-file"]').then(e=>e.uploadFile(path.join(fixtureDir,name)));
   }
   await upload('long-chat.db');await waitText('2 matching messages');
   assert((await body()).includes('BEGIN LONG MESSAGE') && (await body()).includes('END LONG MESSAGE'));
   await click('Generate printable PDF');await waitText('Cancel export');await click('Cancel export');await waitText('PDF generation cancelled.');
   assert(!(await body()).includes('PDF ready'));
   await click('Generate printable PDF');await waitText('PDF ready');
   const longPdf=await download('Fixture-thread-messages.pdf');await fs.copyFile(longPdf,path.join(out,'long-chat-output.pdf'));
   const longDoc=await PDFDocument.load(await fs.readFile(longPdf));assert(longDoc.getPageCount()>3);console.log('Long multiline and unbroken text produced',longDoc.getPageCount(),'pages; cancellation and retry passed');
   await upload('over-count.db');await waitText('2,001 matching messages');assert(!(await body()).includes('Generate printable PDF'));
   await input('Message text contains','unique needle');await click('Apply filters');await waitText('1 matching messages');assert((await body()).includes('unique needle'));
   await upload('over-text.db');await waitText('The selection contains too much text');
   await upload('over-message.db');await waitText('100,000-character limit');
   await upload('invalid-schema.db');await waitText('expected Apple Messages tables');
   await upload('wal-snapshot.db');await waitText('database header indicates WAL mode');await waitText('Standalone WAL-header snapshot');
   await upload('over-file.db');await waitText('up to 50 MB');
   console.log('Additional edge checks passed: long multi-page PDF, cancel/retry, over-count and narrower filter, text caps, schema validation, standalone WAL-header notice, oversized file rejection.');
   await page.goto(BASE,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForSelector('input[data-testid="imessage-file"]',{timeout:30000});
 }
 const bad=path.join(out,'invalid-chat.db');await fs.writeFile(bad,'not a database at all');
 await page.$('input[data-testid="imessage-file"]').then(e=>e.uploadFile(bad));await waitText('not a readable SQLite database');
 assert(!requests.some(r=>r.method==='POST'&&/jordan@example.test|Stored in attributedBody|Hello, world/.test(r.body)),'Sample message data appeared in network requests');
 console.log('Browser checks passed: 390px layout, three-chat built-in demo, decoded archived text, UTC/date/text filters, group participants, attachment placeholders, exact file downloads, invalid database handling, no message-bearing POST.');
 await page.screenshot({path:path.join(out,'imessage-invalid.png')});
}finally{await browser.close();}
