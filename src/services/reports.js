// src/services/reports.js
// Reports and exports for P1.6 (plan/05 §5.6).
//
// Exports: combined PDF, per-student PDF cards (ZIP), CSV, Excel, JSON.
// All exports gate on `status = complete` per result record.
//
// Convention: pure functions; side effects only through returned values.

import { zipSync } from 'fflate';
import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import {
  drawAnswerSheetAnnotation,
  drawComparisonChart,
  drawKeyGrid,
} from './report_charts.js';
import { buildCsv } from '../utils/helpers.js';
import { resultIsComplete } from './results.js';
import { BRAND } from '../utils/branding.js';
import { studentCardFilename } from './result-card.js';
import { computeTopicAnalytics, studentTopicComparison } from './topic-analytics.js';
import { buildAnnotationMarks, drawAnnotatedSheet } from './sheet-annotation.js';

// Export gating: results with status !== 'complete' are excluded by default.
// When `includePending` is true, they are flagged with a banner instead of
// silently dropped.

/**
 * Gate a results array: return { complete, pending } groups.
 * @param {Array} results - Array of result records.
 * @returns {{ complete: Array, pending: Array }}
 */
export function gateResults(results) {
  const complete = [];
  const pending = [];
  for (const r of results) {
    // Primary gate: explicit status field (P1.6 spec §5.6 gating rule).
    // Fallback to resultIsComplete() only when status is absent.
    const isComplete = r.status === 'complete' || (!r.status && resultIsComplete(r));
    if (isComplete) {
      complete.push(r);
    } else {
      pending.push(r);
    }
  }
  return { complete, pending };
}

/**
 * Build a CSV export of all results.
 * @param {Array} results - Array of result records with ranking/analytics fields.
 * @param {object} exam - Exam object for context.
 * @param {boolean} includePending - Include pending-review results.
 * @returns {string} CSV content.
 */
function exportTotal(result) {
  return result?.total ?? result?.totalScore ?? 0;
}

function exportPercent(result) {
  return result?.totalPercent ?? result?.percentage ?? 0;
}

function exportStats(result) {
  if (result?.stats) return result.stats;
  const rows = result?.questionScores || result?.outcomes || [];
  const stats = { correct: 0, wrong: 0, unanswered: 0 };
  for (const row of rows) {
    const outcome = row?.outcome ?? row?.state;
    if (outcome === 'correct' || outcome === 'partial-correct' || outcome === 'numeric-match') stats.correct += 1;
    else if (outcome === 'unattempted' || outcome === 'unanswered') stats.unanswered += 1;
    else if (outcome === 'incorrect' || outcome === 'wrong') stats.wrong += 1;
  }
  return stats;
}

export function buildCSV(results, _exam = {}, includePending = false) {
  const { complete, pending } = gateResults(results);
  const rows = [...complete];
  if (includePending) {
    for (const r of pending) {
      rows.push({ ...r, _pending: true });
    }
  }

  const header = ['roll', 'name', 'correct', 'wrong', 'unanswered', 'total', 'percent', 'grade', 'rank', 'percentile', 'status'];
  const body = rows.map((r) => [
    r.rollNumber ?? '',
    r.studentName ?? '',
    exportStats(r).correct ?? 0,
    exportStats(r).wrong ?? 0,
    exportStats(r).unanswered ?? 0,
    exportTotal(r),
    exportPercent(r),
    r.grade ?? '',
    r.rank ?? '',
    r.percentile ?? 0,
    r._pending ? 'pending-review' : (r.status ?? 'complete')
  ]);

  return buildCsv([header, ...body], { bom: true });
}

/**
 * Build an Excel workbook from results.
 * @param {Array} results - Array of result records.
 * @param {object} exam - Exam object.
 * @param {boolean} includePending - Include pending-review results.
 * @returns {Promise<Buffer>} Excel workbook as ArrayBuffer.
 */
