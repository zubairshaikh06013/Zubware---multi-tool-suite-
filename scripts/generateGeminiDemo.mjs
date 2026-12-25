// Original Zubware illustration and synthetic test overlay. Uses existing
// MIT-licensed opacity map, then processes the fixture with the app engine.
// This is a controlled demo, not a photo from Gemini or a customer file.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { removeSparkleAdaptive } from '../src/lib/video/geminiImageEngine.js';
const dest = 'public/resources/gemini-demo';
await fs.mkdir(dest, { recursive: true });
const source = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768" viewBox="0 0 1024 768">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#253578"/><stop offset=".58" stop-color="#e1849b"/><stop offset="1" stop-color="#fbd69b"/></linearGradient>
 <linearGradient id="lake" x2=".1" y2="1"><stop stop-color="#548c9e"/><stop offset="1" stop-color="#183756"/></linearGradient>
 <linearGradient id="hill" x2="1" y2="1"><stop stop-color="#507f88"/><stop offset="1" stop-color="#263b60"/></linearGradient>
 <linearGradient id="island" x2="0" y2="1"><stop stop-color="#254c4f"/><stop offset="1" stop-color="#1b333f"/></linearGradient>
</defs>
<rect width="1024" height="768" fill="url(#sky)"/>
<circle cx="677" cy="236" r="90" fill="#ffddb2" opacity=".85"/>
<path d="M0 379L127 212 235 319 355 155 538 377 655 280 770 365 883 204 1024 370V490H0Z" fill="#637597"/>
<path d="M0 434L197 265 325 395 440 264 552 380 688 303 823 380 1024 273V510H0Z" fill="url(#hill)"/>
<path d="M0 431Q173 405 291 424T566 413 800 426 1024 412V768H0Z" fill="url(#lake)"/>
<path d="M0 484Q192 444 354 480T740 470 1024 482" stroke="#f5c59a" stroke-opacity=".5" stroke-width="5" fill="none"/>
<g fill="none" stroke-linecap="round">
<path d="M35 518Q126 498 219 511M300 522q158-18 310 1m114-2q92-10 233 0M32 565Q166 542 325 559m120 24q160-25 350-9m47 19 154-8" stroke="#7cb4be" stroke-width="5" opacity=".75"/>
<path d="M80 617q108-13 218-5m138 26q125-13 259 1m77-16q102-9 231-2M40 684q160-13 310 0m132 33q190-19 495 3" stroke="#96d2d1" stroke-width="3.5" opacity=".75"/>
<path d="M540 513h160m-132 29h112m-94 38h92m-66 28h75" stroke="#f5c59a" stroke-width="4" opacity=".7"/>
</g>
<path d="M0 768V590L63 538 128 545 210 634 268 667 340 768Z" fill="url(#island)"/>
<g fill="#122f43"><path d="M60 534l32-93 33 93h-22v40H82v-40Z"/><path d="M115 559l37-108 37 108h-24v58h-25v-58Z"/><path d="M0 565 34 470 68 565H47v55H24v-55Z"/></g>
<g transform="translate(490 480)"><path d="M0 75h125l-30 23H27Z" fill="#213044"/><path d="M62 0v75" stroke="#fff1d8" stroke-width="4"/><path d="M58 8 10 69h48Z" fill="#ffdd99"/><path d="M66 13 117 69H66Z" fill="#ea988d"/></g>
<path d="M0 735Q134 710 250 732T504 744" fill="none" stroke="#538e8e" stroke-width="3"/>
</svg>`;
await fs.writeFile(path.join(dest,'illustration.svg'),source);
const w=1024,h=768;
const clean=new Uint8ClampedArray(await sharp(Buffer.from(source)).ensureAlpha().raw().toBuffer());
const engine = await fs.readFile('src/lib/video/geminiImageEngine.js','utf8');
const map = Buffer.from(engine.match(/a48: "([^"]+)"/)[1],'base64');
if(map.length!==48*48) throw Error('Invalid source opacity map');
const marked=new Uint8ClampedArray(clean);
const gain=1, ix=w-48-32, iy=h-48-32;
for(let y=0;y<48;y++)for(let x=0;x<48;x++){
 const a=map[y*48+x]/255*gain;
 const j=((iy+y)*w+ix+x)*4;
 for(let c=0;c<3;c++) marked[j+c]=Math.round(marked[j+c]*(1-a)+255*a);
}
const output=new Uint8ClampedArray(marked);
const result=removeSparkleAdaptive(output,w,h,null,false);
if(!result?.ok||Math.abs(result.x-(ix+24))>4||Math.abs(result.y-(iy+24))>4) throw Error('Demo watermark failed detection: '+JSON.stringify(result));
const raw={width:w,height:h,channels:4};
await sharp(Buffer.from(marked),{raw}).png({compressionLevel:9,palette:false}).toFile(path.join(dest,'sample-input.png'));
await sharp(Buffer.from(output),{raw}).png({compressionLevel:9,palette:false}).toFile(path.join(dest,'sample-output.png'));
const box={left:w-190,top:h-190,width:190,height:190};
await sharp(Buffer.from(marked),{raw}).extract(box).webp({lossless:true}).toFile(path.join(dest,'before.webp'));
await sharp(Buffer.from(output),{raw}).extract(box).webp({lossless:true}).toFile(path.join(dest,'after.webp'));
const overlay=Buffer.alloc(48*48*4);for(let i=0;i<map.length;i++){overlay[i*4]=overlay[i*4+1]=overlay[i*4+2]=255;overlay[i*4+3]=map[i];}
await sharp(overlay,{raw:{width:48,height:48,channels:4}}).png().toFile('/tmp/zubware-sparkle-overlay.png');
await sharp(Buffer.from(clean),{raw}).png().toFile('/tmp/zubware-clean-illustration.png');
const changes=output.reduce((sum,byte,i)=>sum+(byte!==marked[i]?1:0),0);
console.log('Synthetic controlled image demo:',result,'changed bytes',changes);
