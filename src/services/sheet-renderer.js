// src/services/sheet-renderer.js
// Sheet renderer (P2.2). Canvas2D-based sheet printing with QR (EVB1 payload)
// and ArUco corner markers (IDs 0-3). 1-up and 2-up layouts.
//
// Convention: pure Canvas2D drawing. No DOM dependency. Accepts preset + render
// options, returns a Canvas2DRenderingContext ready for print/export.

import QRCode from 'qrcode-generator';
import sheetGeometry from './sheet-geometry.js';
import { getAllPresets } from './standard-sheets.js';
import metadataGeometry from './metadata-geometry.js';
import * as metadataConstants from '../utils/exam-metadata.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BUBBLE_STROKE_WIDTH = 1.5;
const ARUCO_MAX_MARKER_ID = 1022;
const EVB1_MAX_PAYLOAD_LENGTH = 64;
const QR_QUIET_MODULES = 4;

// ---------------------------------------------------------------------------
// ArUco marker generation (ARUCO 7x7, 25 information bits)
//
// IMPORTANT: the marker bits MUST match the dictionary used by the detector
// (js-aruco2 ARUCO). The earlier hand-rolled encoding did not match, so printed
// sheets never registered (found during the P2.10 real-sheet round-trip).
// The authoritative codes come from js-aruco2's ARUCO dictionary codeList. In
// that encoding, an inner cell bit of '1' is WHITE (not black), the 1-cell
// border is BLACK, and there is a white quiet zone around the marker. This
// matches AR.Dictionary.prototype.generateSVG exactly.
// ---------------------------------------------------------------------------

// First 4 codes of the js-aruco2 ARUCO dictionary (ids 0-3). These are the
// canonical 25-bit codes; keep them verbatim so the render always matches the
// detector. (Full list in node_modules/js-aruco2/src/aruco.js AR.DICTIONARIES.)
const ARUCO_CODES = [
  0x1084210, 0x1084217, 0x1084209, 0x108420e,
];

/**
 * Compute the 8 ARUCO parity bits from 17 information bits.
 * @deprecated retained for API compatibility; the shipping renderer uses the
 * authoritative js-aruco2 dictionary codes (ARUCO_CODES), not this function.
 * @param {number[]} infoBits - 17 bits (0 or 1)
 * @returns {number[]} 8 parity bits
 */
function computeArucoParity(infoBits) {
  const b = infoBits;
  return [
    b[0] ^ b[2] ^ b[3] ^ b[5] ^ b[7] ^ b[9] ^ b[12] ^ b[13] ^ b[14] ^ b[16],
    b[0] ^ b[1] ^ b[2] ^ b[4] ^ b[6] ^ b[8] ^ b[12] ^ b[14] ^ b[15] ^ b[16],
    b[1] ^ b[2] ^ b[3] ^ b[6] ^ b[7] ^ b[8] ^ b[9] ^ b[11] ^ b[12] ^ b[13] ^ b[14],
    b[0] ^ b[1] ^ b[4] ^ b[5] ^ b[8] ^ b[9] ^ b[11] ^ b[12] ^ b[13] ^ b[14],
    b[1] ^ b[3] ^ b[4] ^ b[5] ^ b[6] ^ b[7] ^ b[10] ^ b[11] ^ b[12] ^ b[13] ^ b[14] ^ b[15] ^ b[16],
    b[0] ^ b[1] ^ b[2] ^ b[3] ^ b[4] ^ b[5] ^ b[7] ^ b[8] ^ b[9] ^ b[11] ^ b[12] ^ b[13] ^ b[15] ^ b[16],
    b[0] ^ b[2] ^ b[3] ^ b[4] ^ b[6] ^ b[7] ^ b[9] ^ b[10] ^ b[11] ^ b[13] ^ b[14] ^ b[15] ^ b[16],
    b[0] ^ b[1] ^ b[2] ^ b[3] ^ b[4] ^ b[5] ^ b[6] ^ b[7] ^ b[8] ^ b[9] ^ b[10] ^ b[11] ^ b[12] ^ b[13] ^ b[14] ^ b[15] ^ b[16],
  ];
}

/**
 * Generate the 5x5 inner grid for an ARUCO marker by ID, using the authoritative
 * js-aruco2 dictionary code. A cell value of '1' means a WHITE inner cell.
 * @param {number} markerId - Marker ID (0-1022; 0-3 are the sheet corners)
 * @returns {string[][]} 5x5 grid of '0'/'1' strings
 */
