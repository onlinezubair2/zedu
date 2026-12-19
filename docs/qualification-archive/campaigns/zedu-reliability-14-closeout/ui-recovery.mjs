import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const ExcelJS = require('exceljs');
const OUT = 'D:/REA cloned apps/spikes/zedu-reliability-14-closeout';
const profile = path.join(OUT, 'test-results', 'profile-ui');
const port = 5198;
fs.rmSync(profile, { recursive: true, force: true });
const server = spawn('cmd.exe', ['/c', `npm run dev -- --port ${port} --strictPort`], {
  cwd: 'D:/REA cloned apps/evalBee v2', stdio: 'ignore', windowsHide: true,
});
let ctx;
const report = { status: 'running', screenshots: [], exports: {}, steps: [] };
try {
  let ready = false;
  for (let i = 0; i < 80; i += 1) {
    try { const r = await fetch(`http://localhost:${port}/`); if (r.ok) { ready = true; break; } } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) throw new Error('vite dev server did not start');
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  let page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });

  await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    await app.records.putClass({ id: 'ui-c1', name: 'UI Class 9-A', createdAt: 1 });
    await app.records.putStudent({ id: 'ui-s1', classId: 'ui-c1', name: 'Alice UI', rollNumber: '000801' });
    await app.records.putStudent({ id: 'ui-s2', classId: 'ui-c1', name: 'عائشة UI', rollNumber: '000802' });
    await app.records.putEnrolment({ id: 'ui-e1', studentId: 'ui-s1', classId: 'ui-c1', status: 'enrolled' });
    await app.records.putEnrolment({ id: 'ui-e2', studentId: 'ui-s2', classId: 'ui-c1', status: 'enrolled' });
    await app.store.createExam({ id: 'ui-exam', name: 'UI Reliability Exam', classId: 'ui-c1', maxMarks: 100, createdAt: 1 });
    await app.store.createExam({ id: 'ui-locked', name: 'UI Locked Exam', classId: 'ui-c1', maxMarks: 100, locked: true, lockedAt: 2 });
    const base = { examId: 'ui-exam', setId: '01', createdAt: 1, maxMarks: 100, reads: [], metadata: null, metadataCorrections: [] };
    await app.store.createResult({ ...base, id: 'ui-r1', rollNumber: '000801', studentId: 'ui-s1', studentName: 'Alice UI', sheetId: 'ui-sheet1', totalScore: 80, percentage: 80, grade: 'A', rank: 1, percentile: 90, status: 'complete', attachment: 'pending', questionScores: [{ questionId: 1, marks: 80, max: 100, outcome: 'correct' }], reviewItems: [], reviewHistory: [], identitySnapshot: { className: 'UI Class 9-A', studentName: 'Alice UI', rollNumber: '000801' } });
    await app.store.createResult({ ...base, id: 'ui-r2', rollNumber: '000802', studentId: 'ui-s2', studentName: 'عائشة UI', sheetId: 'ui-sheet2', totalScore: 70, percentage: 70, grade: 'B', rank: 2, percentile: 75, status: 'pending-review', attachment: 'pending', questionScores: [{ questionId: 1, marks: 70, max: 100, outcome: 'incorrect' }], reviewItems: [{ id: 'ui-ri2', questionId: 1, option: 'B', reason: 'ambiguous', state: 'open' }], reviewHistory: [] });
    await app.store.createResult({ ...base, id: 'ui-r3', examId: 'ui-locked', rollNumber: '000803', studentId: 'ui-s1', studentName: 'Locked Pending', sheetId: 'ui-sheet3', totalScore: 60, percentage: 60, grade: 'B', rank: 1, percentile: 50, status: 'complete', attachment: 'pending', questionScores: [{ questionId: 1, marks: 60, max: 100, outcome: 'incorrect' }], reviewItems: [], reviewHistory: [] });
  });
  report.steps.push({ step: 'seed', status: 'pass' });

  async function snap(name) {
    const file = path.join(OUT, 'screenshots', `${name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    report.screenshots.push(path.relative(OUT, file).replaceAll('\\', '/'));
  }

  await page.goto(`http://localhost:${port}/register/classes`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const classesText = await page.locator('body').innerText();
  await snap('classes');
  report.steps.push({ step: 'classes-ui', status: classesText.includes('UI Class 9-A') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/register/class?classId=ui-c1`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const classText = await page.locator('body').innerText();
  await snap('class-detail');
  report.steps.push({ step: 'students-ui', status: classText.includes('Alice UI') && classText.includes('عائشة UI') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/exams/detail?id=ui-exam`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const examText = await page.locator('body').innerText();
  await snap('exam-detail');
  report.steps.push({ step: 'exam-ui', status: examText.includes('UI Reliability Exam') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/results?examId=ui-exam`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const resultsText = await page.locator('body').innerText();
  await snap('results');
  report.steps.push({ step: 'results-ui', status: resultsText.includes('Alice UI') && resultsText.includes('عائشة UI') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/results/detail?id=ui-r1&examId=ui-exam`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const detailText = await page.locator('body').innerText();
  await snap('result-detail');
  report.steps.push({ step: 'result-detail-ui', status: detailText.includes('Alice UI') && detailText.includes('80') && detailText.includes('A') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/scan/review?resultId=ui-r2&examId=ui-exam`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const beforeReview = await page.evaluate(async () => (await window.__evalBeeApp.store.getResult('ui-r2')).reviewHistory.length);
  await page.getByRole('button', { name: 'Apply correction' }).click();
  await page.waitForTimeout(500);
  const reviewState = await page.evaluate(async () => {
    const r = await window.__evalBeeApp.store.getResult('ui-r2');
    return { history: r.reviewHistory.length, status: r.status, state: r.reviewItems[0]?.state };
  });
  await snap('review-after');
  report.steps.push({ step: 'review-correction-ui', status: beforeReview === 0 && reviewState.history === 1 && reviewState.state === 'resolved' ? 'pass' : 'fail', reviewState });

  await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    await app.store.lockExam('ui-exam');
    const r1 = await app.store.getResult('ui-r1');
    r1.attachment = 'pending';
    await app.store.updateResult(r1, { allowLocked: true });
    await app.reconcileResultAttachments();
  });
  const lockState = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    return { locked: (await app.store.getAllExams()).find((e) => e.id === 'ui-exam')?.locked,
      attachment: (await app.store.getResult('ui-r1')).attachment,
      history: (await app.store.getResult('ui-r2')).reviewHistory.length };
  });
  report.steps.push({ step: 'locked-reconcile', status: lockState.locked === true && lockState.attachment === 'done' && lockState.history === 1 ? 'pass' : 'fail', lockState });

  const downloads = {};
  await page.goto(`http://localhost:${port}/results?examId=ui-exam`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  for (const [id, label] of [['export-results-excel', 'xlsx'], ['export-results-json', 'json']]) {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click(`#${id}`)]);
    const file = path.join(OUT, 'test-results', `ui-${label}.${label}`);
    await dl.saveAs(file);
    downloads[label] = file;
  }
  const csvButton = page.locator('button').filter({ hasText: /CSV/i }).first();
  if (await csvButton.count()) {
    const [dl] = await Promise.all([page.waitForEvent('download'), csvButton.click()]);
    const file = path.join(OUT, 'test-results', 'ui-results.csv');
    await dl.saveAs(file);
    downloads.csv = file;
  }
  const json = JSON.parse(fs.readFileSync(downloads.json, 'utf8'));
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(fs.readFileSync(downloads.xlsx));
  const ws = wb.getWorksheet('Results');
  report.exports = {
    jsonRows: json.results?.length,
    jsonHasComplete: json.results?.some((r) => r.rollNumber === '000801'),
    xlsxRows: ws?.rowCount,
    csv: downloads.csv ? fs.readFileSync(downloads.csv, 'utf8').includes('000801') : false,
  };
  report.steps.push({ step: 'exports-ui', status: report.exports.jsonHasComplete && report.exports.xlsxRows >= 2 && (downloads.csv ? report.exports.csv : true) ? 'pass' : 'fail', ...report.exports });

  await page.goto(`http://localhost:${port}/results/print?examId=ui-exam`, { waitUntil: 'networkidle' });
  await page.waitForSelector('table');
  const pdf = await page.pdf({ format: 'A4', printBackground: true });
  fs.writeFileSync(path.join(OUT, 'test-results', 'ui-class.pdf'), Buffer.from(pdf));
  await page.goto(`http://localhost:${port}/results/print?examId=ui-exam&id=ui-r2`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.student');
  const card = await page.pdf({ format: 'A4', printBackground: true });
  fs.writeFileSync(path.join(OUT, 'test-results', 'ui-card.pdf'), Buffer.from(card));
  report.steps.push({ step: 'pdf-smoke', status: pdf.length > 1000 && card.length > 1000 ? 'pass' : 'fail', classBytes: pdf.length, cardBytes: card.length });

  await ctx.close();
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1400, height: 1000 } });
  page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/results?examId=ui-exam`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const afterRestartText = await page.locator('body').innerText();
  const restartState = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const r2 = await app.store.getResult('ui-r2');
    const r3 = await app.store.getResult('ui-r3');
    return { history: r2.reviewHistory.length, status: r2.status,
      locked: (await app.store.getAllExams()).find((e) => e.id === 'ui-exam')?.locked,
      lockedAttachment: r3.attachment, count: (await app.store.getAllResults('ui-exam')).length };
  });
  await snap('after-restart');
  report.steps.push({ step: 'restart-ui', status: afterRestartText.includes('Alice UI') && restartState.history === 1 && restartState.status === 'complete' && restartState.locked && restartState.lockedAttachment === 'done' ? 'pass' : 'fail', restartState });

  report.status = report.steps.some((s) => s.status === 'fail') ? 'fail' : 'pass';
} catch (error) {
  report.status = 'fail';
  report.error = error.message;
} finally {
  try { await ctx?.close(); } catch {}
  server.kill();
  fs.rmSync(profile, { recursive: true, force: true });
  fs.writeFileSync(path.join(OUT, 'test-results', 'ui-recovery.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
