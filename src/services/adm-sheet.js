// src/services/adm-sheet.js
// Addmen-style universal OMR sheet family (templates tpl-ADM-S50/S100/S150/S200-v1),
// per Zedu_OMR_Bubble_Sheet_Templates_Master_Specification_v4.
//
// This is an ADDITIVE template family, separate from the existing EVB-* / M01
// sheets. It does not modify or replace them. One engine, four declarative
// configurations; geometry is generated once and is the single source of truth
// for both drawing and the coordinate map.
//
// Deviation from the spec (owner-approved): ROLL NUMBER IS 5 DIGITS on every
// template (the spec said 10/8). So roll bubbles = 5 × 10 = 50 on all four.
//
// All coordinates are 300-DPI pixels on a 2480×3508 A4 canvas, origin top-left.

const DPI = 300;
const CANVAS_W = 2480;
const CANVAS_H = 3508;

export const ADM_ANSWER_BUBBLE = { diameterPx: 47, radiusPx: 23.5, pitchPx: 49, outlineWidthPx: 3 };
export const ADM_ID_BUBBLE = { diameterPx: 41, radiusPx: 20.5, pitchPx: 53, outlineWidthPx: 3 };
export const ADM_DIGIT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
export const ADM_OPTIONS = ['A', 'B', 'C', 'D'];
export const ADM_QR = { widthPx: 190, heightPx: 190, schema: 'M00', version: 'V01' };
export const ADM_MARKERS = [
  { id: 0, role: 'TL', x: 165, y: 165, size: 142 },
  { id: 1, role: 'TR', x: 2173, y: 165, size: 142 },
  { id: 2, role: 'BR', x: 2173, y: 3201, size: 142 },
  { id: 3, role: 'BL', x: 165, y: 3201, size: 142 },
];
export const ADM_CONTENT_FRAME = { left: 401, top: 118, right: 2079, bottom: 3390 };

// Owner override: the roll number is 5 digits on every template (the v4 spec
// proposed 10/10/10/8). This is deliberate and is locked by the self-tests.
export const ROLL_NUMBER_DIGITS = 5;

// Digit-grid internal geometry (spec §8.5), shared by renderer and map.
const DIGIT_GRID_TITLE_H = 50;
const DIGIT_GRID_WRITEIN_Y = 54;
const DIGIT_GRID_WRITEIN_H = 65;
const DIGIT_GRID_LABEL_W = 40;
const DIGIT_GRID_FIRST_COL = 76;
const DIGIT_GRID_FIRST_ROW = 154;

// Minimum vertical answer-row pitch (spec §11.6) and the horizontal reserve
// needed for a three-digit question number to the left of the A bubble.
const MIN_ROW_PITCH = 49;
const QUESTION_NUMBER_RESERVE = 48;

const STANDARD_INFO = {
  headerLayout: 'standard',
  headerBounds: { x: 401, y: 118, w: 1678, h: 189 },
  rollNumberBounds: { x: 401, y: 330, w: 10 + 40 + 53 * ROLL_NUMBER_DIGITS + 10, h: 662 },
  testIdBounds: (() => {
    const rollW = 10 + 40 + 53 * ROLL_NUMBER_DIGITS + 10;
    return { x: 401 + rollW + 20, y: 330, w: 10 + 40 + 53 * 3 + 10, h: 662 };
  })(),
  // Scrambled test-set number (01-99), two digit columns (tens, units), placed
  // in the free gap between the TEST ID grid (ends x965) and the NAME box (x1250).
  setNumberBounds: { x: 1024, y: 330, w: 10 + 40 + 53 * 2 + 10, h: 662 },
  candidateFields: {
    name: { x: 1250, y: 330, w: 619, h: 85 },
    classSemester: { x: 1250, y: 425, w: 371, h: 85 },
    section: { x: 1637, y: 425, w: 232, h: 85 },
    testDate: { x: 1250, y: 530, w: 829, h: 85 },
    candidateSignature: { x: 1250, y: 625, w: 405, h: 120 },
    invigilatorSignature: { x: 1674, y: 625, w: 405, h: 120 },
  },
  qrBounds: { x: 1889, y: 330, w: 190, h: 190 },
  answerGrid: {
    headingStartY: 1035, rangeHeadingHeight: 50, optionLabelHeight: 40,
    rowsTop: 1125, firstBubbleOffsetPx: 96, rowPitchCapPx: 196,
  },
  testIdDigits: 3,
};

