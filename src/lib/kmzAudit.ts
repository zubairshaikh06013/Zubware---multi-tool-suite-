// A bounded package-reference audit, not an archive extractor or map renderer.
export const MAX_KMZ = 64 * 1024 * 1024;
const MAX_XML = 8 * 1024 * 1024, MAX_ENTRIES = 5000, MAX_REFS = 10000;
const decoder = new TextDecoder('utf-8', {fatal:true});
const KML = new Set(['http://www.opengis.net/kml/2.2','http://earth.google.com/kml/2.1','http://earth.google.com/kml/2.0','']);
const GX = 'http://www.google.com/kml/ext/2.2';
type Entry = {name:string; size:number; compressed:number; crc:number; method:number; offset:number; dir:boolean};
export type Status = 'Bundled'|'Missing'|'Case mismatch'|'Empty'|'External (unchecked)'|'Local/absolute path'|'Unsupported'|'Style found'|'Style missing'|'Style ambiguous';
export type Finding = {document:string; element:string; reference:string; status:Status; resolved:string; evidence:string};
export type Audit = {filename:string; bytes:number; entries:number; compressedXmlBytes:number; xmlBytes:number; documents:string[]; notices:string[]; findings:Finding[]};
const fail = (message:string):never=>{throw new Error(message);};
function crc32(data:Uint8Array) {
 let crc=0xffffffff;
 for(const b of data){crc^=b; for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 return (crc^0xffffffff)>>>0;
}
function decodeName(bytes:Uint8Array, flags:number) {
 if (!(flags&2048)&&bytes.some(b=>b>127)) fail('Legacy ZIP filename encoding is not supported. Re-save the KMZ using UTF-8 filenames.');
 let name:string;try{name=decoder.decode(bytes);}catch{return fail('Invalid UTF-8 entry name.');}
 if(!name||name.length>1024||/[\\\x00-\x1f\x7f]/.test(name)||name.startsWith('/')||/^[a-z]:/i.test(name)||name.replace(/\/$/,'').split('/').some(s=>!s||s==='.'||s==='..'))fail('Unsafe or unsupported ZIP entry path.');
 return name;
}
function checkAbort(signal?:AbortSignal){if(signal?.aborted)fail('Audit cancelled.');}
function indexZip(bytes:Uint8Array) {
 const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
 const u16=(p:number)=>dv.getUint16(p,true),u32=(p:number)=>dv.getUint32(p,true);
 const len=bytes.length;
 let end=-1;
 for(let p=len-22;p>=Math.max(0,len-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===len){end=p;break;}
 if(end<0)fail('ZIP end directory not found. The KMZ may be incomplete or invalid.');
 const count=u16(end+10),directorySize=u32(end+12),start=u32(end+16);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count===65535||directorySize===0xffffffff||start===0xffffffff)fail('Multi-volume or ZIP64 packages are not supported.');
 if(!count||count>MAX_ENTRIES||directorySize>MAX_XML||start+directorySize!==end)fail('ZIP directory is malformed or exceeds the bounded entry limit.');
 let p=start;
 const entries=new Map<string,Entry>(), ranges:Array<[number,number,string]>=[];
 for(let i=0;i<count;i++){
  if(p+46>end||u32(p)!==0x02014b50)fail('Malformed central ZIP directory.');
  const flags=u16(p+8), method=u16(p+10), crc=u32(p+16),compressed=u32(p+20),size=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),local=u32(p+42);
  if(flags&(1|32|64|8192)||u16(p+34)||compressed===0xffffffff||size===0xffffffff||local===0xffffffff||![0,8].includes(method))fail('Encrypted, ZIP64, multi-volume or unsupported compressed entries are not supported.');
  if(p+46+n+extra+comment>end)fail('Truncated ZIP directory entry.');
  const name=decodeName(bytes.subarray(p+46,p+46+n),flags),dir=name.endsWith('/');
  if(entries.has(name))fail('Duplicate ZIP entry name: '+name);
  const attr=u32(p+38);if((u16(p+4)>>8)===3&&((attr>>>16)&0xf000)===0xa000)fail('ZIP symbolic links are not supported.');
  if(local+30>start||u32(local)!==0x04034b50||u16(local+6)!==flags||u16(local+8)!==method)fail('Local ZIP header does not match the directory.');
  const ln=u16(local+26),le=u16(local+28),offset=local+30+ln+le;
  if(offset>start||offset+compressed>start||decodeName(bytes.subarray(local+30,local+30+ln),flags)!==name)fail('Invalid or mismatched local ZIP entry.');
  if(!(flags&8)&&(u32(local+14)!==crc||u32(local+18)!==compressed||u32(local+22)!==size))fail('Local ZIP sizes or CRC disagree with the directory.');
  if(method===0&&compressed!==size)fail('Stored ZIP entry has inconsistent lengths.');
  if(dir&&size!==0)fail('Unexpected data in a ZIP directory entry.');
  ranges.push([local,offset+compressed,name]);
  entries.set(name,{name,size,crc,compressed,method,offset,dir});
  p+=46+n+extra+comment;
 }
 if(p!==end)fail('Unexpected data in ZIP directory.');
 ranges.sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<ranges.length;i++)if(ranges[i][0]<ranges[i-1][1])fail('Overlapping ZIP entry data.');
 for(const name of entries.keys()){let b=name.replace(/\/$/,'');if(entries.has(b)&&entries.has(b+'/'))fail('Conflicting file and directory names.');while(b.includes('/')){b=b.slice(0,b.lastIndexOf('/'));if(entries.has(b)&&!entries.get(b)!.dir)fail('A ZIP file is also used as a parent directory.');}}
 return entries;
}
async function extractXml(bytes:Uint8Array,entry:Entry,signal?:AbortSignal):Promise<string>{
 checkAbort(signal);
 const input=bytes.slice(entry.offset,entry.offset+entry.compressed);
 let result:Uint8Array;
 if(entry.method===0) result=input;
 else{
   if(!('DecompressionStream' in globalThis))return fail('This browser cannot decompress ZIP entries. Use a current browser.');
   const stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
   const reader=stream.getReader(),output=new Uint8Array(entry.size);let used=0;
   try{while(true){checkAbort(signal);const {value,done}=await reader.read();if(done)break;if(used+value.byteLength>entry.size)fail('KML inflated beyond its declared size.');output.set(value,used);used+=value.byteLength;}if(used!==entry.size)fail('KML inflated to an unexpected size.');result=output;}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 }
 if(crc32(result)!==entry.crc)fail('KML CRC mismatch: '+entry.name);
 try{return decoder.decode(result);}catch{return fail('KML is not UTF-8: '+entry.name);}
}
// Compute the ordinal of each sibling group once; large repeated placemarks
// must not turn a reference scan into quadratic previous-sibling walks.
function makePathFinder(){
 const ordinal=new WeakMap<Element,number>(), counted=new WeakSet<Element>();
 return (el:Element)=>{
  const trail:string[]=[];let p:Element|null=el;
  while(p&&trail.length<32){
   const parent:Element|null=p.parentElement;
   if(parent&&!counted.has(parent)){const counts=new Map<string,number>();for(const child of parent.children){const key=child.localName,n=(counts.get(key)||0)+1;counts.set(key,n);ordinal.set(child,n);}counted.add(parent);}
   trail.push(p.localName+'['+(ordinal.get(p)||1)+']');p=parent;
  }
  const path=(p?'/…/':'/')+trail.reverse().join('/');
  return path.length>2048?'/…/'+path.slice(-2044):path;
 };
}
function resolve(ref:string,documentName:string):{path?:string;fragment?:string;status?:Status;why?:string}{
 if(/[\x00-\x1f\x7f]/.test(ref))return {status:'Unsupported',why:'Control character in URI.'};
 if(!ref)return {status:'Unsupported',why:'Empty reference.'};
 if(/^[a-z]:[\\/]/i.test(ref)||/^file:/i.test(ref)||ref.startsWith('\\')||(/^\//.test(ref)&&!ref.startsWith('//')))return {status:'Local/absolute path',why:'A device-local or archive-root absolute path is not portable.'};
 if(/^https?:\/\//i.test(ref)||ref.startsWith('//'))return {status:'External (unchecked)',why:'Remote address was not requested or tested.'};
 if(/^[a-z][a-z0-9+.-]*:/i.test(ref)||ref.includes('\\'))return {status:'Unsupported',why:'Unsupported URI scheme or path separator.'};
 const hash=ref.indexOf('#'),fragment=hash>=0?ref.slice(hash+1):undefined, pathname=(hash>=0?ref.slice(0,hash):ref);
 if(pathname.includes('?'))return {status:'Unsupported',why:'Query-bearing relative URL requires viewer-specific resolution.'};
 const parts=documentName.split('/').slice(0,-1);
 if(!pathname)return {path:documentName,fragment};
 for(const raw of pathname.split('/')){
   let part:string;try{part=decodeURIComponent(raw);}catch{return {status:'Unsupported',why:'Invalid percent encoding.'};}
   if(part.includes('/')||/[\\\x00-\x1f\x7f]/.test(part))return {status:'Unsupported',why:'Encoded separator/control character.'};
   if(!part||part==='.')continue;
   if(part==='..'){if(!parts.length)return {status:'Local/absolute path',why:'Reference escapes the archive root.'};parts.pop();}
   else parts.push(part);
 }
 if(pathname.endsWith('/'))return {status:'Unsupported',why:'Directory reference; no individual asset identified.'};
 return {path:parts.join('/'),fragment};
}
export async function auditKmz(file:Blob & {name?:string},signal?:AbortSignal):Promise<Audit>{
 if(file.size>MAX_KMZ||file.size<22)fail('Choose a complete KMZ ZIP file between 22 bytes and 64 MiB.');
 checkAbort(signal);const bytes=new Uint8Array(await file.arrayBuffer());checkAbort(signal);
 const entries=indexZip(bytes);
 const docs=[...entries.values()].filter(e=>!e.dir&&/\.kml$/i.test(e.name));
 if(!docs.length)fail('This archive contains no KML document.');
 if(docs.length>50||docs.reduce((s,e)=>s+e.size,0)>MAX_XML)fail('KML document count or expanded XML size exceeds the 50-document / 8 MiB limit.');
 const notices:string[]=[];
 if(docs.length>1)notices.push('Multiple KML documents: all were audited independently relative to their own containing directory. Viewer main-document choice and reachability were not inferred.');
 if(docs.length===1&&docs[0].name.includes('/'))notices.push('Main KML is inside a folder. Some viewers expect a single root-level main KML.');
 const pathFor=makePathFinder();let elementCount=0;
 const parsed=new Map<string,{root:Element;styles:Map<string,number>;hasBase:boolean}>();
 const allFindings:Finding[]=[];
 const lowerPaths=new Map<string,string[]>();
 for(const e of entries.values())if(!e.dir){const key=e.name.toLowerCase();const arr=lowerPaths.get(key)||[];arr.push(e.name);lowerPaths.set(key,arr);}
 for(const e of docs){
  const xml=await extractXml(bytes,e,signal);
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))fail('DTD or entity declarations are not allowed: '+e.name);
  if(/<\?xml[^?]*encoding\s*=\s*["'](?!utf-8["'])/i.test(xml))fail('Only UTF-8 KML is supported.');
  const doc=new DOMParser().parseFromString(xml,'application/xml'),root=doc.documentElement;
  if(root.localName!=='kml'||!KML.has(root.namespaceURI||'')||doc.getElementsByTagName('parsererror').length)fail('Invalid KML XML: '+e.name);
  const styles=new Map<string,number>();
  for(const el of root.getElementsByTagName('*')){if(++elementCount>75000)fail('KML contains too many XML elements. Choose a smaller package.');if(KML.has(el.namespaceURI||'')&&['Style','StyleMap'].includes(el.localName)&&el.hasAttribute('id')){const id=el.getAttribute('id')!;styles.set(id,(styles.get(id)||0)+1);}}
  const hasBase=root.hasAttributeNS('http://www.w3.org/XML/1998/namespace','base')||[...root.getElementsByTagName('*')].some(el=>el.hasAttributeNS('http://www.w3.org/XML/1998/namespace','base'));
  if(hasBase)notices.push(e.name+': xml:base present; paths are not resolved for this document.');
  parsed.set(e.name,{root,styles,hasBase});
 }
 function push(documentName:string,element:string,ref:string,status:Status,resolved:string,evidence:string){
  if(allFindings.length>=MAX_REFS)fail('Too many references to audit (10,000 maximum). Split the package.');
  allFindings.push({document:documentName,element,reference:ref,status,resolved,evidence});
 }
 function auditRef(documentName:string,element:string,raw:string,style=false){
  const ref=raw.trim();
  if(ref.length>4096){push(documentName,element,ref.slice(0,4096),'Unsupported','','Reference exceeds display and audit limit.');return;}
  if(!style&&ref.startsWith('#')){push(documentName,element,ref,'Unsupported','','In-document fragment target is not checked.');return;}
  if(parsed.get(documentName)?.hasBase){push(documentName,element,ref,'Unsupported','','xml:base can change the reference base; not resolved.');return;}
  const r=resolve(ref,documentName);
  if(r.status){push(documentName,element,ref,r.status,'',r.why||'');return;}
  const target=r.path!,actual=entries.get(target);
  if(!actual||actual.dir){
    const matches=lowerPaths.get(target.toLowerCase())||[];
    push(documentName,element,ref,matches.length?'Case mismatch':'Missing',target,matches.length?'Archive candidate(s): '+matches.slice(0,5).join(' | ')+(matches.length>5?' (and '+(matches.length-5)+' more)':''):'No archive file at this resolved path.');return;
  }
  if(!actual.size){push(documentName,element,ref,'Empty',target,'Directory records a zero-byte asset.');return;}
  if(style){
    const dest=parsed.get(target);
    if(!dest||!r.fragment){push(documentName,element,ref,'Unsupported',target,'Style link must identify an ID in an audited KML document.');return;}
    let id:string;try{id=decodeURIComponent(r.fragment);}catch{push(documentName,element,ref,'Unsupported',target,'Invalid style ID encoding.');return;}
    const n=dest.styles.get(id)||0;
    push(documentName,element,ref,n===1?'Style found':n?'Style ambiguous':'Style missing',target+'#'+id,n===1?'One matching Style or StyleMap ID.':n?'Multiple matching IDs.':'No matching Style or StyleMap ID.');return;
  }
  push(documentName,element,ref,'Bundled',target,actual.size.toLocaleString('en-US')+' bytes declared in ZIP; asset data not decoded.'+(r.fragment?' Fragment not checked.':''));
 }
 for(const [name,{root}] of parsed){
  checkAbort(signal);
  for(const el of root.getElementsByTagName('*')){
   const ns=el.namespaceURI||'';
   if(!KML.has(ns)&&ns!==GX)continue;
   const ln=el.localName;
   if(ln==='sourceHref'||ln==='targetHref'){push(name,pathFor(el),el.textContent?.trim().slice(0,4096)||'','Unsupported','','ResourceMap alias or KML Update target requires special resolution.');continue;}
   if(ln==='href'||ln==='styleUrl')auditRef(name,pathFor(el),el.textContent||'',ln==='styleUrl');
   if(ln==='description'){
     // Parsing inside a detached template creates inert content; we never insert,
     // render, load attributes, execute script, or follow links from this data.
     const template=document.createElement('template');
     const html=el.childElementCount?Array.from(el.childNodes).map(n=>n.nodeType===1?new XMLSerializer().serializeToString(n):n.textContent).join(''):el.textContent||'';
     if(html.length>262144){push(name,pathFor(el),'','Unsupported','','Description exceeds 256 KiB inspection limit.');continue;}
     template.innerHTML=html;
     let j=0;
     for(const a of template.content.querySelectorAll('img[src],a[href]')){j++;const attr=a.localName==='img'?'src':'href';auditRef(name,pathFor(el)+'/html:'+a.localName+'['+j+']/@'+attr,a.getAttribute(attr)||'');}
     if(template.content.querySelector('iframe,script,video,audio,source,object,embed,link,[srcset],[style],style,base'))push(name,pathFor(el),'','Unsupported','','Description contains other HTML resource behavior not audited, rendered or executed.');
   }
  }
 }
 if([...lowerPaths.values()].some(a=>a.length>1))notices.push('Some archive entries differ only by filename case. Viewers and operating systems may treat these paths differently.');
 if(!allFindings.length)notices.push('No supported references found. This does not establish that the package will render correctly.');
 return {filename:file.name||'package.kmz',bytes:file.size,entries:entries.size,compressedXmlBytes:docs.reduce((s,e)=>s+e.compressed,0),xmlBytes:docs.reduce((s,e)=>s+e.size,0),documents:docs.map(e=>e.name),notices,findings:allFindings};
}
export function auditJson(a:Audit){return new Blob([JSON.stringify({format:'zubware-kmz-audit-v1',scope:'Archive path and style ID evidence only; asset contents and remote addresses not verified.',...a},null,2)+'\n'],{type:'application/json'});}
