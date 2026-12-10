// Regression tests for the ADM/Quick-Scan decoder resolution defect (D-078).
//
// The ADM geometry is defined on a 2480x3508 (300 DPI) canvas. A scan/PDF page
// rendered at a different resolution must scale the bubble radius through the
// template->scan homography; otherwise the inner sample circle grows past the
// printed outline and every option reads "marked".
//
// These tests build synthetic 200-DPI sheets (markers + filled bubbles painted at
// the scaled coordinates/radius) and verify QR/template selection, registration,
// identity grids, every answer position, blanks, multi-marks, manual review, and
// honest error propagation. No DOM, DB or PDF library needed.
import { test, check, summaryAsync } from './_testkit.mjs';
import adm from '../src/services/adm-sheet.js';
import { decodeSheet, SCAN_OUTCOMES } from '../src/services/scan-decoder.js';
import { readAdmSheet, homographyScale } from '../src/services/adm-reader.js';
import { parseZeduPayload } from '../src/services/qr-decode.js';

const TEMPLATE_300_W = 2480;
const TEMPLATE_300_H = 3508;
const SCALE = 1654 / 2480; // 200 DPI render of the same A4 page

function makeImage(width, height) {
  return { data: new Uint8Array(width * height).fill(255), width, height };
}

function paintGray(img, cx, cy, r) {
  const { data, width, height } = img;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(height - 1, Math.ceil(cy + r)); y += 1) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(width - 1, Math.ceil(cx + r)); x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) data[y * width + x] = 15;
    }
  }
}

