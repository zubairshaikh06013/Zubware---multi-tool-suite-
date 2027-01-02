import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import puppeteer from 'puppeteer-core';
const out=process.env.PHOTO_TEST_OUT||'/tmp/zb-photo-backup-test';
await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const page=await browser.newPage();
await page.setViewport({width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true});
const client=await page.createCDPSession();
await client.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:out});
const posts=[];page.on('request',r=>{if(r.method()==='POST')posts.push(r.postData()||'')});
const click=t=>page.evaluate(t=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t);if(!b||b.disabled)throw new Error('No enabled button '+t);b.click();},t);
const waitText=t=>page.waitForFunction(t=>document.body.innerText.includes(t),{timeout:60000},t);
const body=()=>page.evaluate(()=>document.body.innerText);
const count=t=>page.$eval('[data-count="'+t+'"]',e=>Number(e.textContent));
async function download(){
 const file=path.join(out,'photo-backup-report.csv');await fs.rm(file,{force:true});
 const expected=await page.$eval('[data-testid="backup-report-size"]',e=>Number(e.textContent.match(/\(([\d,]+) bytes\)/)[1].replaceAll(',','')));
 await click('Download complete CSV report');
 for(let n=0;n<200;n++){try{const b=await fs.readFile(file);assert.equal(b.length,expected);return b.toString('utf8');}catch(e){if(e.code!=='ENOENT')throw e;await new Promise(r=>setTimeout(r,100));}}
 throw Error('CSV download missing');
}
try{
 await page.goto(process.env.PHOTO_TEST_URL||'http://127.0.0.1:4284/photo-backup-verifier',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForSelector('input[aria-label="Choose Original files"]',{timeout:60000});
 await click('Try demo');await waitText('Comparison evidence');
 assert.equal(await count('Exact copies'),2);assert.equal(await count('No exact match'),3);assert.equal(await count('Visual review'),1);assert.equal(await count('Read/decode flags'),3);
 let t=await body();assert(t.includes('Fewer exact copies')&&t.includes('Exact · renamed/moved')&&t.includes('Comparison incomplete')&&t.includes('browser could not open'));
 await click('Review 1 possible visual match');await waitText('Closer visual candidate');assert((await body()).includes('320×240'));assert.equal(await page.$$eval('[data-testid="backup-results"] img',els=>els.length),2);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Mobile overflow');
 await new Promise(r=>setTimeout(r,4000));
 await page.$('[data-testid="backup-results"]').then(e=>e.screenshot({path:path.join(out,'demo-results.png')}));
 let csv=await download();await fs.copyFile(path.join(out,'photo-backup-report.csv'),path.join(out,'demo-report.csv'));assert(csv.includes('fewer copies')&&csv.includes('cottage-shared.jpg')&&csv.includes('strong visual similarity only')&&csv.includes('browser could not open'));
 await page.select('select[aria-label="Filter findings"]','visual');assert(!(await body()).includes('Fewer exact copies'));
 csv=await download();assert(csv.includes('fewer copies'),'Report silently filtered');
 const src=path.join(out,'source'),dst=path.join(out,'backup');await fs.mkdir(src,{recursive:true});await fs.mkdir(dst,{recursive:true});
 const multi=Buffer.alloc(2*1024*1024+31,0x57), hash=createHash('sha256').update(multi).digest('hex');
 await fs.writeFile(path.join(src,'same-name.bin'),multi);await fs.writeFile(path.join(src,'other.txt'),'different bytes');await fs.writeFile(path.join(src,'=formula.txt'),'formula test');await fs.writeFile(path.join(dst,'same-name.bin'),multi);await fs.writeFile(path.join(dst,'other.txt'),'different again');await fs.writeFile(path.join(dst,'renamed.txt'),'formula test');
 await page.$('input[aria-label="Choose Original files"]').then(e=>e.uploadFile(...['same-name.bin','other.txt','=formula.txt'].map(n=>path.join(src,n))));
 await page.$('input[aria-label="Choose Backup files"]').then(e=>e.uploadFile(...['same-name.bin','other.txt','renamed.txt'].map(n=>path.join(dst,n))));
 await click('Compare selected files');await waitText('Comparison evidence');
 assert.equal(await count('Exact copies'),2);assert.equal(await count('No exact match'),1);assert.equal(await count('Visual review'),0);assert((await body()).includes('Different bytes at same path'));
 csv=await download();assert(csv.includes(hash)&&csv.includes("'=formula.txt")&&csv.includes('changed path')&&csv.includes('renamed'));console.log('Fixture SHA-256',hash,'CSV downloaded:',Buffer.byteLength(csv),'bytes');
 // Exercise actual folder selection and duplicate multiplicity/path priority.
 await fs.writeFile(path.join(src,'copy.bin'),multi);await fs.writeFile(path.join(dst,'extra.bin'),'extra');
 await page.$('input[aria-label="Choose Original folder"]').then(e=>e.uploadFile(src));await page.$('input[aria-label="Choose Backup folder"]').then(e=>e.uploadFile(dst));
 await click('Compare selected files');await waitText('Comparison evidence');assert.equal(await count('Exact copies'),2);
 t=await body();assert(t.includes('Fewer exact copies')&&t.includes('same-name.bin')&&t.includes('Exact · same path'));
 // Simulate a file which becomes unreadable after selection, using the browser engine itself.
 const edge=await page.evaluate(async()=>{
  const {comparePhotos,checkSelections}=await import('/src/lib/photoBackup.ts');
  const entry=(name,value)=>({path:name,file:new File([value],name)});
  const lost=entry('lost.txt','lost');Object.defineProperty(lost.file,'slice',{value:()=>({arrayBuffer:async()=>{throw Error('File permission revoked');}})});
  const one=entry('manual.txt','hello'),empty=entry('empty.txt','');
  const r=await comparePhotos([one,empty,lost],[lost,empty],false,new AbortController().signal,()=>{});
  let blocked=false;try{checkSelections(Array(501).fill(one),[one]);}catch{blocked=true;}
  const c=new AbortController();c.abort();let cancelled=false;try{await comparePhotos([one],[one],false,c.signal,()=>{});}catch(e){cancelled=e.name==='AbortError';}
  return {statuses:r.findings.map(f=>f.status),extras:r.extra.map(e=>[e.path,e.hash,e.readError]),blocked,cancelled};
 });
 assert.deepEqual(edge.statuses,['no exact copy','empty','unreadable']);assert.equal(edge.extras[0][1],null);assert(edge.extras[0][2].includes('permission revoked'));assert(edge.blocked&&edge.cancelled);
 assert(!posts.some(s=>s.includes('same-name.bin')||s.includes(hash)||s.includes('formula test')));
 console.log('Demo exact=2 unmatched=3 review=1 flags=3; visual preview; exact CSV bytes and full filtered report; whole-file multi-chunk SHA-256; renamed/same path/fewer copies/changed; formula protection; folder selection; mobile viewport; no file-bearing POSTs.');
}finally{await browser.close();}
