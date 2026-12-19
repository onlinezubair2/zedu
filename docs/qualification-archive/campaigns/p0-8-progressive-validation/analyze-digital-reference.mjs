// P0.8 Stage 1 digital-reference analyzer.
// Digital page-scale alignment only. No marker detection, camera metadata,
// physical DPI gate, or physical reprojection gate.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAGE = process.env.P0_8_STAGE_DIR ? path.resolve(process.env.P0_8_STAGE_DIR) : path.dirname(HERE);
const REPO = 'D:/REA cloned apps/evalBee v2';
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright');

const MANIFEST = path.join(STAGE, 'capture-manifest.json');
const GROUND_TRUTH = path.join(STAGE, 'ground-truth.json');
const GEOMETRY = path.join(STAGE, 'geometry.json');
const MEASUREMENTS = path.join(STAGE, 'measurements.csv');
const RESULTS = path.join(STAGE, 'results.json');
const RESULTS_MD = path.join(STAGE, 'results.md');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

function readJson(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function csvCell(value) {
  if (value === undefined || value === null) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      const p = decodeURIComponent(url.pathname);
      let file = null;
      if (p === '/geometry.json') file = GEOMETRY;
      else if (p === '/ground-truth.json') file = GROUND_TRUTH;
      else if (p.startsWith('/originals/')) file = path.join(STAGE, 'originals', p.slice('/originals/'.length));
      else if (p.startsWith('/analysis/')) file = path.join(HERE, p.slice('/analysis/'.length));
      if (!file) { res.writeHead(404); res.end('not found'); return; }
      const normalized = path.resolve(file);
      const allowed = normalized === path.resolve(GEOMETRY)
        || normalized === path.resolve(GROUND_TRUTH)
        || normalized.startsWith(path.resolve(STAGE, 'originals'))
        || normalized.startsWith(path.resolve(HERE));
      if (!allowed || !fs.existsSync(normalized) || !fs.statSync(normalized).isFile()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(normalized).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(normalized).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function writeOutputs(report, bubbles) {
  const header = ['captureId', 'evidenceClass', 'label', 'expected', 'fillRatio', 'recognized', 'classification', 'outlinePresent', 'regionInside'];
  const lines = [header.join(',')];
  for (const bubble of bubbles) {
    lines.push(header.map((key) => csvCell(bubble[key])).join(','));
  }
  fs.writeFileSync(MEASUREMENTS, `${lines.join('\r\n')}\r\n`);
  fs.writeFileSync(RESULTS, `${JSON.stringify(report, null, 2)}\n`);

  const md = [];
  md.push('# P0.8 Stage 1 — Digital Reference Test');
  md.push('');
  md.push(`Generated: ${report.generatedAt}`);
  md.push('');
  md.push(`**Evidence class: ${report.evidenceClass}**`);
  md.push('');
  md.push(`**Classification: ${report.classification}**`);
  md.push('');
  md.push(`Alignment mode: ${report.alignment.mode}`);
  md.push('');
  md.push(`Alignment supported: ${report.alignment.supported ? 'yes' : 'NO'}`);
  if (!report.alignment.supported) md.push(`Reason: ${report.alignment.reason}`);
  md.push('');
  md.push(`Image: ${report.image.width}×${report.image.height}; pixels/mm ${report.alignment.pixelsPerMm.toFixed(4)}; effective DPI diagnostic ${report.alignment.effectiveDpiDiagnostic.toFixed(2)}.`);
  md.push('');
  md.push('| Bubble | Expected | Fill ratio | Recognized | Result |');
  md.push('|---|---|---:|---|---|');
  for (const bubble of bubbles) {
    md.push(`| ${bubble.label} | ${bubble.expected} | ${bubble.fillRatio == null ? 'n/a' : bubble.fillRatio.toFixed(4)} | ${bubble.recognized || 'n/a'} | ${bubble.classification} |`);
  }
  md.push('');
  md.push(`Correct / incorrect / review: ${report.overall.correct} / ${report.overall.incorrect} / ${report.overall.review}`);
  md.push('');
  md.push('## Boundaries');
  md.push('');
  md.push('- This is `DIGITAL_REFERENCE_TEST`, not physical validation.');
  md.push('- No marker detection, camera metadata, physical DPI gate, or physical reprojection gate is used.');
  md.push('- Bubble sampling and fill thresholds are unchanged.');
  md.push('- Digital results are stored separately and cannot overwrite physical Stage 1 results.');
  fs.writeFileSync(RESULTS_MD, `${md.join('\n')}\n`);
}

async function main() {
  const groundTruth = readJson(GROUND_TRUTH);
  const manifest = readJson(MANIFEST);
  if (!groundTruth || !Array.isArray(groundTruth.bubbles) || groundTruth.bubbles.length !== 10) {
    throw new Error('Digital ground truth must contain ten A-J states.');
  }
  if (!manifest || !Array.isArray(manifest.captures) || manifest.captures.length !== 1) {
    throw new Error('Digital reference manifest must contain exactly one imported capture.');
  }
  const capture = manifest.captures[0];
  const expectedByLabel = Object.fromEntries(groundTruth.bubbles.map((bubble) => [bubble.label, bubble.expected]));
  const serverInfo = await startServer();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(180000);
  let result;
  try {
    const url = `http://127.0.0.1:${serverInfo.port}/analysis/digital-harness.html?image=${encodeURIComponent(`/originals/${path.basename(capture.file)}`)}&geometry=/geometry.json`;
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__result || window.__error, null, { timeout: 180000 });
    const payload = await page.evaluate(() => ({ result: window.__result, error: window.__error }));
    if (payload.error) throw new Error(payload.error);
    result = payload.result;
  } finally {
    await browser.close();
    serverInfo.server.close();
  }

  const bubbles = [];
  let correct = 0;
  let incorrect = 0;
  let review = 0;
  const alignmentSupported = result.alignmentSupported === true
    && result.bubbles?.length === 10
    && result.allRegionsInside === true;
  if (alignmentSupported) {
    for (const bubble of result.bubbles) {
      const expected = expectedByLabel[bubble.label];
      let classification = 'correct';
      if (bubble.decision === 'review') classification = 'review';
      else if (bubble.decision !== expected) classification = 'incorrect';
      if (classification === 'correct') correct += 1;
      else if (classification === 'review') review += 1;
      else incorrect += 1;
      bubbles.push({
        captureId: capture.captureId,
        evidenceClass: 'DIGITAL_REFERENCE_TEST',
        label: bubble.label,
        expected,
        fillRatio: Number(bubble.fillRatio?.toFixed(6)),
        recognized: bubble.decision,
        classification,
        outlinePresent: Boolean(bubble.outlinePresent),
        regionInside: Boolean(bubble.regionInside),
      });
    }
  }

  const classification = alignmentSupported
    ? 'DIGITAL REFERENCE TEST COMPLETE — OWNER REVIEW'
    : 'ALIGNMENT_UNSUPPORTED — NO BUBBLE MEASUREMENTS';
  const report = {
    schema: 'zedu-p0-8-digital-reference-results/v1',
    stage: 'stage-1-digital-reference',
    evidenceClass: 'DIGITAL_REFERENCE_TEST',
    digitalReferenceTest: true,
    physicalValidation: false,
    generatedAt: new Date().toISOString(),
    classification,
    groundTruth: {
      source: groundTruth.source,
      bubbles: groundTruth.bubbles,
    },
    capture: {
      captureId: capture.captureId,
      evidenceClass: capture.evidenceClass,
      file: capture.file,
      width: result.image?.width ?? null,
      height: result.image?.height ?? null,
      sha256: sha256File(path.join(STAGE, capture.file)),
    },
    image: result.image,
    alignment: {
      mode: result.alignmentMode,
      supported: alignmentSupported,
      reason: alignmentSupported ? null : (result.alignmentReason || 'all ten bubble regions were not available'),
      pageMm: result.pageMm,
      imageAspectRatio: result.imageAspectRatio,
      pageAspectRatio: result.pageAspectRatio,
      aspectRatioError: result.aspectRatioError,
      scaleX: result.scaleX,
      scaleY: result.scaleY,
      pixelsPerMm: result.pixelsPerMm,
      effectiveDpiDiagnostic: result.effectiveDpiDiagnostic,
      markerDetectionUsed: false,
      cameraMetadata: null,
    },
    otsuThreshold: result.otsuThreshold,
    bubbles,
    overall: {
      bubblesTotal: bubbles.length,
      correct,
      incorrect,
      review,
      accuracy: bubbles.length ? correct / bubbles.length : null,
    },
  };
  writeOutputs(report, bubbles);
  console.log(`Digital reference: ${classification}`);
  console.log(`bubbles ${bubbles.length}; correct ${correct}, incorrect ${incorrect}, review ${review}`);
}

await main();