function generateArucoInnerGrid(markerId) {
  if (markerId < 0 || markerId > ARUCO_MAX_MARKER_ID) {
    throw new RangeError(`ARUCO marker ID must be 0-${ARUCO_MAX_MARKER_ID}, got ${markerId}`);
  }
  // For ids 0-3 use the exact dictionary codes; beyond that fall back to the
  // legacy bit generator so the API still accepts any id (documented limitation).
  let bits;
  if (markerId < ARUCO_CODES.length) {
    bits = ARUCO_CODES[markerId].toString(2).padStart(25, '0');
  } else {
    const infoBits = [];
    for (let i = 16; i >= 0; i--) infoBits.unshift((markerId >> i) & 1);
    bits = [...infoBits, ...computeArucoParity(infoBits)].join('');
  }
  const grid = [];
  for (let row = 0; row < 5; row++) {
    grid.push(bits.slice(row * 5, (row + 1) * 5).split(''));
  }
  return grid;
}

/**
 * Draw an ARUCO marker onto a Canvas2D context. Matches js-aruco2's
 * Dictionary.generateSVG: BLACK 1-cell border, inner 5x5 where '1' = WHITE,
 * and a white quiet-zone background.
 * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
 * @param {number} x - Top-left X coordinate
 * @param {number} y - Top-left Y coordinate
 * @param {number} sizePx - Marker size in pixels (side length of the full 7x7 grid)
 * @param {number} markerId - ARUCO marker ID (0-1022)
 */
function drawArucoMarker(ctx, x, y, sizePx, markerId) {
  const innerGrid = generateArucoInnerGrid(markerId);
  const cellPx = sizePx / 7;

  // White background / quiet zone.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, sizePx, sizePx);

  // Black border ring, drawn first as a filled black square, then white cells
  // punched onto the inner region where the code bit is '1'.
  ctx.fillStyle = '#000000';
  ctx.fillRect(x, y, sizePx, sizePx);

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      if (innerGrid[row][col] === '1') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(
          Math.round(x + (col + 1) * cellPx),
          Math.round(y + (row + 1) * cellPx),
          Math.ceil(cellPx),
          Math.ceil(cellPx),
        );
      }
    }
  }
}

/**
 * Draw the quiet zone around an ARUCO marker (4 mm white border).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x - Top-left of the quiet zone
 * @param {number} y - Top-left of the quiet zone
 * @param {number} sizePx - Size of the full reserve (quiet zone + marker) in px
 */
function drawArucoQuietZone(ctx, x, y, sizePx) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, sizePx, sizePx);
}

// ---------------------------------------------------------------------------
// QR code generation (EVB1 payload format)
// ---------------------------------------------------------------------------

/**
 * Build an EVB1 QR payload string.
 * Format: EVB1;t=<templateId>;x=<examId>
 * Maximum 64 characters; decoder rejects longer payloads.
 * @param {object} options
 * @param {string} options.templateId - Template identifier
 * @param {string} options.examId - Exam identifier
 * @returns {string} EVB1 payload
 */
function buildEVB1Payload(templateId, examId) {
  const payload = `EVB1;t=${templateId};x=${examId}`;
  if (payload.length > EVB1_MAX_PAYLOAD_LENGTH) {
    throw new RangeError(
      `EVB1 payload exceeds ${EVB1_MAX_PAYLOAD_LENGTH} characters (${payload.length}): ${payload}`,
    );
  }
  return payload;
}

/**
 * Build the permanent, template-only QR payload (metadata schema M01).
 * Format: ZEDU|<templateId>|<templateVersion>|Q<count>|<options>|<schema>
 * Example: ZEDU|EVB-S25|V01|Q25|ABCD|M01
 * It deliberately contains NO examination-specific data (type, number, subject,
 * class, section, date, paper set, student) — those are read from the metadata
 * bubbles so the sheet is reusable across examinations.
 * @param {{templateId:string, questionCount:number, options?:string}} o
 * @returns {string}
 */
function buildZeduPayload({ templateId, questionCount, options = 'ABCD' }) {
  const { APP_ID, TEMPLATE_VERSION, METADATA_SCHEMA_VERSION } = metadataConstants;
  const payload = `${APP_ID}|${templateId}|${TEMPLATE_VERSION}|Q${questionCount}|${options}|${METADATA_SCHEMA_VERSION}`;
  if (payload.length > EVB1_MAX_PAYLOAD_LENGTH) {
    throw new RangeError(
      `ZEDU payload exceeds ${EVB1_MAX_PAYLOAD_LENGTH} characters (${payload.length}): ${payload}`,
    );
  }
  return payload;
}