const S200_INFO = {
  headerLayout: 'compact-three-section',
  rollNumberBounds: { x: 401, y: 118, w: 10 + 40 + 53 * ROLL_NUMBER_DIGITS + 10, h: 662 },
  // Scrambled test-set number (01-99), two digit columns, placed in the gap
  // between the roll-number grid (ends x726) and the middle section (x905).
  setNumberBounds: { x: 735, y: 118, w: 10 + 40 + 53 * 2 + 10, h: 662 },
  // Test ID takes the full-height left of the middle section; the two signature
  // boxes are stacked to its right. (The instructions box was removed to make
  // room for the Test ID block.)
  testIdBounds: { x: 905, y: 118, w: 10 + 40 + 53 * 3 + 10, h: 662 },
  middleSection: {
    x: 905, y: 118, w: 580, h: 662,
    candidateSignature: { x: 1140, y: 118, w: 345, h: 324 },
    invigilatorSignature: { x: 1140, y: 456, w: 345, h: 324 },
  },
  rightSection: {
    instituteIdentity: { x: 1505, y: 118, w: 364, h: 190 },
    qr: { x: 1889, y: 118, w: 190, h: 190 },
    name: { x: 1505, y: 328, w: 574, h: 90 },
    classSemester: { x: 1505, y: 428, w: 344, h: 90 },
    section: { x: 1865, y: 428, w: 214, h: 90 },
    testDate: { x: 1505, y: 528, w: 574, h: 90 },
  },
  qrBounds: { x: 1889, y: 118, w: 190, h: 190 },
  answerGrid: {
    headingStartY: 795, rangeHeadingHeight: 50, optionLabelHeight: 40,
    rowsTop: 885, firstBubbleOffsetPx: 96, rowPitchCapPx: 196,
  },
  testIdDigits: 3,
};

function makeConfig({ id, displayName, questionCount, answerColumnCount, questionsPerColumn, standard, columnPitchPx }) {
  const base = standard ? STANDARD_INFO : S200_INFO;
  return {
    id,
    displayName,
    questionCount,
    optionLabels: ADM_OPTIONS,
    optionCount: ADM_OPTIONS.length,
    answerColumnCount,
    questionsPerColumn,
    questionOrder: 'column-major',
    rowsPerVisualGroup: standard ? 5 : questionsPerColumn,
    visualGroupCount: standard ? questionsPerColumn / 5 : 1,
    extraGroupGapPx: standard ? 18 : 0,
    groupSeparatorEnabled: standard,
    headerLayout: base.headerLayout,
    rollNumberDigits: ROLL_NUMBER_DIGITS,
    rollNumberDigitOrder: ADM_DIGIT_ORDER,
    testIdDigits: base.testIdDigits,
    testIdDigitOrder: base.testIdDigits ? ADM_DIGIT_ORDER : null,
    columnPitchPx,
    qrPayload: `ZEDU|${id}|${ADM_QR.version}|Q${questionCount}|${ADM_OPTIONS.join('')}|${ADM_QR.schema}`,
    ...base,
  };
}

export const ADM_TEMPLATES = {
  'tpl-ADM-S50-v1': makeConfig({ id: 'tpl-ADM-S50-v1', displayName: 'Addmen-style 50 Questions (A-D)', questionCount: 50, answerColumnCount: 5, questionsPerColumn: 10, standard: true, columnPitchPx: 335 }),
  'tpl-ADM-S100-v1': makeConfig({ id: 'tpl-ADM-S100-v1', displayName: 'Addmen-style 100 Questions (A-D)', questionCount: 100, answerColumnCount: 5, questionsPerColumn: 20, standard: true, columnPitchPx: 335 }),
  'tpl-ADM-S150-v1': makeConfig({ id: 'tpl-ADM-S150-v1', displayName: 'Addmen-style 150 Questions (A-D)', questionCount: 150, answerColumnCount: 6, questionsPerColumn: 25, standard: true, columnPitchPx: 279 }),
  'tpl-ADM-S200-v1': makeConfig({ id: 'tpl-ADM-S200-v1', displayName: 'Addmen-style 200 Questions (A-D)', questionCount: 200, answerColumnCount: 4, questionsPerColumn: 50, standard: false, columnPitchPx: 419 }),
};

// ---------------------------------------------------------------------------
// Geometry generation (single source of truth: drawing + coordinate map)
// ---------------------------------------------------------------------------

/**
 * Build the authoritative geometry for one template.
 * @param {string} id - template id (tpl-ADM-*)
 * @returns {object} geometry manifest
 */
