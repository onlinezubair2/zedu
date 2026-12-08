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
// Pre-filled student packs (spec §8.2, P4.2) carry an OPTIONAL trailing pipe
// field embedding the student's roll so scans auto-match the register. The core
// six fields are unchanged; the optional field is positional (the 7th) so the
// payload stays a simple pipe-delimited token. Older decoders that require
// exactly six fields reject it (bad-field-count) — a deliberate, safe default.
//
// Payload format (with roll): ZEDU|<templateId>|V01|Q<n>|ABCD|M00|r=<roll>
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

// Optional pre-filled pack roll key. The roll is the student identifier embedded
// in the QR so scans resolve to the register entry. Kept short and
// alphanumeric-only so it can never inject extra pipe fields into the payload.
export const PACK_QR_ROLL_KEY = 'r=';
export const ROLL_KEY_PATTERN = /^[0-9A-Za-z]{1,12}$/;

// Accepted pipe-field counts: 6 (template only) or 7 (template + pack roll).
const PAYLOAD_FIELD_COUNTS = [6, 7];

/**
 * Parse a ZEDU template QR payload string.
 * @param {string} text
 * @returns {{ ok:boolean, reason?:string, appId?:string, templateId?:string,
 *             templateVersion?:string, questionCount?:number, options?:string,
 *             schema?:string, roll?:string }}
 */
export function parseZeduPayload(text) {
  if (typeof text !== 'string' || text.length === 0) return { ok: false, reason: 'empty' };
  const parts = text.split('|');
  if (!PAYLOAD_FIELD_COUNTS.includes(parts.length)) return { ok: false, reason: 'bad-field-count' };
  const [appId, templateId, templateVersion, qPart, options, schema] = parts;

  if (appId !== SUPPORTED_APP) return { ok: false, reason: 'unknown-app' };
  if (!/^[A-Za-z0-9._-]+$/.test(templateId)) return { ok: false, reason: 'bad-template' };
  if (!/^V\d{2}$/.test(templateVersion)) return { ok: false, reason: 'bad-template-version' };
  if (!/^Q\d+$/.test(qPart)) return { ok: false, reason: 'bad-question-count' };
  if (!/^[A-Z]+$/.test(options)) return { ok: false, reason: 'bad-options' };
  if (!/^M\d{2}$/.test(schema)) return { ok: false, reason: 'bad-schema' };
  if (!SUPPORTED_SCHEMA.has(schema)) return { ok: false, reason: 'unsupported-schema' };

  // Optional 7th field embeds the student roll for pre-filled packs. Validated
  // only when present; absent is the common case and stays fully backward compatible.
  let roll;
  if (parts.length === 7) {
    const rollField = parts[6];
    if (!rollField.startsWith(PACK_QR_ROLL_KEY) || !ROLL_KEY_PATTERN.test(rollField.slice(PACK_QR_ROLL_KEY.length))) {
      return { ok: false, reason: 'bad-pack-roll' };
    }
    roll = rollField.slice(PACK_QR_ROLL_KEY.length);
  }

  return {
    ok: true,
    appId,
    templateId,
    templateVersion,
    questionCount: Number(qPart.slice(1)),
    options,
    schema,
    roll,
  };
}

/**
 * Build a pre-filled-pack QR payload by appending the student roll key to a base
 * (six-field) template payload. Used by pack generation so every sheet in the
 * pack carries its own roll (spec §8.2).
 *
 * @param {string} basePayload - a valid six-field ZEDU payload.
 * @param {string} roll - the student roll (1-12 alphanumeric characters).
 * @returns {string} the extended seven-field payload.
 * @throws when basePayload is not a valid six-field payload or roll is invalid.
 */
export function buildPresetPackPayload(basePayload, roll) {
  if (typeof basePayload !== 'string' || typeof roll !== 'string') {
    throw new Error('buildPresetPackPayload: basePayload and roll must be strings');
  }
  const parsed = parseZeduPayload(basePayload);
  if (!parsed.ok || parsed.roll !== undefined) {
    throw new Error('buildPresetPackPayload: basePayload must be a six-field template-only payload');
  }
  if (!ROLL_KEY_PATTERN.test(roll)) {
    throw new Error(`buildPresetPackPayload: invalid roll ${roll}`);
  }
  return `${basePayload}|${PACK_QR_ROLL_KEY}${roll}`;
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

export default { parseZeduPayload, buildPresetPackPayload, decodeSheetQr };
