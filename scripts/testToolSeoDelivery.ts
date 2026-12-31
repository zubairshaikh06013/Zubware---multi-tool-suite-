import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { getToolCanonicalPath } from '../src/lib/paths';
import { TOOLS_DATA } from '../src/data/toolsData';
import { getToolSeoData } from '../src/data/toolSeoData';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ToolSEOContent } from '../src/components/ToolSEOContent';
import { QrDecoderGuide } from '../src/components/seo/QrDecoderGuide';

let largest = 0;
for (const tool of TOOLS_DATA) {
  const fallback = getToolSeoData(tool.id);
  const expected = { id: tool.id, faq: tool.faq || fallback.faq || [], howTo: tool.howTo || fallback.howTo || [] };
  const json = fs.readFileSync(`dist/tool-seo/${tool.id}.json`, 'utf8');
  const html = fs.readFileSync(path.join('dist', `${getToolCanonicalPath(tool).slice(1)}.html`), 'utf8');
  const inline = html.match(/<script id="tool-seo-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(inline, `${tool.id}: missing initial route data`);
  assert.deepEqual(JSON.parse(inline!), expected, `${tool.id}: incorrect initial guide`);
  assert.deepEqual(JSON.parse(json), expected, `${tool.id}: incorrect navigation guide`);
  assert.ok(!inline!.includes('<'), `${tool.id}: inline data must escape HTML delimiters`);
  // The static, crawler-readable guide must survive removal of every script.
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  for (const faq of expected.faq) {
    const escaped = faq.question.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    assert.ok(visible.includes(escaped), `${tool.id}: missing prerendered FAQ ${faq.question}`);
  }
  largest = Math.max(largest, gzipSync(json).length);
}
const assets = fs.readdirSync('dist/assets');
assert.ok(!assets.some(name => /^toolSeoData-.*\.js$/.test(name)), 'Full FAQ catalog leaked into browser assets');
assert.ok(fs.readFileSync('dist/qr-code-decoder.html','utf8').includes('Read a QR code from a screenshot or saved image'));
const qrTool = TOOLS_DATA.find(tool => tool.id === 'qr-code-decoder')!;
const qrClientGuide = renderToStaticMarkup(React.createElement(ToolSEOContent, { tool: qrTool, allTools: TOOLS_DATA, onNavigate() {} }));
const qrGuide = renderToStaticMarkup(React.createElement(QrDecoderGuide));
assert.ok(qrClientGuide.includes(qrGuide), 'The client must retain the complete prerendered QR screenshot guide');
assert.equal(qrClientGuide.split(qrGuide).length - 1, 1, 'Render only one QR screenshot guide');
const signatureHtml = fs.readFileSync('dist/signature-resizer.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.ok(signatureHtml.includes('There is no fixed conversion from KB to pixels.'), 'Signature size explanation must be available without JavaScript');
assert.ok(!signatureHtml.includes('exported file never exceeds the gateway ceiling'), 'Generated guide must not retain contradictory compression promises');
assert.equal((signatureHtml.match(/Resize a signature to 10 KB–20 KB for an online form/g) || []).length, 1, 'Render only one signature size guide');
assert.ok(signatureHtml.includes('A 7 KB result is under 20 KB but outside a 10–20 KB requirement.'), 'Signature guide must explain both file-size boundaries');
assert.ok(signatureHtml.includes('With a minimum set, the tool flags this and prevents an out-of-range download.'), 'Signature guide must explain minimum-size download protection');
assert.ok(!fs.readFileSync('src/components/ToolSEOContent.tsx', 'utf8').includes('guarantee your file stays under the upload ceiling'), 'Do not promise guaranteed compression');
assert.ok(fs.readFileSync('public/_headers','utf8').includes('/tool-seo/*\n  Cache-Control: public, max-age=0, must-revalidate\n  X-Robots-Tag: noindex'));
console.log(`Verified static FAQs, inline hydration and individual JSON for ${TOOLS_DATA.length} tools; largest guide ${largest} gzip bytes; no full-catalog browser bundle.`);

const attendanceHtml = fs.readFileSync('dist/attendance-calculator.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.ok(attendanceHtml.includes('Semester plan'), 'Attendance worked examples must be available without JavaScript');
assert.ok(attendanceHtml.includes('/blog/how-many-classes-to-attend-for-75-percent'), 'Attendance tool must link to the formula guide');

const cashHtml = fs.readFileSync('dist/cash-denomination-calculator.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.ok(cashHtml.includes('Cash closing calculator: check counted cash against expected cash'));
assert.ok(cashHtml.includes('/blog/cash-closing-denomination-shortage-guide'));

const joinedHtml = fs.readFileSync('dist/photo-signature-joiner.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.ok(joinedHtml.includes('A 12 KB file is below that minimum'));
assert.ok(joinedHtml.includes('/blog/join-photo-signature-one-jpg-size-guide'));
assert.equal((joinedHtml.match(/Join photo and signature into one JPG with a KB range check/g) || []).length, 1);

const nameDateHtml = fs.readFileSync('dist/photo-name-date-joiner.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.ok(nameDateHtml.includes('output 600 × 840 px'));
assert.ok(nameDateHtml.includes('/blog/add-name-date-photo-size-guide'));
assert.ok(!nameDateHtml.includes('download your compliant photo instantly'));

const ageHtml = fs.readFileSync('dist/age-calculator.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.ok(ageHtml.includes('Compare age on three reference dates'));
assert.ok(ageHtml.includes('/blog/calculate-age-on-cutoff-date'));
assert.ok(ageHtml.includes('Age Calculator by Date of Birth'));
assert.ok(ageHtml.includes('Free online age calculator by date of birth'));
const geminiHtml = fs.readFileSync('dist/gemini-watermark-remover.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
assert.ok(geminiHtml.includes('Gemini watermark cleaner') && geminiHtml.includes('Gemini logo remover'));

// The age route must not download the unrelated multi-tool editorial module.
const ageManifest = JSON.parse(fs.readFileSync('dist/.vite/manifest.json', 'utf8'));
const ageGuideEntry = ageManifest['src/components/seo/AgeToolSEOContent.tsx'];
assert.ok(ageGuideEntry?.file, 'Age guide needs a dedicated lazy module');
const seenAgeImports = new Set<string>();
const inspectAgeImports = (key: string) => {
  if (seenAgeImports.has(key)) return;
  seenAgeImports.add(key);
  const entry = ageManifest[key];
  assert.ok(entry, `Missing age guide import ${key}`);
  assert.ok(!/(?:^|\/)(?:ToolSEOContent-|ImageToolsSEO|VideoBusinessSEO|PdfToolsSEO|DesignUtilitySecuritySEO)/.test(entry.file), 'Age guide must not import other tools editorial modules');
  for (const dependency of entry.imports || []) inspectAgeImports(dependency);
};
inspectAgeImports('src/components/seo/AgeToolSEOContent.tsx');
assert.ok(gzipSync(fs.readFileSync(`dist/${ageGuideEntry.file}`)).length < 10000, 'Keep the age-only guide under 10 KB gzip');
assert.ok(fs.readFileSync('src/App.tsx', 'utf8').includes("activeTool.id === 'age-calculator' ? <AgeToolSEOContent />"));
