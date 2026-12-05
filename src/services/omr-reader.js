// src/services/omr-reader.js
// Recognition pipeline orchestrator (P2.5-P2.6): register -> binarize ->
// sample bubble fill ratios -> band/route -> assemble reads[], reviewItems[],
// status. The confidence layer's decisions are the only path to a grade; no
// ambiguous read is silently resolved (D-022).
//
// Two intake shapes are supported:
//   1. Real image data ({ data, width, height } grayscale or RGBA) plus a
//      template: bubbles are located from sheet-geometry and sampled from the
//      pixel buffer (inner fill ratio, border excluded).
//   2. A pre-sampled fixture (`samples`): each question already carries its
//      per-option fill ratios (used by the fixture-driven tests). This keeps
//      the routing logic pure and deterministic to verify.
//
// Convention: pure functions; no direct DOM/IndexedDB access. The worker and
// batch wrappers call readSheet().

import sheetGeometry from './sheet-geometry.js';
import metadataGeometry from './metadata-geometry.js';
import { binarize, classifyIllumination, isDegenerate } from './thresholding.js';
// (geometry constants destructured below)

import {
  routeQuestion,
  readSetCode,
  readDigitColumn,
  assembleNumeric,
  sheetAnomalies,
  REVIEW_REASONS,
  STATES,
} from './mark-confidence.js';

const {
  BUBBLE_DIAMETER_PX,
} = sheetGeometry;

// BORDER_EXCLUSION: sample only the inner region (docsapi pattern) so the
// printed bubble outline does not count as ink. 30% of radius inset each side.
export const BORDER_EXCLUSION = 0.3;

/**
 * Inner fill ratio of one bubble at (cx, cy) in a grayscale buffer.
 * @param {{data: Uint8Array|Uint8ClampedArray, width:number, height:number}} gray
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {number} threshold - max grey value counted as ink
 * @returns {number} fill ratio 0..1
 */
export function innerFillRatio(gray, cx, cy, radius, threshold = 128) {
  const r = radius * (1 - BORDER_EXCLUSION);
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(gray.width - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(gray.height - 1, Math.ceil(cy + r));
  const r2 = r * r;
  let dark = 0;
  let total = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > r2) continue;
      total++;
      if (gray.data[y * gray.width + x] <= threshold) dark++;
    }
  }
  return total ? dark / total : 0;
}

/**
 * Sample all option bubbles from a real grayscale image for one preset.
 * Returns per-question fill ratios in the shape routeQuestion expects.
 * @param {{data,w,h}|{data,width,height}} imageData
 * @param {object} preset - standard-sheets preset
 * @param {string[]} optionsPerQuestion - e.g. ['A','B','C','D'] for MCQ_4
 * @param {{threshold?:number}} [opts]
 * @returns {Array<{questionId:number, selectionMode:string, options:Array<{option:string, fill:number}>}>}
 */
export function sampleQuestionsFromImage(imageData, preset, optionsPerQuestion, opts = {}) {
  const width = imageData.width ?? imageData.w;
  const height = imageData.height ?? imageData.h;
  const gray = toGray(imageData, width, height);
  const threshold = opts.threshold ?? 128;
  const radius = BUBBLE_DIAMETER_PX / 2;
  const questionCount = preset.questionCount;
  const options = optionsPerQuestion && optionsPerQuestion.length
    ? optionsPerQuestion
    : sheetGeometry.QUESTION_TYPE_OPTIONS.slice(0, sheetGeometry.OMR_OPTIONS_PER_QUESTION);

  // Use the SAME canonical layout the renderer draws, including the answer-grid
  // origin (which now accounts for the M01 metadata zone above it).
  const layout = sheetGeometry.getOmrBubbleLayout({
    zoneLeft: sheetGeometry.CONTENT_LEFT_PX,
    zoneTop: metadataGeometry.getAnswerGridTopPx(preset),
    questionCount,
    optionsPerQuestion: options.length,
    questionsPerBand: sheetGeometry.OMR_QUESTIONS_PER_BAND,
  });

  const byQuestion = new Map();
  for (const b of layout) {
    if (!byQuestion.has(b.question)) byQuestion.set(b.question, []);
    byQuestion.get(b.question).push({
      option: b.option,
      fill: innerFillRatio({ data: gray, width, height }, b.x, b.y, radius, threshold),
    });
  }

  const questions = [];
  for (let q = 1; q <= questionCount; q++) {
    questions.push({ questionId: q, selectionMode: 'single', options: byQuestion.get(q) || [] });
  }
  return questions;
}

