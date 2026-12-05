// Self-test for the one-page A4 sheet PDF export (sheet-pdf.js).
// jsPDF runs under Node; we pass a lightweight canvas stub so no real canvas is
// needed. Asserts the PDF page is exactly A4 portrait and one page.
import { test, check, summary } from './_testkit.mjs';
import { canvasToSheetPdf, canvasToSheetPdfBlob, SHEET_MM } from '../src/services/sheet-pdf.js';

// 1x1 transparent PNG as a stand-in for a rendered sheet.
const TINY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function stubCanvas() {
  return { toDataURL: () => TINY_PNG };
}

test('PDF is one page, A4 portrait (210 x 297 mm)', () => {
  const doc = canvasToSheetPdf(stubCanvas(), { title: 'test' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  check('width ~210mm', Math.abs(w - 210) < 0.5);
  check('height ~297mm', Math.abs(h - 297) < 0.5);
  check('portrait', h > w);
  check('one page', doc.getNumberOfPages() === 1);
});

test('blob export produces a PDF header', async () => {
  const blob = canvasToSheetPdfBlob(stubCanvas());
  check('blob is Blob-like', blob && typeof blob.size === 'number' && blob.size > 0);
  const head = new Uint8Array(await blob.arrayBuffer()).slice(0, 5);
  check('starts with %PDF-', String.fromCharCode(...head) === '%PDF-');
});

test('SHEET_MM constants match A4', () => {
  check('210', SHEET_MM.width === 210);
  check('297', SHEET_MM.height === 297);
});

test('rejects a missing canvas', () => {
  let threw = false;
  try { canvasToSheetPdf(null); } catch { threw = true; }
  check('throws on null', threw);
});

summary();
