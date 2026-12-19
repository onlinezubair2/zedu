// Synthetic-only validation for the P0.8 digital-reference workflow.
// Verifies digital results cannot contaminate physical Stage 1 or p0-8 evidence.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAGE = path.dirname(HERE);
const WORKSPACE = path.dirname(STAGE);
const PHYSICAL = path.join(WORKSPACE, 'stage-1-bubble-only');
const ORIGINAL_SPIKE = path.resolve(STAGE, '..', '..', 'p0-8');
const REPO = 'D:/REA cloned apps/evalBee v2';
const require = createRequire(path.join(REPO, 'package.json'));
const PORT = Number(process.env.P0_8_TEST_PORT || 8853);
const BASE = `http://127.0.0.1:${PORT}`;
const ORIGINALS = path.join(STAGE, 'originals');
const FILES = ['capture-manifest.json', 'results.json', 'results.md', 'measurements.csv'];
const PHYSICAL_FILES = ['capture-log.csv', 'capture-manifest.json', 'measurements.csv', 'results.json', 'results.md', 'ground-truth.json'];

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
function snapshot() {
  return {
    physicalOriginals: dirHashes(path.join(PHYSICAL, 'originals')),
    physicalFiles: fileHashes(PHYSICAL, PHYSICAL_FILES),
    spikeOriginals: dirHashes(path.join(ORIGINAL_SPIKE, 'originals')),
    spikeFiles: fileHashes(ORIGINAL_SPIKE, ['capture-manifest.json', 'measurements.csv', 'results.json', 'results.md', 'capture-log.csv', 'owner-state.json']),
  };
}
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 30000) {
    try { const r = await fetch(`${BASE}/api/state`); if (r.ok) return; } catch { /* not up */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Digital-reference server did not start.');
}
async function upload(name, bytes) {
  const r = await fetch(`${BASE}/api/upload?name=${encodeURIComponent(name)}`, { method: 'POST', body: bytes });
  let body = null; try { body = await r.json(); } catch { body = null; }
  return { status: r.status, body };
}

async function main() {
  const before = snapshot();
  const stageFiles = {};
  for (const name of FILES) {
    const p = path.join(STAGE, name);
    stageFiles[name] = fs.existsSync(p) ? fs.readFileSync(p) : null;
  }
  if (fs.readdirSync(ORIGINALS).length) throw new Error('Digital originals must be empty before the synthetic test.');

  const server = spawn(process.execPath, [path.join(STAGE, 'digital-owner-server.mjs')], {
    cwd: STAGE,
    env: { ...process.env, P0_8_TEST_MODE: '1', P0_8_NO_OPEN: '1', P0_8_PORT: String(PORT) },
    stdio: 'ignore',
    windowsHide: true,
  });
  let browser = null;
  try {
    await waitForServer();
    const { chromium } = require('playwright');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    check('digital page loads without script errors', errors.length === 0, errors.join('; '));
    check('digital workspace shows one slot', (await page.locator('#slots .slot').count()) === 1);
    check('digital ground truth shows ten bubbles', (await page.locator('#groundTruth .gt-item').count()) === 10);
    check('digital test-mode banner is visible', await page.locator('#testBanner').isVisible());
    check('digital evaluation starts disabled', await page.locator('#evaluate').isDisabled());

    const state0 = await (await fetch(`${BASE}/api/state`)).json();
    check('digital state reports one required slot', state0.totalRequired === 1);
    check('digital state starts with no imports', state0.importedCount === 0);
    check('digital state cannot evaluate before import', state0.canEvaluate === false);
    check('digital evidence class is DIGITAL_REFERENCE_TEST', state0.evidenceClass === 'DIGITAL_REFERENCE_TEST');

    const source = path.join(STAGE, 'print', 'bubble-sheet-corrected.png');
    const up1 = await upload('DIGITAL-REF-01.png', fs.readFileSync(source));
    check('synthetic digital reference accepted', up1.status === 200 && up1.body?.ok === true);
    const state1 = await (await fetch(`${BASE}/api/state`)).json();
    check('one digital import is visible', state1.importedCount === 1);
    check('digital evaluation is enabled after import', state1.canEvaluate === true);
    check('digital import preserves SHA-256', state1.slots[0].sha256 === up1.body.sha256);

    const conflict = await upload('DIGITAL-REF-01.png', fs.readFileSync(path.join(ORIGINAL_SPIKE, 'bubble-sheet.png')));
    check('occupied digital slot rejects different bytes', conflict.status === 409);
    check('rejected import does not overwrite digital evidence', shaFile(path.join(ORIGINALS, 'DIGITAL-REF-01.png')) === up1.body.sha256);

    const evalResponse = await fetch(`${BASE}/api/evaluate`, { method: 'POST' });
    const evalBody = await evalResponse.json();
    check('synthetic digital evaluation runs', evalResponse.status === 200 && evalBody.ok === true);
    check('digital results use DIGITAL_REFERENCE_TEST', evalBody.results?.evidenceClass === 'DIGITAL_REFERENCE_TEST');
    check('digital results are not physical validation', evalBody.results?.physicalValidation === false);
    check('digital alignment is supported', evalBody.results?.alignment?.supported === true);
    check('digital alignment uses known page geometry', evalBody.results?.alignment?.mode === 'digital-page-scale');
    check('digital marker detection is not used', evalBody.results?.alignment?.markerDetectionUsed === false);
    check('all ten digital bubbles are reported', evalBody.results?.bubbles?.length === 10);
    check('synthetic digital reference is 10/10', evalBody.results?.overall?.correct === 10);
    check('digital results markdown is produced', typeof evalBody.md === 'string' && evalBody.md.includes('DIGITAL_REFERENCE_TEST'));
    check('digital results file is in the digital workspace', fs.existsSync(path.join(STAGE, 'results.json')));
    check('digital results do not claim P0.8 PASS', !String(evalBody.results?.classification || '').includes('P0.8 PASS'));

    const physicalResult = path.join(PHYSICAL, 'results.json');
    check('physical Stage 1 results remain present', fs.existsSync(physicalResult));
    check('physical Stage 1 results were not overwritten', same(before.physicalFiles, fileHashes(PHYSICAL, PHYSICAL_FILES)));
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.kill();
    await new Promise((resolve) => setTimeout(resolve, 500));
    for (const name of fs.readdirSync(ORIGINALS)) fs.rmSync(path.join(ORIGINALS, name), { force: true });
    for (const [name, data] of Object.entries(stageFiles)) {
      const p = path.join(STAGE, name);
      if (data === null) { if (fs.existsSync(p)) fs.rmSync(p, { force: true }); }
      else fs.writeFileSync(p, data);
    }
  }

  const after = snapshot();
  check('physical Stage 1 original photos are unchanged', same(before.physicalOriginals, after.physicalOriginals));
  check('physical Stage 1 results/manifest are unchanged', same(before.physicalFiles, after.physicalFiles));
  check('original nine p0-8 captures are unchanged', same(before.spikeOriginals, after.spikeOriginals));
  check('original p0-8 evidence files are unchanged', same(before.spikeFiles, after.spikeFiles));

  console.log(failures ? `\n${failures} check(s) failed.` : '\nAll digital-reference synthetic checks passed; digital files were restored.');
  process.exit(failures ? 1 : 0);
}

await main();
