// tests/fixture-factory/factory.js
// Fixture factory core (P2.3). Renders sheets with synthetic fills from
// ground-truth answers and emits CSV ground truth files.
//
// Uses mock-canvas for geometry verification when node-canvas is unavailable.
// Actual PNG rendering is reserved for the pinned CI environment.
//
// Convention: imports are minimal; core logic is pure JS.

import {
  QUESTION_COUNT,
  ANSWER_KEY,
  STUDENTS,
  generateStudentAnswers,
  computeExpectedMarks,
  formatCSV,
} from './config.js';
import { createMockCanvas } from './mock-canvas.js';

// Lazy node-canvas loader (returns null if unavailable)
let _canvasModule = null;
let _useNativeCanvas = false;

async function ensureCanvas() {
  if (_canvasModule !== null) return;
  try {
    _canvasModule = await import('canvas');
    _useNativeCanvas = !!_canvasModule.createCanvas;
  } catch {
    _canvasModule = { createCanvas: null };
    _useNativeCanvas = false;
  }
}

function createCanvas(width, height) {
  if (_useNativeCanvas && _canvasModule.createCanvas) {
    return _canvasModule.createCanvas(width, height);
  }
  return createMockCanvas(width, height);
}

// Sheet geometry constants (mm-to-px at 300 dpi)
const MM_TO_PX = 11.811;
const A4_WIDTH_PX = Math.round(210 * MM_TO_PX);
const A4_HEIGHT_PX = Math.round(297 * MM_TO_PX);
const HEADER_ZONE_HEIGHT_PX = Math.round(25 * MM_TO_PX);
const MARGIN_PX = Math.round(10 * MM_TO_PX);
const BUBBLE_DIAMETER_PX = Math.round(4.7 * MM_TO_PX);
const BUBBLE_RADIUS_PX = Math.round(BUBBLE_DIAMETER_PX / 2);
const GAP_PX = 2;
const BUBBLE_STEP_PX = BUBBLE_DIAMETER_PX + GAP_PX;
const QUESTIONS_COLUMNS = 10;
const QUESTIONS_ZONE_TOP_PX = Math.round(35 * MM_TO_PX);
const SET_CODE_ZONE_TOP_PX = Math.round(30 * MM_TO_PX);
const NAME_LINE_Y_PX = Math.round(28 * MM_TO_PX);
const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'];

function getQuestionRows(count) {
  return Math.ceil(count / QUESTIONS_COLUMNS);
}

function drawFilledBubble(ctx, cx, cy) {
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0a0a0a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX - 1, 0, Math.PI * 2);
  ctx.stroke();
}

