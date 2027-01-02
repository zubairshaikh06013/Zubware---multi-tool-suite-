// Strict decoder for the two NSArchiver backing-string layouts documented by
// real generated NSAttributedString/NSMutableAttributedString fixtures:
// https://github.com/mgcrea/cupertino/blob/main/scripts/lib/typedstream.test.mjs
// It does not parse attributes, references, dictionaries, links or embedded
// files. An unknown prefix, invalid length or bad UTF-8 is refused, never guessed.
const immutable = '040b73747265616d747970656481e803840140848484124e5341747472696275746564537472696e67008484084e534f626a656374008592848484084e53537472696e67019484012b';
const mutable = '040b73747265616d747970656481e803840140848484194e534d757461626c6541747472696275746564537472696e67008484124e5341747472696275746564537472696e67008484084e534f626a6563740085928484840f4e534d757461626c65537472696e67018484084e53537472696e67019584012b';
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) || [], n => parseInt(n,16));
const prefixes = [fromHex(immutable),fromHex(mutable)];
const decoder=new TextDecoder('utf-8',{fatal:true});
export function decodeAttributedBody(value: unknown): string | null {
  if (!(value instanceof Uint8Array) || value.length<18 || value.length>400_001) return null;
  const prefix=prefixes.find(p=>value.length>p.length && p.every((b,i)=>value[i]===b));
  if (!prefix) return null;
  let i=prefix.length;
  const byte=value[i++];
  let length=byte;
  if (byte===0x81 || byte===0x82) {
    const size=byte===0x81?2:4;
    if (i+size>value.length) return null;
    const view=new DataView(value.buffer,value.byteOffset+i,size);
    length=size===2?view.getInt16(0,true):view.getInt32(0,true);
    i+=size;
  } else if (byte>0x7f) return null;
  if (length<0 || length>400_000 || i+length>=value.length || value[i+length]!==0x86) return null;
  try { return decoder.decode(value.subarray(i,i+length)); } catch { return null; }
}
// Fixture generator uses the immutable prefix above and explicit lengths. It
// produces a minimal synthetic archive, not a live Messages user's data.
export function sampleAttributedBody(text:string): Uint8Array {
  const payload=new TextEncoder().encode(text);
  if(payload.length>400_000)throw new Error('Sample text is too long.');
  let length: number[];
  if(payload.length<=0x7f)length=[payload.length];
  else if(payload.length<=0x7fff)length=[0x81,payload.length&255,payload.length>>>8];
  else length=[0x82,payload.length&255,payload.length>>>8&255,payload.length>>>16&255,payload.length>>>24&255];
  const bytes=new Uint8Array(prefixes[0].length+length.length+payload.length+2);
  bytes.set(prefixes[0]);bytes.set(length,prefixes[0].length);bytes.set(payload,prefixes[0].length+length.length);bytes.set([0x86,0x86],bytes.length-2);
  return bytes;
}
