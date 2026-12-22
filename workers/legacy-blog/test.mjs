import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.mjs';

const legacy = 'https://blog.zubware.com';
const paths = {
  "/": "/blog",
  "/2026/11/photo-resize-20-kb-aur-50-kb-pixels-jpg.html": "/image-resizer",
  "/2026/11/signature-resize-1020-kb-pixels-jpg.html": "/signature-resizer",
  "/2026/11/age-calculator-on-cutoff-date-dob-se.html": "/blog/calculate-age-on-cutoff-date",
  "/sitemap.xml": "/sitemap.xml",
  "/sitemap-pages.xml": "/sitemap.xml",
  "/sitemap.xml)": "/sitemap.xml",
  "/blog.zubware.com/sitemap.xml": "/sitemap.xml"
};
for (const [path, destination] of Object.entries(paths)) {
  test(path, async () => {
    for (const method of ['GET', 'HEAD']) {
      for (const suffix of ['', '?m=1']) {
        const result = await worker.fetch(new Request(legacy + path + suffix, { method }));
        assert.equal(result.status, 301);
        assert.equal(result.headers.get('Location'), 'https://www.zubware.com' + destination);
      }
    }
  });
}
test('Unknown pages return 404 and the main site is outside this Worker', async () => {
  for (const url of [legacy + '/missing', 'https://www.zubware.com/']) {
    const response = await worker.fetch(new Request(url));
    assert.equal(response.status, 404);
    assert.equal(response.headers.has('Location'), false);
  }
});
test('Crawlers can follow redirects, unsupported methods are rejected', async () => {
  assert.equal((await worker.fetch(new Request(legacy + '/robots.txt'))).status, 200);
  assert.equal((await worker.fetch(new Request(legacy, { method: 'POST' }))).status, 405);
});
