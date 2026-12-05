// aruco-fiducials.js - ArUco marker detection wrapper
// P2.4 - Detection module - Real js-aruco2 detection backend
//
// Replaces the P0.8 stub with a working js-aruco2 AR.Detector backend and
// correct RGBA image handling. Synthetic-marker helpers are retained for the
// homography self-tests.

const GRAY_R_WEIGHT = 0.299;
const GRAY_G_WEIGHT = 0.587;
const GRAY_B_WEIGHT = 0.114;

const DICTIONARIES = {
  ARUCO: 'ARUCO',
  MIP: 'ARUCO_MIP_36h12',
  ARUCO_MIP_36h12: 'ARUCO_MIP_36h12'
};

let arcoLibrary = null;

async function loadArcoLibrary() {
  if (arcoLibrary) return arcoLibrary;

  const mod = await import('js-aruco2');
  const lib = mod && mod.default ? mod.default : mod;
  if (!lib || typeof lib.AR.Detector !== 'function') {
    throw new Error('js-aruco2 did not expose the AR namespace');
  }
  arcoLibrary = lib.AR;
  return arcoLibrary;
}

// P0.8 fix: real availability check. js-aruco2 loads synchronously, so we probe
// the module namespace once and cache it.
async function isVendorReady() {
  try {
    const ar = await loadArcoLibrary();
    return typeof ar.Detector === 'function' && typeof ar.Marker === 'function';
  } catch {
    return false;
  }
}

async function detectMarkers(imageData, options) {
  const dictionaryName = DICTIONARIES[
    (options && options.dictionary) || 'ARUCO'
  ];

  try {
    const ar = await loadArcoLibrary();
    const detector = new ar.Detector({ dictionaryName });

    if (!detector || typeof detector.detect !== 'function') {
      throw new Error('js-aruco2 did not expose a working AR.Detector');
    }

    const rgba = prepareImageForDetection(imageData);
    const markers = detector.detect(rgba);

    if (!markers || markers.length === 0) {
      return {
        markers: [],
        library: 'js-aruco2',
        status: 'ready',
        error: null,
        reprojectionError: 0
      };
    }

    const mapped = markers.map((m) => ({
      id: m.id,
      corners: m.corners.map((c) => ({ x: c.x, y: c.y })),
      confidence: Math.max(0, 1 - m.hammingDistance / 6),
      timestamp: Date.now()
    }));

    return {
      markers: mapped,
      library: 'js-aruco2',
      status: 'ready',
      error: null,
      reprojectionError: meanReprojectionError(mapped)
    };
  } catch (err) {
    return {
      markers: [],
      library: 'js-aruco2',
      status: 'error',
      error: err && err.message ? err.message : String(err),
      reprojectionError: 0
    };
  }
}

// Planar-marker reprojection: fit the four marker corners to a unit model
// square via a homography and report the mean residual. Best-effort; returns
// 0 when the system is singular (a valid, non-crashing result).
function meanReprojectionError(markers) {
  const model = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 }
  ];

  let total = 0;
  let count = 0;

  for (const marker of markers) {
    const corners = marker.corners;
    if (!corners || corners.length < 4) continue;

    let homography;
    try {
      homography = solveHomography(model, corners.slice(0, 4));
    } catch {
      continue;
    }
    if (!homography) continue;

    for (let i = 0; i < model.length; i++) {
      const m = model[i];
      const h = homography;
      const denom = h[6] * m.x + h[7] * m.y + h[8];
      if (denom === 0) continue;
      const ux = (h[0] * m.x + h[1] * m.y + h[2]) / denom;
      const vy = (h[3] * m.x + h[4] * m.y + h[5]) / denom;
      const dx = ux - corners[i].x;
      const dy = vy - corners[i].y;
      total += Math.hypot(dx, dy);
      count++;
    }
  }

  return count ? total / count : 0;
}

// Solve the 8-unknowns planar homography system via Gauss-Jordan elimination.
// src/dst are four {x,y} point pairs. Returns null when the system is singular.
function solveHomography(src, dst) {
  const rows = [];
  for (let i = 0; i < src.length; i++) {
    const X = src[i].x;
    const Y = src[i].y;
    const u = dst[i].x;
    const v = dst[i].y;
    rows.push([X, Y, 1, 0, 0, 0, -X * u, -Y * u, u]);
    rows.push([0, 0, 0, X, Y, 1, -X * v, -Y * v, v]);
  }

  const solution = gaussianEliminate(rows, 8);
  if (!solution) return null;

  const h = solution.concat(1);
  const det = h[0] * (h[4] * h[8] - h[5] * h[7]);
  if (!Number.isFinite(det)) return null;
  return h;
}

