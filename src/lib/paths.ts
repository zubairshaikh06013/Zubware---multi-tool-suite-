export const BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

export const BASE_PATH = BASE_URL === '/' ? '' : BASE_URL.replace(/\/$/, '');

/**
 * Returns a full clean href suitable for <a> tags.
 * Example: getLinkUrl('/image-compressor.html') => '/image-compressor'
 * Example: getLinkUrl('/about.html') => '/about'
 */
export function getLinkUrl(path?: string): string {
  if (!path || path === '/' || path === '/index.html') {
    return BASE_URL;
  }
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('mailto:')) {
    // If it's an internal absolute URL to zubware.com, strip trailing .html from web pages
    return path.replace(/(https?:\/\/(?:www\.)?zubware\.com\/[a-zA-Z0-9_-]+)\.html(\?.*)?$/g, '$1$2');
  }
  let cleanPath = path.startsWith('/') ? path : '/' + path;
  // Clean trailing .html from web routes (keep index.html as root, don't strip static assets)
  if (cleanPath.endsWith('.html') && cleanPath !== '/index.html' && cleanPath !== '/404.html') {
    cleanPath = cleanPath.slice(0, -5);
  }
  if (BASE_PATH && cleanPath.toLowerCase().startsWith(BASE_PATH.toLowerCase())) {
    return cleanPath;
  }
  return `${BASE_PATH}${cleanPath}`;
}

/**
 * Normalizes a full browser pathname into an internal route path.
 */
export function normalizePath(pathname?: string): string {
  if (!pathname) return '/';
  let p = pathname;
  if (BASE_PATH && p.toLowerCase().startsWith(BASE_PATH.toLowerCase())) {
    p = p.slice(BASE_PATH.length);
  }
  if (!p.startsWith('/')) {
    p = '/' + p;
  }
  // Strip trailing .html from route matching (except index.html)
  if (p.endsWith('.html') && p !== '/index.html' && p !== '/404.html') {
    p = p.slice(0, -5);
  }
  return p === '' ? '/' : p;
}

/**
 * Single source of truth for tool canonical paths.
 * Guarantees that tools with ID/slug mismatches (such as 'image-color-picker' -> '/color-picker')
 * always resolve to their correct, clean public canonical route without extensions.
 */
