import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/REA cloned apps/evalBee v2/package.json');
const { chromium } = require('playwright');
const OUT = 'D:/REA cloned apps/spikes/zedu-night-12-multilingual-pdf-qualification';
const profile = path.join(OUT, 'test-results', 'profile-crop');
fs.rmSync(profile, { recursive: true, force: true });

const server = spawn('cmd.exe', ['/c', 'npm run dev -- --port 5193 --strictPort'], {
  cwd: 'D:/REA cloned apps/evalBee v2', stdio: 'ignore', windowsHide: true,
});
let ctx;
const result = { steps: [] };
try {
  let ready = false;
  for (let i = 0; i < 80; i += 1) {
    try { const r = await fetch('http://localhost:5193/'); if (r.ok) { ready = true; break; } } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) throw new Error('vite dev server did not start');

  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1100, height: 900 } });
  let page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('http://localhost:5193/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__evalBeeApp), null, { timeout: 20000 });

  const seeded = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const canvas = document.createElement('canvas');
    canvas.width = 2480; canvas.height = 3508;
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = '#111'; c.fillRect(60, 100, 200, 80);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    const imageId = 'sheetimg-crop-test';
    await app.saveSheetImage({
      id: imageId, sheetId: 'sheet-crop-test', blob, mimeType: 'image/png',
      filename: 'crop-test.png', width: 2480, height: 3508, capturedAt: Date.now(),
      templateId: 'tpl-ADM-S50-v1', homography: [1, 0, 0, 0, 1, 0, 0, 0, 1], resultId: 'res-crop',
    });
    const result = {
      id: 'res-crop', examId: 'exam-crop', studentName: 'Crop Test', rollNumber: '000701',
      totalScore: 0, maxMarks: 5, status: 'pending-review', attachment: 'pending',
      reviewItems: [
        { id: 'ri-crop-1', questionId: 1, option: 'A', state: 'open', reason: 'ambiguous' },
        { id: 'ri-crop-2', questionId: 2, state: 'open', reason: 'ambiguous' },
      ],
      reviewHistory: [], questionScores: [], reads: [],
    };
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open('EvalBeeClone'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    await new Promise((res, rej) => {
      const tx = db.transaction('results', 'readwrite');
      tx.objectStore('results').put(result);
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
    db.close();
    const generated = await app.generateReviewCrops({
      result, imageId, templateId: 'tpl-ADM-S50-v1', homography: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    });
    return { generated, imageId };
  });
  result.steps.push({ step: 'generate', ...seeded });
  if (seeded.generated.created !== 2) throw new Error('expected 2 generated crops');

  const persisted = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const crops = (await app.getReviewCropsByReview('ri-crop-1')).concat(await app.getReviewCropsByReview('ri-crop-2'));
    const image = await app.getSheetImage('sheetimg-crop-test');
    return {
      count: crops.length,
      valid: crops.every((c) => c.resultId === 'res-crop' && c.imageId === 'sheetimg-crop-test'
        && c.blob && c.blob.size > 0 && c.questionId > 0 && c.reviewId),
      originalSize: image?.blob?.size, originalWidth: image?.width,
      cropIds: crops.map((c) => c.id).sort(),
    };
  });
  result.steps.push({ step: 'persist', ...persisted });
  if (!persisted.valid || persisted.originalSize < 1) throw new Error('crop persistence failed');

  await page.goto('http://localhost:5193/scan/review?resultId=res-crop', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const beforeReload = await page.locator('img.review-evidence__crop').count();
  result.steps.push({ step: 'review-before-reload', cropImages: beforeReload });
  if (beforeReload !== 2) throw new Error('review did not retrieve 2 crops');

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const afterReload = await page.locator('img.review-evidence__crop').count();
  result.steps.push({ step: 'review-after-reload', cropImages: afterReload });
  if (afterReload !== 2) throw new Error('review crops missing after reload');

  await ctx.close();
  ctx = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1100, height: 900 } });
  page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('http://localhost:5193/scan/review?resultId=res-crop', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const afterRestart = await page.locator('img.review-evidence__crop').count();
  const restartData = await page.evaluate(async () => {
    const app = window.__evalBeeApp;
    const crops = (await app.getReviewCropsByReview('ri-crop-1')).concat(await app.getReviewCropsByReview('ri-crop-2'));
    const image = await app.getSheetImage('sheetimg-crop-test');
    return { count: crops.length, originalSize: image?.blob?.size };
  });
  result.steps.push({ step: 'review-after-browser-restart', cropImages: afterRestart, ...restartData });
  if (afterRestart !== 2 || restartData.originalSize < 1) throw new Error('restart persistence failed');

  result.status = 'pass';
} catch (err) {
  result.status = 'fail';
  result.error = err.message;
  throw err;
} finally {
  try { await ctx?.close(); } catch {}
  server.kill();
  fs.writeFileSync(path.join(OUT, 'test-results', 'crop-lifecycle-browser.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}
