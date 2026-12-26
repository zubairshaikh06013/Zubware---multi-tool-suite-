import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fetchGeminiDemoFixture } from '../src/lib/video/geminiDemoFixtures.ts';

const originalFetch = globalThis.fetch;
try {
  const called: string[] = [];
  globalThis.fetch = async (url, options) => {
    const pathname = String(url);
    called.push(pathname);
    assert.equal(options?.credentials, 'same-origin');
    const type = pathname.endsWith('.png') ? 'image/png' : 'video/mp4';
    return new Response(fs.readFileSync('public'+pathname), { headers: { 'Content-Type': type } });
  };
  const img = await fetchGeminiDemoFixture('image');
  const vid = await fetchGeminiDemoFixture('video');
  assert.equal(img.name, 'zubware-demo-image.png');
  assert.equal(img.size, 66293);
  assert.equal(img.type, 'image/png');
  assert.equal(vid.name, 'zubware-demo-video.mp4');
  assert.equal(vid.size, 198518);
  assert.equal(vid.type, 'video/mp4');
  assert.deepEqual(called, ['/resources/gemini-demo/sample-input.png', '/resources/gemini-demo/sample-video-input.mp4']);
  globalThis.fetch = async () => new Response('Not found', { status: 404 });
  await assert.rejects(fetchGeminiDemoFixture('image'), /could not be loaded/);
  globalThis.fetch = async () => new Response('<html>Unexpected fallback</html>', { headers: { 'Content-Type': 'text/html' } });
  await assert.rejects(fetchGeminiDemoFixture('video'), /did not load completely/);
  console.log('Public demo fixture sizes, types, same-origin paths and invalid responses verified.');
} finally { globalThis.fetch = originalFetch; }
