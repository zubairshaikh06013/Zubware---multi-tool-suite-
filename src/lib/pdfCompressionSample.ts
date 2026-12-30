import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/** A fictional three-page report, generated locally with real selectable text.
 * Normal uncompressed object table: no artificial padding or fake size result.
 */
export async function createPdfCompressionSample(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle('Zubware PDF compression sample');
  doc.setAuthor('Zubware');
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  for (let pageNumber = 1; pageNumber <= 3; pageNumber++) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawText('PDF compression test - sample report', { x: 48, y: 780, size: 20, font: bold, color: rgb(0.12,0.18,0.35) });
    page.drawText('Fictional data for testing. No personal information.', { x: 48, y: 750, size: 11, font: regular });
    page.drawText('Item             Quantity       Notes', { x: 48, y: 710, size: 12, font: bold });
    for (let row = 0; row < 18; row++) {
      const number = (pageNumber - 1) * 18 + row + 1;
      const y = 680 - row * 29;
      if (row % 2 === 0) page.drawRectangle({ x: 44, y: y-6, width: 505, height: 24, color: rgb(0.95,0.96,0.98) });
      page.drawText('Sample item ' + number, { x: 48, y, size: 11, font: regular });
      page.drawText(String(number * 2), { x: 220, y, size: 11, font: regular });
      page.drawText('Check this row after compression', { x: 300, y, size: 10, font: regular });
    }
    page.drawText('Compare page count, readability and selectable text.', { x: 48, y: 104, size: 11, font: regular });
    page.drawText('Page ' + pageNumber + ' of 3', { x: 48, y: 65, size: 10, font: bold });
  }
  return doc.save({ useObjectStreams: false });
}
