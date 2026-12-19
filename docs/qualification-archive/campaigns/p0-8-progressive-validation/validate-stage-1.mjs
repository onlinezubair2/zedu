// Synthetic-only validation for the P0.8 Stage 1 workflow.
// It starts the real Stage 1 server in TEST MODE, exercises the three-slot
// workflow and analyzer, verifies the original nine-capture hashes are intact,
// then restores every stage file it touched.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAGE = process.env.P0_8_STAGE_DIR ? path.resolve(process.env.P0_8_STAGE_DIR) : path.dirname(HERE);
const STAGE_ID = process.env.P0_8_STAGE_ID || path.basename(STAGE);
const WORKSPACE = path.dirname(STAGE);
const STAGE1 = path.join(WORKSPACE, 'stage-1-bubble-only');
const ORIGINAL_SPIKE = path.resolve(STAGE, '..', '..', 'p0-8');
const REPO = 'D:/REA cloned apps/evalBee v2';
const require = createRequire(path.join(REPO, 'package.json'));
const PORT = Number(process.env.P0_8_TEST_PORT || 8851);
const BASE = `http://127.0.0.1:${PORT}`;
const ORIGINALS = path.join(STAGE, 'originals');
const FILES = ['capture-log.csv', 'ground-truth.json', 'capture-manifest.json', 'results.json', 'results.md', 'measurements.csv'];
const ORIGINAL_EVIDENCE = ['originals', 'capture-log.csv', 'capture-manifest.json', 'measurements.csv', 'results.json', 'results.md', 'owner-state.json'];

let failures = 0;
function check(label, condition, detail = '') {
  if (condition) console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`);
  else { failures += 1; console.error(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}
function shaBuffer(buffer) { return crypto.createHash('sha256').update(buffer).digest('hex'); }
function shaFile(file) { return shaBuffer(fs.readFileSync(file)); }
function collectHashes(root, names) {
  const out = {};
  for (const name of names) {
    const p = path.join(root, name);
    out[name] = fs.existsSync(p) && fs.statSync(p).isFile() ? shaFile(p) : null;
  }
  return out;
}
function collectDirectoryHashes(dir) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isFile()) out[name] = shaFile(p);
  }
  return out;
}
function restoreFiles(snapshot) {
  for (const [name, data] of Object.entries(snapshot)) {
    const p = path.join(STAGE, name);
    if (data === null) { if (fs.existsSync(p)) fs.rmSync(p, { force: true }); }
    else fs.writeFileSync(p, data);
  }
  for (const name of fs.readdirSync(ORIGINALS)) fs.rmSync(path.join(ORIGINALS, name), { force: true });
}

async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 30000) {
    try {
      const response = await fetch(`${BASE}/api/state`);
      if (response.ok) return;
    } catch { /* not up */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Stage 1 server did not start.');
}

async function upload(name, bytes) {
  const response = await fetch(`${BASE}/api/upload?name=${encodeURIComponent(name)}`, { method: 'POST', body: bytes });
  let body = null; try { body = await response.json(); } catch { body = null; }
  return { status: response.status, body };
}

async function confirmGroundTruth() {
  const state = await (await fetch(`${BASE}/api/state`)).json();
  const bubbles = Object.fromEntries(state.groundTruth.bubbles.map((bubble) => [bubble.label, bubble.expected]));
  const response = await fetch(`${BASE}/api/ground-truth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bubbles, confirm: true }),
  });
  return { status: response.status, body: await response.json() };
}

const FFMPEG = process.env.FFMPEG
  || (fs.existsSync('D:/Whisper/ffmpeg/bin/ffmpeg.exe') ? 'D:/Whisper/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg');

function makeJpegVariant(source, destination) {
  const result = spawnSync(FFMPEG, ['-y', '-i', source, '-q:v', '2', destination], { stdio: 'ignore', windowsHide: true });
  if (result.status !== 0 || !fs.existsSync(destination)) throw new Error(`ffmpeg could not create ${destination}`);
}

function makeBlankPng(destination) {
  const result = spawnSync(FFMPEG, ['-y', '-f', 'lavfi', '-i', 'color=c=white:s=900x1200', '-frames:v', '1', destination], { stdio: 'ignore', windowsHide: true });
  if (result.status !== 0 || !fs.existsSync(destination)) throw new Error(`ffmpeg could not create ${destination}`);
}

