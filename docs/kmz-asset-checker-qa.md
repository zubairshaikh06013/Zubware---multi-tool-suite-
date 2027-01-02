# KMZ Asset Checker QA
Scope: read-only browser package audit. Supported KML-relative references, description img/src and a/href, exact shared style IDs. Local ZIP headers and central directory checked; KML inflated within bounds and CRC checked. Non-KML asset payloads are NOT decoded, extracted, or CRC checked. No full KML schema or geometric validation, repair, map rendering, link reachability or remote fetch.
Source evidence: [Google KMZ documentation](https://developers.google.com/kml/documentation/kmzarchives), [OGC KML standard](https://www.ogc.org/standards/kml/), [Earth import limitations](https://developers.google.com/maps/documentation/earth/import-data).
Competition: JforF audits description images, Apify offers a wider completion-event-billed audit; free local viewers show/archive assets but typically do not report all supported missing path/style exceptions. No keyword volume or ranking guarantee.
## Reproduction
```
python scripts/createKmzAuditDemo.py /tmp/kmz-audit-fixtures
# In one terminal use vite dev server and installed chrome-headless-shell or valid Chrome binary.
./node_modules/.bin/vite --host 127.0.0.1 --port 4288
CHROME_PATH=/path/to/chrome-headless-shell node scripts/testKmzAuditBrowser.mjs
./node_modules/.bin/tsc --noEmit
```
Chromium 159.0.8154.112 headless 390×844 touch emulation: 5 ZIP entries; 2 KML documents; 1,281 input bytes; 1,297 expanded XML bytes; 5,220 exact JSON report bytes. 16 references: 4 Bundled, 2 Style found, 2 Missing, 1 Case mismatch, 1 External unchecked, 1 local/absolute path, 3 Unsupported, 1 Empty, 1 Style missing. Actual downloaded JSON byte count matches display. Search/filter, clear, native file input passed. Cross-document relative paths and style references passed. Reject malformed ZIP, traversal, duplicate entry, DTD/entity, CRC mismatch, inflated size cap and lied declared size; case collision, duplicate style ID, encoded separator and control character surfaced. No requests to hostile example.invalid URLs found, no local POST, no runtime errors.
Synthetic fixture contains invented map, no customer/private geographic data. Browser emulator, not real Android/iOS or Earth/QGIS playback. Screenshots and actual report in public/resources/kmz-checker-demo.
