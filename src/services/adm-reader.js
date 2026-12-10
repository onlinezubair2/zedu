// src/services/adm-reader.js
// Map-driven scanner for the Addmen-style templates (spec §17).
//
// The scanner never recreates bubble positions: it resolves the template from
// the QR, loads the authoritative geometry map built by adm-sheet.js, aligns the
// scan with the four ArUco corner markers, transforms each map centre into the
// scan, and samples the inner fill ratio there. Ambiguous marks go to review;
// nothing is silently guessed (D-022).
//
// The image/detection boundary is injected so the routing is testable under
// Node without a canvas.

import {
  buildAdmGeometry,
  ADM_ANSWER_BUBBLE,
  ADM_ID_BUBBLE,
} from './adm-sheet.js';
import { detectMarkers } from './aruco-fiducials.js';
import { fitHomography, applyHomography } from './homography.js';
import { decodeSheetQr } from './qr-decode.js';
import { innerFillRatio } from './omr-reader.js';
import { toGrayscale } from './sheet-intake.js';
import {
  routeQuestion,
  readDigitColumn,
  assembleNumeric,
  REVIEW_REASONS,
  STATES,
} from './mark-confidence.js';

const DEFAULT_THRESHOLD = 128;

// Local linear scale of a template->scan homography (scan pixels per template
// pixel), measured at the template origin. Bubble radii are defined in 300-DPI
// template pixels, so a scan rendered at another DPI must scale them by this
// factor before sampling — otherwise the sample circle grows past the printed
// outline and every option reads as "marked".
export function homographyScale(H) {
  const origin = applyHomography(H, { x: 0, y: 0 });
  const ex = applyHomography(H, { x: 1, y: 0 });
  const ey = applyHomography(H, { x: 0, y: 1 });
  const sx = Math.hypot(ex.x - origin.x, ex.y - origin.y);
  const sy = Math.hypot(ey.x - origin.x, ey.y - origin.y);
  const safe = (v) => (Number.isFinite(v) && v > 0 ? v : 1);
  const x = safe(sx);
  const y = safe(sy);
  return { x, y, average: (x + y) / 2 };
}

export const ADM_REVIEW_REASONS = {
  ...REVIEW_REASONS,
  TEMPLATE_UNIDENTIFIED: 'template-unidentified',
  REGISTRATION_FAILED: 'registration-failed',
};

/**
 * Resolve the template geometry from a decoded QR result.
 * @param {{found:boolean, parsed?:{ok:boolean, templateId?:string}}} qr
 * @returns {{ ok:boolean, geometry?:object, reason?:string }}
 */
export function resolveAdmTemplate(qr) {
  if (!qr || !qr.found || !qr.parsed || !qr.parsed.ok) {
    return { ok: false, reason: ADM_REVIEW_REASONS.TEMPLATE_UNIDENTIFIED };
  }
  if (qr.parsed.schema !== 'M00') {
    return { ok: false, reason: ADM_REVIEW_REASONS.TEMPLATE_UNIDENTIFIED };
  }
  try {
    const geometry = buildAdmGeometry(qr.parsed.templateId);
    if (geometry.config.questionCount !== qr.parsed.questionCount) {
      return { ok: false, reason: ADM_REVIEW_REASONS.TEMPLATE_UNIDENTIFIED };
    }
    return { ok: true, geometry };
  } catch {
    return { ok: false, reason: ADM_REVIEW_REASONS.TEMPLATE_UNIDENTIFIED };
  }
}

/**
 * Fit the scan-to-template homography from the four ArUco marker centres.
 * @param {Array<{id:number, corners:Array<{x:number,y:number}>}>} markers
 * @param {object} geometry
 * @returns {number[]|null} 3x3 row-major homography, or null
 */
export function fitAdmHomography(markers, geometry) {
  if (!Array.isArray(markers) || markers.length < 4) return null;
  const byId = new Map(markers.map((m) => [m.id, m]));
  const src = [];
  const dst = [];
  for (const tmpl of geometry.markers) {
    const found = byId.get(tmpl.id);
    if (!found || !found.corners || found.corners.length !== 4) return null;
    src.push({ x: tmpl.x + tmpl.size / 2, y: tmpl.y + tmpl.size / 2 });
    dst.push(centreOf(found.corners));
  }
  try {
    return fitHomography(src, dst);
  } catch {
    return null;
  }
}

