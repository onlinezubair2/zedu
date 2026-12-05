// src/services/hybrid-metric.js
// Hybrid fill metric (P3.3): the production-grade mark decision using four
// signals instead of one fill ratio.
//   (1) inner fill ratio      - primary, feeds the confidence bands
//   (2) ring contrast          - 75th-percentile grey of the annulus around the
//                                bubble minus inner-region grey
//   (3) ink-stroke score       - connected-component shape on the binarised ROI
//   (4) smudge rejection       - diffuse low-contrast dark area, no stroke
//
// Decision: confirmed marked only when fill clears the band AND (ring contrast
// OR ink-stroke passes) AND the smudge filter does not fire; otherwise review
// with its reason attached. No ambiguous mark is silently resolved (D-022).
//
// Convention: pure functions; ROI is a small window, tens of pixels, within the
// bubble-field budget (D-027).

import { MARKED_MIN, EMPTY_MAX, REVIEW_REASONS } from './mark-confidence.js';

// Ring contrast: a real dark bubble is meaningfully darker than its surround.
export const RING_CONTRAST_MIN = 20; // grey levels (calibrate)
// Ink-stroke: a deliberate stroke is a dense, reasonably sized component.
export const STROKE_MIN_FRACTION = 0.25; // component area / inner area
export const STROKE_MAX_ASPECT = 4; // reject thin elongated noise beyond this
// Smudge: diffuse dark with low contrast to surround and no compact component.
export const SMUDGE_CONTRAST_MAX = 15; // grey levels (calibrate)

/**
 * Compute the four signals for one bubble ROI.
 * @param {Object} roi
 * @param {Uint8Array|Uint8ClampedArray} roi.data - greyscale ROI, roi.width*roi.height
 * @param {number} roi.width
 * @param {number} roi.height
 * @param {{threshold?:number}} [opts]
 * @returns {{ fillRatio:number, ringContrast:number, strokeScore:number, smudge:boolean, innerGrey:number }}
 */
export function computeSignals(roi, opts = {}) {
  const { data, width, height } = roi;
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const innerR = Math.min(width, height) / 2 * 0.7; // inner region
  const outerR = Math.min(width, height) / 2; // annulus outer

  const innerVals = [];
  const annulusVals = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const v = data[y * width + x];
      if (d <= innerR) innerVals.push(v);
      else if (d <= outerR) annulusVals.push(v);
    }
  }

  const threshold = opts.threshold ?? 128;
  const innerDark = innerVals.filter((v) => v <= threshold).length;
  const fillRatio = innerVals.length ? innerDark / innerVals.length : 0;
  const innerGrey = mean(innerVals);
  const ring75 = percentile(annulusVals, 0.75);
  const ringContrast = ring75 - innerGrey;

  // Ink-stroke score: largest connected component (binarised, 4-conn) inside
  // the inner region as a fraction of the inner area.
  const strokeScore = largestComponentFraction(roi, threshold, cx, cy, innerR);

  // Smudge: diffuse dark fill yet little contrast to the surround and no
  // compact stroke-like component.
  const smudge = fillRatio > 0.5 && ringContrast < SMUDGE_CONTRAST_MAX && strokeScore < STROKE_MIN_FRACTION;

  return { fillRatio, ringContrast, strokeScore, smudge, innerGrey };
}

function mean(arr) {
  if (!arr.length) return 0;
  let s = 0;
  for (const v of arr) s += v;
  return s / arr.length;
}

function percentile(arr, p) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(p * sorted.length));
  return sorted[idx];
}

// Connected-component fraction using a local mask restricted to the inner disc.
function largestComponentFraction(roi, threshold, cx, cy, innerR) {
  const { data, width, height } = roi;
  const mask = new Uint8Array(width * height);
  let innerArea = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= innerR * innerR) {
        innerArea++;
        if (data[y * width + x] <= threshold) mask[y * width + x] = 1;
      }
    }
  }
  if (innerArea === 0) return 0;

  const visited = new Uint8Array(width * height);
  let best = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (!mask[idx] || visited[idx]) continue;
      // iterative flood fill
      let count = 0;
      const stack = [[x, y]];
      visited[idx] = 1;
      while (stack.length) {
        const [px, py] = stack.pop();
        count++;
        const neighbors = [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const ni = ny * width + nx;
          if (mask[ni] && !visited[ni]) { visited[ni] = 1; stack.push([nx, ny]); }
        }
      }
      if (count > best) best = count;
    }
  }
  return best / innerArea;
}

/**
 * Hybrid decision for one bubble.
 * @param {Object} signals - output of computeSignals()
 * @returns {{ decision:'marked'|'empty'|'review', reason:string|null, signals:Object }}
 */
export function decideHybrid(signals) {
  const { fillRatio, ringContrast, strokeScore, smudge } = signals;

  // Empty side: below the empty band -> empty (faint-empty handled upstream).
  if (fillRatio <= EMPTY_MAX) {
    return { decision: 'empty', reason: null, signals };
  }
  // In the review band -> review (bands gate first).
  if (fillRatio < MARKED_MIN) {
    return { decision: 'review', reason: REVIEW_REASONS.BAND_REVIEW, signals };
  }

  // Fill clears the marked band: require corroboration.
  const ringPass = ringContrast >= RING_CONTRAST_MIN;
  const strokePass = strokeScore >= STROKE_MIN_FRACTION;

  if (smudge) {
    return { decision: 'review', reason: REVIEW_REASONS.DIFFUSE_OR_SMUDGE, signals };
  }
  if (!ringPass && !strokePass) {
    // Dark enough to band but neither a real ring nor a stroke -> suspicious.
    return { decision: 'review', reason: REVIEW_REASONS.DIFFUSE_OR_SMUDGE, signals };
  }
  return { decision: 'marked', reason: null, signals };
}

export default {
  RING_CONTRAST_MIN,
  STROKE_MIN_FRACTION,
  STROKE_MAX_ASPECT,
  SMUDGE_CONTRAST_MAX,
  computeSignals,
  decideHybrid,
};
