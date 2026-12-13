// Self-test for the P2.10 corpus contract and gate enforcement.
// Uses synthetic placeholder files in the OS temp directory. No real
// photographs, student identities, or browser recognition runs are required.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test, check, summary } from './_testkit.mjs';
import {
  CORPUS_QUESTION_COUNT,
  EVIDENCE_CLASS_PHYSICAL,
  MANIFEST_COLUMNS,
  normaliseIdentifier,
  resolveCorpusDir,
  resolveImagePath,
  validateCorpus,
} from './corpus/corpus-manifest.mjs';
import { scoreImage, ScoringValidationError } from './corpus/corpus-gate.mjs';
import sheetGeometry from '../src/services/sheet-geometry.js';
import metadataGeometry from '../src/services/metadata-geometry.js';
import { getPresetById } from '../src/services/standard-sheets.js';
import { sampleQuestionsFromImage, readSheet } from '../src/services/omr-reader.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const gatePath = path.join(here, 'corpus', 'corpus-gate.mjs');
const ANSWERS = Array.from({ length: CORPUS_QUESTION_COUNT }, () => 'A').join(',');
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function csv(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function writeManifest(dir, rows, columns = MANIFEST_COLUMNS) {
  const lines = [columns.join(',')];
  for (const row of rows) lines.push(columns.map((column) => csv(row[column])).join(','));
  fs.writeFileSync(path.join(dir, 'manifest.csv'), `${lines.join('\r\n')}\r\n`);
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function pad(value) {
  return String(value).padStart(2, '0');
}

const FIXTURE_SIZE = 512;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function makeFixturePng(seed) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(FIXTURE_SIZE, 0);
  ihdr.writeUInt32BE(FIXTURE_SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((FIXTURE_SIZE * 3 + 1) * FIXTURE_SIZE);
  for (let y = 0; y < FIXTURE_SIZE; y += 1) {
    const row = y * (FIXTURE_SIZE * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < FIXTURE_SIZE; x += 1) {
      const offset = row + 1 + x * 3;
      raw[offset] = (x + seed * 11) & 0xff;
      raw[offset + 1] = (y + seed * 17) & 0xff;
      raw[offset + 2] = ((x + y) + seed * 7) & 0xff;
    }
  }
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function tokensOf(length, fill = 'A') {
  return Array.from({ length }, () => fill);
}

function withTruths(row, truth) {
  return {
    ...row,
    labellerATruth: truth,
    labellerBTruth: truth,
    adjudicatedTruth: truth,
  };
}

function makeCorpus() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-p2-10-synthetic-'));
  const rows = [];
  let index = 0;

  for (const studentId of ['S01', 'S02', 'S03', 'S04', 'S05']) {
    for (const phone of ['PhoneA', 'PhoneB']) {
      for (const lighting of ['daylight', 'tube-light']) {
        for (const instrument of ['pen', 'pencil']) {
          const file = `core_${studentId}_${phone}_${lighting}_${instrument}.jpg`;
          const content = makeFixturePng(index + 1);
          fs.writeFileSync(path.join(dir, file), content);
          rows.push({
            file,
            sha256: sha256(content),
            category: 'core',
            evidenceClass: EVIDENCE_CLASS_PHYSICAL,
            studentId,
            phone,
            os: phone === 'PhoneA' ? 'iOS 17' : 'Android 14',
            lighting,
            instrument,
            printer: index < 20 ? 'PrinterA' : 'PrinterB',
            paper: index % 2 === 0 ? 'PaperA' : 'PaperB',
            copier: '',
            capturePath: 'ImageCapture',
            labellerA: 'L1',
            labellerB: 'L2',
            labellerATruth: ANSWERS,
            labellerBTruth: ANSWERS,
            adjudicator: '',
            adjudicatedTruth: ANSWERS,
          });
          index += 1;
        }
      }
    }
  }

  for (let i = 1; i <= 10; i += 1) {
    const file = `degraded-photocopy_${pad(i)}.jpg`;
    const content = makeFixturePng(100 + i);
    fs.writeFileSync(path.join(dir, file), content);
    rows.push({
      file,
      sha256: sha256(content),
      category: 'degraded-photocopy',
      evidenceClass: EVIDENCE_CLASS_PHYSICAL,
      studentId: '',
      phone: 'PhoneA',
      os: 'iOS 17',
      lighting: 'daylight',
      instrument: 'pen',
      printer: 'PrinterA',
      paper: 'PaperA',
      copier: 'CopierA',
      capturePath: 'ImageCapture',
      labellerA: 'L1',
      labellerB: 'L2',
      labellerATruth: ANSWERS,
      labellerBTruth: ANSWERS,
      adjudicator: '',
      adjudicatedTruth: ANSWERS,
    });
  }

  for (let i = 1; i <= 10; i += 1) {
    const file = `degraded-tilted_${pad(i)}.jpg`;
    const content = makeFixturePng(200 + i);
    fs.writeFileSync(path.join(dir, file), content);
    rows.push({
      file,
      sha256: sha256(content),
      category: 'degraded-tilted',
      evidenceClass: EVIDENCE_CLASS_PHYSICAL,
      studentId: '',
      phone: 'PhoneB',
      os: 'Android 14',
      lighting: 'tube-light',
      instrument: 'pencil',
      printer: 'PrinterB',
      paper: 'PaperB',
      copier: '',
      capturePath: 'input-capture',
      labellerA: 'L1',
      labellerB: 'L2',
      labellerATruth: ANSWERS,
      labellerBTruth: ANSWERS,
      adjudicator: '',
      adjudicatedTruth: ANSWERS,
    });
  }

  writeManifest(dir, rows);
  return { dir, rows };
}

function withCorpus(fn) {
  const corpus = makeCorpus();
  try {
    return fn({ dir: corpus.dir, rows: corpus.rows.map((row) => ({ ...row })) });
  } finally {
    fs.rmSync(corpus.dir, { recursive: true, force: true });
  }
}

function validateRows(dir, rows, columns = MANIFEST_COLUMNS) {
  writeManifest(dir, rows, columns);
  return validateCorpus({ corpusDir: dir, repoRoot });
}

function hasError(result, code) {
  return result.errors.some((item) => item.code === code);
}

function runGate(args, envOverrides = null) {
  const env = { ...process.env };
  if (envOverrides) {
    for (const [key, value] of Object.entries(envOverrides)) {
      if (value === undefined) delete env[key];
      else env[key] = value;
    }
  }
  const result = spawnSync(process.execPath, [gatePath, ...args], {
    encoding: 'utf8',
    env,
    timeout: 60000,
  });
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function buildReads(answerTokens, {
  missing = new Set(),
  misread = new Map(),
  review = new Set(),
  omitOptions = new Map(),
} = {}) {
  const reads = [];
  const reviewItems = [];
  for (let i = 0; i < answerTokens.length; i += 1) {
    const question = i + 1;
    if (missing.has(question)) continue;
    const expected = String(answerTokens[i]).toUpperCase();
    const wrong = misread.get(question);
    const omitted = omitOptions.get(question) ?? new Set();
    for (const letter of OPTION_LETTERS) {
      if (omitted.has(letter)) continue;
      const marked = wrong ? wrong === letter : expected === letter;
      reads.push({ questionId: question, option: letter, state: marked ? 'marked' : 'empty' });
    }
    if (review.has(question)) {
      reviewItems.push({ questionId: question, reason: 'ambiguous-margin', state: 'open' });
    }
  }
  return { reads, reviewItems };
}

function score(answers, scanned) {
  return scoreImage(
    'synthetic.jpg',
    scanned,
    { perImageAnswers: new Map([['synthetic.jpg', answers]]) },
  );
}

function scoringError(answers, scanned) {
  try {
    score(answers, scanned);
    return null;
  } catch (error) {
    return error;
  }
}

function expectScoringError(answers, scanned, code) {
  const error = scoringError(answers, scanned);
  return error instanceof ScoringValidationError && error.code === code ? error : null;
}

function drawDisc(data, width, height, cx, cy, radius, value) {
  const r2 = radius * radius;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(width - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(height - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) data[y * width + x] = value;
    }
  }
}

// Build a synthetic EVB-S25 page directly from the shared geometry, draw the
// adjudicated marks, then run the real sampling and routing modules.
function recogniseSyntheticSheet(answerTokens) {
  const preset = getPresetById('EVB-S25');
  const { width, height } = sheetGeometry.getPageDimensions();
  const data = new Uint8Array(width * height).fill(235);
  const layout = sheetGeometry.getOmrBubbleLayout({
    zoneLeft: sheetGeometry.CONTENT_LEFT_PX,
    zoneTop: metadataGeometry.getAnswerGridTopPx(preset),
    questionCount: preset.questionCount,
    optionsPerQuestion: OPTION_LETTERS.length,
    questionsPerBand: sheetGeometry.OMR_QUESTIONS_PER_BAND,
  });
  const radius = sheetGeometry.BUBBLE_DIAMETER_PX / 2;
  for (const bubble of layout) {
    const expected = String(answerTokens[bubble.question - 1] ?? '').toUpperCase();
    if (expected === bubble.option) {
      drawDisc(data, width, height, bubble.x, bubble.y, radius * 0.8, 25);
    }
  }
  const imageData = { data, width, height };
  const questions = sampleQuestionsFromImage(imageData, preset, OPTION_LETTERS);
  const sheet = readSheet({ questions, imageData });
  return { reads: sheet.reads, reviewItems: sheet.reviewItems };
}

function probeSymlinks() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-symlink-probe-'));
  try {
    const target = path.join(dir, 'target.txt');
    fs.writeFileSync(target, 'probe');
    fs.symlinkSync(target, path.join(dir, 'link.txt'), 'file');
    return true;
  } catch {
    return false;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const SYMLINKS_SUPPORTED = probeSymlinks();
const REQUIRE_SYMLINK_TESTS = process.env.ZEDU_REQUIRE_SYMLINK_TESTS === '1';
const SYMLINK_TEST_NAMES = [
  'symlink inside corpus pointing outside is rejected',
  'symlink inside corpus pointing into the repository is rejected',
  'symlink inside corpus pointing inside the corpus is allowed',
  'dangling symlink is rejected safely',
  'manifest symlink pointing outside is rejected',
];
const symlinkExecuted = [];

function symlinkTest(name, fn) {
  test(name, () => {
    symlinkExecuted.push(name);
    const result = { ok: true };
    const expect = (label, condition) => {
      check(label, condition);
      if (!condition) result.ok = false;
    };
    fn(expect);
    console.log(`${result.ok ? 'SYMLINK PASS' : 'SYMLINK FAIL'}: ${name}`);
  });
}

test('one photograph is rejected', () => withCorpus(({ dir, rows }) => {
  const result = validateRows(dir, [rows[0]]);
  check('single image is not a valid corpus', result.ok === false && hasError(result, 'CORPUS_COUNT'));
}));

test('insufficient total corpus size is rejected', () => withCorpus(({ dir, rows }) => {
  const firstCore = rows.findIndex((row) => row.category === 'core');
  const reduced = rows.filter((_, index) => index !== firstCore);
  const result = validateRows(dir, reduced);
  check('39 core photographs are rejected', result.ok === false && hasError(result, 'CORPUS_COUNT'));
}));

test('missing core category is rejected', () => withCorpus(({ dir, rows }) => {
  const result = validateRows(dir, rows.filter((row) => row.category !== 'core'));
  check('missing core set is rejected', result.ok === false && hasError(result, 'CORPUS_COUNT'));
}));

test('missing degraded category is rejected', () => withCorpus(({ dir, rows }) => {
  const result = validateRows(dir, rows.filter((row) => row.category === 'core'));
  check('missing degraded sets are rejected', result.ok === false && hasError(result, 'CORPUS_COUNT'));
}));

test('missing required coverage is rejected', () => withCorpus(({ dir, rows }) => {
  const collapsed = rows.map((row) => row.category === 'core' ? { ...row, studentId: 'S01' } : row);
  const result = validateRows(dir, collapsed);
  check('40 rows with only one student are rejected', result.ok === false && hasError(result, 'CORPUS_COVERAGE'));
}));

test('missing mandatory metadata is rejected', () => withCorpus(({ dir, rows }) => {
  const firstCore = rows.find((row) => row.category === 'core');
  const broken = rows.map((row) => row === firstCore ? { ...row, phone: '' } : row);
  const result = validateRows(dir, broken);
  check('missing phone metadata is rejected', result.ok === false && hasError(result, 'MANIFEST_ROW_INCOMPLETE'));
}));

test('single labelling is rejected', () => withCorpus(({ dir, rows }) => {
  const firstCore = rows.find((row) => row.category === 'core');
  const broken = rows.map((row) => row === firstCore ? { ...row, labellerB: 'L1' } : row);
  const result = validateRows(dir, broken);
  check('same labeller identifier is rejected', result.ok === false && hasError(result, 'CORPUS_LABELLING'));
}));

test('unadjudicated disagreement is rejected', () => withCorpus(({ dir, rows }) => {
  const firstCore = rows.find((row) => row.category === 'core');
  const disagreement = Array.from({ length: CORPUS_QUESTION_COUNT }, () => 'B').join(',');
  const broken = rows.map((row) => row === firstCore
    ? { ...row, labellerBTruth: disagreement, adjudicator: '' }
    : row);
  const result = validateRows(dir, broken);
  check('disagreement without adjudicator is rejected', result.ok === false && hasError(result, 'CORPUS_ADJUDICATION'));
}));

test('missing manifest is rejected', () => withCorpus(({ dir }) => {
  fs.rmSync(path.join(dir, 'manifest.csv'));
  const result = validateCorpus({ corpusDir: dir, repoRoot });
  check('missing manifest is rejected', result.ok === false && hasError(result, 'MANIFEST_MISSING'));
}));

test('incomplete manifest is rejected', () => withCorpus(({ dir, rows }) => {
  const columns = MANIFEST_COLUMNS.filter((column) => column !== 'sha256');
  const result = validateRows(dir, rows, columns);
  check('missing sha256 column is rejected', result.ok === false && hasError(result, 'MANIFEST_COLUMNS'));
}));

test('checksum mismatch is rejected', () => withCorpus(({ dir, rows }) => {
  const firstCore = rows.find((row) => row.category === 'core');
  const broken = rows.map((row) => row === firstCore ? { ...row, sha256: '0'.repeat(64) } : row);
  const result = validateRows(dir, broken);
  check('wrong sha256 is rejected', result.ok === false && hasError(result, 'CORPUS_CHECKSUM'));
}));

test('missing copier identifier is rejected', () => withCorpus(({ dir, rows }) => {
  const firstPhotocopy = rows.find((row) => row.category === 'degraded-photocopy');
  const broken = rows.map((row) => row === firstPhotocopy ? { ...row, copier: '' } : row);
  const result = validateRows(dir, broken);
  check('photocopy without copier is rejected', result.ok === false && hasError(result, 'CORPUS_COPIER_MISSING'));
}));

test('multiple copier identifiers are rejected', () => withCorpus(({ dir, rows }) => {
  const firstPhotocopy = rows.find((row) => row.category === 'degraded-photocopy');
  const broken = rows.map((row) => row === firstPhotocopy ? { ...row, copier: 'CopierB' } : row);
  const result = validateRows(dir, broken);
  check('photocopies using two copiers are rejected', result.ok === false && hasError(result, 'CORPUS_COPIER_MULTIPLE'));
}));

test('all ten photocopies from one copier passes', () => withCorpus(({ dir }) => {
  const result = validateCorpus({ corpusDir: dir, repoRoot });
  check('one-copier corpus passes', result.ok === true);
  check('ten photocopies are present', result.stats.degradedPhotocopy === 10);
  check('exactly one copier is recorded', result.stats.copiers === 1);
}));

test('otherwise-valid corpus with an explicit copier passes', () => withCorpus(({ dir, rows }) => {
  const explicit = rows.map((row) => row.category === 'degraded-photocopy'
    ? { ...row, copier: 'Room-7-Copier' }
    : row);
  const result = validateRows(dir, explicit);
  check('explicit single-copier identifier passes', result.ok === true);
}));

test('internal repository storage is rejected', () => {
  let error = null;
  try {
    resolveCorpusDir({ repoRoot, corpusDir: path.join(repoRoot, 'tests', 'corpus', 'private') });
  } catch (e) {
    error = e;
  }
  check('inside-repository path is rejected', error?.code === 'CORPUS_DIR_INSIDE_REPO');
});

test('a valid synthetic corpus passes validation', () => withCorpus(({ dir }) => {
  const result = validateCorpus({ corpusDir: dir, repoRoot });
  check('valid corpus passes', result.ok === true);
  check('valid corpus has 40 core', result.stats.core === 40);
  check('valid corpus has 10 photocopies', result.stats.degradedPhotocopy === 10);
  check('valid corpus has 10 tilted captures', result.stats.degradedTilted === 10);
  check('valid corpus has a manifest hash', /^[a-f0-9]{64}$/.test(result.manifestHash));
}));

test('automated fixtures are generated test PNGs, not real photographs', () => withCorpus(({ dir, rows }) => {
  const first = fs.readFileSync(path.join(dir, rows[0].file));
  check('fixture content has a PNG signature', first.subarray(0, 8).equals(PNG_SIGNATURE));
  check('fixture has the expected test dimensions', first.readUInt32BE(16) === FIXTURE_SIZE && first.readUInt32BE(20) === FIXTURE_SIZE);
}));

test('missing corpus configuration is rejected', () => {
  let error = null;
  try {
    resolveCorpusDir({ repoRoot, env: {} });
  } catch (e) {
    error = e;
  }
  check('no configured corpus path is rejected', error?.code === 'CORPUS_DIR_REQUIRED');
});

// --- F-01: adjudicated truth integrity ------------------------------------

test('one-answer truth for a multi-question exam is rejected', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, 'A') : row);
  const result = validateRows(dir, broken);
  check('truncated truth fails', result.ok === false);
  check('truncated truth reports CORPUS_TRUTH_LENGTH', hasError(result, 'CORPUS_TRUTH_LENGTH'));
}));

