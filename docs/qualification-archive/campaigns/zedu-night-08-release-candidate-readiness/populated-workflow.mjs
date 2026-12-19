import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const ExcelJS = require('exceljs');
const REPO = 'D:/REA cloned apps/evalBee v2';
const OUT = 'D:/REA cloned apps/spikes/zedu-night-08-release-candidate-readiness';
const dist = path.join(REPO, 'dist');
const port = 8824;

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const file = path.join(dist, url === '/' ? 'index.html' : url);
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(fs.readFileSync(path.join(dist, 'index.html')));
      return;
    }
    res.writeHead(200, { 'Content-Type': file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html' });
    res.end(data);
  });
});
await new Promise((resolve) => server.listen(port, resolve));

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('PAGE ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
page.on('dialog', (d) => d.accept());

const nav = async (route) => {
  await page.goto(`http://localhost:${port}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
};
const shot = async (name) => page.screenshot({ path: path.join(OUT, 'evidence', name + '.png'), fullPage: true });
const studentRows = (classNumber) => Array.from({ length: 10 }, (_, i) => ({
  roll: String(classNumber * 100 + i + 1).padStart(6, '0'),
  first: ['Ayesha', 'José', 'Li', 'Muhammad', 'Fatima', 'Siobhán', 'Sara', 'Ahmed', 'Zara', 'Hassan'][i],
  last: ['Khan', 'Álvarez', 'Wei', 'Ali', 'Malik', "O'Brien", 'Iqbal', 'Raza', 'Siddiqui', 'Bhatti'][i],
}));

await nav('/register/classes');
const addClass = async (name, semester, section) => {
  await page.getByRole('button', { name: 'Add class' }).first().click();
  const form = page.locator('form.register__form');
  const inputs = form.locator('input');
  await inputs.nth(0).fill(name);
  await inputs.nth(1).fill(String(semester));
  await inputs.nth(2).fill(section);
  await form.locator('button').click();
  await page.waitForTimeout(500);
};
await addClass('Class 9-A Morning', 9, 'A');
await addClass('Class 10-B Evening', 10, 'B');
const cards = await page.locator('a.register__card').evaluateAll((as) => as.map((a) => ({ href: a.getAttribute('href'), text: a.textContent })));
const names = ['Class 9-A Morning', 'Class 10-B Evening'];
const classIds = names.map((name) => {
  const card = cards.find((c) => c.text.includes(name));
  return new URL('http://x' + card.href).searchParams.get('classId');
});

for (let i = 0; i < 2; i += 1) {
  const csv = ['Student ID,Class,Section,First Name,Last Name,Gender,Father Name']
    .concat(studentRows(i + 1).map((s) => [s.roll, classIds[i], i === 0 ? 'A' : 'B', s.first, s.last, '', 'Parent'].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')))
    .join('\n');
  await nav(`/register/import?classId=${encodeURIComponent(classIds[i])}`);
  await page.setInputFiles('input[data-role="csv-file"]', { name: 'students.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await page.waitForTimeout(1500);
  await page.locator('[data-role="import-students"]').click();
  await page.waitForTimeout(600);
  await nav(`/register/class?classId=${encodeURIComponent(classIds[i])}`);
  const rows = await page.locator('.register__roster tbody tr').count();
  if (rows !== 10) throw new Error(`roster ${i} has ${rows} rows`);
}

await nav('/exams/create');
await page.locator('input[aria-label="Exam name"]').fill('Midterm — Physics & Chemistry');
await page.locator('input[aria-label="Total marks"]').fill('100');
await page.locator('.class-picker input').first().fill('Class 9-A');
await page.waitForTimeout(300);
const option = page.locator('.autocomplete__option').first();
if (await option.count()) await option.click();
await page.locator('button[type="submit"]:has-text("Save")').click();
await page.waitForTimeout(800);
await shot('01-exams-list');

const examId = await page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  const exams = await new Promise((resolve, reject) => { const t = db.transaction('exams').objectStore('exams').getAll(); t.onsuccess = () => resolve(t.result); t.onerror = () => reject(t.error); });
  db.close();
  return exams.find((e) => e.name === 'Midterm — Physics & Chemistry')?.id;
});
if (!examId) throw new Error('exam id not found');

const questions = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, type: 'MCQ_4', answer: 'ABCD'[i % 4], marks: 5, section: 'S', subject: 'Physics' }));
const classOne = studentRows(1).map((s) => ({ ...s, classId: classIds[0], name: `${s.first} ${s.last}` }));
const results = [];
for (let i = 0; i < 10; i += 1) {
  const student = classOne[i];
  const answers = questions.map((q, qi) => ((qi + i) % 5 === 0 ? null : 'ABCD'[(qi + i + 1) % 4]));
  const questionScores = answers.map((answer, qi) => {
    const key = questions[qi].answer;
    const correct = answer === key;
    const unanswered = answer === null;
    return { questionId: qi + 1, section: 'S', subject: 'Physics', key, outcome: unanswered ? 'unattempted' : correct ? 'correct' : 'incorrect', state: unanswered ? 'unanswered' : correct ? 'correct' : 'wrong', marks: correct ? 5 : 0, max: 5, attempted: !unanswered };
  });
  const totalScore = questionScores.reduce((sum, q) => sum + q.marks, 0);
  const percentage = totalScore;
  const grade = percentage >= 80 ? 'A' : percentage >= 60 ? 'B' : percentage >= 40 ? 'C' : 'F';
  const reads = answers.flatMap((answer, qi) => answer ? [{ questionId: qi + 1, option: answer, fillRatio: 1, confidence: 1, state: 'marked' }] : []);
  const reviewItems = i < 2 ? [{ id: `rvi-${i}`, questionId: 1, option: 'A', reason: 'ambiguous', state: 'open', note: 'Deterministic seeded review case' }] : [];
  results.push({ id: `res-night03-${String(i + 1).padStart(2, '0')}`, examId, setId: '01', rollNumber: student.roll, studentId: student.roll, studentName: student.name, sheetId: `sheet-${examId}-${student.roll}`, createdAt: Date.now(), totalScore, maxMarks: 100, percentage, grade, rank: 0, percentile: 0, sectionScores: [{ section: 'S', score: totalScore, max: 100, attempted: 20 }], subjectScores: [{ subject: 'Physics', score: totalScore, max: 100, attempted: 20 }], questionScores, reads, reviewItems, status: reviewItems.length ? 'pending-review' : 'complete', attachment: 'pending', metadata: null, metadataCorrections: [], identitySnapshot: { rollNumber: student.roll, studentId: student.roll, studentName: student.name, classId: classIds[0], className: names[0] } });
}
results.sort((a, b) => b.totalScore - a.totalScore);
results.forEach((r, i) => { r.rank = i + 1; r.percentile = Math.round((100 * (results.length - i - 0.5) / results.length) * 10) / 10; });

await page.evaluate(async ({ examId, questions, results }) => {
  const db = await new Promise((resolve, reject) => { const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['keySets', 'results', 'sheetImages', 'reviewCrops'], 'readwrite');
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    const keys = tx.objectStore('keySets'); keys.clear(); keys.put({ id: 'keyset-night03', examId, set: '01', questions });
    const compact = (reads) => { const by = new Map(); for (const r of reads || []) { let q = by.get(String(r.questionId)); if (!q) { q = { questionId: r.questionId, fills: {}, confidences: {}, states: {} }; by.set(String(r.questionId), q); } q.fills[r.option] = r.fillRatio ?? 0; q.confidences[r.option] = r.confidence ?? 0; q.states[r.option] = r.state ?? 'unmarked'; } return [...by.values()]; };
    const store = tx.objectStore('results'); store.clear(); for (const result of results) store.put(result);
    const images = tx.objectStore('sheetImages'); images.clear(); images.put({ id: 'img-night03', sheetId: results.find((r) => r.id === 'res-night03-01').sheetId, resultId: 'res-night03-01', dataUrl: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120"><rect width="300" height="120" fill="white"/><text x="10" y="60">SYNTHETIC TEST SCAN</text></svg>') });
    const crops = tx.objectStore('reviewCrops'); crops.clear(); crops.put({ id: 'crop-night03', reviewId: 'rvi-0', dataUrl: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><rect width="200" height="80" fill="white"/><text x="10" y="45">SYNTHETIC CROP</text></svg>') });
  });
  db.close();
}, { examId, questions, results });

await nav(`/results?examId=${encodeURIComponent(examId)}`);
const rowCount = await page.locator('.result-row').count();
await shot('02-results-populated');
if (rowCount !== 10) throw new Error(`result rows ${rowCount}`);

await nav('/scan/review?resultId=res-night03-01');
await page.waitForTimeout(500);
await shot('03-review-before');
const beforeReview = await page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  const result = await new Promise((resolve, reject) => { const t = db.transaction('results').objectStore('results').get('res-night03-01'); t.onsuccess = () => resolve(t.result); t.onerror = () => reject(t.error); });
  db.close(); return { total: result.totalScore, history: (result.reviewHistory || []).length };
});
const evidenceImages = await page.locator('.review-evidence img').count();
const sheetEvidence = await page.locator('.review-evidence__sheet').count();
const cropEvidence = await page.locator('.review-evidence__crop').count();
await page.getByRole('button', { name: 'Accept' }).first().click();
await page.waitForTimeout(500);
await shot('03b-review-after');
const reviewState = await page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  const result = await new Promise((resolve, reject) => { const t = db.transaction('results').objectStore('results').get('res-night03-01'); t.onsuccess = () => resolve(t.result); t.onerror = () => reject(t.error); });
  db.close(); return { state: result.reviewItems[0].state, total: result.totalScore, history: (result.reviewHistory || []).length };
});
if (reviewState.state !== 'resolved') throw new Error('review not persisted');
const afterRows = await page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  const rows = await new Promise((resolve, reject) => { const t = db.transaction('results').objectStore('results').getAll(); t.onsuccess = () => resolve(t.result); t.onerror = () => reject(t.error); });
  db.close(); return rows.map((r) => ({ id: r.id, total: r.totalScore, rank: r.rank, percentile: r.percentile }));
});
const sortedTotals = afterRows.map((r) => r.total).sort((a, b) => b - a);
const rankExact = afterRows.every((r) => r.rank === 1 + sortedTotals.filter((t) => t > r.total).length);

await nav(`/exams/detail?id=${encodeURIComponent(examId)}`);
await page.locator('#lock-exam').click();
await page.waitForTimeout(500);
await shot('04-exam-locked');
const locked = await page.evaluate(async (id) => {
  const db = await new Promise((resolve, reject) => { const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  const exam = await new Promise((resolve, reject) => { const t = db.transaction('exams').objectStore('exams').get(id); t.onsuccess = () => resolve(t.result); t.onerror = () => reject(t.error); });
  db.close(); return exam.locked === true;
}, examId);
if (!locked) throw new Error('exam not locked');

await nav('/scan/review?resultId=res-night03-02');
await page.waitForTimeout(400);
await page.getByRole('button', { name: 'Accept' }).first().click();
await page.waitForTimeout(500);
await shot('05-locked-review-attempt');
const postLock = await page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  const result = await new Promise((resolve, reject) => { const t = db.transaction('results').objectStore('results').get('res-night03-02'); t.onsuccess = () => resolve(t.result); t.onerror = () => reject(t.error); });
  db.close(); return result.reviewItems[0].state;
});
if (postLock === 'resolved') throw new Error('locked result changed');

await page.reload({ waitUntil: 'networkidle' });
await nav(`/results?examId=${encodeURIComponent(examId)}`);
await shot('06-results-after-reload');

const expectedAll = results.map((r) => ({ ...r, questionScores: (r.questionScores || []).map((q) => ({ ...q })) }));
const corrected = expectedAll.find((r) => r.id === 'res-night03-01');
const correctedTotal = (corrected.totalScore ?? 0) + 5;
corrected.totalScore = correctedTotal;
corrected.percentage = correctedTotal;
corrected.grade = correctedTotal >= 90 ? 'A+' : correctedTotal >= 80 ? 'A' : correctedTotal >= 70 ? 'B' : correctedTotal >= 60 ? 'C' : correctedTotal >= 50 ? 'D' : correctedTotal >= 40 ? 'E' : 'F';
corrected.status = 'complete';
corrected.reviewItems = corrected.reviewItems.map((i) => ({ ...i, state: 'resolved' }));
corrected.questionScores[0] = { ...corrected.questionScores[0], marks: 5, outcome: 'correct', state: 'correct' };
const expectedSorted = [...expectedAll].sort((a, b) => b.totalScore - a.totalScore);
expectedSorted.forEach((r, i) => { r.rank = 1 + expectedAll.filter((x) => x.totalScore > r.totalScore).length; r.percentile = Math.round((100 * (expectedAll.length - i - 0.5) / expectedAll.length) * 10) / 10; });
fs.writeFileSync(path.join(OUT, 'test-results', 'expected-results.json'), JSON.stringify({ all: expectedAll, complete: expectedAll.filter((r) => r.status === 'complete') }, null, 2));
const consumerEvidence = {};
await nav(`/results/detail?id=res-night03-01&examId=${encodeURIComponent(examId)}`);
await page.waitForTimeout(600);
consumerEvidence.resultDetail = (await page.locator('body').innerText()).slice(0, 4000);
await shot('07-result-detail');
await nav(`/results?examId=${encodeURIComponent(examId)}`);
await page.waitForTimeout(600);
consumerEvidence.resultsList = (await page.locator('body').innerText()).slice(0, 5000);
await nav(`/results/analysis?examId=${encodeURIComponent(examId)}`);
await page.waitForTimeout(800);
consumerEvidence.analysis = (await page.locator('body').innerText()).slice(0, 5000);
await shot('08-analysis');
await nav('/scan/review?resultId=res-night03-01');
await page.waitForTimeout(600);
consumerEvidence.reviewAfterLock = (await page.locator('body').innerText()).slice(0, 4000);
await shot('09-review-after-lock');
const consumerChecks = {
  detailName: consumerEvidence.resultDetail.includes('Ayesha Khan'),
  detailScore: consumerEvidence.resultDetail.includes('5'),
  resultsName: consumerEvidence.resultsList.includes('Ayesha Khan'),
  resultsRoll: consumerEvidence.resultsList.includes('000101'),
  analysisStudents: consumerEvidence.analysis.includes('Students'),
  reviewLocked: consumerEvidence.reviewAfterLock.includes('locked') || consumerEvidence.reviewAfterLock.includes('All items resolved'),
};
fs.writeFileSync(path.join(OUT, 'test-results', 'consumer-evidence.json'), JSON.stringify({ consumerEvidence, consumerChecks }, null, 2));

await nav(`/results?examId=${encodeURIComponent(examId)}`);
await page.waitForTimeout(500);
const downloads = {};
const download = async (name, locator) => {
  const [event] = await Promise.all([page.waitForEvent('download'), locator.click()]);
  const target = path.join(OUT, 'evidence', name);
  await event.saveAs(target);
  downloads[name] = target;
};
await download('results.pdf', page.locator('#export-class-pdf'));
await download('results.xlsx', page.locator('#export-results-excel'));
await download('results.json', page.locator('#export-results-json'));
await download('results.csv', page.getByRole('button', { name: 'CSV' }).last());

const json = JSON.parse(fs.readFileSync(downloads['results.json'], 'utf8'));
const csv = fs.readFileSync(downloads['results.csv'], 'utf8');
const pdf = fs.readFileSync(downloads['results.pdf']);
const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile(downloads['results.xlsx']);
const sheet = workbook.worksheets[0];
const summary = {
  classes: classIds.length,
  students: 20,
  examId,
  resultRows: rowCount,
  reviewState,
  reviewTotalDelta: reviewState.total - beforeReview.total,
  reviewHistory: reviewState.history,
  rankExact,
  evidenceImages,
  sheetEvidence,
  cropEvidence,
  locked,
  postLock,
  downloads,
  csvLines: csv.trim().split(/\r?\n/).length,
  jsonResults: json.results?.length,
  xlsxRows: sheet.rowCount,
  pdfPages: (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length,
  consumerChecks,
  errors,
};
fs.writeFileSync(path.join(OUT, 'test-results', 'populated-workflow.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
await browser.close();
server.close();
