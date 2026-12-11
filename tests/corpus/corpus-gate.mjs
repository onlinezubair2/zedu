// tests/corpus/corpus-gate.mjs
// P2.10 real-sheet corpus gate. The corpus and manifest live outside the
// repository. This tool first enforces the complete corpus contract, then
// decodes every image through the app's own recognition modules in headless
// Chromium and reports:
//   - per-mark accuracy (target >= 98%),
//   - silent-error rate of auto-accepted marks (target <= 0.5%),
//   - review-route rate, with core/degraded category breakdowns.
//
// Usage:
//   $env:ZEDU_CORPUS_DIR = '<outside-repo-path>'
//   npm run corpus-gate
// or:
//   npm run corpus-gate -- --corpus <outside-repo-path>
//
// To validate the corpus contract without starting recognition:
//   npm run corpus-gate -- --corpus <outside-repo-path> --validate-only
//
// A missing, incomplete, internal, or unverifiable corpus fails closed. It
// never reports PASS from a single image or from an incomplete manifest.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { resolveImagePath, validateCorpus } from './corpus-manifest.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const ACCURACY_TARGET = 0.98;
const SILENT_TARGET = 0.005;
// The P2.10 corpus uses EVB-S25 sheets: four option bubbles per question.
const SCORING_OPTIONS = ['A', 'B', 'C', 'D'];
const VALID_READ_STATES = new Set(['marked', 'empty', 'review']);

export class ScoringValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ScoringValidationError';
    this.code = code;
  }
}

function fail(msg) {
  console.error(`[corpus-gate] ${msg}`);
  process.exit(1);
}

function corpusArg(argv) {
  const index = argv.indexOf('--corpus');
  if (index === -1) return null;
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) fail('--corpus requires a directory path outside the repository.');
  return value;
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function startVite() {
  const proc = spawn('npx', ['vite', '--port', '5210', '--strictPort'], {
    cwd: root, shell: true, stdio: 'ignore',
  });
  for (let i = 0; i < 40; i += 1) {
    await sleep(500);
    try {
      const response = await fetch('http://localhost:5210/');
      if (response.ok) return proc;
    } catch { /* not up yet */ }
  }
  proc.kill();
  throw new Error('vite dev server did not start');
}

