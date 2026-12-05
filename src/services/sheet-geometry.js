// src/services/sheet-geometry.js
// Sheet geometry layer (P2.1). Millimetre-to-pixel transforms at 300 dpi,
// A4 210 x 297 mm, 4 mm bubbles, 2 px gaps, full layout geometry.
//
// Convention: pure functions only. No imports from app, db, or UI layers.

// Constants
export const DPI = 300;
const MM_PER_INCH = 25.4;
export const PX_PER_MM = DPI / MM_PER_INCH; // ~11.811 px/mm at 300 dpi

// A4 dimensions in mm
export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

// Bubble geometry
export const BUBBLE_DIAMETER_MM = 4;
export const BUBBLE_GAP_PX = 2;
export const BUBBLE_DIAMETER_PX = Math.round(BUBBLE_DIAMETER_MM * PX_PER_MM);
export const BUBBLE_CENTER_PX = BUBBLE_DIAMETER_PX + BUBBLE_GAP_PX;

// Corner reserve and marker geometry
export const CORNER_RESERVE_MM = 20;
export const MARKER_SIZE_MM = 12;
export const QUIET_ZONE_MM = 4;

// Zone margins (mm from page edge)
export const MARGIN_TOP_MM = 10;
export const MARGIN_BOTTOM_MM = 10;
export const MARGIN_LEFT_MM = 10;
export const MARGIN_RIGHT_MM = 10;

// Pixel-converted margins
export const MARGIN_TOP_PX = Math.round(MARGIN_TOP_MM * PX_PER_MM);
export const MARGIN_BOTTOM_PX = Math.round(MARGIN_BOTTOM_MM * PX_PER_MM);
export const MARGIN_LEFT_PX = Math.round(MARGIN_LEFT_MM * PX_PER_MM);
export const MARGIN_RIGHT_PX = Math.round(MARGIN_RIGHT_MM * PX_PER_MM);

// Zone heights (mm from top of page)
export const HEADER_ZONE_TOP_MM = MARGIN_TOP_MM;
export const HEADER_ZONE_HEIGHT_MM = 30;
export const SET_CODE_ZONE_TOP_MM = HEADER_ZONE_TOP_MM + 5;
export const SET_CODE_ZONE_HEIGHT_MM = 10;
export const NAME_LINE_ZONE_TOP_MM = SET_CODE_ZONE_TOP_MM + SET_CODE_ZONE_HEIGHT_MM;
export const NAME_LINE_ZONE_HEIGHT_MM = 10;
export const ROLL_GRID_ZONE_TOP_MM = NAME_LINE_ZONE_TOP_MM + NAME_LINE_ZONE_HEIGHT_MM;
export const ROLL_GRID_ZONE_HEIGHT_MM = 15;
export const QUESTIONS_ZONE_TOP_MM = ROLL_GRID_ZONE_TOP_MM + ROLL_GRID_ZONE_HEIGHT_MM;
export const QUESTIONS_ZONE_HEIGHT_MM = A4_HEIGHT_MM - MARGIN_BOTTOM_MM - QUESTIONS_ZONE_TOP_MM;

// Pixel-converted zone positions
export const HEADER_ZONE_TOP_PX = Math.round(HEADER_ZONE_TOP_MM * PX_PER_MM);
export const HEADER_ZONE_HEIGHT_PX = Math.round(HEADER_ZONE_HEIGHT_MM * PX_PER_MM);
export const SET_CODE_ZONE_TOP_PX = Math.round(SET_CODE_ZONE_TOP_MM * PX_PER_MM);
export const SET_CODE_ZONE_HEIGHT_PX = Math.round(SET_CODE_ZONE_HEIGHT_MM * PX_PER_MM);
export const NAME_LINE_ZONE_TOP_PX = Math.round(NAME_LINE_ZONE_TOP_MM * PX_PER_MM);
export const NAME_LINE_ZONE_HEIGHT_PX = Math.round(NAME_LINE_ZONE_HEIGHT_MM * PX_PER_MM);
export const ROLL_GRID_ZONE_TOP_PX = Math.round(ROLL_GRID_ZONE_TOP_MM * PX_PER_MM);
export const ROLL_GRID_ZONE_HEIGHT_PX = Math.round(ROLL_GRID_ZONE_HEIGHT_MM * PX_PER_MM);
export const QUESTIONS_ZONE_TOP_PX = Math.round(QUESTIONS_ZONE_TOP_MM * PX_PER_MM);
export const QUESTIONS_ZONE_HEIGHT_PX = Math.round(QUESTIONS_ZONE_HEIGHT_MM * PX_PER_MM);

