import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/REA cloned apps/spikes/zedu-reliability-14-storage-durability';
const profile = path.join(OUT, 'test-results', 'profile-storage');
const port = 5197;
fs.rmSync(profile, { recursive: true, force: true });
const server = spawn('cmd.exe', ['/c', `npm run dev -- --port ${port} --strictPort`], {
  cwd: 'D:/REA cloned apps/evalBee v2', stdio: 'ignore', windowsHide: true,
});
let ctx;
const report = { status: 'running', tests: [], performance: {}, environment: { browser: 'chromium', port } };
try {
  let ready = false;
  for (let i = 0; i < 80; i += 1) {
    try { const r = await fetch(`http://localhost:${port}/`); if (r.ok) { ready = true; break; } } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) throw new Error('vite server did not start');
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1200, height: 900 } });
  let page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });

  const seeded = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const classes = [
      { id: 'c1', name: 'Class 9-A', createdAt: 1 },
      { id: 'c2', name: 'Class 10-B', createdAt: 2 },
    ];
    const students = [
      { id: 's1', classId: 'c1', name: 'Alice Johnson', rollNumber: '000701' },
      { id: 's2', classId: 'c1', name: 'عائشة خان', rollNumber: '000702' },
      { id: 's3', classId: 'c2', name: '李小龙', rollNumber: '000703' },
    ];
    const enrolments = students.map((s, i) => ({ id: `e${i + 1}`, studentId: s.id, classId: s.classId, status: 'enrolled' }));
    for (const c of classes) await app.records.putClass(c);
    for (const s of students) await app.records.putStudent(s);
    for (const e of enrolments) await app.records.putEnrolment(e);
    const exam = { id: 'exam14', name: 'Reliability Exam', classId: 'c1', maxMarks: 100, createdAt: 1 };
    await app.store.createExam(exam);
    const result = {
      id: 'r14a', examId: exam.id, setId: '01', rollNumber: '000701', studentId: 's1',
      studentName: 'Alice Johnson', sheetId: 'sheet14a', createdAt: 1, totalScore: 80,
      maxMarks: 100, percentage: 80, grade: 'A', rank: 1, percentile: 90,
      status: 'complete', attachment: 'pending', questionScores: [{ questionId: 1, marks: 80, max: 100, outcome: 'correct' }],
      reads: [], reviewItems: [{ id: 'ri14', questionId: 1, state: 'resolved' }],
      reviewHistory: [{ decision: 'accepted', at: 1, reviewer: 'local-reviewer' }],
      metadata: { term: 'T1' }, metadataCorrections: [],
      identitySnapshot: { rollNumber: '000701', studentName: 'Alice Johnson', className: 'Class 9-A' },
    };
    await app.store.createResult(result);
    await app.store.createResult({
      ...result, id: 'r14b', rollNumber: '000702', studentId: 's2', studentName: 'عائشة خان',
      sheetId: 'sheet14b', totalScore: 70, percentage: 70, status: 'pending-review', attachment: 'pending',
      reviewItems: [{ id: 'ri14b', questionId: 1, state: 'open' }], reviewHistory: [],
    });
    const locked = { ...exam, id: 'exam14-locked', name: 'Locked Exam', locked: true, lockedAt: 3 };
    await app.store.createExam(locked);
    await app.store.createResult({
      ...result, id: 'r14c', examId: locked.id, rollNumber: '000703', studentId: 's3', studentName: '李小龙',
      sheetId: 'sheet14c', totalScore: 60, percentage: 60, status: 'complete', attachment: 'pending',
    });
    await app.store.putSheetImage({
      id: 'sheetimg-14', sheetId: 'sheet14a', resultId: 'r14a', blob: new Blob(['evidence-14']),
      mimeType: 'text/plain', width: 10, height: 10, capturedAt: 1,
    });
    return { classes: classes.length, students: students.length, enrolments: enrolments.length, results: 3 };
  });
  report.tests.push({ name: 'seed', status: 'pass', seeded });

  const backup = await page.evaluate(async () => {
    const { exportBackup, validateBackupEnvelope } = await import('/src/db/backup.js');
    const data = await exportBackup();
    window.__backup14 = data;
    const tables = Object.fromEntries(Object.entries(data.databases).map(([k, v]) => [k, v.tables]));
    const cloneTables = tables.EvalBeeClone;
    const recordsTables = tables.EvalBeeRecords;
    return {
      envelopeProblems: validateBackupEnvelope(data).length,
      databases: Object.keys(tables),
      cloneCounts: Object.fromEntries(Object.entries(cloneTables).map(([k, v]) => [k, v.length])),
      recordCounts: Object.fromEntries(Object.entries(recordsTables).map(([k, v]) => [k, v.length])),
      hasReviewHistory: (cloneTables.results?.[0]?.reviewHistory || []).length === 1,
      hasLockedExam: (cloneTables.exams || []).some((e) => e.locked === true),
      imageReference: cloneTables.sheetImages?.[0]?.resultId === 'r14a',
    };
  });
  report.backup = { export: backup.envelopeProblems === 0 ? 'pass' : 'fail', ...backup };

  const t0 = Date.now();
  const restore1 = await page.evaluate(async () => {
    const { importBackup } = await import('/src/db/backup.js');
    const out = await importBackup(window.__backup14);
    for (const db of Object.values(out)) await db.close?.();
    return { ok: true };
  });
  report.performance.restoreMs = Date.now() - t0;
  report.tests.push({ name: 'restore-empty/target', status: 'pass', restore1 });

  const verify = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const results = await app.store.getAllResults();
    const exams = await app.store.getAllExams();
    const students = await app.records.getStudents();
    const links = await app.records.getLinks();
    return {
      results: results.length, exams: exams.length, students: students.length,
      enrolled: (await app.records.getEnrolments?.())?.length ?? null,
      links: links.length,
      reviewHistory: results.find((r) => r.id === 'r14a')?.reviewHistory?.length,
      locked: exams.find((e) => e.id === 'exam14-locked')?.locked,
      image: (await app.store.getSheetImagesByResult('r14a')).length,
      pendingStatus: results.find((r) => r.id === 'r14b')?.status,
    };
  });
  const expectedResults = report.backup.cloneCounts.results;
  const expectedExams = report.backup.cloneCounts.exams;
  const expectedStudents = report.backup.recordCounts.students;
  const expectedEnrolments = report.backup.recordCounts.enrolments;
  report.tests.push({ name: 'post-restore-integrity', status: verify.results === expectedResults && verify.exams === expectedExams && verify.students === expectedStudents && verify.enrolled === expectedEnrolments && verify.reviewHistory === 1 && verify.locked === true && verify.image === 1 && verify.pendingStatus === 'pending-review' ? 'pass' : 'fail', verify, expected: { results: expectedResults, exams: expectedExams, students: expectedStudents, enrolments: expectedEnrolments } });

  const malformed = await page.evaluate(async () => {
    const { importBackup } = await import('/src/db/backup.js');
    const bad = structuredClone(window.__backup14);
    bad.databases.EvalBeeClone.tables.results[0].id = null;
    try { await importBackup(bad); return { rejected: false }; } catch (e) { return { rejected: true, message: e.message, problems: e.problems?.length || 0 }; }
  });
  const afterBad = await page.evaluate(async () => ({ results: (await window.__evalBeeApp.store.getAllResults()).length }));
  report.tests.push({ name: 'malformed-restore-rejected', status: malformed.rejected && afterBad.results === 3 ? 'pass' : 'fail', malformed, afterBad });

  const rollback = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const { restoreWithRollback } = await import('/src/db/backup.js');
    const before = await app.store.dump();
    const originalRestore = app.records.restore;
    let calls = 0;
    let failOnce = true;
    app.records.restore = async (...args) => {
      calls += 1;
      if (failOnce) { failOnce = false; throw new Error('injected second-database failure'); }
      return originalRestore.apply(app.records, args);
    };
    try {
      await restoreWithRollback([
        { key: 'EvalBeeClone', db: app.store },
        { key: 'EvalBeeRecords', db: app.records },
      ], window.__backup14.databases);
      return { threw: false, calls };
    } catch (e) {
      const after = await app.store.dump();
      return { threw: true, calls, message: e.message, rollbackErrors: e.rollbackErrors || [], resultCount: (after.results || []).length, beforeCount: (before.results || []).length };
    } finally { app.records.restore = originalRestore; }
  });
  report.tests.push({ name: 'cross-db-rollback', status: rollback.threw && rollback.resultCount === 3 && rollback.rollbackErrors.length === 0 ? 'pass' : 'fail', rollback });

  const cross = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const before = await app.records.getLinks();
    const result = { ...(await app.store.getResult('r14a')), attachment: 'pending', studentId: 's1' };
    await app.updateResult(result, { allowLocked: true });
    const originalUpsert = app.records.upsertLink;
    app.records.upsertLink = async () => { throw new Error('injected link failure'); };
    let failure;
    try { await app.reconcileResultAttachments(); } catch (e) { failure = e.message; }
    app.records.upsertLink = originalUpsert;
    const mid = { links: (await app.records.getLinks()).length, attachment: (await app.store.getResult('r14a')).attachment };
    const completed = await app.reconcileResultAttachments();
    const after = { links: (await app.records.getLinks()).length, attachment: (await app.store.getResult('r14a')).attachment };
    return { before: before.length, failure, mid, completed, after };
  });
  report.tests.push({ name: 'cross-db-reconcile-retry', status: cross.mid.links === 0 && cross.after.attachment === 'done' && cross.after.links >= 1 ? 'pass' : 'fail', cross });

  const tabClose = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const result = { ...(await app.store.getResult('r14b')), id: 'r14-tab-close', rollNumber: '000799', studentId: 's2', sheetId: 'tab-close' };
    void app.store.createResult(result);
    return { started: true };
  });
  await page.close();
  page = await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });
  const tabState = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const r = await app.store.getResult('r14-tab-close');
    return { exists: Boolean(r), total: (await app.store.getAllResults()).length };
  });
  report.tests.push({ name: 'tab-close-start-write', status: tabState.exists ? 'observed-committed-or-absent' : 'observed-absent', started: tabClose, tabState });

  await ctx.close();
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1200, height: 900 } });
  page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });
  const restart = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    return {
      results: (await app.store.getAllResults()).length,
      classes: (await app.records.getClasses()).length,
      students: (await app.records.getStudents()).length,
      locked: (await app.store.getAllExams()).some((e) => e.locked === true),
    };
  });
  report.tests.push({ name: 'browser-restart', status: restart.results >= expectedResults && restart.classes >= 2 && restart.students >= expectedStudents && restart.locked ? 'pass' : 'fail', restart, expected: { results: expectedResults, students: expectedStudents } });

  const perf = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const t = performance.now();
    await app.store.dump(); await app.records.dump();
    return { loadMs: performance.now() - t, estimate: navigator.storage?.estimate ? await navigator.storage.estimate() : null };
  });
  report.performance.appLoadDumpMs = perf.loadMs;
  report.performance.storageEstimate = perf.estimate;

  report.status = report.tests.some((t) => t.status === 'fail') ? 'fail' : 'pass';
} catch (error) {
  report.status = 'fail';
  report.error = error.message;
} finally {
  try { await ctx?.close(); } catch {}
  server.kill();
  fs.rmSync(profile, { recursive: true, force: true });
  fs.writeFileSync(path.join(OUT, 'test-results', 'storage-lab.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
