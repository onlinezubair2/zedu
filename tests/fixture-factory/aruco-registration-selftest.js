// aruco-registration-selftest.js - P2.4 Registration module verification
// Tests homography fitting, occlusion recovery, held-out error, two-up partition,
// non-planar detection, and legacy fallback

import assert from 'node:assert';
import {
  HomographyError,
  fitHomography,
  applyHomography,
  reprojectionError,
  recoverFromOcclusion,
  partitionTwoUp,
  areCollinear,
  checkCollinearitySubset
} from '../../src/services/homography.js';
import {
  registerSheet,
  computeTemplateMarkerPositions,
  NON_PLANAR_INITIAL_THRESHOLD,
  computeHeldOutError,
  registerTwoUpCase
} from '../../src/services/registration.js';
import {
  generateSyntheticMarkers,
  warpMarkers
} from '../../src/services/aruco-fiducials.js';
import {
  detectCorners,
  validateCornerCorners
} from '../../src/services/corner-search.js';

// Test parameters
const DPI = 300;
const PX_PER_MM = DPI / 25.4;
const SHEET_W_MM = 210; // A4 width
const SHEET_H_MM = 297; // A4 height
const SHEET_W = Math.round(SHEET_W_MM * PX_PER_MM);
const SHEET_H = Math.round(SHEET_H_MM * PX_PER_MM);
const RESERVE_MM = 20;
const MARGIN_MM = 20;

// Acceptance thresholds (px at 300 dpi)
const REPROJECTION_ERROR_THRESHOLD = 2; // Full case: <= 2 px
const OCCLUSION_HELD_OUT_THRESHOLD = 3; // Occluded case: <= 3 px
const NON_PLANAR_THRESHOLD = 4; // Non-planar: > 4 px routes to review

let passed = 0;
let failed = 0;
let total = 0;
const pending = [];

function test(name, fn) {
  total++;
  const p = Promise.resolve().then(fn).then(
    () => {
      passed++;
      console.log(`  ✓ ${name}`);
    },
    (err) => {
      failed++;
      console.log(`  ✗ ${name}`);
      console.log(`    ${err.message}`);
    }
  );
  pending.push(p);
}

console.log('\n═══════════════════════════════════════════════════════════');
console.log('  P2.4 ArUco Registration Self-Test');
console.log('═══════════════════════════════════════════════════════════\n');

// ─── Test Suite: Homography Error ─────────────────────────────

console.log('  [HomographyError]');

test('HomographyError is a typed Error', () => {
  const err = new HomographyError('test', { detail: 'value' });
  assert(err instanceof Error);
  assert.strictEqual(err.name, 'HomographyError');
  assert.deepStrictEqual(err.detail, { detail: 'value' });
});

test('HomographyError carries message', () => {
  const err = new HomographyError('collinear points detected');
  assert.strictEqual(err.message, 'collinear points detected');
});

// ─── Test Suite: Collinearity Detection ────────────────────────

console.log('\n  [Collinearity]');

test('areCollinear returns false for non-collinear points', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 }
  ];
  assert.strictEqual(areCollinear(points), false);
});

test('areCollinear returns true for collinear points', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 50, y: 50 },
    { x: 100, y: 100 }
  ];
  assert.strictEqual(areCollinear(points), true);
});

test('areCollinear returns false for fewer than 3 points', () => {
  assert.strictEqual(areCollinear([{ x: 0, y: 0 }]), false);
  assert.strictEqual(areCollinear([]), false);
});

test('checkCollinearitySubset returns line info for collinear points', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 50, y: 50 },
    { x: 100, y: 100 }
  ];
  const result = checkCollinearitySubset(points);
  assert.strictEqual(result.collinear, true);
  assert.ok(result.line);
  assert.ok(result.line.point);
  assert.ok(result.line.direction);
});