// Set-code zone: 4 bubbles (A, B, C, D) in a horizontal row
export const SET_CODE_OPTIONS = ['A', 'B', 'C', 'D'];
export const SET_CODE_BUBBLES_PER_ROW = 4;

// Roll number ID grid: 10 columns (0-9), 3 rows (0,1,2 or similar)
export const ROLL_GRID_COLUMNS = 10;
export const ROLL_GRID_ROWS = 3;
export const ROLL_NUMBER_MAX = 999;

// Question layout: rows of bubbles, 10 columns per row (A-J)
export const QUESTIONS_BUBBLES_PER_ROW = 10;
export const QUESTION_TYPE_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

// Numeric digit grid: columns for digits + sign + decimal-place
export const DIGIT_CATEGORIES = {
  NUMERICAL: 'NUMERICAL',
  DECIMAL: 'DECIMAL',
};

// Compute page dimensions in pixels
export function getPageDimensions(widthMM = A4_WIDTH_MM, heightMM = A4_HEIGHT_MM) {
  return {
    width: Math.round(widthMM * PX_PER_MM),
    height: Math.round(heightMM * PX_PER_MM),
  };
}

// Convert mm to pixels (rounded)
export function mmToPx(mm) {
  return Math.round(mm * PX_PER_MM);
}

// Convert pixels to mm (rounded to 2 decimal places)
export function pxToMm(px) {
  return Math.round((px / PX_PER_MM) * 100) / 100;
}

// Round-trip verification
export function mmToPxToMm(mm) {
  return pxToMm(mmToPx(mm));
}

// Verify round-trip accuracy
export function verifyRoundTrip() {
  const testValues = [1, 2, 4, 5, 10, 12, 20, 25, 50, 100, 210, 297];
  const results = testValues.map((mm) => {
    const back = mmToPxToMm(mm);
    const diff = Math.abs(back - mm);
    return { mm, back, diff, ok: diff <= 1 }; // allow 1 px error
  });
  return results;
}

// Bubble center position within a zone
export function getBubblePosition(col, row, zoneLeft, zoneTop, stepX, stepY) {
  return {
    x: zoneLeft + col * stepX + BUBBLE_CENTER_PX / 2,
    y: zoneTop + row * stepY + BUBBLE_CENTER_PX / 2,
    radius: BUBBLE_DIAMETER_PX / 2,
  };
}

// Set-code zone bubble positions
export function getSetCodeBubblePositions(zoneLeft) {
  const positions = [];
  for (let i = 0; i < SET_CODE_OPTIONS.length; i++) {
    positions.push({
      label: SET_CODE_OPTIONS[i],
      ...getBubblePosition(i, 0, zoneLeft, SET_CODE_ZONE_TOP_PX, BUBBLE_CENTER_PX, BUBBLE_CENTER_PX),
    });
  }
  return positions;
}

// Roll grid bubble positions
export function getRollGridBubblePositions(zoneLeft, zoneTop) {
  const positions = [];
  for (let row = 0; row < ROLL_GRID_ROWS; row++) {
    for (let col = 0; col < ROLL_GRID_COLUMNS; col++) {
      positions.push({
        digit: col.toString(),
        row,
        col,
        ...getBubblePosition(col, row, zoneLeft, zoneTop, BUBBLE_CENTER_PX, BUBBLE_CENTER_PX),
      });
    }
  }
  return positions;
}

// ---------------------------------------------------------------------------
// OMR answer grid (P2.2/Layout v1): each question is one ROW. The row has a
// question-number label on the left, then one bubble per option (A,B,C,D...).
// Multiple option columns can be laid out per band to use the page width: e.g.
// 4 options per band means 4 questions across the page. The numbered grid is
// the canonical layout the renderer draws and the reader samples.
// ---------------------------------------------------------------------------

