// src/services/thresholding.js
// Thresholding module v1 (P2.5). Otsu is the only method live in Phase 2;
// adaptive-mean and Sauvola are dispatched in Phase 3 (P3.1) behind the same
// API. Also ships the 16-block illumination classifier.
//
// Convention: pure functions only. No imports from app, db, or UI layers.
//
// Degenerate guard (Phase 2): a global threshold that would leave more than
// 95% of the pixels foreground (or background) is unusable. Because Otsu is
// the only method in Phase 2, there is no fallback; the reader flags the sheet
// for review with reason `degenerate-threshold`. Phase 3 gives it a real
// fallback chain (Sauvola) so the guard becomes actionable.

export const FOREGROUND_DARK = 0; // Otsu marks pixels <= threshold as "ink"
export const DEGENERATE_FOREGROUND_RATIO = 0.95;
export const ILLUMINATION_BLOCKS = 16; // 4 x 4

/**
 * Compute a 256-bin histogram of an 8-bit grayscale buffer.
 * Accepts single-byte grayscale data ({data,width,height}) or RGBA where the
 * caller has already converted; here we expect 1 byte per pixel.
 * @param {Uint8Array|Uint8ClampedArray} gray
 * @returns {number[]} length-256 histogram
 */
export function histogram(gray) {
  const hist = new Array(256).fill(0);
  for (let i = 0; i < gray.length; i++) {
    hist[gray[i]]++;
  }
  return hist;
}

/**
 * Otsu's method: choose the threshold that maximises between-class variance.
 * @param {Uint8Array|Uint8ClampedArray} gray - 8-bit grayscale, 1 byte/pixel
 * @returns {{ threshold: number, foregroundRatio: number }}
 */
export function otsuThreshold(gray) {
  const hist = histogram(gray);
  const total = gray.length;
  if (total === 0) return { threshold: 0, foregroundRatio: 0 };

  let sumAll = 0;
  for (let t = 0; t < 256; t++) sumAll += t * hist[t];

  let sumBackground = 0;
  let weightBackground = 0;
  let best = { threshold: 0, variance: -1 };

  for (let t = 0; t < 256; t++) {
    weightBackground += hist[t];
    if (weightBackground === 0) continue;
    const weightForeground = total - weightBackground;
    if (weightForeground === 0) break;

    sumBackground += t * hist[t];
    const meanBackground = sumBackground / weightBackground;
    const meanForeground = (sumAll - sumBackground) / weightForeground;
    const diff = meanBackground - meanForeground;
    const variance = weightBackground * weightForeground * diff * diff;

    if (variance > best.variance) {
      best = { threshold: t, variance };
    }
  }

  // Foreground = pixels darker than or equal to the threshold.
  let foreground = 0;
  for (let t = 0; t <= best.threshold; t++) foreground += hist[t];

  return { threshold: best.threshold, foregroundRatio: foreground / total };
}

/**
 * Binarize grayscale data. Phase 2 dispatches Otsu; adaptive-mean and Sauvola
 * are accepted method names but throw until P3.1 lands (they are placeholders
 * so callers can pass the configured method without a code change).
 *
 * @param {{data: (Uint8Array|Uint8ClampedArray), width: number, height: number}} imageData
 * @param {{method?: 'otsu'|'adaptive-mean'|'sauvola'}} [options]
 * @returns {{ binary: Uint8Array, threshold: number, foregroundRatio: number, degenerate: boolean, method: string }}
 */
export function binarize(imageData, options = {}) {
  const method = options.method || 'otsu';
  const gray = toGrayBytes(imageData, method);
  const width = imageData.width;
  const height = imageData.height;

  if (method === 'otsu') {
    const { threshold, foregroundRatio } = otsuThreshold(gray);
    const degenerate = isDegenerate(foregroundRatio);
    // P3.1 fallback chain: a degenerate Otsu result is retried with Sauvola on
    // the same tile; only if that also fails does the sheet go to review.
    if (degenerate && options.fallback !== false) {
      const fallback = binarizeLocal(gray, width, height, 'sauvola', options);
      if (!fallback.degenerate) {
        return { ...fallback, method: 'sauvola (fallback from degenerate otsu)', fellBack: true };
      }
      return { ...fallback, method: 'sauvola', degenerate: true, fellBack: true };
    }
    return {
      binary: applyThreshold(gray, threshold),
      threshold,
      foregroundRatio,
      degenerate,
      method,
    };
  }

  if (method === 'adaptive-mean' || method === 'sauvola') {
    return binarizeLocal(gray, width, height, method, options);
  }

  throw new Error(`thresholding: unknown method "${method}"`);
}