async function main() {
  const validation = validateCorpus({ corpusDir: corpusArg(process.argv), repoRoot: root });
  if (!validation.ok) {
    console.error('[corpus-gate] UNVERIFIED - corpus contract failed before measurement.');
    for (const item of validation.errors) {
      const row = item.rowNumber ? ` (row ${item.rowNumber})` : '';
      console.error(`- [${item.code}]${row} ${item.message}`);
    }
    console.error('See tests/corpus/P2.10_PROCEDURE.md. No recognition measurement was run.');
    process.exit(1);
  }

  console.log(`[corpus-gate] manifest: ${validation.manifestHash}`);
  console.log(`[corpus-gate] corpus: ${validation.corpusDir}`);
  console.log(`[corpus-gate] counts: ${validation.stats.total} total, ${validation.stats.core} core, ${validation.stats.degradedPhotocopy} photocopy, ${validation.stats.degradedTilted} tilted`);

  if (process.argv.includes('--validate-only')) {
    console.log('[corpus-gate] VALID - corpus contract passed before measurement.');
    process.exit(0);
  }

  const corpusDir = validation.corpusDir ?? path.dirname(validation.manifestPath);
  const rows = validation.rows;
  const images = rows.map((row) => row.file);
  const rowByFile = new Map(rows.map((row) => [row.file, row]));
  const perImageAnswers = new Map(
    rows.map((row) => [row.file, row.adjudicatedTruth.split(',').map((answer) => answer.trim())]),
  );

  const { chromium } = await import('playwright');
  const vite = await startVite();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  let markTotal = 0;
  let markCorrect = 0;
  let autoAccepted = 0;
  let autoSilent = 0;
  let reviewed = 0;
  let questionsTotal = 0;
  let questionsCorrect = 0;
  let questionsIncorrect = 0;
  let questionsMissing = 0;
  let questionsReview = 0;
  const categoryTotals = new Map();

  try {
    await page.goto('http://localhost:5210/scan', { waitUntil: 'load' });
    await sleep(1500);

    for (const file of images) {
      const row = rowByFile.get(file);
      // Re-resolve immediately before reading. Validation happened earlier and
      // the corpus directory is writable by its owner, so do not read a path
      // that may have been replaced by a symlink since validation.
      const filePath = resolveImagePath(corpusDir, file);
      if (!filePath || !fs.existsSync(filePath)) {
        const error = new Error(`[CORPUS_FILE_PATH] ${file} no longer resolves inside the corpus at measurement time.`);
        error.code = 'CORPUS_FILE_PATH';
        throw error;
      }
      const b64 = fs.readFileSync(filePath).toString('base64');
      const ext = path.extname(file).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
      const res = await page.evaluate(async ({ dataUrl }) => {
        const reader = await import('/src/services/omr-reader.js');
        const sheets = await import('/src/services/standard-sheets.js');
        const { decodeSheet } = await import('/src/services/scan-decoder.js');
        const { decodeSheetQr } = await import('/src/services/qr-decode.js');
        const img = new Image();
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = dataUrl; });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const buffer = { data: imgData.data, width: imgData.width, height: imgData.height };

        const qr = decodeSheetQr(buffer);
        if (qr.found && qr.parsed && qr.parsed.ok && qr.parsed.schema === 'M00') {
          const decoded = await decodeSheet(buffer);
          if (decoded.result) {
            return {
              templateId: decoded.result.templateId,
              reads: decoded.result.reads,
              reviewItems: decoded.result.reviewItems,
              width: imgData.width,
              height: imgData.height,
            };
          }
        }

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

      let stats;
      try {
        stats = scoreImage(file, res, { perImageAnswers });
      } catch (error) {
        if (error instanceof ScoringValidationError) {
          console.error(`[corpus-gate] MEASUREMENT ERROR ${file}: [${error.code}] ${error.message}`);
        }
        throw error;
      }
      markTotal += stats.total;
      markCorrect += stats.correct;
      autoAccepted += stats.auto;
      autoSilent += stats.silent;
      reviewed += stats.review;
      questionsTotal += stats.questionsTotal;
      questionsCorrect += stats.questionsCorrect;
      questionsIncorrect += stats.questionsIncorrect;
      questionsMissing += stats.questionsMissing;
      questionsReview += stats.questionsReview;

      const category = categoryTotals.get(row.category) ?? {
        total: 0, correct: 0, auto: 0, silent: 0, review: 0,
        questionsTotal: 0, questionsCorrect: 0, questionsIncorrect: 0, questionsMissing: 0, questionsReview: 0,
      };
      category.total += stats.total;
      category.correct += stats.correct;
      category.auto += stats.auto;
      category.silent += stats.silent;
      category.review += stats.review;
      category.questionsTotal += stats.questionsTotal;
      category.questionsCorrect += stats.questionsCorrect;
      category.questionsIncorrect += stats.questionsIncorrect;
      category.questionsMissing += stats.questionsMissing;
      category.questionsReview += stats.questionsReview;
      categoryTotals.set(row.category, category);

      console.log(`  ${file} [${row.category}/${res.templateId || '?'}]: marks ${stats.total}, correct ${stats.correct}, auto ${stats.auto}, silent ${stats.silent}, review ${stats.review}, questions ${stats.questionsTotal} (correct ${stats.questionsCorrect}, incorrect ${stats.questionsIncorrect}, missing ${stats.questionsMissing}, review ${stats.questionsReview})`);
    }
  } finally {
    await browser.close();
    vite.kill();
  }

  const accuracy = markTotal ? markCorrect / markTotal : 0;
  const silentRate = autoAccepted ? autoSilent / autoAccepted : 0;
  const reviewRate = markTotal ? reviewed / markTotal : 0;

  console.log('\n=== P2.10 corpus gate ===');
  console.log(`manifest sha256:     ${validation.manifestHash}`);
  console.log(`marks scored:        ${markTotal}`);
  console.log(`per-mark accuracy:   ${(accuracy * 100).toFixed(2)}%   (target >= ${(ACCURACY_TARGET * 100).toFixed(0)}%)`);
  console.log(`silent-error rate:   ${(silentRate * 100).toFixed(3)}% (target <= ${(SILENT_TARGET * 100).toFixed(1)}%)`);
  console.log(`review-route rate:   ${(reviewRate * 100).toFixed(2)}%`);
  console.log(`questions:           ${questionsTotal} expected, ${questionsCorrect} correct, ${questionsIncorrect} incorrect, ${questionsMissing} missing/unreadable, ${questionsReview} review-routed`);
  for (const [category, stats] of categoryTotals) {
    const categoryAccuracy = stats.total ? stats.correct / stats.total : 0;
    const categorySilent = stats.auto ? stats.silent / stats.auto : 0;
    const categoryReview = stats.total ? stats.review / stats.total : 0;
    console.log(`${category}: marks ${stats.total}, accuracy ${(categoryAccuracy * 100).toFixed(2)}%, silent ${(categorySilent * 100).toFixed(3)}%, review ${(categoryReview * 100).toFixed(2)}%, questions ${stats.questionsTotal} (correct ${stats.questionsCorrect}, incorrect ${stats.questionsIncorrect}, missing ${stats.questionsMissing}, review ${stats.questionsReview})`);
  }

  const pass = accuracy >= ACCURACY_TARGET && silentRate <= SILENT_TARGET;
  console.log(`\nRESULT: ${pass ? 'PASS' : 'NEEDS CALIBRATION'}`);
  if (!pass) {
    console.log('Interpret with the calibration direction table (plan/10 10.4);');
    console.log('adjust a band edge / tier / grey ratio and record a DECISIONS entry.');
  }
  process.exit(pass ? 0 : 2);
}