// Default options per MCQ question on a standard sheet.
export const OMR_OPTIONS_PER_QUESTION = 4; // A, B, C, D
// Questions per horizontal band. 5 boards of (label gap + 4 option bubbles +
// band gap) fit the safe printable width (inside the ArUco marker reserves).
export const OMR_QUESTIONS_PER_BAND = 5;
// Horizontal gap (px) between the number label and the first option bubble.
export const OMR_LABEL_GAP_PX = Math.round(6 * PX_PER_MM);
// Left origin of printable content: inside the top-left ArUco reserve plus a
// small gap, so nothing is drawn over a corner marker. Shared by reader.
export const CONTENT_LEFT_PX = Math.round(MARGIN_LEFT_PX + CORNER_RESERVE_MM * PX_PER_MM + 4 * PX_PER_MM);
export const CONTENT_RIGHT_PX = Math.round(A4_WIDTH_MM * PX_PER_MM - MARGIN_RIGHT_PX - CORNER_RESERVE_MM * PX_PER_MM - 4 * PX_PER_MM);

// Fixed bottom of the candidate-identification header (name line, set-code, and
// the 3-row roll grid). The answer grid starts a little below this. Shared by
// the renderer and the reader so what is printed is what is sampled.
export const HEADER_BOTTOM_PX = Math.round(MARGIN_TOP_PX + 16 * PX_PER_MM + 14 * PX_PER_MM + 3 * BUBBLE_CENTER_PX + 8 * PX_PER_MM);

/**
 * Top Y (px) of the question/answer grid for a preset. Accounts for the numeric
 * blocks drawn above the MCQ grid so the renderer and reader agree exactly.
 * For zero numeric blocks it returns HEADER_BOTTOM_PX (just below the roll grid).
 * @param {{numeric?:{blockCount?:number}}} preset
 * @returns {number}
 */
export function getQuestionsZoneTopPx(preset) {
  const numericBlocks = preset?.numeric?.blockCount ?? 0;
  const base = Math.max(QUESTIONS_ZONE_TOP_PX, HEADER_BOTTOM_PX);
  if (!numericBlocks) return base;
  const blockHeight = Math.round(42 * PX_PER_MM);
  const gap = Math.round(5 * PX_PER_MM);
  return Math.round(base + numericBlocks * (blockHeight + gap));
}

/**
 * Compute the canonical OMR bubble layout for `questionCount` questions.
 * Returns one entry per (question, option) bubble with absolute pixel centres.
 * @param {{zoneLeft:number, zoneTop:number, questionCount:number, optionsPerQuestion?:number, questionsPerBand?:number}} cfg
 * @returns {Array<{question:number, option:string, optionIndex:number, x:number, y:number, radius:number}>}
 */
export function getOmrBubbleLayout(cfg) {
  const zoneLeft = cfg.zoneLeft ?? CONTENT_LEFT_PX;
  const zoneTop = cfg.zoneTop ?? QUESTIONS_ZONE_TOP_PX;
  const questionCount = cfg.questionCount ?? 0;
  const optionsPerQuestion = cfg.optionsPerQuestion ?? OMR_OPTIONS_PER_QUESTION;
  const questionsPerBand = cfg.questionsPerBand ?? OMR_QUESTIONS_PER_BAND;
  const optionLabels = QUESTION_TYPE_OPTIONS; // A..J

  const bubbles = [];
  const boardWidth = OMR_LABEL_GAP_PX + optionsPerQuestion * BUBBLE_CENTER_PX;
  const bandGap = Math.round(6 * PX_PER_MM);

  // Adaptive row pitch: spread rows to use the page on sparse sheets, but never
  // exceed a comfortable gap or go below the bubble pitch. Renderer and reader
  // call this identical function, so they always agree.
  const rows = Math.ceil(questionCount / questionsPerBand);
  const contentBottom = Math.round(A4_HEIGHT_MM * PX_PER_MM - MARGIN_BOTTOM_PX - CORNER_RESERVE_MM * PX_PER_MM - 4 * PX_PER_MM);
  const avail = contentBottom - zoneTop;
  let rowPitch = BUBBLE_CENTER_PX;
  if (rows > 0) {
    rowPitch = Math.min(BUBBLE_CENTER_PX * 4, Math.max(BUBBLE_CENTER_PX, Math.floor(avail / rows)));
  }

  for (let q = 0; q < questionCount; q++) {
    const band = Math.floor(q / questionsPerBand);
    const slot = q % questionsPerBand;
    const bandX = zoneLeft + slot * (boardWidth + bandGap);
    const rowY = zoneTop + band * rowPitch;
    for (let o = 0; o < optionsPerQuestion; o++) {
      const cx = bandX + OMR_LABEL_GAP_PX + o * BUBBLE_CENTER_PX + BUBBLE_CENTER_PX / 2;
      const cy = rowY + BUBBLE_CENTER_PX / 2;
      bubbles.push({
        question: q + 1,
        option: optionLabels[o],
        optionIndex: o,
        x: Math.round(cx),
        y: Math.round(cy),
        radius: BUBBLE_DIAMETER_PX / 2,
      });
    }
  }
  return bubbles;
}

