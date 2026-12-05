// corner-search.js - Legacy corner-square detection for third-party sheets
// P2.4: Registration module - fallback when no ArUco markers found
//
// The predecessor algorithm, retained with safeguards:
// - CORNER_SEARCH_FRACTION defaults to 0.3, guarded below 0.5
// - Used only for legacy/third-party sheets without ArUco markers
// - Never used as the primary detection method

const CORNER_SEARCH_FRACTION = 0.3;
const CORNER_SEARCH_MAX = 0.5;

/**
 * Legacy corner-square search algorithm.
 * Detects four dark squares near the corners of the sheet to establish
 * the sheet's geometric bounds when ArUco markers are absent.
 *
 * @param {Object} imageData - { data, width, height } grayscale image
 * @param {Object} [options]
 * @param {number} [options.searchFraction] - Fraction of sheet edge to search (default 0.3, max 0.5)
 * @param {number} [options.squareSizeRatio] - Expected square size as fraction of sheet dimension
 * @param {number} [options.darkThreshold] - Pixel value below which a pixel is "dark"
 * @returns {{corners: Array<{x: number, y: number}>, method: 'corner-search', confidence: number} | null}
 */
function detectCorners(imageData, options) {
  options = options || {};

  const searchFraction = Math.min(
    options.searchFraction || CORNER_SEARCH_FRACTION,
    CORNER_SEARCH_MAX
  );

  if (searchFraction >= CORNER_SEARCH_MAX) {
    // Guard: prevent the search zone from consuming more than half the sheet
    // This is the predecessor's fragility - large search zones produce false positives
    return null;
  }

  const { data, width, height } = imageData;
  const darkThreshold = options.darkThreshold || 80; // 8-bit grayscale

  // Search region dimensions
  const searchW = Math.floor(width * searchFraction);
  const searchH = Math.floor(height * searchFraction);

  // Detect corners: TL, TR, BL, BR
  const tl = detectCornerRegion(data, width, height, 0, 0, searchW, searchH, darkThreshold);
  const tr = detectCornerRegion(data, width, height, width - searchW, 0, searchW, searchH, darkThreshold);
  const bl = detectCornerRegion(data, width, height, 0, height - searchH, searchW, searchH, darkThreshold);
  const br = detectCornerRegion(data, width, height, width - searchW, height - searchH, searchW, searchH, darkThreshold);

  const corners = [tl, tr, bl, br].filter(Boolean);

  // Need all 4 corners for homography
  if (corners.length < 4) {
    return null;
  }

  // Compute confidence based on corner density (more dark pixels = stronger signal)
  const densities = [tl, tr, bl, br].map(c => c.density);
  const avgDensity = densities.reduce((s, d) => s + d, 0) / densities.length;

  return {
    corners: corners.map(c => ({ x: c.x, y: c.y })),
    method: 'corner-search',
    confidence: avgDensity
  };
}

/**
 * Detect the centroid of the largest dark cluster in a corner region.
 * @param {Uint8ClampedArray} data - Grayscale pixel data
 * @param {number} width - Image width in pixels
 * @param {number} height - Image height in pixels
 * @param {number} startX - Region left edge (x)
 * @param {number} startY - Region top edge (y)
 * @param {number} regionW - Region width
 * @param {number} regionH - Region height
 * @param {number} darkThreshold - Pixels below this are "dark"
 * @returns {{x: number, y: number, density: number} | null}
 */
