// scripts/sheet-preset-audit.js
// P2.1 - Sheet preset audit for print path.
//
// Audits every preset in the standard presets registry:
// - Question grid fits A4 at 300 dpi
// - No bubble overlap between zones
// - Scannable geometry (bubble sizes, gaps, margins)
// - Two-up cut-line clearance
// - Numeric block capacity per preset
//
// Usage: node scripts/sheet-preset-audit.js
// Exits 0 on green, 1 on any failure.

import {
  getPageDimensions,
  mmToPx,
  BUBBLE_DIAMETER_PX,
  BUBBLE_CENTER_PX,
  QUESTIONS_BUBBLES_PER_ROW,
  getQuestionRowsCount,
  getCornerMarkerPositions,
  getTwoUpSheetRegions,
  verifyCutLineClearance,
  verifyBubbleGridFit,
  MARGIN_LEFT_MM,
  MARGIN_TOP_MM,
  A4_WIDTH_MM,
  A4_HEIGHT_MM,
  getSetCodeBubblePositions,
  getRollGridBubblePositions,
  QUESTIONS_ZONE_TOP_PX,
  ROLL_GRID_ZONE_TOP_PX,
  SET_CODE_ZONE_TOP_PX,
} from '../src/services/sheet-geometry.js';
import { getPresetIds, getPresetById, countTotalNumericBlocks } from '../src/services/standard-sheets.js';
import sheetRenderer from '../src/services/sheet-renderer.js';
import admRenderer from '../src/services/adm-renderer.js';
import admSheet from '../src/services/adm-sheet.js';
import { parseZeduPayload, buildPresetPackPayload } from '../src/services/qr-decode.js';

const results = [];
let allGreen = true;

// Minimal canvas 2D context stub: the pack audit never inspects pixels, only
// the returned QR payload string.
function makeCtx() {
  return new Proxy({}, {
    get: (target, prop) => {
      if (prop === 'canvas') return { width: 0, height: 0 };
      if (prop === 'measureText') return () => ({ width: 0 });
      return () => {};
    },
  });
}

function report(presetId, name, ok, detail) {
  const status = ok ? 'OK' : 'FAIL';
  results.push({ presetId, name, status, detail });
  if (!ok) allGreen = false;
  const icon = ok ? '✓' : '✗';
  console.log(`  ${icon} ${name}${detail ? ': ' + detail : ''}`);
}

function auditPreset(presetId) {
  const preset = getPresetById(presetId);
  console.log(`\n--- ${presetId} (${preset.questionCount} questions) ---`);

  // 1. Page dimensions
  const page = getPageDimensions();
  report(presetId, 'page-dimensions', page.width === 2480 && page.height === 3508,
    `${page.width}x${page.height} px`);

  // 2. Question grid fit
  const fit = verifyBubbleGridFit(preset.questionCount);
  report(presetId, 'question-grid-fit', fit.fits,
    `${fit.rows} rows, ${fit.gridHeightPx} px / ${fit.availablePx} px available`);

  // 3. Row count sanity
  const expectedRows = Math.ceil(preset.questionCount / QUESTIONS_BUBBLES_PER_ROW);
  report(presetId, 'row-count', preset.layout.rows === expectedRows,
    `${preset.layout.rows} rows`);

  // 4. Bubble size sanity
  report(presetId, 'bubble-size', BUBBLE_DIAMETER_PX === 47,
    `${BUBBLE_DIAMETER_PX} px (4 mm @ 300 dpi)`);

  // 5. Bubble gap sanity
  report(presetId, 'bubble-gap', BUBBLE_CENTER_PX === BUBBLE_DIAMETER_PX + 2,
    `${BUBBLE_CENTER_PX} px center step`);

  // 6. Corner markers within margins
  const markers = getCornerMarkerPositions(page.width, page.height);
  let markersOk = true;
  Object.values(markers).forEach((m) => {
    if (m.center.x < MARGIN_LEFT_MM * (300 / 25.4) || m.center.y < MARGIN_TOP_MM * (300 / 25.4)) {
      markersOk = false;
    }
    const pxPerMm = 300 / 25.4;
    const minX = MARGIN_LEFT_MM * pxPerMm;
    const minY = MARGIN_TOP_MM * pxPerMm;
    if (m.center.x < minX || m.center.y < minY) markersOk = false;
  });
  report(presetId, 'corner-markers-in-margin', markersOk);

  // 7. Two-up cut-line clearance (for presets that support it)
  if (preset.print['2-up'].enabled) {
    const regions = getTwoUpSheetRegions(page.width, page.height);
    const clearance = verifyCutLineClearance(page.height, regions.top.height);
    report(presetId, 'two-up-cut-clearance', clearance.clears,
      `top=${clearance.topClearance} px, bottom=${clearance.bottomClearance} px`);
  }

  // 8. Set-code zone bubble positions (always present)
  const setPositions = getSetCodeBubblePositions(Math.round(MARGIN_LEFT_MM * 300 / 25.4));
  report(presetId, 'set-code-zone', setPositions.length === 4,
    `4 bubbles (A-D)`);

  // 9. Roll grid zone positions (always present)
  const rollPositions = getRollGridBubblePositions(Math.round(MARGIN_LEFT_MM * 300 / 25.4), ROLL_GRID_ZONE_TOP_PX);
  report(presetId, 'roll-grid-zone', rollPositions.length === 30,
    `30 bubbles (10 cols x 3 rows)`);

  // 10. Numeric block capacity
  const blockCounts = countTotalNumericBlocks();
  const blockCount = blockCounts[presetId] || 0;
  report(presetId, 'numeric-blocks', blockCount > 0,
    `${blockCount} blocks (digits=${preset.numeric.digits}, sign=${preset.numeric.hasSign}, decimal=${preset.numeric.hasDecimal})`);

  // 11. Layout version
  report(presetId, 'layout-version', preset.layout.version === 'v1');

  // 12. Paper size
  report(presetId, 'paper-a4', preset.layout.paper === 'A4');

  // 13. DPI
  report(presetId, 'dpi-300', preset.layout.dpi === 300);
}

