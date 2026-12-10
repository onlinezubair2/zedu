// P4.5 connected-stage UI validation.
//
// Fresh isolated Chromium context with a dedicated five-student synthetic class:
//   save answer key -> Quick Scan five original fixture PDFs -> promote to
//   native exam -> native results -> P4.4 SIS CSV.
//
// It deliberately does NOT claim the absent exam-bound per-student pack, batch
// PDF, or delivery workflow.
//
// Usage: node scripts/verify-p45-institutional-ui.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { parseCsv } from '../src/utils/helpers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = 8831;
const outDir = path.join(process.env.TEMP || root, 'opencode', 'p45-institutional-ui');
fs.mkdirSync(outDir, { recursive: true });

const pack = path.join(root, 'Worked exam files', '50 MCQs test pack');
const classId = 'P45-E2E-DEMO';
const className = 'P4.5 E2E DEMO — DO NOT USE FOR REAL RESULTS';

const students = [
  { id: '068579', roll: '068579', name: 'P4.5 Demo 01', classId },
  { id: '092361', roll: '092361', name: 'P4.5 Demo 02', classId },
  { id: '063191', roll: '063191', name: 'P4.5 Demo 03', classId },
  { id: '030005', roll: '030005', name: 'P4.5 Demo 04', classId },
  { id: '015992', roll: '015992', name: 'P4.5 Demo 05', classId },
];

// Questions 1-5 from the worked-exam key produce a deterministic 5,4,3,3,0
// score set on the five selected source PDFs.
const keyRows = [
  { set: '01', q: 1, answer: 'B', testId: '001' },
  { set: '01', q: 2, answer: 'D', testId: '001' },
  { set: '01', q: 3, answer: 'A', testId: '001' },
  { set: '01', q: 4, answer: 'C', testId: '001' },
  { set: '01', q: 5, answer: 'B', testId: '001' },
];

const pdfFiles = [
  'Student_02_68579.pdf',
  'Student_01_92361.pdf',
  'Student_10_63191.pdf',
  'Student_11_30005.pdf',
  'Student_12_15992.pdf',
].map((name) => path.join(pack, 'pdf', name));

const expected = [
  { roll: '068579', decodedRoll: '68579', name: 'P4.5 Demo 01', score: 5, percent: 100 },
  { roll: '092361', decodedRoll: '92361', name: 'P4.5 Demo 02', score: 4, percent: 80 },
  { roll: '063191', decodedRoll: '63191', name: 'P4.5 Demo 03', score: 3, percent: 60 },
  { roll: '030005', decodedRoll: '30005', name: 'P4.5 Demo 04', score: 3, percent: 60 },
  { roll: '015992', decodedRoll: '15992', name: 'P4.5 Demo 05', score: 0, percent: 0 },
];

const keyFile = path.join(outDir, 'p45-e2e-key.csv');
fs.writeFileSync(
  keyFile,
  ['set,QNo,answer,testId', ...keyRows.map((row) => `${row.set},${row.q},${row.answer},${row.testId}`)].join('\r\n'),
  'utf8',
);

