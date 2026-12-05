// tests/sheet-renderer-selftest.js
// P2.2 - Sheet renderer self-test.
//
// Tests:
// - ArUco marker generation (parity, grid format, ID validation)
// - QR payload encoding (EVB1 format, length limit, unknown-key tolerance)
// - Sheet rendering (all presets, layout structure)
// - Print verification (marker checks, QR checks, structure checks)
// - 1-up / 2-up layout helpers

import { test, check, summaryAsync } from './_testkit.mjs';
import sheetRenderer from '../src/services/sheet-renderer.js';
import { getPresetIds, getPresetById } from '../src/services/standard-sheets.js';
import { detectMarkers } from '../src/services/aruco-fiducials.js';

// ===========================================================================
// ArUco marker generation tests
// ===========================================================================

test('ArUco marker generation', () => {
  // --- Parity function ---
  {
    const zeroParity = sheetRenderer.computeArucoParity(
      new Array(17).fill(0),
    );
    check('parity-all-zeros yields all-zero parity', zeroParity.every((p) => p === 0));

    const allOnesParity = sheetRenderer.computeArucoParity(
      new Array(17).fill(1),
    );
    // Parity of all-ones should be deterministic (last bit is XOR of all 17 = 1)
    check('parity-all-ones-yields-8-bits', allOnesParity.length === 8 && allOnesParity[7] === 1);

    const singleBitParity = sheetRenderer.computeArucoParity([
      1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    check('parity-single-bit yields 8 bits', singleBitParity.length === 8);
  }

  // --- Grid generation (authoritative js-aruco2 dictionary for ids 0-3) ---
  for (let id = 0; id <= 3; id++) {
    const grid = sheetRenderer.generateArucoInnerGrid(id);
    check(`grid-${id}-has-5-rows`, grid.length === 5);
    check(`grid-${id}-has-5-cols`, grid.every((row) => row.length === 5));
    check(`grid-${id}-binary-values`, grid.flat().every((v) => v === '0' || v === '1'));
  }

  // The corner marker codes must equal the js-aruco2 ARUCO dictionary codes,
  // otherwise printed sheets do not register (regression guard for the P2.10
  // round-trip fix).
  const EXPECTED = [0x1084210, 0x1084217, 0x1084209, 0x108420e];
  for (let id = 0; id <= 3; id++) {
    const bits = sheetRenderer.generateArucoInnerGrid(id).flat().join('');
    check(`grid-${id}-matches-aruco-dictionary`, bits === EXPECTED[id].toString(2).padStart(25, '0'));
  }

  // --- ID validation ---
  let threw = false;
  try {
    sheetRenderer.generateArucoInnerGrid(-1);
  } catch (e) {
    threw = true;
  }
  check('rejects-negative-id', threw);

  threw = false;
  try {
    sheetRenderer.generateArucoInnerGrid(1023);
  } catch (e) {
    threw = true;
  }
  check('rejects-over-1022', threw);

  // Boundary IDs should work
  const grid0 = sheetRenderer.generateArucoInnerGrid(0);
  check('id-0-valid-grid', grid0.length === 5 && grid0.every((r) => r.length === 5));

  const grid1022 = sheetRenderer.generateArucoInnerGrid(1022);
  check('id-1022-valid-grid', grid1022.length === 5 && grid1022.every((r) => r.length === 5));
});

// ===========================================================================
// QR payload (EVB1 format) tests
// ===========================================================================

test('ZEDU template-only QR payload (M01)', () => {
  // --- Basic format: ZEDU|EVB-S25|V01|Q25|ABCD|M01 ---
  const payload = sheetRenderer.buildZeduPayload({ templateId: 'EVB-S25', questionCount: 25 });
  check('payload-starts-with-ZEDU', payload.startsWith('ZEDU|'));
  check('payload-has-template', payload.split('|')[1] === 'EVB-S25');
  check('payload-has-version', /^V\d{2}$/.test(payload.split('|')[2]));
  check('payload-has-question-count', payload.split('|')[3] === 'Q25');
  check('payload-has-options', payload.split('|')[4] === 'ABCD');
  check('payload-has-schema', /^M\d{2}$/.test(payload.split('|')[5]));
  check('payload-length-under-64', payload.length <= 64);

  // --- Template-only: must NOT contain any exam-specific data ---
  check('no-exam-id-in-payload', !/EXAM/i.test(payload));
  check('no-subject-in-payload', !/subject/i.test(payload));
  check('no-date-in-payload', !/\d{4}-\d{2}-\d{2}/.test(payload));

  // --- Format regex used by verifyPrintOutput ---
  const ZEDU_RE = /^ZEDU\|[A-Za-z0-9-]+\|V\d{2}\|Q\d+\|[A-Z]+\|M\d{2}$/;
  check('matches-verifier-regex', ZEDU_RE.test(payload));

  // --- Length limit rejection ---
  let threw = false;
  try {
    sheetRenderer.buildZeduPayload({ templateId: 'T-' + 'X'.repeat(70), questionCount: 25 });
  } catch (e) {
    threw = true;
  }
  check('rejects-payload-over-64', threw);
});

// ===========================================================================
// Sheet rendering tests
// ===========================================================================

test('Sheet rendering', () => {
  const presetIds = getPresetIds();
  check('preset-count-8', presetIds.length === 8);

  // Create a mock canvas context
  const makeMockCtx = () => ({
    canvas: { width: 0, height: 0, style: {} },
    fillStyle: '',
    fillRect: () => {},
    beginPath: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
    rect: () => {},
    clip: () => {},
    translate: () => {},
    save: () => {},
    restore: () => {},
    setLineDash: () => {},
    moveTo: () => {},
    lineTo: () => {},
    textAlign: '',
    font: '',
    fillText: () => {},
    getImageData: () => ({
      data: new Uint8ClampedArray(100),
      width: 10,
      height: 10,
    }),
  });

  // Test each preset renders without error
  for (const id of presetIds) {
    const preset = getPresetById(id);
    const ctx = makeMockCtx();

    try {
      const result = sheetRenderer.renderSheet({
        ctx,
        preset,
        examId: 'TEST-001',
        rollNumber: '123',
        setCode: 'A',
        filledDigits: ['12345', '67890', '11111'],
      });
      check(`render-${id}-no-error`, true);
      check(`render-${id}-has-qr-payload`, typeof result.qrPayload === 'string');
      check(`render-${id}-qr-format`, result.qrPayload.startsWith('ZEDU|'));
      check(`render-${id}-qr-template`, result.qrPayload.includes(preset.templateId));
      check(`render-${id}-qr-no-exam`, !result.qrPayload.includes('TEST-001'));
    } catch (err) {
      check(`render-${id}-no-error`, false);
    }
  }

  // Test with roll number padding
  const ctx = makeMockCtx();
  try {
    const preset = getPresetById('EVB-S25');
    sheetRenderer.renderSheet({
      ctx,
      preset,
      examId: 'EXAM-001',
      rollNumber: '5', // Should pad to '005'
    });
    check('render-roll-padding', true);
  } catch (err) {
    check('render-roll-padding', false);
  }

  // Test with single-set (no set code)
  try {
    const preset = getPresetById('EVB-S25');
    sheetRenderer.renderSheet({
      ctx,
      preset,
      examId: 'EXAM-001',
      setCode: null,
    });
    check('render-no-set-code', true);
  } catch (err) {
    check('render-no-set-code', false);
  }
});

// ===========================================================================
// Print verification tests
// ===========================================================================

test('Print verification', () => {
  const makeMockCtx = () => ({
    canvas: { width: 2480, height: 3508, style: {} },
    getImageData: () => ({
      data: (() => {
        const data = new Uint8ClampedArray(400);
        for (let i = 0; i < 400; i++) {
          data[i * 4] = i % 2 === 0 ? 0 : 255;
          data[i * 4 + 1] = 0;
          data[i * 4 + 2] = 0;
          data[i * 4 + 3] = 255;
        }
        return data;
      })(),
      width: 20,
      height: 20,
    }),
  });

  const checks = sheetRenderer.verifyPrintOutput(makeMockCtx(), {
    expectedPayload: 'ZEDU|EVB-S50|V01|Q50|ABCD|M01',
    expectedMarkerIds: [0, 1, 2, 3],
    presetId: 'EVB-S50',
  });

  check('verify-qr-format-match', !!checks.qrCheck.formatMatch);
  check('verify-qr-length-ok', checks.qrCheck.lengthOk === true);
  check('verify-qr-present', checks.qrCheck.present === true);
  check('verify-structure-a4-ratio', checks.structureCheck.isA4Ratio === true);
  check('verify-structure-has-content', checks.structureCheck.hasContent === true);
  check('verify-marker-checks-have-4-corners', Object.keys(checks.markerChecks).length === 4);

  for (const [key, marker] of Object.entries(checks.markerChecks)) {
    check(`verify-marker-${key}-has-dark`, marker.hasDarkPixels === true);
    check(`verify-marker-${key}-has-light`, marker.hasLightPixels === true);
    check(`verify-marker-${key}-valid-pattern`, marker.validPattern === true);
  }

  // Verify invalid payload rejection
  const badChecks = sheetRenderer.verifyPrintOutput(makeMockCtx(), {
    expectedPayload: 'EVB1;t=x;x=y',
    presetId: 'EVB-S50',
  });
  check('verify-invalid-payload-rejected', !badChecks.qrCheck.formatMatch);
});

// ===========================================================================
// 1-up / 2-up layout tests
// ===========================================================================

test('1-up and 2-up layouts', () => {
  const makeMockCtx = () => ({
    canvas: { width: 0, height: 0, style: {} },
    fillStyle: '',
    fillRect: () => {},
    beginPath: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
    rect: () => {},
    clip: () => {},
    translate: () => {},
    save: () => {},
    restore: () => {},
    setLineDash: () => {},
    moveTo: () => {},
    lineTo: () => {},
    textAlign: '',
    font: '',
    fillText: () => {},
    getImageData: () => ({
      data: new Uint8ClampedArray(100),
      width: 10,
      height: 10,
    }),
  });

  const preset = getPresetById('EVB-S50');

  // 1-up: single sheet per page
  const ctx1 = makeMockCtx();
  const result1 = sheetRenderer.renderSheet1Up(ctx1, {
    preset,
    examId: 'EXAM-001',
  });
  check('1up-has-qr-payload', typeof result1.qrPayload === 'string');
  check('1up-canvas-sized', ctx1.canvas.width === 2480 && ctx1.canvas.height === 3508);

  // 2-up: two sheets per page
  const ctx2 = makeMockCtx();
  const result2 = sheetRenderer.renderSheet2Up(ctx2, {
    preset,
    examId: 'EXAM-001',
    topRollNumber: '123',
    bottomRollNumber: '456',
  });
  check('2up-has-top-metadata', typeof result2.top === 'object');
  check('2up-has-bottom-metadata', typeof result2.bottom === 'object');
  check('2up-top-qr-valid', result2.top.qrPayload.startsWith('ZEDU|'));
  check('2up-bottom-qr-valid', result2.bottom.qrPayload.startsWith('ZEDU|'));
  check('2up-same-payloads', result2.top.qrPayload === result2.bottom.qrPayload);
  check('2up-canvas-double-height', ctx2.canvas.height === 7016);
});

// ===========================================================================
// ArUco marker drawing tests
// ===========================================================================

test('ArUco marker drawing', () => {
  const drawCalls = [];
  const ctx = {
    canvas: { width: 100, height: 100, style: {} },
    fillStyle: '',
    fillRect: (x, y, w, h) => {
      drawCalls.push({ type: 'fillRect', x, y, w, h, style: ctx.fillStyle });
    },
    beginPath: () => {},
    arc: () => {},
    stroke: () => {},
    fill: () => {},
  };

  // Draw a marker
  sheetRenderer.drawArucoMarker(ctx, 10, 10, 84, 0);

  // Check that fill operations were called (background + marker cells)
  check('draw-marker-calls-fillRect', drawCalls.length > 0);

  // First call should be white background
  check('draw-marker-first-fill-white', drawCalls[0].style === '#FFFFFF');

  // Should have multiple fillRect calls (white bg + black border square + white
  // inner cells). Marker 0 has 5 white cells, so >= 5 fills total.
  check('draw-marker-multiple-cells', drawCalls.length >= 5);

  // Should have black cells (marker content)
  const blackCalls = drawCalls.filter((c) => c.style === '#000000');
  check('draw-marker-has-black-cells', blackCalls.length > 0);
});

// ===========================================================================
// Summary
// ===========================================================================

// ===========================================================================
// End-to-end: rendered corner markers MUST be readable by the detector.
// This is the P2.10 round-trip guard — a printed sheet that cannot register is
// a broken product. Draw markers 0-3 from the renderer's grids into an RGBA
// buffer (the same bit/polarity the renderer prints) and detect them.
// ===========================================================================
test('rendered ArUco markers 0-3 are detected by js-aruco2 (round-trip)', async () => {
  const cell = 16;
  const markerPx = 7 * cell;
  const margin = 40;
  const gap = 60;
  const W = margin * 2 + markerPx * 4 + gap * 3;
  const H = margin * 2 + markerPx;
  const rgba = new Uint8Array(W * H * 4).fill(255);
  const setPx = (x, y, white) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    const v = white ? 255 : 0;
    rgba[i] = v; rgba[i + 1] = v; rgba[i + 2] = v; rgba[i + 3] = 255;
  };
  for (let id = 0; id < 4; id++) {
    const grid = sheetRenderer.generateArucoInnerGrid(id);
    const ox = margin + id * (markerPx + gap);
    const oy = margin;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        let white;
        if (r === 0 || r === 6 || c === 0 || c === 6) white = false; // black border
        else white = grid[r - 1][c - 1] === '1'; // bit '1' = white inner cell
        for (let py = 0; py < cell; py++) for (let px = 0; px < cell; px++) setPx(ox + c * cell + px, oy + r * cell + py, white);
      }
    }
  }
  const res = await detectMarkers({ data: rgba, width: W, height: H }, { dictionary: 'ARUCO' });
  const ids = res.markers.map((m) => m.id).sort((a, b) => a - b);
  check('detector ready', res.status === 'ready');
  check('all 4 markers detected', res.markers.length === 4);
  check('ids are 0,1,2,3', ids.join(',') === '0,1,2,3');
});

await summaryAsync();