// Main
console.log('P2.1 Sheet Preset Audit');
console.log('========================');

const presetIds = getPresetIds();
console.log(`\nAuditing ${presetIds.length} presets: ${presetIds.join(', ')}`);

for (const id of presetIds) {
  auditPreset(id);
}

console.log('\n========================');
console.log(`Result: ${allGreen ? 'ALL GREEN' : 'SOME FAILURES'}`);
console.log(`Total checks: ${results.length}, Passed: ${results.filter((r) => r.status === 'OK').length}, Failed: ${results.filter((r) => r.status === 'FAIL').length}`);

// ---------------------------------------------------------------------------
// P2.2 - Renderer verification
// ---------------------------------------------------------------------------

console.log('\nP2.2 Renderer Verification');
console.log('===========================');

const rendererResults = [];

// Check 1: EVB1 payload format
function checkPayload() {
  try {
    const payload = sheetRenderer.buildEVB1Payload('tpl-EVB-S50-v1', 'EXAM-2025-01');
    const formatOk = /^EVB1;t=.*;x=.*$/.test(payload);
    const lengthOk = payload.length <= 64;
    report('RENDERER', 'evb1-payload-format', formatOk && lengthOk,
      `${payload} (${payload.length} chars)`);
    rendererResults.push(formatOk && lengthOk);
  } catch (err) {
    report('RENDERER', 'evb1-payload-format', false, err.message);
    rendererResults.push(false);
  }
}

// Check 2: Payload length limit rejection
function checkPayloadLength() {
  try {
    const longId = 'tpl-' + 'X'.repeat(70) + '-v1';
    sheetRenderer.buildEVB1Payload(longId, 'EXAM');
    report('RENDERER', 'evb1-payload-reject-long', false, 'Should have thrown');
    rendererResults.push(false);
  } catch (err) {
    report('RENDERER', 'evb1-payload-reject-long', true,
      `Rejected: ${err.message}`);
    rendererResults.push(true);
  }
}

// Check 3: ArUco marker grid generation
function checkArucoMarkers() {
  // D-050: ids 0-3 use the authoritative js-aruco2 ARUCO dictionary codes and
  // the grid cells are the characters '0'/'1' (bit '1' = white inner cell).
  let ok = true;
  for (let id = 0; id <= 3; id++) {
    try {
      const grid = sheetRenderer.generateArucoInnerGrid(id);
      const valid = grid.length === 5 && grid.every((r) => r.length === 5 && r.every((v) => v === '0' || v === '1'));
      if (!valid) {
        report('RENDERER', `aruco-id-${id}`, false, 'Invalid grid dimensions or values');
        ok = false;
      } else {
        report('RENDERER', `aruco-id-${id}`, true, '5x5 bit-string grid');
      }
      rendererResults.push(valid);
    } catch (err) {
      report('RENDERER', `aruco-id-${id}`, false, err.message);
      rendererResults.push(false);
    }
  }
}

// Check 4: ArUco corner markers match the detector dictionary codes (D-050).
function checkArucoParity() {
  try {
    const EXPECTED = [0x1084210, 0x1084217, 0x1084209, 0x108420e];
    let consistent = true;
    for (let id = 0; id <= 3; id++) {
      const bits = sheetRenderer.generateArucoInnerGrid(id).flat().join('');
      if (bits !== EXPECTED[id].toString(2).padStart(25, '0')) consistent = false;
    }
    report('RENDERER', 'aruco-dictionary-match', consistent,
      'corner codes match js-aruco2 ARUCO dictionary');
    rendererResults.push(consistent);
  } catch (err) {
    report('RENDERER', 'aruco-dictionary-match', false, err.message);
    rendererResults.push(false);
  }
}

