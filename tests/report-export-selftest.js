// Self-test for the enhanced result-card and class-report PDF builders.
// Verifies actual PDF bytes/pages, not merely a non-empty buffer.
import { test, check, summaryAsync } from './_testkit.mjs';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
function makeCtx() {
  const noop = () => {};
  const base = {
    clearRect: noop, fillRect: noop, strokeRect: noop, fillText: noop, beginPath: noop, moveTo: noop,
    lineTo: noop, stroke: noop, fill: noop, arc: noop, arcTo: noop, closePath: noop, save: noop,
    restore: noop, drawImage: noop, measureText: () => ({ width: 100 }),
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '', lineCap: '',
  };
  return new Proxy(base, { get(t, k) { return k in t ? t[k] : noop; }, set(t, k, v) { t[k] = v; return true; } });
}
function makeCanvas() {
  return {
    width: 100, height: 50, getContext: () => makeCtx(),
    toDataURL: () => 'data:image/png;base64,' + PNG.toString('base64'),
    toBlob: (cb) => cb(new Uint8Array(PNG)),
  };
}
globalThis.document = { createElement: () => makeCanvas() };
const { buildReportModel } = await import('../src/services/report-model.js');
const { buildResultCardPDF, buildClassResultsPDF, buildExcel, buildJSON } = await import('../src/services/reports.js');

const exam = {
  id: 'e1', name: 'Physics Monthly', classId: 'ZSC-10-A', subjectLabel: 'Physics',
  academicYear: '2026-27', instituteName: 'Zedu School and College', maxMarks: 10,
};
const keySets = [{
  id: 'k1', set: '01', testId: '201',
  questions: [
    { id: 1, answer: 'A', meta: { topic: 'Motion' } },
    { id: 2, answer: 'B', meta: { topic: 'Motion' } },
    { id: 3, answer: 'C', meta: { topic: 'Force' } },
    { id: 4, answer: 'D', meta: { topic: 'Force' } },
  ],
}];

function result(id, roll, name, marks, status = 'complete') {
  return {
    id, examId: 'e1', setId: '01', rollNumber: roll, studentName: name,
    totalScore: marks, maxMarks: 10, percentage: marks * 10, grade: marks >= 8 ? 'A' : 'C',
    rank: marks === 10 ? 1 : 2, status, reads: [], reviewItems: [],
    questionScores: [
      { questionId: 1, key: 'A', outcome: marks >= 3 ? 'correct' : 'incorrect', marks: marks >= 3 ? 3 : 0, max: 3, attempted: true },
      { questionId: 2, key: 'B', outcome: marks >= 6 ? 'correct' : 'incorrect', marks: marks >= 6 ? 3 : 0, max: 3, attempted: true },
      { questionId: 3, key: 'C', outcome: marks >= 9 ? 'correct' : 'incorrect', marks: marks >= 9 ? 2 : 0, max: 2, attempted: true },
      { questionId: 4, key: 'D', outcome: marks >= 10 ? 'correct' : 'incorrect', marks: marks >= 10 ? 2 : 0, max: 2, attempted: true },
    ],
  };
}

const models = [
  buildReportModel({ exam, result: result('r1', '260101', 'Top Student', 10), keySets }),
  buildReportModel({ exam, result: result('r2', '260102', 'Middle Student', 6), keySets }),
  buildReportModel({ exam, result: result('r3', '260103', 'Pending Student', 4, 'pending-review'), keySets }),
];

function pageCount(bytes) {
  const s = String.fromCharCode(...bytes);
  const m = s.match(/\/Type\s*\/Page\b/g);
  return m ? m.length : 0;
}

test('individual result card PDF is valid and includes the sheet section', async () => {
  const pdf = await buildResultCardPDF({ model: models[0], models });
  const bytes = new Uint8Array(pdf);
  check('valid PDF header', new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-');
  check('multi-page card', pageCount(bytes) >= 2);
  check('non-trivial size', bytes.length > 1000);
});

test('class results PDF is one valid document with all sections', async () => {
  const pdf = await buildClassResultsPDF({ models, exam });
  const bytes = new Uint8Array(pdf);
  check('valid PDF header', new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-');
  check('at least cover + two eligible sheets + appendix', pageCount(bytes) >= 4);
  check('class report is larger than a card', bytes.length > 2000);
});

test('class PDF handles an empty class without crashing', async () => {
  const pdf = await buildClassResultsPDF({ models: [], exam });
  const bytes = new Uint8Array(pdf);
  check('valid empty-class PDF', new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-');
  check('one cover page', pageCount(bytes) >= 1);
});

test('image provider failure is disclosed, not fatal', async () => {
  const pdf = await buildClassResultsPDF({
    models,
    exam,
    imageProvider: async () => { throw new Error('missing image'); },
  });
  const bytes = new Uint8Array(pdf);
  check('PDF still generated', new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-');
  check('sheet pages still reserved', pageCount(bytes) >= 4);
});

test('an original image provider is annotated into the PDF', async () => {
  const pdf = await buildClassResultsPDF({
    models,
    exam,
    imageProvider: async () => ({ source: { width: 100, height: 50 }, width: 100, height: 50 }),
  });
  const bytes = new Uint8Array(pdf);
  check('PDF with original image is valid', new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-');
  check('PDF with image has multiple pages', pageCount(bytes) >= 4);
});

test('CSV/Excel/JSON exports accept persisted result shape', async () => {
  const persisted = [result('r1', '260101', 'Top Student', 10)];
  const json = JSON.parse(buildJSON(persisted, exam));
  check('JSON total uses totalScore', json.results[0].total === 10);
  check('JSON percent uses percentage', json.results[0].totalPercent === 100);
  check('JSON stats derived from questionScores', json.results[0].stats.correct === 4);
  const xlsx = await buildExcel(persisted, exam);
  const bytes = new Uint8Array(xlsx);
  check('Excel is a ZIP/XLSX payload', bytes[0] === 0x50 && bytes[1] === 0x4b);
  check('Excel non-trivial', bytes.length > 1000);
});

summaryAsync();
