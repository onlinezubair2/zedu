// src/services/report_charts.js
// Chart generation for P1.6 reports. Produces Canvas2D images suitable for
// embedding into jsPDF or returning as JPEG blobs.
//
// Convention: pure functions that draw on an existing canvas; no side effects.

const BAR_WIDTH_RATIO = 0.6;
const BAR_GAP_RATIO = 0.4;
const HISTOGRAM_BAR_WIDTH_RATIO = 0.85;
const HISTOGRAM_GAP_RATIO = 0.15;
const Y_AXIS_TICK_COUNT = 4;
const Y_AXIS_LABEL_OFFSET = 5;
const LEGEND_SWATCH_SIZE = 12;
const BAR_CORNER_RADIUS = 6;
const DEFAULT_JPEG_QUALITY = 0.92;

/**
 * Draw a score bar chart with mean and median lines.
 * @param {HTMLCanvasElement} canvas - Target canvas.
 * @param {object} data - { means: [mean by subject], medians: [median by subject], subjects: string[] }.
 */
export function drawScoreBarChart(canvas, data) {
  const ctx = canvas.getContext('2d');
  const { means = [], medians = [], subjects = [] } = data;
  const w = canvas.width;
  const h = canvas.height;
  const padding = { top: 40, right: 20, bottom: 60, left: 60 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const maxVal = Math.max(...means, ...medians, 1);
  const barWidth = chartW / subjects.length * BAR_WIDTH_RATIO;
  const gap = chartW / subjects.length * BAR_GAP_RATIO;

  // Y axis
  ctx.strokeStyle = '#cccccc';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, padding.top + chartH);
  ctx.lineTo(padding.left + chartW, padding.top + chartH);
  ctx.stroke();

  // Y axis labels
  ctx.fillStyle = '#666666';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= Y_AXIS_TICK_COUNT; i++) {
    const y = padding.top + chartH - (chartH * i / Y_AXIS_TICK_COUNT);
    const val = (maxVal * i / Y_AXIS_TICK_COUNT).toFixed(1);
    ctx.fillText(val, padding.left - Y_AXIS_LABEL_OFFSET, y + Y_AXIS_LABEL_OFFSET);
    ctx.strokeStyle = '#eeeeee';
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartW, y);
    ctx.stroke();
  }

  // Bars and mean/median lines
  ctx.strokeStyle = '#e74c3c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < subjects.length; i++) {
    const x = padding.left + (chartW / subjects.length) * i + gap / 2;
    const meanH = (means[i] / maxVal) * chartH;
    const y = padding.top + chartH - meanH;
    if (i === 0) ctx.moveTo(x + barWidth / 2, y);
    else ctx.lineTo(x + barWidth / 2, y);
  }
  ctx.stroke();

  ctx.strokeStyle = '#3498db';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < subjects.length; i++) {
    const x = padding.left + (chartW / subjects.length) * i + gap / 2 + barWidth;
    const medH = (medians[i] / maxVal) * chartH;
    const y = padding.top + chartH - medH;
    if (i === 0) ctx.moveTo(x + barWidth / 2, y);
    else ctx.lineTo(x + barWidth / 2, y);
  }
  ctx.stroke();

  // Bars
  ctx.fillStyle = '#3498db';
  for (let i = 0; i < subjects.length; i++) {
    const x = padding.left + (chartW / subjects.length) * i;
    const hBar = (means[i] / maxVal) * chartH;
    ctx.fillRect(x, padding.top + chartH - hBar, barWidth, hBar);
  }

  // X axis labels
  ctx.fillStyle = '#333333';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.save();
  for (let i = 0; i < subjects.length; i++) {
    const x = padding.left + (chartW / subjects.length) * i + chartW / subjects.length / 2;
    ctx.save();
    ctx.translate(x, padding.top + chartH + 10);
    ctx.rotate(-Math.PI / 6);
    ctx.fillText(subjects[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Legend
  ctx.fillStyle = '#3498db';
  ctx.fillRect(padding.left + 10, 10, LEGEND_SWATCH_SIZE, LEGEND_SWATCH_SIZE);
  ctx.fillStyle = '#333333';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Mean', padding.left + LEGEND_SWATCH_SIZE + 2, 21);
  ctx.fillStyle = '#e74c3c';
  ctx.fillRect(padding.left + LEGEND_SWATCH_SIZE + 70, 10, LEGEND_SWATCH_SIZE, LEGEND_SWATCH_SIZE);
  ctx.fillStyle = '#333333';
  ctx.fillText('Median', padding.left + LEGEND_SWATCH_SIZE + 86, 21);
}

/**
 * Draw a You/Top/Mean comparison bar chart with rounded tops.
 * @param {HTMLCanvasElement} canvas - Target canvas.
 * @param {object} data - { you: number, top: number, mean: number, max: number }.
 */
export function drawComparisonChart(canvas, data) {
  const ctx = canvas.getContext('2d');
  const { you = 0, top = 0, mean = 0, max = 1 } = data;
  const w = canvas.width;
  const h = canvas.height;
  const padding = { top: 30, right: 20, bottom: 40, left: 20 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const bars = [
    { label: 'You', value: you, color: '#3498db' },
    { label: 'Top', value: top, color: '#2ecc71' },
    { label: 'Mean', value: mean, color: '#95a5a6' }
  ];

  const barWidth = chartW / bars.length * 0.6;
  const gap = chartW / bars.length * 0.4;

  // Y axis
  ctx.strokeStyle = '#cccccc';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, padding.top + chartH);
  ctx.lineTo(padding.left + chartW, padding.top + chartH);
  ctx.stroke();

  // Y axis labels
  ctx.fillStyle = '#666666';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= Y_AXIS_TICK_COUNT; i++) {
    const y = padding.top + chartH - (chartH * i / Y_AXIS_TICK_COUNT);
    const val = (max * i / Y_AXIS_TICK_COUNT).toFixed(0);
    ctx.fillText(val, padding.left - Y_AXIS_LABEL_OFFSET, y + Y_AXIS_LABEL_OFFSET);
    ctx.strokeStyle = '#eeeeee';
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartW, y);
    ctx.stroke();
  }

  // Bars with rounded tops
  for (let i = 0; i < bars.length; i++) {
    const x = padding.left + (chartW / bars.length) * i + gap / 2;
    const barH = Math.min((bars[i].value / max) * chartH, chartH);
    const radius = Math.min(barWidth / 2, BAR_CORNER_RADIUS);

    ctx.fillStyle = bars[i].color;
    ctx.beginPath();
    ctx.moveTo(x, padding.top + chartH);
    ctx.lineTo(x, padding.top + chartH - barH + radius);
    ctx.quadraticCurveTo(x, padding.top + chartH - barH, x + radius, padding.top + chartH - barH);
    ctx.lineTo(x + barWidth - radius, padding.top + chartH - barH);
    ctx.quadraticCurveTo(x + barWidth, padding.top + chartH - barH, x + barWidth, padding.top + chartH - barH + radius);
    ctx.lineTo(x + barWidth, padding.top + chartH);
    ctx.closePath();
    ctx.fill();

    // Label
    ctx.fillStyle = '#333333';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bars[i].label, x + barWidth / 2, padding.top + chartH + 20);
    ctx.fillText(bars[i].value.toFixed(1) + '%', x + barWidth / 2, padding.top + chartH - barH - 5);
  }
}