test('empty truth is rejected', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, '') : row);
  const result = validateRows(dir, broken);
  check('empty truth fails', result.ok === false);
  check('empty truth reports CORPUS_TRUTH_MISSING', hasError(result, 'CORPUS_TRUTH_MISSING'));
}));

test('too-short truth is rejected', () => withCorpus(({ dir, rows }) => {
  const short = tokensOf(CORPUS_QUESTION_COUNT - 1).join(',');
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, short) : row);
  const result = validateRows(dir, broken);
  check('24 answers are rejected', result.ok === false && hasError(result, 'CORPUS_TRUTH_LENGTH'));
}));

test('too-long truth is rejected', () => withCorpus(({ dir, rows }) => {
  const long = tokensOf(CORPUS_QUESTION_COUNT + 1).join(',');
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, long) : row);
  const result = validateRows(dir, broken);
  check('26 answers are rejected', result.ok === false && hasError(result, 'CORPUS_TRUTH_LENGTH'));
}));

test('invalid answer token is rejected', () => withCorpus(({ dir, rows }) => {
  const bad = tokensOf(CORPUS_QUESTION_COUNT);
  bad[3] = 'Z';
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, bad.join(',')) : row);
  const result = validateRows(dir, broken);
  check('token Z is rejected', result.ok === false);
  check('token Z reports CORPUS_TRUTH_TOKEN', hasError(result, 'CORPUS_TRUTH_TOKEN'));
}));

