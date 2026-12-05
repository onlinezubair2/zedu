// src/services/capture-gates.js
// Six capture-quality gates (P3.4) that stop bad photos before recognition.
// Each gate returns { pass, value, reason }. Gates run on the live preview
// (<=960 px long edge, <=5/s, <=60 ms) in the worker, and every gate re-measures
// the still before decode (D-021, D-027).
//
// Convention: pure functions over supplied measurements; the view supplies the
// frame data and marker geometry. No DOM access here.

import { classifyIllumination } from './thresholding.js';

export const GATES = {
  IN_FRAME: 'gate-in-frame',
  DPI: 'gate-dpi',
  BLUR: 'gate-blur',
  LIGHTING: 'gate-lighting',
  MARKERS: 'gate-markers',
  SINGLE_SHEET: 'gate-single-sheet',
};

export const DPI_MIN = 200;
export const DPI_WARN = 250;
export const FRAME_MARGIN = 0.02; // 2 percent of frame edge
export const LIGHTING_ADAPT = 40;
export const LIGHTING_REJECT = 60;
export const QUAD_COVER_MIN = 0.6; // largest quad covers > 60 percent (1-up)
export const BLUR_MIN_VARIANCE = 100; // placeholder until corpus calibration

/**
 * Gate 1 - sheet in frame: convex hull of markers lies inside the frame with a
 * 2 percent margin. Marker count is NOT part of this gate (that is Gate 5).
 * @param {{markers:Array<{x:number,y:number}>, frame:{width:number,height:number}}} input
 */
export function gateInFrame({ markers, frame }) {
  const mx = frame.width * FRAME_MARGIN;
  const my = frame.height * FRAME_MARGIN;
  if (!markers || markers.length === 0) {
    // No markers = nothing known to be out of frame; Gate 5 owns count.
    return { pass: true, value: null, reason: null };
  }
  const outside = markers.some((m) => m.x < mx || m.y < my || m.x > frame.width - mx || m.y > frame.height - my);
  return { pass: !outside, value: outside ? 'outside' : 'inside', reason: outside ? 'sheet-out-of-frame' : null };
}

/**
 * Gate 2 - resolution: effective dpi from marker spacing (not the sheet's short
 * edge). Two top markers' centre-to-centre pixel distance / their mm distance *
 * 25.4, averaged with the left-pair vertical spacing. Preview measurements must
 * be scaled to full-resolution units before calling (D-021).
 * @param {{topPairPx:number, topPairMm:number, leftPairPx:number, leftPairMm:number, previewScale?:number}} m
 */
export function effectiveDpi(m) {
  const scale = m.previewScale ?? 1;
  const topPx = m.topPairPx * scale;
  const leftPx = m.leftPairPx * scale;
  const dpiTop = (topPx / m.topPairMm) * 25.4;
  const dpiLeft = (leftPx / m.leftPairMm) * 25.4;
  return (dpiTop + dpiLeft) / 2;
}

export function gateDpi(measure) {
  const dpi = effectiveDpi(measure);
  if (dpi < DPI_MIN) return { pass: false, value: dpi, reason: 'dpi-too-low', warn: false };
  if (dpi < DPI_WARN) return { pass: true, value: dpi, reason: 'dpi-warn', warn: true };
  return { pass: true, value: dpi, reason: null, warn: false };
}

/**
 * Gate 3 - not blurred: variance of the Laplacian on a native-resolution crop.
 * @param {{data:Uint8Array|Uint8ClampedArray, width:number, height:number}} crop
 * @param {{threshold?:number}} [opts]
 */
export function laplacianVariance(crop) {
  const { data, width, height } = crop;
  const vals = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap =
        4 * data[i] -
        data[i - 1] - data[i + 1] - data[i - width] - data[i + width];
      vals.push(lap);
    }
  }
  if (vals.length === 0) return 0;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance = vals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / vals.length;
  return variance;
}

export function gateBlur(crop, opts = {}) {
  const threshold = opts.threshold ?? BLUR_MIN_VARIANCE;
  const variance = laplacianVariance(crop);
  return { pass: variance >= threshold, value: variance, reason: variance >= threshold ? null : 'too-blurry' };
}

/**
 * Gate 4 - uniformly lit: 16-block luminance spread.
 * @param {{data:Uint8Array|Uint8ClampedArray, width:number, height:number}} image
 */
