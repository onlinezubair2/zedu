// src/services/adm-renderer.js
// Canvas2D renderer for the Addmen-style templates (tpl-ADM-*). Draws ONLY from
// the authoritative geometry manifest produced by adm-sheet.buildAdmGeometry(),
// so the printed page and the coordinate map share one source of truth.
//
// Black on white, outline-only bubbles, no shading. Vector circles.

import QRCode from 'qrcode-generator';
import { ADM_ANSWER_BUBBLE, ADM_ID_BUBBLE } from './adm-sheet.js';
import { buildPresetPackPayload } from './qr-decode.js';

const FONT = 'Arial, Helvetica, sans-serif';

// Option letter printed inside each answer bubble. Sized/alpha'd so the worst
// letter (B) stays at ~0.069 inner fill — under EMPTY_MAX (0.09) with print
// headroom, so unmarked bubbles never read as marked.
// Revert by setting OPTION_LETTER_PX = 12 and OPTION_LETTER_ALPHA = 0.2.
const OPTION_LETTER_PX = 20;
const OPTION_LETTER_ALPHA = 0.7;

function drawQr(ctx, payload, box) {
  const qr = QRCode(0, 'Q');
  qr.addData(payload);
  qr.make();
  const modules = qr.getModuleCount();
  const quiet = 4;
  const moduleSize = Math.max(2, Math.floor(box.w / (modules + 2 * quiet)));
  const total = (modules + 2 * quiet) * moduleSize;
  const x0 = box.x + Math.floor((box.w - total) / 2);
  const y0 = box.y + Math.floor((box.h - total) / 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x0, y0, total, total);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (qr.isDark(r, c)) {
        ctx.fillRect(
          Math.round(x0 + (quiet + c) * moduleSize),
          Math.round(y0 + (quiet + r) * moduleSize),
          moduleSize, moduleSize,
        );
      }
    }
  }
}