test('malformed answer representation is rejected', () => withCorpus(({ dir, rows }) => {
  const malformed = tokensOf(CORPUS_QUESTION_COUNT);
  malformed[0] = '';
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, malformed.join(',')) : row);
  const result = validateRows(dir, broken);
  check('empty answer token is rejected', result.ok === false);
  check('empty answer token reports CORPUS_TRUTH_FORMAT', hasError(result, 'CORPUS_TRUTH_FORMAT'));
}));

test('truncated labeller truth is rejected', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row, index) => index === 0
    ? { ...row, labellerATruth: 'A' }
    : row);
  const result = validateRows(dir, broken);
  check('labeller truth length is validated', result.ok === false && hasError(result, 'CORPUS_TRUTH_LENGTH'));
}));

test('a complete valid truth is accepted', () => withCorpus(({ dir }) => {
  const result = validateCorpus({ corpusDir: dir, repoRoot });
  check('complete 25-answer truth passes', result.ok === true);
  check('valid corpus reports no truth errors', result.errors.every((item) => !item.code.startsWith('CORPUS_TRUTH')));
}));

test('the unattempted marker is accepted in a complete truth', () => withCorpus(({ dir, rows }) => {
  const withUnattempted = tokensOf(CORPUS_QUESTION_COUNT);
  withUnattempted[0] = '-';
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, withUnattempted.join(',')) : row);
  const result = validateRows(dir, broken);
  check('unattempted marker passes validation', result.ok === true);
}));