test('checkCollinearitySubset returns not collinear for non-collinear points', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 }
  ];
  const result = checkCollinearitySubset(points);
  assert.strictEqual(result.collinear, false);
});

// ─── Test Suite: Homography Fitting ────────────────────────────

console.log('\n  [Homography Fitting]');

function createIdentityTemplate() {
  const margin = MARGIN_MM * PX_PER_MM;
  const reserve = RESERVE_MM * PX_PER_MM;
  return [
    [
      { x: margin, y: margin },
      { x: margin + reserve, y: margin },
      { x: margin, y: margin + reserve },
      { x: margin + reserve, y: margin + reserve }
    ],
    [
      { x: SHEET_W - margin - reserve, y: margin },
      { x: SHEET_W - margin, y: margin },
      { x: SHEET_W - margin - reserve, y: margin + reserve },
      { x: SHEET_W - margin, y: margin + reserve }
    ],
    [
      { x: margin, y: SHEET_H - margin - reserve },
      { x: margin + reserve, y: SHEET_H - margin - reserve },
      { x: margin, y: SHEET_H - margin },
      { x: margin + reserve, y: SHEET_H - margin }
    ],
    [
      { x: SHEET_W - margin - reserve, y: SHEET_H - margin - reserve },
      { x: SHEET_W - margin, y: SHEET_H - margin - reserve },
      { x: SHEET_W - margin - reserve, y: SHEET_H - margin },
      { x: SHEET_W - margin, y: SHEET_H - margin }
    ]
  ];
}

test('fitHomography throws on fewer than 4 points', () => {
  const src = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 }
  ];
  const dst = [{ x: 10, y: 10 }, { x: 110, y: 10 }, { x: 10, y: 110 }];
  assert.throws(() => fitHomography(src, dst), HomographyError);
});

test('fitHomography throws on collinear source points', () => {
  const src = [
    { x: 0, y: 0 },
    { x: 50, y: 50 },
    { x: 100, y: 100 },
    { x: 150, y: 150 }
  ];
  const dst = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 }
  ];
  assert.throws(() => fitHomography(src, dst), HomographyError);
});

test('fitHomography throws on collinear destination points', () => {
  const src = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 }
  ];
  const dst = [
    { x: 0, y: 0 },
    { x: 50, y: 50 },
    { x: 100, y: 100 },
    { x: 150, y: 150 }
  ];
  assert.throws(() => fitHomography(src, dst), HomographyError);
});

test('fitHomography produces identity for identical points', () => {
  const src = [
    { x: 10, y: 20 },
    { x: 100, y: 20 },
    { x: 10, y: 100 },
    { x: 100, y: 100 }
  ];
  const dst = [...src];
  const H = fitHomography(src, dst);

  // Apply H to src and verify identity (within floating point tolerance)
  for (let i = 0; i < src.length; i++) {
    const result = applyHomography(H, src[i]);
    assert.ok(Math.abs(result.x - dst[i].x) < 1e-6, `x mismatch at point ${i}`);
    assert.ok(Math.abs(result.y - dst[i].y) < 1e-6, `y mismatch at point ${i}`);
  }

  // Verify H[8] ≈ 1
  assert.ok(Math.abs(H[8] - 1) < 1e-6, 'H[8] should equal 1');
});

test('fitHomography recovers rotation transform with reprojection <= 2px', () => {
  const angle = Math.PI / 6; // 30 degrees
  const cx = SHEET_W / 2;
  const cy = SHEET_H / 2;

  const src = createIdentityTemplate().map(m => m[0]); // First corners of each marker

  const dst = src.map(p => ({
    x: cx + (p.x - cx) * Math.cos(angle) - (p.y - cy) * Math.sin(angle),
    y: cy + (p.x - cx) * Math.sin(angle) + (p.y - cy) * Math.cos(angle)
  }));

  const H = fitHomography(src, dst);
  const error = reprojectionError(H, src, dst);

  assert.ok(error <= REPROJECTION_ERROR_THRESHOLD,
    `Reprojection error ${error.toFixed(2)} px exceeds ${REPROJECTION_ERROR_THRESHOLD} px threshold`);
});

