import assert from 'node:assert/strict';
import { hasNoindexRobotsMeta, extractCanonicalHrefs, extractNamedMetaContent, isKnownToolRoute } from './validateSeoBuild';
import { calendarAge, calendarAnniversary, nextCalendarBirthday } from '../src/lib/calendarAge';
import { formatSubtitleTimestamp } from '../src/lib/subtitleTiming';
import { getRelatedTools, getMatchingGuidesForTool } from '../src/lib/workflowMap';
import { TOOLS_DATA } from '../src/data/toolsData';
import { CORE_INDEXED_TOOL_SLUGS, FOCUSED_INDEXING_ENABLED, NOINDEX_TOOL_SLUGS, isToolIndexed } from '../src/lib/indexingConfig';
import { BLOG_ARTICLES } from '../src/data/blogArticles';
import { getToolSeoTitle } from '../src/lib/seoTitles';

assert.equal(CORE_INDEXED_TOOL_SLUGS.size, 105, 'Focused indexing allowlist must contain exactly 105 unique slugs');
for (const slug of ['gemini-watermark-remover', 'script-to-video-maker', 'slowed-and-reverb', 'resume-version-manager']) assert.equal(isToolIndexed(slug), true, `${slug} must remain indexed`);
assert.equal(isToolIndexed('age-calculator'), true);
assert.equal(isToolIndexed('text-to-handwriting'), true, 'Verified handwriting pilot must remain indexed');
assert.equal(isToolIndexed('a-non-core-tool'), !FOCUSED_INDEXING_ENABLED);
for (const toolSlug of CORE_INDEXED_TOOL_SLUGS) {
  assert.ok(TOOLS_DATA.some(tool => tool.id === toolSlug), `Focused indexing slug is missing from toolsData: ${toolSlug}`);
}
for (const toolSlug of CORE_INDEXED_TOOL_SLUGS) assert.equal(isToolIndexed(toolSlug), true);
assert.equal(isToolIndexed('/age-calculator/'), true);
assert.equal(isToolIndexed('age-calculator.html'), true);
assert.equal(isToolIndexed('/not-a-core-tool/'), !FOCUSED_INDEXING_ENABLED);

assert.equal(NOINDEX_TOOL_SLUGS.size, 29, 'Keep all explicitly excluded tools out of search');
for (const slug of NOINDEX_TOOL_SLUGS) {
  assert.ok(TOOLS_DATA.some(tool => tool.id === slug), `Excluded tool must still exist: ${slug}`);
  assert.equal(CORE_INDEXED_TOOL_SLUGS.has(slug), false, `Excluded tool must not appear in the core allowlist: ${slug}`);
  for (const route of [slug, `/${slug}`, `${slug}.html`, `/${slug}/`, `/${slug}.html/`]) {
    assert.equal(isToolIndexed(route), false, `Explicitly excluded route must stay noindex: ${route}`);
  }
  assert.equal(isKnownToolRoute(`/${slug}`), true, `Excluded route must remain accessible: ${slug}`);
}
assert.equal(isKnownToolRoute('/resume-score-analyzer'), true, 'A live noindex tool must remain a valid internal link');
assert.equal(isKnownToolRoute('/protect-pdf'), true, 'A live noindex PDF tool must remain a valid internal link');
assert.equal(isKnownToolRoute('/heic-to-jpg'), true, 'A live noindex image tool must remain a valid internal link');
assert.equal(isKnownToolRoute('/not-a-real-tool-route'), false, 'Unknown routes must still be reported as broken');

for (const [html, expected] of [
  ['<meta name="robots" content="noindex,follow">', true],
  ['<meta content="noindex" name="robots">', true],
  ['<meta name="googlebot" content="NOINDEX, NOFOLLOW">', true],
  ['<meta name="robots" content="index,follow">', false],
  ['<meta name="description" content="noindex">', false],
  ['<p>noindex</p>', false],
] as const) assert.equal(hasNoindexRobotsMeta(html), expected, html);

assert.deepEqual(extractCanonicalHrefs('<link rel="canonical" href="https://www.zubware.com/age-calculator">'), ['https://www.zubware.com/age-calculator']);
assert.deepEqual(extractCanonicalHrefs("<link href='https://www.zubware.com/age-calculator' rel='CANONICAL'>"), ['https://www.zubware.com/age-calculator']);
assert.deepEqual(extractCanonicalHrefs('<link rel="alternate" href="/wrong"><link rel="canonical" href="/correct">'), ['/correct']);
assert.deepEqual(extractCanonicalHrefs('<link rel="canonical" href="/one"><link href="/two" rel="canonical">'), ['/one', '/two']);

