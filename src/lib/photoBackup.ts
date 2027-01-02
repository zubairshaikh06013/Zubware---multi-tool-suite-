import CryptoJS from 'crypto-js';

export const MAX_FILES = 500;
export const MAX_FILE_BYTES = 256 * 1024 ** 2;
export const MAX_TOTAL_BYTES = 4 * 1024 ** 3;
const CHUNK = 2 * 1024 ** 2;
const VISUAL_BYTES = 32 * 1024 ** 2;
const PHOTO = /\.(?:jpe?g|png|webp)$/i;
export type SelectedFile = {file:File; path:string};
type Visual = {width:number;height:number;rgb:Uint8Array;bits:Uint8Array;texture:number};
export type Entry = SelectedFile & {id:number; hash:string|null; readError:string|null; visual:Visual|null; decode:string};
export type Candidate = {entry:Entry;distance:number;pixelDelta:number;confidence:'strong'|'possible'};
export type Finding = {source:Entry; exact:Entry|null; status:'exact'|'renamed'|'fewer copies'|'changed path'|'no exact copy'|'unreadable'|'empty'; candidates:Candidate[]; samePath:Entry|null};
export type Comparison = {findings:Finding[]; destination:Entry[]; extra:Entry[]; sourceBytes:number; destinationBytes:number; visual:boolean};
const abort = (signal:AbortSignal) => { if(signal.aborted) throw new DOMException('Cancelled','AbortError'); };
const pause = () => new Promise<void>(r=>setTimeout(r,0));
export function selected(files:FileList|File[]):SelectedFile[] {
  return Array.from(files,file=>({file,path:file.webkitRelativePath?file.webkitRelativePath.split('/').slice(1).join('/'):file.name}));
}
export function checkSelections(a:SelectedFile[],b:SelectedFile[]) {
  if(!a.length||!b.length)throw new Error('Choose files in both the original and backup selection.');
  if(a.length>MAX_FILES||b.length>MAX_FILES)throw new Error('Choose at most 500 files per side. Split both sets into the same smaller batches.');
  if([...a,...b].some(x=>x.file.size>MAX_FILE_BYTES))throw new Error('A file exceeds 256 MiB. Choose smaller files or verify that file separately.');
  if([...a,...b].reduce((n,x)=>n+x.file.size,0)>MAX_TOTAL_BYTES)throw new Error('The combined selection exceeds 4 GiB. Compare equivalent smaller batches.');
}
async function sha256(file:File,signal:AbortSignal) {
  const sha=CryptoJS.algo.SHA256.create();
  for(let offset=0;offset<file.size;offset+=CHUNK) {
    abort(signal);
    const data=new Uint8Array(await file.slice(offset,offset+CHUNK).arrayBuffer());
    if(data.length!==Math.min(CHUNK,file.size-offset))throw new Error('The file could not be fully read.');
    const words:number[]=[];
    for(let i=0;i<data.length;i++) words[i>>>2]=(words[i>>>2]||0)|(data[i]<<(24-(i%4)*8));
    sha.update(CryptoJS.lib.WordArray.create(words,data.length));
    await pause();
  }
  abort(signal);return sha.finalize().toString(CryptoJS.enc.Hex);
}
function visualOf(pixels:Uint8ClampedArray,width:number,height:number):Visual {
  const rgb=new Uint8Array(16*16*3), g:number[]=[];
  for(let i=0;i<256;i++){const k=i*4;rgb.set(pixels.subarray(k,k+3),i*3);g.push((pixels[k]*299+pixels[k+1]*587+pixels[k+2]*114)/1000);}
  const bits=new Uint8Array(64);let n=0, texture=0;
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const idx=row*2*16+col*2;
    const diff=g[idx+1]-g[idx];
    bits[n++]=diff>=0?1:0;
    texture+=Math.abs(diff);
  }
  return {width,height,rgb,bits,texture:texture/64};
}
async function readVisual(file:File):Promise<Visual> {
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>48_000_000)throw new Error('Visual check needs a decodable image of at most 48 megapixels.');
    const c=document.createElement('canvas');c.width=c.height=16;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    if(!ctx)throw new Error('Canvas unavailable');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,16,16);ctx.drawImage(image,0,0,16,16);
    return visualOf(ctx.getImageData(0,0,16,16).data,image.naturalWidth,image.naturalHeight);
  }finally{URL.revokeObjectURL(url);}
}
async function readEntries(files:SelectedFile[],visual:boolean,signal:AbortSignal,onProgress:(n:number,path:string)=>void,offset:number):Promise<Entry[]> {
  const entries:Entry[]=[];
  for(const [id,item] of files.entries()){
    abort(signal);onProgress(offset+id,item.path);
    const e:Entry={...item,id,hash:null,readError:null,visual:null,decode:'not checked'};
    if(!item.file.size){e.decode='empty file';entries.push(e);continue;}
    try{e.hash=await sha256(item.file,signal);}catch(err){abort(signal);e.readError=err instanceof Error?err.message:'Could not read file';}
    if(visual&&e.hash&&PHOTO.test(item.path)){
      if(item.file.size>VISUAL_BYTES)e.decode='byte check only (visual size limit)';
      else try{e.visual=await readVisual(item.file);e.decode='opened in browser';}
      catch{e.decode='browser could not open for visual check';}
    }else if(visual&&e.hash)e.decode='byte check only (format)';
    abort(signal);entries.push(e);await pause();
  }
  return entries;
}
function similarity(a:Visual,b:Visual):Omit<Candidate,'entry'>|null {
  // Avoid very flat images; repeated backgrounds and burst photos still require human review.
  if(Math.min(a.texture,b.texture)<2.5 || Math.abs(Math.log((a.width/a.height)/(b.width/b.height)))>0.065)return null;
  let distance=0;for(let i=0;i<64;i++)distance+=a.bits[i]!==b.bits[i]?1:0;
  if(distance>12)return null;
  let delta=0;for(let i=0;i<a.rgb.length;i++)delta+=Math.abs(a.rgb[i]-b.rgb[i]);
  const pixelDelta=delta/a.rgb.length;
  if(pixelDelta>15)return null;
  return {distance,pixelDelta,confidence:distance<=6&&pixelDelta<=8?'strong':'possible'};
}
export async function comparePhotos(a:SelectedFile[],b:SelectedFile[],visual:boolean,signal:AbortSignal,onProgress:(n:number,path:string)=>void):Promise<Comparison> {
  checkSelections(a,b);
  const source=await readEntries(a,visual,signal,onProgress,0);
  const destination=await readEntries(b,visual,signal,onProgress,a.length);
  const used=new Set<number>(), byHash=new Map<string,Entry[]>(),byPath=new Map<string,Entry[]>();
  for(const e of destination){if(e.hash)byHash.set(e.hash,[...(byHash.get(e.hash)||[]),e]);byPath.set(e.path,[...(byPath.get(e.path)||[]),e]);}
  const matches=new Map<number,Entry>();
  // Reserve exact same-path matches before assigning renamed copies; no destination reused.
  for(const e of source){if(!e.hash)continue;const d=byHash.get(e.hash)?.find(x=>x.path===e.path&&!used.has(x.id));if(d){matches.set(e.id,d);used.add(d.id);}}
  for(const e of source){if(!e.hash||matches.has(e.id))continue;const d=byHash.get(e.hash)?.find(x=>!used.has(x.id));if(d){matches.set(e.id,d);used.add(d.id);}}
  const extra=destination.filter(e=>!used.has(e.id)),findings:Finding[]=[];
  for(const e of source){
    abort(signal);
    const exact=matches.get(e.id)||null;
    const samePath=byPath.get(e.path)?.[0]||null;
    const status:Finding['status']=e.file.size===0?'empty':!e.hash?'unreadable':exact?(exact.path===e.path?'exact':'renamed'):byHash.has(e.hash)?'fewer copies':samePath?.hash&&samePath.hash!==e.hash?'changed path':'no exact copy';
    const candidates:Candidate[]=[];
    if(!exact&&e.visual&&e.hash&&status!=='fewer copies'){
      for(const d of extra){if(!d.visual||!d.hash||d.hash===e.hash)continue;const match=similarity(e.visual,d.visual);if(match)candidates.push({entry:d,...match});}
      candidates.sort((x,y)=>x.pixelDelta-y.pixelDelta||x.distance-y.distance);
    }
    findings.push({source:e,exact,status,candidates:candidates.slice(0,3),samePath});
    if(e.id%10===0){onProgress(a.length+b.length,'Comparing file contents and visual candidates…');await pause();}
  }
  return {findings,destination,extra,sourceBytes:a.reduce((n,e)=>n+e.file.size,0),destinationBytes:b.reduce((n,e)=>n+e.file.size,0),visual};
}
function cell(x:unknown){let s=String(x??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export function reportCsv(r:Comparison):Blob {
  const rows:unknown[][]=[['role','status','source path','source bytes','source SHA-256','source visual check','destination path','destination bytes','destination SHA-256','destination visual check','review notes']];
  for(const f of r.findings){let d=f.exact||f.samePath;rows.push(['source',f.status,f.source.path,f.source.file.size,f.source.hash,f.source.decode,d?.path,d?.file.size,d?.hash,d?.decode,f.source.readError||d?.readError||f.candidates.map(c=>c.entry.path+' ('+c.confidence+' visual similarity only)').join('; ')]);}
  for(const e of r.extra)rows.push(['destination',e.file.size===0?'empty':!e.hash?'unreadable':'not used in exact matches','','','','',e.path,e.file.size,e.hash,e.decode,e.readError]);
  return new Blob(['\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
}
function asFile(blob:Blob,name:string){return {file:new File([blob],name,{type:blob.type}),path:name};}
async function scene(kind:number,w:number,h:number,type:string,quality?:number):Promise<Blob>{
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d')!;g.scale(w/320,h/240);
  const sky=g.createLinearGradient(0,0,0,240);sky.addColorStop(0,kind===2?'#b96c58':'#075d8c');sky.addColorStop(.68,kind===2?'#f5d58e':'#b8e8f3');sky.addColorStop(1,'#dbe7a2');g.fillStyle=sky;g.fillRect(0,0,320,240);
  g.fillStyle=kind===2?'#7b3646':'#315f50';g.beginPath();g.moveTo(0,200);g.lineTo(kind===2?140:80,60);g.lineTo(160,165);g.lineTo(230,88);g.lineTo(320,205);g.closePath();g.fill();g.fillStyle='#e9c25c';g.beginPath();g.arc(kind===2?60:264,51,27,0,Math.PI*2);g.fill();g.fillStyle='#1c4954';g.fillRect(0,205,320,35);
  if(kind===1){g.fillStyle='#eee0c0';g.fillRect(30,140,80,58);g.fillStyle='#bd493f';g.beginPath();g.moveTo(24,140);g.lineTo(70,104);g.lineTo(116,140);g.fill();g.fillStyle='#344654';g.fillRect(58,164,22,34);}
  return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('Sample could not be created')),type,quality));
}
export async function samplePhotoComparison(){
  const a=await scene(0,640,480,'image/png'), b=await scene(1,640,480,'image/png'), c=await scene(2,640,480,'image/png'), small=await scene(1,320,240,'image/jpeg',.67);
  return {source:[asFile(a,'mountain.png'),asFile(a,'second-copy.png'),asFile(b,'cottage-original.png'),asFile(c,'sunset.png'),asFile(new Blob(['broken sample']),'unopenable.jpg')],backup:[asFile(a,'renamed-mountain.png'),asFile(small,'cottage-shared.jpg'),asFile(new Blob([]),'empty.jpg'),asFile(new Blob(['broken sample']),'unopenable.jpg')]};
}