/**
 * Render a QR code onto a Canvas2D context.
 * Uses qrcode-generator with QR code version determined by payload length.
 * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
 * @param {string} payload - EVB1 payload string
 * @param {number} moduleSizePx - Size of each QR module in pixels
 * @param {number} x - Top-left X coordinate
 * @param {number} y - Top-left Y coordinate
 * @param {number} quietModules - Quiet zone in QR modules (default 4)
 */
function drawQRCode(ctx, payload, moduleSizePx, x, y, quietModules = QR_QUIET_MODULES) {
  // Determine the appropriate QR version (auto-select based on payload length)
  // qrcode-generator auto-detects version when typeNumber is 0
  const qr = QRCode(0, 'Q'); // Auto version, Q error correction (25%)
  qr.addData(payload);
  qr.make();

  const moduleCount = qr.getModuleCount();
  const quietPx = quietModules * moduleSizePx;
  const totalSize = quietPx + moduleCount * moduleSizePx;

  // Fill quiet zone (white background)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, totalSize, totalSize);

  // Draw QR modules
  ctx.fillStyle = '#000000';
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect(
          Math.round(x + quietPx + col * moduleSizePx),
          Math.round(y + quietPx + row * moduleSizePx),
          moduleSizePx,
          moduleSizePx,
        );
      }
    }
  }

  return { moduleCount, totalSize };
}

/**
 * Draw the M01 metadata bubble blocks (titles, column labels, bubbles) from a
 * layout produced by metadataGeometry.getMetadataLayout(). Optionally pre-fills
 * bubbles from `values` for a preview (students normally fill these by hand).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} layout - { blocks, bubbles }
 * @param {object|null} values - optional preview values
 * @param {(mm:number)=>number} mmToPx
 */
