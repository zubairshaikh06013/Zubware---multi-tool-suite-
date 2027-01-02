# Zubware researched niche tool replacement program

Started 2027-01-02, India time. Target: 29 genuinely useful new tools in place of 29 recently noindexed low-value tools; these older routes remain accessible and noindex. Maximum five new canonical tool URLs launched/requested per day; never publish merely to fill the quota. A request accepted by Google is not actual indexing or ranking.

## Release ledger

| Date (IST) | Tool | Canonical URL | Production deployment | Search Console request |
| --- | --- | --- | --- | --- |
| 2027-01-02 | XFA PDF Viewer | /xfa-pdf-viewer | Verified | Accepted |
| 2027-01-02 | iMessage to PDF | /imessage-to-pdf | Verified | Accepted |
| 2027-01-02 | Video Metadata Remover | /video-metadata-remover | Verified | Accepted |
| 2027-01-02 | Photo Backup Verifier | /photo-backup-verifier | Verified | Accepted |
| 2027-01-02 | KMZ Asset Checker | /kmz-asset-checker | Local QA passed; production pending | Pending |

Status after fourth launch: 4/29. All four are live and Google accepted each indexing request; actual indexing remains pending. All four were verified before launch; see individual tool documentation. Search volume and keyword difficulty are not available from paid data sources and must not be invented.

## Research gates

- Real recurring user problem across platforms that requires a tool, not just an informational answer or a temporary vendor bug.
- Search actual query and competitor products, record direct alternatives and differentiating workflow; use real measured demand metrics when available. A general web-search snapshot is not an exact Google top-ten audit.
- Confirm no overlapping existing Zubware route. Prefer local processing and clear limitations.
- Test normal, malformed, edge, mobile, input and download bytes; verify build and type checks, SEO canonical/sitemap/internal links, no regressions.
- Publish original examples and truthful FAQs only. Submit only production-verified canonical URLs until daily quota; record accepted/pending separately. Never repeat accepted requests.

## Jan 2 screening

**Rejected:** SRT validator, generic CSV diff, ZIP integrity checker, PDF page-size checker, font embedding checker, MP4 faststart inspector, manual duplex PDF reorderer, and scanned-PDF missing-page checker. Multiple current browser-native direct competitors already supply their core jobs. Example: https://clipzeal.com/scan-checker includes local OCR, missing/repeated pages and scan-quality warnings. 

**PDF page-label discrepancy audit:** confirmed real issue (https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF17.html; https://pdfa.org/pdf-ux-page-labels/; https://community.adobe.com/questions-12/page-number-doesn-t-go-to-entered-page-number-1504450). Rejected after deeper review: https://docforensic.com/page-label-editor already detects printed folios, proposes ranges and flags discrepancies; https://toolv.com/en/app/edit-pdf-page-labels suggests matching labels from extracted text. Other editors and inventory tools also exist. No meaningful advantage yet, no release.

**Photo transfer/backup verifier:** continue evaluating exact SHA-256 matching plus visually similar transformed-copy review in source-to-backup comparison. Real user problem: https://www.reddit.com/r/iphone/comments/1uoa19v and https://www.reddit.com/r/Pixel6aUsers/comments/1vykvq3. Existing https://photozonegraphy.com/tools/photo-backup-verifier and https://sturdybits.com/compare-folders/ support moved or renamed byte-identical files; generic duplicate finders handle visual similarity. Proposed gap is combining exact multiplicity-aware verification and a separate, manual-review transformed-copy queue. Similarity never certifies byte completeness. Local mobile QA passed: 2 exact of 5 originals, 1 separate visual review candidate, 3 read/decode flags; report 1,479 bytes matched downloaded size. See docs/photo-backup-verifier.md. Production deployed 2027-01-02, exact live 1,479-byte report download verified; GSC accepted indexing request. Sitemap 188 to 189, no removals.

Additional rejects (2027-01-02):
- Bank statement PDF to OFX/QBO: https://reconcilelocal.com/ and https://convertfin.com/bank-statement-to-qbo cover local or tailored bank statement conversions, reconciliation and export. Generic bank converter not selected.
- AI chat archive explorer: https://bytescope.dev/en/chat-export-viewer/ already handles archive ZIP, branch switching, included attachments and bulk export; official export format may change. Not selected.
- Office file link inspector: https://fileza.ai/office-external-link-report and https://sheetlocal.com/tools/external-link-finder have local analysis and linked-cell maps; https://preflance.com/ covers presentation portability/hidden data. Not selected.
- ZIP filename encoding fixer, calendar ICS comparison, EPUB package validation, spreadsheet CSV leading-zero/injection check, subtitle sync and live photo pairing also have established browser solutions. No second release unless a genuinely underserved, testable workflow is validated.

**KMZ Asset Checker (fifth candidate):** cross-platform GIS file portability (KML/KMZ) has documented missing icon/image/overlay and relative/absolute reference problems. See official KMZ spec https://developers.google.com/kml/documentation/kmzarchives and actual https://support.google.com/earth/thread/279502429/local-images-attached-to-place-marks-are-not-showing-up-in-google-earth-pro-when-shared?hl=en and https://gis.stackexchange.com/questions/365579/showing-images-linked-with-corresponding-kmz-in-qgis. Generic viewers often omit images or network links; existing JforF https://tools.jforf.pro/en/tools/kmz-image-handoff-check/ focuses on description images, paid Apify https://apify.com/kirin_mastering/kmz-local-asset-audit audits icons/overlays and style IDs. Free, local, bounded check across supported links and archive inventory with explicit unsupported/external statuses is a narrower feature gap, not proof of zero competition or measured volume. No promise to fix viewer-specific rendering limitations or fetch external URLs. Local 390px browser test: 1,281-byte archive; 1,297-byte expanded KML; 16 findings (6 found, 6 attention, 4 unchecked); 5,220-byte JSON report matched the downloaded bytes. Unsafe ZIP / XML rejected; no untrusted external image or script fetched. Production and indexing confirmation pending at commit creation.

**Jan 2 user-requested extra: Poshan Calculator** (not a quota-driven research pick). Competitors already exist, e.g. https://poshantrackers.com/poshan-calculator/ and https://poshancalculator.com/. The user explicitly requested this specific tool following a video. Differentiation: actual daily WHO Child Growth Standards reference data, weight-for-length/height rather than raw BMI for wasting, measurement date/position correction, plausibility screening, oedema and unknown-status handling, no data entry submission to government, privacy-conscious local calculation. Educational screening only, not clinically validated; no claims of guaranteed SEO traffic or revenue. Source reference https://github.com/WorldHealthOrganization/anthro/tree/b776d8a12b1c97369c748b561159fd2ec4f4db58/data-raw/growthstandards (unmodified reference tables with licence). Today five manual indexing requests already accepted; defer this URL to tomorrow's quota, count it toward the 29 replacement total if deployed, and do not submit a sixth manual request today. KMZ production result: prior live checks passed and fifth request accepted Jan 2.
