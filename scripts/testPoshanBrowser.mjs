import puppeteer from 'puppeteer-core';import assert from 'node:assert/strict';
const url=process.env.POSHAN_TEST_URL||'http://127.0.0.1:4291/poshan-calculator';
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 const page=await browser.newPage();await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});const errors=[],network=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>network.push({method:r.method(),url:r.url(),post:r.postData()}));
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent.includes('Calculate growth')&&!b.disabled),{timeout:60000});
 async function click(text){await page.evaluate(x=>{const button=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===x);if(!button)throw Error(x);button.click()},text)}
 async function text(){return page.$eval('[aria-label="Growth screening results"]',e=>e.innerText)}
 await click('Try fictional example');await click('Calculate growth');await page.waitForSelector('[aria-label="Growth screening results"]');
 const initial=await text();for(const v of ['365 days','-0.02','-0.04','-0.06','16.75'])assert(initial.includes(v),v);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert(await page.$('#poshan-height-weight-chart'));assert(await page.$('#poshan-hindi-guide'));
 const chart=await page.$eval('#poshan-height-weight-chart',e=>e.parentElement.innerText);for(const v of ['75.7 / 9.6','85.7 / 11.5','not'])assert(chart.includes(v),v);
 assert(await page.evaluate(()=>document.title.includes('Poshan Calculator Online')));
 assert(!network.some(r=>r.url.includes('googletagmanager.com/gtm.js')));
 await page.$eval('[aria-label="Growth screening results"]',el=>el.scrollIntoView());await page.screenshot({path:'/tmp/poshan-mobile.png'});
 await page.select('select[aria-label="Swelling status"]','yes');assert.equal(await page.$('[aria-label="Growth screening results"]'),null);await click('Calculate growth');assert((await text()).includes('Weight-based screening withheld'));assert(!(await text()).includes('Raw BMI'));
 await click('Reset');assert.equal(await page.$('[aria-label="Growth screening results"]'),null);assert.equal(await page.$eval('input[aria-label="Date of birth"]',i=>i.value),'');
 await click('Try fictional example');await page.select('select[aria-label="Measurement position"]','h');await click('Calculate growth');assert((await text()).includes('76.40 cm'));assert((await text()).includes('position adjusted'));
 assert(!network.some(r=>r.post?.includes('75.7')||r.url.includes('75.7')||r.url.includes('2025-01-01')));assert.deepEqual(errors,[]);
 console.log('Browser verified:',url,'390px, fictional z-scores, reset, edema withholding, position adjustment, no measurement transmission in observed requests');
}finally{await browser.close();}