// Question bubble grid positions
export function getQuestionBubblePositions(zoneLeft, zoneTop, questionCount) {
  const positions = [];
  let q = 0;
  for (let row = 0; q < questionCount; row++) {
    const colsInRow = Math.min(QUESTIONS_BUBBLES_PER_ROW, questionCount - q);
    for (let col = 0; col < colsInRow; col++) {
      positions.push({
        question: q + 1,
        option: QUESTION_TYPE_OPTIONS[col],
        row,
        col,
        ...getBubblePosition(col, row, zoneLeft, zoneTop, BUBBLE_CENTER_PX, BUBBLE_CENTER_PX),
      });
      q++;
    }
  }
  return positions;
}

// Numeric digit grid positions
export function getNumericGridBubblePositions(zoneLeft, zoneTop, digits, hasSign, hasDecimal) {
  const positions = [];
  let col = 0;
  for (let d = 0; d < digits; d++) {
    for (let digit = 0; digit <= 9; digit++) {
      positions.push({
        positionIndex: d,
        digit,
        col,
        row: d,
        ...getBubblePosition(col, 0, zoneLeft, zoneTop + d * BUBBLE_CENTER_PX, BUBBLE_CENTER_PX, BUBBLE_CENTER_PX),
      });
    }
    col++;
  }
  if (hasSign) {
    const signCol = col;
    ['+', '-'].forEach((sign, idx) => {
      positions.push({
        type: 'sign',
        value: sign,
        col: signCol,
        row: idx,
        ...getBubblePosition(signCol, idx, zoneLeft, zoneTop + digits * BUBBLE_CENTER_PX, BUBBLE_CENTER_PX, BUBBLE_CENTER_PX),
      });
    });
    col++;
  }
  if (hasDecimal) {
    const decimalCol = col;
    for (let dp = 0; dp <= 4; dp++) {
      positions.push({
        type: 'decimal',
        value: dp.toString(),
        col: decimalCol,
        row: dp,
        ...getBubblePosition(decimalCol, dp, zoneLeft, zoneTop + dp * BUBBLE_CENTER_PX, BUBBLE_CENTER_PX, BUBBLE_CENTER_PX),
      });
    }
  }
  return positions;
}

// Compute available question rows
export function getQuestionRowsCount(questionCount) {
  return Math.ceil(questionCount / QUESTIONS_BUBBLES_PER_ROW);
}

// Verify bubble grid fits within the questions zone
export function verifyBubbleGridFit(questionCount) {
  const rows = getQuestionRowsCount(questionCount);
  const gridHeightPx = rows * BUBBLE_CENTER_PX;
  const availablePx = QUESTIONS_ZONE_HEIGHT_PX;
  return {
    questionCount,
    rows,
    gridHeightPx,
    availablePx,
    fits: gridHeightPx <= availablePx,
    overflowPx: Math.max(0, gridHeightPx - availablePx),
  };
}

// Corner marker positions (4 corners of the page, within margins)
export function getCornerMarkerPositions(pageWidth, pageHeight) {
  const reservePx = mmToPx(CORNER_RESERVE_MM);
  const quietPx = mmToPx(QUIET_ZONE_MM);
  const halfReserve = reservePx / 2;

  return {
    top_left: {
      id: 0,
      center: {
        x: MARGIN_LEFT_PX + quietPx + halfReserve,
        y: MARGIN_TOP_PX + quietPx + halfReserve,
      },
    },
    top_right: {
      id: 1,
      center: {
        x: pageWidth - MARGIN_RIGHT_PX - quietPx - halfReserve,
        y: MARGIN_TOP_PX + quietPx + halfReserve,
      },
    },
    bottom_right: {
      id: 2,
      center: {
        x: pageWidth - MARGIN_RIGHT_PX - quietPx - halfReserve,
        y: pageHeight - MARGIN_BOTTOM_PX - quietPx - halfReserve,
      },
    },
    bottom_left: {
      id: 3,
      center: {
        x: MARGIN_LEFT_PX + quietPx + halfReserve,
        y: pageHeight - MARGIN_BOTTOM_PX - quietPx - halfReserve,
      },
    },
  };
}