test('fitHomography recovers perspective transform with reprojection <= 2px', () => {
  const src = createIdentityTemplate().map(m => m[0]);

  // Apply perspective warp
  const dst = src.map(p => ({
    x: p.x * 1.05 + 10,
    y: p.y * 0.95 + 5
  }));

  const H = fitHomography(src, dst);
  const error = reprojectionError(H, src, dst);

  assert.ok(error <= REPROJECTION_ERROR_THRESHOLD,
    `Reprojection error ${error.toFixed(2)} px exceeds ${REPROJECTION_ERROR_THRESHOLD} px threshold`);
});

test('fitHomography works with 5+ points (overdetermined)', () => {
  const src = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 },
    { x: 50, y: 50 }
  ];
  const dst = src.map(p => ({ x: p.x + 5, y: p.y + 5 }));

  const H = fitHomography(src, dst);
  const error = reprojectionError(H, src, dst);

  assert.ok(error < 0.1, `Overdetermined system error ${error.toFixed(4)} should be near zero`);
});

// ─── Test Suite: Homography Application ────────────────────────

console.log('\n  [Homography Application]');

test('applyHomography transforms a point correctly', () => {
  const H = [1, 0, 10, 0, 1, 20, 0, 0, 1]; // Translation by (10, 20)
  const result = applyHomography(H, { x: 5, y: 15 });
  assert.strictEqual(Math.abs(result.x - 15), 0);
  assert.strictEqual(Math.abs(result.y - 35), 0);
});

test('applyHomography handles division by near-zero', () => {
  const H = [0, 0, 0, 0, 0, 0, 1, 0, 0]; // Degenerate H with H[6]=1 makes ww=0 for (0,0)
  const result = applyHomography(H, { x: 0, y: 0 });
  assert.ok(result.x === Infinity || result.y === Infinity, `Expected Infinity but got ${JSON.stringify(result)}`);
});

// ─── Test Suite: Reprojection Error ────────────────────────────

console.log('\n  [Reprojection Error]');

test('reprojectionError returns zero for perfect fit', () => {
  const src = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 }
  ];
  const dst = [...src];
  const H = fitHomography(src, dst);
  const error = reprojectionError(H, src, dst);
  assert.ok(error < 0.001, `Perfect fit error ${error} should be near zero`);
});

test('reprojectionError returns positive value for imperfect fit', () => {
  // 5 points - a homography can perfectly fit at most 4 point pairs
  // so this system is overdetermined and won't fit perfectly
  const src = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 },
    { x: 50, y: 50 }
  ];
  // dst applies a non-homography transform (different scale per quadrant)
  const dst = [
    { x: 5, y: 5 },
    { x: 105, y: 10 },
    { x: 10, y: 100 },
    { x: 110, y: 105 },
    { x: 55, y: 55 }
  ];
  const H = fitHomography(src, dst);
  const error = reprojectionError(H, src, dst);
  assert.ok(error > 0.001, `Error should be positive but got ${error}`);
});

test('reprojectionError throws on length mismatch', () => {
  assert.throws(() => reprojectionError([1,2,3,0,1,0,0,0,1], [1, 2, 3], [1, 2]), HomographyError);
});

// ─── Test Suite: Occlusion Recovery ────────────────────────────

console.log('\n  [Occlusion Recovery]');

test('recoverFromOcclusion requires exactly 3 markers', () => {
  const template = { w: SHEET_W, h: SHEET_H };
  assert.throws(() => recoverFromOcclusion([], {}, template), HomographyError);
  assert.throws(() => recoverFromOcclusion([{ id: 0, corners: [] }], {}, template), HomographyError);
});