function drawEmptyBubble(ctx, cx, cy) {
  ctx.fillStyle = '#f5f5f5';
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBorderlineBubble(ctx, cx, cy) {
  ctx.fillStyle = '#c8c8c8';
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFaintBubble(ctx, cx, cy) {
  ctx.fillStyle = '#d8d8d8';
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.stroke();
}

function drawErasedBubble(ctx, cx, cy) {
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#444444';
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const r = BUBBLE_RADIUS_PX * 0.6;
    ctx.fillRect(cx + Math.cos(angle) * r - 1, cy + Math.sin(angle) * r - 1, 2, 2);
  }
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, BUBBLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.stroke();
}

function renderSheet(student, answers, key, preset) {
  const questionCount = preset.questionCount || QUESTION_COUNT;
  const rows = getQuestionRows(questionCount);
  const canvasWidth = A4_WIDTH_PX;
  const canvasHeight = A4_HEIGHT_PX;

  const canvas = createCanvas(canvasWidth, canvasHeight);
  const ctx = canvas.getContext();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.fillStyle = '#f0f0f0';
  ctx.fillRect(0, 0, canvasWidth, HEADER_ZONE_HEIGHT_PX);
  ctx.strokeStyle = '#999999';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, HEADER_ZONE_HEIGHT_PX);
  ctx.lineTo(canvasWidth, HEADER_ZONE_HEIGHT_PX);
  ctx.stroke();

  ctx.fillStyle = '#000000';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('EVALBEE OMR SHEET', MARGIN_PX, 6);
  ctx.font = '10px monospace';
  ctx.fillText(`Preset: ${preset.id || 'EVB-S50'}`, MARGIN_PX, 22);
  ctx.fillText(`Questions: ${questionCount}`, MARGIN_PX, 36);

  ctx.fillText(`Name: ${student.name}`, MARGIN_PX, NAME_LINE_Y_PX);
  ctx.fillText(`Roll: ${student.rollNumber}`, MARGIN_PX, NAME_LINE_Y_PX + 14);

  ctx.font = 'bold 10px monospace';
  ctx.fillText('Set Code:', MARGIN_PX, SET_CODE_ZONE_TOP_PX);
  ctx.font = '10px monospace';
  ctx.fillText('Roll No (10 digits):', MARGIN_PX + 60, SET_CODE_ZONE_TOP_PX);

  const gridStartY = QUESTIONS_ZONE_TOP_PX;
  const colX = [];
  for (let c = 0; c < QUESTIONS_COLUMNS; c++) {
    colX.push(MARGIN_PX + c * BUBBLE_STEP_PX);
  }

  for (let row = 0; row < rows; row++) {
    const questionIndex = row * QUESTIONS_COLUMNS;
    const y = gridStartY + row * BUBBLE_STEP_PX;

    ctx.font = '8px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(questionIndex + 1).padStart(3, '0'), colX[0] - 4, y - BUBBLE_RADIUS_PX + 2);
    ctx.textAlign = 'left';

    for (let col = 0; col < QUESTIONS_COLUMNS; col++) {
      const qIdx = questionIndex + col;
      if (qIdx >= questionCount) break;

      const cx = colX[col];
      const cy = y;
      const studentAnswer = answers[qIdx];
      const correctAnswer = key[qIdx];
      const optionLabel = OPTION_LABELS[col];

      if (studentAnswer === undefined) {
        drawEmptyBubble(ctx, cx, cy);
      } else if (studentAnswer === correctAnswer) {
        if (student.pattern === 'faintMarks') {
          drawFaintBubble(ctx, cx, cy);
        } else {
          drawFilledBubble(ctx, cx, cy);
        }
      } else if (studentAnswer === optionLabel) {
        switch (student.pattern) {
          case 'heavyErasure':
            drawErasedBubble(ctx, cx, cy);
            break;
          case 'borderline':
            drawBorderlineBubble(ctx, cx, cy);
            break;
          case 'faintMarks':
            drawFaintBubble(ctx, cx, cy);
            break;
          default:
            drawFilledBubble(ctx, cx, cy);
            break;
        }
      } else {
        drawFilledBubble(ctx, cx, cy);
      }
    }
  }

  const arucoSize = Math.round(12 * MM_TO_PX);
  const reserveSize = Math.round(20 * MM_TO_PX);
  const margin = MARGIN_PX;
  const corners = [
    { x: margin, y: margin },
    { x: canvasWidth - margin - reserveSize, y: margin },
    { x: canvasWidth - margin - reserveSize, y: canvasHeight - margin - reserveSize },
    { x: margin, y: canvasHeight - margin - reserveSize },
  ];

  for (let i = 0; i < corners.length; i++) {
    const { x, y } = corners[i];
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, reserveSize, reserveSize);
    ctx.strokeRect(x + 4, y + 4, arucoSize, arucoSize);
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`ID:${i}`, x + reserveSize / 2, y + reserveSize + 10);
  }

  const qrSize = Math.round(20 * MM_TO_PX);
  const qrX = canvasWidth - MARGIN_PX - qrSize;
  const qrY = canvasHeight - MARGIN_PX - qrSize;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.strokeRect(qrX, qrY, qrSize, qrSize);
  ctx.font = '6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('QR:EVB1', qrX + qrSize / 2, qrY + qrSize + 8);

  return {
    geometryHash: canvas.computeGeometryHash(),
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    operations: canvas.getOperations(),
  };
}

export async function generateFixtureSet() {
  await ensureCanvas();

  const results = [];
  const fixtures = [];
  const preset = { id: 'EVB-S50', templateId: 'tpl-EVB-S50-v1', questionCount: QUESTION_COUNT };

  for (const student of STUDENTS) {
    const answers = generateStudentAnswers(student, ANSWER_KEY);
    const marks = computeExpectedMarks(student, answers, ANSWER_KEY);
    const geometry = renderSheet(student, answers, ANSWER_KEY, preset);

    results.push({ student, answers, marks, ...geometry });
    fixtures.push({
      studentId: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      pattern: student.pattern,
      csv: formatCSV(marks),
      geometryHash: geometry.geometryHash,
    });
  }

  return { results, fixtures, preset };
}

export function generateSummaryReport({ results, preset }) {
  const lines = [
    'EVALBEE Fixture Factory - Verification Report',
    `Preset: ${preset.id}`,
    `Questions: ${preset.questionCount}`,
    `Students: ${results.length}`,
    '',
    'Per-Student Summary:',
    '---',
    'ID | Name | Pattern | Correct | Wrong | Unattempted | Percent | GeometryHash',
  ];

  let totalCorrect = 0, totalWrong = 0, totalUnattempted = 0;

  for (const r of results) {
    const m = r.marks;
    lines.push(
      `${m.studentId} | ${m.name} | ${m.pattern} | ${m.correct} | ${m.wrong} | ${m.unattempted} | ${m.percent}% | ${r.geometryHash}`
    );
    totalCorrect += m.correct;
    totalWrong += m.wrong;
    totalUnattempted += m.unattempted;
  }

  lines.push('---');
  lines.push('Aggregate:');
  lines.push(
    `Total marks: ${totalCorrect + totalWrong + totalUnattempted} | Correct: ${totalCorrect} | Wrong: ${totalWrong} | Unattempted: ${totalUnattempted}`
  );

  return lines.join('\n');
}

export { renderSheet, ensureCanvas, createCanvas };