// Check 5: ArUco marker ID validation
function checkArucoValidation() {
  try {
    sheetRenderer.generateArucoInnerGrid(-1);
    report('RENDERER', 'aruco-id-reject-negative', false, 'Should have thrown');
    rendererResults.push(false);
  } catch (err) {
    report('RENDERER', 'aruco-id-reject-negative', true,
      `Rejected -1: ${err.message}`);
    rendererResults.push(true);
  }

  try {
    sheetRenderer.generateArucoInnerGrid(1023);
    report('RENDERER', 'aruco-id-reject-overflow', false, 'Should have thrown');
    rendererResults.push(false);
  } catch (err) {
    report('RENDERER', 'aruco-id-reject-overflow', true,
      `Rejected 1023: ${err.message}`);
    rendererResults.push(true);
  }
}

// Check 6: All presets renderable
function checkAllPresetsRenderable() {
  const all = sheetRenderer.verifyAllPresets('TEST-001');
  const allOk = all.summary.passed === all.summary.total;
  report('RENDERER', 'all-presets-renderable', allOk,
    `${all.summary.passed}/${all.summary.total} presets`);
  rendererResults.push(allOk);
}

checkPayload();
checkPayloadLength();
checkArucoMarkers();
checkArucoParity();
checkArucoValidation();
checkAllPresetsRenderable();

console.log('\n========================');

// ---------------------------------------------------------------------------
// P4.2 - Pre-filled pack audit (ADM templates).
//
// For every ADM template, render a pre-filled variant (name printed, roll
// pre-bubbled, QR payload carrying r=<roll>) and verify the spec §8.2 checks:
// - fit A4 (render does not throw)
// - roll fits the roll-number grid (<= rollNumberDigits)
// - QR payload scannable: build -> parse -> embedded roll round-trips
// - template-only core fields unchanged by the r= extension
// ---------------------------------------------------------------------------

console.log('\nP4.2 Pre-filled Pack Audit');
console.log('===========================');

const packResults = [];
const ADM_IDS = admSheet.getAdmTemplateIds();
const PACK_ROLLS = ['20240', '00007', '12345'];

for (const id of ADM_IDS) {
  const geo = admSheet.buildAdmGeometry(id);
  const fitsGrid = geo.roll_number.digit_columns;
  for (const roll of PACK_ROLLS) {
    try {
      const ok = roll.length <= fitsGrid;
      report('ADM', `${id} roll-fits-grid (${roll})`, ok,
        `${roll} digit(s) <= ${fitsGrid} grid columns`);
      packResults.push(ok);
      if (!ok) continue;

      const meta = admRenderer.renderAdmSheet(makeCtx(), geo, {
        instituteName: 'Zedu Institute',
        title: 'OMR ANSWER SHEET',
        roll,
        name: roll,
      });
      const payloadOk = typeof meta.qrPayload === 'string';
      report('ADM', `${id} pack-renderable (${roll})`, payloadOk, `${meta.qrPayload.length} char payload`);
      packResults.push(payloadOk);
      if (!payloadOk) continue;

      const parsed = parseZeduPayload(meta.qrPayload);
      const roundTripOk = parsed.ok && parsed.roll === roll &&
        parsed.templateId === geo.template_id &&
        parsed.questionCount === geo.config.questionCount;
      report('ADM', `${id} pack-qr-round-trip (${roll})`, roundTripOk,
        `embedded roll=${parsed.roll ?? 'MISSING'}`);
      packResults.push(roundTripOk);
    } catch (err) {
      report('ADM', `${id} pack-renderable (${roll})`, false, err.message);
      packResults.push(false);
    }
  }

  // The r= extension must not corrupt the template-only payload for S200.
  const basePayload = geo.qr_payload;
  try {
    const extended = buildPresetPackPayload(basePayload, '00001');
    const parsed = parseZeduPayload(extended);
    const safe = parsed.ok && !basePayload.includes('ABCDE') && !extended.includes('ABCDE');
    report('ADM', `${id} payload-r-safe`, safe, 'no ABCDE introduced by r=');
    packResults.push(safe);
  } catch (err) {
    report('ADM', `${id} payload-r-safe`, false, err.message);
    packResults.push(false);
  }
}

console.log('\n========================');
const rendererGreen = rendererResults.every((r) => r);
const packGreen = packResults.length > 0 && packResults.every((r) => r);
console.log(`Result: ${allGreen && rendererGreen && packGreen ? 'ALL GREEN' : 'SOME FAILURES'}`);
const totalChecks = results.length + rendererResults.length + packResults.length;
const totalPassed = results.filter((r) => r.status === 'OK').length + rendererResults.filter((r) => r).length + packResults.filter((r) => r).length;
const totalFailed = results.filter((r) => r.status === 'FAIL').length + rendererResults.filter((r) => !r).length + packResults.filter((r) => !r).length;
console.log(`Total checks: ${totalChecks}, Passed: ${totalPassed}, Failed: ${totalFailed}`);

if (!allGreen || !rendererGreen || !packGreen) {
  process.exit(1);
}
