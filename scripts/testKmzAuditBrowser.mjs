import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const fixture=process.env.KMZ_FIXTURES||'/tmp/kmz-audit-fixtures';
const sample=path.resolve('public/resources/kmz-checker-demo/sample.kmz');
const out=process.env.KMZ_TEST_OUT||'/tmp/kmz-audit-output';
await fs.mkdir(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage();
 await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 const requests=[],errors=[];page.on('request',req=>requests.push({url:req.url(),method:req.method()}));page.on('pageerror',e=>errors.push(e.message));
 const cdp=await page.createCDPSession();await cdp.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:out});
 await page.goto(process.env.KMZ_TEST_URL||'http://127.0.0.1:4288/kmz-asset-checker',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForSelector('input[aria-label="Choose KMZ file"]',{timeout:60000});
 const click=async name=>{await page.evaluate(name=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===name);if(!b)throw Error('Button not found: '+name);b.click();},name);};
 const waitText=async text=>page.waitForFunction(t=>document.body.innerText.includes(t),{timeout:30000},text);
 async function load(p){const input=await page.$('input[aria-label="Choose KMZ file"]');await input.uploadFile(p);}
 await click('Try sample KMZ');await waitText('Package audit');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 const measurements=await page.$eval('#kmz-measurements',e=>e.innerText);
 console.log('Measured demo',measurements);
 const found=await page.$eval('[aria-label="KMZ audit results"]',e=>e.innerText);for(const s of ['Bundled','Missing','Case mismatch','Empty','Style found','Style missing','External (unchecked)','Local/absolute path','Unsupported','Multiple KML documents'])assert(found.includes(s),s);
 const section=await page.$('[aria-label="KMZ audit results"]');const element=await section.$('#kmz-measurements');
 // Capture actual demo summary + one case mismatch row at phone width.
 const box=await section.boundingBox();await page.screenshot({path:path.join(out,'summary.png'),clip:{x:box.x,y:box.y,width:box.width,height:490},captureBeyondViewport:true});
 await page.select('select[aria-label="Filter findings"]','review');await waitText('Needs attention');
 await page.evaluate(()=>document.querySelector('input[aria-label="Search references"]').scrollIntoView());
 await page.type('input[aria-label="Search references"]','Images/pin');
 await waitText('1 matching references');
 const row=await page.$('[aria-label="KMZ audit results"] article');await row.screenshot({path:path.join(out,'case.png')});
 await click('JSON report');
 const file=path.join(out,'kmz-asset-audit.json');
 let data;for(let i=0;i<100;i++){try{data=await fs.readFile(file);break}catch{await new Promise(r=>setTimeout(r,100));}}
 assert(data,'report downloaded');
 const parsed=JSON.parse(data);
 assert.equal(parsed.bytes,(await fs.stat(sample)).size);
 assert(measurements.includes(data.length.toLocaleString('en-US')+' bytes'),'reported byte count');
 assert.equal(parsed.entries,5);assert.equal(parsed.documents.length,2);
 const counts=Object.fromEntries([...new Set(parsed.findings.map(f=>f.status))].map(s=>[s,parsed.findings.filter(f=>f.status===s).length]));
 console.log('Counts',counts,'report bytes',data.length);
 assert.deepEqual(counts,{'Bundled':4,'Style found':2,'Missing':2,'Case mismatch':1,'External (unchecked)':1,'Local/absolute path':1,'Unsupported':3,'Empty':1,'Style missing':1});
 assert(parsed.findings.some(f=>f.document==='maps/detail.kml'&&f.resolved==='images/pin.png'&&f.status==='Bundled'));
 assert(parsed.findings.some(f=>f.document==='maps/detail.kml'&&f.resolved==='doc.kml#marker'&&f.status==='Style found'));
 await click('Clear selection');await load(sample);await waitText('Package audit');
 for(const [name,msg] of [['invalid.kmz','between 22 bytes'],['traversal.kmz','Unsafe'],['duplicate.kmz','Duplicate'],['entity.kmz','DTD'],['crc.kmz','CRC mismatch'],['oversize.kmz','expanded XML size'],['false-size.kmz','inflated beyond its declared size']]){
  await load(path.join(fixture,name));await waitText(msg);assert.equal(await page.$('[aria-label="KMZ audit results"]'),null);console.log('Rejected',name,msg);
 }
 await load(path.join(fixture,'case-collision.kmz'));await waitText('Style ambiguous');await waitText('Some archive entries differ only by filename case');await waitText('Encoded separator/control character');await waitText('Control character in URI.');
 assert(!requests.some(r=>r.url.includes('example.invalid')), 'untrusted URL fetched');
 assert(!requests.some(r=>r.method==='POST'&&r.url.includes('127.0.0.1')), 'unexpected local POST');
 assert.deepEqual(errors,[]);
 console.log('PASS mobile entry, native file input, JSON download, filtering, 7 malformed and ambiguous fixtures, no external URL requests, no page runtime errors');
}finally{await browser.close();}
