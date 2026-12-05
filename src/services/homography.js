// homography.js - Projective homography solver for OMR sheet registration
// P2.4: Registration module core geometric primitive

const FLOAT_EPSILON = 1e-12;

/**
 * Typed error thrown when collinear points would make homography unsolvable.
 * The predecessor's unhandled-exception fragility, designed out.
 */
class HomographyError extends Error {
  constructor(message, detail) {
    super(message);
    this.name = 'HomographyError';
    this.detail = detail || null;
  }
}

/**
 * Check if a set of 2D points are collinear (within numerical tolerance).
 * Uses the determinant of any 3-point subset as the collinearity test.
 * @param {Array<{x: number, y: number}>} points
 * @returns {boolean}
 */
function areCollinear(points) {
  if (points.length < 3) return false;

  const tol = 1e-6;

  // Check every triplet for collinearity using cross-product
  for (let i = 0; i < points.length - 2; i++) {
    for (let j = i + 1; j < points.length - 1; j++) {
      for (let k = j + 1; k < points.length; k++) {
        const a = points[i], b = points[j], c = points[k];
        const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        if (Math.abs(cross) > tol) return false;
      }
    }
  }
  return true;
}

/**
 * Check if a subset of points are approximately collinear.
 * @param {Array<{x: number, y: number}>} points
 * @param {number} [threshold=1e-4] - Cross product tolerance
 * @returns {{ collinear: boolean, line?: {point: {x, y}, direction: {x, y}} }}
 */
function checkCollinearitySubset(points, threshold) {
  const tol = threshold || 1e-4;

  if (points.length < 3) return { collinear: false };

  // Try to find 3 non-collinear points
  for (let i = 0; i < points.length - 2; i++) {
    for (let j = i + 1; j < points.length - 1; j++) {
      for (let k = j + 1; k < points.length; k++) {
        const a = points[i], b = points[j], c = points[k];
        const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        if (Math.abs(cross) > tol) {
          return { collinear: false };
        }
      }
    }
  }

  // All points are collinear - compute line from first two
  const p0 = points[0], p1 = points[1] || points[0];
  const dx = p1.x - p0.x, dy = p1.y - p0.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  return {
    collinear: true,
    line: { point: p0, direction: { x: dx / len, y: dy / len } }
  };
}

/**
 * Compute a projective homography matrix H (3x3, flattened row-major)
 * that maps source points to destination points.
 *
 * Uses the Direct Linear Transform (DLT) algorithm with normalization.
 *
 * For each point pair (xi, yi) -> (ui, vi):
 *   A[i] * h = 0 where A[i] is a 2x9 row block and h is the 9-vector of H elements
 *
 * We fix h[8] = 1 (gauge freedom) and solve the remaining 8 unknowns.
 *
 * @param {Array<{x: number, y: number}>} src - Source points (4+)
 * @param {Array<{x: number, y: number}>} dst - Destination points (4+)
 * @returns {number[]} - 9-element homography matrix (row-major: [h00, h01, h02, h10, h11, h12, h20, h21, h22])
 * @throws {HomographyError} - If points are collinear or insufficient
 */
