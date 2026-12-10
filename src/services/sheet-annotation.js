// Original-sheet annotation (Features A/B/C evidence layer).
//
// Draws the ORIGINAL scan plus outcome overlays on a separate canvas. The source
// image is never mutated. Coordinates come from the same Addmen geometry and
// template->scan homography the recognition pipeline used, so annotations land
// on the student's real bubbles at any scan resolution/perspective.
//
// The existing `report_charts.drawAnswerSheetAnnotation` remains the compact
// reconstructed fallback; this module is the original-image annotator.

import { buildAdmGeometry } from './adm-sheet.js';
import { applyHomography } from './homography.js';
import { dominantPick } from './report-model.js';

export const ANNOTATION_MARK = {
  CORRECT: 'correct',
  INCORRECT: 'incorrect',
  OMITTED: 'omitted',
  REVIEW: 'review',
  INVALID: 'invalid',
};

const COLORS = {
  correct: '#15803d',
  incorrect: '#dc2626',
  omitted: '#b45309',
  review: '#d97706',
  invalid: '#2563eb',
  stamp: '#dc2626',
  text: '#111827',
  muted: '#6b7280',
};

function keyLetters(value) {
  return String(value ?? '').toUpperCase().split(/[\s;|,]+/).filter(Boolean);
}

function reviewQuestionIds(reviewItems) {
  return new Set((reviewItems || [])
    .filter((item) => item && item.state !== 'resolved')
    .map((item) => String(item.questionId)));
}

function geometryFor(templateId, geometry) {
  if (geometry) return geometry;
  if (!templateId) return null;
  try {
    return buildAdmGeometry(templateId);
  } catch {
    return null;
  }
}

function geometryQuestion(geometry, questionId) {
  const id = Number(questionId);
  return (geometry?.questions || []).find((q) => Number(q.question) === id) || null;
}

function optionCentre(geometry, geometryQ, option) {
  const optionRow = geometryQ?.options?.find((o) => String(o.label) === String(option));
  if (!optionRow || !geometryQ) return null;
  return { x: optionRow.centerX, y: geometryQ.centerY };
}

function questionAnchor(geometry, geometryQ) {
  if (!geometryQ) return null;
  const column = (geometry.columns || [])[geometryQ.columnIndex];
  return {
    x: column?.question_number?.right_x ?? (geometryQ.options?.[0]?.centerX ?? 0) - 40,
    y: geometryQ.centerY,
  };
}

/**
 * Build annotation marks in scan-image coordinates.
 * @param {object} input
 * @param {string} [input.templateId]
 * @param {object} [input.geometry]
 * @param {number[]} input.homography
 * @param {Array} input.questionScores
 * @param {Array} input.reads
 * @param {Array} [input.reviewItems]
 * @returns {Array} marks
 */
export function buildAnnotationMarks({
  templateId, geometry, homography, questionScores = [], reads = [], reviewItems = [],
} = {}) {
  const geo = geometryFor(templateId, geometry);
  if (!geo || !Array.isArray(homography)) return [];
  const review = reviewQuestionIds(reviewItems);
  const rows = questionScores.length > 0
    ? questionScores
    : (geo.questions || []).map((q) => ({ questionId: q.question, key: q.answer, outcome: null, attempted: false }));
  const marks = [];

  for (const row of rows) {
    const questionId = row.questionId ?? row.id;
    const geometryQ = geometryQuestion(geo, questionId);
    if (!geometryQ) continue;
    const selected = dominantPick(reads, questionId);
    const correct = keyLetters(row.key ?? row.correctAnswer)[0] || null;
    const outcome = row.outcome ?? row.state ?? null;
    const isReview = review.has(String(questionId)) || row.reviewRequired === true;
    let type = ANNOTATION_MARK.INCORRECT;
    if (isReview) type = ANNOTATION_MARK.REVIEW;
    else if (outcome === 'correct' || outcome === 'partial-correct' || outcome === 'numeric-match') type = ANNOTATION_MARK.CORRECT;
    else if (outcome === 'unattempted' || outcome === 'unanswered' || (!selected && outcome !== 'invalid' && outcome !== 'subjective')) type = ANNOTATION_MARK.OMITTED;
    else if (outcome === 'invalid' || outcome === 'subjective') type = ANNOTATION_MARK.INVALID;

    const point = (selected && optionCentre(geo, geometryQ, selected))
      || (type === ANNOTATION_MARK.CORRECT && correct && optionCentre(geo, geometryQ, correct))
      || questionAnchor(geo, geometryQ);
    const mapped = applyHomography(homography, point);
    if (!mapped || !Number.isFinite(mapped.x) || !Number.isFinite(mapped.y)) continue;
    marks.push({
      questionId,
      type,
      x: mapped.x,
      y: mapped.y,
      selectedOption: selected,
      correctOption: correct,
      outcome,
      reviewRequired: isReview,
    });
  }
  return marks;
}

function drawTick(ctx, x, y, size) {
  ctx.save();
  ctx.strokeStyle = COLORS.correct;
  ctx.lineWidth = Math.max(2, size * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.45, y);
  ctx.lineTo(x - size * 0.1, y + size * 0.35);
  ctx.lineTo(x + size * 0.5, y - size * 0.4);
  ctx.stroke();
  ctx.restore();
}