function toGray(imageData, width, height) {
  const expected = width * height;
  if (imageData.data.length === expected) return imageData.data;
  const gray = new Uint8Array(expected);
  for (let i = 0; i < expected; i++) {
    const j = i * 4;
    gray[i] = Math.round(0.299 * imageData.data[j] + 0.587 * imageData.data[j + 1] + 0.114 * imageData.data[j + 2]);
  }
  return gray;
}

/**
 * Read a whole sheet. Orchestrates thresholding + illumination classification,
 * then routes each question and applies sheet-level anomaly flags.
 *
 * @param {Object} input
 * @param {Array<{questionId:number, selectionMode?:string, options:Array<{option:string, fill:number, innerGreyRatio?:number}>}>} input.questions
 * @param {Object} [input.imageData] - optional; if present, threshold/illumination computed for diagnostics
 * @param {Object} [input.setCode] - optional [{value,fill}]
 * @param {Object} [input.numerics] - optional [{questionId, columns:[{value,fill}]}]
 * @param {Object} [input.batchUnattemptedShares]
 * @param {Object} [input.paperBaseline]
 * @returns {{ reads:Array, reviewItems:Array, status:string, diagnostics:Object }}
 */
export function readSheet(input) {
  const questions = input.questions || [];
  const paperBaseline = input.paperBaseline;
  const reads = [];
  const reviewItems = [];
  const diagnostics = { illumination: null, threshold: null, degenerate: false };

  if (input.imageData) {
    const width = input.imageData.width ?? input.imageData.w;
    const height = input.imageData.height ?? input.imageData.h;
    const binar = binarize({ data: input.imageData.data, width, height });
    diagnostics.threshold = binar.threshold;
    diagnostics.degenerate = binar.degenerate || isDegenerate(binar.foregroundRatio);
    diagnostics.illumination = classifyIllumination({ data: input.imageData.data, width, height });
    if (diagnostics.degenerate) {
      reviewItems.push({
        questionId: null,
        reason: REVIEW_REASONS.DEGENERATE_THRESHOLD,
        state: 'open',
      });
    }
  }

  // Set-code (if supplied).
  if (Array.isArray(input.setCode)) {
    const sc = readSetCode(input.setCode);
    if (sc.state === STATES.REVIEW) {
      reviewItems.push({ questionId: 'set', reason: sc.reason, state: 'open' });
    }
    diagnostics.set = sc.set;
  }

  // Per-question routing.
  let unattempted = 0;
  for (const q of questions) {
    const routed = routeQuestion(q, { paperBaseline });
    if (routed.state === STATES.UNATTEMPTED) unattempted++;

    for (const o of routed.options) {
      reads.push({
        questionId: routed.questionId,
        option: o.option,
        fillRatio: o.fill,
        confidence: o.confidence,
        state: o.decision === 'marked' ? 'marked' : o.decision === 'empty' ? 'empty' : 'review',
      });
    }

    if (routed.state === STATES.REVIEW) {
      reviewItems.push({ questionId: routed.questionId, reason: routed.reason, state: 'open' });
    }
  }

  // Numeric blocks.
  if (Array.isArray(input.numerics)) {
    for (const block of input.numerics) {
      const columnReads = block.columns.map((c, i) => readDigitColumn(`c${i}`, c.bubbles));
      const assembled = assembleNumeric(columnReads);
      diagnostics.numeric = diagnostics.numeric || {};
      diagnostics.numeric[block.questionId] = assembled;
      if (assembled.state === STATES.REVIEW) {
        reviewItems.push({ questionId: block.questionId, reason: assembled.reason, state: 'open' });
      }
    }
  }

  const unattemptedShare = questions.length ? unattempted / questions.length : 0;
  const inkDarkShare = input.inkDarkShare ?? 0.5;
  const anomaly = sheetAnomalies(
    unattemptedShare,
    input.batchUnattemptedShares || [],
    inkDarkShare,
    input.anomalyOpts || {},
  );
  for (const reason of anomaly.reasons) {
    reviewItems.push({ questionId: null, reason, state: 'open' });
  }
  diagnostics.unattemptedShare = unattemptedShare;

  return {
    reads,
    reviewItems,
    status: reviewItems.length > 0 ? 'pending-review' : 'complete',
    diagnostics,
  };
}

export default {
  BORDER_EXCLUSION,
  innerFillRatio,
  sampleQuestionsFromImage,
  readSheet,
};
