/**
 * Offset-preserving ISO BMFF/QuickTime metadata scrubber.
 * Reads box headers rather than decoding media. All untouched bytes use Blob slices.
 * Only well-understood descriptive, XMP and recognized C2PA boxes are selectable.
 */
export type MetadataCategory = 'tags' | 'xmp' | 'credentials';
export type MetadataRange = {
  start: number; end: number; type: string; path: string;
  category: MetadataCategory; extended: boolean; uuid?: string;
};
type Box = { start:number; end:number; type:string; content:number; extended:boolean; uuid?:string };
export type VideoMetadataInspection = {
  size: number; format: 'MP4' | 'MOV'; fragmented:boolean; tracks:number;
  mediaRanges: { start:number; end:number }[]; candidates: MetadataRange[];
  unknownUuidCount: number; unrecognizedMetadataCount:number; boxCount:number;
};
export const MAX_VIDEO_BYTES = 2 * 1024 ** 3;
const MAX_BOXES = 200_000;
class InspectionLimitError extends Error {
  constructor() { super('Too many boxes for a safe browser scan.'); }
}
const MAX_TARGET_BYTES = 32 * 1024 ** 2;
const MAX_TOTAL_TARGET_BYTES = 64 * 1024 ** 2;
const KNOWN_CONTAINERS = new Set(['moov','trak','mdia','minf','stbl','moof','traf','mfra','udta','edts','dinf','mvex']);
const DESCRIPTIVE_META_HANDLERS = new Set(['mdir','mdta']);
const SAFE_META_CHILDREN = new Set(['hdlr','keys','ilst','free','skip']);
const C2PA_UUID = 'd8fec3d61b0e483c92975828877ec481';
const XMP_UUID = 'be7acfcb97a942e89c71999491e3afac';
const DIRECT_TAGS = new Set(['loci','cprt','titl','dscp','auth','albm','perf','gnre','kywd','yrrc','rtng','clsf','mean','name']);
const HEADER_LIMIT = 32;
const ZERO_CHUNK = new Uint8Array(1024 ** 2);

const latin = (bytes: Uint8Array, offset: number, length = 4) =>
  String.fromCharCode(...bytes.subarray(offset, offset + length));
const hex = (bytes: Uint8Array) => [...bytes].map(n => n.toString(16).padStart(2, '0')).join('');
const assertActive = (signal?: AbortSignal) => { if (signal?.aborted) throw new DOMException('Operation cancelled','AbortError'); };

