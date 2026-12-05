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
  canvasToJpeg,
  drawAnswerSheetAnnotation,
  drawComparisonChart,
  drawKeyGrid,
} from './report_charts.js';
import { buildCsv } from '../utils/helpers.js';
import { resultIsComplete } from './results.js';
import { BRAND } from '../utils/branding.js';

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
    r.stats?.correct ?? 0,
    r.stats?.wrong ?? 0,
    r.stats?.unanswered ?? 0,
    r.total ?? 0,
    r.totalPercent ?? 0,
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
      correct: r.stats?.correct ?? 0,
      wrong: r.stats?.wrong ?? 0,
      unanswered: r.stats?.unanswered ?? 0,
      total: r.total ?? 0,
      percent: r.totalPercent ?? 0,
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
      total: r.total,
      totalPercent: r.totalPercent,
      rank: r.rank,
      percentile: r.percentile,
      grade: r.grade,
      status: r._pending ? 'pending-review' : r.status,
      stats: r.stats,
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
  const scores = complete.map((r) => r.total ?? 0);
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
    const imgData = await canvasToJpeg(chart.canvas);
    const imgProps = doc.getImagePropertiesFromBinary(imgData);
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const imgW = pageW - 20;
    const imgH = (imgProps.height / imgProps.width) * imgW;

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
function annotationQuestions(r) {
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

export async function buildPerStudentPDFs(results, exam = {}, keyOptions = {}, includePending = false) {
  const { complete, pending } = gateResults(results);
  const rows = [...complete];
  if (includePending) {
    for (const r of pending) {
      rows.push({ ...r, _pending: true });
    }
  }

  const { key = [] } = keyOptions;
  const files = {};

  for (const r of rows) {
    const doc = new jsPDF();
    const name = (r.studentName ?? 'Student').replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_');

    // Identity
    doc.setFontSize(16);
    doc.text('Result Card', 105, 15, { align: 'center' });
    doc.setFontSize(12);
    doc.text(`Name: ${r.studentName ?? 'N/A'}`, 20, 30);
    doc.text(`Roll: ${r.rollNumber ?? 'N/A'}`, 20, 38);
    doc.text(`Exam: ${exam.name ?? 'N/A'}`, 20, 46);

    // KPIs
    doc.setFontSize(11);
    doc.text(`Score: ${r.total ?? 0}`, 20, 60);
    doc.text(`Percent: ${(r.totalPercent ?? 0).toFixed(1)}%`, 80, 60);
    doc.text(`Grade: ${r.grade ?? '-'}`, 20, 68);
    doc.text(`Rank: ${r.rank ?? '-'}`, 80, 68);
    doc.text(`Percentile: ${r.percentile ?? 0}%`, 140, 68);

    // Answer breakdown
    const stats = r.stats ?? {};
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
    const keyImg = await canvasToJpeg(keyCanvas);
    doc.addImage(keyImg, 'JPEG', 20, 110, 170, 34);

    // Comparison chart
    const compCanvas = document.createElement('canvas');
    compCanvas.width = 200;
    compCanvas.height = 100;
    drawComparisonChart(compCanvas, {
      you: r.totalPercent ?? 0,
      top: r.stats?.topPercent ?? 0,
      mean: r.stats?.meanPercent ?? 0,
      max: 100
    });
    const compImg = await canvasToJpeg(compCanvas);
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
      const annotationImg = await canvasToJpeg(annotationCanvas);
      const annotationHeight = (annotationCanvas.height / annotationCanvas.width) * annotationWidth;
      doc.addImage(annotationImg, 'JPEG', 15, 28, annotationWidth, annotationHeight);
    }

    // Branded footer (D-036 display layer only; card data unchanged).
    doc.setFontSize(9);
    doc.text(BRAND.FOOTER, 105, doc.internal.pageSize.getHeight() - 8, { align: 'center' });

    const pdfBlob = doc.output('blob');
    const pdfArray = new Uint8Array(await pdfBlob.arrayBuffer());
    files[`result_${name}_${r.rollNumber ?? 'unknown'}.pdf`] = pdfArray;
  }

  const zipBuffer = zipSync(files);
  return zipBuffer;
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
    const total = r.total ?? 0;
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
  computeAnalyticsSummary,
  annotationQuestions,
  dominantPick,
};
