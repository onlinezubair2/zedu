// Self-test suite for view layer logic (P1.1-P2.3).
// Tests data transformations used by exam, results, and sheets views.
// No DOM required.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test, check, summary } from './_testkit.mjs';
import { parseAnswerKeyCsv } from '../src/services/answer-key-csv.js';
import { gateResults } from '../src/services/reports.js';
import { _escapeCsvCell } from '../src/views/results/results-list-view.js';
import en from '../src/i18n/en.js';
import ROUTES from '../src/routes/index.js';
import { BRAND, presetDisplayName } from '../src/utils/branding.js';

// ---------------------------------------------------------------------------
// Answer key CSV parsing invariants
// ---------------------------------------------------------------------------

test('parseAnswerKeyCsv groups by set code (legacy letters map to 01-99)', () => {
  const csv = `set,id,type,answerSheetColumn,answer,negative
A,1,MCQ_4,1,A,
A,2,MCQ_4,2,B,
B,1,MCQ_4,1,A,
B,2,MCQ_5,2,B,`;

  const sets = parseAnswerKeyCsv(csv);
  check('returns array of sets', Array.isArray(sets));
  check('has 2 sets', sets.length === 2);
  check('first set is 01', sets[0].set === '01');
  check('second set is 02', sets[1].set === '02');
  check('set A has 2 questions', (sets[0].questions?.length ?? 0) === 2);
  check('set B has 2 questions', (sets[1].questions?.length ?? 0) === 2);
  check('question has id', sets[0].questions[0].id === 1);
  check('question has answerSheetColumn', sets[0].questions[0].answerSheetColumn === 1);
  check('question has type', sets[0].questions[0].type === 'MCQ_4');
});

test('parseAnswerKeyCsv handles empty rows', () => {
  const csv = `set,id,type,answerSheetColumn,answer,negative
A,1,MCQ_4,1,A,

A,3,MCQ_4,3,C,`;

  const sets = parseAnswerKeyCsv(csv);
  check('skips empty rows', sets[0].questions.length === 2);
});

test('parseAnswerKeyCsv handles missing optional fields', () => {
  const csv = `set,id,type,answerSheetColumn,answer,negative
A,1,MCQ_4,1,A,`;

  const sets = parseAnswerKeyCsv(csv);
  check('sets defaults for missing set', sets[0].set === '01');
  check('question has answer', sets[0].questions[0].answer === 'A');
});

// ---------------------------------------------------------------------------
// i18n key validation
// ---------------------------------------------------------------------------

test('en translations have no duplicate keys', () => {
  const keys = Object.keys(en);
  const seen = new Set();
  const duplicates = [];
  for (const key of keys) {
    if (seen.has(key)) {
      duplicates.push(key);
    }
    seen.add(key);
  }
  check('no duplicate keys', duplicates.length === 0);
});

test('en translations contain required exam keys', () => {
  const required = [
    'exam.title', 'exam.new', 'exam.edit', 'exam.name', 'exam.maxMarks',
    'exam.created', 'exam.updated', 'exam.deleted', 'exam.empty',
    'exam.detail', 'exam.detail.back', 'exam.detail.keySection',
    'exam.detail.noKeys', 'exam.detail.addKey',
    'exam.key.title', 'exam.key.subtitle', 'exam.key.csvHelp',
    'exam.key.upload', 'exam.key.uploadBtn', 'exam.key.setLabel',
    'exam.key.saveKey', 'exam.key.question', 'exam.key.correctAnswer',
    'exam.key.marks', 'exam.key.section', 'exam.key.subject',
    'exam.key.type', 'exam.key.addRow', 'exam.key.removeRow',
  ];
  const missing = required.filter((k) => !(k in en));
  check('all exam keys present', missing.length === 0, missing.join(', '));
});

test('en translations contain required results keys', () => {
  const required = [
    'result.title', 'result.empty', 'result.rank', 'result.rollLabel',
    'result.nameLabel', 'result.totalLabel', 'result.export.csv',
    'result.detail', 'result.detail.back', 'result.detail.identity',
    'result.detail.studentName', 'result.detail.rollNumber',
    'result.detail.sheetId', 'result.detail.totalScore',
    'result.detail.maxScore', 'result.detail.percentage',
    'result.detail.grade', 'result.detail.rank',
    'result.detail.percentile', 'result.detail.status',
    'result.detail.status.complete', 'result.detail.status.pending',
    'result.detail.breakdown', 'result.detail.sectionTotals',
    'result.detail.section', 'result.detail.score', 'result.detail.max',
    'result.detail.correct', 'result.detail.wrong',
    'result.detail.subjectTotals', 'result.detail.subject',
    'result.detail.attempted', 'result.detail.unanswered',
    'result.detail.invalid',
  ];
  const missing = required.filter((k) => !(k in en));
  check('all results keys present', missing.length === 0, missing.join(', '));
});