test('recoverFromOcclusion detects missing marker ID', () => {
  const template = { w: SHEET_W, h: SHEET_H };
  const templatePositions = computeTemplateMarkerPositions(template);

  const markers = [
    { id: 0, corners: templatePositions[0] },
    { id: 1, corners: templatePositions[1] },
    { id: 2, corners: templatePositions[2] }
  ];

  const missing = templatePositions[3];
  const result = recoverFromOcclusion(markers, missing, template);

  assert.strictEqual(result.occludedIndex, 3);
  assert.ok(result.H);
  assert.strictEqual(result.H.length, 9);
});

test('recoverFromOcclusion produces valid homography with 3+1 fit', () => {
  const template = { w: SHEET_W, h: SHEET_H };
  const templatePositions = computeTemplateMarkerPositions(template);

  const markers = [
    { id: 0, corners: templatePositions[0] },
    { id: 1, corners: templatePositions[1] },
    { id: 2, corners: templatePositions[2] }
  ];

  const missing = templatePositions[3];
  const result = recoverFromOcclusion(markers, missing, template);

  // The homography should be close to identity (since markers are at template positions)
  const src = templatePositions.map(m => m[0]);
  const dst = templatePositions.map(m => m[0]);

  // Remove the 4th source point (it was a prior, not evidence)
  src.pop();
  dst.pop();

  // Apply recovered H to remaining points
  let maxError = 0;
  for (let i = 0; i < src.length; i++) {
    const transformed = applyHomography(result.H, src[i]);
    const err = Math.sqrt(
      Math.pow(transformed.x - dst[i].x, 2) +
      Math.pow(transformed.y - dst[i].y, 2)
    );
    maxError = Math.max(maxError, err);
  }

  assert.ok(maxError < 1, `Recovered homography error ${maxError.toFixed(2)} should be < 1 px`);
});

test('recoverFromOcclusion with noisy markers still produces valid H', () => {
  const template = { w: SHEET_W, h: SHEET_H };
  const templatePositions = computeTemplateMarkerPositions(template);

  // Add noise to detected corners
  const noise = 1.5; // 1.5 px noise
  const noisyMarkers = [
    {
      id: 0,
      corners: templatePositions[0].map(c => ({ x: c.x + (Math.random() - 0.5) * noise, y: c.y + (Math.random() - 0.5) * noise }))
    },
    {
      id: 1,
      corners: templatePositions[1].map(c => ({ x: c.x + (Math.random() - 0.5) * noise, y: c.y + (Math.random() - 0.5) * noise }))
    },
    {
      id: 2,
      corners: templatePositions[2].map(c => ({ x: c.x + (Math.random() - 0.5) * noise, y: c.y + (Math.random() - 0.5) * noise }))
    }
  ];

  const missing = templatePositions[3];
  const result = recoverFromOcclusion(noisyMarkers, missing, template);

  assert.ok(result.H);
  assert.ok(result.H.length === 9);
});

// ─── Test Suite: Two-Up Partition ──────────────────────────────

console.log('\n  [Two-Up Partition]');

test('partitionTwoUp splits markers by page midpoint', () => {
  const pageHeight = SHEET_H;
  const markers = [
    { id: 0, corners: [{ x: 0, y: 50 }] }, // Top
    { id: 1, corners: [{ x: 100, y: 50 }] }, // Top
    { id: 2, corners: [{ x: 0, y: pageHeight - 50 }] }, // Bottom
    { id: 3, corners: [{ x: 100, y: pageHeight - 50 }] } // Bottom
  ];

  const [top, bottom] = partitionTwoUp(markers, pageHeight);
  assert.strictEqual(top.length, 2);
  assert.strictEqual(bottom.length, 2);
  assert.deepStrictEqual(top.map(m => m.id), [0, 1]);
  assert.deepStrictEqual(bottom.map(m => m.id), [2, 3]);
});

