import React,{useEffect,useRef,useState} from 'react';
import {AlertTriangle,Download,FileArchive,MapPin,ShieldCheck,Upload,Search,ChevronLeft,ChevronRight} from 'lucide-react';
import {auditKmz,auditJson,MAX_KMZ,type Audit,type Status} from '../../../lib/kmzAudit';
import {formatDecimalBytes} from '../../../lib/fileSizeStandard';
const size=(n:number)=>formatDecimalBytes(n)+' · '+n.toLocaleString('en-US')+' bytes';
const panel='rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-6';
const primary='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 font-semibold text-sm disabled:opacity-50';
const secondary='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 font-semibold text-sm disabled:opacity-50';
const okay=(s:Status)=>s==='Bundled'||s==='Style found';
function tone(s:Status) {return okay(s)?'bg-emerald-100 text-emerald-900':s==='External (unchecked)'||s==='Unsupported'?'bg-slate-100 text-slate-800':'bg-amber-100 text-amber-900';}
export const KmzAssetCheckerTool:React.FC<{onShowToast:(m:string)=>void}>=({onShowToast})=>{
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[file,setFile]=useState<File|null>(null),[result,setResult]=useState<Audit|null>(null),[report,setReport]=useState<Blob|null>(null),[query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[page,setPage]=useState(0);
 const abort=useRef<AbortController|null>(null), mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;abort.current?.abort();};},[]);
 function reset(){setResult(null);setReport(null);setFile(null);setError('');setQuery('');setFilter('all');setPage(0);}
 async function inspect(input?:File){
  if(abort.current)return;
  reset();setBusy(true);
  const c=new AbortController();abort.current=c;
  try{
   const selected=input||await fetch('/resources/kmz-checker-demo/sample.kmz',{signal:c.signal}).then(async r=>{if(!r.ok)throw new Error('Sample could not be loaded.');return new File([await r.blob()],'sample-map.kmz',{type:'application/vnd.google-earth.kmz'});});
   if(c.signal.aborted)return;setFile(selected);
   const audit=await auditKmz(selected,c.signal);
   if(!mounted.current||c.signal.aborted)return;setResult(audit);setReport(auditJson(audit));onShowToast('KMZ audited locally');
  }catch(e){if(mounted.current)setError(c.signal.aborted?'Audit cancelled.':e instanceof Error?e.message:'Could not read the package.');}
  finally{abort.current=null;if(mounted.current)setBusy(false);}
 }
 function download(){if(!report)return;const url=URL.createObjectURL(report),a=document.createElement('a');a.href=url;a.download='kmz-asset-audit.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 const findings=result?.findings||[],good=findings.filter(f=>okay(f.status)).length,unchecked=findings.filter(f=>f.status==='External (unchecked)'||f.status==='Unsupported').length,review=findings.length-good-unchecked;
 const filtered=findings.filter(f=>(filter==='all'||filter==='review'&&!okay(f.status)&&!['External (unchecked)','Unsupported'].includes(f.status)||filter==='unchecked'&&['External (unchecked)','Unsupported'].includes(f.status)||filter==='present'&&okay(f.status))&&[f.reference,f.document,f.resolved,f.element,f.status].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <div className="space-y-5">
  <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 p-4 flex gap-3"><ShieldCheck className="shrink-0" size={22}/><div><p className="font-bold">Private, read-only package inspection</p><p className="text-xs mt-1">The selected KMZ is not uploaded. No map is rendered, no resources are fetched, and your original is unchanged. Reports include original references, which may contain private filenames, paths, URL queries or credentials. Review them before sharing.</p></div></div>
  <div className={panel+' text-center border-dashed'} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&e.dataTransfer.files[0])void inspect(e.dataTransfer.files[0]);}}>
   <div className="mx-auto size-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center"><FileArchive size={26}/></div>
   <h2 className="mt-3 font-bold text-xl">Check a KMZ before sharing</h2><p className="text-sm mt-2 text-slate-500">Look for missing icons, photos, overlays and other references.</p>
   <label className={primary+' relative mt-4 cursor-pointer'}><Upload size={18}/> Choose KMZ file<input type="file" accept=".kmz,application/vnd.google-earth.kmz,application/zip" aria-label="Choose KMZ file" disabled={busy} className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" onChange={e=>{const f=e.currentTarget.files?.[0];if(f)void inspect(f);e.currentTarget.value='';}}/></label>
   <p className="text-xs text-slate-500 mt-3">KMZ ZIP · {MAX_KMZ/1024/1024} MiB maximum · up to 5,000 entries · 8 MiB expanded KML</p>
   <button className={secondary+' mt-4'} disabled={busy} onClick={()=>void inspect()}><MapPin size={16}/> Try sample KMZ</button>
   {file&&<div className="mt-4 bg-slate-50 dark:bg-slate-800 rounded-lg p-3 text-sm break-all"><strong>{file.name}</strong><div className="text-xs text-slate-500">{size(file.size)}</div></div>}
   {busy&&<div role="status" className="mt-4 text-sm text-indigo-700 dark:text-indigo-300">Inspecting package… <button className="underline ml-2" onClick={()=>abort.current?.abort()}>Cancel</button></div>}
   {file&&!busy&&<button className="block text-sm underline text-slate-500 mx-auto mt-3" onClick={reset}>Clear selection</button>}
  </div>
  {error&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 text-red-900 p-3 text-sm break-words"><AlertTriangle className="inline mr-2" size={18}/>{error}</div>}
  {result&&<section className={panel+' space-y-4'} aria-label="KMZ audit results">
   <div className="flex flex-wrap justify-between items-center gap-2"><div><h2 className="text-xl font-bold">Package audit</h2><p className="text-sm text-slate-500">Path and style ID evidence, not a rendering test</p></div><button className={primary} onClick={download}><Download size={18}/> JSON report</button></div>
   <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[['References',findings.length],['Found',good],['Needs attention',review],['Unchecked',unchecked]].map(([k,v])=><div key={k} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div className="font-extrabold text-2xl">{v}</div><div className="text-xs text-slate-500">{k}</div></div>)}</div>
   <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 space-y-2 text-sm" id="kmz-measurements"><p><strong>ZIP entries:</strong> {result.entries} · <strong>KML documents:</strong> {result.documents.length}</p><p><strong>Input:</strong> {size(result.bytes)}</p><p><strong>Expanded KML:</strong> {size(result.xmlBytes)}</p><p><strong>Report:</strong> {size(report?.size||0)}</p><ul className="list-disc pl-5 text-xs break-all">{result.documents.map(doc=><li key={doc}>{doc}</li>)}</ul></div>
   {result.notices.map((n,i)=><div key={i} className="rounded-xl bg-amber-50 text-amber-900 p-3 text-sm">{n}</div>)}
   <p className="text-xs text-slate-500">Found means an exact path to a non-empty declared ZIP entry or a matching style ID; not proof that asset bytes are valid or that any particular viewer will display them. External addresses and unsupported resources were not verified.</p>
   <div className="grid sm:grid-cols-2 gap-2"><label className="flex gap-2 items-center rounded-xl border border-slate-200 dark:border-slate-700 p-2"><Search size={17}/><input aria-label="Search references" placeholder="Search paths or status" value={query} onChange={e=>{setQuery(e.currentTarget.value);setPage(0);}} className="w-full min-w-0 bg-transparent text-sm outline-none"/></label><select aria-label="Filter findings" value={filter} onChange={e=>{setFilter(e.currentTarget.value);setPage(0);}} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm p-2"><option value="all">All references</option><option value="review">Needs attention</option><option value="unchecked">Unchecked</option><option value="present">Found</option></select></div>
   <div className="text-xs text-slate-500">{filtered.length} matching references</div>
   {filtered.slice(page*20,(page+1)*20).map((f,i)=><article key={page*20+i} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2"><div className={'rounded-full inline-block text-xs font-semibold px-2 py-1 '+tone(f.status)}>{f.status}</div><p className="text-sm font-semibold break-all">{f.reference||'(no value)'}</p><p className="text-xs break-all text-slate-500">{f.document}: {f.element}</p>{f.resolved&&<p className="text-xs break-all">Resolved: {f.resolved}</p>}<p className="text-sm break-words">{f.evidence}</p></article>)}
   {filtered.length>20&&<div className="flex justify-between items-center gap-2"><button className={secondary} disabled={!page} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={16}/> Previous</button><span className="text-xs">Page {page+1} / {Math.ceil(filtered.length/20)}</span><button className={secondary} disabled={(page+1)*20>=filtered.length} onClick={()=>setPage(p=>p+1)}>Next <ChevronRight size={16}/></button></div>}
  </section>}
  <div className={panel}><h3 className="font-bold">What is checked?</h3><p className="text-sm mt-2 text-slate-600 dark:text-slate-300">KML href and styleUrl, description image sources and link targets, archive-relative paths, exact capitalization, zero-byte entries and shared style IDs. All KML files are examined independently. No geometry or schema validation, CRC verification of non-KML assets, image decoding, model texture resolution, xml:base resolution, external network checks or repair.</p></div>
 </div>;
};
