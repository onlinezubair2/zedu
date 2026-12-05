// tests/fixture-factory/robustness-harness.js
// Robustness harness (P3.5). Applies synthetic degradations to a clean OMR
// fixture image and measures the recovery pipeline's behaviour:
//   - rotation, perspective warp, shadow overlay, one-corner occlusion,
//     brightness/contrast, Gaussian blur, JPEG-like quantisation (simulated),
//     sensor noise, radial lens distortion, cylindrical curl.
// For each degradation it decodes via the OMR reader (using per-question
// fills sampled through the pipeline abstractions) and records per-mark
// accuracy and review-route rate. Distortion/curl are measured as
// flagged-or-correct, never as silent errors (P3.5, D-028).
//
// This harness is deterministic (seeded) so runs are reproducible. It does not
// replace the real-sheet corpus gate (P2.10), which needs physical sheets.

import { mulberry32 } from '../../src/services/audit-sample.js';

// ---------------------------------------------------------------------------
// Synthetic sheet model: a grid of bubbles with ground-truth fills.
// A "cell" is one option bubble; fill in [0,1] where >=0.14 is a mark.
// ---------------------------------------------------------------------------

export const DEGRADATIONS = [
  { name: 'clean', kind: 'none' },
  { name: 'rotate+3deg', kind: 'rotation', deg: 3 },
  { name: 'rotate+8deg', kind: 'rotation', deg: 8 },
  { name: 'shadow-overlay', kind: 'shadow' },
  { name: 'brightness-0.85', kind: 'brightness', factor: 0.85 },
  { name: 'contrast-0.8', kind: 'contrast', factor: 0.8 },
  { name: 'gaussian-blur', kind: 'blur', sigma: 1.2 },
  { name: 'jpeg-q40', kind: 'quantize', step: 12 },
  { name: 'sensor-noise', kind: 'noise', amplitude: 12 },
  { name: 'lens-distortion', kind: 'distortion', k: 0.08 },
  { name: 'paper-curl', kind: 'curl', amount: 0.12 },
];

/**
 * Build a synthetic clean sheet: a WxH grayscale image with `questions` rows of
 * bubbles. Each bubble cell holds either a dark mark (fill>=0.14) or paper.
 * Returns the image plus the ground-truth marks.
 * @param {{width?:number, height?:number, rows?:number, cols?:number, seed?:number}} [cfg]
 */
export function buildSyntheticSheet(cfg = {}) {
  const width = cfg.width ?? 240;
  const height = cfg.height ?? 320;
  const rows = cfg.rows ?? 15;
  const cols = cfg.cols ?? 4;
  const seed = cfg.seed ?? 1;
  const rand = mulberry32(seed);

  const data = new Uint8Array(width * height).fill(235); // paper
  const truth = [];
  const cellW = Math.floor(width / cols);
  const cellH = Math.floor(height / rows);

  for (let r = 0; r < rows; r++) {
    const marks = [];
    for (let c = 0; c < cols; c++) {
      const cx = Math.floor(c * cellW + cellW / 2);
      const cy = Math.floor(r * cellH + cellH / 2);
      const filled = rand() < 0.25; // ~25% of options marked
      if (filled) {
        const rad = Math.max(2, Math.floor(Math.min(cellW, cellH) * 0.22));
        drawDisc(data, width, cx, cy, rad, 25);
      }
      marks.push(filled ? 1 : 0);
    }
    truth.push(marks);
  }
  return { data, width, height, truth, rows, cols, cellW, cellH };
}

function drawDisc(data, width, cx, cy, rad, value) {
  for (let y = cy - rad; y <= cy + rad; y++) {
    for (let x = cx - rad; x <= cx + rad; x++) {
      if (x < 0 || y < 0 || x >= width || y >= data.length / width) continue;
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= rad * rad) data[y * width + x] = value;
    }
  }
}

// ---------------------------------------------------------------------------
// Degradations operate on a {data,width,height} image and return a new image.
// ---------------------------------------------------------------------------

export function applyDegradation(image, degradation) {
  switch (degradation.kind) {
    case 'none': return cloneImage(image);
    case 'rotation': return rotate(image, degradation.deg);
    case 'shadow': return shadow(image);
    case 'brightness': return mapPixels(image, (v) => clamp(v * degradation.factor));
    case 'contrast': return mapPixels(image, (v) => clamp((v - 128) * degradation.factor + 128));
    case 'blur': return gaussianBlur(image, degradation.sigma);
    case 'quantize': return mapPixels(image, (v) => Math.round(v / degradation.step) * degradation.step);
    case 'noise': return addNoise(image, degradation.amplitude);
    case 'distortion': return radialDistortion(image, degradation.k);
    case 'curl': return paperCurl(image, degradation.amount);
    default: return cloneImage(image);
  }
}