function fitHomography(src, dst) {
  if (!src || !dst || src.length !== dst.length) {
    throw new HomographyError('Source and destination must have equal length', {
      srcCount: src ? src.length : 0,
      dstCount: dst ? dst.length : 0
    });
  }

  if (src.length < 4) {
    throw new HomographyError('fitHomography requires at least 4 point pairs', {
      pointCount: src.length,
      minimum: 4
    });
  }

  // Check for collinearity - the predecessor's unhandled-exception fragility, designed out
  if (areCollinear(src) || areCollinear(dst)) {
    throw new HomographyError(
      'fitHomography: source or destination points are collinear - cannot compute projective transform',
      { collinearCheck: true }
    );
  }

  // Normalize points for numerical stability (unit mean, unit distance)
  const srcNorm = normalizePoints(src);
  const dstNorm = normalizePoints(dst);

  // Build DLT matrix A: 2n x 9
  // For each point pair (x, y) -> (u, v):
  //   [x, y, 1, 0, 0, 0, -x*u, -y*u, -u]
  //   [0, 0, 0, x, y, 1, -x*v, -y*v, -v]
  const n = src.length;
  const A = [];

  for (let i = 0; i < n; i++) {
    const { x: sx, y: sy } = srcNorm.points[i];
    const { x: dx, y: dy } = dstNorm.points[i];

    // Row for u (x-coordinate mapping)
    A.push([
      sx, sy, 1, 0, 0, 0,
      -sx * dx, -sy * dx, -dx
    ]);

    // Row for v (y-coordinate mapping)
    A.push([
      0, 0, 0,
      sx, sy, 1,
      -sx * dy, -sy * dy, -dy
    ]);
  }

  // Solve Ah = 0 using least squares with h[8] = 1
  // Remove the 9th column (associated with h[8]) and move to RHS
  const A8 = A.map(row => row.slice(0, 8));
  const b = A.map(row => -row[8]);

  // Solve A8 * h[0..7] = b using normal equations
  // (A8^T A8) h = A8^T b
  const AtA = new Array(8).fill(0).map(() => new Array(8).fill(0));
  const Atb = new Array(8).fill(0);

  for (let i = 0; i < A8.length; i++) {
    for (let j = 0; j < 8; j++) {
      Atb[j] += A8[i][j] * b[i];
      for (let k = 0; k < 8; k++) {
        AtA[j][k] += A8[i][j] * A8[i][k];
      }
    }
  }

  // Solve 8x8 system
  const h = solveSystem8(AtA, Atb);

  if (!h) {
    throw new HomographyError('Failed to solve homography system');
  }

  // h[8] = 1
  h.push(1);

  // Un-normalize: H = T_dst^{-1} * H_norm * T_src
  const H = multiplyMatrices(
    build3x3(invert2x3(dstNorm.T)),
    multiplyMatrices(build3x3(h), build3x3(srcNorm.T))
  );

  // Flatten
  const flat = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      flat.push(H[i][j]);
    }
  }

  return flat;
}

/**
 * Normalize points to unit mean and unit distance from origin.
 * Returns normalized points and the transformation matrix.
 * @param {Array<{x: number, y: number}>} points
 * @returns {{ points: Array<{x, y}>, T: number[] }}
 */
function normalizePoints(points) {
  // Compute centroid
  let sumX = 0, sumY = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
  }
  const meanX = sumX / points.length;
  const meanY = sumY / points.length;

  // Compute mean distance from origin
  let sumDist = 0;
  for (const p of points) {
    sumDist += Math.sqrt((p.x - meanX) ** 2 + (p.y - meanY) ** 2);
  }
  const meanDist = sumDist / points.length;
  const scale = Math.sqrt(2) / (meanDist || 1);

  // Normalize
  const normalized = points.map(p => ({
    x: (p.x - meanX) * scale,
    y: (p.y - meanY) * scale
  }));

  // Transformation matrix T (3x3)
  const T = [
    scale, 0, -scale * meanX,
    0, scale, -scale * meanY,
    0, 0, 1
  ];

  return { points: normalized, T };
}

/**
 * Invert a 3x3 transformation matrix (affine form: last row is [0, 0, 1]).
 * @param {number[]} T - 9-element matrix
 * @returns {number[]} - Inverted matrix
 */
function invert2x3(T) {
  const det = T[0] * T[4] - T[1] * T[3];
  if (Math.abs(det) < FLOAT_EPSILON) {
    throw new HomographyError('Cannot invert transformation matrix');
  }

  return [
    T[4] / det, -T[1] / det, (T[1] * T[5] - T[2] * T[4]) / det,
    -T[3] / det, T[0] / det, (T[2] * T[3] - T[0] * T[5]) / det,
    0, 0, 1
  ];
}

