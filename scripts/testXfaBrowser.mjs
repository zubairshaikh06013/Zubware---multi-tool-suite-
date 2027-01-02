import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {PDFDocument} from 'pdf-lib';
const BASE=process.env.XFA_TEST_URL || 'http://127.0.0.1:4178/xfa-pdf-viewer';
const fixtures=process.env.XFA_FIXTURES || 'public/resources/xfa-demo';
const out=process.env.XFA_TEST_OUT || '/tmp/xfa-qa-output';
await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--ignore-certificate-errors','--disable-gpu']});
const page=await browser.newPage();
const client=await page.createCDPSession();
await client.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:out});
await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});
let failures=[];
page.on('pageerror', e=>console.log('Page error:', String(e).slice(0,180)));
let unexpectedPosts=[];
page.on('request', req=>{if(req.method()==='POST')unexpectedPosts.push({url:req.url(),len:req.postData()?.length||0})});
const byText=(str)=>page.evaluate((s)=>{const button=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===s); if(!button)throw Error('Missing button: '+s);button.click()},str);
const waitResult=async()=>{await page.waitForFunction(()=>[...document.querySelectorAll('h3,[role=alert]')].some(e=>e.textContent.includes('XFA preview ready')||e.getAttribute('role')==='alert'),{timeout:120000});return await page.evaluate(()=>({result:[...document.querySelectorAll('h3')].some(e=>e.textContent.includes('XFA preview ready')),error:document.querySelector('[role=alert]')?.textContent.trim()||'',body:document.body.innerText.slice(0,4000),width:document.documentElement.scrollWidth,viewport:window.innerWidth}))};
const select=async(name)=>{await page.$('input[data-testid="xfa-file"]').then(e=>e.uploadFile(path.join(fixtures,name)));return await waitResult()};
const open=async()=>{await page.goto(BASE,{waitUntil:'domcontentloaded',timeout:40000});await page.waitForSelector('input[data-testid="xfa-file"]',{timeout:30000});};
const download=async(name)=>{const fname=name.replace(/\.pdf$/i,'')+'-compatible.pdf';let dst=path.join(out,fname);await fs.rm(dst,{force:true});await page.evaluate(()=>{const check=[...document.querySelectorAll('input[type=checkbox]')].find(c=>c.parentElement.textContent.includes('checked all pages'));if(!check)throw Error('Review checkbox not found');check.click();});await byText('Download compatible PDF');
 for(let i=0;i<120;i++){try{let data=await fs.readFile(dst);if(data.length>100){let pdf=await PDFDocument.load(data);let sizes=pdf.getPages().map(p=>p.getSize());return {file:dst,bytes:data.length,pages:pdf.getPageCount(),sizes}}}catch{}await new Promise(r=>setTimeout(r,250));}throw Error('Download missing')};
