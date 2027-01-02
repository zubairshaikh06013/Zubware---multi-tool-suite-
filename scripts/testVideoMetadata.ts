import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, openSync, closeSync, ftruncateSync } from 'node:fs';
import { openAsBlob } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { inspectVideoMetadata, scrubVideoMetadata } from '../src/lib/videoMetadata';

const tmp=mkdtempSync(path.join(tmpdir(),'zubware-video-meta-'));
const C2PA='d8fec3d61b0e483c92975828877ec481', XMP='be7acfcb97a942e89c71999491e3afac';
const packetHashes=(p:string)=>execFileSync('ffprobe',['-v','error','-show_packets','-show_entries','packet=stream_index,pts,dts,duration,size,data_hash','-show_data_hash','sha256','-of','json',p],{encoding:'utf8'});
function uuid(hex:string, payload:string, extended=false) {
  const b=Buffer.from(payload), h=Buffer.alloc(extended?32:24);
  h.writeUInt32BE(extended?1:h.length+b.length);
  h.write('uuid',4);
  if(extended)h.writeBigUInt64BE(BigInt(h.length+b.length),8);
  Buffer.from(hex,'hex').copy(h,extended?16:8);
  return Buffer.concat([h,b]);
}
async function assertClean(input:string,format:'MP4'|'MOV',fragmented:boolean) {
  const original=await openAsBlob(input);
  const info=await inspectVideoMetadata(original);
  assert.equal(info.format,format);assert.equal(info.fragmented,fragmented);
  assert.ok(info.candidates.some(x=>x.category==='tags'));
  const cleaned=await scrubVideoMetadata(original,new Set(['tags','xmp']));
  assert.equal(cleaned.blob.size,original.size);
  assert.equal(cleaned.after.candidates.filter(x=>x.category==='tags').length,0);
  const bytes=Buffer.from(await cleaned.blob.arrayBuffer()), source=readFileSync(input);
  for(let pos=0;pos<source.length;pos++)if(!cleaned.replaced.some(r=>pos>=r.start&&pos<r.end))assert.equal(bytes[pos],source[pos]);
  const output=path.join(tmp,path.basename(input)+'.clean.'+(format==='MOV'?'mov':'mp4'));
  writeFileSync(output,bytes);
  assert.equal(packetHashes(input),packetHashes(output));
  const tags=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format_tags','-of','json',output],{encoding:'utf8'})).format.tags;
  assert.equal(tags.title,undefined);assert.equal(tags.comment,undefined);assert.equal(tags.location,undefined);
  console.log(path.basename(input),original.size,'bytes →',cleaned.blob.size,'bytes; matched packet hashes; tag boxes:',cleaned.replaced.length);
}

