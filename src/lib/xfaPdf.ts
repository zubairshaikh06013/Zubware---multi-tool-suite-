import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import html2canvas from 'html2canvas';
import { PDFDocument } from 'pdf-lib';
import captureCss from '../components/tools/pdf/xfaCapture.css?inline';

export const XFA_LIMIT_BYTES = 40_000_000;
export const XFA_MAX_PAGES = 25;
export const XFA_MAX_PIXELS = 10_000_000;
// Bound decoded image memory across multi-page documents as well as per page.
export const XFA_TOTAL_PIXELS = 45_000_000;
export type XfaPage = { url: string; width: number; height: number; pixelWidth: number; pixelHeight: number };
export type XfaResult = { pages:XfaPage[]; pdf:Uint8Array; lowQuality:boolean };

export class XfaPasswordError extends Error { constructor(public incorrect:boolean){super(incorrect?'Incorrect PDF password. Try again.':'This PDF requires its open password.');} }

// PDF.js exposes embedded raster images as local blob URLs. ForeignObject
// snapshots cannot resolve these reliably, so embed their bytes before capture.
// Never fetch external URLs or SVG documents supplied by the PDF.
const safeImageType=/^image\/(?:png|jpeg|gif|webp)$/i;
const safeDataImage=/^data:image\/(?:png|jpeg|gif|webp);base64,/i;
async function localImageData(value:string,budget:{bytes:number},signal?:AbortSignal):Promise<string>{
  if(safeDataImage.test(value)){
    budget.bytes+=Math.ceil(value.length*0.75);
    if(budget.bytes>20_000_000)throw Error('Embedded images exceed the local image memory budget.');
    return value;
  }
  if(!value.startsWith('blob:') || new URL(value).origin!==window.location.origin)throw Error('This form references an external or unsupported image. Use the original in Adobe Reader.');
  const response=await fetch(value,{signal});
  const blob=await response.blob();
  budget.bytes+=blob.size;
  if(!safeImageType.test(blob.type)||budget.bytes>20_000_000)throw Error('An embedded image is unsupported or exceeds the local image memory budget.');
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error('An embedded image could not be read.'));
    reader.readAsDataURL(blob);
  });
}
// Do not turn links, external images or document-supplied CSS URLs into network requests.
async function sanitize(node:any,budget:{bytes:number},signal?:AbortSignal):Promise<void> {
  if(!node || typeof node !== 'object') return;
  signal?.throwIfAborted();
  const a=node.attributes;
  if(a){
    for(const k of Object.keys(a)){
      const lower=k.toLowerCase(), val=a[k];
      if(lower.startsWith('on')||lower==='href'||lower==='xlink:href'||lower==='action'||lower==='formaction'||lower==='srcset') delete a[k];
      else if(lower==='src'){
        if(typeof val==='string' && val) a[k]=await localImageData(val,budget,signal);
        else delete a[k];
      }
      else if(lower==='style' && val && typeof val==='object'){
        for(const k2 of Object.keys(val)) if(typeof val[k2]==='string' && /url\s*\(/i.test(val[k2]) && !/^url\(["']?data:image\/(?:png|jpeg|gif|webp);base64,/i.test(val[k2])) delete val[k2];
      }
    }
  }
  if(Array.isArray(node.children)) for(const child of node.children)await sanitize(child,budget,signal);
}
function toPng(canvas:HTMLCanvasElement):Promise<Blob> {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not encode a rendered page.')), 'image/png'));
}
function printable(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d',{willReadFrequently:true}); if(!ctx) return false;
  const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
  // Sample all pixels in a coarse grid; a wholly blank capture is never exported.
  for(let i=0;i<data.length;i+=4) if(data[i+3]>20 && Math.min(data[i],data[i+1],data[i+2])<180) return true;
  return false;
}
export async function convertXfa(file:File,password:string,stage:(message:string)=>void,signal?:AbortSignal):Promise<XfaResult>{
  if(file.size>XFA_LIMIT_BYTES) throw Error('File exceeds the 40 MB preview limit. Try a smaller PDF.');
  const data=new Uint8Array(await file.arrayBuffer());
  if(!new TextDecoder().decode(data.subarray(0,1024)).includes('%PDF-')) throw Error('Choose a valid PDF document.');
  signal?.throwIfAborted();
  const workerPort=new Worker(workerUrl,{type:'module'});
  const worker=new pdfjs.PDFWorker({port:workerPort} as any);
  let task:ReturnType<typeof pdfjs.getDocument>|undefined;
  let doc:Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>|undefined;
  const pages:XfaPage[]=[];
  const cancel=()=>{void task?.destroy().catch(()=>{});};
  signal?.addEventListener('abort',cancel,{once:true});
  const assets=new URL('/xfa-engine/',window.location.origin).href;
  try {
    stage('Checking XFA form…');
    task=pdfjs.getDocument({data, password:password||undefined, worker, enableXfa:true, cMapUrl:assets+'cmaps/',cMapPacked:true,standardFontDataUrl:assets+'standard_fonts/',wasmUrl:assets+'wasm/', useWorkerFetch:true});
    try { doc=await task.promise; } catch(err:any) {
      if(err?.name==='PasswordException') throw new XfaPasswordError(err.code===pdfjs.PasswordResponses.INCORRECT_PASSWORD);
      throw err;
    }
    if(!doc.isPureXfa) throw Error('This file is not a supported dynamic XFA form. Ordinary PDFs can be opened in a normal PDF viewer. Some hybrid forms require Adobe Reader.');
    if(doc.numPages<1 || doc.numPages>XFA_MAX_PAGES) throw Error('The form rendered outside the supported 1–25 page range. Use Adobe Reader for this document.');
    const permissions=await doc.getPermissions();
    if(permissions && !permissions.includes(pdfjs.PermissionFlag.PRINT) && !permissions.includes(pdfjs.PermissionFlag.PRINT_HIGH_QUALITY)) throw Error('This document does not permit printing. Export is unavailable.');
    const lowQuality=!!permissions&&!permissions.includes(pdfjs.PermissionFlag.PRINT_HIGH_QUALITY);
    const output=await PDFDocument.create();
    for(let n=1;n<=doc.numPages;n++){
      signal?.throwIfAborted();
      stage(`Rendering page ${n} of ${doc.numPages}…`);
      const page=await doc.getPage(n);
      const xfa=await page.getXfa(); if(!xfa) throw Error(`Page ${n} has no readable XFA layout.`);
      const tree=structuredClone(xfa);
      await sanitize(tree,{bytes:0},signal);
      const viewport=pdfjs.XfaLayer.getPageViewport(tree,{scale:1,rotation:0});
      const width=viewport.width,height=viewport.height;
      if(!Number.isFinite(width)||!Number.isFinite(height)||width<20||height<20||width*height>XFA_MAX_PIXELS) throw Error(`Page ${n} has unsupported dimensions.`);
      // Isolated, invisible on-screen staging; screenshot exactly the preview we will export.
      const frame=document.createElement('iframe');
      frame.title='Temporary local XFA renderer';
      frame.setAttribute('aria-hidden','true');
      frame.setAttribute('sandbox','allow-same-origin');
      frame.tabIndex=-1;
      Object.assign(frame.style,{width:Math.ceil(width)+'px',height:Math.ceil(height)+'px',position:'fixed',left:'0',top:'0',zIndex:'-1',border:'0',pointerEvents:'none'});
      frame.srcdoc='<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data: blob:; frame-src \'self\' blob: about:; "><style>html,body{margin:0;background:#fff;color:#000}</style></head><body></body></html>';
      try {
        await new Promise<void>((resolve,reject)=>{frame.onload=()=>resolve();frame.onerror=()=>reject(Error('Could not initialize local page rendering.'));document.body.append(frame);});
        const frameDoc=frame.contentDocument;
        if(!frameDoc)throw Error('Could not initialize local page rendering.');
        const style=frameDoc.createElement('style');style.textContent=captureCss;frameDoc.head.append(style);
        await document.fonts.ready;
        for(const font of document.fonts)try{frameDoc.fonts.add(font);}catch{}
        const root=frameDoc.createElement('div');
        root.className='zubware-xfa-capture';
        Object.assign(root.style,{width:width+'px',height:height+'px',position:'relative'});
        const layer=frameDoc.createElement('div');
        root.append(layer);frameDoc.body.append(root);
        const links={addLinkAttributes:(a:HTMLAnchorElement)=>{a.removeAttribute('href');a.tabIndex=-1;}} as any;
        pdfjs.XfaLayer.render({div:layer,xfaHtml:tree,viewport:viewport.clone({dontFlip:true}),annotationStorage:doc.annotationStorage,linkService:links,intent:'print'});
        if(!layer.querySelector('.xfaPage') && !layer.children.length) throw Error(`Page ${n} did not render.`);
        const text=(layer.innerText||layer.textContent||'')+' '+Array.from(layer.querySelectorAll('input,textarea,select')).map((e:any)=>e.value||'').join(' ');
        if(/if this message is not eventually replaced/i.test(text)) throw Error('Only the placeholder page could be rendered. Use Adobe Reader for this form.');
        await frameDoc.fonts.ready;
        await Promise.all(Array.from(layer.querySelectorAll<HTMLImageElement>('img[src]')).map(async img=>{
          try{await img.decode();}catch{throw Error(`Page ${n} contains an embedded image that could not be decoded.`);}
          if(!img.naturalWidth||!img.naturalHeight)throw Error(`Page ${n} contains an unreadable embedded image.`);
        }));
        await new Promise(requestAnimationFrame);
        const pixelBudget=Math.min(XFA_MAX_PIXELS,Math.floor(XFA_TOTAL_PIXELS/doc.numPages));
        const scale=Math.min(lowQuality?1:3,Math.sqrt(pixelBudget/(Math.ceil(width)*Math.ceil(height))));
        if(scale<0.85) throw Error(`Page ${n} requires too much rendering memory for a readable export. Use a desktop XFA reader.`);
        // Native SVG foreignObject layout fixes clipped captions and overlapping glyphs
        // from html2canvas's text painter. Fail visibly if this browser cannot capture it.
        let canvas:HTMLCanvasElement;
        try {
          canvas=await html2canvas(root,{backgroundColor:'#ffffff',foreignObjectRendering:true,scale,logging:false,useCORS:false,allowTaint:false,width,height,windowWidth:Math.ceil(width),windowHeight:Math.ceil(height),ignoreElements:el=>el.tagName==='A'&&!!el.getAttribute('href')});
        } catch {
          signal?.throwIfAborted();
          throw Error('This browser could not capture the XFA page reliably. Try an updated desktop browser or Adobe Reader.');
        }
        signal?.throwIfAborted();
        if(!printable(canvas)) throw Error(`Page ${n} appears blank. Export stopped rather than producing an incomplete PDF.`);
        let blob:Blob;
        try { blob=await toPng(canvas); } catch { throw Error('This browser could not save the rendered page reliably. Try a desktop XFA reader.'); }
        const bytes=new Uint8Array(await blob.arrayBuffer());
        const image=await output.embedPng(bytes);
        output.addPage([width,height]).drawImage(image,{x:0,y:0,width,height});
        pages.push({url:URL.createObjectURL(blob),width,height,pixelWidth:canvas.width,pixelHeight:canvas.height});
        canvas.width=canvas.height=0;
      } finally { frame.remove(); }
    }
    signal?.throwIfAborted();
    stage('Creating and checking compatible PDF…');
    const pdf=await output.save();
    const check=await PDFDocument.load(pdf);
    if(check.getPageCount()!==pages.length || check.getPages().some((p,i)=>Math.abs(p.getWidth()-pages[i].width)>0.01 || Math.abs(p.getHeight()-pages[i].height)>0.01)) throw Error('Export page count or page dimensions did not match the rendered form.');
    signal?.throwIfAborted();
    return {pages,pdf,lowQuality};
  }catch(error){for(const p of pages)URL.revokeObjectURL(p.url); throw error;}
  finally { signal?.removeEventListener('abort',cancel);try{await task?.destroy();}catch{} try{worker.destroy();}catch{} workerPort.terminate();}
}
