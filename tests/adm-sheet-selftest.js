// Self-test for the Addmen-style template family (adm-sheet.js).
// Locks the geometry invariants from the v4 master specification, adapted to
// the owner's requirement that the roll number is 5 digits.
import { test, check, summary } from './_testkit.mjs';
import adm from '../src/services/adm-sheet.js';
import admRenderer from '../src/services/adm-renderer.js';

const IDS = adm.getAdmTemplateIds();

test('four ADM templates exist with expected ids', () => {
  check('4 templates', IDS.length === 4);
  check('S50', IDS.includes('tpl-ADM-S50-v1'));
  check('S100', IDS.includes('tpl-ADM-S100-v1'));
  check('S150', IDS.includes('tpl-ADM-S150-v1'));
  check('S200', IDS.includes('tpl-ADM-S200-v1'));
});

test('roll number is 5 digits (50 bubbles) on every template', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    check(`${id} roll 5 cols`, g.roll_number.digit_columns === 5);
    check(`${id} roll 50 bubbles`, g.roll_number.rows.length * 5 === 50);
    check(`${id} roll digit order 1..9,0`, g.roll_number.digit_order.join('') === '1234567890');
  }
});

test('answer bubble totals match the spec', () => {
  const expected = { 'tpl-ADM-S50-v1': 200, 'tpl-ADM-S100-v1': 400, 'tpl-ADM-S150-v1': 600, 'tpl-ADM-S200-v1': 800 };
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    const answers = g.questions.reduce((s, q) => s + q.options.length, 0);
    check(`${id} answers ${expected[id]}`, answers === expected[id]);
    check(`${id} question count`, g.questions.length === expected[id] / 4);
  }
});

test('every question has exactly A,B,C,D (no E anywhere)', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    const allAbcd = g.questions.every((q) => q.options.map((o) => o.label).join('') === 'ABCD');
    check(`${id} all ABCD`, allAbcd);
    check(`${id} no ABCDE in payload`, !g.qr_payload.includes('ABCDE'));
  }
});

test('column-major question ordering (S50: col0 1-10, col1 11-20)', () => {
  const g = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const q1 = g.questions.find((q) => q.question === 1);
  const q11 = g.questions.find((q) => q.question === 11);
  check('Q1 in column 0 row 0', q1.columnIndex === 0 && q1.rowIndexInColumn === 0);
  check('Q11 in column 1 row 0', q11.columnIndex === 1 && q11.rowIndexInColumn === 0);
});

test('every template has a 3-column Test ID grid', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    check(`${id} has test_id`, Boolean(g.test_id));
    check(`${id} test id 3 cols`, g.test_id.digit_columns === 3);
  }
});

test('every template has a 2-column Set# grid (20 bubbles, 01-99)', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    check(`${id} has set_number`, Boolean(g.set_number));
    check(`${id} set 2 cols`, g.set_number.digit_columns === 2);
    check(`${id} set 20 bubbles`, g.set_number.rows.length * 2 === 20);
    check(`${id} set digit order 1..9,0`, g.set_number.digit_order.join('') === '1234567890');
    check(`${id} set write-in boxes 2`, g.set_number.write_in_boxes.length === 2);
  }
});

test('Set# block stays inside the frame and clear of other identity boxes', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    const b = g.set_number.bounds;
    const f = g.content_frame;
    check(`${id} set in frame`, b.x >= f.left && b.x + b.w <= f.right);
    const overlap = (a, c) => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;
    check(`${id} set not on roll`, !overlap(b, g.roll_number.bounds));
    if (g.test_id) check(`${id} set not on test id`, !overlap(b, g.test_id.bounds));
  }
});