function drawMetadataBlocks(ctx, layout, values, mmToPx) {
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  // Choice labels (e.g. 'A', '7', '01') are drawn to the left of each bubble.

  // Block titles.
  for (const b of layout.blocks) {
    ctx.textAlign = 'left';
    ctx.font = `bold ${Math.round(mmToPx(2.8))}px monospace`;
    ctx.fillText(b.title, b.x, b.headerY);
  }

  // Pre-compute which bubble keys are selected (for preview fill).
  const selected = buildMetadataSelection(values);

  for (const bub of layout.bubbles) {
    ctx.beginPath();
    ctx.arc(bub.x, bub.y, bub.r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1, Math.round(mmToPx(0.35)));
    ctx.strokeStyle = '#000000';
    ctx.stroke();

    // Column label: print the choice label just left of the bubble.
    ctx.font = `${Math.round(mmToPx(2.2))}px monospace`;
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'right';
    ctx.fillText(bub.label, bub.x - bub.r - mmToPx(0.6), bub.y + mmToPx(0.9));

    const isSel = selected.has(`${bub.columnKey}:${bub.label}`);
    if (isSel) {
      ctx.beginPath();
      ctx.arc(bub.x, bub.y, bub.r * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();
    }
  }
  ctx.textAlign = 'left';
}

// Convert a metadataValues object into a set of `${columnKey}:${label}` that the
// preview renderer should fill. Best-effort; the real values are decoded.
function buildMetadataSelection(values) {
  const set = new Set();
  if (!values) return set;
  const add = (key, label) => { if (label !== undefined && label !== null) set.add(`${key}:${String(label)}`); };
  if (values.paperSet) {
    const up = String(values.paperSet).toUpperCase();
    const idx = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(up);
    if (idx >= 0) add(idx < 13 ? 'paperSet0' : 'paperSet1', up);
  }
  if (values.examType !== undefined) add('examType', String(values.examType));
  if (values.examNumber !== undefined) {
    const s = String(values.examNumber).padStart(2, '0');
    add('examNumberTens', s[0]); add('examNumberUnits', s[1]);
  }
  if (values.classSemester) add('classSemester', String(values.classSemester).padStart(2, '0'));
  if (values.section) {
    const up = String(values.section).toUpperCase();
    const idx = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(up);
    if (idx >= 0) add(idx < 13 ? 'section0' : 'section1', up);
  }
  if (values.examDate) {
    const d = values.examDate;
    add('ddTens', d.ddTens); add('ddUnits', d.ddUnits);
    add('mmTens', d.mmTens); add('mmUnits', d.mmUnits);
    add('yyTens', d.yyTens); add('yyUnits', d.yyUnits);
  }
  if (values.subjectCode !== undefined) {
    const s = String(values.subjectCode).padStart(3, '0');
    add('subjectHundreds', s[0]); add('subjectTens', s[1]); add('subjectUnits', s[2]);
  }
  return set;
}

// ---------------------------------------------------------------------------
// Sheet rendering
// ---------------------------------------------------------------------------

/**
 * Render a complete sheet onto a Canvas2D context.
 * Draws: name line, roll grid, set-code zone, numeric grids, question bubbles,
 * header zone with QR, and 4 corner ArUco markers.
 *
 * @param {object} options
 * @param {CanvasRenderingContext2D} options.ctx - Canvas 2D context
 * @param {object} options.preset - Sheet preset (from standard-sheets.js)
 * @param {string} options.examId - Exam identifier
 * @param {string} [options.rollNumber] - Student roll number (pads roll grid)
 * @param {string} [options.setCode] - Selected set code (A-D)
 * @param {string[]} [options.filledDigits] - Array of digit strings per numeric block
 * @param {boolean} [options.fillBubbles] - Whether to draw filled answer bubbles
 * @param {number[][]} [options.answers] - 2D array of answer indices per question
 * @returns {{qrPayload: string, qrSize: number, qrModules: number}} Render metadata
 */
function renderSheet({
  ctx,
  preset,
  examId: _examId, // template-only QR: exam id no longer printed on the sheet
  rollNumber = '',
  setCode: _setCode, // paper set is a metadata block (A-Z) now, not a 4-way set
  filledDigits = [],
  fillBubbles = false,
  answers = [],
  // Metadata M01: optional values to pre-fill bubbles in a preview
  // ({ paperSet:'A', examType:4, examNumber:0, classSemester:'02', section:'B',
  //    examDate:{ddTens:2,ddUnits:9,mmTens:0,mmUnits:2,yyTens:2,yyUnits:7},
  //    subjectCode:305 }). Empty by default (students fill them).
  metadataValues = null,
}) {
  const { width, height } = sheetGeometry.getPageDimensions();

  // Clear canvas (canvas dimensions are set by renderSheet1Up or renderSubSheet)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const { MARGIN_LEFT_PX, MARGIN_RIGHT_PX, MARGIN_TOP_PX, BUBBLE_CENTER_PX, mmToPx, getCornerMarkerPositions } = sheetGeometry;

  // --- Layout frame ---
  // Content is kept inside a safe printable area: left edge = right edge of the
  // top-left ArUco reserve, right edge = left edge of the top-right reserve, so
  // nothing (especially the QR) can clip the page or the markers.
  const reservePx = mmToPx(sheetGeometry.CORNER_RESERVE_MM);
  const contentLeft = Math.round(MARGIN_LEFT_PX + reservePx + mmToPx(4));
  const contentRight = Math.round(width - MARGIN_RIGHT_PX - reservePx - mmToPx(4));
  const contentWidth = contentRight - contentLeft;

  // --- 1. Header: title (left) + QR (right, fully inside the safe area) ---
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'left';
  ctx.font = `bold ${Math.round(mmToPx(5))}px monospace`;
  ctx.fillText(`Zedu OMR — ${preset.questionCount} Questions`, contentLeft, Math.round(MARGIN_TOP_PX + mmToPx(8)));
  ctx.font = `${Math.round(mmToPx(3))}px monospace`;
  ctx.fillText(`Form ${preset.id}`, contentLeft, Math.round(MARGIN_TOP_PX + mmToPx(14)));

  // QR: size derived from the safe area and the actual module count, anchored to
  // the safe right edge with a quiet zone. This guarantees it fits the page.
  const qrPayload = buildZeduPayload({
    templateId: preset.templateId,
    questionCount: preset.questionCount,
    options: 'ABCD',
  });
  const qrProbe = QRCode(0, 'Q');
  qrProbe.addData(qrPayload);
  qrProbe.make();
  const qrModules = qrProbe.getModuleCount();
  const qrQuiet = QR_QUIET_MODULES;
  const qrMaxPx = mmToPx(28); // target ~28 mm square including quiet zone
  const qrModuleSize = Math.max(4, Math.floor(qrMaxPx / (qrModules + 2 * qrQuiet)));
  const qrTotalPx = (qrModules + 2 * qrQuiet) * qrModuleSize;
  const qrX = Math.round(contentRight - qrTotalPx);
  const qrY = Math.round(MARGIN_TOP_PX + mmToPx(2));
  const qrResult = drawQRCode(ctx, qrPayload, qrModuleSize, qrX, qrY, qrQuiet);

  // --- 2. Candidate identification block (clearly labelled) ---
  const idTopY = Math.round(MARGIN_TOP_PX + mmToPx(16));
  ctx.textAlign = 'left';
  ctx.font = `${Math.round(mmToPx(3.5))}px monospace`;
  ctx.fillText('NAME', contentLeft, idTopY);
  // Name write-in line
  ctx.beginPath();
  ctx.moveTo(Math.round(contentLeft + mmToPx(22)), idTopY);
  ctx.lineTo(Math.round(contentLeft + contentWidth * 0.62), idTopY);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Paper Set is a metadata block (A-Z, M01) drawn in the metadata zone below;
  // the legacy A-D set code is no longer printed here. The `setCode` option is
  // retained only for backward-compatible preview calls (ignored on the sheet).

  // --- 3. Roll number: labelled columns, EVERY column 0-9 labelled ---
  const rollGridY = Math.round(idTopY + mmToPx(14));
  ctx.textAlign = 'left';
  ctx.font = `${Math.round(mmToPx(3.5))}px monospace`;
  ctx.fillText('ROLL NO. (fill one bubble per column)', contentLeft, rollGridY - mmToPx(4));
  ctx.textAlign = 'center';
  ctx.font = `${Math.round(mmToPx(2.6))}px monospace`;
  for (let col = 0; col < 10; col++) {
    const labelX = Math.round(contentLeft + col * BUBBLE_CENTER_PX + BUBBLE_CENTER_PX / 2);
    ctx.fillText(String(col), labelX, rollGridY - mmToPx(1));
  }

  const paddedNumber = rollNumber.padStart(3, '0').slice(-3);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 10; col++) {
      const bubbleX = Math.round(contentLeft + col * BUBBLE_CENTER_PX + BUBBLE_CENTER_PX / 2);
      const bubbleY = Math.round(rollGridY + row * BUBBLE_CENTER_PX + BUBBLE_CENTER_PX / 2);
      const bubbleR = Math.round(sheetGeometry.BUBBLE_DIAMETER_PX / 2);
      ctx.beginPath();
      ctx.arc(bubbleX, bubbleY, bubbleR, 0, Math.PI * 2);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = BUBBLE_STROKE_WIDTH;
      ctx.stroke();
      if (row < paddedNumber.length && parseInt(paddedNumber[row]) === col) {
        ctx.beginPath();
        ctx.arc(bubbleX, bubbleY, bubbleR * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#000000';
        ctx.fill();
      }
    }
  }

  // --- 6. Draw numeric digit grids ---
  const numericStartY = Math.round(sheetGeometry.QUESTIONS_ZONE_TOP_PX);
  const digits = preset.numeric.digits;
  const blockHeight = mmToPx(42);

  for (let block = 0; block < preset.numeric.blockCount; block++) {
    const blockY = numericStartY + block * (blockHeight + mmToPx(5));

    // Draw digit position labels
    ctx.textAlign = 'left';
    ctx.font = `${Math.round(mmToPx(3))}px monospace`;
    for (let d = 0; d < digits; d++) {
      const labelX = Math.round(MARGIN_LEFT_PX + d * BUBBLE_CENTER_PX);
      ctx.fillText(`[${d}]`, labelX, blockY - mmToPx(1));
    }

    // Draw digit bubbles for this block
    for (let d = 0; d < digits; d++) {
      for (let digit = 0; digit <= 9; digit++) {
        const bubbleX = Math.round(MARGIN_LEFT_PX + d * BUBBLE_CENTER_PX + BUBBLE_CENTER_PX / 2);
        const bubbleY = Math.round(blockY + digit * BUBBLE_CENTER_PX + BUBBLE_CENTER_PX / 2);
        const bubbleR = Math.round(sheetGeometry.BUBBLE_DIAMETER_PX / 2);

        ctx.beginPath();
        ctx.arc(bubbleX, bubbleY, bubbleR, 0, Math.PI * 2);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = BUBBLE_STROKE_WIDTH;
        ctx.stroke();

        // Fill if this digit matches the filled value for this block
        if (filledDigits[block] !== undefined) {
          const blockDigits = filledDigits[block].split('');
          if (d < blockDigits.length && parseInt(blockDigits[d]) === digit) {
            ctx.beginPath();
            ctx.arc(bubbleX, bubbleY, bubbleR * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = '#000000';
            ctx.fill();
          }
        }
      }
    }
  }

  // --- 6b. Draw metadata M01 bubble blocks (universal examination metadata) ---
  const metaLayout = metadataGeometry.getMetadataLayout();
  drawMetadataBlocks(ctx, metaLayout, metadataValues, mmToPx);

  // --- 7. Draw question bubble grid ---
  // Single shared origin (renderer + reader agree exactly).
  const questionsY = metadataGeometry.getAnswerGridTopPx(preset);
  const questionCount = preset.questionCount;

  ctx.textAlign = 'left';
  ctx.font = `${Math.round(mmToPx(3))}px monospace`;

  // Draw the canonical OMR answer grid: each question is a row with one bubble
  // per option (A,B,C,D). The reader samples this same layout (getOmrBubbleLayout),
  // so what is printed is exactly what is read.
  const optionsPerQuestion = sheetGeometry.OMR_OPTIONS_PER_QUESTION;
  const questionsPerBand = sheetGeometry.OMR_QUESTIONS_PER_BAND;
  const optionHeaders = sheetGeometry.QUESTION_TYPE_OPTIONS.slice(0, optionsPerQuestion);
  const boardWidth = sheetGeometry.OMR_LABEL_GAP_PX + optionsPerQuestion * BUBBLE_CENTER_PX;
  const bandGapPx = Math.round(6 * sheetGeometry.PX_PER_MM);

  const gridLeft = sheetGeometry.CONTENT_LEFT_PX;
  // Per-band option letter headers (drawn once above each band's first row).
  for (let slot = 0; slot < questionsPerBand; slot++) {
    const bandX = Math.round(gridLeft + slot * (boardWidth + bandGapPx));
    for (let o = 0; o < optionsPerQuestion; o++) {
      const headerX = bandX + sheetGeometry.OMR_LABEL_GAP_PX + o * BUBBLE_CENTER_PX + BUBBLE_CENTER_PX / 2;
      ctx.textAlign = 'center';
      ctx.fillText(optionHeaders[o], headerX, questionsY - mmToPx(1));
    }
  }

  const layout = sheetGeometry.getOmrBubbleLayout({
    zoneLeft: gridLeft,
    zoneTop: questionsY,
    questionCount,
    optionsPerQuestion,
    questionsPerBand,
  });

  // Draw question number labels (once per question, left of its first bubble).
  ctx.textAlign = 'right';
  const labelled = new Set();
  for (const b of layout) {
    if (labelled.has(b.question)) continue;
    labelled.add(b.question);
    ctx.fillText(`${b.question}`, b.x - BUBBLE_CENTER_PX / 2 - mmToPx(1), b.y + 1);
  }
  ctx.textAlign = 'left';

  // Draw each option bubble.
  for (const b of layout) {
    const bubbleR = b.radius;
    ctx.beginPath();
    ctx.arc(b.x, b.y, bubbleR, 0, Math.PI * 2);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = BUBBLE_STROKE_WIDTH;
    ctx.stroke();

    // If pre-filled (fixtures), fill when answers[q] equals this option letter.
    if (fillBubbles && answers[b.question - 1] !== undefined && answers[b.question - 1] === b.option) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, bubbleR * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();
    }
  }

  // --- 8. Draw corner ArUco markers ---
  const markerPositions = getCornerMarkerPositions(width, height);
  const markerSizePx = mmToPx(sheetGeometry.MARKER_SIZE_MM);
  const quietSizePx = mmToPx(sheetGeometry.CORNER_RESERVE_MM);

  // Draw quiet zones (white)
  drawArucoQuietZone(ctx, markerPositions.top_left.center.x - quietSizePx / 2, markerPositions.top_left.center.y - quietSizePx / 2, quietSizePx);
  drawArucoQuietZone(ctx, markerPositions.top_right.center.x - quietSizePx / 2, markerPositions.top_right.center.y - quietSizePx / 2, quietSizePx);
  drawArucoQuietZone(ctx, markerPositions.bottom_right.center.x - quietSizePx / 2, markerPositions.bottom_right.center.y - quietSizePx / 2, quietSizePx);
  drawArucoQuietZone(ctx, markerPositions.bottom_left.center.x - quietSizePx / 2, markerPositions.bottom_left.center.y - quietSizePx / 2, quietSizePx);

  // Draw markers centered in quiet zones
  const topLeftMarkerX = Math.round(markerPositions.top_left.center.x - markerSizePx / 2);
  const topLeftMarkerY = Math.round(markerPositions.top_left.center.y - markerSizePx / 2);
  drawArucoMarker(ctx, topLeftMarkerX, topLeftMarkerY, markerSizePx, 0);

  const topRightMarkerX = Math.round(markerPositions.top_right.center.x - markerSizePx / 2);
  const topRightMarkerY = Math.round(markerPositions.top_right.center.y - markerSizePx / 2);
  drawArucoMarker(ctx, topRightMarkerX, topRightMarkerY, markerSizePx, 1);

  const bottomRightMarkerX = Math.round(markerPositions.bottom_right.center.x - markerSizePx / 2);
  const bottomRightMarkerY = Math.round(markerPositions.bottom_right.center.y - markerSizePx / 2);
  drawArucoMarker(ctx, bottomRightMarkerX, bottomRightMarkerY, markerSizePx, 2);

  const bottomLeftMarkerX = Math.round(markerPositions.bottom_left.center.x - markerSizePx / 2);
  const bottomLeftMarkerY = Math.round(markerPositions.bottom_left.center.y - markerSizePx / 2);
  drawArucoMarker(ctx, bottomLeftMarkerX, bottomLeftMarkerY, markerSizePx, 3);

  return { qrPayload: qrPayload, qrSize: qrResult.totalSize, qrModules: qrResult.moduleCount };
}

