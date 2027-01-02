import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileVideo, ShieldCheck, XCircle } from 'lucide-react';
import { BASE_URL } from '../../../lib/paths';
import { formatDecimalBytes } from '../../../lib/fileSizeStandard';
import { inspectVideoMetadata, scrubVideoMetadata, MAX_VIDEO_BYTES, type MetadataCategory, type VideoMetadataInspection } from '../../../lib/videoMetadata';

const categoryInfo = [
  { key:'tags', title:'Descriptive MP4/MOV tags', description:'Supported title, comment, author, GPS/location and similar descriptive metadata containers.' },
  { key:'xmp', title:'Recognized embedded XMP', description:'Adobe XMP UUID and QuickTime XMP boxes.' },
  { key:'credentials', title:'Recognized Content Credentials (optional)', description:'Standard top-level C2PA UUID boxes. Removing or modifying credentials can break authenticity and provenance verification.' },
] as const;

function SizeCard({name,value}:{name:string;value:number}) {
  return <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 min-w-0">
    <div className="text-xs text-slate-500 dark:text-slate-400">{name}</div>
    <div className="font-bold text-lg break-all" data-testid={name==='Input'?'metadata-input-size':'metadata-output-size'}>{formatDecimalBytes(value)}</div>
    <div className="text-xs text-slate-500 dark:text-slate-400 break-all">{value.toLocaleString('en-US')} bytes</div>
  </div>;
}