// ArUco corner markers (same dictionary/polarity as the EVB sheets, D-050).
const ADM_ARUCO_CODES = [0x1084210, 0x1084217, 0x1084209, 0x108420e];
function drawMarker(ctx, m) {
  const size = m.size;
  const cell = size / 7;
  // white background + quiet zone handled by caller; draw black border square
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(m.x - 12, m.y - 12, size + 24, size + 24);
  ctx.fillStyle = '#000000';
  ctx.fillRect(m.x, m.y, size, size);
  const bits = ADM_ARUCO_CODES[m.id].toString(2).padStart(25, '0');
  ctx.fillStyle = '#FFFFFF';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (bits[r * 5 + c] === '1') {
        ctx.fillRect(Math.round(m.x + (c + 1) * cell), Math.round(m.y + (r + 1) * cell), Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}

function label(ctx, text, x, y, { size = 16, bold = false, align = 'left', baseline = 'alphabetic' } = {}) {
  ctx.fillStyle = '#000000';
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(String(text), x, y);
}

function fieldBox(ctx, box, title) {
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  label(ctx, title, box.x + 8, box.y + 24, { size: 16, bold: true });
}

// Pre-filled pack (P4.2): print the student's name inside the NAME box. The
// font shrinks to fit the box width so long names never run off the edge; a
// short fallback caps the length instead when the canvas cannot measure text.
function drawName(ctx, name, box) {
  const text = (name || '').slice(0, 64);
  if (!text) return;
  const left = box.x + 8;
  const top = box.y + box.h / 2;
  let size = 26;
  if (ctx.measureText) {
    ctx.font = `${size}px ${FONT}`;
    while (ctx.measureText(text).width > box.w - 16 && size > 8) {
      size -= 2;
      ctx.font = `${size}px ${FONT}`;
    }
  } else if (text.length > Math.floor((box.w - 16) / 12)) {
    ctx.font = `${Math.max(8, size)}px ${FONT}`;
    ctx.fillText(text.slice(0, Math.floor((box.w - 16) / 12)), left, top);
    return;
  }
  ctx.font = `${size}px ${FONT}`;
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left, top);
}

// D-065: draw the assigned identity number (roll number or test ID) into the
// write-in cells, one digit per column, left-to-right.
function drawAssignedDigits(ctx, grid, number) {
  const digits = (number || '').split('');
  const boxes = grid.write_in_boxes || [];
  for (let i = 0; i < digits.length && i < boxes.length; i++) {
    const box = boxes[i];
    label(ctx, digits[i], box.x + box.w / 2, box.y + box.h / 2, {
      size: 20,
      bold: true,
      align: 'center',
      baseline: 'middle',
    });
  }
}

function drawDigitGrid(ctx, grid, title, number) {
  if (!grid) return;
  const b = grid.bounds;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  label(ctx, title, b.x + b.w / 2, b.y + 34, { size: 20, bold: true, align: 'center' });

  // Write-in boxes come from the geometry, so they stay aligned with the
  // bubble columns (spec §8.5).
  ctx.lineWidth = 2;
  for (const box of grid.write_in_boxes) {
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  }
  // D-065: pre-fill the assigned number in the write-in cells so the student
  // fills the matching bubbles; digits map left-to-right to the columns.
  drawAssignedDigits(ctx, grid, number);
  // rows
  for (const row of grid.rows) {
    label(ctx, String(row.digit), b.x + grid.label_width, row.center_y + 8, { size: 16, bold: true, align: 'right' });
    for (const cx of row.centers_x) {
      ctx.beginPath();
      ctx.arc(cx, row.center_y, ADM_ID_BUBBLE.radiusPx, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#000000';
      ctx.stroke();
    }
  }
}

function drawAnswerGrid(ctx, geo) {
  // Range headings (question-number ranges 1–10, 11–20, …) from each column.
  for (const col of geo.columns) {
    const rangeText = `${col.rangeStart}–${col.rangeEnd}`;
    label(ctx, rangeText, col.optionCentres[0].centerX, col.heading.y + col.heading.height - 12, { size: 18, bold: true, align: 'left' });
  }
  // questions
  for (const q of geo.questions) {
    const col = geo.columns[q.columnIndex];
    label(ctx, String(q.question), col.question_number.right_x, q.centerY, { size: 42, bold: true, align: col.question_number.align, baseline: 'middle' });
    for (const o of q.options) {
      ctx.beginPath();
      ctx.arc(o.centerX, q.centerY, ADM_ANSWER_BUBBLE.radiusPx, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#000000';
      ctx.stroke();
      // The matching option letter, printed light inside the bubble so it stays
      // readable without competing with a pen mark.
      ctx.save();
      ctx.globalAlpha = OPTION_LETTER_ALPHA;
      ctx.font = `normal ${OPTION_LETTER_PX}px ${FONT}`;
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.label, o.centerX, q.centerY);
      ctx.restore();
    }
  }
}

/**
 * Render one Addmen template from its geometry manifest.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} geo - from buildAdmGeometry
 * @param {{instituteName?:string, title?:string,
 *           testId?:string|null, roll?:string, name?:string}} [opts]
 *   testId pre-fills the test-id grid (or clears it when null). roll pre-fills
 *   the roll-number grid and extends the drawn QR payload with the `r=<roll>`
 *   key (P4.2 pre-filled pack); name prints inside the NAME box.
 * @returns {{ pageWidth:number, pageHeight:number, rollNumber:number,
 *             questions:number, qrPayload:string }}
 *   qrPayload is the payload drawn in the QR: the template-only payload for a
 *   base render, or the base payload with the `r=<roll>` key appended for a
 *   pre-filled pack.
 */
export function renderAdmSheet(ctx, geo, opts = {}) {
  const W = geo.canvas_px[0];
  const H = geo.canvas_px[1];
  ctx.canvas.width = W;
  ctx.canvas.height = H;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const institute = opts.instituteName || 'Zedu';
  const title = opts.title || 'OMR ANSWER SHEET';
  // D-065: the assigned TEST ID is printed into the write-in cells so students
  // fill the matching bubbles; only set on exam-bound ADM prints.
  const assignedTestId = opts.testId || null;

  // P4.2 pre-filled pack: embed the student roll in the roll grid and in the QR
  // payload so a scan resolves to the register entry.
  const packRoll = opts.roll && opts.roll.length > 0 ? opts.roll : null;

  // Header band (standard) or institute block (compact)
  if (geo.header_bounds) {
    const hb = geo.header_bounds;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
    const logo = opts.logo;
    if (logo && logo.width) {
      // Logo on the left of the band, text centred in the remaining space.
      const lh = Math.min(100, hb.h - 40);
      const lw = Math.round((logo.width / logo.height) * lh);
      ctx.drawImage(logo, hb.x + 20, hb.y + (hb.h - lh) / 2, lw, lh);
      label(ctx, institute, hb.x + lw + (hb.w - lw) / 2, hb.y + 78, { size: 40, bold: true, align: 'center' });
      label(ctx, title, hb.x + lw + (hb.w - lw) / 2, hb.y + 130, { size: 26, bold: true, align: 'center' });
    } else {
      label(ctx, institute, hb.x + hb.w / 2, hb.y + 78, { size: 44, bold: true, align: 'center' });
      label(ctx, title, hb.x + hb.w / 2, hb.y + 130, { size: 26, bold: true, align: 'center' });
    }
  } else if (geo.right_section) {
    const rs = geo.right_section;
    const id = rs.instituteIdentity;
    const logo = opts.logo;
    let textY = id.y + 44;
    if (logo && logo.width) {
      const lh = Math.min(90, id.h - 70);
      const lw = Math.round((logo.width / logo.height) * lh);
      ctx.drawImage(logo, id.x + 4, id.y + 8, Math.min(lw, id.w - 8), lh);
      textY = id.y + lh + 34;
    }
    label(ctx, institute, id.x + 4, textY, { size: 26, bold: true });
    label(ctx, title, id.x + 4, textY + 36, { size: 18, bold: true });
  }

  // QR (P4.2: pre-filled packs carry the student roll in the payload). Rev4
  // G1.3: QR is opt-in for generated examinations — draw only when enabled.
  const qrEnabled = opts.qrEnabled !== false;
  let qrPayload = null;
  if (qrEnabled) {
    qrPayload = packRoll ? buildPresetPackPayload(geo.qr_payload, packRoll) : geo.qr_payload;
    drawQr(ctx, qrPayload, geo.qr_box);
  }

  // Identity grids
  drawDigitGrid(ctx, geo.roll_number, 'ROLL NUMBER', packRoll);
  if (geo.test_id) drawDigitGrid(ctx, geo.test_id, 'TEST ID', assignedTestId);
  if (geo.set_number) drawDigitGrid(ctx, geo.set_number, 'SET', opts.setNumber !== null && opts.setNumber !== undefined ? String(opts.setNumber) : null);

  // Candidate fields
  const cf = geo.candidate_fields;
  if (geo.right_section) {
    fieldBox(ctx, geo.right_section.name, 'NAME');
    if (opts.name) drawName(ctx, opts.name, geo.right_section.name);
    fieldBox(ctx, geo.right_section.classSemester, 'CLASS / SEMESTER');
    fieldBox(ctx, geo.right_section.section, 'SECTION');
    fieldBox(ctx, geo.right_section.testDate, 'TEST DATE (DD / MM / YYYY)');
    fieldBox(ctx, geo.middle_section.candidateSignature, 'CANDIDATE SIGNATURE');
    fieldBox(ctx, geo.middle_section.invigilatorSignature, 'INVIGILATOR SIGNATURE');
  } else if (cf) {
    fieldBox(ctx, cf.name, 'NAME');
    if (opts.name) drawName(ctx, opts.name, cf.name);
    fieldBox(ctx, cf.classSemester, 'CLASS / SEMESTER');
    fieldBox(ctx, cf.section, 'SECTION');
    fieldBox(ctx, cf.testDate, 'TEST DATE (DD / MM / YYYY)');
    fieldBox(ctx, cf.candidateSignature, 'CANDIDATE SIGNATURE');
    fieldBox(ctx, cf.invigilatorSignature, 'INVIGILATOR SIGNATURE');
  }

  // Answer grid
  drawAnswerGrid(ctx, geo);

  // Registration markers
  for (const m of geo.markers) drawMarker(ctx, m);

  return { templateId: geo.template_id, qrPayload };
}

export default { renderAdmSheet };