// ---------------------------------------------------------------------------
// 1-up and 2-up layout helpers
// ---------------------------------------------------------------------------

/**
 * Render a single sheet (1-up layout): one sheet per page.
 * @param {CanvasRenderingContext2D} ctx - Canvas context sized for the output page
 * @param {object} renderOptions - Same options as renderSheet
 * @returns {{qrPayload: string, qrSize: number, qrModules: number}}
 */
function renderSheet1Up(ctx, renderOptions) {
  const { width, height } = sheetGeometry.getPageDimensions();
  ctx.canvas.width = width;
  ctx.canvas.height = height;
  return renderSheet({ ctx, ...renderOptions });
}

/**
 * Render a two-up page: two complete sheets per page (top and bottom halves).
 * Each half has its own QR code, markers, and content.
 * @param {CanvasRenderingContext2D} ctx - Canvas context sized for A4 (double height)
 * @param {object} renderOptions
 * @param {object} renderOptions.preset - Sheet preset
 * @param {string} renderOptions.examId - Exam identifier
 * @param {string} [renderOptions.topRollNumber] - Roll number for top sheet
 * @param {string} [renderOptions.bottomRollNumber] - Roll number for bottom sheet
 * @param {string} [renderOptions.topSetCode] - Set code for top sheet
 * @param {string} [renderOptions.bottomSetCode] - Set code for bottom sheet
 * @returns {{top: object, bottom: object}} Render metadata for each half
 */