// --- F-02: recognition-accuracy denominator integrity ---------------------

test('all questions recognised correctly', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth));
  check('all option marks are in the denominator', stats.total === 100);
  check('all option marks are correct', stats.correct === 100);
  check('all questions are in the denominator', stats.questionsTotal === CORPUS_QUESTION_COUNT);
  check('all questions are correct', stats.questionsCorrect === CORPUS_QUESTION_COUNT);
  check('no questions are missing', stats.questionsMissing === 0);
});

test('one incorrect answer is counted as incorrect', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, { misread: new Map([[1, 'B']]) }));
  check('one wrong question leaves 24 correct', stats.questionsCorrect === 24);
  check('one wrong question is counted', stats.questionsIncorrect === 1);
  check('the two affected option marks are incorrect', stats.correct === 98);
  check('denominator stays at 100', stats.total === 100);
});

test('one question with no detected reads stays in the denominator', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, { missing: new Set([1]) }));
  check('missing question is counted', stats.questionsMissing === 1);
  check('missing question is not counted correct', stats.questionsCorrect === 24);
  check('missing question contributes four marks', stats.total === 100);
  check('missing recognition lowers the numerator', stats.correct === 96);
  check('accuracy cannot be 100 percent with a missing question', stats.correct / stats.total === 0.96);
});

