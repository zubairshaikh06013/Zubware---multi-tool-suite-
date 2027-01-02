import puppeteer from 'puppeteer-core';
import { mkdtemp, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

if(!process.env.CHROME_PATH)throw new Error('Set CHROME_PATH to an installed Chromium executable');
const dest=await mkdtemp(path.join(tmpdir(),'zubware-meta-download-'));
const url=process.env.VIDEO_METADATA_URL||'http://127.0.0.1:4177/video-metadata-remover';
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
  const page=await browser.newPage();
  const cdp=await page.createCDPSession();
  await cdp.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dest});
  await page.setViewport({width:390,height:844,isMobile:true,deviceScaleFactor:1,hasTouch:true});
  const errors=[], posts=[];
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('request',req=>{if(req.method()==='POST')posts.push(req.url());});
  await page.goto(url,{waitUntil:'networkidle2',timeout:120000});
  await page.waitForSelector('[data-testid="video-metadata-tool"]',{timeout:120000});
  assert.equal(await page.$eval('h1',el=>el.textContent.includes('Video Metadata Remover')),true);
  const click=async text=>{
    const clicked=await page.evaluate(t=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===t);if(!b||b.disabled)return false;b.click();return true;},text);
    assert.ok(clicked,'button '+text);
  };
  const choose=async(file)=>{
    const picker=await page.$('[data-testid="video-metadata-file"]');
    await picker.uploadFile(file);
  };
  const clickLabel=async(text)=>page.evaluate(t=>{
    const checkbox=[...document.querySelectorAll('label')].find(e=>e.textContent.includes(t))?.querySelector('input');
    if(!checkbox||checkbox.disabled)throw Error('Missing checkbox '+t);checkbox.click();
  },text);
  const removeDisabled=async()=>page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Remove selected metadata')?.disabled);
  const beforeCount=async()=>{await page.waitForSelector('[data-testid="metadata-before-count"]',{timeout:60000});return page.$eval('[data-testid="metadata-before-count"]',el=>el.textContent);};
  const afterCount=async()=>{await page.waitForSelector('[data-testid="metadata-result"]',{timeout:60000});return page.$eval('[data-testid="metadata-after-count"]',el=>el.textContent);};
  const downloaded=async(name)=>{for(let i=0;i<60;i++){const filename=(await readdir(dest)).find(x=>x===name);if(filename)return path.join(dest,filename);await new Promise(r=>setTimeout(r,200));}throw Error('Downloaded copy missing '+name);};
  const hashes=f=>execFileSync('ffprobe',['-v','error','-show_packets','-show_entries','packet=stream_index,pts,dts,duration,size,data_hash','-show_data_hash','sha256','-of','json',f],{encoding:'utf8'});
  // A pending sample fetch can be cancelled, and the old operation must not reappear.
  let held;
  await page.setRequestInterception(true);
  const hold=req=>{if(req.url().endsWith('/resources/video-metadata/sample.mp4'))held=req;else req.continue().catch(()=>{});};
  page.on('request',hold);
  await click('Try a sample video');
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(e=>e.textContent.trim()==='Cancel'));
  await click('Cancel');
  if(held)await held.abort().catch(()=>{});
  page.off('request',hold);await page.setRequestInterception(false);
  assert.equal(await page.$('[data-testid="metadata-result"]'),null);
  assert.equal(await page.$eval('[data-testid="video-metadata-file"]',el=>el.disabled),false);
  await click('Try a sample video');
  await page.waitForSelector('[data-testid="metadata-before-count"]',{timeout:60000});
  assert.equal(await page.$eval('[data-testid="metadata-before-count"]',el=>el.textContent),'2');
  assert.equal(await page.$eval('[data-testid="metadata-input-size"]',el=>el.textContent),'19.91 KB');
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Remove selected metadata').disabled),true);
  await page.evaluate(()=>[...document.querySelectorAll('label')].find(e=>e.textContent.includes('I own this video')).querySelector('input').click());
  await click('Remove selected metadata');
  await page.waitForSelector('[data-testid="metadata-result"]',{timeout:60000});
  assert.equal(await page.$eval('[data-testid="metadata-after-count"]',el=>el.textContent),'0');
  assert.equal(await page.$eval('[data-testid="metadata-output-size"]',el=>el.textContent),'19.91 KB');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
  await click('Preview result');
  await page.waitForFunction(()=>!!document.querySelector('video')&&document.querySelector('video').readyState>=1,{timeout:15000});
  const duration=await page.$eval('video',el=>el.duration);
  assert.ok(Math.abs(duration-1)<.2,'video metadata preview duration');
  await click('Download cleaned copy');
  let filename;
  for(let i=0;i<60;i++){filename=(await readdir(dest)).find(x=>x.endsWith('-metadata-cleaned.mp4'));if(filename)break;await new Promise(r=>setTimeout(r,200));}
  assert.ok(filename,'downloaded copy exists');
  const actual=await readFile(path.join(dest,filename));assert.equal(actual.length,19909);
  const tags=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format_tags','-of','json',path.join(dest,filename)],{encoding:'utf8'})).format.tags;
  assert.equal(tags.title,undefined);assert.equal(tags.comment,undefined);assert.equal(tags.location,undefined);
  await click('Clear');
  const picker=await page.$('[data-testid="video-metadata-file"]');await picker.uploadFile(path.resolve('public/resources/video-metadata/sample.mp4'));
  await page.waitForSelector('[data-testid="metadata-before-count"]',{timeout:60000});
  assert.equal(await page.$eval('[data-testid="metadata-before-count"]',el=>el.textContent),'2');
  // Cleaned file intentionally reports no supported tags and cannot create another result.
  await click('Clear');
  await choose(path.join(dest,filename));assert.equal(await beforeCount(),'0');
  assert.equal(await page.$('[data-testid="metadata-result"]'),null);
  await click('Clear');
  const original=path.resolve('public/resources/video-metadata/sample.mp4');
  const inputBytes=await readFile(original);
  const malformed=Buffer.alloc(8);malformed.writeUInt32BE(100);malformed.write('free',4);
  const badPath=path.join(dest,'broken.mp4');await writeFile(badPath,Buffer.concat([inputBytes,malformed]));
  await choose(badPath);await page.waitForSelector('[role="alert"]');
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('[role="alert"]')].some(e=>e.textContent.includes('Invalid box length'))));
  assert.equal(await page.$('[data-testid="metadata-result"]'),null);
  await click('Clear');
  // Synthetic identifier boxes, not valid signed credentials.
  const uuid=(id,payload)=>{const p=Buffer.from(payload),h=Buffer.alloc(24);h.writeUInt32BE(h.length+p.length);h.write('uuid',4);Buffer.from(id,'hex').copy(h,8);return Buffer.concat([h,p]);};
  const credentialPath=path.join(dest,'credential-fixture.mp4');
  await writeFile(credentialPath,Buffer.concat([inputBytes,uuid('d8fec3d61b0e483c92975828877ec481','NOT_SIGNED_TEST_CREDENTIAL'),uuid('00112233445566778899aabbccddeeff','KEEP_UNKNOWN_UUID')]));
  await choose(credentialPath);assert.equal(await beforeCount(),'3');
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('label')].find(e=>e.textContent.includes('Recognized Content Credentials')).querySelector('input').checked),false);
  await clickLabel('I own this video');assert.equal(await removeDisabled(),true);
  await clickLabel('I understand the provenance');assert.equal(await removeDisabled(),false);
  await click('Remove selected metadata');assert.equal(await afterCount(),'1');
  await clickLabel('Recognized Content Credentials');
  assert.equal(await page.$('[data-testid="metadata-result"]'),null);
  await click('Remove selected metadata');assert.equal(await afterCount(),'0');
  await click('Download cleaned copy');
  const credentialOutput=await readFile(await downloaded('credential-fixture-metadata-cleaned.mp4'));
  assert.equal(credentialOutput.includes(Buffer.from('NOT_SIGNED_TEST_CREDENTIAL')),false);
  assert.equal(credentialOutput.includes(Buffer.from('KEEP_UNKNOWN_UUID')),true);
  await click('Clear');
  // Complete fMP4 with silent AAC audio; roundtrip through actual browser download.
  const frag=path.join(dest,'fragmented-browser.mp4');
  execFileSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc2=size=160x90:rate=10:duration=2','-f','lavfi','-i','anullsrc=r=44100:cl=mono','-shortest','-c:v','libx264','-pix_fmt','yuv420p','-g','5','-c:a','aac','-movflags','+frag_keyframe+empty_moov+default_base_moof','-metadata','title=QA','-metadata','comment=nonprivate fixture',frag]);
  await choose(frag);assert.ok(Number(await beforeCount())>0);
  assert.ok(await page.evaluate(()=>document.querySelector('[data-testid="video-metadata-tool"]').innerText.includes('MP4 (fragmented)')));
  await clickLabel('I own this video');await click('Remove selected metadata');assert.equal(await afterCount(),'0');
  await click('Download cleaned copy');
  const fragOut=await downloaded('fragmented-browser-metadata-cleaned.mp4');
  assert.equal((await readFile(fragOut)).length,(await readFile(frag)).length);
  assert.equal(hashes(frag),hashes(fragOut));
  assert.equal(hashes(original),hashes(path.join(dest,filename)));
  // The illustrated guide is present in the interactive route, and stays readable at 390px.
  await page.waitForSelector('[data-testid="video-metadata-guide"]');
  assert.ok(await page.$eval('[data-testid="video-metadata-guide"]',el=>el.innerText.includes('243 B')&&el.innerText.includes('12 / 12')&&el.querySelectorAll('figure img').length===2));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
  console.log('Edge checks: delayed sample cancellation/reset, cleaned no-target file, malformed input, credential opt-in gate, unknown UUID preservation, complete fragmented MP4 actual download packet hashes; guide/mobile overflow passed.');
  // Local functionality makes no POST requests with video bytes; known page integrations
  // may submit independent site analytics, so list POST targets rather than claim none.
  console.log(JSON.stringify({mobileViewport:390,downloadBytes:actual.length,duration,realPickerVerified:true,pageErrors:errors,postTargets:posts}));
  assert.equal(errors.length,0);
} finally {await browser.close();await rm(dest,{recursive:true,force:true});}