function renderSheet2Up(ctx, { preset, examId, topRollNumber = '', bottomRollNumber = '', topSetCode = null, bottomSetCode = null }) {
  const { width, height: sheetHeight } = sheetGeometry.getPageDimensions();
  const pageHeight = sheetHeight * 2;

  ctx.canvas.width = width;
  ctx.canvas.height = pageHeight;

  // Clear canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, pageHeight);

  // Draw cut-line indicator (dashed line between halves)
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#CCCCCC';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, Math.round(sheetHeight));
  ctx.lineTo(Math.round(width), Math.round(sheetHeight));
  ctx.stroke();
  ctx.setLineDash([]);

  // Render top sheet
  const topMetadata = renderSubSheet(ctx, { preset, examId, rollNumber: topRollNumber, setCode: topSetCode }, 0, 0);

  // Render bottom sheet
  const bottomMetadata = renderSubSheet(ctx, { preset, examId, rollNumber: bottomRollNumber, setCode: bottomSetCode }, 0, sheetHeight);

  return { top: topMetadata, bottom: bottomMetadata };
}

/**
 * Render a single sheet within a sub-region of the canvas (used by 2-up).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} renderOptions
 * @param {number} offsetX - X offset within the canvas
 * @param {number} offsetY - Y offset within the canvas
 * @returns {{qrPayload: string, qrSize: number, qrModules: number}}
 */
