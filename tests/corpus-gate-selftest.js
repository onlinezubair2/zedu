// Self-test for the P2.10 corpus contract and gate enforcement.
// Uses synthetic placeholder files in the OS temp directory. No real
// photographs, student identities, or browser recognition runs are required.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, check, summary } from './_testkit.mjs';
import {
  MANIFEST_COLUMNS,
  resolveCorpusDir,
  validateCorpus,
} from './corpus/corpus-manifest.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const answers = Array.from({ length: 25 }, () => 'A').join(',');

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

function makeCorpus() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zedu-p2-10-synthetic-'));
  const rows = [];
  let index = 0;

  for (const studentId of ['S01', 'S02', 'S03', 'S04', 'S05']) {
    for (const phone of ['PhoneA', 'PhoneB']) {
      for (const lighting of ['daylight', 'tube-light']) {
        for (const instrument of ['pen', 'pencil']) {
          const file = `core_${studentId}_${phone}_${lighting}_${instrument}.jpg`;
          const content = Buffer.from(`synthetic P2.10 fixture ${file}`);
          fs.writeFileSync(path.join(dir, file), content);
          rows.push({
            file,
            sha256: sha256(content),
            category: 'core',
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
            labellerATruth: answers,
            labellerBTruth: answers,
            adjudicator: '',
            adjudicatedTruth: answers,
          });
          index += 1;
        }
      }
    }
  }

  for (let i = 1; i <= 10; i += 1) {
    const file = `degraded-photocopy_${pad(i)}.jpg`;
    const content = Buffer.from(`synthetic P2.10 fixture ${file}`);
    fs.writeFileSync(path.join(dir, file), content);
    rows.push({
      file,
      sha256: sha256(content),
      category: 'degraded-photocopy',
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
      labellerATruth: answers,
      labellerBTruth: answers,
      adjudicator: '',
      adjudicatedTruth: answers,
    });
  }

  for (let i = 1; i <= 10; i += 1) {
    const file = `degraded-tilted_${pad(i)}.jpg`;
    const content = Buffer.from(`synthetic P2.10 fixture ${file}`);
    fs.writeFileSync(path.join(dir, file), content);
    rows.push({
      file,
      sha256: sha256(content),
      category: 'degraded-tilted',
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
      labellerATruth: answers,
      labellerBTruth: answers,
      adjudicator: '',
      adjudicatedTruth: answers,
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
  const disagreement = Array.from({ length: 25 }, () => 'B').join(',');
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

test('automated fixtures are synthetic, not real photographs', () => withCorpus(({ dir, rows }) => {
  const first = fs.readFileSync(path.join(dir, rows[0].file));
  check('fixture content is a synthetic placeholder', first.toString().startsWith('synthetic P2.10 fixture'));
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

summary();
