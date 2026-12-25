import assert from 'node:assert/strict';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
const executablePath=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync);
assert.ok(executablePath);
const browser=await puppeteer.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server']});
const page=await browser.newPage();await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const go=async(slug,selector)=>{await page.goto('http://127.0.0.1:4173/'+slug,{waitUntil:'domcontentloaded'});await page.waitForSelector(selector,{timeout:25000})};
const btn=async(label)=>{await page.waitForFunction(t=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()===t&&!b.disabled),{},label);await page.evaluate(t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t&&!b.disabled).click(),label)};
const fill=async(sel,v)=>page.$eval(sel,(el,value)=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));},v);
const inputValue=async(sel)=>page.$eval(sel,el=>el.value);
const assertWidth=async slug=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,slug+' overflow');
try{
 await go('xml-validator','[aria-label="XML input"]');
 const mixed='<p>Hello <b>world</b> !</p>';
 await fill('[aria-label="XML input"]',mixed);await btn('Minify');assert.equal(await inputValue('[aria-label="XML input"]'),mixed);
 await btn('Undo last format');assert.equal(await inputValue('[aria-label="XML input"]'),mixed);
 const original='<root><row>  A   B </row><parsererror>valid element</parsererror></root>';
 await fill('[aria-label="XML input"]',original);await page.waitForFunction(()=>document.body.innerText.includes('Well-Formed XML Document'));
 await btn('Format (Beautify)');const formatted=await inputValue('[aria-label="XML input"]');assert.match(formatted,/<row>  A   B <\/row>/);assert.match(formatted,/\n\s+<row>/);
 await btn('Minify');assert.match(await inputValue('[aria-label="XML input"]'),/<row>  A   B <\/row>/);
 await fill('[aria-label="XML input"]','<root><bad></root>');await page.waitForFunction(()=>document.body.innerText.includes('Syntax Error Detected'));
 await assertWidth('xml-validator');console.log('XML mixed content, whitespace, valid parsererror element, invalid tag and undo passed.');

 await go('random-name-picker','[aria-label="Names list"]');await fill('[aria-label="Names list"]','Asha\nAsha\nBen');
 await btn('Remove duplicate lines');assert.equal(await inputValue('[aria-label="Names list"]'),'Asha\nBen');
 await page.evaluate(()=>[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Remove chosen name')).querySelector('input').click());
 await btn('Pick a Name');await page.waitForFunction(()=>document.querySelector('[aria-label="Names list"]').value.split('\n').length===1);
 await btn('Pick a Name');await page.waitForFunction(()=>document.querySelector('[aria-label="Names list"]').value==='');
 await page.waitForFunction(()=>document.body.textContent.includes('Pick History (2)'));
 await assertWidth('random-name-picker');console.log('Random draw duplicate removal and two unique entries picked without replacement passed.');

 await go('name-picker-wheel','[aria-label="Wheel entries"]');await fill('[aria-label="Wheel entries"]','Asha\nAsha\nBen');
 await btn('Remove duplicate lines');assert.equal(await inputValue('[aria-label="Wheel entries"]'),'Asha\nBen');
 await page.evaluate(()=>[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Automatically remove winner')).querySelector('input').click());
 await btn('SPIN WHEEL');await page.waitForFunction(()=>document.querySelector('[aria-label="Wheel entries"]').value.split('\n').length===1,{timeout:12000});
 await page.waitForFunction(()=>document.body.textContent.includes('Spin history (1)'));
 await assertWidth('name-picker-wheel');console.log('Wheel animation, duplicate handling, auto-removal and history passed.');

 await go('ats-resume-checker','[aria-label="Selected required skills"]');await btn('Try retail example');await page.waitForFunction(()=>document.body.innerText.includes('2 of 4 selected terms found'));
 await assertWidth('ats-resume-checker');console.log('Retail sample returns exactly 50% selected keyword coverage.');

 await go('handwriting-to-text','[aria-label="OCR output"]');await btn('Try printed OCR test sample');await page.waitForSelector('img[alt="Handwriting"]');
 assert.ok(await page.$eval('img[alt="Handwriting"]',e=>e.complete&&e.naturalWidth===720));
 await assertWidth('handwriting-to-text');
 if(process.env.TEST_OCR==='1'){
   await btn('Convert Handwriting to Text');
   await page.waitForFunction(()=>document.querySelector('[aria-label="OCR output"]')?.value.trim()||[...document.querySelectorAll('[role="alert"]')].some(x=>x.innerText.trim()),{timeout:120000});
   const result=await inputValue('[aria-label="OCR output"]');
   assert.match(result,/MEETING NOTES/i,'OCR did not recognize expected sample: '+await page.evaluate(()=>[...document.querySelectorAll('[role="alert"]')].map(x=>x.innerText).join(' ')));
   console.log('English OCR actual printed baseline recognized.');
 } else console.log('Printed test sample generated and previewed; OCR engine check ran separately if enabled.');
 assert.equal(errors.length,0,errors.join('\n'));
 console.log('Five second-recovery pages verified at mobile viewport.');
}finally{await browser.close()}
