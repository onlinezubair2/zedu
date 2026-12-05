// src/services/qr-decode.js
// QR decoding + permanent template-payload parsing (metadata schema M01).
//
// The QR identifies the PHYSICAL SHEET TEMPLATE only (D-053): application id,
// template id, template version, question count, answer options, and metadata
// schema version. It never carries examination-specific data.
//
// Payload format: ZEDU|<templateId>|<templateVersion>|Q<count>|<options>|<schema>
// Example:        ZEDU|EVB-S25|V01|Q25|ABCD|M01
//
// Uses jsqr (Apache-2.0) to read the QR from an ImageData-like buffer. Pure
// functions; the caller supplies pixels.

import jsQR from 'jsqr';
import { APP_ID, METADATA_SCHEMA_VERSION } from '../utils/exam-metadata.js';

// Supported metadata schema versions:
//   M00 - Addmen-style templates (ordinary Roll Number / Test ID digit grids)
//   M01 - universal metadata-block layout (exam type/number/subject/date/etc.)
const SUPPORTED_SCHEMA = new Set(['M00', METADATA_SCHEMA_VERSION]);
const SUPPORTED_APP = APP_ID;

/**
 * Parse a ZEDU template QR payload string.
 * @param {string} text
 * @returns {{ ok:boolean, reason?:string, appId?:string, templateId?:string,
 *             templateVersion?:string, questionCount?:number, options?:string,
 *             schema?:string }}
 */
export function parseZeduPayload(text) {
  if (typeof text !== 'string' || text.length === 0) return { ok: false, reason: 'empty' };
  const parts = text.split('|');
  if (parts.length !== 6) return { ok: false, reason: 'bad-field-count' };
  const [appId, templateId, templateVersion, qPart, options, schema] = parts;

  if (appId !== SUPPORTED_APP) return { ok: false, reason: 'unknown-app' };
  if (!/^[A-Za-z0-9._-]+$/.test(templateId)) return { ok: false, reason: 'bad-template' };
  if (!/^V\d{2}$/.test(templateVersion)) return { ok: false, reason: 'bad-template-version' };
  if (!/^Q\d+$/.test(qPart)) return { ok: false, reason: 'bad-question-count' };
  if (!/^[A-Z]+$/.test(options)) return { ok: false, reason: 'bad-options' };
  if (!/^M\d{2}$/.test(schema)) return { ok: false, reason: 'bad-schema' };
  if (!SUPPORTED_SCHEMA.has(schema)) return { ok: false, reason: 'unsupported-schema' };

  return {
    ok: true,
    appId,
    templateId,
    templateVersion,
    questionCount: Number(qPart.slice(1)),
    options,
    schema,
  };
}

/**
 * Locate and decode the QR in a pixel buffer, then parse the ZEDU payload.
 * @param {{data: Uint8ClampedArray|Uint8Array, width:number, height:number}} imageData
 * @param {{inversionAttempts?:'dontInvert'|'attemptBoth'}} [opts]
 * @returns {{ found:boolean, text?:string|null, parsed?:object, reason?:string }}
 */
export function decodeSheetQr(imageData, opts = {}) {
  const { data, width, height } = imageData;
  if (!data || !width || !height) return { found: false, reason: 'no-image' };
  const result = jsQR(data, width, height, {
    inversionAttempts: opts.inversionAttempts || 'dontInvert',
  });
  if (!result || !result.data) return { found: false, text: null, reason: 'qr-not-found' };
  const parsed = parseZeduPayload(result.data);
  return { found: true, text: result.data, parsed };
}

export default { parseZeduPayload, decodeSheetQr };