test('several questions with no detected reads stay in the denominator', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, { missing: new Set([1, 2, 3]) }));
  check('three missing questions are counted', stats.questionsMissing === 3);
  check('twenty-two questions remain correct', stats.questionsCorrect === 22);
  check('denominator remains 100 marks', stats.total === 100);
  check('numerator drops to 88', stats.correct === 88);
});

test('partially recognised image uses the full denominator', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const missing = new Set(Array.from({ length: 15 }, (_, index) => index + 11));
  const stats = score(truth, buildReads(truth, { missing }));
  check('ten questions are correct', stats.questionsCorrect === 10);
  check('fifteen questions are missing', stats.questionsMissing === 15);
  check('all 25 questions are counted', stats.questionsTotal === 25);
  check('per-mark denominator is 100', stats.total === 100);
  check('per-mark numerator is 40', stats.correct === 40);
});

test('completely unreadable image scores zero accuracy', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, { reads: [], reviewItems: [] });
  check('zero-read image keeps 100 marks in the denominator', stats.total === 100);
  check('zero-read image has zero correct marks', stats.correct === 0);
  check('zero-read image counts every question as missing', stats.questionsMissing === 25);
  check('zero-read image accuracy is zero', stats.total > 0 && stats.correct / stats.total === 0);
});

test('mixed correct, incorrect and missing questions are separated', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const missing = new Set([23, 24, 25]);
  const misread = new Map([[21, 'B'], [22, 'C']]);
  const stats = score(truth, buildReads(truth, { missing, misread }));
  check('twenty questions are correct', stats.questionsCorrect === 20);
  check('two questions are incorrect', stats.questionsIncorrect === 2);
  check('three questions are missing', stats.questionsMissing === 3);
  check('question categories do not double count', stats.questionsCorrect + stats.questionsIncorrect + stats.questionsMissing + stats.questionsReview === 25);
  check('per-mark denominator is 100', stats.total === 100);
  check('per-mark numerator is 84', stats.correct === 84);
});

test('review-routed questions are reported separately', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, { review: new Set([1]) }));
  check('review question is counted once', stats.questionsReview === 1);
  check('review question is not counted correct', stats.questionsCorrect === 24);
  check('review marks stay in the denominator', stats.total === 100);
  check('review marks are not auto-accepted', stats.auto === 96);
  check('review marks are reported', stats.review === 4);
});

test('one option read leaves the other three marks in the denominator', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, { omitOptions: new Map([[1, new Set(['B', 'C', 'D'])]]) }));
  check('one-read question contributes four marks', stats.total === 100);
  check('one-read question contributes one correct mark', stats.correct === 97);
  check('one-read question is incomplete', stats.questionsIncorrect === 1);
  check('twenty-four complete questions are correct', stats.questionsCorrect === 24);
  check('missing option reads are not auto-accepted', stats.auto === 97);
});

test('two option reads leave the other two marks in the denominator', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, { omitOptions: new Map([[1, new Set(['C', 'D'])]]) }));
  check('two-read question contributes four marks', stats.total === 100);
  check('two-read question contributes two correct marks', stats.correct === 98);
  check('two-read question is incomplete', stats.questionsIncorrect === 1);
  check('missing option reads are not counted correct', stats.correct < 100);
});

test('three option reads leave the final mark in the denominator', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, { omitOptions: new Map([[1, new Set(['D'])]]) }));
  check('three-read question contributes four marks', stats.total === 100);
  check('three-read question contributes three correct marks', stats.correct === 99);
  check('three-read question is incomplete', stats.questionsIncorrect === 1);
});

test('all four option reads score a complete question', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth));
  check('four-read question contributes four correct marks', stats.correct === 100);
  check('four-read question is complete', stats.questionsCorrect === 25);
  check('four-read denominator is 100', stats.total === 100);
});

test('a mixture of complete and partial questions is scored honestly', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, {
    missing: new Set([3]),
    omitOptions: new Map([[1, new Set(['B', 'C', 'D'])]]),
  }));
  check('partial and missing questions stay in the denominator', stats.total === 100);
  check('mixed numerator is 93', stats.correct === 93);
  check('twenty-three questions are complete', stats.questionsCorrect === 23);
  check('one question is incomplete', stats.questionsIncorrect === 1);
  check('one question is missing', stats.questionsMissing === 1);
  check('mixed question categories sum to 25', stats.questionsCorrect + stats.questionsIncorrect + stats.questionsMissing + stats.questionsReview === 25);
});

