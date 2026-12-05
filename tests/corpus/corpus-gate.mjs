// tests/corpus/corpus-gate.mjs
// P2.10 real-sheet corpus gate. Reads the owner's captured sheet photographs
// from tests/corpus/images/ plus a truth file, decodes each via the app's own
// recognition modules in headless Chromium (real Canvas2D), and reports:
//   - per-mark accuracy (target >= 98%),
//   - silent-error rate of auto-accepted marks (target <= 0.5%),
//   - review-route rate.
//
// Truth format (tests/corpus/truth.csv), one row per image:
//   image,answers
// where `answers` is the expected keyed option per question, e.g. "A,B,C,A,..."
// (blank/'-' = unattempted). The mark count must match the preset used.
// Alternatively `image,question,option,truth` rows (truth=1 marked/0 empty).
//
// Usage: npm run corpus-gate   (or: node tests/corpus/corpus-gate.mjs)
//
// This is a MEASUREMENT tool, not a synthetic test. It reports UNVERIFIED if the
// corpus folder is empty — it never invents numbers.

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const imagesDir = path.join(here, 'images');
const truthPath = path.join(here, 'truth.csv');

// Minimum viable corpus to report a meaningful number.
const MIN_IMAGES = 1;
const ACCURACY_TARGET = 0.98;
const SILENT_TARGET = 0.005;

