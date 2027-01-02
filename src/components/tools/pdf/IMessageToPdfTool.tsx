import React, {useEffect,useRef,useState} from 'react';
import { AlertTriangle, CheckCircle2, Download, FileText, LoaderCircle, LockKeyhole, MessageSquare, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { ChatDatabase, type ChatFilters, type ChatResults, type ChatSummary, createSampleChatFile, exportConversationPdf, MAX_EXPORT_MESSAGES, IMESSAGE_PDF_DPI, messageBody, openChatDatabase } from '../../../lib/imessagePdf';
import { formatDecimalBytes } from '../../../lib/fileSizeStandard';

const emptyFilters: ChatFilters = {start:'',end:'',search:''};
const button = 'inline-flex justify-center items-center gap-2 min-h-11 px-5 py-3 rounded-xl text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
const primary = button+' bg-indigo-600 hover:bg-indigo-700 text-white';
const secondary = button+' border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 hover:bg-slate-50';
const field = 'w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-3 text-sm';
const limit = 40;

export const IMessageToPdfTool: React.FC<{onShowToast:(message:string)=>void}> = ({onShowToast}) => {
  const database = useRef<ChatDatabase | null>(null), mounted = useRef(false), running = useRef(false), exportController=useRef<AbortController|null>(null);
  const [input,setInput] = useState<{name:string;size:number;walMode:boolean} | null>(null);
  const [chats,setChats]=useState<ChatSummary[]>([]), [capped,setCapped]=useState(false);
  const [chatId,setChatId]=useState<number|null>(null), [chatSearch,setChatSearch]=useState('');
  const [draft,setDraft]=useState<ChatFilters>(emptyFilters),[applied,setApplied]=useState<ChatFilters>(emptyFilters);
  const [result,setResult]=useState<ChatResults|null>(null),[page,setPage]=useState(0);
  const [busy,setBusy]=useState(''),[error,setError]=useState('');
  const [output,setOutput]=useState<{blob:Blob; name:string; pages:number}|null>(null);
  const selectedChat = chats.find(c=>c.id===chatId);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;exportController.current?.abort();database.current?.close();database.current=null;};},[]);
  function clear() {
    database.current?.close();database.current=null;
    setInput(null);setChats([]);setCapped(false);setChatId(null);setChatSearch('');setDraft(emptyFilters);setApplied(emptyFilters);
    setResult(null);setOutput(null);setPage(0);setError('');
  }
  function read(id:number,filters:ChatFilters) {
    if(!database.current)return;
    setError('');setResult(null);setOutput(null);setPage(0);setApplied({...filters});
    try { setResult(database.current.readMessages(id,filters)); }
    catch (err) {setError(err instanceof Error?err.message:'Unable to read selected conversation.');}
  }
  async function load(source:File | 'sample') {
    if(running.current)return;
    running.current=true;clear();setBusy('Opening local SQLite database…');
    let db: ChatDatabase | undefined;
    try {
      const file=source==='sample'?await createSampleChatFile():source;
      db = await openChatDatabase(file);
      if (!mounted.current) {db.close();return;}
      const data = db.listChats();
      if (!data.chats.length) throw new Error('No conversations with messages were found in this database.');
      database.current=db;db=undefined;
      setInput({name:file.name,size:file.size,walMode:database.current.walMode});setChats(data.chats);setCapped(data.capped);setChatId(data.chats[0].id);
      read(data.chats[0].id,emptyFilters);
      onShowToast('Messages database ready');
    }catch(err) {
      db?.close();
      if(mounted.current) setError(err instanceof Error ? err.message:'Could not open the Messages database.');
    } finally {running.current=false;if(mounted.current)setBusy('');}
  }
  function choose(id:number) {setChatId(id);setDraft(emptyFilters);read(id,emptyFilters);}
  async function generate() {
    if(!selectedChat||!result?.messages.length||running.current)return;
    running.current=true;setOutput(null);setError('');setBusy('Rendering printable PDF…');
    const controller=new AbortController();exportController.current=controller;
    try {
      const {blob,pages}=await exportConversationPdf(selectedChat,result.messages,applied,controller.signal,n=>{if(mounted.current)setBusy(`Rendering PDF… ${n} page${n===1?'':'s'} ready`);});
      if(!mounted.current)return;
      const fileName=(selectedChat.title.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-+|-+$/g,'').slice(0,60)||'conversation')+'-messages.pdf';
      setOutput({blob,name:fileName,pages});onShowToast('PDF generated locally');
    } catch(err) { if(mounted.current)setError(controller.signal.aborted?'PDF generation cancelled.':err instanceof Error?err.message:'PDF generation failed.'); }
    finally {exportController.current=null;running.current=false;if(mounted.current)setBusy('');}
  }
  function save() {
    if(!output)return;
    const url=URL.createObjectURL(output.blob),a=document.createElement('a');
    a.href=url;a.download=output.name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60_000);onShowToast('PDF download started');
  }
  const shownChats=chats.filter(c=>(c.title+' '+c.participants.join(' ')).toLowerCase().includes(chatSearch.toLowerCase()));
  const decoded=result?.messages.filter(m=>m.decoded).length||0;
  const markers=result?.messages.filter(m=>m.unsupported||m.attachment||!m.text.trim()).length||0;
  const isDirty=draft.start!==applied.start||draft.end!==applied.end||draft.search!==applied.search;
  return <div className="space-y-5">
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800 p-4 flex items-start gap-3 text-emerald-900 dark:text-emerald-200">
      <ShieldCheck size={21} className="shrink-0"/><div><p className="font-bold text-sm">Your chat.db stays on this device</p><p className="mt-1 text-xs leading-relaxed">SQLite reads the database locally in your browser. No Messages database, message text or contact identities are uploaded by this tool. The exported PDF contains the selected private messages; share it carefully.</p></div>
    </div>
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-6 sm:p-8 bg-slate-50 dark:bg-slate-900 text-center">
      <div className="inline-flex rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 p-4"><MessageSquare size={29}/></div>
      <h2 className="mt-4 text-xl font-bold">Open an Apple Messages chat.db file</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Convert saved iMessage and SMS text records to a printable A4 PDF with sender identifiers and UTC timestamps.</p>
      <label className={primary+' relative cursor-pointer focus-within:ring-2 focus-within:ring-indigo-500 mt-5'}><Upload size={18}/> Choose chat.db file
        <input data-testid="imessage-file" aria-label="Choose chat.db file" type="file" accept=".db,.sqlite,.sqlite3,application/x-sqlite3" disabled={!!busy} className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void load(file);}}/>
      </label>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">SQLite database • up to 50 MB • not an encrypted backup or chat.db-wal</p>
      <button className="mt-3 text-sm font-semibold text-indigo-600 dark:text-indigo-300 hover:underline disabled:opacity-50" disabled={!!busy} onClick={()=>void load('sample')}>Try synthetic sample conversations</button>
      {input&&<div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm"><FileText size={16}/><span className="break-all">{input.name}</span><span className="text-slate-500">· {formatDecimalBytes(input.size)} ({input.size.toLocaleString('en-US')} bytes)</span><button className="underline text-xs" onClick={clear} disabled={!!busy}>Clear</button></div>}
    </div>
    <aside className="rounded-2xl border border-slate-200 dark:border-slate-700 p-5 text-sm leading-relaxed">
      <div className="flex gap-2 items-center font-semibold mb-2"><LockKeyhole size={18}/> Before you choose a database</div>
      <p className="text-slate-600 dark:text-slate-300">On a Mac, Messages commonly stores chat.db in <code className="break-all">~/Library/Messages/</code>. Use a consistent copy from your own authorized account, not the live database. Uncheckpointed changes in a separate WAL file are not included. This tool cannot connect to an iPhone, decrypt iTunes backups, restore deleted messages, or include files from the Attachments folder. For a short conversation, you can also print directly from <a href="https://support.apple.com/en-euro/guide/messages/ichtc78b3bff/mac" className="text-indigo-600 dark:text-indigo-300 underline" target="_blank" rel="noreferrer noopener">Messages on Mac</a>.</p>
    </aside>
    {busy&&<div role="status" className="flex items-center gap-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/30 p-4 text-sm"><LoaderCircle className="animate-spin" size={18}/>{busy}{exportController.current&&<button type="button" className={secondary+' ml-auto'} onClick={()=>exportController.current?.abort()}>Cancel export</button>}</div>}
    {error&&<div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-800 dark:text-rose-200"><AlertTriangle size={18} className="shrink-0"/><span>{error}</span></div>}
    {input?.walMode&&<div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-200">This database header indicates WAL mode. A consistent standalone SQLite backup may still be complete, but pending transactions in a separate WAL file are not read here. Confirm your source before relying on the transcript.</div>}
    {input&&selectedChat&&<div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
      <fieldset disabled={!!busy} className="p-4 sm:p-6 space-y-4">
        <legend className="sr-only">Choose and filter conversation</legend>
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <h3 className="font-bold text-lg">{chats.length} conversation{chats.length===1?'':'s'} found</h3>
          <button className={secondary} onClick={clear} type="button"><RefreshCw size={16}/> Start over</button>
        </div>
        {capped&&<p className="text-xs text-amber-700 dark:text-amber-300">Showing the most recent 1,000 conversations. Older conversations are not listed in this browser session.</p>}
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="min-w-0 text-sm font-medium">Find conversation<input aria-label="Find conversation" className={field+' mt-1'} value={chatSearch} placeholder="Name, phone or email" onChange={e=>setChatSearch(e.target.value)}/></label>
          <label className="min-w-0 text-sm font-medium">Choose conversation<select aria-label="Choose conversation" className={field+' mt-1'} value={chatId??''} onChange={e=>choose(Number(e.target.value))}>{!shownChats.some(c=>c.id===chatId)&&<option value={chatId??''}>{selectedChat.title} (selected)</option>}{shownChats.map(c=><option key={c.id} value={c.id}>{c.title.slice(0,180)} · {c.count} messages</option>)}</select>{!shownChats.length&&<span className="text-xs text-slate-500">No matching conversation names.</span>}</label>
        </div>
        <p className="text-xs text-slate-500 break-words">{selectedChat.participants.length>0?'Participants: '+selectedChat.participants.join(', '):'Participant names may not be available in this database.'}</p>
        <form className="grid sm:grid-cols-2 gap-3" onSubmit={e=>{e.preventDefault();read(selectedChat.id,draft);}}>
          <label className="min-w-0 text-sm font-medium">From date (UTC)<input className={field+' mt-1'} aria-label="From date (UTC)" type="date" value={draft.start} onChange={e=>setDraft(d=>({...d,start:e.target.value}))}/></label>
          <label className="min-w-0 text-sm font-medium">To date (UTC)<input className={field+' mt-1'} aria-label="To date (UTC)" type="date" value={draft.end} onChange={e=>setDraft(d=>({...d,end:e.target.value}))}/></label>
          <label className="sm:col-span-2 text-sm font-medium">Message text contains<input className={field+' mt-1'} aria-label="Message text contains" value={draft.search} maxLength={200} placeholder="Search readable message text" onChange={e=>setDraft(d=>({...d,search:e.target.value}))}/></label>
          <button type="submit" className={primary}>Apply filters</button><button type="button" className={secondary} onClick={()=>{setDraft(emptyFilters);read(selectedChat.id,emptyFilters);}}>Reset filters</button>
        </form>
        {isDirty&&<p className="text-xs text-amber-700 dark:text-amber-300">Apply filters before generating a PDF of this selection.</p>}
      </fieldset>
      {result&&result.total>MAX_EXPORT_MESSAGES&&<div className="border-t border-slate-200 dark:border-slate-700 p-4 sm:p-6 text-sm text-amber-700 dark:text-amber-300">{result.total.toLocaleString('en-US')} matching messages. Select a smaller date or text filter to export up to {MAX_EXPORT_MESSAGES.toLocaleString('en-US')} at once. Nothing will be silently truncated.</div>}
      {result&&result.total<=MAX_EXPORT_MESSAGES&&<div data-testid="imessage-results" className="border-t border-slate-200 dark:border-slate-700 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap"><h4 className="font-bold">{result.total.toLocaleString('en-US')} matching messages</h4><span className="text-xs text-slate-500">Chronological order · UTC</span></div>
        {decoded>0&&<p className="text-xs text-slate-500">{decoded} records recovered from supported archived rich-text backing strings (plain text only).</p>}
        {markers>0&&<p className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200">{markers} records contain missing plain text, unsupported rich-text fields, or attachments. Markers remain in the PDF instead of silently omitting those records.</p>}
        {result.total===0?<p className="py-4 text-sm text-slate-500">No messages match. Try resetting the filters.</p>:<>
          <div className="space-y-2 max-h-[520px] overflow-y-auto bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
            {result.messages.slice(page*limit,(page+1)*limit).map(m=><article key={m.id} className={'rounded-xl p-3 border '+(m.fromMe?'bg-indigo-50 border-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-900':'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-700')}>
              <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400"><strong className="text-slate-700 dark:text-slate-200 break-all">{m.sender}</strong><span>{m.sentAt}</span>{m.service&&<span>{m.service}</span>}</div>
              <p className="mt-2 text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{messageBody(m)}</p>
            </article>)}
          </div>
          <div className="flex gap-2 items-center justify-between flex-wrap text-xs text-slate-500">
            <button className={secondary} disabled={page===0||!!busy} onClick={()=>setPage(p=>p-1)}>Previous</button>
            <span>{page*limit+1}–{Math.min((page+1)*limit,result.total)} of {result.total}</span>
            <button className={secondary} disabled={(page+1)*limit>=result.total||!!busy} onClick={()=>setPage(p=>p+1)}>Next</button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">The PDF includes all {result.total} matching records, not only the messages currently visible. The output is image-based, not searchable or an authenticated record. It preserves readable text but not rich layout; tabs become spaces, and font or emoji support depends on the browser.</p>
          <button type="button" className={primary+' w-full'} disabled={!!busy||isDirty} onClick={()=>void generate()}><FileText size={18}/> Generate printable PDF</button>
        </>}
      </div>}
    </div>}
    {output&&input&&<div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-5 space-y-3">
      <div className="font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2"><CheckCircle2 size={20}/> PDF ready</div>
      <div className="grid sm:grid-cols-2 gap-3 text-sm"><div><span className="text-slate-500 text-xs">Input database</span><p className="font-semibold">{formatDecimalBytes(input.size)} ({input.size.toLocaleString('en-US')} bytes)</p></div><div><span className="text-slate-500 text-xs">Output PDF</span><p className="font-semibold" data-testid="imessage-output-bytes">{formatDecimalBytes(output.blob.size)} ({output.blob.size.toLocaleString('en-US')} bytes)</p></div></div>
      <p className="text-xs text-slate-600 dark:text-slate-300" data-testid="imessage-output-format">{output.pages} A4 page{output.pages===1?'':'s'} · approx. {IMESSAGE_PDF_DPI} DPI · image-based</p>
      <button className={primary+' w-full'} disabled={!!busy||isDirty} onClick={save}><Download size={18}/> Download PDF</button>
    </div>}
  </div>;
};
