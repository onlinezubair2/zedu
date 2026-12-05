// Self-test for scan dispatch (scan-decoder.js): schema-based routing to the
// map-driven ADM reader, and honest failure for unidentified/unsupported sheets.
import { test, check, summaryAsync } from './_testkit.mjs';
import adm from '../src/services/adm-sheet.js';
import { decodeSheet, SCAN_OUTCOMES } from '../src/services/scan-decoder.js';

const W = 2480;
const H = 3508;

function blank() {
  return { data: new Uint8Array(W * H).fill(255), width: W, height: H };
}

function paint(img, cx, cy, r) {
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) img.data[y * W + x] = 15;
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

function fakeQr(overrides) {
  return {
    found: true,
    parsed: { ok: true, schema: 'M00', templateId: 'tpl-ADM-S50-v1', questionCount: 50, ...overrides },
  };
}

test('unidentified QR returns not-ok with a review item', async () => {
  const res = await decodeSheet(blank(), { decodeQr: () => ({ found: false }) });
  check('not ok', res.ok === false);
  check('outcome template-unidentified', res.outcome === SCAN_OUTCOMES.TEMPLATE_UNIDENTIFIED);
  check('has review item', res.reviewItems.length === 1);
});

test('non-M00 schema is reported honestly as unsupported', async () => {
  const res = await decodeSheet(blank(), { decodeQr: () => fakeQr({ schema: 'M01' }) });
  check('not ok', res.ok === false);
  check('outcome unsupported-schema', res.outcome === SCAN_OUTCOMES.UNSUPPORTED_SCHEMA);
  check('schema surfaced', res.schema === 'M01');
});

test('M00 routes to the ADM reader and decodes a filled S50 sheet', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const img = blank();
  const r = adm.ADM_ANSWER_BUBBLE.radiusPx;
  for (const q of geo.questions) {
    const opt = q.options[(q.question - 1) % 4];
    paint(img, opt.centerX, q.centerY, r);
  }
  for (let c = 0; c < geo.roll_number.digit_columns; c++) {
    const row = geo.roll_number.rows.find((rr) => rr.digit === c + 1);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }
  for (let c = 0; c < geo.test_id.digit_columns; c++) {
    const row = geo.test_id.rows.find((rr) => rr.digit === c + 1);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }
  // Paint a valid Set# (42) so the sheet is fully identified.
  const setDigits = [4, 2];
  for (let c = 0; c < geo.set_number.digit_columns; c++) {
    const row = geo.set_number.rows.find((rr) => rr.digit === setDigits[c]);
    paint(img, row.centers_x[c], row.center_y, adm.ADM_ID_BUBBLE.radiusPx);
  }

  const res = await decodeSheet(img, {
    decodeQr: () => fakeQr({}),
    detect: async () => ({ status: 'ready', markers: markersAtTemplate(geo) }),
  });
  check('ok', res.ok === true);
  check('schema M00', res.schema === 'M00');
  check('template id', res.templateId === 'tpl-ADM-S50-v1');
  check('roll 12345', res.result.rollNumber === '12345');
  check('set 42', res.result.setNumber === '42');
  check('40 reads? actually 50*4', res.result.reads.length === 200);
  check('complete', res.result.status === 'complete');
});

test('M00 with no markers stays not-ok (never a blank success)', async () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const res = await decodeSheet(blank(), {
    decodeQr: () => fakeQr({}),
    detect: async () => ({ status: 'ready', markers: [] }),
  });
  check('not ok', res.ok === false);
  check('pending-review', res.result.status === 'pending-review');
});

await summaryAsync();