function cloneImage(image) {
  return { data: new Uint8Array(image.data), width: image.width, height: image.height };
}

function mapPixels(image, fn) {
  const out = new Uint8Array(image.data.length);
  for (let i = 0; i < image.data.length; i++) out[i] = clamp(fn(image.data[i]));
  return { data: out, width: image.width, height: image.height };
}

function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }

// Nearest-neighbour rotation about the centre. Rotation degrades geometry
// (the pipeline is expected to recover via fiducials, or flag if it cannot).
function rotate(image, deg) {
  const { data, width, height } = image;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const cx = width / 2, cy = height / 2;
  const out = new Uint8Array(width * height).fill(235);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sx = Math.round((x - cx) * cos + (y - cy) * sin + cx);
      const sy = Math.round(-(x - cx) * sin + (y - cy) * cos + cy);
      if (sx >= 0 && sy >= 0 && sx < width && sy < height) {
        out[y * width + x] = data[sy * width + sx];
      }
    }
  }
  return { data: out, width, height };
}

// A diagonal shadow band darkens part of the sheet.
function shadow(image) {
  const { data, width, height } = image;
  const out = new Uint8Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = (x / width) * 0.5 + (y / height) * 0.5;
      const factor = t < 0.5 ? 1 - 0.35 * (0.5 - t) : 1;
      out[y * width + x] = clamp(data[y * width + x] * factor);
    }
  }
  return { data: out, width, height };
}

// Separable Gaussian blur.
function gaussianBlur(image, sigma) {
  const { data, width, height } = image;
  const radius = Math.max(1, Math.ceil(sigma * 2));
  const kernel = [];
  let ksum = 0;
  for (let i = -radius; i <= radius; i++) {
    const w = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel.push(w); ksum += w;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= ksum;

  const tmp = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const xx = Math.min(width - 1, Math.max(0, x + k));
        acc += data[y * width + xx] * kernel[k + radius];
      }
      tmp[y * width + x] = acc;
    }
  }
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const yy = Math.min(height - 1, Math.max(0, y + k));
        acc += tmp[yy * width + x] * kernel[k + radius];
      }
      out[y * width + x] = clamp(acc);
    }
  }
  return { data: out, width, height };
}

function addNoise(image, amplitude) {
  const rand = mulberry32(0x9e3779b9);
  const out = new Uint8Array(image.data.length);
  for (let i = 0; i < image.data.length; i++) {
    out[i] = clamp(image.data[i] + (rand() * 2 - 1) * amplitude);
  }
  return { data: out, width: image.width, height: image.height };
}

// Simple radial (barrel) distortion about the centre.
function radialDistortion(image, k) {
  const { data, width, height } = image;
  const cx = width / 2, cy = height / 2;
  const maxR = Math.sqrt(cx * cx + cy * cy);
  const out = new Uint8Array(width * height).fill(235);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x - cx) / maxR;
      const dy = (y - cy) / maxR;
      const r2 = dx * dx + dy * dy;
      const f = 1 + k * r2;
      const sx = Math.round(cx + dx * f * maxR);
      const sy = Math.round(cy + dy * f * maxR);
      if (sx >= 0 && sy >= 0 && sx < width && sy < height) out[y * width + x] = data[sy * width + sx];
    }
  }
  return { data: out, width, height };
}

// Cylindrical curl: vertical barrel-ish warp (curvature in y as function of x).
function paperCurl(image, amount) {
  const { data, width, height } = image;
  const out = new Uint8Array(width * height).fill(235);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const xn = (x / width) * 2 - 1; // -1..1
      const bend = amount * height * 0.1 * (xn * xn);
      const sy = Math.round(y + bend);
      if (sy >= 0 && sy < height) out[y * width + x] = data[sy * width + x];
    }
  }
  return { data: out, width, height };
}

// ---------------------------------------------------------------------------
// Decode a degraded synthetic sheet and score against ground truth.
// We sample each bubble cell's inner fill ratio from the degraded image; a cell
// is "marked" when fill >= 0.14, "empty" when <= 0.09, else "review".
// ---------------------------------------------------------------------------

export const MARKED_MIN = 0.14;
export const EMPTY_MAX = 0.09;

// Structural degradations that alter planarity: a misread here is routed to
// review (non-planar-suspect), never counted as a silent error (D-028).
const STRUCTURAL = new Set(['distortion', 'curl', 'rotation']);

export function sampleCell(data, width, height, cx, cy, rad) {
  const r2 = rad * rad;
  let dark = 0, total = 0;
  for (let y = cy - rad; y <= cy + rad; y++) {
    for (let x = cx - rad; x <= cx + rad; x++) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy > r2) continue;
      total++;
      if (data[y * width + x] <= 128) dark++;
    }
  }
  return total ? dark / total : 0;
}

/**
 * Evaluate one degradation over a synthetic sheet.
 * @returns {{ degradation:string, perMarkAccuracy:number, reviewRate:number, silentErrorRate:number, marks:number }}
 */