export function buildAdmGeometry(id) {
  const cfg = ADM_TEMPLATES[id];
  if (!cfg) throw new Error(`Unknown ADM template: ${id}`);
  validateConfig(cfg);

  const contentLeft = ADM_CONTENT_FRAME.left;
  const qrBox = { ...cfg.qrBounds };

  // --- Roll Number digit grid ---
  const roll = buildDigitGrid(cfg.rollNumberBounds, cfg.rollNumberDigits, cfg.rollNumberDigitOrder);

  // --- Test ID digit grid (0 columns => none) ---
  const testId = cfg.testIdDigits > 0
    ? buildDigitGrid(cfg.testIdBounds, cfg.testIdDigits, cfg.testIdDigitOrder)
    : null;

  // --- Scrambled test-set number grid (2 columns: tens, units -> 01-99) ---
  const setNumber = buildDigitGrid(cfg.setNumberBounds, 2, ADM_DIGIT_ORDER);

  // --- Answer grid ---
  const colPitch = cfg.columnPitchPx;
  const ag = cfg.answerGrid;
  const bubbleRadius = ADM_ANSWER_BUBBLE.radiusPx;
  const contentBottom = ADM_CONTENT_FRAME.bottom;
  const firstRowCentre = ag.rowsTop + bubbleRadius;
  const lastAllowedCentre = contentBottom - bubbleRadius;
  const availableSpan = lastAllowedCentre - firstRowCentre;
  const groupGapTotal = (cfg.visualGroupCount - 1) * cfg.extraGroupGapPx;
  let basePitch = Math.floor((availableSpan - groupGapTotal) / (cfg.questionsPerColumn - 1));
  basePitch = Math.min(ag.rowPitchCapPx, basePitch);
  if (basePitch < ADM_ANSWER_BUBBLE.pitchPx) {
    throw new Error(`${cfg.id}: row pitch ${basePitch} < minimum ${ADM_ANSWER_BUBBLE.pitchPx} (layout does not fit)`);
  }

  const columns = [];
  const questions = [];
  for (let k = 0; k < cfg.answerColumnCount; k++) {
    const columnLeft = contentLeft + k * colPitch;
    const firstOptionCentreX = columnLeft + ag.firstBubbleOffsetPx;
    const opts = cfg.optionLabels.map((label, i) => ({ label, centerX: Math.round(firstOptionCentreX + i * ADM_ANSWER_BUBBLE.pitchPx) }));
    const rangeStart = k * cfg.questionsPerColumn + 1;
    const rangeEnd = rangeStart + cfg.questionsPerColumn - 1;
    const aCentreX = opts[0].centerX;
    const dCentreX = opts[opts.length - 1].centerX;
    columns.push({
      index: k,
      columnLeft,
      rangeStart,
      rangeEnd,
      optionCentres: opts,
      // Heading band (spec §11.4): range heading then the A-D label band.
      heading: {
        y: ag.headingStartY,
        height: ag.rangeHeadingHeight,
        option_label_y: ag.headingStartY + ag.rangeHeadingHeight,
        option_label_height: ag.optionLabelHeight,
      },
      // Question-number text anchor: right-aligned, 12 px left of the A bubble.
      question_number: {
        right_x: Math.round(aCentreX - ADM_ANSWER_BUBBLE.radiusPx - 12),
        align: 'right',
      },
      bounds: {
        left: columnLeft,
        right: Math.round(dCentreX + ADM_ANSWER_BUBBLE.radiusPx),
      },
    });

    for (let r = 0; r < cfg.questionsPerColumn; r++) {
      const q = rangeStart + r;
      const groupIndex = Math.floor(r / cfg.rowsPerVisualGroup);
      const rowCentre = Math.round(
        firstRowCentre + r * basePitch + groupIndex * cfg.extraGroupGapPx,
      );
      questions.push({
        question: q,
        columnIndex: k,
        rowIndexInColumn: r,
        visualGroupIndex: groupIndex,
        centerY: rowCentre,
        options: opts.map((o) => ({ label: o.label, centerX: o.centerX })),
      });
    }
  }

  // Validate every bubble is inside the content frame.
  for (const q of questions) {
    for (const o of q.options) {
      if (o.centerX - bubbleRadius < ADM_CONTENT_FRAME.left || o.centerX + bubbleRadius > ADM_CONTENT_FRAME.right) {
        throw new Error(`${cfg.id}: Q${q.question} option ${o.label} x ${o.centerX} outside frame`);
      }
    }
    if (q.centerY + bubbleRadius > contentBottom) {
      throw new Error(`${cfg.id}: Q${q.question} y ${q.centerY} outside frame`);
    }
  }

  const manifest = {
    template_id: cfg.id,
    display_name: cfg.displayName,
    manifest_schema_version: '1.0',
    qr_schema: ADM_QR.schema,
    dpi: DPI,
    page_mm: [210, 297],
    canvas_px: [CANVAS_W, CANVAS_H],
    coordinate_system: { origin: 'top-left', x_direction: 'right', y_direction: 'down', rounding: 'same-as-renderer' },
    content_frame: { ...ADM_CONTENT_FRAME },
    qr_box: qrBox,
    qr_payload: cfg.qrPayload,
    answer_bubble_diameter_px: ADM_ANSWER_BUBBLE.diameterPx,
    identification_bubble_diameter_px: ADM_ID_BUBBLE.diameterPx,
    markers: ADM_MARKERS.map((m) => ({ ...m })),
    config: {
      questionCount: cfg.questionCount,
      optionLabels: cfg.optionLabels,
      answerColumnCount: cfg.answerColumnCount,
      questionsPerColumn: cfg.questionsPerColumn,
      rowsPerVisualGroup: cfg.rowsPerVisualGroup,
      extraGroupGapPx: cfg.extraGroupGapPx,
      headerLayout: cfg.headerLayout,
      rollNumberDigits: cfg.rollNumberDigits,
      testIdDigits: cfg.testIdDigits,
      basePitchPx: basePitch,
    },
    roll_number: roll,
    test_id: testId,
    set_number: setNumber,
    columns,
    questions,
    candidate_fields: cfg.candidateFields || cfg.rightSection || null,
    header_bounds: cfg.headerBounds || null,
    middle_section: cfg.middleSection || null,
    right_section: cfg.rightSection || null,
  };

  validateManifest(manifest);
  return manifest;
}

