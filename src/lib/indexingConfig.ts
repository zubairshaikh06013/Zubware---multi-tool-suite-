// Toggle to false after Google Search impressions & AdSense recover to re-index all tools gradually.
export const FOCUSED_INDEXING_ENABLED = true;

// Top 65 high-opportunity tools: GSC click/striking-distance winners, India exam kit,
// high-CPC finance/tax calculators, flagship PDF/Image/Creator tools, and redirect targets.
export const CORE_INDEXED_TOOL_IDS = new Set<string>([
  // India Exam & Student Kit (High demand, low competition)
  'age-calculator',
  'signature-resizer',
  'signature-maker',
  'photo-signature-joiner',
  'photo-name-date-joiner',
  'passport-photo-maker',
  'exam-score-calculator',
  'cgpa-calculator',
  'percentage-calculator',
  'attendance-calculator',
  'omr-sheet-generator',
  'learning-licence-mock-test',
  'marriage-biodata-maker',
  'wedding-invitation-maker',

  // High-CPC Finance, Tax & Career Tools (Best AdSense RPM)
  'gst-invoice-generator',
  'ctc-calculator',
  'emi-calculator',
  'personal-loan-calculator',
  'loan-eligibility-calculator',
  'partnership-profit-sharing-calculator',
  'experience-calculator',
  'notice-period-calculator',
  'ats-resume-checker',
  'resume-keyword-optimizer',
  'resume-export',

  // Flagship Image & Media Tools (Already Pos 3-15 in GSC)
  'image-compressor',
  'image-converter',
  'image-resizer',
  'image-splitter-merger',
  'image-watermark',
  'background-remover',
  'image-border',
  'image-color-picker',
  'handwriting-to-text',
  'video-trimmer',
  'lofi-maker',
  'lofi-song-maker',
  'slowed-and-reverb',

  // Flagship PDF Tools
  'pdf-compressor',
  'pdf-merge',
  'pdf-split',
  'pdf-to-word',
  'word-to-pdf',
  'unlock-pdf',
  'pdf-signature',
  'pdf-metadata',
  'reorder-pdf-pages',

  // High-Intent QR, Creator & Utility Tools + Redirect Targets
  'qr-generator',
  'qr-code-decoder',
  'qr-business-card-generator',
  'barcode-generator',
  'barcode-scanner',
  'youtube-thumbnail-simulator',
  'youtube-playlist-name-generator',
  'youtube-channel-name-generator',
  'instagram-username-generator',
  'instagram-hashtag-generator',
  'word-counter',
  'words-to-number',
  'number-to-words',
  'json-validator',
  'xml-validator',
  'random-number-generator',
  'online-stopwatch',
  'time-zone-converter',
]);

export function isToolIndexed(toolId: string): boolean {
  if (!FOCUSED_INDEXING_ENABLED) return true;
  return CORE_INDEXED_TOOL_IDS.has(toolId);
}
