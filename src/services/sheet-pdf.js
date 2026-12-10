// src/services/sheet-pdf.js
// One-page A4 PDF export for generated sheets (spec §20). The renderer produces
// a 300-DPI raster (2480 x 3508); this wraps it in a jsPDF document whose page
// is exactly A4 portrait, placed edge-to-edge so it prints at 100% / Actual Size
// (a raster intermediate is the app's supported output pipeline, spec §19.6).
//
// Convention: pure-ish; the caller supplies a rendered canvas and receives a
// jsPDF instance (or a Blob when serialising).

import { jsPDF } from 'jspdf';

export const SHEET_DPI = 300;
export const SHEET_MM = { width: 210, height: 297 };
export const SHEET_PX = { width: 2480, height: 3508 };

/**
 * Build a one-page A4 portrait jsPDF from a rendered sheet canvas.
 * @param {HTMLCanvasElement} canvas - a 2480 x 3508 render
 * @param {{title?:string}} [opts]
 * @returns {import('jspdf').jsPDF}
 */
export function canvasToSheetPdf(canvas, opts = {}) {
  if (!canvas || typeof canvas.toDataURL !== 'function') {
    throw new Error('canvasToSheetPdf requires a canvas with toDataURL()');
  }
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const imageData = canvas.toDataURL('image/png');
  doc.addImage(imageData, 'PNG', 0, 0, pageW, pageH, undefined, 'FAST');
  if (opts.title) {
    doc.setProperties({ title: String(opts.title) });
  }
  return doc;
}

/**
 * Render a sheet canvas to a PDF Blob.
 * @param {HTMLCanvasElement} canvas
 * @param {{title?:string}} [opts]
 * @returns {Blob}
 */
export function canvasToSheetPdfBlob(canvas, opts = {}) {
  return canvasToSheetPdf(canvas, opts).output('blob');
}

/**
 * Build a multi-page A4 portrait PDF by repeating ONE rendered sheet image.
 * The image is added once and re-used by alias for every page so a 500-sheet
 * stock run does not store 500 separate full-resolution images.
 * @param {HTMLCanvasElement} canvas
 * @param {number} quantity - integer 1..500
 * @param {{title?:string}} [opts]
 * @returns {import('jspdf').jsPDF}
 */
export function canvasToMultiPageSheetPdf(canvas, quantity, opts = {}) {
  if (!canvas || typeof canvas.toDataURL !== 'function') {
    throw new Error('canvasToMultiPageSheetPdf requires a canvas with toDataURL()');
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('quantity must be a positive integer');
  }
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const imageData = canvas.toDataURL('image/png');
  for (let i = 0; i < quantity; i += 1) {
    if (i > 0) doc.addPage('a4', 'portrait');
    doc.addImage(imageData, 'PNG', 0, 0, pageW, pageH, 'annual-stock-sheet', 'FAST');
  }
  if (opts.title) doc.setProperties({ title: String(opts.title) });
  return doc;
}

export function canvasToMultiPageSheetPdfBlob(canvas, quantity, opts = {}) {
  return canvasToMultiPageSheetPdf(canvas, quantity, opts).output('blob');
}

export function downloadMultiPageSheetPdf(canvas, filename, quantity, opts = {}) {
  const blob = canvasToMultiPageSheetPdfBlob(canvas, quantity, opts);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'annual-stock.pdf';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Trigger a browser download of the sheet PDF.
 * @param {HTMLCanvasElement} canvas
 * @param {string} filename
 * @param {{title?:string}} [opts]
 */
export function downloadSheetPdf(canvas, filename, opts = {}) {
  const blob = canvasToSheetPdfBlob(canvas, opts);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'sheet.pdf';
  link.click();
  // Release the object URL on the next tick (after the click is honoured).
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default {
  SHEET_DPI, SHEET_MM, SHEET_PX,
  canvasToSheetPdf, canvasToSheetPdfBlob, downloadSheetPdf,
  canvasToMultiPageSheetPdf, canvasToMultiPageSheetPdfBlob, downloadMultiPageSheetPdf,
};
