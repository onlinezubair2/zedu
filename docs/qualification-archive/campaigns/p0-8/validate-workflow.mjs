// P0.8 owner workflow validation (synthetic fixtures only, TEST MODE).
// Starts the real launcher with P0_8_TEST_MODE=1, exercises upload, duplicate,
// invalid, assignment and analysis, then restores every file it touched.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPIKE = path.dirname(HERE);
const REPO = path.resolve(SPIKE, '..', '..', 'evalBee v2');
const require = createRequire(path.join(REPO, 'package.json'));
const ORIGINALS = path.join(SPIKE, 'originals');
const BASE = 'http://127.0.0.1:8840';
const FILES = ['capture-log.csv', 'capture-manifest.json', 'owner-state.json', 'results.json', 'results.md', 'measurements.csv', 'synthetic-selfcheck.json'];
const PNG_1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

let failures = 0;
function check(label, condition, detail = '') {
  if (condition) console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`);
  else { failures += 1; console.error(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}

function sha(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }

function backup() {
  const originals = fs.readdirSync(ORIGINALS, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
  const files = {};
  for (const name of FILES) {
    const p = path.join(SPIKE, name);
    files[name] = fs.existsSync(p) ? fs.readFileSync(p) : null;
  }
  return { originals, files };
}

function restore(state) {
  for (const name of fs.readdirSync(ORIGINALS)) {
    if (!state.originals.includes(name)) fs.rmSync(path.join(ORIGINALS, name), { force: true });
  }
  for (const name of state.originals) {
    if (!fs.existsSync(path.join(ORIGINALS, name))) {
      console.error(`RESTORE WARNING: original ${name} was removed by the test and cannot be restored`);
    }
  }
  for (const [name, data] of Object.entries(state.files)) {
    const p = path.join(SPIKE, name);
    if (data === null) { if (fs.existsSync(p)) fs.rmSync(p, { force: true }); }
    else fs.writeFileSync(p, data);
  }
}

async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 30000) {
    try {
      const res = await fetch(`${BASE}/api/state`);
      if (res.ok) return;
    } catch { /* not up */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('The owner workflow server did not start.');
}

async function upload(name, bytes) {
  const res = await fetch(`${BASE}/api/upload?name=${encodeURIComponent(name)}`, { method: 'POST', body: bytes });
  let body = null; try { body = await res.json(); } catch { body = null; }
  return { status: res.status, body };
}

async function main() {
  const before = backup();
  check('launcher exists', fs.existsSync(path.join(SPIKE, 'START-P0-8.cmd')));
  const launcher = spawn('cmd', ['/c', 'START-P0-8.cmd'], {
    cwd: SPIKE,
    env: { ...process.env, P0_8_NO_OPEN: '1', P0_8_TEST_MODE: '1' },
    stdio: 'ignore',
    windowsHide: true,
  });
  try {
    await waitForServer();
    {
      const { chromium } = require('playwright');
      const browser = await chromium.launch({ headless: true });
      try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(900);
        check('owner page loads without script errors', errors.length === 0, errors.join('; '));
        check('owner page shows 24 capture slots', (await page.locator('#captureList .slot').count()) === 24);
        check('status starts INCOMPLETE', (await page.locator('#statusPill').textContent()).includes('INCOMPLETE'));
        check('TEST MODE banner is visible', await page.locator('#testBanner').isVisible());
        check('licence panel shows RETAIN_CONDITIONAL', (await page.locator('#licenceSummary').textContent()).includes('RETAIN_CONDITIONAL'));
      } finally {
        await browser.close();
      }
    }
    const state0 = await (await fetch(`${BASE}/api/state`)).json();
    check('test mode is visible', state0.testMode === true);
    check('full dataset expects 24 captures', state0.totalRequired === 24, String(state0.totalRequired));

    const marker = fs.readFileSync(path.join(SPIKE, 'marker-sheet.png'));
    const bubble = fs.readFileSync(path.join(SPIKE, 'bubble-sheet.png'));

    const up1 = await upload('P1-PRN1-DAY-1.png', marker);
    check('marker sheet upload accepted', up1.status === 200 && up1.body?.ok === true);
    const up2 = await upload('P1-PRN1-DAY-2.png', bubble);
    check('bubble sheet upload accepted', up2.status === 200 && up2.body?.ok === true);
    const up3 = await upload('phone-photo.png', PNG_1x1);
    check('unmatched upload accepted', up3.status === 200 && up3.body?.ok === true);

    const duplicate = await upload('P1-PRN1-DAY-3.png', bubble);
    check('different file with an expected name accepted', duplicate.status === 200);
    const dupState = await (await fetch(`${BASE}/api/state`)).json();
    check('duplicate content detected', dupState.duplicates.length === 1 && dupState.duplicates[0].captureId === 'P1-PRN1-DAY-3');
    check('analysis blocked while duplicate exists', dupState.canAnalyze === false);
    fs.rmSync(path.join(ORIGINALS, 'P1-PRN1-DAY-3.png'), { force: true });

    const invalid = await upload('not-an-image.png', Buffer.from('this is not a png'));
    check('invalid image rejected before storing', invalid.status === 400);

    const assign = await fetch(`${BASE}/api/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: 'phone-photo.png', captureId: 'P1-PRN1-TUBE-1' }),
    });
    const assignBody = await assign.json();
    check('unmatched file assigned to a missing slot', assign.status === 200 && assignBody.ok === true);
    const afterAssign = await (await fetch(`${BASE}/api/state`)).json();
    check('assigned slot is now present', afterAssign.slots.find((s) => s.captureId === 'P1-PRN1-TUBE-1')?.present === true);
    check('accepted files keep their SHA-256', afterAssign.slots.find((s) => s.captureId === 'P1-PRN1-DAY-1')?.sha256 === sha(path.join(ORIGINALS, 'P1-PRN1-DAY-1.png')));
    check('analysis is blocked until provenance is confirmed', afterAssign.canAnalyze === false);
    const confirmRes = await fetch(`${BASE}/api/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provenanceConfirmed: true }),
    });
    const confirmedState = await confirmRes.json();
    check('provenance confirmation enables analysis', confirmRes.status === 200 && confirmedState.canAnalyze === true);

    const analysis = await fetch(`${BASE}/api/analyze`, { method: 'POST' });
    const analysisBody = await analysis.json();
    check('analysis runs through the UI API', analysis.status === 200 && analysisBody.ok === true);
    check('synthetic fixtures are not physical evidence', analysisBody.results?.criteria?.evidence?.physical === 0);
    check('synthetic test rows are counted separately', (analysisBody.results?.criteria?.evidence?.test ?? 0) >= 1);
    check('missing real captures cannot produce PASS', String(analysisBody.results?.classification || '').includes('CONDITIONAL'));
    check('results markdown was produced', typeof analysisBody.md === 'string' && analysisBody.md.includes('Classification'));
    check('original marker upload was not modified', sha(path.join(ORIGINALS, 'P1-PRN1-DAY-1.png')) === sha(path.join(SPIKE, 'marker-sheet.png')));
    check('original bubble upload was not modified', sha(path.join(ORIGINALS, 'P1-PRN1-DAY-2.png')) === sha(path.join(SPIKE, 'bubble-sheet.png')));
  } finally {
    spawnSync('taskkill', ['/pid', String(launcher.pid), '/T', '/F'], { stdio: 'ignore' });
    restore(before);
  }

  console.log(failures ? `\n${failures} check(s) failed.` : '\nAll owner-workflow checks passed; test files were restored.');
  process.exit(failures ? 1 : 0);
}

await main();