test('review routing with partial reads keeps all four marks in review', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const stats = score(truth, buildReads(truth, {
    review: new Set([1]),
    omitOptions: new Map([[1, new Set(['B', 'C', 'D'])]]) ,
  }));
  check('partial review question is counted once', stats.questionsReview === 1);
  check('partial review marks stay in the denominator', stats.total === 100);
  check('partial review marks are all review', stats.review === 4);
  check('partial review question is not correct', stats.questionsCorrect === 24);
});

test('duplicate reads are a measurement error', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const scanned = buildReads(truth);
  scanned.reads.push({ ...scanned.reads[0], state: 'empty' });
  check('duplicate question+option read is rejected', expectScoringError(truth, scanned, 'SCORING_DUPLICATE_READ') !== null);
});

test('unexpected option identifiers are a measurement error', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const scanned = buildReads(truth);
  scanned.reads.push({ questionId: 1, option: 'E', state: 'empty' });
  check('option outside A-D is rejected', expectScoringError(truth, scanned, 'SCORING_UNKNOWN_OPTION') !== null);
});

test('unexpected question identifiers are a measurement error', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const scanned = buildReads(truth);
  scanned.reads.push({ questionId: CORPUS_QUESTION_COUNT + 1, option: 'A', state: 'empty' });
  check('out-of-range question is rejected', expectScoringError(truth, scanned, 'SCORING_UNKNOWN_QUESTION') !== null);
});

test('invalid read states are a measurement error', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const scanned = buildReads(truth);
  scanned.reads[0] = { ...scanned.reads[0], state: 'guessed' };
  check('unknown read state is rejected', expectScoringError(truth, scanned, 'SCORING_INVALID_STATE') !== null);
});

test('missing read states are a measurement error', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const scanned = buildReads(truth);
  delete scanned.reads[0].state;
  check('missing read state is rejected', expectScoringError(truth, scanned, 'SCORING_INVALID_STATE') !== null);
});

test('review reads without a review item are a measurement error', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const scanned = buildReads(truth);
  scanned.reads[0] = { ...scanned.reads[0], state: 'review' };
  check('review state mismatch is rejected', expectScoringError(truth, scanned, 'SCORING_REVIEW_STATE_MISMATCH') !== null);
});

test('non-array reads are a measurement error', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  check('non-array reads are rejected', expectScoringError(truth, { reads: 'not-an-array', reviewItems: [] }, 'SCORING_READS_INVALID') !== null);
});

test('missing adjudicated truth is a measurement error', () => {
  let error = null;
  try {
    scoreImage(
      'missing.jpg',
      { reads: [], reviewItems: [] },
      { perImageAnswers: new Map([['synthetic.jpg', tokensOf(CORPUS_QUESTION_COUNT)]]) },
    );
  } catch (caught) {
    error = caught;
  }
  check('missing truth is rejected', error instanceof ScoringValidationError && error.code === 'SCORING_TRUTH_MISSING');
});

// --- Synthetic recognition-to-scoring integration -------------------------

test('synthetic EVB-S25 sheet is recognised and scored end-to-end', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const scanned = recogniseSyntheticSheet(truth);
  const stats = score(truth, scanned);
  check('synthetic sheet produces reads', scanned.reads.length > 0);
  check('synthetic sheet has all questions in the denominator', stats.questionsTotal === CORPUS_QUESTION_COUNT);
  check('synthetic sheet has all marks in the denominator', stats.total === 100);
  check('clean synthetic sheet is fully correct', stats.correct === 100);
  check('clean synthetic sheet has no missing questions', stats.questionsMissing === 0);
});

test('incomplete synthetic recognition cannot inflate accuracy', () => {
  const truth = tokensOf(CORPUS_QUESTION_COUNT);
  const complete = recogniseSyntheticSheet(truth);
  const incomplete = {
    reads: complete.reads.filter((read) => read.questionId <= 20),
    reviewItems: complete.reviewItems,
  };
  const stats = score(truth, incomplete);
  check('incomplete synthetic recognition keeps 100 marks', stats.total === 100);
  check('incomplete synthetic recognition scores 80 marks', stats.correct === 80);
  check('incomplete synthetic recognition reports five missing questions', stats.questionsMissing === 5);
  check('incomplete synthetic accuracy is 80 percent', stats.correct / stats.total === 0.8);
  check('incomplete synthetic accuracy is not inflated to 100 percent', stats.correct / stats.total < 1);
});

// --- F-04: identifier normalisation ---------------------------------------

test('case-only phone variation cannot create extra phones', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row) => row.category === 'core' && row.phone === 'PhoneB'
    ? { ...row, phone: 'phoneA' }
    : row);
  const result = validateRows(dir, broken);
  check('case-only phone variation is rejected', result.ok === false && hasError(result, 'CORPUS_COVERAGE'));
}));

test('case-only printer variation cannot create extra printers', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row) => row.category === 'core' && row.printer === 'PrinterB'
    ? { ...row, printer: 'printera' }
    : row);
  const result = validateRows(dir, broken);
  check('case-only printer variation is rejected', result.ok === false && hasError(result, 'CORPUS_COVERAGE'));
}));

