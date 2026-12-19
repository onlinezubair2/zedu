import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/REA cloned apps/spikes/zedu-leadership-01';
const profile = path.join(OUT, 'test-results', 'profile-leadership');
const port = 5202;
fs.rmSync(profile, { recursive: true, force: true });
const server = spawn('cmd.exe', ['/c', `npm run dev -- --port ${port} --strictPort`], { cwd: 'D:/REA cloned apps/evalBee v2', stdio: 'ignore', windowsHide: true });
let ctx; const report = { status: 'running', steps: [], screenshots: [] };
try {
  let ready = false;
  for (let i = 0; i < 80; i += 1) { try { const r = await fetch(`http://localhost:${port}/`); if (r.ok) { ready = true; break; } } catch {} await new Promise((r) => setTimeout(r, 250)); }
  if (!ready) throw new Error('vite server did not start');
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1500, height: 1100 }, acceptDownloads: true });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });
  await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    await app.saveInstitution({ name: 'Leadership Test Institution', countryCode: 'PK', city: 'Lahore' });
    for (const [id, name] of [['lc1', 'Leadership Class A'], ['lc2', 'Leadership Class B']]) {
      await app.records.putClass({ id, name });
      await app.store.createExam({ id: id + '-e1', name: name + ' Midterm', classId: id, maxMarks: 100 });
      await app.store.createExam({ id: id + '-e2', name: name + ' Final', classId: id, maxMarks: 50, locked: id === 'lc2' });
    }
    await app.records.putStudent({ id: 'ls1', classId: 'lc1', name: 'Leadership One', rollNumber: '002001' });
    await app.records.putStudent({ id: 'ls2', classId: 'lc1', name: 'Leadership Two', rollNumber: '002002' });
    await app.records.putEnrolment({ id: 'le1', studentId: 'ls1', classId: 'lc1', status: 'enrolled' });
    await app.records.putEnrolment({ id: 'le2', studentId: 'ls2', classId: 'lc1', status: 'enrolled' });
    const base = { maxMarks: 100, reads: [], reviewItems: [], reviewHistory: [], attachment: 'done' };
    await app.store.createResult({ ...base, id: 'lr1', examId: 'lc1-e1', rollNumber: '002001', studentId: 'ls1', studentName: 'Leadership One', totalScore: 80, percentage: 80, grade: 'A', status: 'complete', subjectScores: [{ subject: 'Physics', score: 80, max: 100 }] });
    await app.store.createResult({ ...base, id: 'lr2', examId: 'lc1-e1', rollNumber: '002002', studentId: 'ls2', studentName: 'Leadership Two', totalScore: 40, percentage: 40, grade: 'F', status: 'pending-review', reviewItems: [{ id: 'lri', questionId: 1, state: 'open' }], subjectScores: [{ subject: 'Physics', score: 40, max: 100 }] });
    await app.store.createResult({ ...base, id: 'lr3', examId: 'lc2-e1', maxMarks: 100, rollNumber: '002003', studentId: 'ls3', studentName: 'Leadership Three', totalScore: 70, percentage: 70, grade: 'B', status: 'complete' });
  });
  report.steps.push({ step: 'seed', status: 'pass' });

  async function shot(name) { const file = path.join(OUT, 'screenshots', name + '.png'); await page.screenshot({ path: file, fullPage: true }); report.screenshots.push(path.relative(OUT, file).replaceAll('\\', '/')); }
  await page.goto(`http://localhost:${port}/leadership`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.leadership__stats');
  await page.waitForTimeout(300);
  const allText = await page.locator('body').innerText();
  await shot('dashboard-all');
  report.steps.push({ step: 'dashboard-route', status: allText.includes('Academic Leadership Overview') && allText.includes('Examination progress') ? 'pass' : 'fail' });

  await page.selectOption('select[name="classId"]', 'lc1');
  await page.waitForTimeout(500);
  const filtered = await page.locator('body').innerText();
  await shot('dashboard-filtered');
  const counts = await page.evaluate(() => {
    const stats = [...document.querySelectorAll('.leadership__stat')];
    return Object.fromEntries(stats.map((el) => [el.querySelector('.leadership__stat-label')?.textContent, el.querySelector('strong')?.textContent]));
  });
  report.steps.push({ step: 'class-filter', status: counts.Classes === '1' && counts.Students === '2' && counts.Examinations === '2' && counts['Complete results'] === '1' && counts['Pending results'] === '1' ? 'pass' : 'fail', counts, textIncludesB: filtered.includes('Leadership Class B') });

  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#leadership-export-json')]);
  const jsonFile = path.join(OUT, 'test-results', 'dashboard-filtered.json'); await dl.saveAs(jsonFile);
  const json = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
  report.steps.push({ step: 'json-export', status: json.overview.classes === 1 && json.overview.students === 2 && json.overview.exams === 2 && json.overview.completeResults === 1 && json.overview.pendingResults === 1 ? 'pass' : 'fail', overview: json.overview });

  const [xdl] = await Promise.all([page.waitForEvent('download'), page.click('#leadership-export-xlsx')]);
  const xfile = path.join(OUT, 'test-results', 'dashboard-filtered.xlsx'); await xdl.saveAs(xfile);
  const [cdl] = await Promise.all([page.waitForEvent('download'), page.click('#leadership-export-csv')]);
  const cfile = path.join(OUT, 'test-results', 'dashboard-filtered.csv'); await cdl.saveAs(cfile);
  report.steps.push({ step: 'xlsx-csv-export', status: fs.statSync(xfile).size > 1000 && fs.readFileSync(cfile, 'utf8').includes('Leadership Class A') ? 'pass' : 'fail' });

  const pdf = await page.pdf({ format: 'A4' }); fs.writeFileSync(path.join(OUT, 'test-results', 'dashboard.pdf'), Buffer.from(pdf));
  report.steps.push({ step: 'print-pdf', status: pdf.length > 1000 ? 'pass' : 'fail', bytes: pdf.length });

  await page.goto(`http://localhost:${port}/leadership?classId=lc1`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  report.steps.push({ step: 'filter-url', status: (await page.locator('body').innerText()).includes('Leadership Class A') ? 'pass' : 'fail' });

  report.status = report.steps.every((s) => s.status === 'pass') ? 'pass' : 'fail';
} catch (e) { report.status = 'fail'; report.error = e.message; }
finally { try { await ctx?.close(); } catch {} server.kill(); fs.rmSync(profile, { recursive: true, force: true }); fs.writeFileSync(path.join(OUT, 'test-results', 'leadership-ui.json'), JSON.stringify(report, null, 2)); console.log(JSON.stringify(report, null, 2)); }