assert.deepEqual(extractNamedMetaContent('<meta name="description" content="First description">', 'description'), ['First description']);
assert.deepEqual(extractNamedMetaContent("<meta content='Second description' name='DESCRIPTION'>", 'description'), ['Second description']);
assert.deepEqual(extractNamedMetaContent('<meta name="description" content="One"><meta content="Two" name="description">', 'description'), ['One', 'Two']);
assert.deepEqual(extractNamedMetaContent('<meta name="keywords" content="no description">', 'description'), []);
assert.equal(hasNoindexRobotsMeta('<meta content="index, follow" name="robots">'), false);

const date = (value: string) => new Date(`${value}T00:00:00`);
for (const [birth, target, expected] of [
  ['2000-01-31', '2026-03-01', [26, 1, 1]],
  ['2000-01-01', '2025-01-01', [25, 0, 0]],
  ['2004-02-29', '2025-02-28', [21, 0, 0]],
  ['2024-01-31', '2024-02-29', [0, 1, 0]],
  ['2024-03-09', '2024-03-11', [0, 0, 2]],
  ['1995-05-15', '2024-10-20', [29, 5, 5]],
] as const) {
  const age = calendarAge(date(birth), date(target));
  assert.ok(age);
  assert.deepEqual([age.years, age.months, age.days], expected, `${birth} to ${target}`);
}
// Calendar arithmetic must remain correct across every month end, leap year and year boundary.
for (const year of [1900, 2000, 2024, 2025, 2026, 2100]) {
  for (let month = 0; month < 12; month++) {
    const monthEnd = new Date(year, month + 1, 0).getDate();
    for (const day of [1, 15, monthEnd]) {
      const birth = new Date(year, month, day);
      const sameDay = calendarAge(birth, birth);
      assert.deepEqual(sameDay && [sameDay.years, sameDay.months, sameDay.days, sameDay.totalDays], [0, 0, 0, 0]);
      const nextDay = new Date(year, month, day + 1);
      const ageNext = calendarAge(birth, nextDay);
      assert.ok(ageNext && ageNext.totalDays === 1 && ageNext.days === 1);
      const nextMonth = calendarAnniversary(birth, year, month + 1);
      const oneMonth = calendarAge(birth, nextMonth);
      assert.deepEqual(oneMonth && [oneMonth.years, oneMonth.months, oneMonth.days], [0, 1, 0]);
      const nextYear = calendarAnniversary(birth, year + 1);
      const oneYear = calendarAge(birth, nextYear);
      assert.deepEqual(oneYear && [oneYear.years, oneYear.months, oneYear.days], [1, 0, 0]);
    }
  }
}
assert.equal(calendarAge(new Date('invalid'), date('2026-01-01')), null);
assert.equal(calendarAge(date('2026-01-01'), new Date('invalid')), null);

assert.equal(calendarAge(date('2025-01-01'), date('2024-01-01')), null);
assert.equal(calendarAnniversary(date('2004-02-29'), 2025).getDate(), 28);
for (const [birth, reference, expected, completedYears] of [
  ['1995-05-15', '2026-05-14', '2026-05-15', 31],
  ['1995-05-15', '2026-05-15', '2026-05-15', 31],
  ['1995-05-15', '2026-05-16', '2027-05-15', 32],
  ['2004-02-29', '2025-02-28', '2025-02-28', 21],
  ['2004-02-29', '2025-03-01', '2026-02-28', 22],
  ['2004-02-29', '2024-02-28', '2024-02-29', 20],
  ['2030-01-01', '2026-10-28', '2030-01-01', 0],
] as const) {
  const birthday = nextCalendarBirthday(date(birth), date(reference));
  assert.equal(birthday?.getTime(), date(expected).getTime(), `${birth}: birthday from ${reference}`);
  assert.equal(calendarAge(date(birth), birthday!)?.years, completedYears);
}
assert.equal(nextCalendarBirthday(new Date('invalid'), date('2026-01-01')), null);
assert.equal(nextCalendarBirthday(date('2000-01-01'), new Date('invalid')), null);
assert.equal(formatSubtitleTimestamp(59.9999, ','), '00:01:00,000');
assert.equal(formatSubtitleTimestamp(3600.125, '.'), '01:00:00.125');
assert.equal(formatSubtitleTimestamp(1.001, ','), '00:00:01,001');
assert.equal(formatSubtitleTimestamp(-1, '.'), '00:00:00.000');
const ageTool = TOOLS_DATA.find(t => t.id === 'age-calculator')!;
assert.match(ageTool.description, /date of birth/i, 'Age calculator description must explain its DOB input');
assert.match(ageTool.description, /years, months and days/i, 'Age calculator description must describe its exact-age output');
assert.ok(ageTool.tags.some(tag => /dob calculation/i.test(tag)), 'Age calculator should cover the observed DOB calculation query');
assert.ok(ageTool.tags.some(tag => /age calculator by date of birth/i.test(tag)), 'Age calculator should retain a specific date-of-birth search phrase');
assert.match(getToolSeoTitle(ageTool), /^Age Calculator by Date of Birth/);
assert.match(ageTool.description, /online age calculator by date of birth/i);
assert.equal(ageTool.path, '/age-calculator');
const geminiTool = TOOLS_DATA.find(t => t.id === 'gemini-watermark-remover')!;
assert.equal(geminiTool.path, '/gemini-watermark-remover');
assert.ok(isToolIndexed(geminiTool.id));
for (const phrase of ['gemini watermark cleaner', 'remove gemini watermark', 'gemini logo remover']) assert.ok(geminiTool.tags.includes(phrase), `Missing relevant Gemini search phrase: ${phrase}`);
assert.ok(geminiTool.faq?.some(faq => /watermark cleaner.*logo remover/i.test(faq.question) && /not a general logo remover/i.test(faq.answer)));