function detectCornerRegion(data, width, height, startX, startY, regionW, regionH, darkThreshold) {
  // Scan region, collect dark pixels, and track which are visited.
  const darkMask = new Uint8Array(regionW * regionH);
  const darkPixels = [];

  for (let y = 0; y < regionH; y++) {
    for (let x = 0; x < regionW; x++) {
      if (data[(startY + y) * width + (startX + x)] <= darkThreshold) {
        darkMask[y * regionW + x] = 1;
        darkPixels.push({ x, y });
      }
    }
  }

  if (darkPixels.length === 0) {
    return null;
  }

  // True connected-components clustering (4-connectivity, iterative). The largest
  // component is the candidate marker; a real marker is a compact dark square, so
  // a component spanning the whole region is rejected as background (e.g. all-black).
  const visited = new Uint8Array(regionW * regionH);
  const stack = [];
  let bestCount = 0;
  let bestSumX = 0;
  let bestSumY = 0;

  for (let i = 0; i < darkPixels.length; i++) {
    const start = darkPixels[i];
    if (visited[start.y * regionW + start.x]) continue;

    stack.push([start.x, start.y]);
    visited[start.y * regionW + start.x] = 1;
    let count = 0;
    let sumX = 0;
    let sumY = 0;

    while (stack.length) {
      const [cx, cy] = stack.pop();
      count++;
      sumX += cx;
      sumY += cy;

      const neighbors = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1]
      ];
      for (let n = 0; n < neighbors.length; n++) {
        const [nx, ny] = neighbors[n];
        const inRegion = nx >= 0 && ny >= 0 && nx < regionW && ny < regionH;
        const dark = inRegion && darkMask[ny * regionW + nx];
        const unvisited = !visited[ny * regionW + nx];
        if (dark && unvisited) {
          visited[ny * regionW + nx] = 1;
          stack.push([nx, ny]);
        }
      }
    }

    if (count > bestCount) {
      bestCount = count;
      bestSumX = sumX;
      bestSumY = sumY;
    }
  }

  // Reject components that fill the region (all-black / full occlusion).
  if (bestCount >= regionW * regionH * 0.5) {
    return null;
  }

  const centroid = {
    x: bestSumX / bestCount,
    y: bestSumY / bestCount
  };

  const totalPixels = regionW * regionH;
  const density = darkPixels.length / totalPixels;

  return { x: centroid.x + startX, y: centroid.y + startY, density };
}

/**
 * Compute the centroid of a set of pixels.
 * @param {Array<{x: number, y: number}>} pixels
 * @returns {{x: number, y: number}}
 */
function computeCentroid(pixels) {
  const n = pixels.length;
  const sumX = pixels.reduce((s, p) => s + p.x, 0);
  const sumY = pixels.reduce((s, p) => s + p.y, 0);
  return { x: sumX / n, y: sumY / n };
}

/**
 * Validate that four corners form a reasonable quadrilateral.
 * Rejects degenerate configurations (collinear, inverted, etc.).
 *
 * @param {Array<{x: number, y: number}>} corners - 4 corners [TL, TR, BL, BR]
 * @param {number} sheetWidth - Expected sheet width
 * @param {number} sheetHeight - Expected sheet height
 * @returns {{ valid: boolean, reason?: string }}
 */
function validateCornerCorners(corners, sheetWidth, sheetHeight) {
  if (corners.length !== 4) {
    return { valid: false, reason: 'Expected 4 corners, got ' + corners.length };
  }

  const [tl, tr, bl, br] = corners;

  // Check ordering: TL should be top-left, BR should be bottom-right
  if (tl.x > tr.x) return { valid: false, reason: 'TL/TR ordering incorrect' };
  if (bl.x > br.x) return { valid: false, reason: 'BL/BR ordering incorrect' };
  if (tl.y > bl.y) return { valid: false, reason: 'TL/BL ordering incorrect' };
  if (tr.y > br.y) return { valid: false, reason: 'TR/BR ordering incorrect' };

  // Check that corners are within reasonable bounds
  const margin = Math.min(sheetWidth, sheetHeight) * 0.05;
  if (tl.x < margin || tl.y < margin) return { valid: false, reason: 'TL too close to edge' };
  if (tr.x > sheetWidth - margin || tr.y < margin) return { valid: false, reason: 'TR too close to edge' };
  if (bl.x < margin || bl.y > sheetHeight - margin) return { valid: false, reason: 'BL too close to edge' };
  if (br.x > sheetWidth - margin || br.y > sheetHeight - margin) return { valid: false, reason: 'BR too close to edge' };

  // Check for reasonable aspect ratio
  const w = Math.abs(br.x - tl.x);
  const h = Math.abs(br.y - tl.y);
  if (w < h * 0.3 || h < w * 0.3) return { valid: false, reason: 'Invalid aspect ratio' };

  return { valid: true };
}

export {
  detectCorners,
  validateCornerCorners,
  CORNER_SEARCH_FRACTION,
  CORNER_SEARCH_MAX,
  computeCentroid
};