// Two-up layout: split a page into two sheet regions
export function getTwoUpSheetRegions(pageWidth, pageHeight) {
  const cutLineY = Math.floor(pageHeight / 2);
  return {
    top: {
      x: 0,
      y: 0,
      width: pageWidth,
      height: cutLineY,
      cutLineOffset: 0,
    },
    bottom: {
      x: 0,
      y: cutLineY,
      width: pageWidth,
      height: pageHeight - cutLineY,
      cutLineOffset: cutLineY,
    },
  };
}

// Verify cut-line clearance: no marker reserve crosses the cut line
export function verifyCutLineClearance(sheetHeight, cutLineY) {
  const reservePx = mmToPx(CORNER_RESERVE_MM) + mmToPx(QUIET_ZONE_MM);
  const topBottomClearance = cutLineY - reservePx;
  const bottomTopClearance = sheetHeight - cutLineY - reservePx;
  return {
    topClearance: topBottomClearance,
    bottomClearance: bottomTopClearance,
    topFits: topBottomClearance >= 0,
    bottomFits: bottomTopClearance >= 0,
    clears: topBottomClearance >= 0 && bottomTopClearance >= 0,
  };
}

// Export all public API
export default {
  // Constants
  DPI,
  PX_PER_MM,
  A4_WIDTH_MM,
  A4_HEIGHT_MM,
  BUBBLE_DIAMETER_MM,
  BUBBLE_GAP_PX,
  BUBBLE_DIAMETER_PX,
  BUBBLE_CENTER_PX,
  CORNER_RESERVE_MM,
  MARKER_SIZE_MM,
  QUIET_ZONE_MM,
  MARGIN_TOP_MM,
  MARGIN_BOTTOM_MM,
  MARGIN_LEFT_MM,
  MARGIN_RIGHT_MM,
  MARGIN_TOP_PX,
  MARGIN_BOTTOM_PX,
  MARGIN_LEFT_PX,
  MARGIN_RIGHT_PX,
  HEADER_ZONE_TOP_PX,
  HEADER_ZONE_HEIGHT_PX,
  SET_CODE_ZONE_TOP_PX,
  SET_CODE_ZONE_HEIGHT_PX,
  NAME_LINE_ZONE_TOP_PX,
  NAME_LINE_ZONE_HEIGHT_PX,
  ROLL_GRID_ZONE_TOP_PX,
  ROLL_GRID_ZONE_HEIGHT_PX,
  QUESTIONS_ZONE_TOP_PX,
  QUESTIONS_ZONE_HEIGHT_PX,
  SET_CODE_OPTIONS,
  SET_CODE_BUBBLES_PER_ROW,
  ROLL_GRID_COLUMNS,
  ROLL_GRID_ROWS,
  ROLL_NUMBER_MAX,
  QUESTIONS_BUBBLES_PER_ROW,
  QUESTION_TYPE_OPTIONS,
  DIGIT_CATEGORIES,

  // Functions
  getPageDimensions,
  mmToPx,
  pxToMm,
  mmToPxToMm,
  verifyRoundTrip,
  getBubblePosition,
  getSetCodeBubblePositions,
  getRollGridBubblePositions,
  getQuestionBubblePositions,
  getOmrBubbleLayout,
  getQuestionsZoneTopPx,
  HEADER_BOTTOM_PX,
  OMR_OPTIONS_PER_QUESTION,
  OMR_QUESTIONS_PER_BAND,
  OMR_LABEL_GAP_PX,
  CONTENT_LEFT_PX,
  CONTENT_RIGHT_PX,
  getNumericGridBubblePositions,
  getQuestionRowsCount,
  verifyBubbleGridFit,
  getCornerMarkerPositions,
  getTwoUpSheetRegions,
  verifyCutLineClearance,
};
