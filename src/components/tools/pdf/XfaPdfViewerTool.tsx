import React,{useEffect,useRef,useState} from 'react';
import { AlertTriangle, CheckCircle2, Download, Eye, FileText, LoaderCircle, LockKeyhole, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import {convertXfa, XfaPasswordError, XFA_LIMIT_BYTES, XFA_MAX_PAGES, type XfaResult} from '../../../lib/xfaPdf';
import {formatDecimalBytes} from '../../../lib/fileSizeStandard';

const btn='inline-flex items-center justify-center gap-2 min-h-11 rounded-xl px-5 py-3 font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
const primary=btn+' bg-indigo-600 text-white hover:bg-indigo-700';
const secondary=btn+' border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100';
const demoUrl='/resources/xfa-demo/sample-dynamic-form.pdf';
export const XfaPdfViewerTool:React.FC<{onShowToast:(msg:string)=>void}>=({onShowToast})=>{
 const [file,setFile]=useState<File|null>(null),[result,setResult]=useState<XfaResult|null>(null),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(''),[needsPassword,setNeedsPassword]=useState(false),[password,setPassword]=useState(''),[reviewed,setReviewed]=useState(false),[page,setPage]=useState(0),[visited,setVisited]=useState<Set<number>>(new Set()),[zoom,setZoom]=useState(false);
 const current=useRef<XfaResult|null>(null), controller=useRef<AbortController|null>(null),mounted=useRef(true);
 function clearOutput(){current.current?.pages.forEach(p=>URL.revokeObjectURL(p.url)); current.current=null;setResult(null);setReviewed(false);setPage(0);setVisited(new Set());setZoom(false);}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;controller.current?.abort();current.current?.pages.forEach(p=>URL.revokeObjectURL(p.url));current.current=null;};},[]);
 async function process(selected:File,secret=''){
  if(controller.current)return;
  clearOutput();setError('');setStatus('Reading file…');setBusy(true);setFile(selected);setNeedsPassword(false);setPassword('');
  let c=new AbortController();controller.current=c;
  try{
   if(selected.size>XFA_LIMIT_BYTES)throw Error('The selected file is bigger than 40 MB. Try a smaller PDF.');
   // Keep an in-memory file for password retry rather than rereading a
   // mobile provider's temporary file reference.
   const stable=new File([await selected.arrayBuffer()],selected.name,{type:'application/pdf',lastModified:selected.lastModified});
   c.signal.throwIfAborted();
   if(mounted.current)setFile(stable);
   const converted=await convertXfa(stable,secret,s=>{if(mounted.current)setStatus(s)},c.signal);
   if(!mounted.current||c.signal.aborted){converted.pages.forEach(p=>URL.revokeObjectURL(p.url));return;}
   current.current=converted;setResult(converted);setVisited(new Set([0]));setStatus('Preview ready. Check every page before downloading.');onShowToast('XFA preview ready');
  }catch(e:any){
   if(mounted.current){
    if(c.signal.aborted){setStatus('Processing cancelled.');}
    else if(e instanceof XfaPasswordError){setNeedsPassword(true);setError(e.message);setStatus('');}
    else {setError(e?.name==='UnknownErrorException'?'This XFA layout could not be rendered safely. Open the original in Adobe Reader.':e?.message||'This form could not be rendered.');setStatus('');}
   }
  }finally{controller.current=null;if(mounted.current)setBusy(false);}
 }
 async function sample(){
  if(controller.current||busy)return;
  const c=new AbortController();controller.current=c;setBusy(true);setError('');setStatus('Loading sample…');
  try{const res=await fetch(demoUrl,{signal:c.signal});if(!res.ok)throw Error('Sample unavailable.');const f=new File([await res.blob()],'sample-dynamic-form.pdf',{type:'application/pdf'});c.signal.throwIfAborted();if(!mounted.current)return;controller.current=null;await process(f);}
  catch(e:any){if(mounted.current){if(c.signal.aborted){setStatus('Processing cancelled.');}else{setError(e?.message||'Sample unavailable');setStatus('');}setBusy(false);}}
  finally{if(controller.current===c)controller.current=null;}
 }
 function reset(){controller.current?.abort();clearOutput();setFile(null);setPassword('');setNeedsPassword(false);setError('');setStatus('');}
 function showPage(next:number){setPage(next);setVisited(v=>new Set([...v,next]));}
 function download(){
  if(!result||!file||!reviewed||visited.size!==result.pages.length)return;
  const blob=new Blob([new Uint8Array(result.pdf)],{type:'application/pdf'});const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=file.name.replace(/\.pdf$/i,'')+'-compatible.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);onShowToast('Compatible PDF download started');
 }
 return <div className="space-y-5">
  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-900 p-4 flex items-start gap-3 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200">
   <ShieldCheck className="shrink-0 mt-0.5" size={19}/><div><p className="font-semibold text-sm">Your PDF stays on your device</p><p className="text-xs leading-relaxed mt-1">No file uploads or password transmission. The preview is a static reading and printing copy, not an editable or validated official form.</p></div>
  </div>
  <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 bg-slate-50 dark:bg-slate-900 text-center">
   <div className="inline-flex mx-auto rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 p-4"><FileText size={30}/></div>
   <h2 className="font-bold text-xl mt-4">Open a PDF stuck on “Please wait…”</h2>
   <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-lg mx-auto">Choose a downloaded dynamic XFA PDF. See the rendered pages, review saved data and export a compatible copy.</p>
   <div className="mt-5 flex justify-center">
    <label className={primary+' relative cursor-pointer focus-within:ring-2 focus-within:ring-indigo-500 '+(busy?'opacity-50 cursor-not-allowed':'')}>
      <Upload size={18}/> Choose PDF file
      <input data-testid="xfa-file" aria-label="Choose PDF file" type="file" accept=".pdf,application/pdf" disabled={busy} className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void process(f);}}/>
    </label>
   </div>
   <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">PDF • Up to 40 MB and {XFA_MAX_PAGES} rendered pages • Larger forms take longer.</p>
   <button type="button" className="mt-3 text-sm font-semibold text-indigo-600 dark:text-indigo-300 hover:underline disabled:opacity-50" onClick={()=>void sample()} disabled={busy}>Try a sample XFA form</button>
   {file&&<div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-700 dark:text-slate-200"><FileText size={15}/><span className="break-all">{file.name}</span><span className="text-slate-500">· {formatDecimalBytes(file.size)}</span><button type="button" className="text-xs underline ml-1" disabled={busy} onClick={reset}>Clear</button></div>}
  </div>
  {busy&&<div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:bg-indigo-950/30 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-3"><span role="status" className="flex items-center gap-2 text-sm text-indigo-800 dark:text-indigo-200"><LoaderCircle className="animate-spin shrink-0" size={18}/>{status||'Loading sample…'}</span><button type="button" onClick={()=>controller.current?.abort()} disabled={!controller.current} className={secondary}>Cancel</button></div>}
  {error&&<div role="alert" className="p-4 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm flex gap-2"><AlertTriangle className="shrink-0 mt-0.5" size={18}/><span>{error}</span></div>}
  {needsPassword&&file&&<form onSubmit={e=>{e.preventDefault();void process(file,password)}} className="rounded-xl p-4 border border-slate-200 dark:border-slate-700 space-y-3 bg-white dark:bg-slate-850"><label htmlFor="xfa-password" className="font-semibold text-sm flex gap-2 items-center"><LockKeyhole size={17}/> Enter PDF password</label><input id="xfa-password" type="password" autoComplete="off" className="w-full min-h-11 rounded-lg border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900 px-3" placeholder="Known document password" value={password} onChange={e=>setPassword(e.target.value)} required/><p className="text-xs text-slate-500">Only enter a password you are authorized to use. Printing restrictions are respected.</p><button className={primary} type="submit" disabled={!password}>Open PDF</button></form>}
  {result&&file&&<div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
   <div className="p-4 sm:p-6 flex flex-wrap gap-3 items-center justify-between"><div className="flex items-start gap-3"><CheckCircle2 className="text-emerald-600 mt-1" size={22}/><div><h3 className="font-bold text-lg">XFA preview ready</h3><p role="status" className="text-sm text-slate-500 dark:text-slate-400">{result.pages.length} rendered page{result.pages.length!==1?'s':''} · {formatDecimalBytes(result.pdf.length)} compatible PDF</p></div></div><button className={secondary} type="button" onClick={reset}><RefreshCw size={15}/> Start over</button></div>
   <div className="bg-slate-100 dark:bg-slate-950 border-y border-slate-200 dark:border-slate-700 p-3 sm:p-6">
    <div className="flex items-center justify-between gap-2 mb-3"><button type="button" className={secondary} disabled={page===0} onClick={()=>showPage(page-1)}>Previous</button><span className="text-xs sm:text-sm font-medium">Page {page+1} of {result.pages.length}</span><button type="button" className={secondary} disabled={page===result.pages.length-1} onClick={()=>showPage(page+1)}>Next</button></div>
    <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mb-2"><span>{visited.size} of {result.pages.length} pages viewed</span><button type="button" className="font-semibold underline text-indigo-600 dark:text-indigo-300" onClick={()=>setZoom(v=>!v)}>{zoom?'Fit to screen':'Zoom for details'}</button></div>
    <div className="max-w-3xl mx-auto overflow-auto"><img className={'mx-auto h-auto bg-white shadow-sm border border-slate-200 '+(zoom?'max-w-none':'w-full max-w-[720px]')} style={zoom?{width:result.pages[page].pixelWidth+'px'}:undefined} src={result.pages[page].url} alt={'Rendered XFA page '+(page+1)}/></div>
    <p className="text-xs text-center text-slate-500 dark:text-slate-400 mt-2">Paper: {(result.pages[page].width*25.4/72).toFixed(1)} × {(result.pages[page].height*25.4/72).toFixed(1)} mm · Rendered: {result.pages[page].pixelWidth} × {result.pages[page].pixelHeight} px · approx. {Math.round(result.pages[page].pixelWidth/result.pages[page].width*72)} DPI</p>
   </div>
   <div className="p-4 sm:p-6 space-y-4"><div className="rounded-xl bg-amber-50 text-amber-900 border border-amber-200 p-3 dark:bg-amber-950/25 dark:text-amber-100 dark:border-amber-800 text-sm"><strong>Review the preview.</strong> Layouts, fonts or fields may render differently from Adobe Reader. Scripts and validation are not executed. The downloaded PDF is image-based, not searchable or fillable. It does not preserve digital signatures or official form barcodes/validation. Keep the original.</div>
   <label className="flex items-start gap-3 text-sm cursor-pointer"><input type="checkbox" className="mt-0.5 w-5 h-5 rounded accent-indigo-600 shrink-0" checked={reviewed} disabled={visited.size!==result.pages.length} onChange={e=>setReviewed(e.target.checked)}/><span>I checked all pages and will use this copy only for viewing, sharing or printing.</span></label>
   <button type="button" className={primary+' w-full'} disabled={!reviewed||visited.size!==result.pages.length} onClick={download}><Download size={18}/> Download compatible PDF</button>
   {visited.size!==result.pages.length&&<p className="text-xs text-slate-500">View every page using Next before confirming the export.</p>}
   <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
    <div className="rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-3"><p className="text-xs text-slate-500 dark:text-slate-400">Input file</p><p className="font-bold" data-testid="xfa-input-size" data-bytes={file.size}>{formatDecimalBytes(file.size)}</p><p className="text-xs text-slate-500 dark:text-slate-400">{file.size.toLocaleString('en-US')} bytes</p></div>
    <div className="rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 p-3"><p className="text-xs text-slate-500 dark:text-slate-400">Output PDF</p><p className="font-bold" data-testid="xfa-output-size" data-bytes={result.pdf.byteLength}>{formatDecimalBytes(result.pdf.byteLength)}</p><p className="text-xs text-slate-500 dark:text-slate-400">{result.pdf.byteLength.toLocaleString('en-US')} bytes</p></div>
   </div><p className="text-xs text-slate-600 dark:text-slate-400">{result.pdf.byteLength===file.size?'Same byte size':result.pdf.byteLength>file.size?`${((result.pdf.byteLength-file.size)/file.size*100).toFixed(1)}% larger`:`${((file.size-result.pdf.byteLength)/file.size*100).toFixed(1)}% smaller`} than input. The compatible PDF uses rendered page images, so the file size can differ. This is not a PDF compressor. KB and MB use decimal units.</p>
   {result.lowQuality&&<p className="text-xs text-amber-700 dark:text-amber-200">The source permits low-resolution printing only.</p>}</div>
  </div>}
  {!busy&&!result&&!error&&status&&<p role="status" className="text-sm text-slate-500">{status}</p>}
  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5"><div className="flex items-center gap-2 font-semibold text-sm mb-2"><Eye size={18}/> About unsupported forms</div><p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">This viewer supports many pure dynamic XFA layouts; it cannot interpret every legacy hybrid form or run document scripts. If pages or data are missing, open the original with <a className="font-semibold text-indigo-600 underline" href="https://get.adobe.com/reader/" target="_blank" rel="noopener noreferrer">Adobe Acrobat Reader</a>. For official submissions follow the issuer's requirements.</p></div>
 </div>
};