/**
 * Draw a score distribution histogram.
 * @param {HTMLCanvasElement} canvas - Target canvas.
 * @param {object} data - { bins: number[], labels: string[] }.
 */
export function drawHistogram(canvas, data) {
  const ctx = canvas.getContext('2d');
  const { bins = [], labels = [] } = data;
  const w = canvas.width;
  const h = canvas.height;
  const padding = { top: 30, right: 20, bottom: 50, left: 50 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const maxBin = Math.max(...bins, 1);
  const barWidth = chartW / bins.length * HISTOGRAM_BAR_WIDTH_RATIO;
  const gap = chartW / bins.length * HISTOGRAM_GAP_RATIO;

  // Y axis
  ctx.strokeStyle = '#cccccc';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, padding.top + chartH);
  ctx.lineTo(padding.left + chartW, padding.top + chartH);
  ctx.stroke();

  // Y axis labels
  ctx.fillStyle = '#666666';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= Y_AXIS_TICK_COUNT; i++) {
    const y = padding.top + chartH - (chartH * i / Y_AXIS_TICK_COUNT);
    const val = Math.round(maxBin * i / Y_AXIS_TICK_COUNT);
    ctx.fillText(val, padding.left - Y_AXIS_LABEL_OFFSET, y + Y_AXIS_LABEL_OFFSET);
    ctx.strokeStyle = '#eeeeee';
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartW, y);
    ctx.stroke();
  }

  // Bars
  ctx.fillStyle = '#3498db';
  for (let i = 0; i < bins.length; i++) {
    const x = padding.left + (chartW / bins.length) * i + gap / 2;
    const barH = (bins[i] / maxBin) * chartH;
    ctx.fillRect(x, padding.top + chartH - barH, barWidth, barH);
  }

  // X axis labels
  ctx.fillStyle = '#333333';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < labels.length; i++) {
    const x = padding.left + (chartW / bins.length) * i + chartW / bins.length / 2;
    ctx.fillText(labels[i], x, padding.top + chartH + 15);
  }

  // Title
  ctx.fillStyle = '#333333';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Score Distribution', w / 2, 18);
}