test('all bubbles stay inside the content frame', () => {
  const { left, right, bottom } = adm.ADM_CONTENT_FRAME;
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    let ok = true;
    for (const q of g.questions) {
      for (const o of q.options) {
        if (o.centerX - 23.5 < left || o.centerX + 23.5 > right) ok = false;
      }
      if (q.centerY + 23.5 > bottom) ok = false;
    }
    check(`${id} bubbles in frame`, ok);
  }
});

test('QR payloads are template-only M00 and correct per template', () => {
  const expected = {
    'tpl-ADM-S50-v1': 'ZEDU|tpl-ADM-S50-v1|V01|Q50|ABCD|M00',
    'tpl-ADM-S100-v1': 'ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00',
    'tpl-ADM-S150-v1': 'ZEDU|tpl-ADM-S150-v1|V01|Q150|ABCD|M00',
    'tpl-ADM-S200-v1': 'ZEDU|tpl-ADM-S200-v1|V01|Q200|ABCD|M00',
  };
  for (const id of IDS) {
    check(`${id} payload`, adm.buildAdmGeometry(id).qr_payload === expected[id]);
    check(`${id} no exam data`, !/EXAM|subject/i.test(adm.buildAdmGeometry(id).qr_payload));
  }
});

test('geometry manifest carries required metadata', () => {
  const g = adm.buildAdmGeometry('tpl-ADM-S100-v1');
  check('template_id', g.template_id === 'tpl-ADM-S100-v1');
  check('manifest schema', g.manifest_schema_version === '1.0');
  check('qr schema M00', g.qr_schema === 'M00');
  check('dpi 300', g.dpi === 300);
  check('canvas 2480x3508', g.canvas_px[0] === 2480 && g.canvas_px[1] === 3508);
  check('content frame', g.content_frame.left === 401 && g.content_frame.right === 2079);
  check('answer bubble 47px', g.answer_bubble_diameter_px === 47);
  check('id bubble 41px', g.identification_bubble_diameter_px === 41);
  check('4 markers', g.markers.length === 4);
});

test('answer bubble count is derived from questions × options', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    const total = g.questions.reduce((s, q) => s + q.options.length, 0);
    check(`${id} derived bubble total`, total === g.config.questionCount * 4);
  }
});

test('each column exposes heading and question-number anchors', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    let ok = true;
    for (const col of g.columns) {
      if (!col.heading || typeof col.heading.y !== 'number') ok = false;
      if (typeof col.heading.option_label_y !== 'number') ok = false;
      // Question-number anchor sits left of the A bubble by radius + 12.
      const aX = col.optionCentres[0].centerX;
      if (col.question_number.right_x !== Math.round(aX - 23.5 - 12)) ok = false;
    }
    check(`${id} column heading/number anchors`, ok);
  }
});

test('column D bubble clears the next column question-number reserve', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    let ok = true;
    for (let k = 0; k < g.columns.length - 1; k++) {
      if (g.columns[k].bounds.right >= g.columns[k + 1].question_number.right_x - 48) ok = false;
    }
    check(`${id} horizontal collision clear`, ok);
  }
});

test('identity grids expose aligned write-in boxes and pitch', () => {
  for (const id of IDS) {
    const g = adm.buildAdmGeometry(id);
    const grids = [g.roll_number, g.test_id].filter(Boolean);
    for (const grid of grids) {
      check(`${id} write-in boxes = ${grid.digit_columns}`, grid.write_in_boxes.length === grid.digit_columns);
      check(`${id} id pitch 53`, grid.pitch_px === 53);
      // Each write-in box is horizontally centred on its digit column.
      const aligned = grid.write_in_boxes.every((box, i) =>
        Math.abs((box.x + box.w / 2) - grid.rows[0].centers_x[i]) <= 1);
      check(`${id} write-in boxes aligned`, aligned);
    }
  }
});

test('row pitch is at least the 49 px minimum', () => {
  for (const id of IDS) {
    check(`${id} pitch >= 49`, adm.buildAdmGeometry(id).config.basePitchPx >= 49);
  }
});