// Scoring contract for one image:
//   - Refuse to score without adjudicated truth for the image.
//   - `reads` is an array of one record per detected option:
//       { questionId: integer in 1..N, option: 'A'|'B'|'C'|'D',
//         state: 'marked'|'empty'|'review' }.
//   - Duplicate question+option records, out-of-range questions, unknown
//     options, invalid states and a review-state read without a review item
//     are measurement errors, not records to discard silently.
//   - A missing question or missing option read is allowed and contributes
//     missing marks to the denominator. It can never count as correct.
//   - The denominator is every question for which adjudicated truth exists and
//     every option mark of every such question. A question with no detected
//     reads contributes four missing marks instead of disappearing.
// This prevents partial recognition from inflating per-mark accuracy.
function validateScoringInput(file, res, truth) {
  if (!res || typeof res !== 'object') {
    throw new ScoringValidationError('SCORING_RESULT_INVALID', `Image ${file}: recognition result must be an object.`);
  }
  if (!truth || typeof truth !== 'object' || !(truth.perImageAnswers instanceof Map)) {
    throw new ScoringValidationError('SCORING_TRUTH_INVALID', `Image ${file}: truth.perImageAnswers must be a Map.`);
  }
  const answers = truth.perImageAnswers.get(file);
  if (!Array.isArray(answers)) {
    throw new ScoringValidationError('SCORING_TRUTH_MISSING', `Image ${file}: no adjudicated truth is available.`);
  }

  const reads = res.reads ?? [];
  if (!Array.isArray(reads)) {
    throw new ScoringValidationError('SCORING_READS_INVALID', `Image ${file}: reads must be an array.`);
  }
  const reviewItems = res.reviewItems ?? [];
  if (!Array.isArray(reviewItems)) {
    throw new ScoringValidationError('SCORING_REVIEWS_INVALID', `Image ${file}: reviewItems must be an array.`);
  }
  const openQ = new Set(reviewItems.map((item) => item?.questionId));

  const seen = new Set();
  for (let index = 0; index < reads.length; index += 1) {
    const read = reads[index];
    if (!read || typeof read !== 'object') {
      throw new ScoringValidationError('SCORING_READ_INVALID', `Image ${file}: read ${index} is not an object.`);
    }
    const question = read.questionId;
    if (!Number.isInteger(question) || question < 1 || question > answers.length) {
      throw new ScoringValidationError(
        'SCORING_UNKNOWN_QUESTION',
        `Image ${file}: read ${index} questionId ${JSON.stringify(question)} is outside 1..${answers.length}.`,
      );
    }
    const option = String(read.option ?? '').toUpperCase();
    if (!SCORING_OPTIONS.includes(option)) {
      throw new ScoringValidationError(
        'SCORING_UNKNOWN_OPTION',
        `Image ${file}: read ${index} option ${JSON.stringify(read.option)} is not one of ${SCORING_OPTIONS.join(', ')}.`,
      );
    }
    if (!VALID_READ_STATES.has(read.state)) {
      throw new ScoringValidationError(
        'SCORING_INVALID_STATE',
        `Image ${file}: read ${index} state ${JSON.stringify(read.state)} is not marked, empty or review.`,
      );
    }
    const key = `${question}:${option}`;
    if (seen.has(key)) {
      throw new ScoringValidationError(
        'SCORING_DUPLICATE_READ',
        `Image ${file}: duplicate read for question ${question} option ${option}.`,
      );
    }
    seen.add(key);
    if (read.state === 'review' && !openQ.has(question)) {
      throw new ScoringValidationError(
        'SCORING_REVIEW_STATE_MISMATCH',
        `Image ${file}: question ${question} has a review read but no matching review item.`,
      );
    }
  }

  return { answers, reads, openQ };
}