/**
 * Draw a Zone B answer-key grid.
 * @param {HTMLCanvasElement} canvas - Target canvas.
 * @param {object} data - { key: string[], width: number }.
 */
export function drawKeyGrid(canvas, data) {
  const ctx = canvas.getContext('2d');
  const { key = [], width = 10 } = data;
  const w = canvas.width;
  const h = canvas.height;
  const padding = { top: 30, right: 20, bottom: 20, left: 20 };
  const cellW = (w - padding.left - padding.right) / width;
  const cellH = 20;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Title
  ctx.fillStyle = '#333333';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Zone B Answer Key', w / 2, 18);

  // Grid
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < key.length; i++) {
    const col = i % width;
    const row = Math.floor(i / width);
    const x = padding.left + col * cellW + cellW / 2;
    const y = padding.top + row * cellH + cellH / 2;

    ctx.fillStyle = '#3498db';
    ctx.fillRect(padding.left + col * cellW, padding.top + row * cellH, cellW, cellH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(i + 1) + ': ' + (key[i] || '-'), x, y);
  }
}

/**
 * Draw a student's annotated answer sheet. Each question is a cell showing its
 * option bubbles: the student's own pick is filled blue, the correct option is
 * ringed green, wrong picks are crossed red, unanswered questions leave the key
 * bubble hollow. A red-bordered stamp states obtained/total marks.
 *
 * @param {HTMLCanvasElement} canvas - Target canvas.
 * @param {object} data - { questions, optionLabels, totalMarks, studentMarks, title }.
 *   questions: [{ qId, option (nullable), key, outcome, max }].
 *   outcome: 'correct' | 'partial-correct' | 'numeric-match' | 'incorrect' |
 *            'unattempted' | 'invalid' | 'subjective'.
 */