function buildDigitGrid(bounds, digitColumns, digitOrder) {
  const T = bounds.y;
  const X = bounds.x;
  const firstColCentre = X + DIGIT_GRID_FIRST_COL;
  const firstRowCentre = T + DIGIT_GRID_FIRST_ROW;
  const rows = [];
  for (let r = 0; r < 10; r++) {
    const centersX = [];
    for (let c = 0; c < digitColumns; c++) centersX.push(Math.round(firstColCentre + c * ADM_ID_BUBBLE.pitchPx));
    rows.push({ digit: digitOrder[r], row_index: r, center_y: Math.round(firstRowCentre + r * ADM_ID_BUBBLE.pitchPx), centers_x: centersX });
  }
  // Write-in boxes aligned with the digit-position columns (spec §8.5). The
  // renderer and the map both consume this, so box and bubble never drift.
  const writeInBoxes = rows[0].centers_x.map((cx) => ({
    x: Math.round(cx - ADM_ID_BUBBLE.pitchPx / 2 + 4),
    y: T + DIGIT_GRID_WRITEIN_Y,
    w: ADM_ID_BUBBLE.pitchPx - 8,
    h: DIGIT_GRID_WRITEIN_H,
  }));
  return {
    digit_columns: digitColumns,
    digit_order: digitOrder.slice(),
    bounds: { ...bounds },
    title_height: DIGIT_GRID_TITLE_H,
    label_width: DIGIT_GRID_LABEL_W,
    bubble_diameter_px: ADM_ID_BUBBLE.diameterPx,
    pitch_px: ADM_ID_BUBBLE.pitchPx,
    write_in_boxes: writeInBoxes,
    rows,
  };
}

function validateConfig(cfg) {
  if (!Number.isInteger(cfg.questionCount) || cfg.questionCount <= 0) throw new Error('bad question count');
  if (cfg.answerColumnCount * cfg.questionsPerColumn !== cfg.questionCount) throw new Error(`${cfg.id}: columns×perColumn != questions`);
  if (cfg.optionLabels.join('') !== 'ABCD') throw new Error(`${cfg.id}: options must be ABCD`);
  if (cfg.answerColumnCount !== 4 && cfg.answerColumnCount !== 5 && cfg.answerColumnCount !== 6) throw new Error(`${cfg.id}: bad column count`);
}

