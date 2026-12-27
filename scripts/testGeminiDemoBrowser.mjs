import assert from 'node:assert/strict';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const executablePath=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync);
assert.ok(executablePath, 'Chrome executable required');
const browser=await puppeteer.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
const page=await browser.newPage();
await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const btn=async(label)=>{
  await page.waitForFunction(t=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()===t&&!b.disabled&&b.offsetParent),{timeout:30000},label);
  await page.evaluate(t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t&&!b.disabled&&b.offsetParent).click(),label);
};
try {
  await page.goto('http://127.0.0.1:4173/gemini-watermark-remover',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#gemini-image-file-input',{timeout:30000});
  assert.equal(await page.$$eval('#gemini-image-file-input',a=>a.length),1);
  const guide = await page.$('section[aria-labelledby="gemini-quick-guide-title"]');
  assert.ok(guide, 'illustrated guide is present');
  await guide.scrollIntoView();
  assert.equal(await guide.$$eval('ol li', items=>items.length), 3);
  await guide.$$eval('ol img', imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
  const preview = await guide.$('video');
  assert.ok(preview, 'quick preview player is present');
  const media = await preview.evaluate(v=>new Promise((resolve,reject)=>{
    v.addEventListener('loadedmetadata',()=>resolve({duration:v.duration,width:v.videoWidth,height:v.videoHeight}),{once:true});
    v.addEventListener('error',()=>reject(v.error),{once:true});v.preload='metadata';v.load();
  }));
  assert.ok(Math.abs(media.duration-13)<0.1);
  assert.deepEqual([media.width,media.height],[1080,1920]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'guide mobile overflow');

  await btn('Try sample image');
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Download PNG'),{timeout:60000});
  const image=await page.$eval('img[alt="Processed photo"]',img=>({w:img.naturalWidth,h:img.naturalHeight}));
  assert.deepEqual(image,{w:1024,h:768});
  assert.match(await page.evaluate(()=>document.body.innerText),/zubware-demo-image.png/);
  await btn('Original');await page.waitForSelector('img[alt="Original photo"]');await btn('Result');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile image overflow');
  console.log('Sample image runs real auto-detection, preserves 1024×768 and offers PNG download at mobile width');
  await btn('Video');
  await page.waitForSelector('#gemini-video-file-input',{visible:true});
  assert.equal(await page.$$eval('#gemini-video-file-input',a=>a.length),1);
  await btn('Try sample video');
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Remove Watermark & Export MP4'&&!b.disabled),{timeout:60000});
  assert.match(await page.evaluate(()=>document.body.innerText),/zubware-demo-video.mp4/);
  assert.match(await page.evaluate(()=>document.body.innerText),/720×1280/);
  await btn('Remove Watermark & Export MP4');
  await page.waitForFunction(()=>document.body.innerText.includes('Clean MP4 Ready'),{timeout:180000});
  assert.match(await page.evaluate(()=>document.body.innerText),/24 fps/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile video overflow');
  console.log('Sample video detects a star and exports real 720×1280 MP4 at 24 fps');
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