test('case-only paper variation cannot create extra paper stocks', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row) => row.category === 'core' && row.paper === 'PaperB'
    ? { ...row, paper: 'papera' }
    : row);
  const result = validateRows(dir, broken);
  check('case-only paper variation is rejected', result.ok === false && hasError(result, 'CORPUS_COVERAGE'));
}));

test('case-only copier variation cannot create multiple copiers', () => withCorpus(({ dir, rows }) => {
  let changed = false;
  const broken = rows.map((row) => {
    if (!changed && row.category === 'degraded-photocopy') {
      changed = true;
      return { ...row, copier: 'copiera' };
    }
    return row;
  });
  const result = validateRows(dir, broken);
  check('case-only copier variation is not multiple copiers', !hasError(result, 'CORPUS_COPIER_MULTIPLE'));
  check('case-only copier variation resolves to one copier', result.stats.copiers === 1);
  check('otherwise-valid case-only copier variant passes', result.ok === true);
}));

test('leading and trailing whitespace cannot bypass comparisons', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row) => row.category === 'core' && row.phone === 'PhoneB'
    ? { ...row, phone: ' PhoneA ' }
    : row);
  const result = validateRows(dir, broken);
  check('whitespace-only phone variant is rejected', result.ok === false && hasError(result, 'CORPUS_COVERAGE'));
}));

test('properly distinct identifiers remain distinct', () => withCorpus(({ dir }) => {
  const result = validateCorpus({ corpusDir: dir, repoRoot });
  check('two phones remain distinct', result.ok === true && result.stats.phones === 2);
  check('two printers remain distinct', result.stats.printers === 2);
  check('two paper stocks remain distinct', result.stats.papers === 2);
  check('one copier remains distinct', result.stats.copiers === 1);
  check('normalisation is case-insensitive', normaliseIdentifier('  PhoneA  ') === normaliseIdentifier('phonea'));
}));

// --- F-03 and F-05: filesystem safety -------------------------------------

test('missing image file is rejected', () => withCorpus(({ dir, rows }) => {
  fs.rmSync(path.join(dir, rows[0].file));
  const result = validateCorpus({ corpusDir: dir, repoRoot });
  check('missing image fails safely', result.ok === false && hasError(result, 'CORPUS_FILE_MISSING'));
}));

test('duplicate filename is rejected', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row, index) => index === 1 ? { ...row, file: rows[0].file } : row);
  const result = validateRows(dir, broken);
  check('duplicate filename is rejected', result.ok === false && hasError(result, 'CORPUS_DUPLICATE'));
}));

test('duplicate sha256 is rejected', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row, index) => index === 1 ? { ...row, sha256: rows[0].sha256 } : row);
  const result = validateRows(dir, broken);
  check('duplicate checksum is rejected', result.ok === false && hasError(result, 'CORPUS_DUPLICATE'));
}));

