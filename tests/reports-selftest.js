// Self-test for src/services/reports.js — P4.3 bubble-sheet annotation wiring.
// Pure logic (annotationQuestions / dominantPick) is exercised directly. The
// end-to-end per-student PDF path uses a headless DOM stub: a canvas whose
// toBlob yields a Uint8Array (jsPDF's Node build cannot read a Blob) and a
// Canvas2D context stub backed by a Proxy so any drawing method is available.
import { unzipSync } from 'fflate';
import { test, check, summaryAsync } from './_testkit.mjs';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

function makeCtx() {
  const noop = () => {};
  const base = {
    clearRect: noop, fillRect: noop, strokeRect: noop, fillText: noop, strokeText: noop,
    stroke: noop, fill: noop, beginPath: noop, moveTo: noop, lineTo: noop, arc: noop,
    arcTo: noop, closePath: noop, quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    setLineDash: noop, clip: noop, transform: noop,
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: '',
    textBaseline: '', globalAlpha: 1, globalCompositeOperation: 'source-over',
  };
  return new Proxy(base, {
    get(t, k) { if (k in t) return t[k]; return noop; },
    set(t, k, v) { t[k] = v; return true; },
  });
}

function makeCanvas() {
  return {
    width: 300, height: 60,
    getContext: () => makeCtx(),
    toDataURL: () => 'data:image/png;base64,' + PNG.toString('base64'),
    toBlob: (cb) => cb(new Uint8Array(PNG)),
  };
}

globalThis.document = { createElement: () => makeCanvas() };

const reports = await import('../src/services/reports.js');
const { dominantPick, annotationQuestions, buildPerStudentPDFs } = reports.default;

// ---- dominantPick: the student's pick lives in reads[], not questionScores ----
test('dominantPick returns the single highest fill >= 0.5', () => {
  const reads = [
    { questionId: 1, option: 'A', fillRatio: 0.9 },
    { questionId: 1, option: 'B', fillRatio: 0.7 },
    { questionId: 2, option: 'C', fillRatio: 1 },
  ];
  check('picks the strongest mark among competing fills', dominantPick(reads, 1) === 'A');
  check('ignores other questions', dominantPick(reads, 2) === 'C');
});

test('dominantPick returns null when nothing reached the 0.5 threshold', () => {
  const reads = [{ questionId: 1, option: 'A', fillRatio: 0.2 }];
  check('no fill >= 0.5 -> null', dominantPick(reads, 1) === null);
});

test('dominantPick tolerates missing / non-finite fills', () => {
  check('undefined reads -> null', dominantPick(undefined, 1) === null);
  check('non-finite fillRatio ignored', dominantPick([{ questionId: 1, option: 'A', fillRatio: NaN }], 1) === null);
  check('option missing -> null/undefined', dominantPick([{ questionId: 1, fillRatio: 1 }], 1) == null);
});

// ---- annotationQuestions: map a persisted result onto the annotation card ----
test('annotationQuestions uses attempted questions and layers the pick', () => {
  const r = {
    reads: [
      { questionId: 1, option: 'A', fillRatio: 0.9 },
      { questionId: 3, option: 'D', fillRatio: 0.6 },
    ],
    questionScores: [
      { questionId: 1, key: 'A', outcome: 'correct', marks: 4, max: 4, attempted: true },
      { questionId: 2, key: 'B', outcome: 'unattempted', marks: 0, max: 4, attempted: false },
      { questionId: 3, key: 'D', outcome: 'incorrect', marks: -0.25, max: 4, attempted: true },
    ],
  };
  const questions = annotationQuestions(r);
  check('only attempted questions are kept', questions.length === 2);
  check('preserves source order', questions[0].qId === 1 && questions[1].qId === 3);
  check('layers the student pick from reads[]', questions[0].option === 'A' && questions[1].option === 'D');
  check('carries key / outcome / max', questions[0].key === 'A' && questions[1].outcome === 'incorrect' && questions[0].max === 4);
});

test('annotationQuestions falls back to all questions when nothing attempted', () => {
  const r = {
    reads: [],
    questionScores: [
      { questionId: 1, key: 'A', outcome: 'unattempted', marks: 0, max: 4, attempted: false },
      { questionId: 2, key: 'B', outcome: 'unattempted', marks: 0, max: 4, attempted: false },
    ],
  };
  const questions = annotationQuestions(r);
  check('falls back to all questions so the stamp still renders', questions.length === 2);
});

// ---- end-to-end: per-student PDFs (ZIP) with an annotation page ----
function pageCount(bytes) {
  const s = String.fromCharCode(...bytes);
  const m = s.match(/\/Type\s*\/Page\b/g);
  return m ? m.length : 0;
}

function student(name, roll, scores, reads) {
  return {
    studentName: name, rollNumber: roll,
    total: 42, totalPercent: 84, grade: 'A', rank: 1, percentile: 95,
    setId: '01', maxMarks: 50, totalScore: 42, status: 'complete',
    stats: { correct: 10, wrong: 2, unanswered: 3 },
    questionScores: scores, reads: reads,
  };
}

const attemptedScores = [
  { questionId: 1, key: 'A', outcome: 'correct', marks: 4, max: 4, attempted: true },
  { questionId: 2, key: 'C', outcome: 'incorrect', marks: -0.25, max: 4, attempted: true },
  { questionId: 3, key: 'B', outcome: 'unattempted', marks: 0, max: 4, attempted: false },
];
const attemptedReads = [
  { questionId: 1, option: 'A', fillRatio: 0.9 },
  { questionId: 2, option: 'B', fillRatio: 0.8 },
];

test('buildPerStudentPDFs returns a ZIP with one PDF per student', async () => {
  const zip = await buildPerStudentPDFs([
    student('Ada Lovelace', '101', attemptedScores, attemptedReads),
    student('Grace Hopper', '102', attemptedScores.slice(0, 1), attemptedReads.slice(0, 1)),
  ]);
  check('result is a Uint8Array', zip instanceof Uint8Array);

  const files = unzipSync(zip);
  const pdfs = Object.keys(files).filter((name) => name.endsWith('.pdf'));
  check('one PDF per student', pdfs.length === 2);
  check('every file is a PDF', pdfs.every((name) => new TextDecoder().decode(files[name]).startsWith('%PDF-')));

  const bytes = files[pdfs[0]];
  check('per-student PDF has 2 pages (stats + annotation)', pageCount(bytes) === 2);
});

test('buildPerStudentPDFs refuses duplicate card filenames', async () => {
  let threw = false;
  try {
    await buildPerStudentPDFs([
      student('Same Name', '101', [], []),
      student('Same Name', '101', [], []),
    ]);
  } catch {
    threw = true;
  }
  check('duplicate export refused', threw === true);
});

summaryAsync();