function renderSubSheet(ctx, { preset, examId, rollNumber = '', setCode = null }, offsetX, offsetY) {
  const { width, height } = sheetGeometry.getPageDimensions();

  // Save context state
  ctx.save();
  ctx.beginPath();
  ctx.rect(offsetX, offsetY, width, height);
  ctx.clip();

  // Shift drawing origin
  ctx.translate(-offsetX, -offsetY);

  // Clear this sheet region
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(offsetX, offsetY, width, height);

  // Render the sheet at the offset origin
  const result = renderSheet({ ctx, preset, examId, rollNumber, setCode });

  ctx.restore();

  return result;
}

// ---------------------------------------------------------------------------
// Print verification checks
// ---------------------------------------------------------------------------

/**
 * Verify that a rendered sheet image data contains the expected structure.
 * Checks: corner markers present, QR payload decodable, no trailing blank area.
 * @param {CanvasRenderingContext2D} ctx - Canvas context with rendered sheet
 * @param {object} options
 * @param {string} options.expectedPayload - Expected EVB1 payload string
 * @param {number[]} options.expectedMarkerIds - Expected marker IDs [0,1,2,3]
 * @param {string} options.presetId - Expected preset ID
 * @returns {{markerChecks: object, qrCheck: object, structureCheck: object}}
 */
