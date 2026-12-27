# Zubware — 300+ Free Client-Side Online Tools (No Uploads, No Signup)

Zubware offers free browser-based PDF, image, and everyday utility tools with no account or signup required.
Core PDF, image, and utility workflows are designed to run locally in your browser using HTML5 Canvas and WebAssembly, without uploading your files.

**Website:** https://www.zubware.com

## Explore the tool directory

Browse the most-used workflows by category. Each link points to its canonical Zubware tool page and includes GitHub README campaign tracking parameters.

### PDF Tools

| Tool | What it does |
|---|---|
| [PDF Merge](https://www.zubware.com/pdf-merge?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Combine multiple PDF files into one document. |
| [PDF Split](https://www.zubware.com/pdf-split?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Extract pages or split a PDF into separate files. |
| [PDF Compressor](https://www.zubware.com/pdf-compressor?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Reduce PDF file size for sharing and uploads. |

### Image & Exam Tools

| Tool | What it does |
|---|---|
| [Signature Resizer](https://www.zubware.com/signature-resizer?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Resize a signature to fit common application upload requirements. |
| [Passport & Visa Photo Maker](https://www.zubware.com/passport-photo-maker?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Prepare passport- and visa-style photos for required dimensions. |
| [Image Compressor](https://www.zubware.com/image-compressor?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Compress images to reduce file size while managing output quality. |
| [Gemini Watermark Remover](https://www.zubware.com/gemini-watermark-remover?utm_source=github&utm_medium=readme&utm_campaign=gemini_tool) | Inspect supported visible Gemini corner marks on authorized images or videos, process locally, and export PNG, JPG, WebP, or MP4. |

### Career & Resume Tools

| Tool | What it does |
|---|---|
| [ATS Resume Checker](https://www.zubware.com/ats-resume-checker?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Review a resume for common applicant-tracking-system readability issues. |
| [Resume Builder](https://www.zubware.com/resume-builder?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Create a structured resume for job applications. |

### Calculators & Business

| Tool | What it does |
|---|---|
| [Age Calculator](https://www.zubware.com/age-calculator?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Calculate age from a date of birth on a selected reference date. |
| [CGPA to Percentage Calculator](https://www.zubware.com/cgpa-calculator?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Convert CGPA into an estimated percentage using the applicable scale. |
| [GST Invoice Generator](https://www.zubware.com/gst-invoice-generator?utm_source=github&utm_medium=readme&utm_campaign=parasite-seo) | Prepare GST-style invoices for business records. |

## Reproduce the Gemini image and video demo

The [Gemini tool](https://www.zubware.com/gemini-watermark-remover?utm_source=github&utm_medium=readme&utm_campaign=gemini_tool) includes original simulated sample files so you can evaluate it without sharing personal media. Choose **Try sample image**, compare Original and Result, then inspect the detected area. PNG is the lossless default; JPG and WebP are optional lossy exports with actual output file sizes. For a clip, choose **Try sample video**, inspect a frame, then export MP4.

See the [Android video workflow](https://www.zubware.com/blog/gemini-video-watermark-remover-android), [troubleshooting guide](https://www.zubware.com/blog/gemini-watermark-remover-not-working), and [batch image guide](https://www.zubware.com/blog/bulk-gemini-watermark-remover-guide). Edit only content you own or have permission to edit. This tool targets visible corner marks, not hidden AI provenance signals.

## How to verify 100% client-side privacy

You can check whether a file-processing workflow sends your file to a server:

1. Open Zubware in your browser and launch a PDF merge or image resize tool.
2. Open Browser DevTools (for example, press **F12** on desktop) and select the **Network** tab.
3. Clear the network log, then run the PDF merge or image resize operation with a test file.
4. Inspect the requests generated while processing. Confirm that no request uploads the file contents (for example, no multipart/form-data or raw file-body upload to a remote endpoint).

The Network panel may still show ordinary page, script, analytics, or other requests. The privacy check is specifically whether the selected tool sends the file contents off-device; repeat the check for each workflow you want to verify.

## Free educational resources

- [Age on a reference date: worked examples and test cases](docs/age-calculator-guide.md) — birthday boundaries, completed years and reproducible checks for tutorials.

- [Image optimization guide and publishing checklist](docs/free-image-optimization-guide.md) — practical steps for compression, resizing, background removal, and checking exports before publishing.

These resources are free to reference in tutorials and learning materials. Please credit the original guide when adapting its content.

## Local development

Requires Node.js.

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

Some optional AI-powered functionality may require additional configuration. Do not add paid API credentials unless you intend to use them.

## Contributing

Please open a GitHub issue with a reproducible bug report or a specific improvement suggestion. Avoid submitting private API keys or other secrets.

## SEO checks and content search

See [SEO toolkit](docs/seo-toolkit.md) for Pagefind search, Lighthouse CI,
Unlighthouse, Lychee, SEOnaut and OpenSEO audit commands and report artifacts.