test('partitionTwoUp handles all markers in one half', () => {
  const pageHeight = SHEET_H;
  const markers = [
    { id: 0, corners: [{ x: 0, y: 50 }] },
    { id: 1, corners: [{ x: 100, y: 60 }] },
    { id: 2, corners: [{ x: 0, y: 70 }] },
    { id: 3, corners: [{ x: 100, y: 80 }] }
  ];

  const [top, bottom] = partitionTwoUp(markers, pageHeight);
  assert.strictEqual(top.length, 4);
  assert.strictEqual(bottom.length, 0);
});

test('partitionTwoUp handles empty marker list', () => {
  const [top, bottom] = partitionTwoUp([], SHEET_H);
  assert.strictEqual(top.length, 0);
  assert.strictEqual(bottom.length, 0);
});

// ─── Test Suite: Registration Engine ───────────────────────────

console.log('\n  [Registration Engine]');

test('registerSheet degrades gracefully when no markers detected', async () => {
  const imageData = { data: new Uint8Array(SHEET_W * SHEET_H), width: SHEET_W, height: SHEET_H };
  const result = await registerSheet(imageData, {});
  // P0.8 is now implemented: a blank sheet routes to the legacy corner-search
  // fallback rather than the stale not-ready spike, and never reports an error.
  assert.strictEqual(result.method, 'corner-search');
  assert.ok(result.reviewReason);
});

test('registerSheet handles empty image gracefully', async () => {
  const imageData = { data: new Uint8Array(SHEET_W * SHEET_H), width: SHEET_W, height: SHEET_H };
  const result = await registerSheet(imageData, {});
  assert.ok(result.method !== 'error' || result.reviewReason);
});

test('computeHeldOutError returns near-zero for a planar rotation warp', () => {
  // Build markers directly from the same template the solver uses, so the
  // template positions and marker positions are consistent. Apply a rigid
  // rotation (a perfect homography) so the held-out corners map tightly.
  const tpl = computeTemplateMarkerPositions({ w: SHEET_W, h: SHEET_H });
  const angle = 0.12;
  const cx = SHEET_W / 2;
  const cy = SHEET_H / 2;
  const warped = tpl.map((corners, id) => ({
    id,
    corners: corners.map((p) => ({
      x: cx + (p.x - cx) * Math.cos(angle) - (p.y - cy) * Math.sin(angle),
      y: cy + (p.x - cx) * Math.sin(angle) + (p.y - cy) * Math.cos(angle)
    }))
  }));

  const src = [];
  const dst = [];
  for (let i = 0; i < warped.length; i++) {
    for (let j = 0; j < 4; j++) {
      src.push(tpl[i][j]);
      dst.push(warped[i].corners[j]);
    }
  }
  const H = fitHomography(src, dst);
  const heldOut = computeHeldOutError(H, warped, { w: SHEET_W, h: SHEET_H });
  assert.ok(heldOut <= REPROJECTION_ERROR_THRESHOLD,
    `Held-out error ${heldOut.toFixed(2)} px exceeds ${REPROJECTION_ERROR_THRESHOLD} px`);
});

test('computeHeldOutError flags a warped (non-planar) sheet', () => {
  // A non-homography distortion (different scale per axis) should not map the
  // held-out corners tightly, so the error must exceed the planar threshold.
  const tpl = computeTemplateMarkerPositions({ w: SHEET_W, h: SHEET_H });
  const warped = tpl.map((corners) => ({
    id: 0,
    corners: corners.map((p, k) => ({
      x: p.x * (k % 2 === 0 ? 1.1 : 0.9),
      y: p.y * (k % 2 === 0 ? 0.9 : 1.1)
    }))
  }));

  const src = [];
  const dst = [];
  for (let i = 0; i < warped.length; i++) {
    for (let j = 0; j < 4; j++) {
      src.push(tpl[i][j]);
      dst.push(warped[i].corners[j]);
    }
  }
  const H = fitHomography(src, dst);
  const heldOut = computeHeldOutError(H, warped, { w: SHEET_W, h: SHEET_H });
  assert.ok(heldOut > REPROJECTION_ERROR_THRESHOLD,
    `Warped held-out error ${heldOut.toFixed(2)} px should exceed ${REPROJECTION_ERROR_THRESHOLD} px`);
});