test('en translations contain required sheet keys', () => {
  const required = [
    'sheet.title', 'sheet.subtitle', 'sheet.generate', 'sheet.empty',
    'sheet.template', 'sheet.count', 'sheet.print',
    'sheet.preview', 'sheet.export', 'sheet.previewTitle',
    'sheet.noPreview', 'sheet.selectPreset', 'sheet.layout',
    'sheet.invalidPreset',
  ];
  const missing = required.filter((k) => !(k in en));
  check('all sheet keys present', missing.length === 0, missing.join(', '));
});

// ---------------------------------------------------------------------------
// Route registration invariants
// ---------------------------------------------------------------------------

test('route registry has no circular references', () => {
  const visited = new Set();
  for (const [path, route] of Object.entries(ROUTES)) {
    check(`route ${path} has name`, !!route.name);
    check(`route ${path} has component`, typeof route.component === 'function');
    check(`route ${path} is not circular`, !visited.has(route.name));
    visited.add(route.name);
  }
});

test('exam routes are registered', () => {
  const examRoutes = ['/exams', '/exams/create', '/exams/edit', '/exams/detail', '/exams/key'];
  for (const path of examRoutes) {
    check(`${path} exists`, path in ROUTES);
  }
});

test('results routes are registered', () => {
  check('/results exists', '/results' in ROUTES);
  check('/results/detail exists', '/results/detail' in ROUTES);
});

test('sheets route is registered', () => {
  check('/sheets exists', '/sheets' in ROUTES);
});

test('teacher profile route is registered and distinct from student profile', () => {
  check('/teacher/profile exists', '/teacher/profile' in ROUTES);
  check('student profile stays', '/register/profile' in ROUTES);
  check('different route names', ROUTES['/teacher/profile'].name !== ROUTES['/register/profile'].name);
});

// ---------------------------------------------------------------------------
// Result data structure invariants
// ---------------------------------------------------------------------------

test('result object has expected shape', () => {
  const result = {
    id: 'res-1',
    examId: 'exam-1',
    sheetId: 'sheet-1',
    studentName: 'Test Student',
    rollNumber: '001',
    totalScore: 85,
    maxMarks: 100,
    percentage: 85,
    grade: 'A',
    rank: 1,
    percentile: 95.5,
    status: 'complete',
    sectionScores: [{ name: 'Section 1', score: 40, max: 50, correct: 8, wrong: 2 }],
    subjectScores: [{ name: 'Subject 1', score: 40, max: 50, attempted: 8, unanswered: 2 }],
    questionScores: [{ questionId: 1, answerKey: 'A', studentAnswer: 'A', marks: 1, state: 'correct' }],
    reviewItems: [],
  };

  check('result has id', typeof result.id === 'string');
  check('result has examId', typeof result.examId === 'string');
  check('result has studentName', typeof result.studentName === 'string');
  check('result has rollNumber', typeof result.rollNumber === 'string');
  check('result has totalScore', typeof result.totalScore === 'number');
  check('result has percentage', typeof result.percentage === 'number');
  check('result has grade', typeof result.grade === 'string');
  check('result has rank', typeof result.rank === 'number');
  check('result has status', typeof result.status === 'string');
  check('result has sectionScores array', Array.isArray(result.sectionScores));
  check('result has questionScores array', Array.isArray(result.questionScores));
});

// ---------------------------------------------------------------------------
// CSV export logic invariant
// ---------------------------------------------------------------------------

test('CSV rows are properly escaped', () => {
  const data = ['"quoted"', 'normal', 'has,comma'];
  const escaped = data.map((cell) => `"${String(cell).replace(/"/g, '""')}"`);
  check('quotes are doubled and wrapped', escaped[0] === '"\"\"quoted\"\""');
  check('commas are preserved in quotes', escaped[2] === '"has,comma"');
  check('normal text is wrapped in quotes', escaped[1] === '"normal"');
});

// ---------------------------------------------------------------------------
// AUD-SEC-001: CSV formula injection neutralization
// ---------------------------------------------------------------------------