export function VideoMetadataRemoverTool({onShowToast}:{onShowToast:(msg:string)=>void}) {
  const [file,setFile]=useState<File|null>(null);
  const [inspection,setInspection]=useState<VideoMetadataInspection|null>(null);
  const [result,setResult]=useState<Awaited<ReturnType<typeof scrubVideoMetadata>>|null>(null);
  const [selected,setSelected]=useState<Set<MetadataCategory>>(new Set(['tags','xmp']));
  const [authorized,setAuthorized]=useState(false);
  const [provenanceAck,setProvenanceAck]=useState(false);
  const [status,setStatus]=useState<'idle'|'scanning'|'scrubbing'>('idle');
  const [error,setError]=useState('');
  const [preview,setPreview]=useState<'original'|'result'|null>(null);
  const [previewUrl,setPreviewUrl]=useState('');
  const controller=useRef<AbortController|null>(null);
  const generation=useRef(0);
  const resultUrl=useRef('');
  const input=useRef<HTMLInputElement|null>(null);
  useEffect(()=>()=>{controller.current?.abort(); if(resultUrl.current)URL.revokeObjectURL(resultUrl.current);},[]);
  useEffect(()=>{
    const source=preview==='original'?file:preview==='result'?result?.blob:null;
    if(!source){setPreviewUrl('');return;}
    const url=URL.createObjectURL(source);
    setPreviewUrl(url);
    return ()=>URL.revokeObjectURL(url);
  },[preview,file,result]);

  function discardResult() {
    if(resultUrl.current){URL.revokeObjectURL(resultUrl.current);resultUrl.current='';}
    setResult(null);setPreview(null);
  }
  function reset() {
    generation.current++; controller.current?.abort();controller.current=null;
    discardResult();setFile(null);setInspection(null);setError('');setStatus('idle');
    setSelected(new Set(['tags','xmp']));setAuthorized(false);setProvenanceAck(false);
    if(input.current)input.current.value='';
  }

  async function scan(newFile:File) {
    reset();
    const current=++generation.current; const abort=new AbortController();controller.current=abort;
    setFile(newFile);setStatus('scanning');
    try {
      if(!/\.(mp4|mov|m4v)$/i.test(newFile.name))throw new Error('Choose an MP4, MOV or M4V video. WebM and MKV are not supported by this version.');
      if(newFile.size>MAX_VIDEO_BYTES)throw new Error('Choose a video no larger than 2 GiB.');
      const inspected=await inspectVideoMetadata(newFile,abort.signal);
      if(current===generation.current)setInspection(inspected);
    } catch(err){if(current===generation.current&&!abort.signal.aborted)setError(err instanceof Error?err.message:'Could not inspect this file.');}
    finally{if(current===generation.current){controller.current=null;setStatus('idle');}}
  }

  async function sample() {
    reset();
    const current=++generation.current;
    const abort=new AbortController();controller.current=abort;setStatus('scanning');
    try {
      const response=await fetch(BASE_URL+'resources/video-metadata/sample.mp4',{signal:abort.signal});
      if(!response.ok)throw new Error('Sample could not be loaded.');
      const blob=await response.blob();
      if(current===generation.current)void scan(new File([blob],'zubware-metadata-sample.mp4',{type:'video/mp4'}));
    } catch(err){if(current===generation.current&&!abort.signal.aborted){setError(err instanceof Error?err.message:'Sample unavailable.');setStatus('idle');controller.current=null;}}
  }

  async function scrub() {
    if(!file||!inspection||!authorized)return;
    if(inspection.candidates.some(x=>x.category==='credentials')&&!provenanceAck)return;
    const current=++generation.current;const abort=new AbortController();controller.current=abort;
    discardResult();setStatus('scrubbing');setError('');
    try{
      const cleaned=await scrubVideoMetadata(file,selected,abort.signal);
      if(current===generation.current){setResult(cleaned);onShowToast('Verified metadata-removal copy ready.');}
    }catch(err){if(current===generation.current&&!abort.signal.aborted)setError(err instanceof Error?err.message:'Processing failed.');}
    finally{if(current===generation.current){controller.current=null;setStatus('idle');}}
  }

  function download() {
    if(!result||!file)return;
    if(!resultUrl.current)resultUrl.current=URL.createObjectURL(result.blob);
    const link=document.createElement('a'); link.href=resultUrl.current;
    link.download=file.name.replace(/\.[^.]+$/,'')+'-metadata-cleaned.'+(result.before.format==='MOV'?'mov':'mp4');
    link.click();
  }

  const busy=status!=='idle';
  const hasCredentials=!!inspection?.candidates.some(x=>x.category==='credentials');
  const selectedCount=inspection?.candidates.filter(x=>selected.has(x.category)).length||0;

  return <div className="space-y-5" data-testid="video-metadata-tool">
    <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 p-4 flex items-start gap-3 text-sm">
      <ShieldCheck className="w-5 h-5 shrink-0 text-indigo-600"/>
      <div><p className="font-semibold">Local processing, unchanged original</p><p className="mt-1 text-slate-600 dark:text-slate-300">Your chosen video stays on your device. Use this privacy tool only on files you own or are authorized to edit. The result is a separate copy. It does not remove visible logos, hidden watermarks or all possible identifying information.</p></div>
    </div>
    <div className="rounded-2xl border border-dashed border-indigo-300 dark:border-indigo-800 bg-slate-50/80 dark:bg-slate-900 p-5 sm:p-7 text-center">
      <FileVideo className="w-9 h-9 mx-auto text-indigo-600 mb-3"/>
      <h2 className="text-lg font-bold">Choose a video</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-4">MP4 / MOV / M4V · 2 GiB maximum file size · No transcoding. Device limits vary; try a small file first.</p>
      <input ref={input} id="video-metadata-file" data-testid="video-metadata-file" type="file" accept=".mp4,.mov,.m4v,video/mp4,video/quicktime" disabled={busy} className="block w-full max-w-full sm:max-w-md mx-auto text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:text-white file:px-4 file:py-3 file:font-semibold file:cursor-pointer disabled:opacity-50" onChange={e=>{const chosen=e.currentTarget.files?.[0];if(chosen)void scan(chosen);}}/>
      <div className="mt-3 flex flex-wrap justify-center items-center gap-3">
        <button type="button" onClick={()=>void sample()} disabled={busy} className="text-sm font-semibold text-indigo-600 dark:text-indigo-300 underline disabled:opacity-50">Try a sample video</button>
        {(file||busy)&&<button type="button" onClick={reset} className="text-sm font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1"><XCircle size={16}/>{busy?'Cancel':'Clear'}</button>}
      </div>
      {file&&<p className="mt-3 break-all text-sm font-medium">{file.name} · {formatDecimalBytes(file.size)}</p>}
    </div>
    {busy&&<p role="status" className="rounded-lg bg-indigo-50 dark:bg-indigo-950/40 p-3 text-sm">{status==='scanning'?'Reading container headers…':'Preparing and verifying a new copy…'} Larger files or many fragments may take longer. Keep this tab open.</p>}
    {error&&<div role="alert" className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-800 dark:text-red-200">{error}</div>}
    {inspection&&<section className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <SizeCard name="Input" value={inspection.size}/>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div className="text-xs text-slate-500">Container</div><strong>{inspection.format}{inspection.fragmented?' (fragmented)':''}</strong></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div className="text-xs text-slate-500">Video tracks</div><strong>{inspection.tracks}</strong></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div className="text-xs text-slate-500">Recognized boxes</div><strong data-testid="metadata-before-count">{inspection.candidates.length}</strong></div>
      </div>
      {inspection.candidates.length===0?<p className="rounded-xl bg-slate-100 dark:bg-slate-800 p-4 text-sm">No supported metadata boxes were found in the inspected locations. This is not proof of a metadata-free file; unknown or timed metadata may remain.</p>:<>
        <h3 className="font-bold">Choose metadata to remove</h3>
        {categoryInfo.map(info=>{
          const found=inspection.candidates.filter(x=>x.category===info.key);
          return <label key={info.key} className={'flex gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 '+(!found.length?'opacity-60':'')}>
            <input type="checkbox" className="mt-1 w-4 h-4 shrink-0" disabled={busy||!found.length} checked={selected.has(info.key)&&found.length>0} onChange={e=>{const next=new Set(selected);if(e.target.checked)next.add(info.key);else next.delete(info.key);setSelected(next);discardResult();}}/>
            <span className="min-w-0"><span className="font-bold block">{info.title} · {found.length} box{found.length!==1?'es':''}</span><span className="text-sm text-slate-600 dark:text-slate-300">{info.description}</span></span>
          </label>;
        })}
        <details className="border border-slate-200 dark:border-slate-700 rounded-xl p-3">
          <summary className="font-semibold text-sm cursor-pointer">Inspect exact byte ranges</summary>
          <div className="mt-3 max-h-64 overflow-auto space-y-1 text-xs">
            {inspection.candidates.map(r=><p className="font-mono break-all" key={r.start}>{r.path} · {r.start.toLocaleString('en-US')}–{(r.end-1).toLocaleString('en-US')} · {formatDecimalBytes(r.end-r.start)}</p>)}
          </div>
        </details>
        {hasCredentials&&<div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-sm">
          <p className="font-semibold flex items-center gap-2"><AlertTriangle size={18}/> Content Credentials detected</p>
          <p className="mt-1">The provenance boxes are preserved by default, but editing other bytes may invalidate their signatures. If you explicitly remove them, authenticity history can be lost. External credentials or soft bindings may still be discoverable; no AI-label or watermark outcome is promised. Keep the signed original.</p>
          <label className="mt-3 flex items-start gap-2"><input type="checkbox" checked={provenanceAck} onChange={e=>{setProvenanceAck(e.target.checked);discardResult();}} disabled={busy}/><span>I understand the provenance and signature consequences of modifying this file.</span></label>
        </div>}
        <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={authorized} onChange={e=>{setAuthorized(e.target.checked);if(!e.target.checked)discardResult();}} disabled={busy}/><span>I own this video or have permission to remove the selected metadata.</span></label>
        <button type="button" disabled={busy||!selectedCount||!authorized||(hasCredentials&&!provenanceAck)} onClick={()=>void scrub()} className="w-full sm:w-auto rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-3 disabled:opacity-50 disabled:cursor-not-allowed">Remove selected metadata</button>
      </>}
      <p className="text-xs text-slate-500 dark:text-slate-400">Unrecognized UUID boxes: {inspection.unknownUuidCount}. Other unrecognized metadata containers: {inspection.unrecognizedMetadataCount}. These are left untouched; technical timestamps, sample data, metadata tracks and pre-existing padding outside selected boxes are not scrubbed.</p>
      {!busy&&<button className="text-sm font-semibold text-indigo-600 dark:text-indigo-300 underline" onClick={()=>setPreview(preview==='original'?null:'original')}>{preview==='original'?'Hide original preview':'Preview original video'}</button>}
    </section>}
    {result&&<section className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-4" data-testid="metadata-result">
      <h3 className="font-bold flex items-center gap-2 text-emerald-800 dark:text-emerald-200"><CheckCircle2 size={20}/> Verified container rewrite</h3>
      <p className="text-sm">Changed {result.replaced.length} selected box{result.replaced.length!==1?'es':''} into same-length, zero-filled padding. The scanner confirmed selected boxes are absent in the inspected locations; output size, video track count and media byte-range boundaries match. No media re-encoding.</p>
      <div className="grid grid-cols-2 gap-3"><SizeCard name="Output" value={result.blob.size}/><div className="rounded-xl border border-emerald-200 dark:border-emerald-900 p-3"><div className="text-xs text-slate-500">Replaced box bytes</div><strong>{formatDecimalBytes(result.targetBytes)}</strong><p className="text-xs text-slate-500 mt-1">Padding remains, so file size is unchanged.</p></div></div>
      <div className="text-sm">Recognized boxes remaining: <strong data-testid="metadata-after-count">{result.after.candidates.length}</strong> (may include intentionally preserved categories).</div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={download} className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-3 inline-flex gap-2 items-center"><Download size={18}/> Download cleaned copy</button>
        <button type="button" onClick={()=>setPreview(preview==='result'?null:'result')} className="rounded-xl border border-emerald-300 dark:border-emerald-800 px-4 py-3 text-sm font-semibold">{preview==='result'?'Hide result preview':'Preview result'}</button>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">Keep your original. Check playback, sound, duration and any signing requirements before sharing the new copy. This is not a forensic guarantee that every possible metadata field has been removed.</p>
    </section>}
    {previewUrl&&<div className="rounded-xl bg-slate-900 p-2"><video key={previewUrl} controls playsInline preload="metadata" src={previewUrl} className="w-full max-h-80 rounded-lg" aria-label={preview==='original'?'Original video preview':'Cleaned video preview'}/><p className="text-xs text-slate-300 p-2">Playback depends on your browser's codec support; metadata scanning itself does not decode frames.</p></div>}
  </div>;
}