export function scoreImage(file, res, truth) {
  let total = 0;
  let correct = 0;
  let auto = 0;
  let silent = 0;
  let review = 0;
  let questionsTotal = 0;
  let questionsCorrect = 0;
  let questionsIncorrect = 0;
  let questionsMissing = 0;
  let questionsReview = 0;
  const { answers, reads, openQ } = validateScoringInput(file, res, truth);
  const byQ = new Map();
  for (const read of reads) {
    const question = read.questionId;
    if (!byQ.has(question)) byQ.set(question, new Map());
    byQ.get(question).set(String(read.option).toUpperCase(), read);
  }

  for (let i = 0; i < answers.length; i += 1) {
    const question = i + 1;
    const expectedAnswer = (answers[i] || '').trim().toUpperCase();
    const optionReads = byQ.get(question);
    const inReview = openQ.has(question);
    questionsTotal += 1;

    if (!optionReads || optionReads.size === 0) {
      total += SCORING_OPTIONS.length;
      if (inReview) {
        review += SCORING_OPTIONS.length;
        questionsReview += 1;
      } else {
        questionsMissing += 1;
      }
      continue;
    }

    let questionMarksCorrect = 0;
    let questionMarksTotal = 0;
    for (const letter of SCORING_OPTIONS) {
      total += 1;
      questionMarksTotal += 1;
      if (inReview) {
        review += 1;
        continue;
      }
      const option = optionReads.get(letter);
      if (!option) continue;
      auto += 1;
      const optionLetter = String(option.option).toUpperCase();
      const decided = option.state === 'marked' ? optionLetter : null;
      const expectedMarked = expectedAnswer === optionLetter;
      if ((decided === optionLetter) === expectedMarked) {
        correct += 1;
        questionMarksCorrect += 1;
      } else {
        silent += 1;
      }
    }

    if (inReview) {
      questionsReview += 1;
    } else if (questionMarksCorrect === questionMarksTotal) {
      questionsCorrect += 1;
    } else {
      questionsIncorrect += 1;
    }
  }

  return {
    total,
    correct,
    auto,
    silent,
    review,
    questionsTotal,
    questionsCorrect,
    questionsIncorrect,
    questionsMissing,
    questionsReview,
  };
}

const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
const selfPath = path.resolve(fileURLToPath(import.meta.url));
const invokedDirectly = entryPath !== '' && (process.platform === 'win32'
  ? entryPath.toLowerCase() === selfPath.toLowerCase()
  : entryPath === selfPath);

if (invokedDirectly) {
  main().catch((error) => fail(error.stack || error.message));
}
