// P4.2 annual OMR stock generation.
//
// A school generates one bulk PDF of identical blank sheets and reuses the
// physical forms for different examinations over the year. The service is
// deliberately allowlisted: it refuses exam/student/key/class identity fields
// instead of silently ignoring them. It reuses the existing ADM renderer and
// sheet-pdf multi-page exporter; no database or recognition code is involved.

import {
  getTemplate, ENABLED_FAMILIES, renderTemplate, FAMILIES,
} from './sheet-templates.js';
import { canvasToMultiPageSheetPdf, canvasToMultiPageSheetPdfBlob } from './sheet-pdf.js';

export const ANNUAL_STOCK_LIMITS = Object.freeze({ min: 1, max: 500, default: 100 });
export const ANNUAL_STOCK_TITLE = 'OMR ANSWER SHEET';

const ALLOWED_KEYS = new Set(['templateKey', 'quantity', 'instituteName', 'title']);
const FORBIDDEN_KEYS = [
  'examId', 'keySetId', 'studentId', 'studentName', 'roll', 'rollNumber',
  'testId', 'setNumber', 'classId', 'subjectId', 'generationId',
];

export class StockValidationError extends Error {
  constructor(message, code = 'stock-validation') {
    super(message);
    this.name = 'StockValidationError';
    this.code = code;
  }
}

function fail(message, code) {
  throw new StockValidationError(message, code);
}

/**
 * Validate an annual-stock request. Throws StockValidationError on any invalid
 * field; never clamps or silently rewrites the input.
 * @param {object} input
 * @returns {{templateKey:string, template:object, quantity:number, instituteName:string, title:string}}
 */
export function validateStockGenerationRequest(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    fail('request must be an object', 'bad-request');
  }
  for (const key of Object.keys(input)) {
    if (!ALLOWED_KEYS.has(key)) {
      if (FORBIDDEN_KEYS.includes(key)) fail(`annual stock must not include ${key}`, 'identity-field');
      fail(`unknown annual-stock field: ${key}`, 'unknown-field');
    }
  }
  const templateKey = input.templateKey;
  if (typeof templateKey !== 'string' || templateKey.trim() === '') {
    fail('templateKey is required', 'template-required');
  }
  const template = getTemplate(templateKey);
  if (!template) fail(`unknown template: ${templateKey}`, 'unknown-template');
  if (template.family !== FAMILIES.ADM || ENABLED_FAMILIES[template.family] === false) {
    fail(`template family is not enabled for annual stock: ${template.family}`, 'disabled-family');
  }
  const quantity = input.quantity;
  if (!Number.isInteger(quantity)) fail('quantity must be an integer', 'quantity-integer');
  if (quantity < ANNUAL_STOCK_LIMITS.min) fail(`quantity must be at least ${ANNUAL_STOCK_LIMITS.min}`, 'quantity-min');
  if (quantity > ANNUAL_STOCK_LIMITS.max) fail(`quantity must not exceed ${ANNUAL_STOCK_LIMITS.max}`, 'quantity-max');
  const instituteName = input.instituteName === undefined ? 'Zedu' : input.instituteName;
  if (typeof instituteName !== 'string') fail('instituteName must be a string', 'institute-type');
  const title = input.title === undefined ? ANNUAL_STOCK_TITLE : input.title;
  if (typeof title !== 'string' || title.trim() === '') fail('title must be a non-empty string', 'title-invalid');
  return { templateKey, template, quantity, instituteName, title };
}

export function stockFileName(templateKey, quantity) {
  const short = String(templateKey).replace(/^tpl-/, '').replace(/-v\d+$/, '');
  return `zedu-annual-omr-stock-${short}-${quantity}-sheets.pdf`;
}

/**
 * Generate one reusable annual-stock PDF. Browser only (needs a canvas).
 * @param {{templateKey:string, quantity:number, instituteName?:string, title?:string}} input
 * @returns {Promise<object>} truthful generation result
 */
export async function generateAnnualStock(input = {}) {
  const request = validateStockGenerationRequest(input);
  if (typeof document === 'undefined') throw new Error('annual stock generation requires a browser canvas');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('could not create a 2D canvas for annual stock');
  const rendered = renderTemplate(ctx, request.templateKey, {
    instituteName: request.instituteName,
    title: request.title,
    logo: null,
    qrEnabled: true,
  });
  if (canvas.width !== 2480 || canvas.height !== 3508) {
    throw new Error(`unexpected annual-stock canvas dimensions: ${canvas.width}x${canvas.height}`);
  }
  const doc = canvasToMultiPageSheetPdf(canvas, request.quantity, {
    title: `Zedu annual OMR stock — ${request.template.displayName}`,
  });
  const pageCount = doc.getNumberOfPages();
  const pdfBlob = doc.output('blob');
  if (!pdfBlob || !pdfBlob.size) throw new Error('annual-stock PDF was not created');
  return {
    templateKey: request.templateKey,
    requestedQuantity: request.quantity,
    generatedSheetCount: request.quantity,
    pageCount,
    layout: '1-up',
    qrMode: rendered.qrPayload && /\|r=/.test(rendered.qrPayload) ? 'pack-roll' : 'template-only',
    pdfBlob,
    fileName: stockFileName(request.templateKey, request.quantity),
  };
}

export function stockPdfBlob(canvas, quantity, opts = {}) {
  return canvasToMultiPageSheetPdfBlob(canvas, quantity, opts);
}

export default {
  ANNUAL_STOCK_LIMITS,
  ANNUAL_STOCK_TITLE,
  StockValidationError,
  validateStockGenerationRequest,
  stockFileName,
  generateAnnualStock,
  stockPdfBlob,
};