function fail(msg) {
  console.error(`[corpus-gate] ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(imagesDir)) {
  console.log('[corpus-gate] UNVERIFIED — tests/corpus/images/ does not exist.');
  console.log('See tests/corpus/P2.10_PROCEDURE.md to collect the corpus.');
  process.exit(0);
}
const images = fs.readdirSync(imagesDir).filter((f) => /\.(jpe?g|png)$/i.test(f));
if (images.length < MIN_IMAGES) {
  console.log(`[corpus-gate] UNVERIFIED — no images in tests/corpus/images/ (found ${images.length}).`);
  console.log('See tests/corpus/P2.10_PROCEDURE.md to collect the corpus.');
  process.exit(0);
}
if (!fs.existsSync(truthPath)) {
  fail('truth.csv is required to score the corpus. See P2.10_PROCEDURE.md.');
}

// --- parse truth ---
function parseTruth(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  const header = lines.shift();
  const perImageAnswers = new Map(); // image -> array of expected letters
  const perBubble = new Map(); // `${image}|${q}|${opt}` -> 1/0
  const isBubbleFormat = /question/i.test(header) && /option/i.test(header);

  for (const line of lines) {
    const cells = splitCsv(line);
    if (isBubbleFormat) {
      const [image, question, option, truth] = cells;
      perBubble.set(`${image}|${question}|${option}`, Number(truth) ? 1 : 0);
    } else {
      // Per-image format: `image, answers...` where answers is a comma list of
      // the expected option per question (blank/'-' = unattempted). splitCsv
      // already split the whole line, so the answers are everything after col 0.
      const image = (cells[0] || '').trim();
      const arr = cells.slice(1).map((a) => a.trim());
      perImageAnswers.set(image, arr);
    }
  }
  return { perImageAnswers, perBubble, isBubbleFormat };
}

function splitCsv(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { q = !q; continue; }
    if (ch === ',' && !q) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function startVite() {
  const proc = spawn('npx', ['vite', '--port', '5210', '--strictPort'], {
    cwd: root, shell: true, stdio: 'ignore',
  });
  // Wait for the dev server to answer.
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    try {
      const r = await fetch('http://localhost:5210/');
      if (r.ok) return proc;
    } catch { /* not up yet */ }
  }
  proc.kill();
  throw new Error('vite dev server did not start');
}

async function main() {
  const truthText = fs.readFileSync(truthPath, 'utf8');
  const { perImageAnswers, perBubble, isBubbleFormat } = parseTruth(truthText);

  console.log(`[corpus-gate] ${images.length} image(s); truth format: ${isBubbleFormat ? 'per-bubble' : 'per-image-answers'}`);
  const vite = await startVite();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  let markTotal = 0;
  let markCorrect = 0;
  let autoAccepted = 0;
  let autoSilent = 0;
  let reviewed = 0;
  const perImage = [];

  try {
    await page.goto('http://localhost:5210/scan', { waitUntil: 'load' });
    await sleep(1500);

    for (const file of images) {
      const b64 = fs.readFileSync(path.join(imagesDir, file)).toString('base64');
      const ext = path.extname(file).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
      // Decode in-page with the app's own modules.
      const res = await page.evaluate(async ({ dataUrl }) => {
        const reader = await import('/src/services/omr-reader.js');
        const sheets = await import('/src/services/standard-sheets.js');
        const { decodeSheet } = await import('/src/services/scan-decoder.js');
        const { decodeSheetQr } = await import('/src/services/qr-decode.js');
        const img = new Image();
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = dataUrl; });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const buffer = { data: imgData.data, width: imgData.width, height: imgData.height };

        // First try the QR-driven path, which handles the ADM (M00) sheets by
        // loading their authoritative map. Fall back to the legacy EVB-S25
        // sampling path for sheets whose QR is unreadable or absent.
        const qr = decodeSheetQr(buffer);
        if (qr.found && qr.parsed && qr.parsed.ok && qr.parsed.schema === 'M00') {
          const decoded = await decodeSheet(buffer);
          if (decoded.result) {
            return {
              templateId: decoded.result.templateId,
              reads: decoded.result.reads,
              reviewItems: decoded.result.reviewItems,
              reviewQuestionIds: (decoded.result.reviewItems || []).map((r) => r.questionId),
              width: imgData.width,
              height: imgData.height,
            };
          }
        }

        // Legacy EVB-S25 path (25 questions, 4 options, NO numeric blocks).
        const base = sheets.getPresetById('EVB-S25');
        const preset = { ...base, numeric: { ...base.numeric, blockCount: 0 } };
        const questions = reader.sampleQuestionsFromImage(buffer, preset, ['A', 'B', 'C', 'D']);
        const sheet = reader.readSheet({ questions, imageData: buffer });
        return {
          templateId: 'EVB-S25',
          reads: sheet.reads,
          reviewItems: sheet.reviewItems,
          width: imgData.width,
          height: imgData.height,
        };
      }, { dataUrl: `data:${ext};base64,${b64}` });

      // Score against truth.
      const stats = scoreImage(file, res, { perImageAnswers, perBubble, isBubbleFormat });
      markTotal += stats.total;
      markCorrect += stats.correct;
      autoAccepted += stats.auto;
      autoSilent += stats.silent;
      reviewed += stats.review;
      perImage.push({ file, ...stats, template: res.templateId, w: res.width, h: res.height });
      console.log(`  ${file} [${res.templateId || '?'}]: marks ${stats.total}, correct ${stats.correct}, auto ${stats.auto}, silent ${stats.silent}, review ${stats.review}`);
    }
  } finally {
    await browser.close();
    vite.kill();
  }

  const accuracy = markTotal ? markCorrect / markTotal : 0;
  const silentRate = autoAccepted ? autoSilent / autoAccepted : 0;
  const reviewRate = markTotal ? reviewed / markTotal : 0;

  console.log('\n=== P2.10 corpus gate ===');
  console.log(`marks scored:        ${markTotal}`);
  console.log(`per-mark accuracy:   ${(accuracy * 100).toFixed(2)}%   (target >= ${(ACCURACY_TARGET * 100).toFixed(0)}%)`);
  console.log(`silent-error rate:   ${(silentRate * 100).toFixed(3)}% (target <= ${(SILENT_TARGET * 100).toFixed(1)}%)`);
  console.log(`review-route rate:   ${(reviewRate * 100).toFixed(2)}%`);

  const pass = accuracy >= ACCURACY_TARGET && silentRate <= SILENT_TARGET;
  console.log(`\nRESULT: ${pass ? 'PASS' : 'NEEDS CALIBRATION'}`);
  if (!pass) {
    console.log('Interpret with the calibration direction table (plan/10 10.4);');
    console.log('adjust a band edge / tier / grey ratio and record a DECISIONS entry.');
  }
  process.exit(pass ? 0 : 2);
}

// Compare detected reads to truth for one image.
function scoreImage(file, res, truth) {
  let total = 0, correct = 0, auto = 0, silent = 0, review = 0;
  const openQ = new Set((res.reviewItems || []).map((r) => r.questionId));

  if (truth.isBubbleFormat) {
    // per-bubble truth
    for (const [key, expected] of truth.perBubble) {
      const [img, q, opt] = key.split('|');
      if (img !== file) continue;
      const read = (res.reads || []).find((r) => String(r.questionId) === String(q) && r.option === opt);
      if (!read) continue;
      total++;
      const inReview = openQ.has(Number(q));
      if (inReview) { review++; continue; }
      auto++;
      const decided = read.state === 'marked' ? 1 : 0;
      if (decided === expected) correct++;
      else silent++;
    }
    return { total, correct, auto, silent, review };
  }

  // per-image expected answers (one correct option per question)
  const answers = truth.perImageAnswers.get(file) || [];
  const byQ = new Map();
  for (const r of res.reads || []) {
    if (!byQ.has(r.questionId)) byQ.set(r.questionId, []);
    byQ.get(r.questionId).push(r);
  }
  for (let i = 0; i < answers.length; i++) {
    const q = i + 1;
    const expectedAnswer = (answers[i] || '').trim().toUpperCase();
    const opts = byQ.get(q) || [];
    if (!opts.length) continue;
    const inReview = openQ.has(q);
    for (const o of opts) {
      total++;
      if (inReview) { review++; continue; }
      auto++;
      const decided = o.state === 'marked' ? o.option : null;
      const expectedMarked = expectedAnswer === o.option;
      if ((decided === o.option) === expectedMarked) correct++;
      else silent++;
    }
  }
  return { total, correct, auto, silent, review };
}

main().catch((e) => fail(e.stack || e.message));