test('relative path traversal is rejected', () => {
  const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-traversal-'));
  try {
    const escape = path.join(outsideDir, 'escape.jpg');
    const content = Buffer.from('synthetic traversal fixture');
    fs.writeFileSync(escape, content);
    withCorpus(({ dir, rows }) => {
      const broken = rows.map((row, index) => index === 0
        ? { ...row, file: `../${path.basename(outsideDir)}/${path.basename(escape)}`, sha256: sha256(content) }
        : row);
      const result = validateRows(dir, broken);
      check('relative traversal is rejected', result.ok === false && hasError(result, 'CORPUS_FILE_PATH'));
    });
  } finally {
    fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});

test('absolute image path outside the corpus is rejected', () => {
  const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-absolute-'));
  try {
    const escape = path.join(outsideDir, 'escape.jpg');
    const content = Buffer.from('synthetic absolute-path fixture');
    fs.writeFileSync(escape, content);
    withCorpus(({ dir, rows }) => {
      const broken = rows.map((row, index) => index === 0
        ? { ...row, file: escape, sha256: sha256(content) }
        : row);
      const result = validateRows(dir, broken);
      check('absolute image path is rejected', result.ok === false && hasError(result, 'CORPUS_FILE_PATH'));
    });
  } finally {
    fs.rmSync(outsideDir, { recursive: true, force: true });
  }
});

if (!SYMLINKS_SUPPORTED) {
  if (REQUIRE_SYMLINK_TESTS) {
    test('symlink support is required', () => {
      check('ZEDU_REQUIRE_SYMLINK_TESTS=1 requires file symlink support', false);
    });
  } else {
    console.log('SKIP symlink containment tests: this environment cannot create file symlinks (Windows permissions).');
  }
} else {
  symlinkTest(SYMLINK_TEST_NAMES[0], (expect) => {
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-symlink-outside-'));
    try {
      const target = path.join(outsideDir, 'escape.jpg');
      const content = Buffer.from('synthetic symlink escape fixture');
      fs.writeFileSync(target, content);
      withCorpus(({ dir, rows }) => {
        const linkPath = path.join(dir, rows[0].file);
        fs.rmSync(linkPath, { force: true });
        fs.symlinkSync(target, linkPath, 'file');
        const broken = rows.map((row, index) => index === 0 ? { ...row, sha256: sha256(content) } : row);
        const result = validateRows(dir, broken);
        expect('symlink to external target is rejected', result.ok === false && hasError(result, 'CORPUS_FILE_PATH'));
      });
    } finally {
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });

  symlinkTest(SYMLINK_TEST_NAMES[1], (expect) => withCorpus(({ dir, rows }) => {
    const target = path.join(repoRoot, 'package.json');
    const content = fs.readFileSync(target);
    const linkPath = path.join(dir, rows[0].file);
    fs.rmSync(linkPath, { force: true });
    fs.symlinkSync(target, linkPath, 'file');
    const broken = rows.map((row, index) => index === 0 ? { ...row, sha256: sha256(content) } : row);
    const result = validateRows(dir, broken);
    expect('symlink into repository is rejected', result.ok === false && hasError(result, 'CORPUS_FILE_PATH'));
  }));

  symlinkTest(SYMLINK_TEST_NAMES[2], (expect) => withCorpus(({ dir, rows }) => {
    const target = path.join(dir, 'inside-symlink-target.jpg');
    const content = makeFixturePng(700);
    fs.writeFileSync(target, content);
    const linkPath = path.join(dir, rows[0].file);
    fs.rmSync(linkPath, { force: true });
    fs.symlinkSync(target, linkPath, 'file');
    const broken = rows.map((row, index) => index === 0 ? { ...row, sha256: sha256(content) } : row);
    const result = validateRows(dir, broken);
    expect('internal symlink target is accepted', result.ok === true);
  }));

  symlinkTest(SYMLINK_TEST_NAMES[3], (expect) => withCorpus(({ dir, rows }) => {
    const linkPath = path.join(dir, rows[0].file);
    fs.rmSync(linkPath, { force: true });
    fs.symlinkSync(path.join(dir, 'missing-target.jpg'), linkPath, 'file');
    const result = validateCorpus({ corpusDir: dir, repoRoot });
    expect('dangling symlink fails safely', result.ok === false && hasError(result, 'CORPUS_FILE_MISSING'));
  }));

  symlinkTest(SYMLINK_TEST_NAMES[4], (expect) => {
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-symlink-manifest-'));
    try {
      withCorpus(({ dir }) => {
        const manifestPath = path.join(dir, 'manifest.csv');
        const outsideManifest = path.join(outsideDir, 'manifest.csv');
        fs.writeFileSync(outsideManifest, fs.readFileSync(manifestPath));
        fs.rmSync(manifestPath, { force: true });
        fs.symlinkSync(outsideManifest, manifestPath, 'file');
        const result = validateCorpus({ corpusDir: dir, repoRoot });
        expect('manifest symlink outside is rejected', result.ok === false && hasError(result, 'MANIFEST_PATH'));
      });
    } finally {
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });

  test('swapped image symlink is rejected on re-resolution before measurement', () => {
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-symlink-toctou-'));
    try {
      const target = path.join(outsideDir, 'escape.jpg');
      fs.writeFileSync(target, Buffer.from('synthetic TOCTOU fixture'));
      withCorpus(({ dir, rows }) => {
        const validated = validateCorpus({ corpusDir: dir, repoRoot });
        check('corpus validates before the swap', validated.ok === true);
        const linkPath = path.join(dir, rows[0].file);
        fs.rmSync(linkPath, { force: true });
        fs.symlinkSync(target, linkPath, 'file');
        check('re-resolution rejects the swapped symlink', resolveImagePath(dir, rows[0].file) === null);
      });
    } finally {
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });
}

if (SYMLINKS_SUPPORTED && REQUIRE_SYMLINK_TESTS) {
  check('all five symlink tests executed', symlinkExecuted.length === SYMLINK_TEST_NAMES.length);
}

// --- F-05: CLI behaviour --------------------------------------------------

function envWithoutCorpus() {
  return { ZEDU_CORPUS_DIR: undefined };
}

test('CLI fails without corpus configuration', () => {
  const result = runGate([], envWithoutCorpus());
  check('missing configuration exits 1', result.status === 1);
  check('missing configuration reports CORPUS_DIR_REQUIRED', /CORPUS_DIR_REQUIRED/.test(result.stderr));
});

test('CLI fails when the manifest is missing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-cli-empty-'));
  try {
    const result = runGate(['--corpus', dir]);
    check('missing manifest exits 1', result.status === 1);
    check('missing manifest reports MANIFEST_MISSING', /MANIFEST_MISSING/.test(result.stderr));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI rejects an inside-repository corpus', () => {
  const result = runGate(['--corpus', path.join(repoRoot, 'tests', 'corpus')]);
  check('inside-repository corpus exits 1', result.status === 1);
  check('inside-repository corpus reports CORPUS_DIR_INSIDE_REPO', /CORPUS_DIR_INSIDE_REPO/.test(result.stderr));
});

test('CLI rejects an invalid correlation truth', () => withCorpus(({ dir, rows }) => {
  const broken = rows.map((row, index) => index === 0 ? withTruths(row, 'A') : row);
  writeManifest(dir, broken);
  const result = runGate(['--corpus', dir, '--validate-only']);
  check('invalid truth exits 1', result.status === 1);
  check('invalid truth reports CORPUS_TRUTH_LENGTH', /CORPUS_TRUTH_LENGTH/.test(result.stderr));
  check('invalid truth runs no measurement', /No recognition measurement was run/.test(result.stderr));
}));

test('CLI accepts a valid synthetic corpus in validate-only mode', () => withCorpus(({ dir }) => {
  const result = runGate(['--corpus', dir, '--validate-only']);
  check('valid corpus exits 0', result.status === 0);
  check('valid corpus reports VALID', /\[corpus-gate\] VALID/.test(result.stdout));
  check('valid corpus reports 60 records', /60 total/.test(result.stdout));
}));

summary();