try {
  const sample=path.resolve('public/resources/video-metadata/sample.mp4');
  await assertClean(sample,'MP4',false);
  const mov=path.join(tmp,'fixture.mov'), frag=path.join(tmp,'fragmented.mp4');
  for(const [file,flags] of [[mov,'+faststart'],[frag,'+frag_keyframe+empty_moov+default_base_moof']] as const) {
    execFileSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc2=size=160x90:rate=10:duration=2','-f','lavfi','-i','anullsrc=r=44100:cl=mono','-shortest','-c:v','libx264','-pix_fmt','yuv420p','-g','5','-c:a','aac','-movflags',flags,'-metadata','title=QA example','-metadata','comment=nonprivate synthetic fixture',file]);
    await assertClean(file,file===mov?'MOV':'MP4',file===frag);
  }
  // Synthetic identifier boxes (not signed or valid C2PA credentials) test exact recognition,
  // default preservation, explicit removal, extended-size and unknown UUID preservation.
  const sampleBytes=readFileSync(sample);
  const special=new Blob([
    new Uint8Array(sampleBytes),new Uint8Array(uuid(C2PA,'TEST_CREDENTIAL_NOT_SIGNED',true)),
    new Uint8Array(uuid(XMP,'TEST_XMP')),new Uint8Array(uuid('00112233445566778899aabbccddeeff','UNKNOWN_KEEP'))
  ]);
  const scan=await inspectVideoMetadata(special);
  assert.equal(scan.candidates.filter(x=>x.category==='credentials').length,1);
  assert.equal(scan.candidates.filter(x=>x.category==='xmp').length,1);
  assert.equal(scan.unknownUuidCount,1);
  const normal=await scrubVideoMetadata(special,new Set(['tags','xmp']));
  assert.equal(normal.after.candidates.filter(x=>x.category==='credentials').length,1);
  assert.equal(normal.after.unknownUuidCount,1);
  const exact=await scrubVideoMetadata(special,new Set(['tags','xmp','credentials']));
  assert.equal(exact.after.candidates.length,0);
  assert.equal(exact.after.unknownUuidCount,1);
  assert.equal(exact.blob.size,special.size);
  const cleanBytes=Buffer.from(await exact.blob.arrayBuffer());
  assert.equal(cleanBytes.includes(Buffer.from('TEST_CREDENTIAL_NOT_SIGNED')),false);
  assert.equal(cleanBytes.includes(Buffer.from('TEST_XMP')),false);
  assert.equal(cleanBytes.includes(Buffer.from('UNKNOWN_KEEP')),true);

  await assert.rejects(()=>inspectVideoMetadata(new Blob(['not an MP4 file; fake bytes'])));
  // A truncated atom after valid media must block any output.
  const invalid=new Uint8Array(8);new DataView(invalid.buffer).setUint32(0,100);invalid.set([0x66,0x72,0x65,0x65],4);
  await assert.rejects(()=>inspectVideoMetadata(new Blob([new Uint8Array(sampleBytes),invalid])));
  // No payload, even when movie headers declare a video track, is not a complete video.
  const emptyMdat=Buffer.alloc(8);emptyMdat.writeUInt32BE(8);emptyMdat.write('mdat',4);
  const actualMediaStart=(await inspectVideoMetadata(new Blob([new Uint8Array(sampleBytes)]))).mediaRanges[0].start;
  await assert.rejects(()=>inspectVideoMetadata(new Blob([new Uint8Array(sampleBytes.subarray(0,actualMediaStart)),new Uint8Array(emptyMdat)])),/No complete video track and media data/);
  // A handler in a bogus top-level mdia does not count as a real moov/trak/mdia track.
  const nonTrack=Buffer.from(sampleBytes);
  const trackType=nonTrack.indexOf(Buffer.from('trak'));assert.ok(trackType>0);nonTrack.write('free',trackType);
  const fakeMedia=Buffer.alloc(28);fakeMedia.writeUInt32BE(28);fakeMedia.write('mdia',4);
  fakeMedia.writeUInt32BE(20,8);fakeMedia.write('hdlr',12);fakeMedia.write('vide',24);
  await assert.rejects(()=>inspectVideoMetadata(new Blob([new Uint8Array(nonTrack),new Uint8Array(fakeMedia)])),/No complete video track and media data/);
  const aborted=new AbortController();aborted.abort();
  await assert.rejects(()=>inspectVideoMetadata(special,aborted.signal),{name:'AbortError'});
  // Sparse-file fixture exercises a larger range without allocating or decoding it.
  const large=path.join(tmp,'sparse-large.mp4'), padding=256*1024**2;
  const header=Buffer.alloc(8);header.writeUInt32BE(padding);header.write('free',4);
  writeFileSync(large,Buffer.concat([sampleBytes,header]));
  const fd=openSync(large,'r+');ftruncateSync(fd,sampleBytes.length+padding);closeSync(fd);
  const largeBlob=await openAsBlob(large);
  const largeResult=await scrubVideoMetadata(largeBlob,new Set(['tags']));
  assert.equal(largeResult.blob.size,largeBlob.size);
  assert.equal(largeResult.after.candidates.length,0);
  console.log('Synthetic 256 MiB sparse-file header scan passed (not a physical/mobile memory benchmark).');
  console.log('All metadata tests passed.');
} finally { rmSync(tmp,{recursive:true,force:true}); }
