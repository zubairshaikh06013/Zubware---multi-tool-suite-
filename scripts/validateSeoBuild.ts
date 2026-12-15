import fs from 'node:fs';
import path from 'node:path';
import { TOOLS_DATA } from '../src/data/toolsData';
import { SITE_ORIGIN } from '../src/lib/siteConfig';
import { getToolCanonicalPath } from '../src/lib/paths';
import { isToolIndexed } from '../src/lib/indexingConfig';

// A tool can remain live and internally linkable while intentionally excluded from the sitemap.
const KNOWN_TOOL_PATHS = new Set(TOOLS_DATA.map(tool => getToolCanonicalPath(tool).replace(/\/$/, '') || '/'));

export function isKnownToolRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return KNOWN_TOOL_PATHS.has(normalized);
}

/** Find named meta content regardless of quote style, case or attribute ordering. */
export function extractNamedMetaContent(html: string, metaName: string): string[] {
  return (html.match(/<meta\b[^>]*>/gi) || []).flatMap(tag => {
    const name = tag.match(/\bname\s*=\s*["']([^"']*)["']/i)?.[1];
    const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1];
    return name?.toLowerCase() === metaName.toLowerCase() && content !== undefined ? [content] : [];
  });
}

export function hasNoindexRobotsMeta(html: string): boolean {
  return ['robots', 'googlebot'].some(name =>
    extractNamedMetaContent(html, name).some(content => /(?:^|[,\s])noindex(?:$|[,\s])/i.test(content))
  );
}

/** Extract canonical links independent of HTML attribute order. */
export function extractCanonicalHrefs(html: string): string[] {
  return (html.match(/<link\b[^>]*>/gi) || []).flatMap(tag => {
    const rel = tag.match(/\brel\s*=\s*["']([^"']*)["']/i)?.[1];
    const href = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i)?.[1];
    return rel?.split(/\s+/).some(value => value.toLowerCase() === 'canonical') && href ? [href] : [];
  });
}

/** Heading levels may move up freely, but must not skip a level going deeper. */
export function hasSkippedHeadingLevel(html: string): boolean {
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  let previous = 0;
  for (const match of markup.matchAll(/<h([1-6])\b/gi)) {
    const level = Number(match[1]);
    if (level > previous + 1) return true;
    previous = level;
  }
  return false;
}