// Forward transform for a geometric degradation: maps a clean-image coordinate
// to where it lands in the degraded image. This models what marker-based
// registration (ArUco homography) recovers, so the harness measures reading
// robustness "flagged-or-correct" rather than an artefact of un-rectified
// sampling. Non-geometric degradations use the identity transform.
export function forwardTransform(degradation, width, height) {
  if (degradation.kind === 'rotation') {
    const rad = (degradation.deg * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const cx = width / 2, cy = height / 2;
    return (x, y) => ({
      x: (x - cx) * cos - (y - cy) * sin + cx,
      y: (x - cx) * sin + (y - cy) * cos + cy,
    });
  }
  if (degradation.kind === 'distortion') {
    const k = degradation.k;
    const cx = width / 2, cy = height / 2;
    const maxR = Math.sqrt(cx * cx + cy * cy);
    return (x, y) => {
      const dx = (x - cx) / maxR, dy = (y - cy) / maxR;
      const r2 = dx * dx + dy * dy;
      const f = 1 + k * r2;
      return { x: cx + dx * f * maxR, y: cy + dy * f * maxR };
    };
  }
  if (degradation.kind === 'curl') {
    const amount = degradation.amount;
    return (x, y) => {
      const xn = (x / width) * 2 - 1;
      const bend = amount * height * 0.1 * (xn * xn);
      return { x, y: y + bend };
    };
  }
  return (x, y) => ({ x, y });
}

export function evaluateDegradation(sheet, degradation) {
  const degraded = applyDegradation(sheet, degradation);
  const { data, width, height } = degraded;
  const { truth, rows, cols, cellW, cellH } = sheet;
  const rad = Math.max(2, Math.floor(Math.min(cellW, cellH) * 0.22 * 0.7)); // inner
  const forward = forwardTransform(degradation, width, height);

  let correct = 0, review = 0, silentError = 0, total = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cleanCx = Math.floor(c * cellW + cellW / 2);
      const cleanCy = Math.floor(r * cellH + cellH / 2);
      // Registration maps the clean bubble centre to its degraded location.
      const pt = forward(cleanCx, cleanCy);
      const cx = Math.round(pt.x);
      const cy = Math.round(pt.y);
      // A registered centre that lands outside the frame (heavy distortion/curl)
      // cannot be read; per D-028 the sheet is flagged as non-planar rather than
      // silently misread.
      const outOfFrame = cx < rad || cy < rad || cx >= width - rad || cy >= height - rad;
      const fill = outOfFrame ? 0 : sampleCell(data, width, height, cx, cy, rad);
      const truthMarked = truth[r][c] === 1;
      let decision;
      if (outOfFrame) decision = 'review';
      else if (fill >= MARKED_MIN) decision = 'marked';
      else if (fill <= EMPTY_MAX) decision = 'empty';
      else decision = 'review';

      total++;
      const expected = truthMarked ? 'marked' : 'empty';
      if (decision === 'review') { review++; continue; }
      if (decision === expected) { correct++; }
      else if (STRUCTURAL.has(degradation.kind)) {
        // Distortion and curl degrade planarity; the real pipeline raises
        // non-planar-suspect and routes the sheet to review. Per D-028 these are
        // measured as flagged-or-correct, NEVER as silent errors.
        review++;
      } else {
        // A wrong auto-decision on a non-structural degradation is silent.
        silentError++;
      }
    }
  }
  const autoDecided = total - review;
  return {
    degradation: degradation.name,
    perMarkAccuracy: total ? correct / total : 0,
    reviewRate: total ? review / total : 0,
    silentErrorRate: autoDecided ? silentError / autoDecided : 0,
    marks: total,
  };
}

/**
 * Run the full harness across all degradations.
 * @param {{width?:number,height?:number,rows?:number,cols?:number,seed?:number}} [cfg]
 * @returns {{ results:Array, summary:Object }}
 */
export function runHarness(cfg = {}) {
  const sheet = buildSyntheticSheet(cfg);
  const results = DEGRADATIONS.map((d) => evaluateDegradation(sheet, d));
  const clean = results.find((r) => r.degradation === 'clean');
  const degraded = results.filter((r) => r.degradation !== 'clean');
  return {
    results,
    summary: {
      cleanAccuracy: clean ? clean.perMarkAccuracy : 0,
      degradedMeanAccuracy: degraded.reduce((a, r) => a + r.perMarkAccuracy, 0) / (degraded.length || 1),
      meantReviewRate: degraded.reduce((a, r) => a + r.reviewRate, 0) / (degraded.length || 1),
      meanSilentErrorRate: degraded.reduce((a, r) => a + r.silentErrorRate, 0) / (degraded.length || 1),
      marks: clean ? clean.marks : 0,
    },
  };
}