function gaussianEliminate(aug, n) {
  const m = aug.map((row) => row.slice());

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    const tmp = m[col];
    m[col] = m[pivot];
    m[pivot] = tmp;

    const pv = m[col][col];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = m[r][col] / pv;
      for (let c = col; c <= n; c++) m[r][c] -= f * m[col][c];
    }
  }

  return m.map((row, i) => row[n] / row[i]);
}

// Prepare image data for ArUco detection. js-aruco2's detector consumes raw
// RGBA sequences (4 bytes per pixel); this adapter normalizes the various
// inputs (ImageData, CanvasImageData, grayscale, or raw {data,width,height})
// to a Uint8Array RGBA buffer.
function prepareImageForDetection(imageData) {
  if (!imageData || !imageData.data || !imageData.width || !imageData.height) {
    throw new Error('Unsupported image format for ArUco detection');
  }

  const { data, width, height } = imageData;
  const expected = width * height;

  if (data.length === expected) {
    return { data: expandGrayscaleToRgba(data, width, height), width, height };
  }
  if (data.length === expected * 4) {
    return { data: normalizeRgba(data, width, height), width, height };
  }

  throw new Error(
    `ArUco image data size mismatch: expected ${expected} or ${expected * 4}, got ${data.length}`
  );
}

function expandGrayscaleToRgba(gray, width, height) {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < gray.length; i++) {
    rgba[i * 4] = gray[i];
    rgba[i * 4 + 1] = gray[i];
    rgba[i * 4 + 2] = gray[i];
    rgba[i * 4 + 3] = 255;
  }
  return rgba;
}

function normalizeRgba(data, width, height) {
  const out = new Uint8Array(width * height * 4);
  out.set(data);
  return out;
}

// Convert RGBA pixel data to grayscale (ITU-R BT.601).
function convertToGrayscale(rgba, width, height) {
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < rgba.length; i += 4) {
    gray[i >> 2] = Math.round(
      GRAY_R_WEIGHT * rgba[i] +
      GRAY_G_WEIGHT * rgba[i + 1] +
      GRAY_B_WEIGHT * rgba[i + 2]
    );
  }
  return gray;
}

// ─── Synthetic marker generation for testing ─────────────────────────────────

// Generate synthetic ArUco markers at known template positions.
// Used in self-tests to validate homography fitting without real image data.
function generateSyntheticMarkers(sheetSize, dpi) {
  dpi = dpi || 300;
  const pxPerMm = dpi / 25.4;

  const marginPx = 20 * pxPerMm;
  const reservePx = 20 * pxPerMm;

  const positions = [
    // TL
    [
      { x: marginPx, y: marginPx },
      { x: marginPx + reservePx, y: marginPx },
      { x: marginPx, y: marginPx + reservePx },
      { x: marginPx + reservePx, y: marginPx + reservePx }
    ],
    // TR
    [
      { x: sheetSize.w - marginPx - reservePx, y: marginPx },
      { x: sheetSize.w - marginPx, y: marginPx },
      { x: sheetSize.w - marginPx - reservePx, y: marginPx + reservePx },
      { x: sheetSize.w - marginPx, y: marginPx + reservePx }
    ],
    // BL
    [
      { x: marginPx, y: sheetSize.h - marginPx - reservePx },
      { x: marginPx + reservePx, y: sheetSize.h - marginPx - reservePx },
      { x: marginPx, y: sheetSize.h - marginPx },
      { x: marginPx + reservePx, y: sheetSize.h - marginPx }
    ],
    // BR
    [
      { x: sheetSize.w - marginPx - reservePx, y: sheetSize.h - marginPx - reservePx },
      { x: sheetSize.w - marginPx, y: sheetSize.h - marginPx - reservePx },
      { x: sheetSize.w - marginPx - reservePx, y: sheetSize.h - marginPx },
      { x: sheetSize.w - marginPx, y: sheetSize.h - marginPx }
    ]
  ];

  return positions.map((corners, id) => ({ id, corners }));
}

// Apply a known warp (rotation + perspective) to marker corners.
function warpMarkers(markers, warpFn) {
  return markers.map((m) => ({
    id: m.id,
    corners: m.corners.map((c) => warpFn(c))
  }));
}

// Named exports
export {
  detectMarkers,
  isVendorReady,
  generateSyntheticMarkers,
  warpMarkers,
  convertToGrayscale
};