function centreOf(corners) {
  const sx = corners.reduce((s, c) => s + c.x, 0) / corners.length;
  const sy = corners.reduce((s, c) => s + c.y, 0) / corners.length;
  return { x: sx, y: sy };
}

/**
 * Read one scanned Addmen sheet.
 *
 * @param {{data:Uint8Array|Uint8ClampedArray, width:number, height:number}} imageData
 * @param {{templateId?:string}|object} [optionsOrGeometry]
 *   A template id string, or a prebuilt geometry object. When omitted the
 *   template is resolved from the QR in the image.
 * @param {{threshold?:number, detect?:Function, decodeQr?:Function}} [opts]
 * @returns {Promise<object>} scan result
 */
export async function readAdmSheet(imageData, optionsOrGeometry, opts = {}) {
  const threshold = opts.threshold ?? DEFAULT_THRESHOLD;
  const detect = opts.detect ?? detectMarkers;
  const decodeQr = opts.decodeQr ?? decodeSheetQr;

  const result = {
    templateId: null,
    status: 'pending-review',
    reads: [],
    reviewItems: [],
    questions: [],
    rollNumber: null,
    testId: null,
    setNumber: null,
    diagnostics: {},
  };

  if (!imageData || !imageData.data || !imageData.width || !imageData.height) {
    result.reviewItems.push({ questionId: null, reason: 'empty-image', state: 'open' });
    return result;
  }

  // 1. Resolve geometry: explicit, or from the QR.
  let geometry = typeof optionsOrGeometry === 'string'
    ? safeGeometry(optionsOrGeometry)
    : (optionsOrGeometry && optionsOrGeometry.questions ? optionsOrGeometry : null);

  if (!geometry) {
    const qr = decodeQr(imageData);
    const resolved = resolveAdmTemplate(qr);
    if (!resolved.ok) {
      result.reviewItems.push({ questionId: null, reason: resolved.reason, state: 'open' });
      result.diagnostics.qr = qr;
      return result;
    }
    geometry = resolved.geometry;
  }
  result.templateId = geometry.template_id;

  // 2. Alignment from the four corner markers.
  const detection = await detect(imageData, { dictionary: 'ARUCO', markerBorderBits: 1 });
  if (!detection || detection.status !== 'ready' || !detection.markers || detection.markers.length < 4) {
    result.reviewItems.push({
      questionId: null,
      reason: ADM_REVIEW_REASONS.REGISTRATION_FAILED,
      state: 'open',
    });
    result.diagnostics.registration = detection || null;
    return result;
  }
  const H = fitAdmHomography(detection.markers, geometry);
  if (!H) {
    result.reviewItems.push({
      questionId: null,
      reason: ADM_REVIEW_REASONS.REGISTRATION_FAILED,
      state: 'open',
    });
    result.diagnostics.registration = { markers: detection.markers.length, homography: null };
    return result;
  }
  const radiusScale = homographyScale(H);
  result.diagnostics.registration = {
    markers: detection.markers.length,
    homography: H,
    scale: radiusScale,
  };

  const gray = toGrayscale({ data: imageData.data, width: imageData.width, height: imageData.height });
  // Radii are defined in 300-DPI template pixels; scale them into the actual
  // scan resolution so the inner sample stays inside each printed bubble.
  const answerRadius = ADM_ANSWER_BUBBLE.radiusPx * radiusScale.average;
  const idRadius = ADM_ID_BUBBLE.radiusPx * radiusScale.average;

  // 3. Answer questions from the map centres.
  for (const q of geometry.questions) {
    const options = q.options.map((o) => {
      const p = applyHomography(H, { x: o.centerX, y: q.centerY });
      return {
        option: o.label,
        fill: sample(gray, p, answerRadius, threshold),
      };
    });
    const routed = routeQuestion({ questionId: q.question, selectionMode: 'single', options });
    result.questions.push(routed);
    for (const o of routed.options) {
      result.reads.push({
        questionId: q.question,
        option: o.option,
        fillRatio: o.fill,
        confidence: o.confidence,
        state: o.decision === 'marked' ? 'marked' : o.decision === 'empty' ? 'empty' : 'review',
      });
    }
    if (routed.state === STATES.REVIEW) {
      result.reviewItems.push({ questionId: q.question, reason: routed.reason, state: 'open' });
    }
  }

  // 4. Roll number from the map's digit rows (real digit values, no guessing).
  const roll = readIdentityGrid(gray, H, geometry.roll_number, idRadius, threshold);
  result.rollNumber = roll.text;
  if (roll.state !== STATES.MARKED) {
    result.reviewItems.push({ questionId: 'roll', reason: roll.reason || REVIEW_REASONS.DIGIT_GAP, state: 'open' });
  }

  // 5. Test ID (absent on S200).
  if (geometry.test_id) {
    const tid = readIdentityGrid(gray, H, geometry.test_id, idRadius, threshold);
    result.testId = tid.text;
    if (tid.state !== STATES.MARKED) {
      result.reviewItems.push({ questionId: 'testId', reason: tid.reason || REVIEW_REASONS.DIGIT_GAP, state: 'open' });
    }
  }

  // 6. Scrambled test-set number (01-99) from its 2-column grid.
  if (geometry.set_number) {
    const set = readIdentityGrid(gray, H, geometry.set_number, idRadius, threshold);
    const normalised = normaliseSetRead(set);
    result.setNumber = normalised.value;
    if (normalised.state !== STATES.MARKED) {
      result.reviewItems.push({ questionId: 'setNumber', reason: normalised.reason || REVIEW_REASONS.DIGIT_GAP, state: 'open' });
    }
  }

  result.status = result.reviewItems.length ? 'pending-review' : 'complete';
  return result;
}