test('registerTwoUpCase solves each half independently', () => {
  const pageWidth = SHEET_W;
  const gap = 500;
  const pageHeight = SHEET_H * 2 + gap;
  const angle = 0.1;

  // Each A4 half is a separate rigid unit; rotate each about its own centroid.
  const half = computeTemplateMarkerPositions({ w: pageWidth, h: SHEET_H });
  const rotate = (corners, yBase) => {
    const cx = pageWidth / 2;
    const cy = yBase + SHEET_H / 2;
    return corners.map((p) => {
      const y = p.y + yBase;
      return {
        x: cx + (p.x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle),
        y: cy + (p.x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle)
      };
    });
  };

  const topMarkers = half.map((corners, id) => ({ id, corners: rotate(corners, 0) }));
  const bottomMarkers = half.map((corners, id) => ({
    id,
    corners: rotate(corners, SHEET_H + gap)
  }));
  const markers = [...topMarkers, ...bottomMarkers];

  const imageData = { data: new Uint8Array(pageWidth * pageHeight), width: pageWidth, height: pageHeight };
  const result = registerTwoUpCase(imageData, markers, {
    sheetTemplate: { w: pageWidth, h: pageHeight },
    twoUp: true
  });

  assert.strictEqual(result.method, 'aruco-two-up');
  assert.ok(Array.isArray(result.homography) && result.homography.length === 9);
  assert.ok(Array.isArray(result.homography2) && result.homography2.length === 9);
  assert.strictEqual(result.reviewReason, null);
  assert.ok(result.halfA.reprojectionError <= REPROJECTION_ERROR_THRESHOLD,
    'Top half reprojection ' + result.halfA.reprojectionError.toFixed(2) + ' px exceeds ' + REPROJECTION_ERROR_THRESHOLD + ' px');
  assert.ok(result.halfB.reprojectionError <= REPROJECTION_ERROR_THRESHOLD,
    'Bottom half reprojection ' + result.halfB.reprojectionError.toFixed(2) + ' px exceeds ' + REPROJECTION_ERROR_THRESHOLD + ' px');
});

test('registerTwoUpCase routes a mismatched half to review', () => {
  const pageWidth = SHEET_W;
  const pageHeight = SHEET_H * 2;
  // Only 4 markers detected on a two-up page (one half missing): cannot solve.
  const tpl = computeTemplateMarkerPositions({ w: pageWidth, h: SHEET_H });
  const markers = tpl.map((corners) => ({ id: 0, corners: corners }));

  const imageData = { data: new Uint8Array(pageWidth * pageHeight), width: pageWidth, height: pageHeight };
  const result = registerTwoUpCase(imageData, markers, {
    sheetTemplate: { w: pageWidth, h: pageHeight },
    twoUp: true
  });

  assert.notStrictEqual(result.reviewReason, null);
  assert.strictEqual(result.homography, null);
});

// ─── Test Suite: Synthetic Marker Generation ───────────────────

console.log('\n  [Synthetic Marker Generation]');

test('generateSyntheticMarkers produces 4 markers', () => {
  const markers = generateSyntheticMarkers({ w: SHEET_W, h: SHEET_H }, DPI);
  assert.strictEqual(markers.length, 4);
  markers.forEach((m, i) => {
    assert.strictEqual(m.id, i);
    assert.strictEqual(m.corners.length, 4);
  });
});

