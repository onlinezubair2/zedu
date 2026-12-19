// P0.8 Stage 1 bubble-only analyzer.
// Reuses the existing marker/homography/bubble measurement logic and the
// production-built aruco bundle from the original p0-8 spike. It never writes
// outside stage-1-bubble-only and never changes thresholds or recognition code.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAGE = process.env.P0_8_STAGE_DIR ? path.resolve(process.env.P0_8_STAGE_DIR) : path.dirname(HERE);
const STAGE_ID = process.env.P0_8_STAGE_ID || path.basename(STAGE);
const CODE_ANALYSIS = HERE;
const ORIGINAL_SPIKE = path.resolve(STAGE, '..', '..', 'p0-8');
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

function startServer(evalGeometry) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      const p = decodeURIComponent(url.pathname);
      let file = null;
      if (p === '/geometry.json') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(`${JSON.stringify(evalGeometry, null, 2)}\n`);
        return;
      }
      if (p.startsWith('/originals/')) file = path.join(STAGE, 'originals', p.slice('/originals/'.length));
      else if (p.startsWith('/analysis/')) file = path.join(CODE_ANALYSIS, p.slice('/analysis/'.length));
      else if (p.startsWith('/shared/analysis/')) file = path.join(ORIGINAL_SPIKE, 'analysis', p.slice('/shared/analysis/'.length));
      else if (p === '/ground-truth.json') file = GROUND_TRUTH;
      if (!file) { res.writeHead(404); res.end('not found'); return; }
      const normalized = path.resolve(file);
      const allowed = normalized.startsWith(path.resolve(STAGE, 'originals'))
        || normalized.startsWith(path.resolve(CODE_ANALYSIS))
        || normalized.startsWith(path.resolve(ORIGINAL_SPIKE, 'analysis'));
      if (!allowed || !fs.existsSync(normalized) || !fs.statSync(normalized).isFile()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(normalized).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(normalized).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function measureCapture(page, base, capture) {
  const imageUrl = `${base}/analysis/stage-harness.html?image=${encodeURIComponent(`/originals/${path.basename(capture.file)}`)}&geometry=/geometry.json&sheet=bubble`;
  await page.goto(imageUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__result || window.__error, null, { timeout: 180000 });
  const payload = await page.evaluate(() => ({ result: window.__result, error: window.__error }));
  if (payload.error) return { error: payload.error };
  return payload.result;
}

function unusableReason(result) {
  if (result.error) return `measurement error: ${result.error}`;
  if (!result.allFourMarkers || !result.markerIdsCorrect) return 'four expected markers not detected';
  if (!result.homographyAvailable) return 'homography unavailable';
  if (result.residualAt300Dpi == null) return 'reprojection residual unavailable';
  if (result.residualAt300Dpi > 2) return `reprojection ${result.residualAt300Dpi.toFixed(2)} px exceeds 2 px at 300 dpi`;
  if (!result.allRegionsInside) return 'bubble sample regions fall outside the image';
  if (!Array.isArray(result.bubbles) || result.bubbles.length !== 10) return 'ten bubble regions were not produced';
  return null;
}

function compareBubbles(result, expectedByLabel) {
  const bubbles = [];
  let correct = 0;
  let incorrect = 0;
  let review = 0;
  for (const bubble of result.bubbles) {
    const expected = expectedByLabel[bubble.label];
    let classification = 'correct';
    if (bubble.decision === 'review') classification = 'review';
    else if (bubble.decision !== expected) classification = 'incorrect';
    if (classification === 'correct') correct += 1;
    else if (classification === 'review') review += 1;
    else incorrect += 1;
    bubbles.push({
      label: bubble.label,
      expected,
      recognized: bubble.decision,
      fillRatio: Number(bubble.fillRatio?.toFixed(4)),
      ringDarkRatio: Number(bubble.ringDarkRatio?.toFixed(4)),
      outlinePresent: Boolean(bubble.outlinePresent),
      regionInside: Boolean(bubble.regionInside),
      classification,
    });
  }
  return { bubbles, correct, incorrect, review, accuracy: correct / 10 };
}

function writeOutputs(report, rows) {
  const header = [
    'captureId', 'evidenceClass', 'status', 'usable', 'unusableReason', 'width', 'height', 'sha256',
    'effectiveDpi', 'effectiveDpiVertical', 'detectedIds', 'residualAt300Dpi', 'allFourMarkers',
    'homographyAvailable', 'allRegionsInside', 'outlinesDetected', 'bubblesTotal', 'correct',
    'incorrect', 'review', 'accuracy', 'notes',
  ];
  const lines = [header.join(',')];
  for (const row of rows) lines.push(header.map((key) => csvCell(row[key])).join(','));
  fs.writeFileSync(MEASUREMENTS, `${lines.join('\r\n')}\r\n`);

  fs.writeFileSync(RESULTS, `${JSON.stringify(report, null, 2)}\n`);

  const md = [];
  md.push('# P0.8 Stage 1 — Bubble-only results');
  md.push('');
  md.push(`Generated: ${report.generatedAt}`);
  md.push('');
  md.push(`**Classification: ${report.classification}**`);
  md.push('');
  md.push(`Ground truth confirmed: ${report.groundTruth.ownerConfirmed ? 'yes' : 'NO'}`);
  md.push('');
  md.push('| Capture | Status | DPI (diagnostic) | Markers / residual | Outlines | Correct / incorrect / review |');
  md.push('|---|---|---:|---|---:|---|');
  for (const row of rows) {
    md.push(`| ${row.captureId} | ${row.usable ? 'USABLE' : `TECHNICALLY UNUSABLE — ${row.unusableReason || 'unknown'}`} | ${row.effectiveDpi == null ? 'n/a' : Number(row.effectiveDpi).toFixed(2)} | ${row.detectedIds || 'n/a'} / ${row.residualAt300Dpi == null ? 'n/a' : Number(row.residualAt300Dpi).toFixed(2)} px | ${row.outlinesDetected ?? 'n/a'}/10 | ${row.usable ? `${row.correct} / ${row.incorrect} / ${row.review}` : 'not evaluated'} |`);
  }
  md.push('');
  md.push('## Overall');
  md.push('');
  md.push(`- Technically usable images: ${report.overall.usability.usable}/${report.overall.usability.total}`);
  md.push(`- Bubble accuracy over usable images: ${report.overall.accuracy == null ? 'not available' : `${(report.overall.accuracy * 100).toFixed(2)}%`}`);
  md.push(`- Correct / incorrect / review: ${report.overall.correct} / ${report.overall.incorrect} / ${report.overall.review}`);
  md.push(`- Consistency across usable images: ${report.overall.consistent == null ? 'not available' : (report.overall.consistent ? 'consistent correct counts' : 'different correct counts')}`);
  md.push('');
  md.push('## Boundaries');
  md.push('');
  md.push('- Markers are used only to locate the bubble row. Marker detection is not a Stage 1 acceptance criterion.');
  md.push('- Effective DPI is diagnostic only. The 200 DPI production gate is not applied to Stage 1.');
  md.push('- No recognition threshold, geometry, marker detection, homography or production code was changed.');
  md.push('- Stage 1 is not full P0.8 acceptance. Stages 2–4 remain inactive.');
  if (report.overall.usability.usable < 3) md.push('- Fewer than three images are technically usable: overall result is INCONCLUSIVE.');
  fs.writeFileSync(RESULTS_MD, `${md.join('\n')}\n`);
}

async function main() {
  const groundTruth = readJson(GROUND_TRUTH);
  if (!groundTruth || groundTruth.ownerConfirmed !== true) {
    throw new Error('Ground truth is not owner-confirmed. Evaluation is blocked.');
  }
  const manifest = readJson(MANIFEST);
  if (!manifest || !Array.isArray(manifest.captures) || manifest.captures.length !== 3) {
    throw new Error('Stage 1 manifest must contain exactly three imported captures.');
  }
  const expectedByLabel = Object.fromEntries(groundTruth.bubbles.map((bubble) => [bubble.label, bubble.expected]));
  const baseGeometry = readJson(GEOMETRY);
  const evalGeometry = {
    ...baseGeometry,
    bubbles: baseGeometry.bubbles.map((bubble) => ({ ...bubble, filled: expectedByLabel[bubble.label] === 'filled' })),
  };

  const { server, port } = await startServer(evalGeometry);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(180000);
  const base = `http://127.0.0.1:${port}`;
  const captures = [];
  const rows = [];
  try {
    for (const capture of manifest.captures) {
      const filePath = path.join(STAGE, capture.file);
      const sha256 = fs.existsSync(filePath) ? sha256File(filePath) : capture.sha256;
      const result = await measureCapture(page, base, capture);
      const reason = unusableReason(result);
      const usable = !reason;
      const compared = usable ? compareBubbles(result, expectedByLabel) : null;
      const outlinesDetected = Array.isArray(result?.bubbles) ? result.bubbles.filter((bubble) => bubble.outlinePresent).length : 0;
      const captureResult = {
        captureId: capture.captureId,
        evidenceClass: capture.evidenceClass,
        file: capture.file,
        width: result?.image?.width ?? capture.width ?? null,
        height: result?.image?.height ?? capture.height ?? null,
        sha256,
        effectiveDpi: result?.effectiveDpi ?? null,
        effectiveDpiVertical: result?.effectiveDpiVertical ?? null,
        detectedIds: result?.detectedIds ?? [],
        allFourMarkers: Boolean(result?.allFourMarkers),
        markerIdsCorrect: Boolean(result?.markerIdsCorrect),
        residualAt300Dpi: result?.residualAt300Dpi ?? null,
        homographyAvailable: Boolean(result?.homographyAvailable),
        allRegionsInside: Boolean(result?.allRegionsInside),
        otsuThreshold: result?.otsuThreshold ?? null,
        outlinesDetected,
        usable,
        unusableReason: reason,
        bubbles: compared?.bubbles ?? [],
        correct: compared?.correct ?? null,
        incorrect: compared?.incorrect ?? null,
        review: compared?.review ?? null,
        accuracy: compared?.accuracy ?? null,
      };
      captures.push(captureResult);
      rows.push({
        captureId: capture.captureId,
        evidenceClass: capture.evidenceClass,
        status: usable ? 'USABLE' : 'TECHNICALLY_UNUSABLE',
        usable,
        unusableReason: reason || '',
        width: captureResult.width,
        height: captureResult.height,
        sha256,
        effectiveDpi: captureResult.effectiveDpi,
        effectiveDpiVertical: captureResult.effectiveDpiVertical,
        detectedIds: captureResult.detectedIds.join(' '),
        residualAt300Dpi: captureResult.residualAt300Dpi,
        allFourMarkers: captureResult.allFourMarkers,
        homographyAvailable: captureResult.homographyAvailable,
        allRegionsInside: captureResult.allRegionsInside,
        outlinesDetected,
        bubblesTotal: compared ? 10 : 0,
        correct: captureResult.correct,
        incorrect: captureResult.incorrect,
        review: captureResult.review,
        accuracy: captureResult.accuracy,
        notes: usable ? 'Bubble-only evaluation' : `Not evaluated: ${reason}`,
      });
    }
  } finally {
    await browser.close();
    server.close();
  }

  const usable = captures.filter((capture) => capture.usable);
  const totalBubble = usable.length * 10;
  const correct = usable.reduce((sum, capture) => sum + capture.correct, 0);
  const incorrect = usable.reduce((sum, capture) => sum + capture.incorrect, 0);
  const review = usable.reduce((sum, capture) => sum + capture.review, 0);
  const accuracy = totalBubble ? correct / totalBubble : null;
  const correctCounts = usable.map((capture) => capture.correct);
  const consistent = usable.length === 3 ? new Set(correctCounts).size === 1 : null;
  const physical = captures.filter((capture) => capture.evidenceClass === 'physical_validation').length;
  const synthetic = captures.filter((capture) => capture.evidenceClass === 'synthetic_test').length;
  const classification = usable.length < 3
    ? 'INCONCLUSIVE — FEWER THAN THREE TECHNICALLY USABLE IMAGES'
    : 'STAGE 1 COMPLETE — OWNER REVIEW';

  const report = {
    schema: 'zedu-p0-8-stage-1-results/v1',
    stage: STAGE_ID,
    generatedAt: new Date().toISOString(),
    classification,
    groundTruth: {
      ownerConfirmed: true,
      source: groundTruth.source,
      confirmedAt: groundTruth.confirmedAt,
      bubbles: groundTruth.bubbles,
    },
    overall: {
      usability: { usable: usable.length, total: captures.length },
      totalBubbleDecisions: totalBubble,
      correct,
      incorrect,
      review,
      accuracy,
      consistent,
      evidence: { physical, synthetic },
    },
    captures,
  };
  writeOutputs(report, rows);
  console.log(`Stage 1: ${classification}`);
  console.log(`usable ${usable.length}/${captures.length}; bubbles ${correct}/${totalBubble}; evidence physical ${physical}, synthetic ${synthetic}`);
}

await main();