function drawCross(ctx, x, y, size) {
  ctx.save();
  ctx.strokeStyle = COLORS.incorrect;
  ctx.lineWidth = Math.max(2, size * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.4, y - size * 0.4);
  ctx.lineTo(x + size * 0.4, y + size * 0.4);
  ctx.moveTo(x + size * 0.4, y - size * 0.4);
  ctx.lineTo(x - size * 0.4, y + size * 0.4);
  ctx.stroke();
  ctx.restore();
}

function drawGlyph(ctx, text, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `bold ${Math.max(12, Math.round(size * 1.2))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawStamp(ctx, canvas, { obtainedMarks, maximumMarks, grade, status, provisional }) {
  const w = Math.min(Math.max(190, canvas.width * 0.18), 360);
  const h = Math.max(76, Math.round(w * 0.38));
  const x = canvas.width - w - Math.max(10, canvas.width * 0.015);
  const y = Math.max(10, canvas.height * 0.015);
  ctx.save();
  ctx.strokeStyle = COLORS.stamp;
  ctx.lineWidth = Math.max(3, Math.round(canvas.width * 0.002));
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = COLORS.stamp;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.max(15, Math.round(w * 0.09))}px sans-serif`;
  const got = obtainedMarks === null || obtainedMarks === undefined ? '—' : obtainedMarks;
  const max = maximumMarks === null || maximumMarks === undefined ? '—' : maximumMarks;
  ctx.fillText(`OBTAINED: ${got} / ${max}`, x + w / 2, y + h * 0.32);
  ctx.font = `bold ${Math.max(12, Math.round(w * 0.07))}px sans-serif`;
  const gradeText = provisional || status !== 'complete'
    ? 'GRADE PENDING'
    : `GRADE: ${grade || '—'}`;
  ctx.fillText(gradeText, x + w / 2, y + h * 0.62);
  if (provisional || status !== 'complete') {
    ctx.font = `${Math.max(10, Math.round(w * 0.048))}px sans-serif`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(provisional ? 'PROVISIONAL RESULT' : 'PENDING REVIEW', x + w / 2, y + h * 0.85);
  }
  ctx.restore();
}

function drawIdentity(ctx, canvas, identity) {
  if (!identity) return;
  const parts = [
    identity.studentName,
    identity.rollNumber ? `Roll ${identity.rollNumber}` : null,
    identity.examName,
    identity.setId ? `Set ${identity.setId}` : null,
  ].filter(Boolean);
  if (parts.length === 0) return;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const text = parts.join(' · ');
  ctx.font = `${Math.max(10, Math.round(canvas.width * 0.008))}px sans-serif`;
  const width = ctx.measureText ? ctx.measureText(text).width + 16 : 0;
  ctx.fillRect(0, 0, width, Math.max(20, canvas.width * 0.018));
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 8, Math.max(10, canvas.width * 0.009));
  ctx.restore();
}

/**
 * Draw the original sheet + annotation overlay on a caller-supplied canvas.
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @param {object} input
 */
export function drawAnnotatedSheet(canvas, {
  originalImage = null,
  marks = [],
  obtainedMarks = null,
  maximumMarks = null,
  grade = '',
  status = 'complete',
  provisional = false,
  identity = null,
} = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (originalImage) {
    if (originalImage.data && originalImage.width && originalImage.height) {
      if (canvas.width === originalImage.width && canvas.height === originalImage.height) {
        ctx.putImageData(
          new ImageData(new Uint8ClampedArray(originalImage.data), originalImage.width, originalImage.height),
          0, 0,
        );
      } else if (typeof createImageBitmap !== 'undefined') {
        // Async path is handled by renderAnnotatedSheet; this fallback leaves a
        // white background rather than stretching an unavailable bitmap.
      }
    } else if (typeof ctx.drawImage === 'function') {
      ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
    }
  }

  const size = Math.max(12, Math.min(canvas.width, canvas.height) * 0.022);
  for (const mark of marks) {
    if (mark.type === ANNOTATION_MARK.CORRECT) drawTick(ctx, mark.x, mark.y, size);
    else if (mark.type === ANNOTATION_MARK.INCORRECT) drawCross(ctx, mark.x, mark.y, size);
    else if (mark.type === ANNOTATION_MARK.REVIEW) drawGlyph(ctx, '?', mark.x, mark.y, size, COLORS.review);
    else if (mark.type === ANNOTATION_MARK.OMITTED) drawGlyph(ctx, '?', mark.x, mark.y, size, COLORS.omitted);
    else if (mark.type === ANNOTATION_MARK.INVALID) drawGlyph(ctx, '!', mark.x, mark.y, size, COLORS.invalid);
  }

  drawIdentity(ctx, canvas, identity);
  drawStamp(ctx, canvas, { obtainedMarks, maximumMarks, grade, status, provisional });
  return canvas;
}

export default {
  ANNOTATION_MARK,
  buildAnnotationMarks,
  drawAnnotatedSheet,
};