/** Validate the actual deploy artifact, rather than stale copies in public/. */
export function validateSeoBuild(distDir: string): void {
  const errors: string[] = [];
  const sitemap = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  // Google treats sitemap lastmod as a hint only when it is trustworthy.
  // Catch malformed or future-dated values before shipping the sitemap.
  const todayUtc = new Date().toISOString().slice(0, 10);
  for (const entry of sitemap.matchAll(/<url>\s*([\s\S]*?)\s*<\/url>/g)) {
    const xml = entry[1];
    const loc = xml.match(/<loc>([^<]+)<\/loc>/)?.[1] || '(missing loc)';
    const dates = [...xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map(match => match[1]);
    if (dates.length > 1) errors.push(`Multiple sitemap lastmod values: ${loc}`);
    for (const value of dates) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
          Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ||
          new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value ||
          value > todayUtc) {
        errors.push(`Invalid or future sitemap lastmod: ${loc} (${value})`);
      }
    }
  }
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  const incoming = new Set<string>();
  const crawlGraph = new Map<string, Set<string>>();
  const brokenInternalLinks = new Set<string>();
  const legacyHtmlInternalLinks = new Set<string>();
  const contentQuality = new Map<string, { visibleWords: number; faqQuestions: number; howToSteps: number }>();
  const sitemapPaths = new Set(urls.map(url => new URL(url).pathname.replace(/\/$/, '') || '/'));
  // The signed-in dashboard is an intentionally non-indexable client-side route.
  const nonIndexableAppRoutes = new Set(['/dashboard']);
  if (!urls.length || new Set(urls).size !== urls.length) errors.push('Sitemap is empty or contains duplicate URLs');
  const capture = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map(m => m[1]);
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.origin !== SITE_ORIGIN || parsed.search || parsed.hash || parsed.pathname.endsWith('.html')) {
      errors.push(`Noncanonical sitemap URL: ${url}`);
    }
    const slug = parsed.pathname.replace(/^\/+|\/+$/g, '');
    const filename = slug
      ? (fs.existsSync(path.join(distDir, `${slug}.html`))
          ? path.join(distDir, `${slug}.html`)
          : path.join(distDir, slug, 'index.html'))
      : path.join(distDir, 'index.html');
    if (!fs.existsSync(filename)) { errors.push(`Missing page: ${url}`); continue; }
    const html = fs.readFileSync(filename, 'utf8');
    // Lightweight editorial triage of prerendered HTML, not a Google ranking score.
    // Strip scripts/styles and tags so hidden metadata cannot inflate page word counts.
    const visibleText = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&(?:[a-z]+|#\d+|#x[0-9a-f]+);/gi, ' ')
      .replace(/\s+/g, ' ').trim();
    contentQuality.set(parsed.pathname.replace(/\/$/, '') || '/', {
      visibleWords: visibleText ? visibleText.split(' ').length : 0,
      faqQuestions: (html.match(/"@type"\s*:\s*"Question"/g) || []).length,
      howToSteps: (html.match(/"@type"\s*:\s*"HowToStep"/g) || []).length
    });
    const outgoing = new Set<string>();
    crawlGraph.set(parsed.pathname.replace(/\/$/, '') || '/', outgoing);
    const canonical = extractCanonicalHrefs(html);
    if (canonical.length !== 1 || canonical[0] !== url) errors.push(`Canonical mismatch: ${url}`);
    if (!parsed.pathname.startsWith('/games/') && (html.match(/<h1\b/gi) || []).length !== 1) errors.push(`Expected one H1: ${url}`);
    if (hasNoindexRobotsMeta(html)) errors.push(`Indexable sitemap page has noindex: ${url}`);
    if (!parsed.pathname.startsWith('/games/') && hasSkippedHeadingLevel(html)) errors.push(`Skipped heading level: ${url}`);
    for (const [name, values, seen] of [
      ['title', capture(html, /<title>([\s\S]*?)<\/title>/g), titles],
      ['description', extractNamedMetaContent(html, 'description'), descriptions],
    ] as const) {
      if (values.length !== 1 || !values[0]?.trim()) errors.push(`Missing/duplicate ${name}: ${url}`);
      else if (seen.has(values[0])) errors.push(`Repeated ${name}: ${url} and ${seen.get(values[0])}`);
      else seen.set(values[0], url);
    }
    if (!parsed.pathname.startsWith('/games/')) {
      const schemas = capture(html, /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g);
      if (!schemas.length) errors.push(`Missing JSON-LD: ${url}`);
      for (const schema of schemas) {
        try { JSON.parse(schema); } catch { errors.push(`Invalid JSON-LD: ${url}`); }
      }
    }
    const assets = capture(html, /<(?:script|link)[^>]+(?:src|href)="(\/assets\/[^"?#]+)[^"]*"/g);
    for (const asset of assets) if (!fs.existsSync(path.join(distDir, asset))) errors.push(`Missing asset ${asset}: ${url}`);
    for (const href of capture(html, /<a\b[^>]*href="([^"]+)"/g)) {
      try {
        const link = new URL(href, url);
        if (link.origin === SITE_ORIGIN && /\.html$/i.test(link.pathname) && !link.pathname.startsWith('/assets/')) {
          legacyHtmlInternalLinks.add(`${url} -> ${link.pathname}`);
        }
        if (link.origin === SITE_ORIGIN && link.pathname !== parsed.pathname) {
          const normalizedPath = link.pathname.replace(/\/$/, '') || '/';
          if (sitemapPaths.has(normalizedPath)) {
            incoming.add(normalizedPath);
            outgoing.add(normalizedPath);
          }
          else if (!isKnownToolRoute(normalizedPath) && !nonIndexableAppRoutes.has(normalizedPath) && !/\.[a-z0-9]+$/i.test(normalizedPath)) brokenInternalLinks.add(`${url} -> ${link.pathname}`);
        }
      } catch { errors.push(`Invalid link on ${url}: ${href}`); }
    }
  }
  for (const broken of brokenInternalLinks) errors.push(`Broken internal page link: ${broken}`);
  for (const legacy of legacyHtmlInternalLinks) errors.push(`Internal link uses legacy .html URL instead of clean canonical route: ${legacy}`);
  for (const tool of TOOLS_DATA) {
    const route = getToolCanonicalPath(tool);
    const indexable = isToolIndexed(route) || isToolIndexed(tool.id);
    const toolHtmlPath = path.join(distDir, tool.filename);
    if (!fs.existsSync(toolHtmlPath)) {
      errors.push(`Tool page missing from build output: ${tool.id}`);
    } else {
      const toolHtml = fs.readFileSync(toolHtmlPath, 'utf8');
      const hasNoindex = hasNoindexRobotsMeta(toolHtml);
      if (indexable && hasNoindex) errors.push(`Core indexed tool has noindex robots meta: ${tool.id}`);
      if (!indexable && !hasNoindex) errors.push(`Non-core tool missing noindex robots meta: ${tool.id}`);
    }
    if (indexable && !urls.includes(`${SITE_ORIGIN}${route}`)) errors.push(`Tool missing from sitemap: ${tool.id}`);
    if (!indexable && urls.includes(`${SITE_ORIGIN}${route}`)) errors.push(`Noindexed tool unexpectedly included in sitemap: ${tool.id}`);
    if (indexable && !incoming.has(route)) errors.push(`Core indexed tool has no crawlable incoming link: ${tool.id}`);
  }
  // Enforce crawlability: sitemap-only URLs are not enough for reliable discovery.
  // Preserve diagnostics for deep pages while failing builds for orphaned routes.
  const depth = new Map<string, number>([['/', 0]]);
  const queue = ['/'];
  for (let i = 0; i < queue.length; i++) {
    const source = queue[i];
    for (const target of crawlGraph.get(source) || []) {
      if (!depth.has(target)) {
        depth.set(target, depth.get(source)! + 1);
        queue.push(target);
      }
    }
  }
  const unreachable = [...sitemapPaths].filter(route => !depth.has(route));
  const deep = [...depth].filter(([, hops]) => hops > 3);
  console.log(`[Zubware SEO] Homepage crawl reachability: ${depth.size}/${sitemapPaths.size} sitemap routes; ${deep.length} deeper than 3 clicks.`);
  if (unreachable.length) errors.push(`Sitemap routes unreachable from homepage via HTML links: ${unreachable.join(', ')}`);
  if (deep.length) console.warn(`[Zubware SEO] Deep routes (first 30): ${deep.slice(0, 30).map(([route, hops]) => `${route} (${hops})`).join(', ')}`);
  // Guard against regressions in the seven legacy .html URLs flagged by Search Console.
  // These URLs should redirect in one hop to their clean, indexable canonical pages.
  const redirectsFile = path.join(distDir, '_redirects');
  if (!fs.existsSync(redirectsFile)) {
    errors.push('Missing Cloudflare Pages _redirects deployment artifact');
  } else {
    const redirectLines = fs.readFileSync(redirectsFile, 'utf8')
      .split(/\r?\n/)
      .map(line => line.trim().split(/\s+/))
      .filter(parts => parts.length === 3 && !parts[0].startsWith('#'));
    const legacySlugs = [
      'image-compressor', 'qr-generator', 'background-remover',
      'signature-maker', 'signature-resizer'
    ];
    for (const slug of legacySlugs) {
      const source = `/${slug}.html`;
      const target = `/${slug}`;
      const matching = redirectLines.filter(([from]) => from === source || from === '/:slug.html');
      if (!matching.some(([from, to, status]) =>
        status === '301' && (from === source ? to === target : to === '/:slug')
      )) errors.push(`Missing permanent legacy HTML redirect: ${source} -> ${target}`);
      if (!sitemapPaths.has(target)) errors.push(`Legacy redirect target missing from sitemap: ${target}`);
    }
  }
  // Keep a machine-readable crawl audit alongside the deployment artifacts.
  // It helps prioritize pages that Google has discovered but has not crawled.
  // This measures HTML link reachability, not actual Google indexing status.
  const crawlAudit = {
    generatedAt: new Date().toISOString(),
    sitemapUrlCount: sitemapPaths.size,
    reachableFromHomepage: depth.size,
    unreachable: unreachable.sort(),
    deeperThanThreeClicks: deep.map(([route, clicks]) => ({ route, clicks }))
      .sort((a, b) => b.clicks - a.clicks || a.route.localeCompare(b.route)),
    brokenInternalLinks: [...brokenInternalLinks].sort(),
    legacyHtmlInternalLinks: [...legacyHtmlInternalLinks].sort(),
    // Editorial review candidates only: low word count does not imply non-indexability.
    contentReviewCandidates: [...contentQuality].filter(([, q]) => q.visibleWords < 250)
      .map(([route, q]) => ({ route, ...q }))
      .sort((a, b) => a.visibleWords - b.visibleWords || a.route.localeCompare(b.route)),
    routes: [...sitemapPaths].sort().map(route => ({
      route,
      homepageClicks: depth.get(route) ?? null,
      outgoingInternalLinks: crawlGraph.get(route)?.size ?? 0,
      hasIncomingInternalLink: incoming.has(route)
    }))
  };
  fs.writeFileSync(path.join(distDir, 'seo-crawl-audit.json'), JSON.stringify(crawlAudit, null, 2) + '\n');
  console.log('[Zubware SEO] Wrote seo-crawl-audit.json with homepage depth and orphan diagnostics.');
  const robots = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
  if (!robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`)) errors.push('Robots sitemap declaration missing');
  if (errors.length) throw new Error(`SEO artifact validation failed:\n${[...new Set(errors)].join('\n')}`);
  console.log(`[Zubware SEO] Validated ${urls.length} canonical pages and ${TOOLS_DATA.length} linked tool routes.`);
}