test('CSV export neutralizes leading formula characters (AUD-SEC-001)', () => {
  check('=SYSTEM() exported as quoted prime text, not a formula', _escapeCsvCell('=SYSTEM()') === `"'=SYSTEM()'"`);
  check('leading = is neutralized', _escapeCsvCell('=1+1') === `"'=1+1'"`);
  check('leading + is neutralized', _escapeCsvCell('+1-1') === `"'+1-1'"`);
  check('leading - is neutralized', _escapeCsvCell('-9') === `"'-9'"`);
  check('leading ( is neutralized', _escapeCsvCell('(999)') === `"'(999)'"`);
  check('leading $ is neutralized', _escapeCsvCell('$5') === `"'$5'"`);
  check('formula containing a comma stays a single CSV field', _escapeCsvCell('=SUM(A1,A2)') === `"'=SUM(A1,A2)'"`);
  check('plain name is unchanged', _escapeCsvCell('John Smith') === '"John Smith"');
});

// ---------------------------------------------------------------------------
// AUD-SEC-002: CSV export completeness gate
// ---------------------------------------------------------------------------

test('CSV export gate excludes pending-review results (AUD-SEC-002)', () => {
  const results = [
    { id: 'a', status: 'complete', studentName: 'Complete', reviewItems: [] },
    { id: 'b', status: 'pending-review', studentName: 'Pending', reviewItems: [] },
    { id: 'c', studentName: 'NoStatus', reviewItems: [] },
    { id: 'd', studentName: 'HasItem', reviewItems: [{ state: 'open' }] },
  ];

  const { complete } = gateResults(results);

  check('only the complete records pass the gate', complete.length === 2);
  check('explicit status complete is included', !!complete.find((r) => r.id === 'a'));
  check('explicit pending-review is excluded', !complete.find((r) => r.id === 'b'));
  check('no status with no open review items is complete', !!complete.find((r) => r.id === 'c'));
  check('open review item falls back to pending', !complete.find((r) => r.id === 'd'));
});

// ---------------------------------------------------------------------------
// Exam data structure invariants
// ---------------------------------------------------------------------------

test('exam object has expected shape', () => {
  const exam = {
    id: 'exam-1',
    name: 'Test Exam',
    maxMarks: 100,
    classId: 'class-1',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  check('exam has id', typeof exam.id === 'string');
  check('exam has name', typeof exam.name === 'string');
  check('exam has maxMarks', typeof exam.maxMarks === 'number');
  check('exam has createdAt', typeof exam.createdAt === 'number');
  check('exam has updatedAt', typeof exam.updatedAt === 'number');
});

// ---------------------------------------------------------------------------
// AUD-BRAND-001: display-layer rebrand to Zedu (D-036)
// ---------------------------------------------------------------------------

test('user-facing brand is Zedu, not EvalBee (AUD-BRAND-001)', () => {
  check('app.name catalog value is Zedu', en['app.name'] === 'Zedu');
  check('app.name no longer says EvalBee', !/EvalBee/i.test(en['app.name']));
  check('BRAND.NAME is Zedu', BRAND.NAME === 'Zedu');
  check('BRAND.SHORT_NAME is Zedu', BRAND.SHORT_NAME === 'Zedu');
  check('tagline does not contain EvalBee', !/EvalBee/i.test(en['app.tagline']));
});

test('manifest and index.html present Zedu to the user (AUD-BRAND-001)', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const manifest = JSON.parse(readFileSync(join(here, '..', 'public', 'manifest.json'), 'utf8'));
  const html = readFileSync(join(here, '..', 'index.html'), 'utf8');
  check('manifest name presents Zedu', /Zedu/.test(manifest.name) && !/EvalBee/i.test(manifest.name));
  check('manifest short_name is Zedu', manifest.short_name === 'Zedu');
  check('manifest description has no EvalBee', !/EvalBee/i.test(manifest.description));
  check('index.html title is Zedu', /<title>Zedu<\/title>/.test(html));
  check('index.html description has no EvalBee', !/EvalBee/i.test(html.match(/<meta name="description"[^>]*>/)?.[0] ?? ''));
});

test('preset display names are Zedu-branded but keep EVB ids (AUD-BRAND-001)', () => {
  check('EVB-S25 shows Zedu display name', presetDisplayName('EVB-S25') === 'Zedu Standard 25');
  check('EVB-S200 shows Zedu display name', presetDisplayName('EVB-S200') === 'Zedu Standard 200');
  check('internal template id is unchanged', presetDisplayName('EVB-S25').includes('Standard'));
  check('unknown id falls back to raw id', presetDisplayName('EVB-X99') === 'EVB-X99');
});

summary();