// Markers scaled from template coordinates, in the same corner order the real
// detector returns (TL, TR, BR, BL).
function scaledMarkers(geo, scale = SCALE) {
  return geo.markers.map((m) => {
    const cx = (m.x + m.size / 2) * scale;
    const cy = (m.y + m.size / 2) * scale;
    const s = (m.size / 2) * scale;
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

function fakeQr(geo, overrides = {}) {
  const cfg = adm.ADM_TEMPLATES[geo.template_id];
  return {
    found: true,
    parsed: {
      ok: true,
      appId: 'ZEDU',
      schema: 'M00',
      templateId: geo.template_id,
      templateVersion: 'V01',
      questionCount: cfg.questionCount,
      options: 'ABCD',
      ...overrides,
    },
  };
}

function fillGrid(img, geo, grid, digits, scale) {
  if (!grid) return;
  for (let c = 0; c < grid.digit_columns; c += 1) {
    const row = grid.rows.find((r) => String(r.digit) === String(digits[c]));
    if (row) paintGray(img, row.centers_x[c] * scale, row.center_y * scale, adm.ADM_ID_BUBBLE.radiusPx * scale * 0.7);
  }
}

// Build a filled 200-DPI S50 sheet: cycling A-D answers, roll 92361, TEST ID
// 001, SET 01.
function buildFilledS50({ answerQuestions = 50, multiAt = null, fillIdentity = true } = {}) {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const img = makeImage(1654, 2339);
  const expected = [];
  for (const q of geo.questions) {
    if (q.question > answerQuestions) { expected.push(`${q.question}:-`); continue; }
    if (multiAt === q.question) {
      paintGray(img, q.options[0].centerX * SCALE, q.centerY * SCALE, adm.ADM_ANSWER_BUBBLE.radiusPx * SCALE * 0.7);
      paintGray(img, q.options[2].centerX * SCALE, q.centerY * SCALE, adm.ADM_ANSWER_BUBBLE.radiusPx * SCALE * 0.7);
      expected.push(`${q.question}:MULTI`);
      continue;
    }
    const opt = q.options[(q.question - 1) % 4];
    paintGray(img, opt.centerX * SCALE, q.centerY * SCALE, adm.ADM_ANSWER_BUBBLE.radiusPx * SCALE * 0.7);
    expected.push(`${q.question}:${opt.label}`);
  }
  if (fillIdentity) {
    fillGrid(img, geo, geo.roll_number, '92361', SCALE);
    fillGrid(img, geo, geo.test_id, '001', SCALE);
    fillGrid(img, geo, geo.set_number, '01', SCALE);
  }
  return { geo, img, expected };
}

const detectWith = (markers) => async () => ({ status: 'ready', markers, error: null });

// ─── Homography scale ───────────────────────────────────────────────────────
test('homographyScale reports the template->scan resolution ratio', () => {
  const img = { width: 2480, height: 3508 };
  // Identity homography (template pixels == scan pixels) -> 1.
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const s1 = homographyScale(identity);
  check('identity x=1', Math.abs(s1.x - 1) < 1e-9);
  check('identity y=1', Math.abs(s1.y - 1) < 1e-9);
  check('identity average=1', Math.abs(s1.average - 1) < 1e-9);

  // Uniform 200/300 scaling homography -> ~0.6667.
  const h = [SCALE, 0, 0, 0, SCALE, 0, 0, 0, 1];
  const s2 = homographyScale(h);
  check('scaled x ~0.667', Math.abs(s2.x - SCALE) < 1e-6);
  check('scaled average ~0.667', Math.abs(s2.average - SCALE) < 1e-6);
  void img;
});

// ─── QR / template selection for all four ADM templates ─────────────────────
test('QR payloads select ADM S50/S100/S150/S200', () => {
  for (const [id, cfg] of Object.entries(adm.ADM_TEMPLATES)) {
    const payload = `ZEDU|${id}|V01|Q${cfg.questionCount}|ABCD|M00`;
    const parsed = parseZeduPayload(payload);
    check(`${id} parses`, parsed.ok === true);
    check(`${id} schema M00`, parsed.schema === 'M00');
    check(`${id} count`, parsed.questionCount === cfg.questionCount);
  }
});

test('every ADM template registers and samples at 200 DPI', async () => {
  for (const id of Object.keys(adm.ADM_TEMPLATES)) {
    const geo = adm.buildAdmGeometry(id);
    const img = makeImage(1654, 2339);
    const res = await decodeSheet(img, {
      decodeQr: () => fakeQr(geo),
      detect: detectWith(scaledMarkers(geo)),
    });
    check(`${id} ok`, res.ok === true);
    check(`${id} template id`, res.templateId === id);
    check(`${id} questions sampled`, res.result.questions.length === geo.config.questionCount);
  }
});

// ─── Filled sheet: identity + all answers ───────────────────────────────────
test('200-DPI filled S50 decodes roll/TEST ID/SET and every answer', async () => {
  const { geo, img, expected } = buildFilledS50();
  const res = await decodeSheet(img, {
    decodeQr: () => fakeQr(geo),
    detect: detectWith(scaledMarkers(geo)),
  });
  check('ok', res.ok === true);
  check('complete', res.status === 'complete');
  check('roll 92361', res.result.rollNumber === '92361');
  check('testId 001', res.result.testId === '001');
  check('set 01', res.result.setNumber === '01');
  check('200 reads', res.result.reads.length === geo.config.questionCount * 4);

  const picks = res.result.questions.map((q) => `${q.questionId}:${(q.selection && q.selection[0]) || '-'}`).join(',');
  check('all 50 answers match the painted pattern', picks === expected.join(','));
  check('no ambiguous answers', res.result.questions.every((q) => q.state !== 'review'));
  check('no review items at all', res.result.reviewItems.length === 0);
});

test('blank answers are unattempted, not marked or reviewed', async () => {
  // Only the first 10 questions are filled; the rest are blank.
  const { geo, img } = buildFilledS50({ answerQuestions: 10 });
  const res = await readAdmSheet(img, geo, { detect: detectWith(scaledMarkers(geo)) });
  const blanks = res.questions.filter((q) => q.questionId > 10);
  check('40 blank questions', blanks.length === 40);
  check('all blank are unattempted', blanks.every((q) => q.state === 'unattempted'));
  check('no blanket ambiguous', blanks.every((q) => q.state !== 'review'));
});

test('two filled options in one question route to manual review', async () => {
  const { geo, img } = buildFilledS50({ multiAt: 7 });
  const res = await decodeSheet(img, {
    decodeQr: () => fakeQr(geo),
    detect: detectWith(scaledMarkers(geo)),
  });
  check('decode still ok (reviewable, not a failure)', res.ok === true);
  check('status pending-review', res.status === 'pending-review');
  const q7 = res.result.questions.find((q) => q.questionId === 7);
  check('Q7 needs review', q7.state === 'review');
  check('Q7 reason ambiguous', q7.reason === 'ambiguous-margin');
});

test('unread identity digits keep the sheet decodable but needing review', async () => {
  const { geo, img } = buildFilledS50({ fillIdentity: false });
  const res = await decodeSheet(img, {
    decodeQr: () => fakeQr(geo),
    detect: detectWith(scaledMarkers(geo)),
  });
  check('ok (questions decoded)', res.ok === true);
  check('pending-review', res.status === 'pending-review');
  const ids = res.result.reviewItems.map((i) => i.questionId);
  check('roll flagged', ids.includes('roll'));
  check('testId flagged', ids.includes('testId'));
  check('setNumber flagged', ids.includes('setNumber'));
});

// ─── Error propagation (meaningful failures, not a generic decode-error) ─────
test('QR not found reports template-unidentified', async () => {
  const res = await decodeSheet(makeImage(1654, 2339), { decodeQr: () => ({ found: false, reason: 'qr-not-found' }) });
  check('not ok', res.ok === false);
  check('outcome template-unidentified', res.outcome === SCAN_OUTCOMES.TEMPLATE_UNIDENTIFIED);
});

test('unsupported schema is reported honestly', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const res = await decodeSheet(makeImage(1654, 2339), { decodeQr: () => fakeQr(geo, { schema: 'M01' }) });
  check('not ok', res.ok === false);
  check('outcome unsupported-schema', res.outcome === SCAN_OUTCOMES.UNSUPPORTED_SCHEMA);
  check('schema surfaced', res.schema === 'M01');
});

test('missing registration markers report registration-failed', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const res = await decodeSheet(makeImage(1654, 2339), {
    decodeQr: () => fakeQr(geo),
    detect: detectWith([]),
  });
  check('not ok', res.ok === false);
  check('outcome registration-failed', res.outcome === SCAN_OUTCOMES.REGISTRATION_FAILED);
  check('pending-review result retained', res.result.status === 'pending-review');
});

test('detector error is surfaced, not swallowed as decode-error', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const res = await decodeSheet(makeImage(1654, 2339), {
    decodeQr: () => fakeQr(geo),
    detect: async () => ({ status: 'error', markers: [], error: 'vendor missing' }),
  });
  check('not ok', res.ok === false);
  check('outcome registration-failed', res.outcome === SCAN_OUTCOMES.REGISTRATION_FAILED);
});

await summaryAsync();
