import { cpSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const base = resolve('public/xfa-engine');
mkdirSync(base, { recursive:true });
cpSync(resolve('node_modules/pdfjs-dist','LICENSE'),resolve(base,'LICENSE'));
for (const folder of ['cmaps','standard_fonts','wasm']) cpSync(resolve('node_modules/pdfjs-dist', folder), resolve(base,folder), { recursive:true });
