// src/services/scan-decoder.js
// Scan dispatch (P2.10 + ADM Stage 3c): turns a captured still into a read
// result by looking at the sheet's QR. M00 (Addmen-style) sheets go through the
// map-driven ADM reader; anything else is reported honestly as unsupported
// rather than silently sampled with the wrong geometry.
//
// Convention: pure orchestration; the caller supplies the pixel buffer. Never
// invents an answer for a sheet it could not identify (D-022).

import { decodeSheetQr } from './qr-decode.js';
import { readAdmSheet } from './adm-reader.js';
import { REVIEW_REASONS } from './mark-confidence.js';

export const SCAN_OUTCOMES = {
  TEMPLATE_UNIDENTIFIED: 'template-unidentified',
  UNSUPPORTED_SCHEMA: 'unsupported-schema',
};

/**
 * Decode a still into a read result using the sheet's QR to pick the reader.
 * @param {{data:Uint8Array|Uint8ClampedArray, width:number, height:number}} imageData
 * @param {{decodeQr?:Function, detect?:Function, threshold?:number}} [opts]
 * @returns {Promise<{ok:boolean, schema?:string, templateId?:string, result?:object,
 *                    qr?:object, reviewItems?:Array}>}
 */
export async function decodeSheet(imageData, opts = {}) {
  const decodeQr = opts.decodeQr ?? decodeSheetQr;
  const qr = decodeQr(imageData);

  if (!qr.found || !qr.parsed || !qr.parsed.ok) {
    return {
      ok: false,
      qr,
      reviewItems: [{ questionId: null, reason: REVIEW_REASONS.DEGENERATE_THRESHOLD, state: 'open' }],
      outcome: SCAN_OUTCOMES.TEMPLATE_UNIDENTIFIED,
    };
  }

  const { schema, templateId } = qr.parsed;

  if (schema === 'M00') {
    const result = await readAdmSheet(imageData, undefined, {
      detect: opts.detect,
      decodeQr,
      threshold: opts.threshold,
    });
    return { ok: result.status === 'complete', schema, templateId, result, qr };
  }

  return {
    ok: false,
    schema,
    templateId,
    qr,
      reviewItems: [{ questionId: null, reason: SCAN_OUTCOMES.UNSUPPORTED_SCHEMA, state: 'open' }],
    outcome: SCAN_OUTCOMES.UNSUPPORTED_SCHEMA,
  };
}

export default { SCAN_OUTCOMES, decodeSheet };