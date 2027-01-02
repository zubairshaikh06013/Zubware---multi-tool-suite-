# Zubware researched niche tool replacement program

Started 2027-01-02, India time. Target: 29 genuinely useful new tools in place of 29 recently noindexed low-value tools; these older routes remain accessible and noindex. Maximum five new canonical tool URLs launched/requested per day; never publish merely to fill the quota. A request accepted by Google is not actual indexing or ranking.

## Release ledger

| Date (IST) | Tool | Canonical URL | Production deployment | Search Console request |
| --- | --- | --- | --- | --- |
| 2027-01-02 | XFA PDF Viewer | /xfa-pdf-viewer | Verified | Accepted |
| 2027-01-02 | iMessage to PDF | /imessage-to-pdf | Verified | Accepted |
| 2027-01-02 | Video Metadata Remover | /video-metadata-remover | Verified | Accepted |

| 2027-01-02 | Photo Backup Verifier | /photo-backup-verifier | Local mobile QA passed; production pending | Pending |

Initial status 3/29; fourth candidate staged for release. Production and GSC confirmation are recorded in the Activity after release. All three were verified before launch; see individual tool documentation. Search volume and keyword difficulty are not available from paid data sources and must not be invented.

## Research gates

- Real recurring user problem across platforms that requires a tool, not just an informational answer or a temporary vendor bug.
- Search actual query and competitor products, record direct alternatives and differentiating workflow; use real measured demand metrics when available. A general web-search snapshot is not an exact Google top-ten audit.
- Confirm no overlapping existing Zubware route. Prefer local processing and clear limitations.
- Test normal, malformed, edge, mobile, input and download bytes; verify build and type checks, SEO canonical/sitemap/internal links, no regressions.
- Publish original examples and truthful FAQs only. Submit only production-verified canonical URLs until daily quota; record accepted/pending separately. Never repeat accepted requests.

## Jan 2 screening

**Rejected:** SRT validator, generic CSV diff, ZIP integrity checker, PDF page-size checker, font embedding checker, MP4 faststart inspector, manual duplex PDF reorderer, and scanned-PDF missing-page checker. Multiple current browser-native direct competitors already supply their core jobs. Example: https://clipzeal.com/scan-checker includes local OCR, missing/repeated pages and scan-quality warnings. 

**PDF page-label discrepancy audit:** confirmed real issue (https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF17.html; https://pdfa.org/pdf-ux-page-labels/; https://community.adobe.com/questions-12/page-number-doesn-t-go-to-entered-page-number-1504450). Rejected after deeper review: https://docforensic.com/page-label-editor already detects printed folios, proposes ranges and flags discrepancies; https://toolv.com/en/app/edit-pdf-page-labels suggests matching labels from extracted text. Other editors and inventory tools also exist. No meaningful advantage yet, no release.

**Photo transfer/backup verifier:** continue evaluating exact SHA-256 matching plus visually similar transformed-copy review in source-to-backup comparison. Real user problem: https://www.reddit.com/r/iphone/comments/1uoa19v and https://www.reddit.com/r/Pixel6aUsers/comments/1vykvq3. Existing https://photozonegraphy.com/tools/photo-backup-verifier and https://sturdybits.com/compare-folders/ support moved or renamed byte-identical files; generic duplicate finders handle visual similarity. Proposed gap is combining exact multiplicity-aware verification and a separate, manual-review transformed-copy queue. Similarity never certifies byte completeness. Local mobile QA passed: 2 exact of 5 originals, 1 separate visual review candidate, 3 read/decode flags; report 1,479 bytes matched downloaded size. See docs/photo-backup-verifier.md. Production and request pending at commit creation.

Additional rejects (2027-01-02):
- Bank statement PDF to OFX/QBO: https://reconcilelocal.com/ and https://convertfin.com/bank-statement-to-qbo cover local or tailored bank statement conversions, reconciliation and export. Generic bank converter not selected.
- AI chat archive explorer: https://bytescope.dev/en/chat-export-viewer/ already handles archive ZIP, branch switching, included attachments and bulk export; official export format may change. Not selected.
- Office file link inspector: https://fileza.ai/office-external-link-report and https://sheetlocal.com/tools/external-link-finder have local analysis and linked-cell maps; https://preflance.com/ covers presentation portability/hidden data. Not selected.
- ZIP filename encoding fixer, calendar ICS comparison, EPUB package validation, spreadsheet CSV leading-zero/injection check, subtitle sync and live photo pairing also have established browser solutions. No second release unless a genuinely underserved, testable workflow is validated.