test('generateSyntheticMarkers places markers at corners', () => {
  const marginPx = MARGIN_MM * PX_PER_MM;
  const reservePx = RESERVE_MM * PX_PER_MM;
  const markers = generateSyntheticMarkers({ w: SHEET_W, h: SHEET_H }, DPI);

  // TL marker first corner
  assert.strictEqual(Math.abs(markers[0].corners[0].x - marginPx), 0);
  assert.strictEqual(Math.abs(markers[0].corners[0].y - marginPx), 0);

  // BR marker last corner
  assert.strictEqual(Math.abs(markers[3].corners[3].x - (SHEET_W - marginPx)), 0);
  assert.strictEqual(Math.abs(markers[3].corners[3].y - (SHEET_H - marginPx)), 0);
});

test('warpMarkers applies transform to all corners', () => {
  const markers = generateSyntheticMarkers({ w: SHEET_W, h: SHEET_H }, DPI);
  const translated = (p) => ({ x: p.x + 10, y: p.y + 20 });
  const warped = warpMarkers(markers, translated);

  for (let i = 0; i < markers.length; i++) {
    for (let j = 0; j < 4; j++) {
      assert.strictEqual(warped[i].corners[j].x, markers[i].corners[j].x + 10);
      assert.strictEqual(warped[i].corners[j].y, markers[i].corners[j].y + 20);
    }
  }
});

// ─── Test Suite: Corner Search ─────────────────────────────────

console.log('\n  [Corner Search]');

test('detectCorners returns null when no dark pixels', () => {
  const imageData = {
    data: new Uint8Array(200 * 200).fill(255), // All white
    width: 200,
    height: 200
  };
  const result = detectCorners(imageData);
  assert.strictEqual(result, null);
});

test('detectCorners returns null when searchFraction >= 0.5', () => {
  const imageData = {
    data: new Uint8Array(200 * 200).fill(0), // All black
    width: 200,
    height: 200
  };
  const result = detectCorners(imageData, { searchFraction: 0.6 });
  assert.strictEqual(result, null);
});

test('validateCornerCorners rejects fewer than 4 corners', () => {
  const validation = validateCornerCorners([{ x: 0, y: 0 }], 800, 600);
  assert.strictEqual(validation.valid, false);
});

test('validateCornerCorners rejects inverted ordering', () => {
  const corners = [
    { x: 100, y: 0 },  // TL x > TR x (inverted)
    { x: 0, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 }
  ];
  const validation = validateCornerCorners(corners, 800, 600);
  assert.strictEqual(validation.valid, false);
});

test('validateCornerCorners accepts valid quadrilateral', () => {
  const corners = [
    { x: 50, y: 50 },
    { x: 750, y: 50 },
    { x: 50, y: 550 },
    { x: 750, y: 550 }
  ];
  const validation = validateCornerCorners(corners, 800, 600);
  assert.strictEqual(validation.valid, true);
});

// ─── Test Suite: Template Computation ──────────────────────────

console.log('\n  [Template Computation]');

test('computeTemplateMarkerPositions returns 4 marker positions', () => {
  const positions = computeTemplateMarkerPositions({ w: 2000, h: 3000 });
  assert.strictEqual(positions.length, 4);
  positions.forEach((marker, i) => {
    assert.strictEqual(marker.length, 4, `Marker ${i} should have 4 corners`);
  });
});

test('template positions are within sheet bounds', () => {
  const positions = computeTemplateMarkerPositions({ w: 1000, h: 1500 });
  for (const marker of positions) {
    for (const corner of marker) {
      assert.ok(corner.x >= 0 && corner.x <= 1000, 'x out of bounds');
      assert.ok(corner.y >= 0 && corner.y <= 1500, 'y out of bounds');
    }
  }
});

// ─── Summary ───────────────────────────────────────────────────

(async () => {
  await Promise.all(pending);

  console.log('\n═══════════════════════════════════════════════════════════');
  console.log(`  Results: ${passed}/${total} passed, ${failed} failed`);
  console.log('═══════════════════════════════════════════════════════════\n');

  if (failed > 0) {
    process.exit(1);
  }
})();
