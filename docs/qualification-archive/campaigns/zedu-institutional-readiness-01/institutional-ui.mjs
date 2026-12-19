import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/REA cloned apps/spikes/zedu-institutional-readiness-01';
const profile = path.join(OUT, 'test-results', 'profile-inst');
const port = 5201;
fs.rmSync(profile, { recursive: true, force: true });
const server = spawn('cmd.exe', ['/c', `npm run dev -- --port ${port} --strictPort`], { cwd: 'D:/REA cloned apps/evalBee v2', stdio: 'ignore', windowsHide: true });
let ctx; const report = { status: 'running', steps: [], screenshots: [] };
try {
  let ready = false;
  for (let i = 0; i < 80; i += 1) { try { const r = await fetch(`http://localhost:${port}/`); if (r.ok) { ready = true; break; } } catch {} await new Promise((r) => setTimeout(r, 250)); }
  if (!ready) throw new Error('vite server did not start');
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });
  await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const inst = await app.saveInstitution({ name: 'Institution Alpha', countryCode: 'PK', city: 'Lahore' });
    await app.saveTeachingAssignment({ institutionId: inst.id, label: 'Physics 9-A', academicContext: { subjectLabel: 'Physics', academicYear: '2026-27' } });
    for (const [id, name] of [['ic-a', 'Class 9-A'], ['ic-b', 'Class 9-B']]) {
      await app.records.putClass({ id, name });
      await app.records.putStudent({ id: id + '-s', classId: id, name: name + ' Student', rollNumber: id === 'ic-a' ? '001001' : '001002' });
      await app.records.putEnrolment({ id: id + '-e', studentId: id + '-s', classId: id, status: 'enrolled' });
      await app.store.createExam({ id: id + '-exam', name: name + ' Physics Exam', classId: id, maxMarks: 100 });
      await app.store.createResult({ id: id + '-r', examId: id + '-exam', rollNumber: id === 'ic-a' ? '001001' : '001002', studentId: id + '-s', studentName: name + ' Student', totalScore: id === 'ic-a' ? 80 : 40, maxMarks: 100, percentage: id === 'ic-a' ? 80 : 40, grade: id === 'ic-a' ? 'A' : 'F', rank: 1, status: 'complete', attachment: 'done', reads: [], questionScores: [], reviewItems: [], reviewHistory: [] });
    }
  });
  report.steps.push({ step: 'seed', status: 'pass' });

  async function shot(name) { const file = path.join(OUT, 'screenshots', name + '.png'); await page.screenshot({ path: file, fullPage: true }); report.screenshots.push(path.relative(OUT, file).replaceAll('\\', '/')); }
  await page.goto(`http://localhost:${port}/register/classes`, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  const classText = await page.locator('body').innerText(); await shot('classes');
  report.steps.push({ step: 'classes', status: classText.includes('Class 9-A') && classText.includes('Class 9-B') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/results?examId=ic-a-exam`, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  const aText = await page.locator('body').innerText(); await shot('results-a');
  report.steps.push({ step: 'class-a-isolation', status: aText.includes('Class 9-A Student') && !aText.includes('Class 9-B Student') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/results?examId=ic-b-exam`, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  const bText = await page.locator('body').innerText();
  report.steps.push({ step: 'class-b-isolation', status: bText.includes('Class 9-B Student') && !bText.includes('Class 9-A Student') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/results/analysis?examId=ic-a-exam`, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  const analysisText = await page.locator('body').innerText(); await shot('analysis-a');
  report.steps.push({ step: 'analysis', status: analysisText.includes('Class 9-A') || analysisText.includes('80.00') ? 'pass' : 'fail' });

  await page.goto(`http://localhost:${port}/teacher/profile`, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  const profileText = await page.locator('body').innerText(); await shot('teacher-profile');
  report.steps.push({ step: 'institution-profile', status: profileText.includes('Institution Alpha') ? 'pass' : 'fail', hasLeadershipRoute: await page.evaluate(() => Boolean(document.querySelector('a[href*="principal"],a[href*="hod"]'))) });

  const [dl] = await Promise.all([page.waitForEvent('download'), page.goto(`http://localhost:${port}/results?examId=ic-a-exam`, { waitUntil: 'networkidle' }).then(() => page.click('#export-results-json'))]);
  const jsonFile = path.join(OUT, 'test-results', 'class-a.json'); await dl.saveAs(jsonFile);
  const json = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
  report.steps.push({ step: 'export-isolation', status: json.results?.length === 1 && json.results[0].rollNumber === '001001' ? 'pass' : 'fail', rows: json.results?.length });

  await page.goto(`http://localhost:${port}/results/print?examId=ic-a-exam`, { waitUntil: 'networkidle' }); await page.waitForSelector('table');
  const pdf = await page.pdf({ format: 'A4' }); fs.writeFileSync(path.join(OUT, 'test-results', 'class-a.pdf'), Buffer.from(pdf));
  report.steps.push({ step: 'pdf', status: pdf.length > 1000 ? 'pass' : 'fail', bytes: pdf.length });

  report.status = report.steps.every((s) => s.status === 'pass') ? 'pass' : 'fail';
} catch (e) { report.status = 'fail'; report.error = e.message; }
finally { try { await ctx?.close(); } catch {} server.kill(); fs.rmSync(profile, { recursive: true, force: true }); fs.writeFileSync(path.join(OUT, 'test-results', 'institutional-ui.json'), JSON.stringify(report, null, 2)); console.log(JSON.stringify(report, null, 2)); }
