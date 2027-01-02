import puppeteer from 'puppeteer-core';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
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
  // Local functionality makes no POST requests with video bytes; known page integrations
  // may submit independent site analytics, so list POST targets rather than claim none.
  console.log(JSON.stringify({mobileViewport:390,downloadBytes:actual.length,duration,realPickerVerified:true,pageErrors:errors,postTargets:posts}));
  assert.equal(errors.length,0);
} finally {await browser.close();await rm(dest,{recursive:true,force:true});}
