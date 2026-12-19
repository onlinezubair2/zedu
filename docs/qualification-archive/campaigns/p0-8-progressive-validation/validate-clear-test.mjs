// Disposable synthetic validation for the physical and digital Clear Test buttons.
// Both servers run against temporary sibling stage directories. Real Stage 1 and
// p0-8 evidence is never written by the clear operations under test.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REAL_PHYSICAL = path.dirname(HERE);
const WORKSPACE = path.dirname(REAL_PHYSICAL);
const REAL_DIGITAL = path.join(WORKSPACE, 'stage-1-digital-reference');
const ORIGINAL_SPIKE = path.resolve(WORKSPACE, '..', 'p0-8');
const TEMP_ROOT = path.join(WORKSPACE, '_clear-test-temp');
const TEMP_PHYSICAL = path.join(WORKSPACE, '_clear-test-physical');
const TEMP_DIGITAL = path.join(WORKSPACE, '_clear-test-digital');
const PHYSICAL_PORT = 8861;
const DIGITAL_PORT = 8862;
const PHYSICAL_BASE = `http://127.0.0.1:${PHYSICAL_PORT}`;
const DIGITAL_BASE = `http://127.0.0.1:${DIGITAL_PORT}`;
const REPO = 'D:/REA cloned apps/evalBee v2';
const require = createRequire(path.join(REPO, 'package.json'));

let failures = 0;
function check(label, condition, detail = '') {
  if (condition) console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`);
  else { failures += 1; console.error(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}
function shaFile(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function dirHashes(dir) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isFile()) out[name] = shaFile(p);
  }
  return out;
}
function fileHashes(root, names) {
  const out = {};
  for (const name of names) {
    const p = path.join(root, name);
    out[name] = fs.existsSync(p) && fs.statSync(p).isFile() ? shaFile(p) : null;
  }
  return out;
}
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function copyStage(source, destination) {
  fs.rmSync(destination, { recursive: true, force: true });
  fs.mkdirSync(path.join(destination, 'originals'), { recursive: true });
  fs.cpSync(path.join(source, 'print'), path.join(destination, 'print'), { recursive: true });
  for (const name of ['capture-log.csv', 'ground-truth.json', 'geometry.json']) {
    fs.copyFileSync(path.join(source, name), path.join(destination, name));
  }
}
async function waitFor(base) {
  const start = Date.now();
  while (Date.now() - start < 30000) {
    try { const r = await fetch(`${base}/api/state`); if (r.ok) return; } catch { /* not up */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`${base} did not start`);
}
async function upload(base, name, bytes) {
  const r = await fetch(`${base}/api/upload?name=${encodeURIComponent(name)}`, { method: 'POST', body: bytes });
  let body = null; try { body = await r.json(); } catch { body = null; }
  return { status: r.status, body };
}
async function confirmPhysicalGroundTruth() {
  const state = await (await fetch(`${PHYSICAL_BASE}/api/state`)).json();
  const bubbles = Object.fromEntries(state.groundTruth.bubbles.map((bubble) => [bubble.label, bubble.expected]));
  const r = await fetch(`${PHYSICAL_BASE}/api/ground-truth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bubbles, confirm: true }),
  });
  return { status: r.status, body: await r.json() };
}
function stop(child) {
  if (!child) return;
  spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
}
function startServer(file, cwd, env) {
  return spawn(process.execPath, [file], { cwd, env: { ...process.env, P0_8_NO_OPEN: '1', ...env }, stdio: 'ignore', windowsHide: true });
}
function snapshotReal() {
  return {
    realPhysicalOriginals: dirHashes(path.join(REAL_PHYSICAL, 'originals')),
    realPhysicalFiles: fileHashes(REAL_PHYSICAL, ['capture-log.csv', 'capture-manifest.json', 'measurements.csv', 'results.json', 'results.md', 'ground-truth.json']),
    realDigitalOriginals: dirHashes(path.join(REAL_DIGITAL, 'originals')),
    realDigitalFiles: fileHashes(REAL_DIGITAL, ['capture-log.csv', 'capture-manifest.json', 'measurements.csv', 'results.json', 'results.md', 'ground-truth.json']),
    p0Originals: dirHashes(path.join(ORIGINAL_SPIKE, 'originals')),
    p0Files: fileHashes(ORIGINAL_SPIKE, ['capture-log.csv', 'capture-manifest.json', 'measurements.csv', 'results.json', 'results.md', 'owner-state.json']),
    config: {
      physicalPdf: shaFile(path.join(REAL_PHYSICAL, 'print', 'bubble-sheet-corrected.pdf')),
      physicalPng: shaFile(path.join(REAL_PHYSICAL, 'print', 'bubble-sheet-corrected.png')),
      physicalGt: shaFile(path.join(REAL_PHYSICAL, 'ground-truth.json')),
      physicalGeometry: shaFile(path.join(REAL_PHYSICAL, 'geometry.json')),
      digitalPdf: shaFile(path.join(REAL_DIGITAL, 'print', 'bubble-sheet-corrected.pdf')),
      digitalPng: shaFile(path.join(REAL_DIGITAL, 'print', 'bubble-sheet-corrected.png')),
      digitalGt: shaFile(path.join(REAL_DIGITAL, 'ground-truth.json')),
      digitalGeometry: shaFile(path.join(REAL_DIGITAL, 'geometry.json')),
      physicalAnalyzer: shaFile(path.join(REAL_PHYSICAL, 'analysis', 'analyze-stage-1.mjs')),
      digitalAnalyzer: shaFile(path.join(REAL_DIGITAL, 'analysis', 'analyze-digital-reference.mjs')),
    },
  };
}

