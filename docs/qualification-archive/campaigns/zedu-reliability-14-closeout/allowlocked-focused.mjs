import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/REA cloned apps/spikes/zedu-reliability-14-closeout';
const profile = path.join(OUT, 'test-results', 'profile-allowlocked');
const port = 5199;
fs.rmSync(profile, { recursive: true, force: true });
const server = spawn('cmd.exe', ['/c', `npm run dev -- --port ${port} --strictPort`], { cwd: 'D:/REA cloned apps/evalBee v2', stdio: 'ignore', windowsHide: true });
let ctx; const report = { status: 'running', tests: [] };
try {
  let ready = false;
  for (let i = 0; i < 80; i += 1) { try { const r = await fetch(`http://localhost:${port}/`); if (r.ok) { ready = true; break; } } catch {} await new Promise((r) => setTimeout(r, 250)); }
  if (!ready) throw new Error('vite server did not start');
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1200, height: 900 } });
  let page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });
  const result = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    await app.records.putClass({ id: 'al-c', name: 'AL Class' });
    await app.records.putStudent({ id: 'al-s', classId: 'al-c', name: 'Allowed Student', rollNumber: '000901' });
    await app.records.putEnrolment({ id: 'al-e', studentId: 'al-s', classId: 'al-c', status: 'enrolled' });
    await app.store.createExam({ id: 'al-exam', name: 'AL Locked', locked: true, lockedAt: 1, maxMarks: 10 });
    await app.store.createResult({ id: 'al-r', examId: 'al-exam', rollNumber: '000901', studentId: 'al-s', studentName: 'Allowed Student', totalScore: 5, maxMarks: 10, percentage: 50, grade: 'C', status: 'complete', attachment: 'pending', reviewItems: [], reviewHistory: [{ decision: 'accepted', at: 1 }], reads: [] });
    const stored = await app.store.getResult('al-r');
    let unauthorized = null; let authorized = null; let reviewRejected = null;
    try { await app.updateResult({ ...stored, attachment: 'done' }); } catch (e) { unauthorized = e.message; }
    try { authorized = await app.updateResult({ ...stored, attachment: 'done' }, { allowLocked: true }); } catch (e) { authorized = `unexpected:${e.message}`; }
    try { await app.saveReviewedResult(stored); } catch (e) { reviewRejected = e.message; }
    await app.updateResult({ ...stored, attachment: 'pending' }, { allowLocked: true });
    const originalUpsert = app.records.upsertLink;
    app.records.upsertLink = async () => { throw new Error('injected'); };
    let reconcileFailure = null;
    try { await app.reconcileResultAttachments(); } catch (e) { reconcileFailure = e.message; }
    app.records.upsertLink = originalUpsert;
    const pending = await app.store.getResult('al-r');
    const first = await app.reconcileResultAttachments();
    const second = await app.reconcileResultAttachments();
    const links = (await app.records.getLinks()).filter((l) => l.cloneId === 'al-r').length;
    return { unauthorized, authorizedAttachment: authorized?.attachment, reviewRejected, reconcileFailure, pendingAttachment: pending.attachment, first, second, links, final: await app.store.getResult('al-r') };
  });
  report.tests.push({ name: 'allowlocked-focused', status: result.unauthorized && result.authorizedAttachment === 'done' && result.reviewRejected && result.reconcileFailure && result.pendingAttachment === 'pending' && result.links === 1 && result.final.attachment === 'done' && result.final.reviewHistory.length === 1 ? 'pass' : 'fail', result });
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  const afterReload = await page.evaluate(async () => { const app = window.__evalBeeApp; const r = await app.store.getResult('al-r'); return { attachment: r.attachment, history: r.reviewHistory.length, links: (await app.records.getLinks()).filter((l) => l.cloneId === 'al-r').length }; });
  report.tests.push({ name: 'reload', status: afterReload.attachment === 'done' && afterReload.history === 1 && afterReload.links === 1 ? 'pass' : 'fail', afterReload });
  await ctx.close(); ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1200, height: 900 } }); page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  const afterRestart = await page.evaluate(async () => { const app = window.__evalBeeApp; const r = await app.store.getResult('al-r'); return { attachment: r.attachment, history: r.reviewHistory.length, links: (await app.records.getLinks()).filter((l) => l.cloneId === 'al-r').length }; });
  report.tests.push({ name: 'restart', status: afterRestart.attachment === 'done' && afterRestart.history === 1 && afterRestart.links === 1 ? 'pass' : 'fail', afterRestart });
  report.status = report.tests.every((t) => t.status === 'pass') ? 'pass' : 'fail';
} catch (e) { report.status = 'fail'; report.error = e.message; }
finally { try { await ctx?.close(); } catch {} server.kill(); fs.rmSync(profile, { recursive: true, force: true }); fs.writeFileSync(path.join(OUT, 'test-results', 'allowlocked-focused.json'), JSON.stringify(report, null, 2)); console.log(JSON.stringify(report, null, 2)); }