function validateManifest(m) {
  if (m.questions.length !== m.config.questionCount) throw new Error('question count mismatch');
  for (const q of m.questions) {
    if (q.options.length !== 4) throw new Error(`Q${q.question} not 4 options`);
    const labels = q.options.map((o) => o.label).join('');
    if (labels !== 'ABCD') throw new Error(`Q${q.question} options not ABCD`);
  }
  // Answer-bubble total is derived, never hand-maintained (spec §3.2).
  const answerBubbles = countAnswerBubbles(m);
  if (answerBubbles !== m.config.questionCount * 4) {
    throw new Error(`${m.template_id}: ${answerBubbles} answer bubbles != ${m.config.questionCount * 4}`);
  }
  if (m.config.basePitchPx < MIN_ROW_PITCH) {
    throw new Error(`${m.template_id}: row pitch ${m.config.basePitchPx} < ${MIN_ROW_PITCH}`);
  }
  // Horizontal collision check: a column's D bubble must clear the next
  // column's reserved question-number region (spec §12.6, §19.2).
  for (let k = 0; k < m.columns.length - 1; k++) {
    const cur = m.columns[k];
    const next = m.columns[k + 1];
    const dRight = cur.bounds.right;
    const nextNumberLeft = next.question_number.right_x - QUESTION_NUMBER_RESERVE;
    if (dRight > nextNumberLeft) {
      throw new Error(
        `${m.template_id}: column ${k} D bubble right ${dRight} overlaps column ${k + 1} question-number reserve left ${nextNumberLeft}`,
      );
    }
  }
  // Identity grids: digit order must be 1..9,0, ten rows, exact bubble counts.
  validateDigitGrid(m.template_id, 'roll_number', m.roll_number);
  if (m.test_id) validateDigitGrid(m.template_id, 'test_id', m.test_id);
  validateSetNumberGrid(m.template_id, m.set_number);
  validateSetNumberPlacement(m.template_id, m);
  // S200 invariants
  if (m.template_id === 'tpl-ADM-S200-v1') {
    if (m.questions.length !== 200) throw new Error('S200 must be 200 questions');
    if (countAnswerBubbles(m) !== 800) throw new Error('S200 must have 800 answer bubbles');
    if (m.qr_payload.includes('ABCDE')) throw new Error('S200 payload must not contain ABCDE');
  }
}

function countAnswerBubbles(m) {
  return m.questions.reduce((sum, q) => sum + q.options.length, 0);
}

function validateDigitGrid(templateId, name, grid) {
  if (grid.digit_order.join('') !== '1234567890') {
    throw new Error(`${templateId}: ${name} digit order must be 1..9,0`);
  }
  if (grid.rows.length !== 10) throw new Error(`${templateId}: ${name} must have 10 digit rows`);
  const bubbleCount = grid.rows.reduce((sum, r) => sum + r.centers_x.length, 0);
  if (bubbleCount !== grid.digit_columns * 10) {
    throw new Error(`${templateId}: ${name} bubble count ${bubbleCount} != ${grid.digit_columns * 10}`);
  }
  if (grid.write_in_boxes.length !== grid.digit_columns) {
    throw new Error(`${templateId}: ${name} write-in boxes != digit columns`);
  }
}

// Set# is a fixed 2-column (tens, units) digit block -> 00-99.
function validateSetNumberGrid(templateId, grid) {
  validateDigitGrid(templateId, 'set_number', grid);
  if (grid.digit_columns !== 2) throw new Error(`${templateId}: set_number must be 2 digit columns`);
}

// The set block must sit inside the content frame and must not overlap the
// roll/test grids or the candidate field boxes.
function overlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function validateSetNumberPlacement(templateId, m) {
  const box = m.set_number.bounds;
  const frame = m.content_frame;
  if (box.x < frame.left || box.x + box.w > frame.right || box.y < frame.top || box.y + box.h > frame.bottom) {
    throw new Error(`${templateId}: set_number outside content frame`);
  }
  const others = [m.roll_number.bounds];
  if (m.test_id) others.push(m.test_id.bounds);
  for (const o of others) {
    if (overlap(box, o)) throw new Error(`${templateId}: set_number overlaps an identity grid`);
  }
  if (m.candidate_fields) {
    for (const [key, fb] of Object.entries(m.candidate_fields)) {
      if (fb && typeof fb.x === 'number' && overlap(box, fb)) {
        throw new Error(`${templateId}: set_number overlaps candidate field ${key}`);
      }
    }
  }
}

export function getAdmTemplateIds() {
  return Object.keys(ADM_TEMPLATES);
}

export function getAdmTemplate(id) {
  return ADM_TEMPLATES[id] || null;
}

export default {
  ADM_TEMPLATES,
  ADM_ANSWER_BUBBLE,
  ADM_ID_BUBBLE,
  ADM_DIGIT_ORDER,
  ADM_OPTIONS,
  ADM_QR,
  ADM_MARKERS,
  ADM_CONTENT_FRAME,
  ROLL_NUMBER_DIGITS,
  buildAdmGeometry,
  getAdmTemplateIds,
  getAdmTemplate,
};
