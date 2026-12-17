// src/services/delivery-html.js
// Single-file offline HTML result card (plan/08 §8.3). Pure string builder:
// every interpolated value passes escapeHtml(); the embedded result payload is
// serialised with safeJsonEmbed() so a hostile name cannot close the script
// element. No network calls and no external references — the card renders
// offline from file://.
//
// Charts are passed in as { title, dataUrl } objects so this builder stays
// DOM-free and fully unit testable. The view draws the charts and supplies the
// data URLs; the card embeds them inline as base64 <img> sources.
//
// Convention (plan/03 §3.4): pure function, no DOM, no IndexedDB.

import { escapeHtml, safeJsonEmbed } from './escape-html.js';

/**
 * Build a single-file offline HTML result card for one student.
 * @param {object} result - A complete result record (see buildJSON shape).
 * @param {object} options - { exam: object, charts: array<{title,dataUrl}> }.
 * @returns {string} HTML document string.
 */
export function buildResultHTMLCard(result, { exam = {}, charts = [] } = {}) {
  const safe = result ?? {};
  const examName = exam.name || exam.title || '';
  const setId = safe.setId || exam.setId || '01';
  const pending = safe._pending || safe.status === 'pending-review';
  const totalMarks = (safe.maxMarks || exam.maxMarks) ?? '';
  const studentName = safe.studentName ?? 'Student';

  const metricRow = (label, value) =>
    `<tr><th class="m-label">${escapeHtml(label)}</th><td class="m-value">${escapeHtml(value)}</td></tr>`;

  const identityRows = [metricRow('Name', safe.studentName ?? 'N/A'), metricRow('Roll', safe.rollNumber ?? 'N/A')];
  if (examName) identityRows.push(metricRow('Exam', examName));
  identityRows.push(metricRow('Set', setId));
  const identity = identityRows.join('');

  const kpiRows = [
    metricRow('Score', `${safe.total ?? 0}${totalMarks ? ` / ${totalMarks}` : ''}`),
    metricRow('Percent', `${(safe.totalPercent ?? 0).toFixed(1)}%`),
    metricRow('Grade', safe.grade ?? '-'),
    metricRow('Rank', safe.rank ?? '-'),
    metricRow('Percentile', `${safe.percentile ?? 0}%`),
  ].join('');

  const breakdownRows = [
    metricRow('Correct', safe.stats?.correct ?? 0),
    metricRow('Wrong', safe.stats?.wrong ?? 0),
    metricRow('Unanswered', safe.stats?.unanswered ?? 0),
  ].join('');

  const chartSections = charts
    .filter((c) => c && typeof c.dataUrl === 'string' && c.dataUrl.length > 0)
    .map((c) =>
      `<section class="chart"><h3 class="chart-title">${escapeHtml(c.title)}</h3><img class="chart-img" src="${escapeHtml(c.dataUrl)}" alt="${escapeHtml(c.title)}"></section>`,
    )
    .join('');

  // Inert JSON block, but '<' is still rewritten so a hostile name cannot close
  // the element and inject markup/script afterwards.
  const embedded = safeJsonEmbed(result ?? {});

  const pendingBanner = pending
    ? `<div class="banner">Pending Review</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(examName)} — ${escapeHtml(studentName)}</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; padding: 24px; line-height: 1.45; background: #f4f6f8; color: #1b1b1b; }
  .card { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e2e6ea; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
  .title { text-align: center; margin: 0 0 4px; font-size: 22px; font-weight: 700; }
  .subtitle { text-align: center; margin: 0 0 20px; color: #555; font-size: 13px; }
  .banner { background: #e74c3c; color: #fff; text-align: center; padding: 10px 16px; border-radius: 8px; font-weight: 600; margin-bottom: 20px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 20px; }
  .panel { background: #fafbfc; border: 1px solid #e2e6ea; border-radius: 8px; padding: 12px 14px; }
  .panel h3 { margin: 0 0 8px; font-size: 13px; text-transform: uppercase; letter-spacing: .04em; color: #3498db; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  .m-label { width: 40%; padding: 5px 8px; text-align: left; color: #555; font-weight: 500; border-bottom: 1px solid #eef1f4; }
  .m-value { padding: 5px 8px; text-align: left; font-weight: 600; border-bottom: 1px solid #eef1f4; }
  .chart { margin-top: 20px; }
  .chart-title { font-size: 14px; font-weight: 600; color: #333; margin: 0 0 8px; }
  .chart-img { width: 100%; border: 1px solid #e2e6ea; border-radius: 8px; background: #fff; }
  footer { text-align: center; margin-top: 24px; color: #8a94a0; font-size: 11px; }
  @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; } }
</style>
</head>
<body>
  <div class="card">
    <h1 class="title">${escapeHtml(examName || 'Result Card')}</h1>
    <p class="subtitle">${escapeHtml(studentName)} · ${escapeHtml(examName)}</p>
    ${pendingBanner}
    <div class="grid">
      <div class="panel"><h3>Identity</h3><table>${identity}</table></div>
      <div class="panel"><h3>Scores</h3><table>${kpiRows}</table></div>
      <div class="panel"><h3>Breakdown</h3><table>${breakdownRows}</table></div>
    </div>
    ${chartSections}
    <footer>${escapeHtml(examName || 'EvalBee')} result card · generated offline</footer>
  </div>
  <script type="application/json" id="result-card-data">${embedded}</script>
</body>
</html>`;
}

/**
 * Map a stored/view result onto the complete-result shape the card builder
 * reads (plan/08 §8.3). A freshly scanned result carries `totalScore` /
 * `percentage` / `questionScores`, but the card expects `total` / `totalPercent`
 * / `stats.{correct,wrong,unanswered}`. This adapter bridges that gap without
 * touching IndexedDB or the DOM.
 * @param {object} result - A stored result record.
 * @returns {object} A new result with the card-ready fields populated.
 */
export function toCardResult(result) {
  if (!result || typeof result !== 'object') return result;
  const questions = Array.isArray(result.questionScores) ? result.questionScores : [];
  const derived = { correct: 0, wrong: 0, unanswered: 0 };
  for (const q of questions) {
    if (!q || typeof q !== 'object') continue;
    const outcome = q.outcome ?? q.state;
    if (!outcome) continue;
    if (outcome === 'correct' || outcome === 'partial-correct' || outcome === 'numeric-match') derived.correct++;
    else if (outcome === 'unattempted' || outcome === 'unanswered') derived.unanswered++;
    else if (outcome === 'incorrect' || outcome === 'wrong') derived.wrong++;
  }
  const stored = result.stats;
  const storedCount = stored
    ? Number(stored.correct) + Number(stored.wrong) + Number(stored.unanswered)
    : 0;
  return {
    ...result,
    total: result.total ?? result.totalScore ?? 0,
    totalPercent: result.totalPercent ?? result.percentage ?? 0,
    stats: storedCount > 0 ? stored : derived,
  };
}

export default { buildResultHTMLCard, toCardResult };