function evidenceSnapshot() {
  const files = collectHashes(ORIGINAL_SPIKE, ORIGINAL_EVIDENCE.filter((name) => name !== 'originals'));
  const stage1Files = collectHashes(STAGE1, ['capture-log.csv', 'capture-manifest.json', 'measurements.csv', 'results.json', 'results.md', 'ground-truth.json']);
  return {
    files,
    originals: collectDirectoryHashes(path.join(ORIGINAL_SPIKE, 'originals')),
    stage1Files,
    stage1Originals: collectDirectoryHashes(path.join(STAGE1, 'originals')),
  };
}

function compareEvidence(before, after) {
  return JSON.stringify(before) === JSON.stringify(after);
}

async function clearStage() {
  for (const name of fs.readdirSync(ORIGINALS)) fs.rmSync(path.join(ORIGINALS, name), { force: true });
  for (const name of ['capture-manifest.json', 'results.json', 'results.md', 'measurements.csv']) {
    const p = path.join(STAGE, name);
    if (fs.existsSync(p)) fs.rmSync(p, { force: true });
  }
}

async function main() {
  const beforeEvidence = evidenceSnapshot();
  const fileSnapshot = {};
  for (const name of FILES) {
    const p = path.join(STAGE, name);
    fileSnapshot[name] = fs.existsSync(p) ? fs.readFileSync(p) : null;
  }
  const originalStageOriginals = fs.readdirSync(ORIGINALS);
  if (originalStageOriginals.length) throw new Error('Stage 1 originals must be empty before the synthetic test.');

  const serverPath = path.join(WORKSPACE, 'stage-1-bubble-only', 'owner-server.mjs');
  const server = spawn(process.execPath, [serverPath], {
    cwd: path.dirname(serverPath),
    env: { ...process.env, P0_8_STAGE_DIR: STAGE, P0_8_STAGE_ID: STAGE_ID, P0_8_TEST_MODE: '1', P0_8_NO_OPEN: '1', P0_8_PORT: String(PORT) },
    stdio: 'ignore',
    windowsHide: true,
  });
  let browser = null;
  try {
    await waitForServer();
    const { chromium } = require('playwright');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
    check('Stage 1 page loads without script errors', pageErrors.length === 0, pageErrors.join('; '));
    check('Stage 1 shows three capture slots', (await page.locator('#slots .slot').count()) === 3);
    check('Stage 1 shows ten A-J ground-truth controls', (await page.locator('#groundTruth input[data-label]').count()) === 10);
    check('TEST MODE banner is visible', await page.locator('#testBanner').isVisible());
    check('evaluation starts disabled', await page.locator('#evaluate').isDisabled());
    check('ground truth starts unconfirmed', (await page.locator('#groundTruthStatus').textContent()).includes('NOT confirmed'));

    const state0 = await (await fetch(`${BASE}/api/state`)).json();
    const slotIds = state0.slots.map((slot) => slot.captureId);
    check('state reports three required slots', state0.totalRequired === 3, String(state0.totalRequired));
    check('state starts with no imported captures', state0.importedCount === 0);
    check('state cannot evaluate before imports/confirmation', state0.canEvaluate === false);

    const corrected = path.join(STAGE, 'print', 'bubble-sheet-corrected.png');
    const originalBubble = path.join(ORIGINAL_SPIKE, 'bubble-sheet.png');
    const jpegVariant = path.join(STAGE, 'test-fixture-variant.jpg');
    await makeJpegVariant(corrected, jpegVariant);

    const up1 = await upload(`${slotIds[0]}.png`, fs.readFileSync(corrected));
    const up2 = await upload(`${slotIds[1]}.png`, fs.readFileSync(originalBubble));
    const up3 = await upload(`${slotIds[2]}.jpg`, fs.readFileSync(jpegVariant));
    check('first synthetic capture accepted', up1.status === 200 && up1.body?.ok === true);
    check('second synthetic capture accepted', up2.status === 200 && up2.body?.ok === true);
    check('third synthetic capture accepted', up3.status === 200 && up3.body?.ok === true);
    check('imports preserve SHA-256', up1.body?.sha256 === shaFile(path.join(ORIGINALS, `${slotIds[0]}.png`)));

    const conflict = await upload(`${slotIds[0]}.png`, fs.readFileSync(originalBubble));
    check('existing slot name with different bytes is refused', conflict.status === 409);
    check('conflict does not overwrite the existing file', shaFile(path.join(ORIGINALS, `${slotIds[0]}.png`)) === up1.body.sha256);

    const duplicate = await upload('duplicate-extra.png', fs.readFileSync(originalBubble));
    let duplicateState = await (await fetch(`${BASE}/api/state`)).json();
    check('different filename with duplicate content is detected', duplicate.status === 200 && duplicateState.duplicates.length === 1);
    check('duplicate content blocks evaluation', duplicateState.canEvaluate === false);
    fs.rmSync(path.join(ORIGINALS, 'duplicate-extra.png'), { force: true });

    let state1 = await (await fetch(`${BASE}/api/state`)).json();
    check('all three imports are visible', state1.importedCount === 3);
    check('all three photographs present but evaluation still blocked by ground truth', state1.canEvaluate === false);

    const confirmed = await confirmGroundTruth();
    check('ground truth confirmation succeeds', confirmed.status === 200 && confirmed.body.canEvaluate === true);
    check('ground truth is marked owner-confirmed', confirmed.body.groundTruth.ownerConfirmed === true);
    check('evaluation becomes enabled after 3/3 + confirmation', confirmed.body.canEvaluate === true);

    const evalResponse = await fetch(`${BASE}/api/evaluate`, { method: 'POST' });
    const evalBody = await evalResponse.json();
    check('synthetic Stage 1 evaluation runs', evalResponse.status === 200 && evalBody.ok === true);
    check('synthetic evaluation has 3 usable images', evalBody.results?.overall?.usability?.usable === 3);
    check('synthetic evaluation reports 30/30 bubbles', evalBody.results?.overall?.correct === 30 && evalBody.results?.overall?.totalBubbleDecisions === 30);
    check('synthetic evaluation has zero physical evidence', evalBody.results?.overall?.evidence?.physical === 0);
    check('synthetic evaluation labels three synthetic images', evalBody.results?.overall?.evidence?.synthetic === 3);
    check('synthetic evaluation does not claim P0.8 PASS', !String(evalBody.results?.classification || '').includes('P0.8 PASS'));
    check('Stage 1 results markdown is produced', typeof evalBody.md === 'string' && evalBody.md.includes('Stage 1'));

    await clearStage();
    const blank = path.join(STAGE, 'test-fixture-blank.png');
    makeBlankPng(blank);
    await upload(`${slotIds[0]}.png`, fs.readFileSync(corrected));
    await upload(`${slotIds[1]}.png`, fs.readFileSync(originalBubble));
    await upload(`${slotIds[2]}.png`, fs.readFileSync(blank));
    await confirmGroundTruth();
    const inconclusiveResponse = await fetch(`${BASE}/api/evaluate`, { method: 'POST' });
    const inconclusiveBody = await inconclusiveResponse.json();
    check('two-usable + one-unusable evaluation runs', inconclusiveResponse.status === 200 && inconclusiveBody.ok === true);
    check('overall result is INCONCLUSIVE when fewer than three are usable', String(inconclusiveBody.results?.classification || '').includes('INCONCLUSIVE'));
    check('usable-image results are not suppressed', inconclusiveBody.results?.captures?.some((capture) => capture.usable && capture.correct === 10));
    check('unusable image explains the technical reason', inconclusiveBody.results?.captures?.some((capture) => !capture.usable && String(capture.unusableReason || '').length > 0));

    for (const name of ['test-fixture-variant.jpg', 'test-fixture-blank.png']) {
      const p = path.join(STAGE, name);
      if (fs.existsSync(p)) fs.rmSync(p, { force: true });
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.kill();
    await new Promise((resolve) => setTimeout(resolve, 500));
    restoreFiles(fileSnapshot);
    for (const name of ['test-fixture-variant.jpg', 'test-fixture-blank.png']) {
      const p = path.join(STAGE, name);
      if (fs.existsSync(p)) fs.rmSync(p, { force: true });
    }
  }

  const afterEvidence = evidenceSnapshot();
  check('original nine capture hashes are unchanged', compareEvidence(beforeEvidence.originals, afterEvidence.originals));
  check('original p0-8 evidence files are unchanged', compareEvidence(beforeEvidence.files, afterEvidence.files));
  check('original Stage 1 photographs are unchanged', compareEvidence(beforeEvidence.stage1Originals, afterEvidence.stage1Originals));
  check('original Stage 1 results and manifest are unchanged', compareEvidence(beforeEvidence.stage1Files, afterEvidence.stage1Files));

  console.log(failures ? `\n${failures} check(s) failed.` : '\nAll Stage 1 synthetic checks passed; stage files were restored.');
  process.exit(failures ? 1 : 0);
}

await main();