export function gateLighting(image) {
  const c = classifyIllumination(image);
  if (c.blockSpread > LIGHTING_REJECT) {
    return { pass: false, value: c.blockSpread, reason: 'lighting-too-uneven', routeAdaptive: false, illumination: c };
  }
  if (c.blockSpread > LIGHTING_ADAPT) {
    return { pass: true, value: c.blockSpread, reason: null, routeAdaptive: true, illumination: c };
  }
  return { pass: true, value: c.blockSpread, reason: null, routeAdaptive: false, illumination: c };
}

/**
 * Gate 5 - markers visible: at least 3 ArUco IDs with corners unoccluded.
 * @param {{markerIds:number[]}} input
 */
export function gateMarkers({ markerIds }) {
  const unique = [...new Set((markerIds || []).filter((id) => id >= 0))];
  const pass = unique.length >= 3;
  return { pass, value: unique.length, reason: pass ? null : 'markers-not-visible' };
}

/**
 * Gate 6 - single sheet (preset-aware): 1-up -> largest quad > 60 percent and no
 * second comparable quad; 2-up -> exactly two comparable quads, one per half.
 * @param {{quads:Array<{areaFraction:number, centerY?:number}>, preset:'1-up'|'2-up', frameHeight?:number}} input
 */
export function gateSingleSheet({ quads, preset, frameHeight = 1 }) {
  const comparable = (quads || []).filter((q) => q.areaFraction >= QUAD_COVER_MIN * 0.5);
  if (preset === '2-up') {
    const halves = { top: 0, bottom: 0 };
    for (const q of comparable) {
      const cy = q.centerY ?? frameHeight / 2;
      if (cy < frameHeight / 2) halves.top++;
      else halves.bottom++;
    }
    const pass = halves.top === 1 && halves.bottom === 1 && comparable.length === 2;
    return { pass, value: halves, reason: pass ? null : 'two-up-expected-two-quads' };
  }
  // 1-up: exactly one comparable quad covering > 60 percent.
  const big = comparable.filter((q) => q.areaFraction > QUAD_COVER_MIN);
  const pass = comparable.length === 1 && big.length === 1;
  return { pass, value: comparable.length, reason: pass ? null : 'single-sheet-expected' };
}

/**
 * Run all gates and aggregate. Each gate result carries pass/reason.
 * @param {Object} input - { frame, markers, dpiMeasure, blurCrop, lightingImage, markerIds, quads, preset, frameHeight }
 * @returns {{ pass:boolean, gates:Object<string,Object>, failed:string[], adaptive:boolean }}
 */
export function runGates(input) {
  const gates = {};
  if (input.frame && input.markers) gates[GATES.IN_FRAME] = gateInFrame({ markers: input.markers, frame: input.frame });
  if (input.dpiMeasure) gates[GATES.DPI] = gateDpi(input.dpiMeasure);
  if (input.blurCrop) gates[GATES.BLUR] = gateBlur(input.blurCrop, input.blurOpts);
  if (input.lightingImage) gates[GATES.LIGHTING] = gateLighting(input.lightingImage);
  if (input.markerIds) gates[GATES.MARKERS] = gateMarkers({ markerIds: input.markerIds });
  if (input.quads && input.preset) gates[GATES.SINGLE_SHEET] = gateSingleSheet({ quads: input.quads, preset: input.preset, frameHeight: input.frameHeight });

  const failed = Object.entries(gates).filter(([, g]) => !g.pass).map(([name]) => name);
  const adaptive = Boolean(gates[GATES.LIGHTING] && gates[GATES.LIGHTING].routeAdaptive);
  return { pass: failed.length === 0, gates, failed, adaptive };
}

/**
 * Auto-capture debounce: capture only after all gates hold for N consecutive
 * frames. Resets on any failing frame. Pure state machine.
 * @param {{required?:number}} [opts]
 */
export function createAutoCapture(opts = {}) {
  const required = opts.required ?? 3;
  let streak = 0;
  let captured = false;
  return {
    update(allPass) {
      if (allPass) streak++;
      else streak = 0;
      if (!captured && streak >= required) {
        captured = true;
        return { capture: true, streak };
      }
      return { capture: false, streak };
    },
    reset() { streak = 0; captured = false; },
    get streak() { return streak; },
    get captured() { return captured; },
  };
}

export default {
  GATES,
  DPI_MIN,
  DPI_WARN,
  FRAME_MARGIN,
  LIGHTING_ADAPT,
  LIGHTING_REJECT,
  QUAD_COVER_MIN,
  BLUR_MIN_VARIANCE,
  gateInFrame,
  effectiveDpi,
  gateDpi,
  laplacianVariance,
  gateBlur,
  gateLighting,
  gateMarkers,
  gateSingleSheet,
  runGates,
  createAutoCapture,
};