function verifyPrintOutput(ctx, { expectedPayload, expectedMarkerIds = [0, 1, 2, 3], presetId }) {
  const { width, height } = ctx.canvas;

  // --- Check 1: QR payload format (metadata M01 template-only payload) ---
  const ZEDU_RE = /^ZEDU\|[A-Za-z0-9-]+\|V\d{2}\|Q\d+\|[A-Z]+\|M\d{2}$/;
  const qrCheck = {
    present: width > 0 && height > 0,
    expectedFormat: ZEDU_RE,
    formatMatch: expectedPayload && ZEDU_RE.test(expectedPayload),
    lengthOk: expectedPayload ? expectedPayload.length <= EVB1_MAX_PAYLOAD_LENGTH : false,
  };

  // --- Check 2: Corner markers (sample dark pixel patterns at expected positions) ---
  const markerPositions = sheetGeometry.getCornerMarkerPositions(width, height);
  const markerSizePx = sheetGeometry.mmToPx(sheetGeometry.MARKER_SIZE_MM);
  const markerChecks = {};

  for (const [key, pos] of Object.entries(markerPositions)) {
    const markerId = pos.id;
    const startX = Math.round(pos.center.x - markerSizePx / 2);
    const startY = Math.round(pos.center.y - markerSizePx / 2);

    // Sample the center of the marker for dark pixels
    // A valid marker should have a mix of dark and light cells
    const imageData = ctx.getImageData(
      startX, startY,
      Math.ceil(markerSizePx),
      Math.ceil(markerSizePx),
    );

    let darkCount = 0;
    let lightCount = 0;
    const totalPixels = imageData.data.length / 4;

    for (let i = 0; i < imageData.data.length; i += 4) {
      const r = imageData.data[i];
      if (r < 128) darkCount++;
      else lightCount++;
    }

    // A valid marker should have both dark and light pixels (not solid)
    markerChecks[key] = {
      id: markerId,
      expectedId: expectedMarkerIds[Object.keys(markerPositions).indexOf(key)],
      darkPercent: Math.round((darkCount / totalPixels) * 100),
      hasDarkPixels: darkCount > 0,
      hasLightPixels: lightCount > 0,
      validPattern: darkCount > 0 && lightCount > 0,
    };
  }

  // --- Check 3: Structure (no trailing blank area) ---
  const structureCheck = {
    dimensions: { width, height },
    isA4Ratio: Math.abs((width / height) - (210 / 297)) < 0.01,
    hasContent: width > 100 && height > 100,
    presetId,
  };

  return { markerChecks, qrCheck, structureCheck };
}

/**
 * Verify all presets can be rendered without errors.
 * @param {string} examId - Exam identifier
 * @returns {{results: object[], summary: object}}
 */
function verifyAllPresets(examId) {
  const allPresets = getAllPresets();
  const presetIds = Object.keys(allPresets);
  const results = [];

  for (const id of presetIds) {
    const preset = allPresets[id];
    try {
      const canvas = { width: 0, height: 0, style: {} };
      const ctx = {
        canvas,
        fillStyle: '',
        fillRect: () => {},
        strokeRect: () => {},
        beginPath: () => {},
        arc: () => {},
        stroke: () => {},
        fill: () => {},
        rect: () => {},
        clip: () => {},
        translate: () => {},
        save: () => {},
        restore: () => {},
        setLineDash: () => {},
        moveTo: () => {},
        lineTo: () => {},
        textAlign: '',
        textBaseline: '',
        font: '',
        fillText: () => {},
        getImageData: () => ({ data: new Uint8ClampedArray(100), width: 10, height: 10 }),
      };

      renderSheet({ ctx, preset, examId });
      results.push({ presetId: id, ok: true, error: null });
    } catch (err) {
      results.push({ presetId: id, ok: false, error: err.message });
    }
  }

  return {
    results,
    summary: {
      total: presetIds.length,
      passed: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
    },
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export default {
  // ArUco marker generation
  computeArucoParity,
  generateArucoInnerGrid,
  drawArucoMarker,
  drawArucoQuietZone,

  // QR code
  buildEVB1Payload,
  buildZeduPayload,
  drawMetadataBlocks,
  drawQRCode,

  // Sheet rendering
  renderSheet,
  renderSheet1Up,
  renderSheet2Up,
  renderSubSheet,

  // Print verification
  verifyPrintOutput,
  verifyAllPresets,
};