async function trial(name,type){try{await open();let r=name==='demo'? (await byText('Try a sample XFA form'),await waitResult()):await select(name);
if(type==='password'||type==='denied'){assert.match(r.error,/password/i);await page.type('#xfa-password','wrong');await byText('Open PDF');await page.waitForFunction(()=>document.querySelector('[role=alert]')?.textContent.includes('Incorrect PDF password'),{timeout:30000});await page.type('#xfa-password','demo123');await byText('Open PDF');r=await waitResult()}
if(type==='reject'||type==='denied'){assert(!r.result);if(type==='denied')assert.match(r.error,/does not permit printing/i);console.log(JSON.stringify({name,error:r.error}));return;}
if(!r.result){console.log(JSON.stringify({name,error:r.error}));if(type==='optional')return;throw Error(r.error||'No result')}
const meta=await page.evaluate(()=>({inputOutput:document.body.innerText.match(/Input file\n.*\n.*bytes\nOutput PDF\n.*\n.*bytes/)?.[0],dimensions:[...document.querySelectorAll('img[alt^="Rendered XFA page"]')].map(im=>[im.naturalWidth,im.naturalHeight]),pages:[...document.querySelectorAll('h3')].find(e=>e.textContent.includes('XFA preview ready'))?.parentElement.textContent,downloadDisabled:[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Download compatible PDF'))?.disabled,scroll:document.documentElement.scrollWidth,width:window.innerWidth}));
assert(meta.downloadDisabled);assert(meta.scroll<=meta.width+2,'Mobile horizontal overflow');
await page.$('img[alt^="Rendered XFA page"]').then(e=>e.screenshot({path:path.join(out,name.replace('.pdf','')+'-preview.png')}));
const displayed=await page.evaluate(()=>({input:Number(document.querySelector('[data-testid=xfa-input-size]').dataset.bytes),output:Number(document.querySelector('[data-testid=xfa-output-size]').dataset.bytes)}));
const imageBytes=await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('img[alt^="Rendered XFA page"]').src)).arrayBuffer())));
await fs.writeFile(path.join(out,name.replace('.pdf','')+'-raw-preview.png'),Buffer.from(imageBytes));
await byText('Zoom for details');
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'Zoom must not cause page overflow');
await byText('Fit to screen');
let count=Number(await page.evaluate(()=>[...document.querySelectorAll('span')].map(e=>e.textContent).find(s=>/^Page \d+ of \d+$/.test(s))?.split(' of ')[1]));
assert(count>=1);
if(count>1){assert(await page.evaluate(()=>[...document.querySelectorAll('input[type=checkbox]')].find(c=>c.parentElement.textContent.includes('checked all pages')).disabled));for(let i=2;i<=count;i++){await byText('Next');await page.waitForFunction((n,total)=>[...document.querySelectorAll('span')].some(e=>e.textContent===`Page ${n} of ${total}`),{},i,count);}}
const dl=await download(name==='demo'?'sample-dynamic-form.pdf':name);
assert.equal(dl.bytes,displayed.output,'Output bytes must exactly match downloaded file');
const expectedInput=await fs.stat(name==='demo'?'public/resources/xfa-demo/sample-dynamic-form.pdf':path.join(fixtures,name));assert.equal(displayed.input,expectedInput.size,'Input bytes must match selected file');
assert.equal(dl.pages,count,'Export page count must match preview');
console.log('EXACT BYTES',JSON.stringify({name,...displayed}));
console.log(JSON.stringify({name,meta,...dl}));
if(name==='sample.pdf'||name==='demo'||name==='encrypted.pdf'){assert.equal(dl.pages,1);assert(Math.abs(dl.sizes[0].width-612)<1&&Math.abs(dl.sizes[0].height-792)<1)}
}catch(e){failures.push(name+': '+e.message);console.log('FAIL',name,e.message)}}
async function checkLimitsAndCancel(){
 await open();
 await page.evaluate(()=>{const x=document.querySelector('input[data-testid="xfa-file"]');const dt=new DataTransfer();dt.items.add(new File([new Uint8Array(40_000_001)],'too-large.pdf',{type:'application/pdf'}));x.files=dt.files;x.dispatchEvent(new Event('change',{bubbles:true}));});
 let r=await waitResult();assert.match(r.error,/40 MB/);assert(!r.result);console.log('Oversize rejected');
 await open();
 // Block the sample request until cancellation, making it deterministic.
 await page.setRequestInterception(true);
 let delayed;
 const hold=req=>{if(req.url().includes('/resources/xfa-demo/sample-dynamic-form.pdf'))delayed=req;else void req.continue().catch(()=>{});};
 page.on('request',hold);
 await byText('Try a sample XFA form');
 await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Cancel'&&!b.disabled));
 await byText('Cancel');
 await page.waitForFunction(()=>document.body.innerText.includes('Processing cancelled.'));
 if(delayed)await delayed.abort().catch(()=>{});
 page.off('request',hold);await page.setRequestInterception(false);
 console.log('Sample fetch cancellation passed');
}
try{
 if(process.env.XFA_SINGLE){await trial(process.env.XFA_SINGLE,'good')}else{await checkLimitsAndCancel();await trial('demo','good');
 for(const [name,type] of [['sample.pdf','good'],['encrypted.pdf','password'],['no-print.pdf','denied'],['ordinary.pdf','reject'],['corrupt.pdf','reject'],['ema-blank.pdf','good'],['ircc-blank.pdf','optional']]){try{await fs.access(path.join(fixtures,name));await trial(name,type)}catch{console.log('Skipped missing optional fixture',name)}}
 }
console.log('POST requests (analytics only expected):',JSON.stringify(unexpectedPosts));
}finally{await browser.close()}
if(failures.length){console.error(failures);process.exitCode=1;}
