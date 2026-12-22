# Legacy blog redirects

The Cloudflare Worker `zubware-legacy-blog-redirects` serves only `blog.zubware.com`. Its source is deployed separately from the main Pages build. A commit to this folder alone does not update the live Worker.

Run `node --test workers/legacy-blog/test.mjs` at the repository root. When adding a mapping, verify the destination is a current canonical page, update the test table, and check the original URL after deploying the Worker. Unmatched pages return HTTP 404 with a link to the guides.