// Default local-threshold window (calibrate; 15-25 px at 300 dpi is larger than
// a pen stroke and smaller than a bubble). Sauvola k=0.34, R=128.
export const SAUVOLA_K = 0.34;
export const SAUVOLA_R = 128;
export const ADAPTIVE_C = 8; // mean minus C
export const LOCAL_WINDOW = 21; // px (odd), calibrate

/**
 * Local (windowed) binarization over an integral image. Sauvola or adaptive
 * mean-C. Builds summed-area tables once so each pixel is O(1).
 * @param {Uint8Array|Uint8ClampedArray} gray
 * @param {number} width
 * @param {number} height
 * @param {'sauvola'|'adaptive-mean'} method
 * @param {{window?:number, k?:number, R?:number, C?:number}} [opts]
 * @returns {{ binary: Uint8Array, threshold: number, foregroundRatio: number, degenerate: boolean, method: string }}
 */
export function binarizeLocal(gray, width, height, method, opts = {}) {
  const win = opts.window ?? LOCAL_WINDOW;
  const half = Math.floor(win / 2);
  const k = opts.k ?? SAUVOLA_K;
  const R = opts.R ?? SAUVOLA_R;
  const C = opts.C ?? ADAPTIVE_C;

  const integral = buildIntegral(gray, width, height);
  const integralSq = method === 'sauvola' ? buildIntegralSquared(gray, width, height) : null;

  const binary = new Uint8Array(width * height);
  let foreground = 0;

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(height - 1, y + half);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(width - 1, x + half);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum = boxSum(integral, width, x0, y0, x1, y1);
      const mean = sum / area;

      let threshold;
      if (method === 'sauvola') {
        const sumSq = boxSum(integralSq, width, x0, y0, x1, y1);
        const variance = Math.max(0, sumSq / area - mean * mean);
        const std = Math.sqrt(variance);
        threshold = mean * (1 + k * (std / R - 1));
      } else {
        threshold = mean - C;
      }

      const ink = gray[y * width + x] <= threshold ? 1 : 0;
      binary[y * width + x] = ink;
      if (ink) foreground++;
    }
  }

  const foregroundRatio = gray.length ? foreground / gray.length : 0;
  return {
    binary,
    threshold: -1, // local: per-pixel; no single global value
    foregroundRatio,
    degenerate: isDegenerate(foregroundRatio),
    method,
  };
}

// Summed-area table (integral image), (width+1) x (height+1).
export function buildIntegral(gray, width, height) {
  const w1 = width + 1;
  const integral = new Float64Array(w1 * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    for (let x = 0; x < width; x++) {
      rowSum += gray[y * width + x];
      integral[(y + 1) * w1 + (x + 1)] = integral[y * w1 + (x + 1)] + rowSum;
    }
  }
  return integral;
}

export function buildIntegralSquared(gray, width, height) {
  const w1 = width + 1;
  const integral = new Float64Array(w1 * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    for (let x = 0; x < width; x++) {
      const v = gray[y * width + x];
      rowSum += v * v;
      integral[(y + 1) * w1 + (x + 1)] = integral[y * w1 + (x + 1)] + rowSum;
    }
  }
  return integral;
}

// Inclusive box sum from an integral image built with width+1 stride.
export function boxSum(integral, width, x0, y0, x1, y1) {
  const w1 = width + 1;
  return (
    integral[(y1 + 1) * w1 + (x1 + 1)] -
    integral[y0 * w1 + (x1 + 1)] -
    integral[(y1 + 1) * w1 + x0] +
    integral[y0 * w1 + x0]
  );
}