function waitForServer(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try {
        const response = await fetch(url);
        if (response.ok) return resolve();
      } catch { /* not up yet */ }
      if (Date.now() - start > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

function check(label, condition) {
  if (!condition) throw new Error(`FAIL: ${label}`);
  console.log(`PASS ${label}`);
}

async function main() {
  for (const file of [...pdfFiles]) {
    if (!fs.existsSync(file)) throw new Error(`Missing fixture: ${file}`);
  }

  const vite = spawn(
    process.execPath,
    [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'],
    { cwd: root, stdio: 'ignore' },
  );
  let browser;
  try {
    await waitForServer(`http://localhost:${PORT}/`);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      acceptDownloads: true,
    });
    page.on('dialog', (dialog) => dialog.accept());
    const base = `http://localhost:${PORT}`;

    await page.goto(`${base}/`, { waitUntil: 'networkidle' });
    await page.evaluate(async ({ classId, className, students }) => {
      const { openEvalBeeRecords } = await import('/src/db/evalbee-records.js');
      const records = await openEvalBeeRecords();
      await records.putClass({ id: classId, name: className });
      for (const student of students) await records.putStudent(student);
      await records.close();
    }, { classId, className, students });
    check('synthetic five-student roster seeded in isolated context', true);

    // Stage 1: save answer key.
    await page.goto(`${base}/quick-scan`, { waitUntil: 'networkidle' });
    await page.locator('#quick-key-file').setInputFiles(keyFile);
    await page.getByText(/Answer key validated/).waitFor({ timeout: 30000 });
    await page.getByRole('button', { name: 'Save to Library' }).click();
    await page.getByText('Answer key ready').waitFor({ timeout: 30000 });
    check('answer key saved and reopened in library', (await page.locator('#key-library .key-item').count()) > 0);

    // Stage 4: Quick Scan five original fixture sheets.
    await page.locator('#quick-scan-file').setInputFiles(pdfFiles);
    await page.getByText(/Scan complete: 5 succeeded, 0 failed/).waitFor({ timeout: 180000 });
    const summaryRows = page.locator('#quick-summary tbody tr');
    check('five sheets graded', (await summaryRows.count()) === 5);
    const summaryText = await page.locator('#quick-summary').textContent();
    for (const item of expected) {
      check(`summary contains roll ${item.decodedRoll}`, summaryText.includes(item.decodedRoll));
    }
    const scanStatus = await page.locator('#quick-scan-status').textContent();
    check('clean fixture has no review warning', !/sheet\(s\) need review/.test(scanStatus));

    // Stage 6: promote to native exam.
    await page.locator('#quick-promote-name').fill('P4.5 UI E2E Exam');
    await page.waitForFunction((value) => Boolean(
      document.querySelector(`#quick-promote-class option[value="${value}"]`),
    ), classId, { timeout: 30000 });
    await page.locator('#quick-promote-class').selectOption(classId);
    await page.locator('#quick-promote-btn').click();
    await page.getByText(/Exam created with 5 result\(s\)\./).waitFor({ timeout: 60000 });
    const href = await page.locator('#quick-promote-status a').getAttribute('href');
    check('promoted exam link present', Boolean(href));
    const examId = new URL(href, base).searchParams.get('examId');
    check('promoted exam id exposed', Boolean(examId));
    check('promotion action disabled after completion', await page.locator('#quick-promote-btn').isDisabled());

    const persisted = await page.evaluate(async ({ examId }) => {
      const { openEvalBeeClone } = await import('/src/db/evalbee-clone.js');
      const { openEvalBeeRecords } = await import('/src/db/evalbee-records.js');
      const store = await openEvalBeeClone();
      const records = await openEvalBeeRecords();
      const exam = await store.getAllExams().then((exams) => exams.find((row) => row.id === examId));
      const results = await store.getAllResults(examId);
      const links = await records.getLinks();
      await store.close();
      await records.close();
      return { exam, results, links };
    }, { examId });

    check('exam persisted as complete', persisted.exam?.quickScanPromotionStatus === 'complete');
    check('five persisted results', persisted.results.length === 5);
    check('all five attachments done', persisted.results.every((row) => row.attachment === 'done'));
    const examLinks = persisted.links.filter((link) => persisted.results.some((row) => row.id === link.cloneId));
    check('five valid student links', examLinks.length === 5);
    check('no undefined link clone ids', examLinks.every((link) => typeof link.cloneId === 'string' && link.cloneId.length > 0));
    check('no undefined link targets', examLinks.every((link) => typeof link.targetId === 'string' && link.targetId.length > 0));
    check('links target the expected students', examLinks.every((link) => students.some((student) => student.id === link.targetId)));

    // Stage 7: native results.
    await page.locator('#quick-promote-status a').click();
    await page.locator('.result-row').first().waitFor({ timeout: 60000 });
    check('native results has five rows', (await page.locator('.result-row').count()) === 5);
    const resultsText = await page.locator('body').textContent();
    for (const item of expected) {
      check(`native results contains roll ${item.roll}`, resultsText.includes(item.roll));
      check(`native results contains score ${item.score}/5`, resultsText.includes(`${item.score}/5`));
    }

    // Stage 8: P4.4 SIS CSV.
    await page.waitForFunction(() => {
      const button = document.querySelector('#export-sis');
      return button && !button.disabled;
    }, { timeout: 30000 });
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('#export-sis').click(),
    ]);
    const sisPath = path.join(outDir, 'p45-institutional-sis.csv');
    await download.saveAs(sisPath);
    const rows = parseCsv(fs.readFileSync(sisPath, 'utf8'));
    check('SIS header exact', JSON.stringify(rows[0]) === JSON.stringify([
      'roster_id', 'student_name', 'assessment_id', 'score', 'percent', 'submitted_at',
    ]));
    check('SIS five data rows', rows.length === 6);
    check('SIS six columns', rows.slice(1).every((row) => row.length === 6));

    const byRoll = new Map(rows.slice(1).map((row) => [row[0], row]));
    for (const item of expected) {
      const row = byRoll.get(item.roll);
      check(`SIS row for ${item.roll}`, Boolean(row));
      check(`SIS name for ${item.roll}`, row?.[1] === item.name);
      check(`SIS assessment id for ${item.roll}`, row?.[2] === `${examId}-setA`);
      check(`SIS score for ${item.roll}`, Number(row?.[3]) === item.score);
      check(`SIS percent for ${item.roll}`, Number(row?.[4]) === item.percent);
      check(`SIS date for ${item.roll}`, /^\d{4}-\d{2}-\d{2}$/.test(row?.[5] || ''));
    }

    // Cleanup only the synthetic class/students in this isolated context.
    await page.evaluate(async ({ classId, students }) => {
      const { openEvalBeeRecords } = await import('/src/db/evalbee-records.js');
      const records = await openEvalBeeRecords();
      for (const student of students) await records.delete('students', student.id);
      await records.delete('classes', classId);
      await records.close();
    }, { classId, students });
    check('synthetic five-student roster removed', true);

    console.log('\nP4.5 connected-stage UI validation passed.');
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
