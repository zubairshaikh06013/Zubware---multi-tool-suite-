# iMessage to PDF (local browser tool)
Route: /imessage-to-pdf

## Scope and privacy
- Reads an existing, authorized, decrypted Messages SQLite snapshot using pinned SQL.js WebAssembly (same-origin asset). No network upload of file or message contents, no direct connection to iPhone, no backup decryption, no recovery of deleted records, no separate WAL ingestion.
- Reads compatible message, chat and chat_message_join records; optional handle and group participants; detects attachment flags, relational joins and object placeholders. Attachments and rich formatting are not embedded. Missing message text is visibly marked.
- For modern archived text, strict recognition of two known native NSArchiver backing-string class layouts (immutable and mutable NSAttributedString/NSString). Read exact bounded UTF-8 lengths and check terminator; reject unknown patterns, never speculative string extraction. The class-prefix and public synthetic test fixtures were documented/generated on macOS in https://github.com/mgcrea/cupertino/blob/main/scripts/lib/typedstream.test.mjs.
- Dates use Apple 2001 UTC epoch; legacy seconds and modern nanoseconds supported. Date filters are inclusive UTC days. Search covers readable text and the recognized archive backing strings. Preview and export include sender IDs where stored, service, UTC dates, unsupported and attachment markers.
- A4 image-based 150 DPI transcript uses browser fonts; no selectable/searchable text or authenticated forensic record. Original file is not modified. Limits: 50 MB database, most recent 1,000 chats listed, 2,000 selected messages, 100,000 chars per message, 1,000,000 chars total, 200 rendered pages. Over-limit selections error rather than silently truncate.
- Built-in sample creates three entirely fictional chats in memory (12 records total); includes one archived-only known text, one undecodable record, multilingual example, and relational attachment marker.

## Verification
- TypeScript lint and full production build passed. SEO generated 317 tools and 187 canonical pages; route indexable, HTML includes how-to and 11 specific FAQs.
- `node --import tsx scripts/testImessageTypedstream.ts`: public actual NSArchiver plain, mutable, Unicode fixtures and synthetic multi-byte length, corrupt/truncated rejection.
- Local Chromium 390px browser test: `CHROME_PATH=/path/to/chrome IMESSAGE_TEST_URL=http://127.0.0.1:4281/imessage-to-pdf node scripts/testImessageBrowser.mjs`. Optional IMESSAGE_FIXTURE is an authorized synthetic SQLite snapshot containing the fixture records in the test. Tested sample, filters, group senders, attachment marks, actual local file load, mixed second/nanosecond times, invalid SQLite header and download size equality. Input sample produced A4 PDFs of 108,916 and 75,333 bytes on this run; independent four-record synthetic fixture produced 65,857 bytes. OCR verified readable sample text, dates and missing marker.
- Physical iPhone/Android and real customer database not tested; exact output byte counts vary with browser fonts and PDF metadata.
