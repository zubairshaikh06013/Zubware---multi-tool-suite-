import {mkdir, copyFile, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
const target='public/ocr-engine/7.0.0';
const root='node_modules';
const deps=['tesseract.js','tesseract.js-core','@tesseract.js-data/eng'];
const versions=await Promise.all(deps.map(async n=>JSON.parse(await readFile(path.join(root,n,'package.json'),'utf8')).version));
if(versions.join(',')!=='7.0.0,7.0.0,1.0.0') throw new Error('Update OCR asset version and integration tests when upgrading dependencies');
await mkdir(target,{recursive:true});
const files=[
 ['tesseract.js/dist/worker.min.js','worker.min.js'],
 ['tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js'],
 ['tesseract.js-core/tesseract-core-lstm.wasm','tesseract-core-lstm.wasm'],
 ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','eng.traineddata.gz'],
 ['tesseract.js/LICENSE.md','tesseract-js-LICENSE.md'],
 ['tesseract.js-core/LICENSE','tesseract-core-LICENSE.txt'],
 ['@tesseract.js-data/eng/package.json','english-model-package.json']
];
for(const [source,dest] of files)await copyFile(path.join(root,source),path.join(target,dest));
await writeFile(path.join(target,'NOTICE.txt'),'Tesseract.js 7.0.0 and Tesseract.js-core 7.0.0 are provided under Apache-2.0; English model from @tesseract.js-data/eng 1.0.0 (package metadata MIT, model data derived from Tesseract training data). Original sources: https://github.com/naptha/tesseract.js and https://github.com/naptha/tessdata. The files are served unchanged. See included license and package metadata.\n');
console.log('Prepared same-origin English OCR worker, core and language data.');