export function getToolCanonicalPath(toolOrId: { id?: string; filename?: string; path?: string } | string | null | undefined): string {
  if (!toolOrId) return '/';

  // If a string was provided (e.g. tool ID or path)
  if (typeof toolOrId === 'string') {
    const raw = toolOrId.trim().replace(/^\//, '').replace(/\.html$/, '');
    if (raw === 'watermark-image') return '/image-watermark';
    if (raw === 'image-color-picker') return '/color-picker';
    if (raw === 'photo-and-signature-joiner') return '/photo-signature-joiner';
    if (raw === 'qr-code-generator') return '/qr-generator';
    if (raw === 'stopwatch') return '/online-stopwatch';
    if (raw === 'timezone-converter') return '/time-zone-converter';
    return `/${raw}`;
  }

  // Known tool ID overrides
  if (toolOrId.id === 'image-color-picker') {
    return '/color-picker';
  }
  if (toolOrId.id === 'photo-and-signature-joiner') {
    return '/photo-signature-joiner';
  }
  if (toolOrId.id === 'qr-code-generator') {
    return '/qr-generator';
  }

  // Derive from filename if present (e.g. 'color-picker.html' -> '/color-picker')
  if (toolOrId.filename && toolOrId.filename !== 'index.html') {
    const cleanFromFilename = toolOrId.filename.replace(/^\//, '').replace(/\.html$/, '');
    if (cleanFromFilename) return `/${cleanFromFilename}`;
  }

  // Derive from path if present (e.g. '/color-picker.html' -> '/color-picker')
  if (toolOrId.path && toolOrId.path !== '/' && toolOrId.path !== '/index.html') {
    const cleanFromPath = toolOrId.path.replace(/^\//, '').replace(/\.html$/, '');
    if (cleanFromPath) return `/${cleanFromPath}`;
  }

  // Fallback to id
  if (toolOrId.id) {
    if (toolOrId.id === 'image-color-picker') return '/color-picker';
    const cleanFromId = toolOrId.id.replace(/^\//, '').replace(/\.html$/, '');
    return `/${cleanFromId}`;
  }

  return '/';
}

/**
 * Returns the full canonical absolute URL for a tool.
 * Example: getToolCanonicalUrl('image-color-picker') => 'https://www.zubware.com/color-picker'
 */
export function getToolCanonicalUrl(toolOrId: { id?: string; filename?: string; path?: string } | string | null | undefined): string {
  const path = getToolCanonicalPath(toolOrId);
  return `https://www.zubware.com${path}`;
}

export const NETWORK_DEPENDENT_TOOL_IDS = new Set([
  'api-request-builder',
  'website-downloader',
  'http-header-viewer'
]);

/**
 * Returns intent-focused, search-optimized How-To headings for priority tools.
 */
export function getToolHowToHeading(tool: { id: string; title: string; navTitle?: string }): string {
  if (tool.id === 'wedding-invitation-maker' && !/[\u0900-\u097f]/.test(tool.title)) return 'How to create your wedding invitation';
  const specificHeadings: Record<string, string> = {
    'wedding-invitation-maker': 'शादी का invitation card कैसे बनाएं?',
    'marriage-biodata-maker': 'शादी का बायोडाटा कैसे बनाएं?',
    'poshan-calculator': 'How to use the Poshan Calculator for child growth monitoring',
    'kmz-asset-checker': 'How to check a KMZ map for missing images and assets before sharing',
    'photo-backup-verifier': 'How to compare original and backup photos after a transfer',
    'imessage-to-pdf': 'How to export an iMessage conversation to PDF from chat.db',
    'xfa-pdf-viewer': 'How to convert an XFA PDF to a normal PDF online',
    'pdf-merge': 'How to Merge Multiple PDF Files Into One',
    'pdf-split': 'How to Split a PDF Into Separate Pages',
    'image-to-pdf': 'How to Convert and Combine Images into a Single PDF',
    'pdf-to-images': 'How to Convert PDF Pages into High-Resolution PNG & JPG Images',
    'delete-pdf-pages': 'How to Delete and Remove Specific Pages from a PDF',
    'extract-pdf-pages': 'How to Extract and Save Selected Pages from a PDF',
    'protect-pdf': 'How to Encrypt and Password-Protect a PDF Document',
    'unlock-pdf': 'How to Unlock and Remove Passwords from a PDF File',
    'pdf-size-adjuster': 'How to Adjust PDF File Size to an Exact Target KB or MB',
    'pdf-to-jpg': 'How to Convert PDF Pages into High-Quality JPG Images',
    'edit-pdf': 'How to Add Text, Draw, and Annotate a PDF Online',
    'pdf-to-word': 'How to Convert PDF Documents into Editable Word (.DOCX) Files',
    'word-to-pdf': 'How to Convert Word (.DOCX) Documents into Vector PDF Files',
    'pdf-to-text': 'How to Extract Plain Text and Scanned OCR from a PDF',
    'pdf-to-excel': 'How to Extract PDF Tables into Excel (.XLSX) and CSV Spreadsheets',
    'pdf-signature': 'How to Electronically Sign and Place Signatures on a PDF',
    'pdf-compressor': 'How to Compress and Reduce PDF File Size Online',
    'image-compressor': 'How to Compress Images to 20KB, 50KB, 100KB or 200KB',
    'image-converter': 'How to Convert Images to JPG, PNG, WebP, BMP or ICO',
    'image-resizer': 'How to Resize Photos by Pixels or Percentage Online',
    'crop-image': 'How to Crop and Trim Photos to Custom Aspect Ratios',
    'image-watermark': 'How to Add Text and Logo Watermarks to Photos Online',
    'exif-remover': 'How to Strip EXIF Metadata and GPS Location from Photos',
    'favicon-generator': 'How to Generate a Favicon Package and HTML Head Code',
    'gif-maker': 'How to Create Animated GIFs from Photos in Your Browser',
    'batch-image-converter': 'How to Batch Convert Multiple Images to WebP, JPG, or PNG',
    'heic-to-jpg': 'How to Convert iPhone HEIC Photos to High-Quality JPG',
    'passport-photo-maker': 'How to Create Biometric Passport and Visa Photos Online',
    'signature-maker': 'How to Create a Digital Signature by Drawing, Typing, or Scanning',
    'handwriting-to-text': 'How to Convert Handwritten Notes to Digital Text with OCR',
    'image-to-text': 'How to Extract Text from Photos and Scans with Multi-Language OCR',
    'ats-resume-checker': 'How to Check if Your Resume Is ATS-Friendly',
    'json-validator': 'How to Validate JSON and Fix Syntax Errors',
    'uuid-generator': 'How to Generate Bulk UUID v4 and v1 Identifiers',
    'hash-generator': 'How to Generate MD5, SHA-256 and SHA-512 Hashes Online',
    'jwt-decoder': 'How to Decode and Inspect JSON Web Tokens (JWT) Online',
    'unix-timestamp-converter': 'How to Convert Unix Timestamps to Human-Readable Dates',
    'regex-tester': 'How to Test and Debug Regular Expressions Online',
    'json-formatter': 'How to Format, Beautify, and Validate JSON Online',
    'json-to-csv': 'How to Convert JSON Data to CSV Online',
    'csv-to-json': 'How to Convert CSV Spreadsheets to JSON Online',
    'csv-viewer': 'How to View and Search CSV Files in Your Browser',
    'base64-encoder-decoder': 'How to Encode and Decode Base64 Strings Online',
    'url-encoder-decoder': 'How to Encode and Decode URLs and URI Components',
    'sql-formatter': 'How to Format and Beautify SQL Queries Online',
    'cron-expression-generator': 'How to Build and Explain Cron Schedule Expressions',
    'qr-generator': 'How to Create a QR Code Online',
    'image-color-picker': 'How to Sample HEX and RGB Colors From an Image',
    'image-splitter-merger': 'How to Split or Combine Images in Your Browser',
    'resume-builder': 'How to Build a Professional Resume Online',
    'subtitle-generator': 'How to Create, Sync, and Export Video Subtitles (.SRT & .VTT)',
    'video-aspect-ratio': 'How to Convert Video Aspect Ratios for Reels, Shorts & YouTube',
    'video-metadata-remover': 'How to Remove Video Metadata From MP4 or MOV Locally',
    'video-compressor': 'How to Compress and Reduce Video File Size Online',
    'video-trimmer': 'How to Trim, Cut, and Split Video Clips in Your Browser',
    'gst-invoice-generator': 'How to Create, Save and Download a GST Invoice',
    'omr-sheet-generator': 'How to Generate and Print Custom OMR Answer Sheets & Keys',
    'barcode-generator': 'How to Generate High-Resolution 1D Barcodes in SVG and PNG',
    'loan-eligibility-calculator': 'How to Calculate Your Maximum Loan Eligibility and Borrowing Power',
    'down-payment-calculator': 'How to Calculate Your Home Down Payment and Savings Target',
    'us-income-tax-calculator': 'How to Calculate Federal & State Income Taxes and Paycheck Take-Home Pay',
    'personal-loan-calculator': 'How to Calculate Personal Loan EMI, APR, and Amortization',
    'sale-price-calculator': 'How to Calculate Sale Prices with Stacked Discounts and Sales Tax',
    'learning-licence-mock-test': 'How to Practice for the Driving Learning Licence Exam Online',
    'signature-resizer': 'How to Resize and Compress a Signature Image for Online Forms',
    'photo-signature-joiner': 'How to Combine Photo and Signature Into a Single Image for Online Applications',
    'age-calculator': 'How to Calculate Your Exact Age by Date of Birth',
    'college-gpa-calculator': 'How to Calculate Your College Semester & Cumulative GPA',
    'background-remover': 'How to Remove Background from Images with AI Online',
    'discount-calculator': 'How to Calculate Discounted Sale Prices and Savings',
    'cgpa-calculator': 'How to Convert 10-Point CGPA to Percentage Online',
    'notice-period-calculator': 'How to Calculate Your Last Working Day and Notice Period',
    'salary-hike-calculator': 'How to Calculate Salary Hike Percentage and New CTC',
    'exam-score-calculator': 'How to Calculate Competitive Exam Marks with Negative Marking',
    'qr-business-card-generator': 'How to Create a Contact vCard QR Business Card',
    'contrast-checker': 'How to Check WCAG Color Contrast Ratios for Web Accessibility',
    'unit-converter': 'How to Convert Units Across Metric and Imperial Measurement Systems',
    'percentage-calculator': 'How to Calculate Percentages, Percentage Increase & Decrease, and Differences',
    'emi-calculator': 'How to Calculate Loan EMI, Total Interest, and Prepayment Savings',
    'currency-calculator': 'How to Calculate Currency Conversions and Foreign Exchange Rates',
    'loan-calculator': 'How to Calculate Mortgage & Loan Amortization Schedules',
    'roi-calculator': 'How to Calculate Return on Investment (ROI), Profit Margins, and Markup',
    'compound-interest-calculator': 'How to Calculate Compound Interest Growth and Annualized CAGR',
    'countdown-calculator': 'How to Calculate Exact Days, Hours, and Time Remaining to an Event',
    'online-stopwatch': 'How to Time Splits and Record Laps with Millisecond Precision',
    'countdown-timer': 'How to Set a Countdown Timer with Custom Alarm Chimes and Notifications',
    'online-clock': 'How to Check Current Local Time and Synchronized World Clocks',
    'time-zone-converter': 'How to Convert Time Zones and Plan International Meetings',
    'cement-calculator': 'How to Calculate Concrete Volume, Cement Bags, Sand, and Gravel Quantities',
    'random-letter-generator': 'How to Pick Random Alphabet Letters with Custom Case and Filters',
    'qr-code-safety-checker': 'How to Scan and Inspect QR Codes for Malicious Links and Quishing Threats',
    'typing-speed-test': 'How to Measure Words Per Minute (WPM) and Keystroke Accuracy Online',
    'file-checksum-verifier': 'How to Calculate and Verify File Checksums (SHA-256, SHA-512, SHA-1, MD5)',
    'passphrase-generator': 'How to Generate Cryptographically Secure Diceware Passphrases',
    'password-strength-checker': 'How to Test Password Strength, Shannon Entropy, and Brute-Force Crack Time',
    'text-encrypt-decrypt': 'How to Encrypt and Decrypt Confidential Text with AES Symmetric Keys',
    'scientific-calculator': 'How to Use the Scientific Calculator for Advanced Mathematics',
  };

  return specificHeadings[tool.id] || `How to Use ${tool.navTitle || tool.title}`;
}

/**
 * Returns a high-quality, intent-answering first paragraph for tool pages.
 */
export function getToolIntroParagraph(tool: { id: string; title: string; navTitle?: string; description: string; category: string }): string {
  if (tool.id === 'wedding-invitation-maker' && !/[\u0900-\u097f]/.test(tool.title)) return tool.description + ' Personalise the colours, typography and opening animation, or upload your own design. Add Urdu alongside English or Hindi using separate right-to-left fields. Local downloads stay on your device; publishing explicitly saves a shareable invitation online.';
  const isNetwork = NETWORK_DEPENDENT_TOOL_IDS.has(tool.id);

  const priorityIntros: Record<string, string> = {
    'poshan-calculator': 'This independent Poshan Calculator helps parents and Anganwadi workers understand measured child growth from birth to under 5. Enter birth and measurement dates, length or height, weight and the WHO reference sex. See height-for-age, weight-for-age and weight-for-length/height z-scores; learn what each means in English and Hindi. No account or government record submission. The calculator is educational, not the official Poshan Tracker or a medical diagnosis.',
    'kmz-asset-checker': 'Check a local KMZ ZIP archive for exact KML-relative references to bundled images, icons, overlays and other supported assets, missing paths, case mismatches, empty files and shared style IDs. No fetching, rendering or rewriting. Export a JSON evidence report.',
    'photo-backup-verifier': 'Compare two local selections of original and backup files by full SHA-256 digest, find missing exact copies and review visual candidates for selected resized or recompressed images. No uploads, recovery or deletion.',
    'imessage-to-pdf': 'Zubware converts selected iMessage and SMS records from an extracted Apple Messages chat.db SQLite database into a printable PDF. Open an authorized database copy from your Mac on any supported desktop browser, choose a conversation, filter by date or readable message text, and generate an A4 transcript with UTC timestamps. SQL.js runs entirely inside the browser. Plain text and two known archived NSAttributedString backing-string layouts are supported; images, rich formatting, reactions, unsupported archived records, live iPhone connections and encrypted backups are not. A marker identifies missing text or attachments instead of inventing content. The PDF is image-based rather than searchable. Review the preview and preserve your original database.',
    'xfa-pdf-viewer': 'Zubware’s free XFA PDF viewer and converter helps you read dynamic PDF forms that open with a “Please wait…” message instead of their contents. This often happens when a PDF viewer cannot interpret the XML Forms Architecture (XFA) used by Adobe LiveCycle forms. Download the original file, select it here and review the rendered pages before saving a normal, image-based PDF for reading or printing. Your PDF and any known open password stay on your device. Not every XFA form is supported; this tool cannot execute form scripts or preserve editable fields or valid digital signatures. Keep the original for official use.',
    'gemini-watermark-remover': "Zubware's free Gemini watermark remover is designed for the visible four-point sparkle on authorized Gemini-generated images and videos. Select Image to process JPG, PNG or WebP photos and download a full-resolution PNG, or switch to Video to preview a supported corner star and export MP4. The tool checks known star patterns automatically and offers a manual target if no confident match is found. For best results, use the original downloaded file rather than a screenshot or recompressed copy. Image and video processing take place on your device, and the result panel shows input and output sizes. Longer, higher-resolution videos can take more time; the video export is re-encoded and hidden SynthID preservation cannot be verified.",
    'youtube-title-generator': 'Zubware YouTube Title Generator creates six editable title drafts from your topic, category and formula style. It uses local templates, not live trend data or an AI model. Compare the drafts, check their character counts, and rewrite any numbers, claims or testing periods to match your actual video before copying a title. Reorder Suggestions rotates the current list; changing the inputs changes the wording.',
    'wedding-invitation-maker': 'Zubware में अपना wedding invitation card बनाएं: 6 original designs में से चुनें, Hindi या English wording रखें और परिवार के नाम, शादी के कार्यक्रम, तारीख, समय और venue भरें। Live preview के साथ PNG/PDF card और animated HTML download कर सकते हैं। Guest link publish करने पर invitation online save होता है, ताकि आपके guests बिना login इसे खोल सकें। RSVP नहीं है। Save किए हुए draft या private backup से उसी link पर बदलाव publish कर सकते हैं।',
    'marriage-biodata-maker': 'Zubware के free marriage biodata maker online में अपनी details भरें और live preview देखकर शादी का बायोडाटा बनाएं। Marriage bio data format में निजी जानकारी, पढ़ाई, काम, परिवार और संपर्क के sections मिलते हैं। Photo optional है; बिना photo का biodata भी बना सकते हैं। सभी 6 templates और PDF/PNG download free हैं। Muslim, Hindu या neutral profile के लिए heading और optional fields अपनी पसंद से भरें। Draft save करने पर ही details इसी browser में रखी जाती हैं।',
    'pdf-merge':
      'Zubware PDF Merge combines multiple separate PDF documents into a single organized file directly in your browser. Whether you need to compile contracts, scanned receipts, academic assignments, or business reports, you can reorder pages by dragging and dropping multiple files simultaneously. All merging executes locally using client-side WebAssembly and pdf-lib, ensuring your confidential documents are never uploaded to remote servers.',
    'pdf-split':
      'Zubware PDF Split extracts specific pages, custom ranges, or separates every individual page from your PDF document into standalone files. Ideal for extracting signed agreement pages or downsizing large multi-chapter reports, it processes files locally in your browser memory with zero server uploads.',
    'image-to-pdf':
      'Zubware Image to PDF Converter compiles photos, scanned forms, receipts, and screenshots into standardized, multi-page PDF documents directly in your browser. Choose standard ISO page sizes (A4, US Letter, or Fit to Image), customize margin padding, reorder pictures intuitively, and export print-ready PDFs without uploading private photos to external servers.',
    'pdf-to-images':
      'Zubware PDF to Images extracts and rasterizes PDF document pages into high-resolution PNG or JPG images directly in your browser memory. Choose from 1x, 2x, or 3x DPI resolution multipliers for crystal-clear presentations and print graphics, and download individual pages or a consolidated ZIP archive with zero cloud bottlenecks.',
    'delete-pdf-pages':
      'Zubware Delete PDF Pages removes unwanted, blank, duplicate, or confidential pages from PDF documents with visual thumbnail previews and range selection. Reconstructs a clean, optimized PDF omitting deleted pages entirely, reducing file weight and protecting sensitive records with 100% private in-browser processing.',
    'extract-pdf-pages':
      'Zubware Extract PDF Pages isolates specific target pages, chapters, or signed agreement sheets from multi-page PDFs and compiles them into a standalone document. Select pages visually or input custom ranges (e.g., 1, 4-6, 11) while preserving original fonts, vector sharpness, and metadata with zero server uploads.',
    'protect-pdf':
      'Zubware Protect PDF encrypts sensitive financial statements, contracts, and confidential records with standard 128-bit and 256-bit AES encryption. Set user passwords for viewing access, configure owner passwords with granular restrictions against unauthorized printing or copying, and safeguard documents with 100% private browser WebAssembly cryptography.',
    'unlock-pdf':
      'Unlock a PDF with its known password in your browser, then download an unprotected copy. To unlock multiple PDF files, process and save each file separately; this tool does not support batch unlocking. Some PDFs are rebuilt as page images, so selectable text, links and interactive fields may be lost. Keep the original and inspect the downloaded copy. Your file and password are processed locally.',
    'pdf-size-adjuster':
      'Zubware PDF Size Adjuster modifies PDF document weights to exact target KB or MB thresholds mandated by government exam portals (UPSC, SSC, IBPS, State PSCs) and university upload systems. Expand file size safely using standard PDF private data streams without blurring text or degrading visual layout, or compress oversized documents below upload limits with complete browser privacy.',
    'pdf-to-jpg':
      'Zubware PDF to JPG Converter transforms PDF document pages into universally compatible JPEG images with customizable compression quality (High 100%, Medium 80%, Low 60%) and multi-scale DPI resolution. Render crisp presentation graphics with automated white background filling, and download single pages or bulk ZIP archives directly from browser memory.',
    'edit-pdf':
      'Zubware Online PDF Editor provides an intuitive client-side workspace to add custom text overlays, draw freehand pen annotations, sketch arrows, and stamp signatures onto PDF documents. Permanently flattens edits directly into the PDF content stream with zero watermarks, zero logins, and complete device privacy.',
    'pdf-to-word':
      'Zubware PDF to Word Converter parses digital text, headings, and paragraph structures from PDF files and compiles them into native OpenXML Microsoft Word (.docx) documents. Inspect converted pages in an interactive reading pane and export clean, editable documents for MS Word and Google Docs with zero cloud uploads.',
    'word-to-pdf':
      'Zubware Word to PDF Converter transforms Microsoft Word (.docx) files into clean, standardized vector PDF documents directly in your browser. Unzips OpenXML packages, preserves headings, paragraphs, bulleted lists, and data tables, and generates print-ready vector PDFs with customizable page geometry (A4 or Letter) and margin formatting.',
    'pdf-to-text':
      'Zubware PDF to Text Converter extracts text from research papers, ebooks, and documents using a dual-engine architecture: instantaneous digital vector text extraction via pdfjs-dist, and client-side neural optical character recognition (OCR) via Tesseract.js for scanned, image-only documents across multiple languages with complete privacy.',
    'pdf-to-excel':
      'Zubware PDF to Excel reads selectable PDF text and estimates rows and cells from page positions. Review and edit the extracted grid before exporting XLSX or CSV in your browser. Scanned or image-only pages need OCR first; complex layouts may require manual corrections.',
    'pdf-signature':
      'Zubware Sign PDF Online provides a fast, privacy-focused electronic signing workflow with 3 signature creation methods (draw with mouse/touchscreen, type cursive script, or upload signature image) and multi-page placement controls. Embeds signatures directly into PDF documents using client-side WebAssembly with zero server storage.',
    'pdf-compressor':
      'Zubware PDF Compressor reduces the file size of PDF documents directly in your browser using PDF optimization or image-based rebuilding. Stronger compression can reduce detail and remove selectable text, links or form fields. Keep the original and inspect the output. Select from the available compression presets to optimize scanned forms, multi-page reports, and contracts for email attachments and portal upload limits. All compression algorithms run 100% locally in your device memory with zero server uploads.',
    'image-compressor':
      'Compress JPG, PNG, and WebP images in your browser. Choose an example limit such as 20KB, 50KB, 100KB, or 200KB, or enter a custom target from 1 KB to 20 MB. Check the actual result: small limits can reduce image detail and some cannot be achieved for every input. Selected images are not uploaded to Zubware servers.',
    'image-resizer':
      'Zubware Image Resizer modifies photo dimensions by exact pixels, percentage scale, or social media presets (Instagram 1:1, Stories 9:16, YouTube 16:9, LinkedIn) while preserving original aspect ratios. Process single pictures or bulk batches simultaneously, adjust output format and compression quality, and download resized images or a consolidated ZIP archive with zero cloud logging.',
    'image-converter':
      'Zubware Image Converter reads supported photos and SVG inputs and exports JPG, PNG, WebP, BMP or a single-size ICO in your browser. AVIF export appears only when supported by the browser. Adjust shared quality settings, fill transparent backgrounds for JPEG/BMP and resize output. SVG is an input format, not a vector output option.',
    'crop-image':
      'Zubware Crop Image trims photos to custom pixel bounds or standardized aspect ratio presets (1:1 square, 4:3, 16:9 widescreen, 9:16 vertical, and A4 document ratio) directly in your browser. Use presets to initialize the crop rectangle, adjust the bounds and check its dimensions. Rotate the crop output, then save PNG, JPG or WebP locally. JPG and WebP may change image quality when re-encoded.',
    'image-watermark':
      'Zubware Watermark Image protects your photography, digital artwork, and confidential documents by stamping custom text autographs or transparent PNG logos directly onto your images. Customize rotation angles, opacity levels, font styles, drop shadows, and full-image diagonal tiled repeat patterns. All rendering executes locally on an HTML5 canvas with zero remote tracking.',
    'exif-remover':
      'Zubware EXIF Remover strips sensitive metadata from your photos before you share them online. It eliminates embedded GPS coordinates, altitude data, camera make and lens specifications, device serial numbers, exact timestamps, and editing history by re-encoding pixels; JPEG quality and file size can change. All metadata purging executes 100% locally inside your device browser.',
    'favicon-generator':
      'Zubware Favicon Generator creates a complete, production-ready website favicon suite from any uploaded image. It renders 9 standardized PNG resolutions (16x16 to 512x512 px), Apple Touch Icons for iOS Safari, Android Chrome PWA icons, a classic Windows favicon.ico binary, and a pre-formatted site.webmanifest. Download everything in a single ZIP package with copyable HTML head code.',
    'gif-maker':
      'Zubware GIF Maker turns multiple image frames into smooth animated GIFs directly in your browser. Customize frame delay timings, playback speed, canvas dimensions, and loop directions (forward, reverse, or ping-pong bounce). Powered by client-side omggif binary encoding, your animated GIFs are created in browser memory with zero watermarks and zero server uploads.',
    'batch-image-converter':
      'Zubware Batch Image Converter converts dozens of photos simultaneously to modern WebP, universal JPG, or lossless PNG format directly in your browser. Queue entire folders, fine-tune global compression quality, monitor real-time conversion progress per file, and download all processed images in a single ZIP archive without cloud upload bottlenecks.',
    'ats-resume-checker':
      'Check your ATS score for free: upload a PDF, TXT or Markdown resume, or paste its text, then enter the target job title and job description and select Scan ATS Match Compatibility. Review matched and missing text. For non-technical roles, enter up to 50 selected required skills to calculate simple keyword coverage without an account. Resume extraction and scoring run locally in your browser. This tool uses its own text-matching rules; it does not reproduce an employer’s ATS or predict an interview.',
    'json-validator':
      'Zubware JSON Validator verifies JSON syntax, highlights parse errors with exact line and column numbers, and formats messy code into readable indented structures. Ideal for API debugging and configuration audits, all validation and formatting execute locally in your browser with zero data retention.',
    'qr-generator':
      'Create a free QR code for a website, menu, Wi-Fi network, contact or WhatsApp chat. Add a logo, colors and a frame, then use the built-in scan test before downloading PNG, SVG or A4 PDF. QR generation runs in your browser with no sign-up. These are static codes: the encoded content stays fixed, while a linked website must remain available. History is optional and off by default.',
    'image-color-picker':
      'Zubware Color Picker extracts exact pixel color values from any photo, UI screenshot, or graphic with a real-time 9x magnifying loupe. You can inspect and copy colors across HEX, RGB, HSL, HSV, and CMYK formats, while clicked swatches are automatically saved to your session palette. All pixel sampling runs locally in browser memory.',
    'image-splitter-merger':
      'Zubware Image Splitter & Combiner slices images cleanly along any vertical or horizontal line, or merges two images into a seamless composite directly in your browser. With real-time seam positioning and auto-trim padding options, processing executes completely in client memory with zero server uploads.',
    'resume-builder':
      'Zubware Resume Builder is a free online CV maker that lets you design professional, ATS-friendly resumes directly in your browser. Choose from 20 modern and classic templates, customize work experience and education sections, tailor skills and certifications, and instantly download a high-resolution PDF or backup JSON file. All data is saved automatically in your browser storage with zero server uploads, no user tracking, and no sign-up required.',
    'gst-invoice-generator':
      'Zubware GST Invoice Generator helps you prepare itemized invoices with discounts, CGST/SGST or IGST calculations, bank details and a UPI payment QR for the remaining balance. Preview A4 pages, download a PDF, and save invoices in your browser without an account. You supply the correct tax rates and business details; the tool does not verify GST registrations or submit government e-invoices.',
    'subtitle-generator':
      'Zubware Video Subtitle & SRT Generator creates, synchronizes, and exports timed caption tracks for your videos directly in your browser. Load MP4, WebM, or MOV files into the synchronized player, dictate dialogue in real time using the browser Web Speech API, fine-tune timestamps down to tenths of a second, and download standardized SubRip (.srt) or WebVTT (.vtt) files for YouTube Studio and video editors. Video files stay local; optional microphone dictation may send audio to your browser provider for speech recognition.',
    'video-aspect-ratio':
      'Zubware Video Aspect Ratio Converter reframes video footage for modern social media platforms including 9:16 vertical (TikTok, Instagram Reels, YouTube Shorts), 16:9 widescreen, 1:1 square, and 4:5 portrait posts. Choose between Contain mode with real-time blurred ambient padding or Cover mode for center cropping, and re-encode high-bitrate WebM video with synchronized audio directly in your browser.',
    'video-metadata-remover':
      'Inspect common descriptive MP4 and MOV metadata, GPS tags and recognized XMP boxes before removing selected categories. The original file stays unchanged. This browser tool replaces supported metadata boxes with same-length zero-filled padding, preserving media byte offsets without re-encoding. Standalone MP4, MOV and complete fragmented MP4 are supported; WebM, MKV, incomplete segments and unknown metadata are not cleaned. Recognized C2PA Content Credentials are preserved by default; any edits may invalidate signatures, and removal is optional only for authorized files. This is not a hidden-watermark remover or proof that all metadata is absent.',
    'video-compressor':
      'Zubware Video Compressor records a WebM from a browser-playable video using adjustable bitrate, resolution and frame rate. Processing stays local and takes approximately the clip duration or longer. Output size and audio capture depend on the source and browser; compare the download with the original and check playback before sharing.',
    'video-trimmer':
      'Zubware Video Trimmer & Cutter cuts, extracts, and slices video clips with frame-accurate precision directly in your browser. Drag interactive timeline scrubber handles, enter exact second and decimal cut points, test isolated looping previews, and export pristine trimmed WebM video clips with audio preserved and zero watermarks.',
    'omr-sheet-generator':
      'Zubware OMR Sheet Generator creates customizable, print-ready Optical Mark Recognition answer sheets and master answer keys for schools, coaching institutes, and competitive exam practice. Configure 20 to 150 questions, 4 to 6 options (A–D, A–E, A–F), student roll number grids, test booklet set codes, and corner fiducial registration marks, and export crisp 300 DPI A4 PDF documents ready for standard laser printers.',
    'barcode-generator':
      'Zubware Free Barcode Generator creates high-resolution vector SVG and raster PNG 1D barcodes across 9 standardized linear symbologies, including Code 128, EAN-13, UPC-A, Code 39, and ITF-14. Customize bar dimensions, colors, and human-readable text labels for warehouse inventory, shipping cartons, and retail product labeling with 100% private in-browser generation.',
    'loan-eligibility-calculator':
      'Zubware Loan Eligibility Calculator computes your maximum borrowing capacity and maximum allowable monthly installment (EMI) based on net take-home salary, existing loan commitments, expected interest rates, tenure, and lender Debt-to-Income (DTI / FOIR) caps. Evaluate current vs projected debt ratios and borrowing headroom with complete financial privacy.',
    'down-payment-calculator':
      'Zubware Down Payment Calculator determines required upfront cash for purchasing real estate, evaluating loan presets (Conventional 20% no-PMI, 3% minimum, FHA 3.5%, VA 0%), estimated closing costs (2%–5%), and compound savings growth in a High-Yield Savings Account (HYSA). Calculate exact monthly savings targets to reach your homebuying goal on time.',
    'us-income-tax-calculator':
      'Zubware US Income Tax Calculator models official IRS federal tax brackets for 2025 and 2026, standard deductions across all four filing statuses (Single, Married Joint, Married Separate, Head of Household), FICA Social Security and Medicare payroll taxes, and an optional custom effective state tax rate to estimate wage take-home pay. Credits, self-employment tax and state-specific tax brackets are not modeled.',
    'personal-loan-calculator':
      'Zubware Personal Loan Calculator computes fixed monthly payments (EMI), total interest costs, true APR incorporating upfront lender origination fees, and net disbursed funds. Model early loan payoff with extra monthly principal contributions and inspect a complete month-by-month amortization schedule with CSV spreadsheet export.',
    'sale-price-calculator':
      'Zubware Sale Price Calculator computes sequential retail markdowns, stacked promotional coupon codes, sales tax / VAT, and total out-of-pocket register costs across international currencies. Understand true effective discount percentages on clearance doorbusters with instantaneous browser calculations.',
    'learning-licence-mock-test':
      'Zubware Learning Licence Mock Test provides independent practice questions about traffic signs, road rules and safe driving in English and Hindi. Use the optional timer and answer explanations to review your understanding. It is not an official RTO examination or a guarantee of the questions you will receive.',
    'signature-resizer':
      'Crop, resize and check a signature image for an online form. Enter the required pixel dimensions, preserve the handwriting shape, trim empty margins and export JPG or PNG. JPG supports maximum-KB compression; PNG is checked against the limit. Verify the minimum and maximum file size, format and dimensions against your own application instructions. Image processing runs locally in your browser.',
    'photo-signature-joiner':
      'Combine a photo and signature in your browser. Choose stacked or side-by-side layout, try an example size such as 300×460 px, and adjust the photo, signature, gap, padding, and border. Download JPG or PNG and verify the resulting dimensions and file size against your application instructions. Your images stay in your browser.',
    'age-calculator':
      'Zubware Age Calculator is a free online tool that calculates your exact chronological age in completed years, months, and days from your date of birth. Compare your age against today\'s date or any custom milestone, track total elapsed days, weeks, and hours, and view the countdown to your next birthday. Age calculations run locally in your browser; the website may still load analytics and other services.',
    'college-gpa-calculator':
      'Zubware College GPA Calculator computes your semester grade point average (GPA) and cumulative college GPA on a standard 4.0 weighted scale. Add credit hours and letter grades (A+ to F) for each course to calculate quality points, assess graduation academic honors (Cum Laude, Magna Cum Laude, Summa Cum Laude), and plan upcoming semester target grades. All calculations execute instantly and privately in your browser memory with zero server tracking.',
    'heic-to-jpg':
      'Zubware HEIC to JPG Converter transforms Apple iPhone and iPad HEIC and HEIF photos into universal high-resolution JPG images directly in your browser. Batch convert multiple live photos or camera roll exports with adjustable JPEG quality and no account login. JPEG is a lossy format; compare the result with your original. All conversion algorithms execute 100% locally on your device with zero server uploads.',
    'background-remover':
      'Zubware Background Remover creates transparent PNG cutouts. Quick and Private modes run on your device. Smart AI Removal can send your selected photo to Cloudflare only after you give consent and start. Inspect edges and dimensions before downloading; speed and quality depend on the image and chosen mode.',
    'passport-photo-maker':
      'Zubware Passport & Visa Photo Maker helps crop and size ID photos using country presets and alignment guides. Adjust your photo and export individual images or a printable sheet. Check the current dimensions, background and photo rules of the issuing authority before submitting; a preset does not guarantee acceptance.',
    'signature-maker':
      'Zubware Online Signature Maker creates professional electronic signatures for legal contracts, PDF documents, and online employment applications. Draw your autograph with smooth bezier pen strokes, generate realistic cursive signatures using elegant calligraphy fonts, or scan and clean a paper signature by removing paper background texture. Export in transparent PNG, solid white JPG, or vector SVG format with complete privacy.',
    'text-to-handwriting':
      'Create handwritten notes on lined notebook paper with a red margin, or choose blank, grid or vintage-style paper. Paste your text, select one of five handwriting font families and an ink color, then adjust text size and line height. Download all pages as an A4 PDF or save the selected page as PNG. These are font-rendered notes, not a reproduction of your personal handwriting. Text rendering and export run in your browser; handwriting fonts load from Google Fonts.',
    'handwriting-to-text':
      'Convert a clear handwritten English note or drawing into editable text using browser OCR. Try the printed test sample first, upload a photo or draw on the pad, then choose whether to apply high contrast. Read the engine confidence estimate and correct misread words before export. Cursive and faint handwriting may be inaccurate; model files may need to download before use.',
    'image-to-text':
      'Zubware Image to Text OCR Converter extracts editable text from screenshots, invoices, receipts, book pages, and scanned photos across 11+ languages including English, Hindi (हिंदी), Spanish, French, and German. Powered by client-side Tesseract.js WebAssembly, optical character recognition runs completely in browser memory with real-time progress tracking, accuracy confidence ratings, and instant text download.',
    'discount-calculator':
      'Zubware Discount Calculator determines final retail checkout prices and total monetary savings across percentage discounts, flat cash price drops, stacked coupons, and local sales tax rates. Switch between single product calculations and multi-item shopping cart breakdowns with instant local browser computation.',
    'cgpa-calculator':
      'Semester GPA aur credits enter karke weighted CGPA nikalo, ya ek value ko CGPA se percentage aur percentage se CGPA mein convert karo. 10-point aur 4-point scale available hain. 9.5 multiplier sirf legacy CBSE indicative rule ke roop mein diya hai; yeh har university ka formula nahi hai. Apne course aur batch ka linear formula custom multiplier aur offset mein enter karo. Result official marksheet ya conversion certificate ka replacement nahi hai.',
    'notice-period-calculator':
      'Zubware Notice Period Calculator determines your exact Last Working Day (LWD) and remaining calendar days upon submitting a job resignation. Factor in contractual notice periods (30, 60, or 90 days), weekend policies, paid leave adjustments, and early release buyout estimates with complete privacy.',
    'salary-hike-calculator':
      'Zubware Salary Hike Calculator evaluates your annual appraisal increment, new gross salary, and percentage appraisal hike. Compare pre-hike and post-hike CTC compensation packages, monthly in-hand take-home changes, and job switch offers with zero server storage.',
    'exam-score-calculator':
      'Zubware Exam Score Calculator computes total raw scores, penalty deductions for incorrect responses, and net percentages for competitive entrance exams (such as SSC, UPSC, NEET, JEE, and Banking). Input attempted questions, correct answers, and negative penalty ratios to verify answer keys instantly.',
    'qr-business-card-generator':
      'Zubware QR Business Card Generator creates standardized vCard 3.0 digital contact barcodes for print and mobile networking. Encode full names, job titles, companies, telephone numbers, emails, addresses, and websites into scannable QR symbols with customizable dimensions, error correction levels, and vector SVG and high-resolution PNG downloads without cloud tracking.',
    'scientific-calculator':
      'Zubware Scientific Calculator is a free online mathematical tool engineered for students, engineers, and researchers to solve complex arithmetic, trigonometry, logarithms, powers, and roots directly in the browser. Easily toggle between Degree (DEG) and Radian (RAD) angle modes, compute natural logarithms (ln) and common logs (log₁₀), evaluate factorials (n!), and recall past calculations from your private browser history. Built with a safe client-side parsing engine, all computations execute instantly on your device with complete privacy.',
    'contrast-checker':
      'Zubware Contrast Checker calculates mathematically precise color contrast ratios between foreground text and background elements using the W3C sRGB relative luminance standard. Instantly evaluate WCAG 2.1 Level AA and Level AAA compliance across normal text, large headlines, and graphical user interface components with live visual card previews and complete browser privacy.',
    'unit-converter':
      'Zubware Unit Converter provides instantaneous two-way conversion across 7 core measurement categories: Length, Mass/Weight, Temperature, Volume, Area, Speed, and Digital Storage. Designed with high floating-point precision and standardized international conversion factors, all unit calculations run 100% locally in your browser with zero latency.',
    'percentage-calculator':
      'Zubware Percentage Calculator solves multi-scenario percentage math including finding percentages of values, calculating what percentage one number is of another, evaluating percentage increase and decrease, and compounding additions or discounts. Features clear step-by-step mathematical explanations and immediate client-side calculations.',
    'emi-calculator':
      'Zubware EMI Calculator computes equated monthly installments for home mortgages, auto loans, and personal loans using standard monthly reducing balance formulas. Input principal, annual interest rate, and tenure to evaluate monthly payments, total interest payable, annual amortization schedules, and interest saved through extra monthly prepayments.',
    'currency-calculator':
      'Convert amounts between 24 currencies using exchange rates you enter. Choose a source and destination currency, adjust the reference rates or enter a direct provider quote, and estimate a percentage or fixed source-currency fee deducted before conversion. Starting rates are illustrative, not live market quotes. Check the provider’s actual rates and fee method before paying.',
    'loan-calculator':
      'Zubware Loan & Mortgage Calculator provides comprehensive financial amortization modeling for residential home loans, commercial mortgages, and fixed-rate borrowing. Analyze monthly principal and interest payments, total lifetime financing costs, and accelerated payoff schedules achieved through recurring extra principal contributions.',
    'roi-calculator':
      'Zubware ROI & Profit Margin Calculator analyzes commercial profitability across three dedicated financial modes: Gross Profit Margin vs Markup %, Return on Investment (ROI) %, and Break-Even Unit Volume Analysis. Compare revenue gains against cost outlays with mathematically rigorous formulas and complete client-side data privacy.',
    'compound-interest-calculator':
      'Zubware Compound Interest & CAGR Calculator models exponential long-term wealth accumulation and annualized investment returns. Simulate initial deposits with recurring monthly contributions across daily, monthly, quarterly, or annual compounding frequencies, or calculate exact historical Compound Annual Growth Rates (CAGR) without server logging.',
    'countdown-calculator':
      'Zubware Countdown Calculator measures exact remaining time until future deadlines, exams, holidays, and milestones, or calculates elapsed time since past events. Breaks down calendar intervals into days, hours, minutes, seconds, total weeks, and working business days with live real-time ticking and zero cloud storage.',
    'online-stopwatch':
      'Zubware Online Stopwatch delivers high-resolution millisecond timing powered by the browser\'s performance.now() engine and requestAnimationFrame. Features start, pause, resume, and split lap recording with automated fastest/slowest lap identification and one-click clipboard export for athletic and productivity training.',
    'countdown-timer':
      'Zubware Countdown Timer provides precision duration countdowns with quick presets (including a 25-minute Pomodoro study timer) and custom hour/minute/second configurations. Features local Web Audio API synthesized chime alerts, HTML5 desktop notifications, and distraction-free fullscreen presentation mode with 100% offline functionality.',
    'online-clock':
      'Zubware Online Clock & World Clock displays accurate local system time down to the second with 12-hour (AM/PM) and 24-hour military toggles, full date formatting, and local time zone detection. Add multiple global cities (London, New York, Tokyo, Sydney, Mumbai, Dubai) to monitor real-time international business hours with zero server tracking.',
    'time-zone-converter':
      'Zubware Time Zone Converter coordinates cross-border meetings and global schedules using the international IANA time zone database. Compare source times against multiple target cities, account for seasonal Daylight Saving Time (DST) shifts, highlight standard 9-to-5 working hour overlaps, and copy meeting invitations directly to your clipboard.',
    'cement-calculator':
      'Zubware Cement Concrete Calculator estimates volumetric concrete requirements and raw material batches for slabs, footings, retaining walls, and columns. Supports Metric and Imperial units, standard nominal mix ratios (M15, M20, M25), dry volume void coefficients (1.54 factor), and wastage contingency buffers with complete in-browser calculation.',
    'random-letter-generator':
      'Draw one or up to 100 random English letters for games and classroom practice. Choose vowels, consonants or the full alphabet; disable repeats for a unique draw or use the one-letter, five-vowel and alphabet-shuffle presets. Choose letter case and separators, then copy the generated text.',
    'csv-to-json': 'Convert delimited text to a JSON array of objects using the first record as field names. For example, id,active followed by 00123,true gives an object with the strings 00123 and true by default. Optional type inference converts simple booleans and safe numbers but preserves leading-zero and large integer IDs. Review parser errors and choose the delimiter before exporting.',
    'xml-validator': 'Check whether an XML document is well-formed, including nested tags, quoted attributes and escaped characters. Paste or upload XML, review the browser parser message, and optionally format or compact element-only whitespace while preserving mixed content. This checks syntax, not XSD schemas. Keep the original, especially for whitespace-sensitive or digitally signed XML.',
    'random-name-picker': 'Paste one name or choice per line and randomly select an entry. See the entry count, remove exact duplicate lines if each name should have one chance, and optionally remove the selected entry after a draw. Copy the winner or ordered session history. The final selection uses unbiased random-index sampling.',
    'name-picker-wheel': 'Enter choices one per line and spin a colorful visual wheel. Each nonempty line creates one equally likely slice; repeated names count as multiple entries unless you remove duplicates. Choose whether to remove the selected entry after a spin, and review the session history. A text-based name picker is available for long lists.',
    'qr-code-decoder': 'Read QR codes from a screenshot or saved PNG, JPEG or WebP image without a camera. Upload or paste a screenshot, then inspect and copy the raw text. Try the locally generated plain-text, website or fictional Wi-Fi sample to see how each payload appears. Decoding a link does not verify that it is safe.',
    'text-reverser': 'Reverse letters, words or line order in text without uploading it. Keep line breaks when reversing characters or words, try the built-in examples, and copy or download the result as TXT. Modern browsers keep combined accents and joined emoji together in character mode. Older browsers use code-point reversal.',
    'qr-code-safety-checker':
      'Zubware QR Code Safety Checker inspects QR code payloads safely inside an isolated browser sandbox before you open links. Decode QR codes via image upload, device camera, or text input, and evaluate structural security flags including insecure protocols, IP hostnames, URL shorteners, and credential phishing indicators with zero cloud data transmission.',
    'typing-speed-test':
      'Zubware Typing Speed Test evaluates keyboarding proficiency across 15, 30, and 60-second typing assessments. Calculates Net WPM, Gross WPM, percentage accuracy, and error counts using standardized 5-character word metrics with live visual feedback, multiple practice passages, and zero server logging.',
    'file-checksum-verifier':
      'Zubware File Checksum Verifier validates file integrity and verifies software downloads against published hashes using the browser\'s native Web Crypto API. Calculate SHA-256, SHA-512, SHA-1, and MD5 digests for large installers and disk images directly in browser RAM without uploading a single byte to external servers.',
    'passphrase-generator':
      'Zubware Memorable Passphrase Generator creates strong, memorable multi-word passphrases using window.crypto.getRandomValues() CSPRNG entropy and a curated dictionary of clean English words. Customize word counts (3 to 10 words), separators, capitalization, numbers, and symbols while inspecting exact mathematical entropy bits with complete local privacy.',
    'password-strength-checker':
      'Zubware Password Strength Checker evaluates credential security in real-time through client-side heuristic inspection and Shannon entropy analysis. Detect common keyboard sequences, dictionary words, and character pool vulnerabilities, and review estimated brute-force resistance against offline GPU cracking clusters with zero network transmission.',
    'text-encrypt-decrypt':
      'Zubware AES Text Encrypt & Decrypt provides client-side symmetric-key cryptography to secure confidential notes, messages, and credentials with a private secret key. Transform plaintext into clean Base64-encoded ciphertext or decrypt cipher payloads in local browser memory with zero tracking and zero server storage.',
    'jwt-decoder':
      'Zubware JWT Decoder displays a JSON Web Token’s header, payload and time-related claims locally in your browser. Inspect the declared algorithm and expiration information without uploading the token. Decoding a token does not verify its signature, issuer or authenticity.',
  };

  if (priorityIntros[tool.id]) {
    return priorityIntros[tool.id];
  }

  const cleanCat = tool.category.replace(/^[^\w]+/, '').trim();
  const privacyNote = isNetwork
    ? 'Requests communicate directly from your browser to designated external endpoints without server logging.'
    : 'All processing takes place client-side in browser memory with zero server uploads.';

  return `${tool.title} provides dedicated online capabilities for ${cleanCat.toLowerCase()} workflows. ${tool.description} ${privacyNote}`;
}


