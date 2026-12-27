import assert from 'node:assert/strict';
import { formatGeminiFileSize } from '../src/lib/video/geminiFileSize.ts';
import { geminiInspectionCrop, geminiImageOutputName, encodeGeminiImage } from '../src/lib/video/geminiImageExport.ts';

assert.equal(geminiImageOutputName('photo.png'), 'photo-no-star.png');
assert.equal(geminiImageOutputName('photo.png','jpeg'), 'photo-no-star.jpg');
assert.equal(geminiImageOutputName('photo.png','webp'), 'photo-no-star.webp');
assert.deepEqual(geminiInspectionCrop(1024,768,{x:981,y:710,size:48}),{x:880,y:624,side:144});
assert.deepEqual(geminiInspectionCrop(80,40,{x:0,y:0,size:50}),{x:0,y:0,side:40});
assert.equal(geminiInspectionCrop(1024,768,{x:NaN,y:1,size:48}),null);
assert.equal(geminiInspectionCrop(0,768,{x:2,y:1,size:48}),null);

const calls: unknown[][]=[];
const image={naturalWidth:1024,naturalHeight:768} as HTMLImageElement;
const canvas={
  width:0,height:0,
  getContext(){return {fillStyle:'',fillRect(...args: unknown[]){calls.push(['fill',this.fillStyle,...args])},drawImage(...args: unknown[]){calls.push(['draw',...args])}}},
  toBlob(callback: (blob: Blob)=>void,type: string,quality:number){calls.push(['blob',type,quality,this.width,this.height]); callback(new Blob(['data'],{type}))}
};
Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement(){return canvas}}});
assert.equal((await encodeGeminiImage(image,'jpeg')).type,'image/jpeg');
assert.deepEqual(calls[0],['fill','#fff',0,0,1024,768]);
assert.deepEqual(calls[2],['blob','image/jpeg',0.92,1024,768]);
assert.deepEqual([canvas.width,canvas.height],[1,1]);
calls.length=0;
assert.equal((await encodeGeminiImage(image,'webp')).type,'image/webp');
assert.equal(calls[0][0],'draw');
assert.deepEqual(calls[1],['blob','image/webp',0.92,1024,768]);
canvas.toBlob=(callback)=>callback(new Blob(['data'],{type:'image/png'}));
await assert.rejects(encodeGeminiImage(image,'webp'),/not supported/);
assert.deepEqual([canvas.width,canvas.height],[1,1]);
console.log('Gemini export filenames, JPEG alpha handling, formats, crop bounds and unsupported codec fallback passed');

// Android screenshot: 906.6 KiB and 928.40 KB are the same Blob size.
assert.equal(formatGeminiFileSize(new Blob([new Uint8Array(928400)]).size), '928.40 KB');
assert.equal(formatGeminiFileSize(66293), '66.29 KB');
assert.equal(formatGeminiFileSize(72001), '72.00 KB');
assert.equal(formatGeminiFileSize(999), '999 B');
assert.equal(formatGeminiFileSize(1000), '1.00 KB');
assert.equal(formatGeminiFileSize(1_000_000), '1.00 MB');
assert.equal(formatGeminiFileSize(7_624_000), '7.62 MB');
console.log('Gemini decimal file sizes match download units');
