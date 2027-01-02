import assert from 'node:assert/strict';
import {decodeAttributedBody,sampleAttributedBody} from '../src/lib/imessageTypedstream';
// Public known-plaintext fixtures created using NSArchiver on macOS (not
// anyone's private messages): https://github.com/mgcrea/cupertino/blob/main/scripts/lib/typedstream.test.mjs
const data=(hex:string)=>new Uint8Array(Buffer.from(hex,'hex'));
const plain=data('040b73747265616d747970656481e803840140848484124e5341747472696275746564537472696e67008484084e534f626a656374008592848484084e53537472696e67019484012b0c48656c6c6f2c20776f726c648684026949010c928484840c4e5344696374696f6e6172790094840169008686');
const unicode=data('040b73747265616d747970656481e803840140848484124e5341747472696275746564537472696e67008484084e534f626a656374008592848484084e53537472696e67019484012b24436166c3a920e29895efb88f2064c3a96ac3a020767520e2809420e697a5e69cace8aa9e86840269490115928484840c4e5344696374696f6e6172790094840169008686');
const mutable=data('040b73747265616d747970656481e803840140848484194e534d757461626c6541747472696275746564537472696e67008484124e5341747472696275746564537472696e67008484084e534f626a6563740085928484840f4e534d757461626c65537472696e67018484084e53537472696e67019584012b116265666f726520424f4c4420616674657286840269490107928484840c4e5344696374696f6e617279009584016901928498981d5f5f6b494d4d657373616765506172744174747269627574654e616d658692848484084e534e756d626572008484074e5356616c7565009584012a848401719f00868699020492849a9b02929b929c928498980a4e53466f6e7453697a658692849d9e84840164a0830000000000803140868699030692849a9b01929b929c8686');
assert.equal(decodeAttributedBody(plain),'Hello, world');
assert.equal(decodeAttributedBody(unicode),'Café ☕️ déjà vu — 日本語');
assert.equal(decodeAttributedBody(mutable),'before BOLD after');
for (const text of ['', 'A\nB\tC', 'नमस्ते 🌍', 'abc'.repeat(130), 'L'.repeat(35_000)]) assert.equal(decodeAttributedBody(sampleAttributedBody(text)),text);
assert.equal(decodeAttributedBody(plain.subarray(0,35)),null);
assert.equal(decodeAttributedBody(data('010203')),null);
assert.equal(decodeAttributedBody(data('62706c6973743030')),null);
const wrong=plain.slice();wrong[71]=0;assert.notEqual(decodeAttributedBody(wrong),'Hello, world');
console.log('Typedstream fixtures: actual immutable/mutable/Unicode and bounded synthetic/truncated formats passed.');
