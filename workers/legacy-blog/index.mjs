// Exact matches only. Retired Blogger flags (e.g. ?m=1) are not part of the new canonical URLs.
const origin = 'https://www.zubware.com';
const moved = new Map(Object.entries({
  "/": "/blog",
  "/2026/11/photo-resize-20-kb-aur-50-kb-pixels-jpg.html": "/image-resizer",
  "/2026/11/signature-resize-1020-kb-pixels-jpg.html": "/signature-resizer",
  "/2026/11/age-calculator-on-cutoff-date-dob-se.html": "/blog/calculate-age-on-cutoff-date",
  "/sitemap.xml": "/sitemap.xml",
  "/sitemap-pages.xml": "/sitemap.xml",
  "/sitemap.xml)": "/sitemap.xml",
  "/blog.zubware.com/sitemap.xml": "/sitemap.xml"
}));

export default {
  fetch(request) {
    const { hostname, pathname } = new URL(request.url);
    if (hostname !== 'blog.zubware.com') return new Response(null, { status: 404 });
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    if (pathname === '/robots.txt') {
      return new Response(request.method === 'HEAD' ? null : 'User-agent: *\nAllow: /\n', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
    const path = moved.get(pathname.replace(/\/+$/, '') || '/');
    if (path) {
      return new Response(null, { status: 301, headers: {
        Location: origin + path,
        'Cache-Control': 'public, max-age=3600'
      } });
    }
    const message = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Guide not found | Zubware</title><main style="font:18px system-ui;max-width:36rem;margin:12vh auto;padding:1rem"><h1>Guide not found</h1><p>We could not match this old address to a current guide.</p><a href="https://www.zubware.com/blog">Browse Zubware guides</a></main></html>';
    return new Response(request.method === 'HEAD' ? null : message, { status: 404, headers: {
      'Content-Type': 'text/html; charset=utf-8'
    } });
  }
};
