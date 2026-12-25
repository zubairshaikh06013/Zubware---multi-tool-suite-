// Lossless PNG encoding for the local image result. Drop the alpha channel
// only when every pixel is opaque, and use adaptive PNG row filters.
const crcTable = Uint32Array.from({length: 256}, (_, i) => {
  let c = i;
  for (let b = 0; b < 8; b++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : c >>> 1;
  return c >>> 0;
});
function chunk(type, bytes) {
  const out = new Uint8Array(bytes.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, bytes.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(bytes, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < out.length - 4; i++) crc = crcTable[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(out.length - 4, (crc ^ 0xffffffff) >>> 0);
  return out;
}
function paeth(a,b,c) {
  const p = a+b-c, pa=Math.abs(p-a), pb=Math.abs(p-b), pc=Math.abs(p-c);
  return pa<=pb && pa<=pc ? a : pb<=pc ? b : c;
}
export async function encodeLosslessPng(pixels, width, height) {
  if (typeof CompressionStream !== 'function' || width * height > 10_000_000) return null;
  let channels=3;
  for(let i=3;i<pixels.length;i+=4) if(pixels[i]!==255){channels=4;break;}
  const stride=width*channels;
  let current=new Uint8Array(stride), prior=new Uint8Array(stride);
  const variants=Array.from({length:5},()=>new Uint8Array(stride));
  const rows=new Uint8Array((stride+1)*height);
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++) for(let c=0;c<channels;c++) current[x*channels+c]=pixels[(y*width+x)*4+c];
    const scores=[0,0,0,0,0];
    for(let x=0;x<stride;x++){
      const a=x>=channels?current[x-channels]:0,b=prior[x],c=x>=channels?prior[x-channels]:0,v=current[x];
      const values=[v,(v-a)&255,(v-b)&255,(v-((a+b)>>1))&255,(v-paeth(a,b,c))&255];
      for(let f=0;f<5;f++){const value=values[f];variants[f][x]=value;scores[f]+=Math.min(value,256-value);}
    }
    let best=0;for(let f=1;f<5;f++) if(scores[f]<scores[best])best=f;
    const offset=y*(stride+1);rows[offset]=best;rows.set(variants[best],offset+1);
    [current,prior]=[prior,current];
  }
  const compressed=new Uint8Array(await new Response(new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const ihdr=new Uint8Array(13), info=new DataView(ihdr.buffer);
  info.setUint32(0,width);info.setUint32(4,height);ihdr[8]=8;ihdr[9]=channels===3?2:6;
  return new Blob([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',ihdr),chunk('IDAT',compressed),chunk('IEND',new Uint8Array())],{type:'image/png'});
}
