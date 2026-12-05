// Self-test for P3.4 capture gates (6 gates + dpi formula + auto-capture debounce).
import { test, check, summary } from './_testkit.mjs';
import {
  gateInFrame, effectiveDpi, gateDpi, laplacianVariance, gateBlur, gateLighting,
  gateMarkers, gateSingleSheet, runGates, createAutoCapture,
  DPI_MIN, DPI_WARN,
} from '../src/services/capture-gates.js';

const frame = { width: 1000, height: 1400 };

function grayImage(w, h, fn) {
  const data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = fn(x, y);
  return { data, width: w, height: h };
}

test('Gate 1 - markers inside frame pass; outside fails', () => {
  const inside = gateInFrame({ markers: [{ x: 100, y: 100 }, { x: 900, y: 100 }], frame });
  check('inside passes', inside.pass === true);
  const outside = gateInFrame({ markers: [{ x: 5, y: 100 }], frame });
  check('outside fails', outside.pass === false);
  check('reason sheet-out-of-frame', outside.reason === 'sheet-out-of-frame');
});

test('Gate 1 - no markers is not a frame failure (Gate 5 owns count)', () => {
  const r = gateInFrame({ markers: [], frame });
  check('passes with no markers', r.pass === true);
});

test('Gate 2 - effective dpi from marker spacing', () => {
  // 100 px for 25.4 mm => 100/25.4*25.4 = 100 dpi... use known: 300 dpi == 300/25.4 px per mm
  const pxPerMm = 300 / 25.4;
  const dpi = effectiveDpi({
    topPairPx: 100 * pxPerMm, topPairMm: 100,
    leftPairPx: 100 * pxPerMm, leftPairMm: 100,
  });
  check('approx 300 dpi', Math.abs(dpi - 300) < 1);
});

test('Gate 2 - reject below 200, warn below 250, pass above', () => {
  const make = (dpi) => {
    const pxPerMm = dpi / 25.4;
    return { topPairPx: 100 * pxPerMm, topPairMm: 100, leftPairPx: 100 * pxPerMm, leftPairMm: 100 };
  };
  check('150 rejected', gateDpi(make(150)).pass === false);
  check('230 warns', gateDpi(make(230)).warn === true && gateDpi(make(230)).pass === true);
  check('300 passes clean', gateDpi(make(300)).pass === true && gateDpi(make(300)).warn === false);
  check('DPI_MIN 200', DPI_MIN === 200 && DPI_WARN === 250);
});

test('Gate 3 - sharp image high Laplacian variance; flat image low', () => {
  // checkerboard = high variance; flat = 0
  const sharp = grayImage(64, 64, (x, y) => ((x + y) % 2 ? 0 : 255));
  const flat = grayImage(64, 64, () => 200);
  check('sharp variance high', laplacianVariance(sharp) > 100);
  check('flat variance ~0', laplacianVariance(flat) < 1);
  check('sharp passes', gateBlur(sharp).pass === true);
  check('flat fails', gateBlur(flat).pass === false);
});

test('Gate 4 - lighting: flat passes, gradient routes adaptive, extreme rejects', () => {
  const flat = grayImage(80, 80, () => 200);
  check('flat lighting passes', gateLighting(flat).pass === true);
  // A ~55-level spread lands in the adaptive band (40-60); the 4x4 block
  // means span roughly 3/4 of the full width range.
  const gradient = grayImage(80, 80, (x) => Math.round((x / 79) * 72));
  const g = gateLighting(gradient);
  check('gradient routes adaptive', g.routeAdaptive === true);
  const extreme = grayImage(80, 80, (x) => Math.round((x / 79) * 255));
  check('extreme rejects', gateLighting(extreme).pass === false);
});

test('Gate 5 - at least 3 marker ids required', () => {
  check('2 ids fail', gateMarkers({ markerIds: [0, 1] }).pass === false);
  check('3 ids pass', gateMarkers({ markerIds: [0, 1, 2] }).pass === true);
  check('dupes do not count', gateMarkers({ markerIds: [0, 0, 1] }).pass === false);
});

test('Gate 6 - 1-up expects one big quad; 2-up expects one per half', () => {
  check('1-up one big quad passes', gateSingleSheet({ quads: [{ areaFraction: 0.8 }], preset: '1-up' }).pass === true);
  check('1-up two quads fails', gateSingleSheet({ quads: [{ areaFraction: 0.8 }, { areaFraction: 0.7 }], preset: '1-up' }).pass === false);
  const twoUp = gateSingleSheet({
    quads: [{ areaFraction: 0.8, centerY: 100 }, { areaFraction: 0.8, centerY: 900 }],
    preset: '2-up', frameHeight: 1400,
  });
  check('2-up one per half passes', twoUp.pass === true);
  const badTwoUp = gateSingleSheet({
    quads: [{ areaFraction: 0.8, centerY: 100 }, { areaFraction: 0.8, centerY: 200 }],
    preset: '2-up', frameHeight: 1400,
  });
  check('2-up two in one half fails', badTwoUp.pass === false);
});

test('runGates aggregates pass/fail and adaptive flag', () => {
  const flat = grayImage(60, 60, () => 200);
  const result = runGates({
    frame,
    markers: [{ x: 100, y: 100 }],
    lightingImage: flat,
    markerIds: [0, 1, 2],
  });
  check('overall pass with good inputs', result.pass === true);
  check('adaptive false for flat', result.adaptive === false);
  const bad = runGates({ frame, markers: [{ x: 5, y: 100 }], markerIds: [0] });
  check('overall fail with bad inputs', bad.pass === false);
  check('failed lists gate-in-frame', bad.failed.includes('gate-in-frame'));
  check('failed lists gate-markers', bad.failed.includes('gate-markers'));
});

test('auto-capture debounce requires N consecutive passes', () => {
  const ac = createAutoCapture({ required: 3 });
  check('frame1 no capture', ac.update(true).capture === false);
  check('frame2 no capture', ac.update(true).capture === false);
  check('frame3 capture', ac.update(true).capture === true);
  check('already captured does not recapture', ac.update(true).capture === false);

  const ac2 = createAutoCapture({ required: 3 });
  ac2.update(true);
  ac2.update(true);
  check('a failure resets streak', ac2.update(false).streak === 0);
  check('needs 3 again', ac2.update(true).capture === false);
});

summary();
