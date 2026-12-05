// Self-test for the map-driven Addmen scanner (adm-reader.js).
// Uses an identity homography (markers at their template centres) and a
// synthetic grayscale image where known bubbles are painted dark, so the
// routing/identity decoding is exercised without a real capture.
import { test, check, summary, summaryAsync } from './_testkit.mjs';
import adm from '../src/services/adm-sheet.js';
import {
  resolveAdmTemplate,
  fitAdmHomography,
  readAdmSheet,
  ADM_REVIEW_REASONS,
} from '../src/services/adm-reader.js';

const W = 2480;
const H = 3508;

function blank() {
  return { data: new Uint8Array(W * H).fill(255), width: W, height: H };
}

function paint(img, cx, cy, r) {
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(W - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(H - 1, Math.ceil(cy + r));
  const r2 = r * r;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) img.data[y * W + x] = 15;
    }
  }
}

function markersAtTemplate(geo) {
  return geo.markers.map((m) => {
    const cx = m.x + m.size / 2;
    const cy = m.y + m.size / 2;
    const s = m.size / 2;
    return {
      id: m.id,
      corners: [
        { x: cx - s, y: cy - s },
        { x: cx + s, y: cy - s },
        { x: cx + s, y: cy + s },
        { x: cx - s, y: cy + s },
      ],
    };
  });
}

function detectReady(geo) {
  return async () => ({ status: 'ready', markers: markersAtTemplate(geo) });
}

test('resolveAdmTemplate accepts a valid M00 payload', () => {
  const r = resolveAdmTemplate({
    found: true,
    parsed: { ok: true, schema: 'M00', templateId: 'tpl-ADM-S50-v1', questionCount: 50 },
  });
  check('resolved', r.ok === true);
  check('geometry built', r.geometry && r.geometry.template_id === 'tpl-ADM-S50-v1');
});

test('resolveAdmTemplate rejects unknown template / wrong schema / count', () => {
  check('missing qr', resolveAdmTemplate(null).ok === false);
  check('bad schema', resolveAdmTemplate({
    found: true, parsed: { ok: true, schema: 'M01', templateId: 'tpl-ADM-S50-v1', questionCount: 50 },
  }).ok === false);
  check('unknown id', resolveAdmTemplate({
    found: true, parsed: { ok: true, schema: 'M00', templateId: 'nope', questionCount: 50 },
  }).ok === false);
  check('count mismatch', resolveAdmTemplate({
    found: true, parsed: { ok: true, schema: 'M00', templateId: 'tpl-ADM-S50-v1', questionCount: 999 },
  }).ok === false);
});

test('fitAdmHomography needs four matching markers', () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const all = markersAtTemplate(geo);
  check('identity homography fits', Array.isArray(fitAdmHomography(all, geo)));
  check('three markers rejected', fitAdmHomography(all.slice(0, 3), geo) === null);
  check('none rejected', fitAdmHomography([], geo) === null);
});

test('missing markers route to review, never a blank success', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const res = await readAdmSheet(blank(), geo, { detect: async () => ({ status: 'ready', markers: [] }) });
  check('pending-review', res.status === 'pending-review');
  check('registration-failed review', res.reviewItems.some((r) => r.reason === ADM_REVIEW_REASONS.REGISTRATION_FAILED));
});

test('S50 full read: answers + roll + test id decode exactly', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const img = blank();
  const r = adm.ADM_ANSWER_BUBBLE.radiusPx;

  // Known answer pattern: A/B/C/D by question index.
  const expected = {};
  for (const q of geo.questions) {
    const idx = (q.question - 1) % 4;
    const opt = q.options[idx];
    paint(img, opt.centerX, q.centerY, r);
    expected[q.question] = opt.label;
  }

  // Roll number 1,2,3,4,5 across the five digit columns.
  const rollDigits = [1, 2, 3, 4, 5];
  geo.roll_number.rows.forEach(() => {});
  for (let c = 0; c < geo.roll_number.digit_columns; c++) {
    const row = geo.roll_number.rows.find((rr) => rr.digit === rollDigits[c]);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }
  // Test ID 7,8,9.
  const testDigits = [7, 8, 9];
  for (let c = 0; c < geo.test_id.digit_columns; c++) {
    const row = geo.test_id.rows.find((rr) => rr.digit === testDigits[c]);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }
  // Set# 42 (tens=4, units=2) so the sheet is fully identified.
  const setDigits = [4, 2];
  for (let c = 0; c < geo.set_number.digit_columns; c++) {
    const row = geo.set_number.rows.find((rr) => rr.digit === setDigits[c]);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }

  const res = await readAdmSheet(img, geo, { detect: detectReady(geo) });
  check('status complete', res.status === 'complete');
  check('template id', res.templateId === 'tpl-ADM-S50-v1');
  check('roll 12345', res.rollNumber === '12345');
  check('test id 789', res.testId === '789');
  check('set 42', res.setNumber === '42');
  let answersOk = true;
  for (const q of res.questions) {
    const marked = q.options.filter((o) => o.decision === 'marked').map((o) => o.option);
    if (marked.length !== 1 || marked[0] !== expected[q.questionId]) answersOk = false;
  }
  check('all answers match pattern', answersOk);
  check('no review items', res.reviewItems.length === 0);
});

test('S200 reads 200 questions and its Test ID', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S200-v1');
  const img = blank();
  const r = adm.ADM_ANSWER_BUBBLE.radiusPx;
  for (const q of geo.questions) {
    const opt = q.options[(q.question - 1) % 4];
    paint(img, opt.centerX, q.centerY, r);
  }
  for (let c = 0; c < geo.roll_number.digit_columns; c++) {
    const row = geo.roll_number.rows.find((rr) => rr.digit === (c % 10) + 1);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }
  const testDigits = [7, 8, 9];
  for (let c = 0; c < geo.test_id.digit_columns; c++) {
    const row = geo.test_id.rows.find((rr) => rr.digit === testDigits[c]);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }
  const setDigits = [4, 2];
  for (let c = 0; c < geo.set_number.digit_columns; c++) {
    const row = geo.set_number.rows.find((rr) => rr.digit === setDigits[c]);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }
  const res = await readAdmSheet(img, geo, { detect: detectReady(geo) });
  check('200 questions', res.questions.length === 200);
  check('test id 789', res.testId === '789');
  check('roll has 5 digits', typeof res.rollNumber === 'string' && res.rollNumber.length === 5);
});

test('blank sheet yields unattempted answers and a roll review item', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const res = await readAdmSheet(blank(), geo, { detect: detectReady(geo) });
  check('pending-review (roll blank)', res.status === 'pending-review');
  check('all answers unattempted', res.questions.every((q) => q.state === 'unattempted'));
  check('no false marks', res.reads.every((rd) => rd.state === 'empty'));
  check('roll is null', res.rollNumber === null);
});

await summaryAsync();