export async function buildExcel(results, _exam = {}, includePending = false) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Results');

  worksheet.columns = [
    { header: 'roll', key: 'roll', width: 10 },
    { header: 'name', key: 'name', width: 25 },
    { header: 'correct', key: 'correct', width: 10 },
    { header: 'wrong', key: 'wrong', width: 8 },
    { header: 'unanswered', key: 'unanswered', width: 12 },
    { header: 'total', key: 'total', width: 10 },
    { header: 'percent', key: 'percent', width: 10 },
    { header: 'grade', key: 'grade', width: 8 },
    { header: 'rank', key: 'rank', width: 8 },
    { header: 'percentile', key: 'percentile', width: 12 },
    { header: 'status', key: 'status', width: 15 }
  ];

  const { complete, pending } = gateResults(results);
  const rows = [...complete];
  if (includePending) {
    for (const r of pending) {
      rows.push({ ...r, status: 'pending-review' });
    }
  }

  for (const r of rows) {
    worksheet.addRow({
      roll: r.rollNumber ?? '',
      name: r.studentName ?? '',
      correct: exportStats(r).correct ?? 0,
      wrong: exportStats(r).wrong ?? 0,
      unanswered: exportStats(r).unanswered ?? 0,
      total: exportTotal(r),
      percent: exportPercent(r),
      grade: r.grade ?? '',
      rank: r.rank ?? '',
      percentile: r.percentile ?? 0,
      status: r._pending ? 'pending-review' : (r.status ?? 'complete')
    });
  }

  // Style header row
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF3498DB' }
  };
  worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

  return workbook.xlsx.writeBuffer();
}

/**
 * Build a JSON export (full-payload backup).
 * @param {Array} results - Array of result records.
 * @param {object} exam - Exam object.
 * @param {boolean} includePending - Include pending-review results.
 * @returns {string} JSON string.
 */