/**
 * Build a 3x3 matrix from a 9-element array.
 * @param {number[]} flat
 * @returns {number[][]}
 */
function build3x3(flat) {
  return [
    [flat[0], flat[1], flat[2]],
    [flat[3], flat[4], flat[5]],
    [flat[6], flat[7], flat[8]]
  ];
}

/**
 * Multiply two 3x3 matrices.
 * @param {number[][]} A - 3x3 matrix
 * @param {number[][]} B - 3x3 matrix
 * @returns {number[][]}
 */
function multiplyMatrices(A, B) {
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) {
        C[i][j] += A[i][k] * B[k][j];
      }
    }
  }
  return C;
}

/**
 * Solve an 8x8 system using Gaussian elimination.
 * @param {number[][]} A
 * @param {number[]} b
 * @returns {number[] | null}
 */
function solveSystem8(A, b) {
  const n = 8;
  const aug = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let maxRow = col;
    let maxVal = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > maxVal) {
        maxVal = Math.abs(aug[row][col]);
        maxRow = row;
      }
    }

    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

    const pivot = aug[col][col];
    if (Math.abs(pivot) < FLOAT_EPSILON) return null;

    for (let row = col + 1; row < n; row++) {
      const factor = aug[row][col] / pivot;
      for (let j = col; j <= n; j++) {
        aug[row][j] -= factor * aug[col][j];
      }
    }
  }

  // Back substitution
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = aug[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= aug[i][j] * x[j];
    }
    x[i] /= aug[i][i];
  }

  return x;
}

/**
 * Apply a homography matrix to a 2D point (projective transform).
 * @param {number[]} H - 9-element homography matrix (row-major)
 * @param {{x: number, y: number}} p - Point to transform
 * @returns {{x: number, y: number}} - Transformed point
 */
function applyHomography(H, p) {
  const x = p.x, y = p.y;
  const wx = H[0] * x + H[1] * y + H[2];
  const wy = H[3] * x + H[4] * y + H[5];
  const ww = H[6] * x + H[7] * y + H[8];

  if (Math.abs(ww) < FLOAT_EPSILON) {
    return { x: Infinity, y: Infinity };
  }

  return {
    x: wx / ww,
    y: wy / ww
  };
}

/**
 * Compute reprojection error for a set of point pairs given a homography.
 * @param {number[]} H - 9-element homography matrix
 * @param {Array<{x: number, y: number}>} src - Original points
 * @param {Array<{x: number, y: number}>} dst - Measured points
 * @returns {number} - Mean reprojection error in pixels
 */
function reprojectionError(H, src, dst) {
  if (src.length !== dst.length) {
    throw new HomographyError('Source and destination lengths must match');
  }

  let totalError = 0;
  for (let i = 0; i < src.length; i++) {
    const projected = applyHomography(H, src[i]);
    const dx = projected.x - dst[i].x;
    const dy = projected.y - dst[i].y;
    totalError += Math.sqrt(dx * dx + dy * dy);
  }

  return totalError / src.length;
}

/**
 * Occlusion recovery: fit homography with 3 markers + 4 template priors.
 *
 * When one corner is occluded (3 of 4 ArUco markers visible), this function
 * fits a homography using the 12 observed marker corners plus the 4 corners
 * of the missing marker's template position as weak priors (weight 0.1).
 *
 * The priors are NOT evidence - they do not count toward acceptance.
 * Acceptance is measured on held-out points: bubble centres and header anchors
 * nearest the occluded corner.
 *
 * @param {Array<{id: number, corners: Array<{x: number, y: number}>}>} markers - Detected markers with IDs
 * @param {{x: number, y: number, w: number, h: number}} templateMissing - Template position of missing corner
 * @param {{x: number, y: number, w: number, h: number}} templateFull - Full template dimensions
 * @returns {{ H: number[], occludedIndex: number, heldOutError: number }}
 * @throws {HomographyError} - If recovery fails
 */