export function drawAnswerSheetAnnotation(canvas, data) {
  const ctx = canvas.getContext('2d');
  const {
    questions = [],
    totalMarks = 0,
    studentMarks = 0,
    title = 'Your Bubble Sheet'
  } = data;
  const w = canvas.width;
  const h = canvas.height;
  const padding = { top: 28, right: 16, bottom: 16, left: 16 };

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Title
  ctx.fillStyle = '#333333';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, padding.left, 18);

  // Red-bordered stamp: obtained / total.
  const stampW = 62;
  const stampH = 36;
  const stampX = w - padding.right - stampW;
  const stampY = 4;
  ctx.save();
  ctx.strokeStyle = '#e74c3c';
  ctx.lineWidth = 2;
  roundRect(ctx, stampX, stampY, stampW, stampH, 4);
  ctx.stroke();
  ctx.fillStyle = '#e74c3c';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${studentMarks}/${totalMarks}`, stampX + stampW / 2, stampY + 17);
  ctx.font = '8px sans-serif';
  ctx.fillText('obtained / total', stampX + stampW / 2, stampY + 29);
  ctx.restore();

  const labels = deriveLabels(questions);
  if (questions.length === 0 || labels.length === 0) return;

  // Grid geometry: a compact block of question cells, each with a number and
  // one bubble per option label.
  const chartW = w - padding.left - padding.right;
  const cellW = 30;
  const cellH = 20;
  const bubbleR = 5;
  const bubblePitch = 9;
  const cols = Math.max(1, Math.floor(chartW / cellW));
  const gridX = padding.left;
  const gridY = padding.top + 26;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const isCorrect = (o) => o === 'correct' || o === 'partial-correct' || o === 'numeric-match';
  const isWrong = (o) => o === 'incorrect' || o === 'invalid' || o === 'subjective';

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = gridX + col * cellW + cellW / 2;
    const cy = gridY + row * cellH;

    // Question number.
    ctx.fillStyle = '#555555';
    ctx.font = '9px monospace';
    ctx.fillText(String(q.qId ?? (i + 1)), cx - 8, cy + cellH / 2);

    // Bubbles for each option label, to the right of the number.
    ctx.lineWidth = 1;
    for (let b = 0; b < labels.length; b++) {
      const label = labels[b];
      const bx = cx + 7 + b * bubblePitch;
      const by = cy + cellH / 2;
      const isPick = q.option === label;
      const isKey = String(q.key ?? '') === label;

      ctx.beginPath();
      ctx.arc(bx, by, bubbleR, 0, Math.PI * 2);
      if (isPick && isKey) {
        // Correct pick: solid green.
        ctx.fillStyle = '#2ecc71';
        ctx.fill();
      } else if (isPick) {
        // Wrong pick: solid blue.
        ctx.fillStyle = '#3498db';
        ctx.fill();
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (isKey) {
        // Key bubble the student did not (correctly) pick: hollow green ring.
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Outcome glyph in the cell corner: green check or red cross.
    ctx.font = 'bold 10px sans-serif';
    if (isCorrect(q.outcome)) {
      ctx.fillStyle = '#2ecc71';
      ctx.fillText('\u2713', cx + 7, cy + 4);
    } else if (isWrong(q.outcome)) {
      ctx.fillStyle = '#e74c3c';
      ctx.fillText('\u2717', cx + 7, cy + 4);
    }
  }
}

/**
 * Convert canvas to JPEG blob.
 * @param {HTMLCanvasElement} canvas - Target canvas.
 * @param {number} quality - JPEG quality 0-1.
 * @returns {Promise<Blob>} JPEG blob.
 */
export async function canvasToJpeg(canvas, quality = DEFAULT_JPEG_QUALITY) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('canvasToJpeg failed'));
    }, 'image/jpeg', quality);
  });
}

/**
 * Build a combined PDF data URL from charts and summary table.
 * @param {HTMLCanvasElement[]} charts - Array of canvas elements.
 * @param {object} summary - { title, rows: [{ label, value }] }.
 * @returns {string} HTML string for rendering.
 */
export function buildReportHTML(charts, summary) {
  const { title = 'Report', rows = [] } = summary;
  let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:sans-serif;margin:20px;">`;
  html += `<h2>${title}</h2>`;
  html += `<table border="1" cellpadding="5" cellspacing="0"><tr><th>Metric</th><th>Value</th></tr>`;
  for (const row of rows) {
    html += `<tr><td>${row.label}</td><td>${row.value}</td></tr>`;
  }
  html += `</table>`;
  html += `<h3>Charts</h3>`;
  html += `<div style="display:flex;flex-wrap:wrap;gap:20px;">`;
  for (const chart of charts) {
    html += `<div><img src="${chart.toDataURL('image/jpeg', DEFAULT_JPEG_QUALITY)}" style="border:1px solid #ccc;"></div>`;
  }
  html += `</div></body></html>`;
  return html;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The set of option letters to render, derived from every key and pick so the
// annotation matches the exam's real option width.
function deriveLabels(questions) {
  const seen = new Set();
  for (const q of questions) {
    for (const ch of String(q.key ?? '').toUpperCase()) {
      if (/^[A-Z0-9]$/.test(ch)) seen.add(ch);
    }
    const opt = String(q.option ?? '').toUpperCase();
    if (/^[A-Z0-9]$/.test(opt)) seen.add(opt);
  }
  const sorted = [...seen].sort();
  return sorted.length > 0 ? sorted : ['A', 'B', 'C', 'D'];
}

export default {
  drawScoreBarChart,
  drawComparisonChart,
  drawHistogram,
  drawKeyGrid,
  drawAnswerSheetAnnotation,
  canvasToJpeg,
  buildReportHTML,
};