// D-065: the print path fills the assigned identity number into the write-in
// cells (one digit per column, left-to-right). A capturing 2D ctx lets the
// self-test assert placement without a real canvas.
test('print path assigns the TEST ID digits into write-in cells', () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const calls = [];
  const makeCtx = () => ({
    canvas: { width: 0, height: 0, style: {} },
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    fillRect: () => {}, strokeRect: () => {}, beginPath: () => {}, arc: () => {}, stroke: () => {}, fill: () => {},
    rect: () => {}, clip: () => {}, translate: () => {}, save: () => {}, restore: () => {},
    setLineDash: () => {}, moveTo: () => {}, lineTo: () => {},
    fillText: (text, x, y) => { calls.push({ text: String(text), x, y }); },
    strokeText: () => {}, drawImage: () => {},
  });
  const assignedTestId = '405'; // type 4, number 5.
  const boxes = geo.test_id.write_in_boxes;
  admRenderer.renderAdmSheet(makeCtx(), geo, { testId: assignedTestId });
  let placed = true;
  for (let i = 0; i < assignedTestId.length; i++) {
    const cx = boxes[i].x + boxes[i].w / 2;
    const cy = boxes[i].y + boxes[i].h / 2;
    const hit = calls.some((c) => c.text === assignedTestId[i] && Math.abs(c.x - cx) <= 1 && Math.abs(c.y - cy) <= 1);
    if (!hit) placed = false;
  }
  check('405 digits placed in write-in cells', placed);
});

test('print path with null TEST ID leaves write-in cells empty', () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const calls = [];
  const makeCtx = () => ({
    canvas: { width: 0, height: 0, style: {} },
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    fillRect: () => {}, strokeRect: () => {}, beginPath: () => {}, arc: () => {}, stroke: () => {}, fill: () => {},
    rect: () => {}, clip: () => {}, translate: () => {}, save: () => {}, restore: () => {},
    setLineDash: () => {}, moveTo: () => {}, lineTo: () => {},
    fillText: (text, x, y) => { calls.push({ text: String(text), x, y }); },
    strokeText: () => {}, drawImage: () => {},
  });
  admRenderer.renderAdmSheet(makeCtx(), geo, { testId: null });
  let ok = true;
  for (const box of geo.test_id.write_in_boxes) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const hit = calls.some((c) => Math.abs(c.x - cx) <= 1 && Math.abs(c.y - cy) <= 1);
    if (hit) ok = false;
  }
  check('null test id leaves write-in cells empty', ok);
});

test('print path with a shorter number fills fewer cells', () => {
  const geo = adm.buildAdmGeometry('tpl-ADM-S50-v1');
  const calls = [];
  const makeCtx = () => ({
    canvas: { width: 0, height: 0, style: {} },
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    fillRect: () => {}, strokeRect: () => {}, beginPath: () => {}, arc: () => {}, stroke: () => {}, fill: () => {},
    rect: () => {}, clip: () => {}, translate: () => {}, save: () => {}, restore: () => {},
    setLineDash: () => {}, moveTo: () => {}, lineTo: () => {},
    fillText: (text, x, y) => { calls.push({ text: String(text), x, y }); },
    strokeText: () => {}, drawImage: () => {},
  });
  const assignedTestId = '42'; // two digits into three columns.
  const boxes = geo.test_id.write_in_boxes;
  admRenderer.renderAdmSheet(makeCtx(), geo, { testId: assignedTestId });
  let ok = true;
  for (let i = 0; i < assignedTestId.length; i++) {
    const cx = boxes[i].x + boxes[i].w / 2;
    const cy = boxes[i].y + boxes[i].h / 2;
    const hit = calls.some((c) => c.text === assignedTestId[i] && Math.abs(c.x - cx) <= 1 && Math.abs(c.y - cy) <= 1);
    if (!hit) ok = false;
  }
  check('42 fills first two cells', ok);
});

summary();