export function buildJSON(results, exam = {}, includePending = false) {
  const { complete, pending } = gateResults(results);
  const rows = [...complete];
  if (includePending) {
    for (const r of pending) {
      rows.push({ ...r, _pending: true });
    }
  }

  const payload = {
    formatVersion: '1.0',
    exportedAt: new Date().toISOString(),
    exam: { id: exam.id ?? '', name: exam.name ?? '' },
    results: rows.map((r) => ({
      rollNumber: r.rollNumber,
      studentName: r.studentName,
      total: exportTotal(r),
      totalPercent: exportPercent(r),
      rank: r.rank,
      percentile: r.percentile,
      grade: r.grade,
      status: r._pending ? 'pending-review' : r.status,
      stats: exportStats(r),
      outcomes: r.outcomes,
      sectionTotals: r.sectionTotals,
      subjectTotals: r.subjectTotals,
      reads: r.reads,
      reviewItems: r.reviewItems
    }))
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Build a combined PDF report: summary table + charts.
 * @param {Array} results - Array of result records.
 * @param {object} exam - Exam object.
 * @param {Array} charts - Array of { title, canvas } objects.
 * @param {boolean} includePending - Include pending-review results.
 * @returns {Promise<Uint8Array>} PDF document.
 */
export async function buildCombinedPDF(results, exam = {}, charts = [], _includePending = false) {
  const { complete, pending } = gateResults(results);
  const doc = new jsPDF();

  // Title
  doc.setFontSize(18);
  doc.text(exam.name ?? 'Exam Report', 105, 15, { align: 'center' });

  // Summary table
  const totalStudents = complete.length + pending.length;
  const scores = complete.map((r) => exportTotal(r));
  const mean = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const sorted = [...scores].sort((a, b) => a - b);
  const median = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : 0;
  const top = sorted.length > 0 ? sorted[sorted.length - 1] : 0;

  doc.setFontSize(12);
  doc.text(`Total Students: ${totalStudents}`, 20, 30);
  doc.text(`Mean: ${mean.toFixed(2)}`, 20, 38);
  doc.text(`Median: ${median.toFixed(2)}`, 20, 46);
  doc.text(`Top Score: ${top.toFixed(2)}`, 20, 54);

  if (pending.length > 0) {
    doc.setTextColor(231, 76, 60);
    doc.text(`Warning: ${pending.length} result(s) pending review`, 20, 62);
    doc.setTextColor(0, 0, 0);
  }

  // Charts
  let y = 75;
  for (const chart of charts) {
    // jsPDF 4.x addImage accepts an image data URL; the canvas is the source of
    // both the JPEG payload and its intrinsic dimensions. (The previous
    // getImagePropertiesFromBinary() call does not exist in this jsPDF version.)
    const imgData = chart.canvas.toDataURL('image/jpeg', 0.92);
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const imgW = pageW - 20;
    const imgH = (chart.canvas.height / chart.canvas.width) * imgW;

    if (y + imgH > pageH - 20) {
      doc.addPage();
      y = 20;
    }

    doc.addImage(imgData, 'JPEG', 10, y, imgW, imgH);
    y += imgH + 10;
  }

  // Branded footer (D-036 display layer only; report data unchanged).
  const reportPageH = doc.internal.pageSize.getHeight();
  doc.setFontSize(9);
  doc.text(BRAND.FOOTER, 105, reportPageH - 8, { align: 'center' });

  return doc.output('arraybuffer');
}

/**
 * Build per-student PDF cards packaged as ZIP.
 * @param {Array} results - Array of result records.
 * @param {object} exam - Exam object.
 * @param {object} keyOptions - { key: string[], sets: string[] }.
 * @param {boolean} includePending - Include pending-review results.
 * @returns {Promise<Uint8Array>} ZIP file as ArrayBuffer.
 */
// The single option a student actually filled for a question: the read with the
// highest fill ratio that crosses the acceptance threshold. Mirrors
// scoring.readSelection's 0.5 threshold but returns the dominant pick so the
// annotated sheet can highlight the student's own bubble.
function dominantPick(reads, questionId) {
  let best = null;
  let bestRatio = 0;
  for (const read of reads || []) {
    if (read.questionId !== questionId) continue;
    const fr = typeof read.fillRatio === 'number' && Number.isFinite(read.fillRatio) ? read.fillRatio : 0;
    if (fr >= 0.5 && fr > bestRatio) {
      bestRatio = fr;
      best = read.option;
    }
  }
  return best;
}

// Build the question list for drawAnswerSheetAnnotation from a persisted result.
// Uses the scored question list for key/outcome/max and layers the student's own
// pick on top from reads[]. Only attempted questions are shown so the card stays
// compact; if the student attempted nothing, fall back to all questions so the
// marks stamp still renders against a filled sheet.
export function annotationQuestions(r) {
  const source = r.questionScores || [];
  const attempted = source
    .filter((qs) => qs.attempted)
    .map((qs) => ({
      qId: qs.questionId,
      option: dominantPick(r.reads, qs.questionId),
      key: qs.key,
      outcome: qs.outcome,
      max: qs.max,
    }));
  if (attempted.length > 0) return attempted;
  return source.map((qs) => ({
    qId: qs.questionId,
    option: dominantPick(r.reads, qs.questionId),
    key: qs.key,
    outcome: qs.outcome,
    max: qs.max,
  }));
}

// ---------------------------------------------------------------------------
// Enhanced result-card and class-report builders (live annotated sheets).
// These use the shared report-model/topic-analytics/annotation services and
// jsPDF only; no second PDF engine or table plugin is added.
// ---------------------------------------------------------------------------

function pageSize(doc) {
  return { w: doc.internal.pageSize.getWidth(), h: doc.internal.pageSize.getHeight() };
}

function addFooter(doc) {
  const { w, h } = pageSize(doc);
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);
  doc.text(BRAND.FOOTER, w / 2, h - 7, { align: 'center' });
  doc.setTextColor(0, 0, 0);
}

function ensureSpace(doc, y, needed, margin = 18) {
  const { h } = pageSize(doc);
  if (y + needed <= h - margin) return y;
  doc.addPage();
  addFooter(doc);
  return 24;
}

function drawTable(doc, { x = 14, y = 30, headers = [], rows = [], widths = [], fontSize = 8, rowHeight = 7 }) {
  const { w } = pageSize(doc);
  const tableWidth = widths.reduce((sum, value) => sum + value, 0) || (w - 28);
  const scale = (w - 28) / tableWidth;
  const scaled = widths.map((value) => value * scale);
  const drawRow = (cells, bold = false, fill = null) => {
    if (fill) {
      doc.setFillColor(...fill);
      doc.rect(x, y - 5, w - 28, rowHeight, 'F');
    }
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(fill ? 255 : 0, fill ? 255 : 0, fill ? 255 : 0);
    let cx = x;
    for (let i = 0; i < cells.length; i += 1) {
      const text = String(cells[i] ?? '');
      const maxChars = Math.max(3, Math.floor(scaled[i] / (fontSize * 0.55)));
      doc.text(text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text, cx + 1, y);
      cx += scaled[i];
    }
    if (fill) doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
  };

  y = ensureSpace(doc, y, rowHeight * 2);
  drawRow(headers, true, [52, 101, 164]);
  y += rowHeight;
  for (const row of rows) {
    y = ensureSpace(doc, y, rowHeight);
    drawRow(row);
    y += rowHeight;
  }
  return y;
}

function classMetrics(models) {
  const eligible = (models || []).filter((m) => m?.result?.status === 'complete' && !m.result.provisional);
  const scores = eligible.map((m) => m.result.percentage).filter((n) => typeof n === 'number');
  const sorted = scores.slice().sort((a, b) => a - b);
  const mean = scores.length ? scores.reduce((sum, n) => sum + n, 0) / scores.length : null;
  const median = sorted.length
    ? (sorted.length % 2 === 1 ? sorted[Math.floor(sorted.length / 2)]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2)
    : null;
  const top = sorted.length ? sorted[sorted.length - 1] : null;
  const topStudent = eligible.find((m) => m.result.percentage === top) || null;
  return {
    eligible,
    pending: (models || []).filter((m) => m?.result?.status !== 'complete' || m.result.provisional),
    count: eligible.length,
    mean,
    median,
    top,
    topStudent,
  };
}

function resultCardHeader(doc, model, title, logoDataUrl = null) {
  const { w } = pageSize(doc);
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', 14, 7, 18, 18);
    } catch { /* branding is best-effort */ }
  }
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(model.exam.institutionName || BRAND.FULL_NAME, w / 2, 18, { align: 'center' });
  doc.setFontSize(13);
  doc.text(title, w / 2, 26, { align: 'center' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${model.exam.name || ''} · ${model.exam.academicYear || ''}`, w / 2, 32, { align: 'center' });
  doc.setTextColor(0, 0, 0);
}

function resultStatusLabel(model) {
  if (model.result.provisional) return 'PROVISIONAL RESULT';
  if (model.result.status === 'pending-review') return 'PENDING REVIEW';
  if (model.result.status === 'failed') return 'RECOGNITION FAILED';
  return 'COMPLETE';
}

async function addModelSheet(doc, model, imageProvider, { title = 'Annotated original bubble sheet', logoDataUrl = null } = {}) {
  doc.addPage();
  addFooter(doc);
  resultCardHeader(doc, model, title, logoDataUrl);
  doc.setFontSize(9);
  doc.text(`Student: ${model.student.studentName || '—'}   Roll: ${model.student.rollNumber || '—'}`, 18, 41);
  doc.text(`Obtained: ${model.result.obtainedMarks ?? '—'} / ${model.result.maximumMarks ?? '—'}   Grade: ${model.result.provisional || model.result.status !== 'complete' ? 'PENDING' : (model.result.grade || '—')}`, 18, 47);
  if (!imageProvider) {
    doc.text('Original scan unavailable — no image provider supplied.', 18, 58);
    return;
  }
  try {
    const image = await imageProvider(model);
    if (!image || !image.source) {
      doc.text('Original scan unavailable for this result.', 18, 58);
      return;
    }
    const width = image.width || image.source.width;
    const height = image.height || image.source.height;
    if (!width || !height) {
      doc.text('Original scan unavailable (invalid image dimensions).', 18, 58);
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const marks = buildAnnotationMarks({
      templateId: model.sheet.templateId,
      homography: model.sheet.homography,
      questionScores: model.raw?.result?.questionScores || [],
      reads: model.reads || model.raw?.result?.reads || [],
      reviewItems: model.raw?.result?.reviewItems || [],
    });
    drawAnnotatedSheet(canvas, {
      originalImage: image.source,
      marks,
      obtainedMarks: model.result.obtainedMarks,
      maximumMarks: model.result.maximumMarks,
      grade: model.result.grade,
      status: model.result.status,
      provisional: model.result.provisional,
      identity: {
        studentName: model.student.studentName,
        rollNumber: model.student.rollNumber,
        examName: model.exam.name,
        setId: model.result.setId,
      },
    });
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    const { w, h } = pageSize(doc);
    const maxW = w - 28;
    const maxH = h - 60;
    const ratio = width / height;
    let drawW = maxW;
    let drawH = drawW / ratio;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * ratio;
    }
    doc.addImage(imgData, 'JPEG', (w - drawW) / 2, 54, drawW, drawH, undefined, 'FAST');
    image.release?.();
  } catch (err) {
    doc.text(`Original scan could not be added: ${err?.message || 'unknown error'}`, 18, 58);
  }
}

/**
 * Enhanced individual result card PDF.
 * @param {{model:object, models:object[], imageProvider?:Function}} input
 * @returns {Promise<ArrayBuffer>}
 */
export async function buildResultCardPDF({ model, models = [], imageProvider = null, logoDataUrl = null } = {}) {
  if (!model) throw new Error('buildResultCardPDF requires a report model');
  const doc = new jsPDF();
  addFooter(doc);
  resultCardHeader(doc, model, 'Student Result Card', logoDataUrl);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Student', 18, 44);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${model.student.studentName || '—'}`, 18, 52);
  doc.text(`Roll No: ${model.student.rollNumber || '—'}`, 18, 59);
  doc.text(`Class: ${model.exam.classId || '—'}`, 18, 66);
  doc.text(`Subject: ${model.exam.subjectLabel || '—'}`, 18, 73);
  doc.text(`Exam: ${model.exam.name || '—'}`, 18, 80);

  doc.setFont('helvetica', 'bold');
  doc.text('Performance', 110, 44);
  doc.setFontSize(20);
  doc.text(`${model.result.obtainedMarks ?? '—'} / ${model.result.maximumMarks ?? '—'}`, 110, 58);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Percentage: ${model.result.percentage === null ? '—' : `${model.result.percentage.toFixed(2)}%`}`, 110, 68);
  doc.text(`Grade: ${model.result.provisional || model.result.status !== 'complete' ? 'PENDING' : (model.result.grade || '—')}`, 110, 75);
  doc.text(`Rank: ${model.result.rank ?? '—'}`, 110, 82);
  doc.text(`Status: ${resultStatusLabel(model)}`, 18, 92);

  const metrics = classMetrics(models);
  const myPercent = model.result.percentage;
  doc.setFont('helvetica', 'bold');
  doc.text('Class comparison', 18, 108);
  doc.setFont('helvetica', 'normal');
  doc.text(`Student: ${myPercent === null ? '—' : `${myPercent.toFixed(2)}%`}`, 18, 116);
  doc.text(`Class average: ${metrics.mean === null ? '—' : `${metrics.mean.toFixed(2)}%`}`, 18, 123);
  doc.text(`Top scorer: ${metrics.top === null ? '—' : `${metrics.top.toFixed(2)}%`}${metrics.topStudent ? ` (Roll ${metrics.topStudent.student.rollNumber})` : ''}`, 18, 130);

  const topicAnalytics = computeTopicAnalytics(models);
  const topicRows = studentTopicComparison(model, topicAnalytics.topics);
  doc.setFont('helvetica', 'bold');
  doc.text('Topic-wise performance', 18, 146);
  doc.setFont('helvetica', 'normal');
  drawTable(doc, {
    x: 18, y: 154, headers: ['Topic', 'Student', 'Class avg', 'Top', 'Difference'],
    rows: topicRows.map((row) => [
      row.topicName,
      row.studentPercentage === null ? '—' : `${row.studentPercentage.toFixed(1)}%`,
      row.classAveragePercentage === null ? '—' : `${row.classAveragePercentage.toFixed(1)}%`,
      row.topStudentPercentage === null ? '—' : `${row.topStudentPercentage.toFixed(1)}%`,
      row.differenceFromAverage === null ? '—' : `${row.differenceFromAverage > 0 ? '+' : ''}${row.differenceFromAverage.toFixed(1)}%`,
    ]),
    widths: [90, 34, 34, 28, 34],
    fontSize: 8,
  });

  await addModelSheet(doc, model, imageProvider, { title: 'Annotated original bubble sheet', logoDataUrl });
  return doc.output('arraybuffer');
}

/**
 * Complete class results PDF (single document).
 * @param {{models:object[], exam:object, imageProvider?:Function, itemStats?:object, onProgress?:Function}} input
 * @returns {Promise<ArrayBuffer>}
 */
export async function buildClassResultsPDF({
  models = [], exam = {}, imageProvider = null, itemStats = null, onProgress = null, logoDataUrl = null,
} = {}) {
  const doc = new jsPDF();
  addFooter(doc);
  const first = models[0] || { exam: { institutionName: '', name: '', academicYear: '', classId: '', subjectLabel: '', maximumMarks: null } };
  const headerModel = { ...first, exam: { ...first.exam, ...exam } };
  resultCardHeader(doc, headerModel, 'Class Results Report', logoDataUrl);
  const metrics = classMetrics(models);
  const topicAnalytics = computeTopicAnalytics(models);

  doc.setFontSize(10);
  doc.text(`Class: ${exam.classId || headerModel.exam.classId || '—'}   Subject: ${exam.subjectLabel || headerModel.exam.subjectLabel || '—'}`, 18, 41);
  doc.text(`Eligible results: ${metrics.count}   Pending/provisional: ${metrics.pending.length}`, 18, 48);
  doc.text(`Class average: ${metrics.mean === null ? '—' : `${metrics.mean.toFixed(2)}%`}   Median: ${metrics.median === null ? '—' : `${metrics.median.toFixed(2)}%`}`, 18, 55);
  doc.text(`Top score: ${metrics.top === null ? '—' : `${metrics.top.toFixed(2)}%`}   Highest marks: ${metrics.eligible.reduce((max, m) => Math.max(max, m.result.obtainedMarks ?? 0), 0)}`, 18, 62);

  doc.setFont('helvetica', 'bold');
  doc.text('Class result table', 18, 78);
  doc.setFont('helvetica', 'normal');
  const ranked = metrics.eligible.slice().sort((a, b) => (a.result.rank ?? 999) - (b.result.rank ?? 999) || String(a.student.rollNumber).localeCompare(String(b.student.rollNumber)));
  drawTable(doc, {
    x: 18, y: 86,
    headers: ['Rank', 'Roll', 'Student', 'Obtained', 'Percent', 'Grade', 'Status'],
    rows: ranked.map((m) => [
      m.result.rank ?? '—', m.student.rollNumber, m.student.studentName,
      `${m.result.obtainedMarks ?? '—'}/${m.result.maximumMarks ?? '—'}`,
      m.result.percentage === null ? '—' : `${m.result.percentage.toFixed(1)}%`,
      m.result.grade || '—', resultStatusLabel(m),
    ]),
    widths: [22, 30, 70, 40, 30, 24, 40],
    fontSize: 8,
  });

  let y = ensureSpace(doc, 100, 70);
  doc.setFont('helvetica', 'bold');
  doc.text('Topic-wise analytics', 18, y);
  doc.setFont('helvetica', 'normal');
  y = drawTable(doc, {
    x: 18, y: y + 8,
    headers: ['Topic', 'Max', 'Class avg', 'Avg %', 'Top %', 'Top roll', 'Students'],
    rows: topicAnalytics.topics.map((topic) => [
      topic.topicName, topic.maximumMarks,
      topic.classAverageMarks ?? '—',
      topic.classAveragePercentage === null ? '—' : `${topic.classAveragePercentage.toFixed(1)}%`,
      topic.topStudentPercentage === null ? '—' : `${topic.topStudentPercentage.toFixed(1)}%`,
      topic.topStudentRollNumber || '—', topic.studentsIncluded,
    ]),
    widths: [80, 24, 30, 30, 26, 34, 30],
    fontSize: 8,
  });
  if (topicAnalytics.unclassifiedQuestions > 0) {
    y = ensureSpace(doc, y + 6, 10);
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9);
    doc.text(`${topicAnalytics.unclassifiedQuestions} question(s) have no topic metadata and are grouped as Unclassified.`, 18, y);
    doc.setTextColor(0, 0, 0);
  }

  // Compact item-analysis flags summary.
  const items = itemStats?.items || [];
  const flagged = items.filter((item) => (item.flags || []).length > 0);
  y = ensureSpace(doc, y + 12, 20);
  doc.setFont('helvetica', 'bold');
  doc.text('Item-analysis summary', 18, y);
  doc.setFont('helvetica', 'normal');
  y = drawTable(doc, {
    x: 18, y: y + 8,
    headers: ['Question', 'Set', 'Difficulty', 'Discrimination', 'Flags'],
    rows: flagged.map((item) => [
      item.questionId, item.set ?? '',
      item.difficulty === null ? '—' : Number(item.difficulty).toFixed(3),
      item.discrimination === null ? '—' : Number(item.discrimination).toFixed(3),
      (item.flags || []).join(', '),
    ]),
    widths: [34, 24, 34, 48, 110],
    fontSize: 8,
  });
  if (itemStats?.excludedCount) {
    y = ensureSpace(doc, y + 5, 10);
    doc.setFontSize(8);
    doc.text(`Excluded from item analytics: ${itemStats.excludedCount}`, 18, y);
  }

  // Append annotated original sheets in ascending roll order.
  const sheets = metrics.eligible.slice().sort((a, b) => String(a.student.rollNumber).localeCompare(String(b.student.rollNumber), undefined, { numeric: true }));
  let index = 0;
  for (const model of sheets) {
    index += 1;
    if (typeof onProgress === 'function') onProgress({ phase: 'sheets', index, total: sheets.length, rollNumber: model.student.rollNumber });
    await addModelSheet(doc, model, imageProvider, { title: 'Annotated original bubble sheet', logoDataUrl });
  }

  if (metrics.pending.length > 0) {
    doc.addPage();
    addFooter(doc);
    resultCardHeader(doc, headerModel, 'Pending / provisional appendix', logoDataUrl);
    drawTable(doc, {
      x: 18, y: 46,
      headers: ['Roll', 'Student', 'Status', 'Review items'],
      rows: metrics.pending.map((m) => [
        m.student.rollNumber, m.student.studentName, resultStatusLabel(m), m.result.reviewCount ?? 0,
      ]),
      widths: [40, 100, 60, 50],
      fontSize: 9,
    });
  }

  return doc.output('arraybuffer');
}

// Build the single per-student PDF card. Exported so the delivery relay can
// reuse exactly the same card bytes that buildPerStudentPDFs puts in the ZIP.
export async function buildStudentCardPDF(r, exam = {}, keyOptions = {}) {
  const { key = [] } = keyOptions;
    const doc = new jsPDF();

    // Identity
    doc.setFontSize(16);
    doc.text('Result Card', 105, 15, { align: 'center' });
    doc.setFontSize(12);
    doc.text(`Name: ${r.studentName ?? 'N/A'}`, 20, 30);
    doc.text(`Roll: ${r.rollNumber ?? 'N/A'}`, 20, 38);
    doc.text(`Exam: ${exam.name ?? 'N/A'}`, 20, 46);

    // KPIs
    doc.setFontSize(11);
    doc.text(`Score: ${exportTotal(r)}`, 20, 60);
    doc.text(`Percent: ${(exportPercent(r)).toFixed(1)}%`, 80, 60);
    doc.text(`Grade: ${r.grade ?? '-'}`, 20, 68);
    doc.text(`Rank: ${r.rank ?? '-'}`, 80, 68);
    doc.text(`Percentile: ${r.percentile ?? 0}%`, 140, 68);

    // Answer breakdown
    const stats = exportStats(r);
    doc.text(`Correct: ${stats.correct ?? 0}`, 20, 80);
    doc.text(`Wrong: ${stats.wrong ?? 0}`, 80, 80);
    doc.text(`Unanswered: ${stats.unanswered ?? 0}`, 140, 80);

    // Status banner
    if (r._pending) {
      doc.setTextColor(231, 76, 60);
      doc.text('Pending Review', 105, 90, { align: 'center' });
      doc.setTextColor(0, 0, 0);
    }

    // Zone B key grid
    doc.setFontSize(11);
    doc.text('Answer Key (Zone B)', 20, 105);
    const keyCanvas = document.createElement('canvas');
    keyCanvas.width = 300;
    keyCanvas.height = 60;
    drawKeyGrid(keyCanvas, { key, width: 10 });
    const keyImg = keyCanvas.toDataURL('image/jpeg', 0.92);
    doc.addImage(keyImg, 'JPEG', 20, 110, 170, 34);

    // Comparison chart
    const compCanvas = document.createElement('canvas');
    compCanvas.width = 200;
    compCanvas.height = 100;
    drawComparisonChart(compCanvas, {
      you: exportPercent(r),
      top: r.stats?.topPercent ?? 0,
      mean: r.stats?.meanPercent ?? 0,
      max: 100
    });
    const compImg = compCanvas.toDataURL('image/jpeg', 0.92);
    doc.addImage(compImg, 'JPEG', 20, 150, 85, 43);

    // Annotated bubble sheet (P4.3): a dedicated page showing the student's own
    // set, with his pick filled blue, the correct option ringed green and wrong
    // picks crossed red, plus the red 'obtained/total' stamp.
    const questions = annotationQuestions(r);
    if (questions.length > 0) {
      doc.addPage();
      doc.setFontSize(14);
      doc.text(`Your Bubble Sheet (Set ${r.setId || exam.setId || '01'})`, 105, 20, { align: 'center' });

      const annotationWidth = 180;
      const canvasWidth = annotationWidth * 2.83;
      const cols = Math.max(1, Math.floor((canvasWidth - 32) / 30));
      const rowCount = Math.ceil(questions.length / cols);
      const annotationCanvas = document.createElement('canvas');
      annotationCanvas.width = Math.round(canvasWidth);
      annotationCanvas.height = Math.round(Math.max(240, 54 + rowCount * 20));
      drawAnswerSheetAnnotation(annotationCanvas, {
        questions,
        totalMarks: r.maxMarks ?? exam.maxMarks ?? 0,
        studentMarks: r.total ?? r.totalScore ?? 0,
        title: '',
      });
      const annotationImg = annotationCanvas.toDataURL('image/jpeg', 0.92);
      const annotationHeight = (annotationCanvas.height / annotationCanvas.width) * annotationWidth;
      doc.addImage(annotationImg, 'JPEG', 15, 28, annotationWidth, annotationHeight);
    }

    // Branded footer (D-036 display layer only; card data unchanged).
    doc.setFontSize(9);
    doc.text(BRAND.FOOTER, 105, doc.internal.pageSize.getHeight() - 8, { align: 'center' });

    const pdfBlob = doc.output('blob');
    return new Uint8Array(await pdfBlob.arrayBuffer());
}

export async function buildPerStudentPDFs(results, exam = {}, keyOptions = {}, includePending = false) {
  const { complete, pending } = gateResults(results);
  const rows = [...complete];
  if (includePending) {
    for (const r of pending) {
      rows.push({ ...r, _pending: true });
    }
  }

  const files = {};
  const filenames = rows.map(studentCardFilename);
  if (new Set(filenames).size !== filenames.length) {
    throw new Error('Duplicate per-student card filenames; resolve the duplicate identity before exporting.');
  }
  for (const r of rows) {
    files[studentCardFilename(r)] = await buildStudentCardPDF(r, exam, keyOptions);
  }
  return zipSync(files);
}

/**
 * Compute analytics summary for chart generation.
 * @param {Array} results - Array of result records.
 * @returns {object} { means, medians, subjects, scoreBins, scoreLabels }.
 */
export function computeAnalyticsSummary(results) {
  const subjectScores = new Map();
  const allScores = [];

  for (const r of results) {
    const total = exportTotal(r);
    allScores.push(total);
    if (r.subjectTotals) {
      for (const [subject, data] of Object.entries(r.subjectTotals)) {
        if (!subjectScores.has(subject)) subjectScores.set(subject, []);
        subjectScores.get(subject).push(data.score ?? 0);
      }
    }
  }

  // Early return for empty results
  if (allScores.length === 0) {
    return { means: [], medians: [], subjects: [], bins: [], labels: [] };
  }

  const means = [];
  const medians = [];
  const subjects = [];

  for (const [subject, scores] of subjectScores) {
    subjects.push(subject);
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
    const sorted = [...scores].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    means.push(mean);
    medians.push(median);
  }

  // Score distribution bins
  const binWidth = 10;
  const maxScore = Math.max(...allScores, 1);
  const numBins = Math.ceil(maxScore / binWidth);
  const bins = new Array(numBins).fill(0);
  const labels = [];

  for (let i = 0; i < numBins; i++) {
    const low = i * binWidth;
    const high = (i + 1) * binWidth;
    labels.push(`${low}-${high}`);
  }

  for (const s of allScores) {
    const binIdx = Math.min(Math.floor(s / binWidth), numBins - 1);
    bins[binIdx]++;
  }

  return { means, medians, subjects, bins, labels };
}

export default {
  gateResults,
  buildCSV,
  buildExcel,
  buildJSON,
  buildCombinedPDF,
  buildPerStudentPDFs,
  buildStudentCardPDF,
  buildResultCardPDF,
  buildClassResultsPDF,
  computeAnalyticsSummary,
  annotationQuestions,
  dominantPick,
};
