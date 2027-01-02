# Video Metadata Remover — scope and test procedure

Page: `/video-metadata-remover`. Its input/output sizes use the existing Zubware decimal-byte formatter and report exact bytes. A same-length output is intentional: the selected ISO BMFF metadata boxes are replaced with valid, same-size `free` boxes whose payloads are zero-filled. This retains all sample offsets and every non-target byte, including media data and technical playback structures. There is no codec transcoding, no upload, and no change to the original file.

## What this version recognizes

- Standalone MP4, MOV and M4V with a video track and media data, including complete fragmented MP4 with initialization and media data in one file.
- Apple/QuickTime and MP4 `meta` boxes with recognized descriptive handlers `mdir` or `mdta` and item lists, limited direct descriptive user-data atoms, known XMP UUID and `XMP_`.
- Standard top-level C2PA content-provenance UUID. Preserved by default, opt-in only with an authorization checkbox and provenance acknowledgement. Recognition of the UUID does not validate a C2PA manifest. Changing other bytes may invalidate retained signatures. Credential soft bindings may rediscover external information. No hidden watermark or AI label claims.

The implementation does not blindly remove all user data: user-data playback controls and chapter lists, unknown UUIDs, unknown metadata containers, timed metadata tracks, technical dates, codec side data, existing padding and arbitrary vendor atoms are retained. It does not support WebM/MKV, standalone fragmented segments lacking movie metadata, reference movies, encrypted media validation, compressed QuickTime headers, or every vendor variant. It fails on invalid lengths and unexpected overlaps. The 2 GiB input cap is a file size limit rather than a verified mobile memory guarantee; metadata targets also have conservative per-box and total memory caps. The tool scans small headers and zero-verifies replacement payloads, reports exact recognized paths/ranges, verifies selected categories are absent in the scanned locations, and checks unchanged file size, video track count and media-range boundaries. It is not a forensic absence guarantee.

Technical references:
- Apple QuickTime developer documentation: https://developer.apple.com/documentation/quicktime-file-format/user_data_atoms
- QuickTime metadata atoms: https://developer.apple.com/documentation/quicktime-file-format/metadata_atoms_and_types
- C2PA BMFF standard box: https://spec.c2pa.org/specifications/specifications/2.5/specs/ContentCredentials.html
- C2PA provenance and externally rediscoverable credentials: https://c2pa.org/faqs/

Search metadata targets genuine user phrasing around removing video metadata online, removing MP4 GPS/tags and XMP, Android/Mac browser use, and C2PA content credentials. No keyword volume or ranking promises.

## Reproducible checks

`node --import tsx scripts/testVideoMetadata.ts` (FFmpeg and FFprobe installed).

- Built-in synthetic silent H.264 sample created with FFmpeg testsrc2 (no personal data): 19,909 bytes input/output, title/comment/location removed, 2 recognized boxes replaced.
- Synthetic MOV containing video and silent AAC audio: 26,504 → 26,504 bytes; 4 recognized boxes replaced.
- Complete fragmented MP4 with video and silent AAC audio, multiple fragment/media boxes: 26,639 → 26,639 bytes; 1 recognized box replaced.
- FFprobe packet SHA-256, stream index, timing and sizes match exactly for all three files. Every byte outside replaced metadata ranges is identical. FFprobe confirms the cleaned descriptive fields are absent.
- Synthetic standard C2PA UUID and XMP UUID boxes (not signed credentials) test preservation by default, explicit removal, extended-size handling, zero payload and unknown UUID preservation. A malformed input, truncated atom and aborted operation are rejected.
- A 256 MiB sparse padding fixture exercises bounded header scan and same-size copy, not a real large-video export or phone-memory benchmark.

Browser entry point: `CHROME_PATH=/path/to/chrome-headless-shell VIDEO_METADATA_URL=http://127.0.0.1:4177/video-metadata-remover node scripts/testVideoMetadataBrowser.mjs` after starting the app. Test uses the synthetic sample and an actual file picker input, 390px viewport, authorization and download check; no physical phone guarantee.

Browser QA (2027-01-02): local Vite route at 390×844 Chromium emulated mobile viewport passed sample load, authorization gate, result scan (2→0 recognized boxes), preview duration (1 s), exact 19,909-byte saved download, FFprobe tag checks, actual sample file-input selection, no horizontal overflow, no page errors and no POST requests in this local test. Physical Android/iOS and remote production routing are not tested here.

## 2027-01-02 recheck and content upgrade

- Live production Chrome sample: recognized boxes 2 → 0, changed box ranges 243 bytes (208-byte `moov/udta/meta`, 35-byte `moov/udta/loci`), displayed 19.91 KB and actual downloaded file 19,909 bytes. FFprobe confirmed original title, comment, location and encoder metadata tags were absent in the downloaded output; technical format-brand tags remained. All 12 encoded packet SHA-256/timing/size records matched. First decoded RGB frame matched byte-for-byte (SHA-256 in the published synthetic report). The sample has no audio.
- `VideoMetadataGuide` reuses the same shared React component in interactive and crawlable generated HTML. The actual sample frame is shown in both illustrative panels because the decoded frame matched. The site publishes the synthetic input file, measured JSON (source/result FFprobe tags, byte ranges, packet hashes and first-frame hash), practical privacy use cases, provenance consequences and technical reference links. No private video or test credentials are published.
- Repaired rejection of malformed containers with only empty media payload or a fake video handler outside an actual movie track, and extended the global header-read work budget to nested descriptive metadata children.
- Expanded local browser test on 390×844 Chromium: held sample fetch cancellation and reset; native picker and normal download; cleaned no-target file; malformed file; synthetic credential identifier warning, authorization and acknowledgment gate; default credential preservation and explicit opt-in removal with unknown UUID left untouched; complete fragmented MP4 containing silent audio with exact byte-size and packet-hash download comparison. The interactive illustrated guide was visible, and no horizontal overflow, page errors or POST requests were observed. This is not a real physical Android or iOS test.
