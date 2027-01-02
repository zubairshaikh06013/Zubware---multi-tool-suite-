# Photo Backup Verifier

Route: /photo-backup-verifier. Entirely read-only, local browser file selection. No new npm dependency.
 
## Evidence models
- All selected non-empty readable files use one whole-file SHA-256 computed by incremental 2 MiB reads (CryptoJS, already in repo).
- Exact same-path byte matches are reserved first, then renamed/moved matches. One backup file satisfies at most one source file. Exact-content shortage is distinct from absent exact hash, changed path, read failure, and empty source.
- JPEG/PNG/WebP visual evidence is optional, and separate from exact counts. Uses 16×16 RGB normalization, aspect ratio, sampled adjacent luminance comparisons, and mean RGB absolute difference. Flat images excluded. Strong heuristic: ≤6 of 64 pattern-bit differences and ≤8 average RGB difference; possible: ≤12 and ≤15. Aspect ratio log difference ≤0.065. These are heuristics, not probabilities. Only unused exact destinations considered; candidates are non-exclusive, maximum three. No crop/rotation/certified preservation/HEIC conversion guarantee.
- Browser could not open ≠ definite corruption. Read errors and empty files cannot establish exact backup evidence. Same damaged image can have exact SHA-256. Directory selection only sees exposed files. No network uploads, writes, cleanup or recovery.
- Limits: 500 files per side, 256 MiB per file, 4 GiB combined. Visual preprocessing only for supported extension and ≤32 MiB; decoded dimension guard ≤48MP occurs after image decode, so large images can still strain memory. Split batches by equivalent scope.
- CSV has actual file bytes/hashes/paths/status and candidate review notes; formula-leading cells are escaped. Reports contain private filenames, do not share casually.

## Reproducible test
Start Vite, then run `CHROME_PATH=/path/to/chrome PHOTO_TEST_URL=http://127.0.0.1:4284/photo-backup-verifier node scripts/testPhotoBackupBrowser.mjs`. Browser regression uses a 390px touch viewport, real native FileList upload, actual downloaded CSV, Node SHA-256 comparison, exact path priority, renamed, duplicate shortage, changed same path, sample visual pair, empty/damaged sample, mocked read failure, cancellation, file count cap, full export independent of filter, formula injection guard, and no file-bearing POSTs. Physical mobile and real customer photo libraries not tested.

The Chromium test sample contained 172,999 original bytes, 49,041 backup bytes; 2 exact of 5 originals, 3 no exact, 1 visual review, 3 read/decode flags (two damaged entries and one empty file); CSV 1,479 bytes. Actual screenshots and downloaded CSV are committed under public/resources/photo-backup-demo. Browser encoding can vary.

## Market evidence
PhotoZone Graphy and KitForma provide exact local comparison; local duplicate finders provide visual groups, but a source-to-backup workflow with conservative visual candidates is a useful narrower wedge. No claim of zero competition or measured search volume. Official Apple and Google cloud migration docs confirm exclusions, edited versions and duplicate handling, and Reddit reports missing photos after migration.
