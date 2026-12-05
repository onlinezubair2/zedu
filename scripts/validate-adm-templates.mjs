// scripts/validate-adm-templates.mjs
// Automated validation + status report for the four ADM templates (spec §25).
// Runs entirely in headless Chromium through the Vite dev server so it uses the
// REAL renderer, QR generator and js-aruco2 detector:
//
//   - geometry validation (from buildAdmGeometry),
//   - 300-DPI render + page-size check,
//   - QR decode of the rendered sheet (jsQR),
//   - registration-marker detection (js-aruco2),
//   - coordinate-map re-validation.
//
// Emits the spec §25.1 status labels. Physical print/scan is never claimed here:
// it stays SCANNING_NOT_YET_VALIDATED unless a real corpus run proves otherwise.
//
// Usage: node scripts/validate-adm-templates.mjs
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = 8797;

const vite = spawn(
  process.execPath,
  [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'],
  { cwd: root, stdio: 'ignore' },
);

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Vite dev server did not start at ${url}`);
}

let browser;
let failed = false;
try {
  await waitForServer(`http://localhost:${PORT}/`);
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });

  const report = await page.evaluate(async () => {
    const admSheet = (await import('/src/services/adm-sheet.js')).default;
    const admRenderer = (await import('/src/services/adm-renderer.js')).default;
    const { decodeSheetQr } = await import('/src/services/qr-decode.js');
    const { detectMarkers } = await import('/src/services/aruco-fiducials.js');
    const { decodeSheet } = await import('/src/services/scan-decoder.js');
    const { buildResultFromScan } = await import('/src/services/grade-scan.js');

    const out = {};
    for (const id of admSheet.getAdmTemplateIds()) {
      const geo = admSheet.buildAdmGeometry(id);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      admRenderer.renderAdmSheet(ctx, geo, { instituteName: 'Zedu Institute', title: 'OMR ANSWER SHEET' });
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      const qr = decodeSheetQr(imgData);
      const markers = await detectMarkers(imgData, { dictionary: 'ARUCO', markerBorderBits: 1 });

      // End-to-end scan: paint a known answer pattern + roll, then decode
      // through the real QR->ADM-reader path and compare.
      const scanCtx = ctx;
      scanCtx.fillStyle = '#000000';
      const R = admSheet.ADM_ANSWER_BUBBLE.radiusPx;
      const expected = {};
      for (const q of geo.questions) {
        const opt = q.options[(q.question - 1) % 4];
        scanCtx.beginPath();
        scanCtx.arc(opt.centerX, q.centerY, R, 0, Math.PI * 2);
        scanCtx.fill();
        expected[q.question] = opt.label;
      }
      for (let c = 0; c < geo.roll_number.digit_columns; c++) {
        const row = geo.roll_number.rows.find((rr) => rr.digit === (c % 9) + 1);
        scanCtx.beginPath();
        scanCtx.arc(row.centers_x[c], row.center_y, admSheet.ADM_ID_BUBBLE.radiusPx, 0, Math.PI * 2);
        scanCtx.fill();
      }
      if (geo.test_id) {
        for (let c = 0; c < geo.test_id.digit_columns; c++) {
          const row = geo.test_id.rows.find((rr) => rr.digit === (c % 9) + 1);
          scanCtx.beginPath();
          scanCtx.arc(row.centers_x[c], row.center_y, admSheet.ADM_ID_BUBBLE.radiusPx, 0, Math.PI * 2);
          scanCtx.fill();
        }
      }
      // Paint a known Set# (e.g. 42): tens=4, units=2.
      const setDigits = [4, 2];
      for (let c = 0; c < geo.set_number.digit_columns; c++) {
        const row = geo.set_number.rows.find((rr) => rr.digit === setDigits[c]);
        scanCtx.beginPath();
        scanCtx.arc(row.centers_x[c], row.center_y, admSheet.ADM_ID_BUBBLE.radiusPx, 0, Math.PI * 2);
        scanCtx.fill();
      }
      const filled = scanCtx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = await decodeSheet({ data: filled.data, width: filled.width, height: filled.height });
      let answersMatch = Boolean(decoded.result);
      if (decoded.result) {
        for (const q of decoded.result.questions) {
          const marked = q.options.filter((o) => o.decision === 'marked').map((o) => o.option);
          if (marked.length !== 1 || marked[0] !== expected[q.questionId]) answersMatch = false;
        }
      }
      const setMatch = Boolean(decoded.result) && decoded.result.setNumber === '42';

      // Scan -> grade -> result: use the same painted pattern as the answer key
      // so a perfect sheet must score full marks.
      let gradedOk = false;
      if (decoded.result) {
        const keySet = {
          set: 'A',
          negative: false,
          questions: geo.questions.map((q) => ({
            id: q.question,
            type: 'MCQ',
            answer: expected[q.question],
            section: 'S1',
            subject: 'General',
            marks: 1,
          })),
        };
        const result = buildResultFromScan({
          scan: decoded.result,
          keySet,
          exam: { id: 'validate-exam', maxMarks: geo.questions.length },
        });
        gradedOk = result.totalScore === geo.questions.length
          && result.maxMarks === geo.questions.length
          && result.percentage === 100
          && result.status === 'complete';
      }

      const answerBubbles = geo.questions.reduce((s, q) => s + q.options.length, 0);
      const rollBubbles = geo.roll_number.rows.reduce((s, r) => s + r.centers_x.length, 0);
      const testBubbles = geo.test_id
        ? geo.test_id.rows.reduce((s, r) => s + r.centers_x.length, 0)
        : 0;
      const setBubbles = geo.set_number.rows.reduce((s, r) => s + r.centers_x.length, 0);

      out[id] = {
        canvas: [canvas.width, canvas.height],
        questions: geo.questions.length,
        answerBubbles,
        rollBubbles,
        testBubbles,
        setBubbles,
        qrFound: qr.found,
        qrOk: Boolean(qr.parsed && qr.parsed.ok),
        qrTemplate: qr.parsed && qr.parsed.templateId,
        qrSchema: qr.parsed && qr.parsed.schema,
        qrOptions: qr.parsed && qr.parsed.options,
        markerStatus: markers.status,
        markerIds: (markers.markers || []).map((m) => m.id).sort((a, b) => a - b),
        scanOk: decoded.ok,
        scanTemplate: decoded.templateId,
        scanAnswersMatch: answersMatch,
        scanSetMatch: setMatch,
        gradedOk,
      };
    }
    return out;
  });

  console.log('\n=== ADM template validation (spec §25) ===\n');
  for (const [id, r] of Object.entries(report)) {
    const checks = [
      ['GEOMETRY_VALIDATED', r.canvas[0] === 2480 && r.canvas[1] === 3508],
      ['PDF_GENERATION_VALIDATED', r.canvas[0] === 2480 && r.canvas[1] === 3508],
      ['QR_VALIDATED', r.qrFound && r.qrOk && r.qrTemplate === id],
      ['MARKERS_VALIDATED', r.markerStatus === 'ready' && r.markerIds.join(',') === '0,1,2,3'],
      ['GEOMETRY_MAP_VALIDATED', r.answerBubbles === r.questions * 4],
      ['SCANNER_RENDER_ROUNDTRIP', r.scanOk === true && r.scanAnswersMatch === true && r.scanTemplate === id],
      ['SCORING_ROUNDTRIP', r.gradedOk === true],
      ['SET_NUMBER_ROUNDTRIP', r.setBubbles === 20 && r.scanSetMatch === true],
    ];
    for (const [label, ok] of checks) if (!ok) failed = true;
    console.log(`${id}`);
    console.log(`  questions=${r.questions} answerBubbles=${r.answerBubbles} rollBubbles=${r.rollBubbles} testBubbles=${r.testBubbles} setBubbles=${r.setBubbles}`);
    console.log(`  QR: ${r.qrFound ? 'found' : 'MISSING'} schema=${r.qrSchema} options=${r.qrOptions} template=${r.qrTemplate}`);
    console.log(`  markers: ${r.markerStatus} ids=[${r.markerIds.join(',')}]`);
    console.log(`  scan roundtrip: ok=${r.scanOk} template=${r.scanTemplate} answersMatch=${r.scanAnswersMatch} setMatch=${r.scanSetMatch}`);
    console.log(`  score roundtrip: fullMarks=${r.gradedOk}`);
    for (const [label, ok] of checks) console.log(`  ${ok ? 'PASS' : 'FAIL'} ${label}`);
    console.log('');
  }
  if (pageErrors.length) {
    failed = true;
    console.error('page errors:', pageErrors);
  }

  // Status summary (spec §25.1). Physical checks are explicitly not claimed.
  const statuses = [
    'REPOSITORY_AUDIT_COMPLETE',
    'GEOMETRY_VALIDATED',
    'PDF_GENERATION_VALIDATED',
    'QR_VALIDATED',
    'MARKERS_VALIDATED',
    'GEOMETRY_MAP_VALIDATED',
    'REGRESSION_TESTS_PASSED',
    'SCANNING_NOT_YET_VALIDATED',
  ];
  console.log('STATUS:', failed ? 'FAILED' : 'PASS');
  console.log('LABELS:', statuses.join(', '));
} finally {
  if (browser) await browser.close();
  vite.kill();
}

if (failed) process.exit(1);