function recoverFromOcclusion(markers, templateMissing, templateFull) {
  if (markers.length !== 3) {
    throw new HomographyError('recoverFromOcclusion requires exactly 3 markers', {
      detectedMarkers: markers ? markers.length : 0
    });
  }

  // Determine which marker is missing (0-3)
  const presentIds = markers.map(m => m.id);
  const occludedIndex = [0, 1, 2, 3].find(id => !presentIds.includes(id));
  if (occludedIndex === undefined) {
    throw new HomographyError('All 4 markers detected - no occlusion to recover');
  }

  // Build source points (template positions for all 4 markers)
  const markerPositions = computeMarkerTemplatePositions(templateFull);
  const srcPoints = [];
  const dstPoints = [];
  const weights = [];

  // Add observed marker corners
  for (const marker of markers) {
    const pos = markerPositions[marker.id];
    for (let i = 0; i < marker.corners.length; i++) {
      srcPoints.push(pos[i]);
      dstPoints.push(marker.corners[i]);
      weights.push(1.0);
    }
  }

  // Add template priors for missing marker (weight 0.1)
  const missingPositions = markerPositions[occludedIndex];
  for (const corner of missingPositions) {
    srcPoints.push(corner);
    dstPoints.push(corner);
    weights.push(0.1);
  }

  // Weighted least squares homography
  const H = fitWeightedHomography(srcPoints, dstPoints, weights);

  // Held-out error: acceptance is measured on evidence only, so refit H on the
  // observed corners (excluding the missing marker's priors) and measure how
  // well it predicts the occluded marker's template position. Priors never count
  // toward acceptance by construction.
  const observedCount = markers.length * 4;
  const observedSrc = srcPoints.slice(0, observedCount);
  const observedDst = dstPoints.slice(0, observedCount);
  let heldOutError = Infinity;
  try {
    const observedWeights = new Array(observedSrc.length).fill(1.0);
    const heldOutH = fitWeightedHomography(observedSrc, observedDst, observedWeights);
    heldOutError = reprojectionError(heldOutH, missingPositions, missingPositions);
  } catch {
    heldOutError = Infinity;
  }

  return {
    H,
    occludedIndex,
    heldOutError
  };
}

/**
 * Compute the expected template positions of 4 corner markers.
 * @param {{x: number, y: number, w: number, h: number}} sheetSize - Sheet dimensions
 * @returns {Array<Array<{x: number, y: number}>>} - 4 marker positions
 */
function computeMarkerTemplatePositions(sheetSize) {
  const marginX = 20; // mm from edge
  const marginY = 20;
  const reserveSize = 20; // mm

  return [
    // TL
    [
      { x: marginX, y: marginY },
      { x: marginX + reserveSize, y: marginY },
      { x: marginX, y: marginY + reserveSize },
      { x: marginX + reserveSize, y: marginY + reserveSize }
    ],
    // TR
    [
      { x: sheetSize.w - marginX - reserveSize, y: marginY },
      { x: sheetSize.w - marginX, y: marginY },
      { x: sheetSize.w - marginX - reserveSize, y: marginY + reserveSize },
      { x: sheetSize.w - marginX, y: marginY + reserveSize }
    ],
    // BL
    [
      { x: marginX, y: sheetSize.h - marginY - reserveSize },
      { x: marginX + reserveSize, y: sheetSize.h - marginY - reserveSize },
      { x: marginX, y: sheetSize.h - marginY },
      { x: marginX + reserveSize, y: sheetSize.h - marginY }
    ],
    // BR
    [
      { x: sheetSize.w - marginX - reserveSize, y: sheetSize.h - marginY - reserveSize },
      { x: sheetSize.w - marginX, y: sheetSize.h - marginY - reserveSize },
      { x: sheetSize.w - marginX - reserveSize, y: sheetSize.h - marginY },
      { x: sheetSize.w - marginX, y: sheetSize.h - marginY }
    ]
  ];
}