async function readBox(blob:Blob,start:number,limit:number,signal?:AbortSignal):Promise<Box> {
  assertActive(signal);
  if (limit - start < 8) throw new Error('Incomplete box header. This file may be damaged or unsupported.');
  const bytes = new Uint8Array(await blob.slice(start, Math.min(limit,start+HEADER_LIMIT)).arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let size = view.getUint32(0);
  const type = latin(bytes,4);
  let header = 8, extended = false;
  if (size === 1) {
    if (bytes.length < 16) throw new Error('Incomplete extended-size box.');
    const big = view.getBigUint64(8);
    if (big > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('A box is too large to inspect safely.');
    size = Number(big); header = 16; extended = true;
  } else if (size === 0) size = limit - start;
  let uuid: string | undefined;
  if (type === 'uuid') {
    if (bytes.length < header+16) throw new Error('Incomplete UUID box.');
    uuid = hex(bytes.subarray(header,header+16)); header += 16;
  }
  if (size < header || size > limit - start) throw new Error('Invalid box length. Nothing was changed.');
  return { start, end:start+size, type, content:start+header, extended, uuid };
}

async function handler(blob: Blob, box: Box, signal?: AbortSignal) {
  // FullBox (version/flags), pre_defined/component type, then handler type.
  assertActive(signal);
  if (box.end - box.content < 12) return '';
  const bytes = new Uint8Array(await blob.slice(box.content,box.content+12).arrayBuffer());
  return latin(bytes,8);
}

async function metaChildren(blob: Blob, box: Box, consumeHeader:()=>void, signal?: AbortSignal): Promise<Box[] | null> {
  // ISO meta includes a four-byte FullBox header; QuickTime also permits bare children.
  for (const skip of [4,0]) {
    const children:Box[]=[]; let p=box.content+skip;
    try {
      while(p < box.end && children.length < 2048) {
        consumeHeader();
        const child=await readBox(blob,p,box.end,signal); children.push(child); p=child.end;
      }
      if (p!==box.end || !children.length) continue;
      const h=children.find(x=>x.type==='hdlr');
      if (h && DESCRIPTIVE_META_HANDLERS.has(await handler(blob,h,signal)) &&
          children.some(x=>x.type==='ilst') && children.every(x=>SAFE_META_CHILDREN.has(x.type))) return children;
    } catch(error) { assertActive(signal); if(error instanceof InspectionLimitError)throw error; }
  }
  return null;
}

export async function inspectVideoMetadata(blob:Blob, signal?:AbortSignal):Promise<VideoMetadataInspection> {
  if (blob.size < 16 || blob.size > MAX_VIDEO_BYTES) throw new Error('Choose an MP4 or MOV video no larger than 2 GiB.');
  let boxCount=0, foundMoov=false, foundFtyp=false, videoTracks=0, fragmented=false, quicktime=false;
  let unknownUuidCount=0, unrecognizedMetadataCount=0;
  const candidates:MetadataRange[]=[];
  const mediaRanges:{start:number;end:number}[]=[];
  let hasMediaPayload=false;
  const consumeHeader=()=>{ if (++boxCount>MAX_BOXES) throw new InspectionLimitError(); };
  const add=(box:Box,path:string,category:MetadataCategory) => {
    candidates.push({start:box.start,end:box.end,type:box.type,path,category,extended:box.extended,uuid:box.uuid});
  };
  async function walk(start:number,end:number,ancestors:string[],depth:number) {
    if (depth>12) throw new Error('Video box nesting is unsupported.');
    let p=start;
    while(p<end) {
      assertActive(signal);
      // QuickTime udta allows a trailing four-byte null terminator.
      if (ancestors.at(-1)==='udta' && end-p===4) {
        const tail=new Uint8Array(await blob.slice(p,end).arrayBuffer());
        if (tail.every(x=>x===0)) break;
      }
      consumeHeader();
      const box=await readBox(blob,p,end,signal);
      const parent=ancestors.at(-1);
      const path=[...ancestors,box.type].join('/');
      if (!parent && box.type==='ftyp') {
        foundFtyp=true;
        if (box.end-box.content>=4) {
          const bytes=new Uint8Array(await blob.slice(box.content,box.content+4).arrayBuffer());
          quicktime=latin(bytes,0)==='qt  ';
        }
      }
      if (!parent && box.type==='moov') foundMoov=true;
      if (!parent && box.type==='moof') fragmented=true;
      if (!parent && box.type==='mdat') { mediaRanges.push({start:box.start,end:box.end}); if(box.end>box.content)hasMediaPayload=true; }
      if (ancestors.join('/')==='moov/trak/mdia' && box.type==='hdlr' && await handler(blob,box,signal)==='vide') videoTracks++;
      if (box.type==='cmov') throw new Error('Compressed QuickTime movie headers are not supported.');
      if (box.type==='uuid') {
        if (box.uuid===C2PA_UUID && !parent) add(box,path,'credentials');
        else if (box.uuid===XMP_UUID) add(box,path,'xmp');
        else unknownUuidCount++;
      } else if (box.type==='XMP_' && (!parent || parent==='udta' || parent==='moov' || parent==='trak' || parent==='mdia')) {
        add(box,path,'xmp');
      } else if (box.type==='meta' && (!parent || ['udta','moov','trak','mdia'].includes(parent))) {
        if (await metaChildren(blob,box,consumeHeader,signal)) add(box,path,'tags');
        else unrecognizedMetadataCount++;
      } else if (parent==='udta' && (box.type.charCodeAt(0)===0xa9 || DIRECT_TAGS.has(box.type))) {
        add(box,path,'tags');
      } else if (KNOWN_CONTAINERS.has(box.type)) {
        await walk(box.content,box.end,[...ancestors,box.type],depth+1);
      }
      p=box.end;
    }
  }
  await walk(0,blob.size,[],0);
  // Do not process HEIF, audio-only files, incomplete fMP4 segments or reference movies.
  if (!foundMoov || !videoTracks || !hasMediaPayload) throw new Error('No complete video track and media data were found. Select a standalone MP4/MOV or complete fragmented MP4, not a segment, audio file, HEIC, WebM or MKV.');
  candidates.sort((a,b)=>a.start-b.start);
  return {size:blob.size,format:quicktime || !foundFtyp?'MOV':'MP4',fragmented,tracks:videoTracks,mediaRanges,candidates,unknownUuidCount,unrecognizedMetadataCount,boxCount};
}

function makeFreeBox(range:MetadataRange):Blob {
  const len=range.end-range.start;
  const hdr=new Uint8Array(range.extended?16:8);
  const dv=new DataView(hdr.buffer);
  dv.setUint32(0,range.extended?1:len);
  hdr.set([0x66,0x72,0x65,0x65],4); // 'free' (space-preserving padding)
  if (range.extended) dv.setBigUint64(8,BigInt(len));
  const parts:BlobPart[]=[hdr];
  let rest=len-hdr.byteLength;
  while(rest>0) {
    const chunk=Math.min(rest,ZERO_CHUNK.length);
    parts.push(ZERO_CHUNK.subarray(0,chunk)); rest-=chunk;
  }
  return new Blob(parts);
}

export async function scrubVideoMetadata(blob:Blob,categories:ReadonlySet<MetadataCategory>,signal?:AbortSignal) {
  const before=await inspectVideoMetadata(blob,signal);
  const replaced=before.candidates.filter(x=>categories.has(x.category));
  if (!replaced.length) throw new Error('No supported metadata boxes are selected. The original has not been changed.');
  const targetBytes=replaced.reduce((sum,r)=>sum+r.end-r.start,0);
  if (targetBytes>MAX_TOTAL_TARGET_BYTES || replaced.some(r=>r.end-r.start>MAX_TARGET_BYTES)) throw new Error('The selected metadata is too large for safe browser processing.');
  const parts:BlobPart[]=[]; let pos=0;
  for (const range of replaced) {
    assertActive(signal);
    if (range.start<pos || before.mediaRanges.some(m=>range.start<m.end && range.end>m.start)) throw new Error('Unexpected metadata overlap. No output was created.');
    if(range.start>pos)parts.push(blob.slice(pos,range.start));
    parts.push(makeFreeBox(range)); pos=range.end;
  }
  if (pos<blob.size)parts.push(blob.slice(pos));
  const output=new Blob(parts,{type:before.format==='MOV'?'video/quicktime':'video/mp4'});
  if(output.size!==blob.size) throw new Error('Output byte count did not match.');
  // Independently inspect output and check padding headers + zero payload, with bounded reads.
  const after=await inspectVideoMetadata(output,signal);
  if (after.candidates.some(x=>categories.has(x.category)) ||
      after.tracks!==before.tracks || before.fragmented!==after.fragmented ||
      JSON.stringify(before.mediaRanges)!==JSON.stringify(after.mediaRanges)) {
    throw new Error('Metadata or media-offset verification failed. No download was created.');
  }
  for(const range of replaced) {
    const atom=await readBox(output,range.start,range.end,signal);
    if(atom.type!=='free'||atom.end!==range.end)throw new Error('Padding verification failed.');
    for(let p=atom.content;p<atom.end;p+=ZERO_CHUNK.length) {
      assertActive(signal);
      const sample=new Uint8Array(await output.slice(p,Math.min(atom.end,p+ZERO_CHUNK.length)).arrayBuffer());
      if(sample.some(n=>n!==0)) throw new Error('Metadata payload verification failed.');
    }
  }
  return {blob:output,before,after,replaced,targetBytes};
}