/**
 * Choose a thresholding method from the illumination classifier (P3.1/P3.4):
 * uniform -> otsu; spread 40-60 -> adaptive-mean; above 60 (or shadows/photos)
 * -> sauvola. `force` overrides.
 * @param {{uniform:boolean, blockSpread:number}} illumination
 * @param {'uniform'|'degraded'|'auto'} [kind]
 * @returns {'otsu'|'adaptive-mean'|'sauvola'}
 */
export function chooseMethod(illumination, kind = 'auto') {
  if (kind === 'uniform') return 'otsu';
  if (kind === 'degraded') return 'sauvola';
  const spread = illumination ? illumination.blockSpread : 0;
  if (illumination && illumination.uniform && spread <= 40) return 'otsu';
  if (spread > 60) return 'sauvola';
  if (spread > 40) return 'adaptive-mean';
  return 'otsu';
}

// Turn a pixel buffer into single-byte grayscale. If the buffer is already
// 1 byte/pixel we use it directly; if it is RGBA (4 bytes) we convert.
export function toGrayBytes(imageData, method = 'otsu') {
  const { data, width, height } = imageData;
  const expected = width * height;
  if (data.length === expected) return data;
  if (data.length === expected * 4) {
    const gray = new Uint8Array(expected);
    for (let i = 0; i < expected; i++) {
      const j = i * 4;
      gray[i] = Math.round(0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]);
    }
    return gray;
  }
  throw new Error(
    `thresholding[${method}]: data size ${data.length} is neither ${expected} (gray) nor ${expected * 4} (RGBA)`,
  );
}

export function isDegenerate(foregroundRatio) {
  return foregroundRatio >= DEGENERATE_FOREGROUND_RATIO || foregroundRatio <= 1 - DEGENERATE_FOREGROUND_RATIO;
}

export function applyThreshold(gray, threshold) {
  const binary = new Uint8Array(gray.length);
  for (let i = 0; i < gray.length; i++) {
    binary[i] = gray[i] <= threshold ? 1 : 0; // 1 = ink
  }
  return binary;
}

/**
 * Classify illumination uniformity over a 4x4 block grid. A flatbed scan is
 * uniform (low block-spread); a phone photo under uneven light is not.
 * @param {{data: (Uint8Array|Uint8ClampedArray), width: number, height: number}} imageData
 * @returns {{ uniform: boolean, blockSpread: number, blocks: number }}
 */
export function classifyIllumination(imageData) {
  const gray = toGrayBytes(imageData);
  const { width, height } = imageData;
  const blocksPerAxis = Math.sqrt(ILLUMINATION_BLOCKS); // 4
  const blockW = Math.floor(width / blocksPerAxis);
  const blockH = Math.floor(height / blocksPerAxis);
  const means = [];

  for (let by = 0; by < blocksPerAxis; by++) {
    for (let bx = 0; bx < blocksPerAxis; bx++) {
      let sum = 0;
      let count = 0;
      const x0 = bx * blockW;
      const y0 = by * blockH;
      for (let y = y0; y < y0 + blockH; y++) {
        const row = y * width;
        for (let x = x0; x < x0 + blockW; x++) {
          sum += gray[row + x];
          count++;
        }
      }
      means.push(count ? sum / count : 0);
    }
  }

  const min = Math.min(...means);
  const max = Math.max(...means);
  const blockSpread = Math.round(max - min);
  // Threshold 40 (0-255 scale) separates flatbed (uniform) from phone shadow.
  const uniform = blockSpread <= 40;
  return { uniform, blockSpread, blocks: ILLUMINATION_BLOCKS };
}

export default {
  FOREGROUND_DARK,
  DEGENERATE_FOREGROUND_RATIO,
  ILLUMINATION_BLOCKS,
  SAUVOLA_K,
  SAUVOLA_R,
  ADAPTIVE_C,
  LOCAL_WINDOW,
  histogram,
  otsuThreshold,
  binarize,
  binarizeLocal,
  buildIntegral,
  buildIntegralSquared,
  boxSum,
  chooseMethod,
  toGrayBytes,
  isDegenerate,
  applyThreshold,
  classifyIllumination,
};
