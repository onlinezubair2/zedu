// Self-test for P4.2 reusable annual OMR stock.
import { test, check, summaryAsync } from './_testkit.mjs';
import {
  ANNUAL_STOCK_LIMITS, StockValidationError, validateStockGenerationRequest,
  stockFileName, stockPdfBlob,
} from '../src/services/annual-stock.js';
import { canvasToMultiPageSheetPdf } from '../src/services/sheet-pdf.js';
import { listTemplates, renderTemplate } from '../src/services/sheet-templates.js';
import { parseZeduPayload } from '../src/services/qr-decode.js';

const TINY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const canvasStub = { toDataURL: () => TINY_PNG };

function captureCtx() {
  const calls = [];
  const base = {
    canvas: { width: 0, height: 0, style: {} },
    measureText: () => ({ width: 10 }),
    fillText: (...args) => calls.push({ name: 'fillText', args }),
    fillRect: (...args) => calls.push({ name: 'fillRect', args }),
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, arc() {}, arcTo() {},
    closePath() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    setLineDash() {}, clearRect() {}, strokeRect() {}, drawImage() {},
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
  };
  return { ctx: new Proxy(base, { get(t, k) { return k in t ? t[k] : () => {}; }, set(t, k, v) { t[k] = v; return true; } }), calls };
}

test('quantity validation accepts only integers in 1..500', () => {
  for (const quantity of [1, 10, 100, 500]) {
    check(`quantity ${quantity} valid`, validateStockGenerationRequest({ templateKey: 'tpl-ADM-S50-v1', quantity }).quantity === quantity);
  }
  for (const quantity of [0, -1, 1.5, NaN, null, 501, '100']) {
    let code = null;
    try { validateStockGenerationRequest({ templateKey: 'tpl-ADM-S50-v1', quantity }); } catch (err) { code = err.code; }
    check(`quantity ${String(quantity)} rejected`, Boolean(code));
  }
  check('default max documented', ANNUAL_STOCK_LIMITS.max === 500);
});

test('template validation rejects unknown and retired families', () => {
  let code = null;
  try { validateStockGenerationRequest({ templateKey: 'missing', quantity: 10 }); } catch (err) { code = err.code; }
  check('unknown template rejected', code === 'unknown-template');
  code = null;
  try { validateStockGenerationRequest({ templateKey: 'tpl-EVB-S50-v1', quantity: 10 }); } catch (err) { code = err.code; }
  check('retired EVB family rejected', code === 'disabled-family');
});

test('identity fields are rejected, not silently ignored', () => {
  for (const key of ['examId', 'studentId', 'studentName', 'rollNumber', 'testId', 'setNumber', 'classId', 'subjectId']) {
    let code = null;
    try { validateStockGenerationRequest({ templateKey: 'tpl-ADM-S50-v1', quantity: 10, [key]: 'x' }); } catch (err) { code = err.code; }
    check(`${key} rejected`, code === 'identity-field');
  }
  let code = null;
  try { validateStockGenerationRequest({ templateKey: 'tpl-ADM-S50-v1', quantity: 10, extra: 1 }); } catch (err) { code = err.code; }
  check('unknown field rejected', code === 'unknown-field');
});

test('filename is derived from template and quantity', () => {
  check('S50 filename', stockFileName('tpl-ADM-S50-v1', 100) === 'zedu-annual-omr-stock-ADM-S50-100-sheets.pdf');
  check('S200 filename', stockFileName('tpl-ADM-S200-v1', 10) === 'zedu-annual-omr-stock-ADM-S200-10-sheets.pdf');
});

test('multi-page PDF repeats one sheet and reports the requested page count', () => {
  for (const quantity of [1, 10, 100, 500]) {
    const doc = canvasToMultiPageSheetPdf(canvasStub, quantity, { title: 'stock' });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    check(`${quantity} pages`, doc.getNumberOfPages() === quantity);
    check(`${quantity} A4 portrait`, Math.abs(w - 210) < 0.5 && Math.abs(h - 297) < 0.5);
  }
  const blob = stockPdfBlob(canvasStub, 10, { title: 'stock' });
  check('stockPdfBlob returns a Blob-like value', blob && typeof blob.size === 'number' && blob.size > 0);
});

test('every enabled ADM template renders a six-field template-only QR', () => {
  const adm = listTemplates();
  check('four enabled templates', adm.length === 4);
  for (const template of adm) {
    const { ctx } = captureCtx();
    const rendered = renderTemplate(ctx, template.key, {
      instituteName: 'Zedu', title: 'OMR ANSWER SHEET', logo: null, qrEnabled: true,
    });
    const parsed = parseZeduPayload(rendered.qrPayload);
    check(`${template.key} QR valid`, parsed.ok === true);
    check(`${template.key} six fields`, String(rendered.qrPayload).split('|').length === 6);
    check(`${template.key} template id`, parsed.templateId === template.templateId);
    check(`${template.key} question count`, parsed.questionCount === template.questionCount);
    check(`${template.key} M00 schema`, parsed.schema === 'M00');
    check(`${template.key} no roll field`, parsed.roll === undefined);
  }
});

test('legacy seven-field pack-roll payload remains parseable', () => {
  const parsed = parseZeduPayload('ZEDU|tpl-ADM-S50-v1|V01|Q50|ABCD|M00|r=92361');
  check('legacy r= still parsed', parsed.ok === true && parsed.roll === '92361');
});

test('invalid generation requests throw StockValidationError', () => {
  let ok = false;
  try { validateStockGenerationRequest({ templateKey: 'tpl-ADM-S50-v1', quantity: 0 }); } catch (err) { ok = err instanceof StockValidationError; }
  check('named validation error', ok);
});

await summaryAsync();