async function main() {
  const before = snapshotReal();
  copyStage(REAL_PHYSICAL, TEMP_PHYSICAL);
  copyStage(REAL_DIGITAL, TEMP_DIGITAL);
  fs.mkdirSync(TEMP_ROOT, { recursive: true });

  let physical = null;
  let digital = null;
  let browser = null;
  try {
    physical = startServer(path.join(REAL_PHYSICAL, 'owner-server.mjs'), REAL_PHYSICAL, {
      P0_8_STAGE_DIR: TEMP_PHYSICAL,
      P0_8_STAGE_ID: 'clear-test-physical',
      P0_8_TEST_MODE: '1',
      P0_8_PORT: String(PHYSICAL_PORT),
    });
    digital = startServer(path.join(REAL_DIGITAL, 'digital-owner-server.mjs'), REAL_DIGITAL, {
      P0_8_STAGE_DIR: TEMP_DIGITAL,
      P0_8_TEST_MODE: '1',
      P0_8_PORT: String(DIGITAL_PORT),
    });
    await Promise.all([waitFor(PHYSICAL_BASE), waitFor(DIGITAL_BASE)]);

    const corrected = path.join(REAL_PHYSICAL, 'print', 'bubble-sheet-corrected.png');
    const originalBubble = path.join(ORIGINAL_SPIKE, 'bubble-sheet.png');
    const markerSheet = path.join(ORIGINAL_SPIKE, 'marker-sheet.png');

    for (const [name, file] of [
      ['BUBBLE-ONLY-01.png', corrected],
      ['BUBBLE-ONLY-02.png', originalBubble],
      ['BUBBLE-ONLY-03.png', markerSheet],
    ]) {
      const r = await upload(PHYSICAL_BASE, name, fs.readFileSync(file));
      check(`physical synthetic upload ${name}`, r.status === 200 && r.body?.ok === true);
    }
    const digitalUpload = await upload(DIGITAL_BASE, 'DIGITAL-REF-01.png', fs.readFileSync(corrected));
    check('digital synthetic upload', digitalUpload.status === 200 && digitalUpload.body?.ok === true);

    const confirm = await confirmPhysicalGroundTruth();
    check('physical synthetic ground truth confirmed', confirm.status === 200 && confirm.body.canEvaluate === true);

    const physEval = await fetch(`${PHYSICAL_BASE}/api/evaluate`, { method: 'POST' });
    const physEvalBody = await physEval.json();
    check('physical synthetic evaluation runs before clear', physEval.status === 200 && physEvalBody.ok === true);
    const digitalEval = await fetch(`${DIGITAL_BASE}/api/evaluate`, { method: 'POST' });
    const digitalEvalBody = await digitalEval.json();
    check('digital synthetic evaluation runs before clear', digitalEval.status === 200 && digitalEvalBody.ok === true);

    const beforeCancelPhysical = { originals: dirHashes(path.join(TEMP_PHYSICAL, 'originals')), files: fileHashes(TEMP_PHYSICAL, ['results.json', 'results.md', 'measurements.csv', 'capture-manifest.json', 'capture-log.csv', 'ground-truth.json']) };
    const beforeCancelDigital = { originals: dirHashes(path.join(TEMP_DIGITAL, 'originals')), files: fileHashes(TEMP_DIGITAL, ['results.json', 'results.md', 'measurements.csv', 'capture-manifest.json', 'capture-log.csv', 'ground-truth.json']) };

    const { chromium } = require('playwright');
    browser = await chromium.launch({ headless: true });
    for (const [label, base] of [['physical', PHYSICAL_BASE], ['digital', DIGITAL_BASE]]) {
      const page = await browser.newPage();
      page.on('dialog', async (dialog) => { await dialog.dismiss(); });
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(400);
      check(`${label} Clear Test button is visible`, await page.locator('#clearTest').isVisible());
      await page.locator('#clearTest').click();
      await page.waitForTimeout(600);
      await page.close();
    }
    const afterCancelPhysical = { originals: dirHashes(path.join(TEMP_PHYSICAL, 'originals')), files: fileHashes(TEMP_PHYSICAL, ['results.json', 'results.md', 'measurements.csv', 'capture-manifest.json', 'capture-log.csv', 'ground-truth.json']) };
    const afterCancelDigital = { originals: dirHashes(path.join(TEMP_DIGITAL, 'originals')), files: fileHashes(TEMP_DIGITAL, ['results.json', 'results.md', 'measurements.csv', 'capture-manifest.json', 'capture-log.csv', 'ground-truth.json']) };
    check('cancelling physical Clear Test changes nothing', same(beforeCancelPhysical, afterCancelPhysical));
    check('cancelling digital Clear Test changes nothing', same(beforeCancelDigital, afterCancelDigital));

    const beforeDigitalClearPhysical = { originals: dirHashes(path.join(TEMP_PHYSICAL, 'originals')), files: fileHashes(TEMP_PHYSICAL, ['results.json', 'results.md', 'measurements.csv', 'capture-manifest.json', 'capture-log.csv', 'ground-truth.json']) };
    const digitalClear = await fetch(`${DIGITAL_BASE}/api/clear-test`, { method: 'POST' });
    const digitalClearBody = await digitalClear.json();
    check('digital Clear Test succeeds', digitalClear.status === 200 && digitalClearBody.ok === true);
    check('digital originals cleared', fs.readdirSync(path.join(TEMP_DIGITAL, 'originals')).length === 0);
    check('digital results removed', !fs.existsSync(path.join(TEMP_DIGITAL, 'results.json')) && !fs.existsSync(path.join(TEMP_DIGITAL, 'measurements.csv')) && !fs.existsSync(path.join(TEMP_DIGITAL, 'capture-manifest.json')));
    const digitalLog = fs.readFileSync(path.join(TEMP_DIGITAL, 'capture-log.csv'), 'utf8');
    check('digital capture log reset to MISSING', digitalLog.includes(',MISSING,'));
    const afterDigitalClearPhysical = { originals: dirHashes(path.join(TEMP_PHYSICAL, 'originals')), files: fileHashes(TEMP_PHYSICAL, ['results.json', 'results.md', 'measurements.csv', 'capture-manifest.json', 'capture-log.csv', 'ground-truth.json']) };
    check('digital Clear Test leaves physical test data unchanged', same(beforeDigitalClearPhysical, afterDigitalClearPhysical));

    const beforePhysicalClearDigital = { originals: dirHashes(path.join(TEMP_DIGITAL, 'originals')), files: fileHashes(TEMP_DIGITAL, ['capture-log.csv', 'ground-truth.json']) };
    const physicalClear = await fetch(`${PHYSICAL_BASE}/api/clear-test`, { method: 'POST' });
    const physicalClearBody = await physicalClear.json();
    check('physical Clear Test succeeds', physicalClear.status === 200 && physicalClearBody.ok === true);
    check('physical originals cleared', fs.readdirSync(path.join(TEMP_PHYSICAL, 'originals')).length === 0);
    check('physical results removed', !fs.existsSync(path.join(TEMP_PHYSICAL, 'results.json')) && !fs.existsSync(path.join(TEMP_PHYSICAL, 'measurements.csv')) && !fs.existsSync(path.join(TEMP_PHYSICAL, 'capture-manifest.json')));
    const physicalLog = fs.readFileSync(path.join(TEMP_PHYSICAL, 'capture-log.csv'), 'utf8');
    check('physical capture log reset to MISSING', physicalLog.split(/\r?\n/).filter(Boolean).slice(1).every((line) => line.includes(',MISSING,')));
    const physicalGt = JSON.parse(fs.readFileSync(path.join(TEMP_PHYSICAL, 'ground-truth.json'), 'utf8'));
    check('physical ground truth confirmation reset', physicalGt.ownerConfirmed === false);
    const afterPhysicalClearDigital = { originals: dirHashes(path.join(TEMP_DIGITAL, 'originals')), files: fileHashes(TEMP_DIGITAL, ['capture-log.csv', 'ground-truth.json']) };
    check('physical Clear Test leaves digital test data unchanged', same(beforePhysicalClearDigital, afterPhysicalClearDigital));

    const after = snapshotReal();
    check('real physical Stage 1 originals unchanged', same(before.realPhysicalOriginals, after.realPhysicalOriginals));
    check('real physical Stage 1 files unchanged', same(before.realPhysicalFiles, after.realPhysicalFiles));
    check('real digital Stage 1 originals unchanged', same(before.realDigitalOriginals, after.realDigitalOriginals));
    check('real digital Stage 1 files unchanged', same(before.realDigitalFiles, after.realDigitalFiles));
    check('original nine p0-8 captures unchanged', same(before.p0Originals, after.p0Originals));
    check('original p0-8 evidence files unchanged', same(before.p0Files, after.p0Files));
    check('PDFs, ground truth, geometry and analyzers unchanged', same(before.config, after.config));

    // Fresh test after clearing.
    for (const [name, file] of [
      ['BUBBLE-ONLY-01.png', corrected],
      ['BUBBLE-ONLY-02.png', originalBubble],
      ['BUBBLE-ONLY-03.png', markerSheet],
    ]) {
      await upload(PHYSICAL_BASE, name, fs.readFileSync(file));
    }
    const confirm2 = await confirmPhysicalGroundTruth();
    check('physical ground truth re-confirmed after clear', confirm2.status === 200 && confirm2.body.canEvaluate === true);
    const freshPhysicalEval = await fetch(`${PHYSICAL_BASE}/api/evaluate`, { method: 'POST' });
    check('fresh physical test evaluates after clear', freshPhysicalEval.status === 200 && (await freshPhysicalEval.json()).ok === true);
    const freshDigitalUpload = await upload(DIGITAL_BASE, 'DIGITAL-REF-01.png', fs.readFileSync(corrected));
    check('fresh digital image imports after clear', freshDigitalUpload.status === 200);
    const freshDigitalEval = await fetch(`${DIGITAL_BASE}/api/evaluate`, { method: 'POST' });
    check('fresh digital test evaluates after clear', freshDigitalEval.status === 200 && (await freshDigitalEval.json()).ok === true);

    // Startup must not clear an existing fresh test.
    stop(physical); stop(digital);
    physical = startServer(path.join(REAL_PHYSICAL, 'owner-server.mjs'), REAL_PHYSICAL, { P0_8_STAGE_DIR: TEMP_PHYSICAL, P0_8_STAGE_ID: 'clear-test-physical', P0_8_TEST_MODE: '1', P0_8_PORT: String(PHYSICAL_PORT) });
    digital = startServer(path.join(REAL_DIGITAL, 'digital-owner-server.mjs'), REAL_DIGITAL, { P0_8_STAGE_DIR: TEMP_DIGITAL, P0_8_TEST_MODE: '1', P0_8_PORT: String(DIGITAL_PORT) });
    await Promise.all([waitFor(PHYSICAL_BASE), waitFor(DIGITAL_BASE)]);
    check('physical restart does not auto-clear imported files', fs.readdirSync(path.join(TEMP_PHYSICAL, 'originals')).length === 3);
    check('physical restart does not auto-clear results', fs.existsSync(path.join(TEMP_PHYSICAL, 'results.json')));
    check('digital restart does not auto-clear imported files', fs.readdirSync(path.join(TEMP_DIGITAL, 'originals')).length === 1);
    check('digital restart does not auto-clear results', fs.existsSync(path.join(TEMP_DIGITAL, 'results.json')));
  } finally {
    if (browser) await browser.close().catch(() => {});
    stop(physical); stop(digital);
    fs.rmSync(TEMP_PHYSICAL, { recursive: true, force: true });
    fs.rmSync(TEMP_DIGITAL, { recursive: true, force: true });
    fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  }

  console.log(failures ? `\n${failures} check(s) failed.` : '\nAll Clear Test checks passed; disposable fixtures removed.');
  process.exit(failures ? 1 : 0);
}

await main();