/**
 * Validate a read Set# against the 01-99 domain (00 and >99 are invalid).
 * A blank or malformed read is left to review rather than guessed.
 * @param {{ text:string|null, state:string, reason:string|null }} read
 * @returns {{ value:string|null, state:string, reason:string|null }}
 */
export function normaliseSetRead(read) {
  if (read.state !== STATES.MARKED || read.text === null) {
    return { value: null, state: read.state, reason: read.reason };
  }
  const n = Number(read.text);
  if (!Number.isInteger(n) || n < 1 || n > 99) {
    return { value: null, state: STATES.REVIEW, reason: REVIEW_REASONS.SET_UNKNOWN };
  }
  return { value: String(n).padStart(2, '0'), state: STATES.MARKED, reason: null };
}

function safeGeometry(templateId) {
  try {
    return buildAdmGeometry(templateId);
  } catch {
    return null;
  }
}

function sample(gray, p, radius, threshold) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return 0;
  if (p.x < 0 || p.y < 0 || p.x >= gray.width || p.y >= gray.height) return 0;
  return innerFillRatio(gray, p.x, p.y, radius, threshold);
}

/**
 * Read one digit grid (Roll Number or Test ID) from its map rows. Each digit
 * column is decided independently; the map supplies the actual digit value.
 * @returns {{ text:string|null, state:string, reason:string|null, columns:Array }}
 */
function readIdentityGrid(gray, H, grid, radius, threshold) {
  const columnCount = grid.digit_columns;
  const columns = [];
  for (let c = 0; c < columnCount; c++) {
    const bubbles = grid.rows.map((row) => {
      const p = applyHomography(H, { x: row.centers_x[c], y: row.center_y });
      return { value: String(row.digit), fill: sample(gray, p, radius, threshold) };
    });
    columns.push(readDigitColumn(`c${c}`, bubbles));
  }
  const assembled = assembleNumeric(columns);
  return { ...assembled, columns };
}

export default {
  ADM_REVIEW_REASONS,
  resolveAdmTemplate,
  fitAdmHomography,
  homographyScale,
  readAdmSheet,
  normaliseSetRead,
};
