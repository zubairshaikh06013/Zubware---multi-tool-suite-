import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import QRCode from 'qrcode';
const executablePath=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync);
assert.ok(executablePath);
const browser=await puppeteer.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
const page=await browser.newPage(); await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
const errors=[];page.on('pageerror',err=>errors.push(err.message));
const go=async(slug,selector)=>{await page.goto('http://127.0.0.1:4173/'+slug,{waitUntil:'domcontentloaded'});await page.waitForSelector(selector,{timeout:20000});};
const btn=async(text)=>{await page.waitForFunction(t=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()===t&&!b.disabled),{},text);await page.evaluate(t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t&&!b.disabled).click(),text)};
const fill=async(selector,value)=>{await page.$eval(selector,(el,v)=>{const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));},value)};
const width=async slug=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,slug+' overflows mobile viewport');
try {
  await go('random-letter-generator','[aria-label="Quantity of letters"]');
  await btn('All 5 vowels'); await page.waitForFunction(()=>document.querySelector('output')?.textContent.trim().split(' ').length===5);
  let letters=await page.$eval('output',el=>el.textContent.trim().split(' ')); assert.deepEqual(letters.sort(),['A','E','I','O','U']);
  await btn('Shuffle A–Z'); await page.waitForFunction(()=>document.querySelector('output')?.textContent.trim().split(' ').length===26);
  letters=await page.$eval('output',el=>el.textContent.trim().split(' '));assert.equal(new Set(letters).size,26);
  await width('random-letter-generator');console.log('Random letter presets: 5 unique vowels and 26 unique letters');

  await go('text-reverser','[aria-label="Original input"]');await btn('Accent & emoji');
  await page.waitForFunction(()=>document.querySelector('[aria-label="Reversed output"]').value==='👩‍💻 éfaC');
  await btn('Words');await page.waitForFunction(()=>document.querySelector('[aria-label="Reversed output"]').value==='world hello');
  await btn('Lines');await page.waitForFunction(()=>document.querySelector('[aria-label="Reversed output"]').value==='Third\nSecond\nFirst');
  await width('text-reverser');console.log('Text reversal: Unicode, words, lines');

  await go('currency-calculator','[aria-label="Quoted exchange rate"]');
  await page.select('[aria-label="Source currency"]','USD');await page.select('[aria-label="Target currency"]','INR');
  await fill('[aria-label="Conversion amount"]','100');await fill('[aria-label="Quoted exchange rate"]','90');
  await fill('[aria-label="Percentage fee"]','2');await fill('[aria-label="Fixed source currency fee"]','1');
  await page.waitForFunction(()=>[...document.querySelectorAll('output')].some(e=>e.textContent.includes('8,730.00 INR')));
  await width('currency-calculator');console.log('Manual quote: 100 USD, 90 INR and 3 USD fees = 8,730 INR');

  await go('qr-code-decoder','#qr-decoder-image');
  for(const [mode,payload] of [['text','Zubware sample: QR code read successfully'],['url','https://example.com/'],['wifi','WIFI:T:WPA;S:SampleNetwork;P:example-only;;']]){
    await page.select('[aria-label="Sample QR type"]',mode);await btn('Scan a sample QR');
    await page.waitForFunction(p=>[...document.querySelectorAll('[aria-live="polite"] div')].some(e=>e.textContent===p),{},payload);
  }
  await width('qr-code-decoder');console.log('QR decoder: three actual locally generated sample types decoded correctly');

  await go('age-calculator','[aria-label="Reference date shortcuts"]');await btn('Try leap-day example');
  await page.waitForFunction(()=>[...document.querySelectorAll('tbody tr')].filter(r=>r.textContent.includes('2026-02-28')&&r.textContent.includes('22 years')).length===1);
  await width('age-calculator');console.log('Age leap-day comparison: 22 years on Feb 28, 2026');

  await go('xml-validator','textarea[placeholder="Paste or upload XML document markup here..."]');
  await fill('textarea[placeholder="Paste or upload XML document markup here..."]','<root><a></root>');
  await page.waitForFunction(()=>document.body.innerText.includes('Syntax Error Detected'));
  await fill('textarea[placeholder="Paste or upload XML document markup here..."]','<root><a>1</a></root>');
  await page.waitForFunction(()=>document.body.innerText.includes('Well-Formed XML Document')&&!document.body.innerText.includes('Syntax Error Detected'));
  await width('xml-validator');console.log('XML validator: invalid tag mismatch detected, valid markup accepted');
  for(const slug of ['csv-to-json','crop-image','youtube-title-generator']){
    await go(slug,'meta[name="robots"]');
    const meta=await page.$eval('meta[name="robots"]',el=>el.content);
    assert.ok(meta.startsWith('index'),slug+' index eligibility');
    assert.equal(await page.$eval('link[rel="canonical"]',el=>el.href),'https://www.zubware.com/'+slug);
    await width(slug);
  }
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('All eight recovery URLs passed mobile width and selected functionality/indexing checks; XML validator passed.');
} finally{await browser.close()}