assert.ok(getRelatedTools(ageTool, TOOLS_DATA).some(t => t.id === 'working-days-calculator'));
for (const sourceId of ['countdown-calculator', 'cat-age-calculator', 'working-days-calculator']) {
  const source = TOOLS_DATA.find(t => t.id === sourceId);
  assert.ok(source, `Missing contextual source tool: ${sourceId}`);
  assert.ok(getRelatedTools(source, TOOLS_DATA).some(t => t.id === 'age-calculator'), `${sourceId} must link to age calculator`);
}
assert.ok(!getRelatedTools(ageTool, TOOLS_DATA).some(t => t.id.includes('css') || t.id.includes('shadow')));
assert.ok(!getMatchingGuidesForTool(ageTool, BLOG_ARTICLES).some(a => a.slug.includes('pdf')));
for (const [sourceId, destinationId] of [
  ['json-to-csv', 'csv-to-json'],
  ['csv-to-json', 'json-to-csv'],
  ['csv-viewer', 'csv-to-json'],
  ['json-formatter', 'json-validator'],
  ['json-validator', 'json-to-csv'],
] as const) {
  const source = TOOLS_DATA.find(t => t.id === sourceId);
  assert.ok(source, `Missing source tool: ${sourceId}`);
  assert.ok(TOOLS_DATA.some(t => t.id === destinationId), `Missing destination tool: ${destinationId}`);
  assert.ok(getRelatedTools(source, TOOLS_DATA).some(t => t.id === destinationId), `${sourceId} must link to ${destinationId}`);
}
for (const tool of TOOLS_DATA) {
  const related = getRelatedTools(tool, TOOLS_DATA);
  assert.ok(related.length <= 6 && !related.some(t => t.id === tool.id));
  assert.equal(new Set(related.map(t => t.id)).size, related.length);
}
console.log('Calendar, subtitle, and related-link regressions passed for all tool mappings.');

// Independent expected amounts from IRS Rev. Proc. 2025-32 tax tables.
const { BRACKETS_2026, STANDARD_DEDUCTION_2025, STANDARD_DEDUCTION_2026, SS_WAGE_CAPS, calculateFederalTax } = await import('../src/lib/usTaxData');
for (const [status, income, expected] of [
  ['single', 50400, 5800], ['single', 105700, 17966],
  ['married_joint', 211400, 35932], ['head_of_household', 105700, 16155],
  ['head_of_household', 201750, 39207], ['married_separate', 384350, 103291.75],
] as const) assert.ok(Math.abs(calculateFederalTax(income, BRACKETS_2026[status]).federalTax - expected) < 0.01);
assert.equal(STANDARD_DEDUCTION_2025.single, 15750);
assert.equal(STANDARD_DEDUCTION_2026.married_joint, 32200);
assert.equal(SS_WAGE_CAPS['2026'], 184500);
console.log('Official 2026 federal tax table regression examples passed.');

// Card metadata must stay synchronized without shipping article bodies to listing/tool routes.
const { readFileSync } = await import('node:fs');
const catalog = JSON.parse(readFileSync(new URL('../src/data/blogCatalog.json', import.meta.url), 'utf8'));
assert.deepEqual(catalog.map((article: any) => article.slug), BLOG_ARTICLES.map(article => article.slug));
for (const article of BLOG_ARTICLES) {
  const card = catalog.find((item: any) => item.slug === article.slug);
  for (const key of ['title', 'description', 'canonicalPath', 'publishedTime', 'category', 'readingTime', 'tags', 'excerpt', 'relatedToolIds'] as const) assert.deepEqual(card[key], article[key]);
  assert.equal(card.author.name, article.author.name);
  assert.ok(!('sections' in card) && !('faqs' in card) && !('takeaways' in card));
}
for (const tool of TOOLS_DATA) assert.deepEqual(getMatchingGuidesForTool(tool, catalog).map(article => article.slug), getMatchingGuidesForTool(tool, BLOG_ARTICLES).map(article => article.slug));
console.log('Blog metadata freshness and related-guide parity passed for every tool.');