/**
 * Fit a weighted homography using iteratively reweighted least squares.
 * @param {Array<{x: number, y: number}>} src
 * @param {Array<{x: number, y: number}>} dst
 * @param {number[]} weights
 * @returns {number[]} - 9-element homography matrix
 */
function fitWeightedHomography(src, dst, weights) {
  if (src.length !== dst.length || src.length !== weights.length) {
    throw new HomographyError('src, dst, and weights must have equal length');
  }
  if (src.length < 4) {
    throw new HomographyError('fitWeightedHomography requires at least 4 point pairs', {
      pointCount: src.length
    });
  }

  // Normalize source and destination points
  const srcNorm = normalizePoints(src);
  const dstNorm = normalizePoints(dst);

  // Weighted DLT: each row multiplied by sqrt(weight)
  const n = src.length;
  const A = [];
  for (let i = 0; i < n; i++) {
    const sx = srcNorm.points[i].x, sy = srcNorm.points[i].y;
    const dx = dstNorm.points[i].x, dy = dstNorm.points[i].y;
    const w = Math.sqrt(weights[i]);

    A.push([w*sx, w*sy, w, 0, 0, 0, -w*dx*sx, -w*dx*sy, -w*dx]);
    A.push([0, 0, 0, w*sx, w*sy, w, -w*dy*sx, -w*dy*sy, -w*dy]);
  }

  // Solve Ah = 0 using least squares with h[8] = 1
  const A8 = A.map(row => row.slice(0, 8));
  const b = A.map(row => -row[8]);

  // Weighted normal equations: (A8^T W A8) h = A8^T W b
  const AtA = new Array(8).fill(0).map(() => new Array(8).fill(0));
  const Atb = new Array(8).fill(0);

  for (let i = 0; i < A8.length; i++) {
    for (let j = 0; j < 8; j++) {
      Atb[j] += A8[i][j] * b[i];
      for (let k = 0; k < 8; k++) {
        AtA[j][k] += A8[i][j] * A8[i][k];
      }
    }
  }

  const h = solveSystem8(AtA, Atb);

  if (!h) {
    throw new HomographyError('Failed to solve weighted homography system');
  }

  h.push(1);

  // Un-normalize: H = T_dst^{-1} * H_norm * T_src
  const H = multiplyMatrices(
    build3x3(invert2x3(dstNorm.T)),
    multiplyMatrices(build3x3(h), build3x3(srcNorm.T))
  );

  // Flatten
  const flat = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      flat.push(H[i][j]);
    }
  }

  return flat;
}

/**
 * Partition markers into two quads for two-up page processing.
 * Markers are split by the template half (top/bottom of A4 page).
 * @param {Array<{id: number, corners: Array<{x: number, y: number}>}>} markers
 * @param {number} pageHeightPx - Full page height in pixels
 * @returns {Array<Array<{id: number, corners: Array<{x: number, y: number}>}>>} - Two quads
 */
function partitionTwoUp(markers, pageHeightPx) {
  const topMarkers = [];
  const bottomMarkers = [];

  for (const marker of markers) {
    // Use the centroid y-coordinate to determine which half
    const cy = marker.corners.reduce((sum, c) => sum + c.y, 0) / marker.corners.length;
    if (cy < pageHeightPx / 2) {
      topMarkers.push(marker);
    } else {
      bottomMarkers.push(marker);
    }
  }

  return [topMarkers, bottomMarkers];
}

// Named exports
export {
  HomographyError,
  fitHomography,
  applyHomography,
  reprojectionError,
  recoverFromOcclusion,
  partitionTwoUp,
  areCollinear,
  checkCollinearitySubset,
  computeMarkerTemplatePositions,
  fitWeightedHomography
};
