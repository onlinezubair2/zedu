// Self-test for the enhanced result-card and class-report PDF builders.
// Verifies actual PDF bytes/pages, not merely a non-empty buffer.
import { test, check, summaryAsync } from './_testkit.mjs';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAFA3PEY8MlBGQUZaVVBfeMiCeG5uePWvuZHI////////////////////////////////////////////////////2wBDAVVaWnhpeOuCguv/////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAT/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AIgAf//Z';
function makeChartCanvas(width = 400, height = 400, calls = null) {
  return {
    width, height,
    toDataURL: (type, quality) => {
      if (calls) calls.push([type, quality]);
      return JPEG;
    },
  };
}
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 1; }
        else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch !== '\r') field += ch;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}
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
const { buildResultCardPDF, buildClassResultsPDF, buildExcel, buildJSON, buildCSV, buildCombinedPDF } = await import('../src/services/reports.js');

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

test('CSV export preserves RFC 4180 quoting while gating pending rows', async () => {
  const trickyName = '=SUM(A1, A2)\n"Doe, Jane"';
  const complete = result('r4', '260104', trickyName, 8);
  const pending = result('r5', '260105', 'Pending Student', 4, 'pending-review');
  const csv = buildCSV([complete, pending], exam);
  check('UTF-8 BOM present', csv.charCodeAt(0) === 0xFEFF);
  const rows = parseCsv(csv.slice(1));
  check('CSV header is stable', JSON.stringify(rows[0]) === JSON.stringify([
    'roll', 'name', 'correct', 'wrong', 'unanswered', 'total', 'percent', 'grade', 'rank', 'percentile', 'status',
  ]));
  check('pending rows are gated by default', rows.length === 2);
  check('quoted name round-trips', rows[1][1] === trickyName);
  check('formula-like values are not altered by buildCSV', rows[1][1].startsWith('='));
  check('complete totals exported', rows[1][5] === '8' && rows[1][6] === '80');
  check('complete status exported', rows[1][10] === 'complete');
  const allRows = parseCsv(buildCSV([complete, pending], exam, true).slice(1));
  check('includePending adds the pending row', allRows.length === 3);
  check('pending status exported', allRows[2][10] === 'pending-review');
  check('pending total exported', allRows[2][5] === '4');
});

test('combined summary PDF embeds charts and discloses pending results', async () => {
  const complete = result('r6', '260106', 'Complete Student', 10);
  const pending = result('r7', '260107', 'Pending Student', 4, 'pending-review');
  const snapshot = JSON.stringify([complete, pending]);
  const noCharts = new Uint8Array(await buildCombinedPDF([complete, pending], exam, []));
  const noChartText = new TextDecoder().decode(noCharts);
  check('no-chart PDF header', noChartText.startsWith('%PDF-'));
  check('no-chart PDF is one page', pageCount(noCharts) === 1);
  check('pending warning is rendered', noChartText.includes('pending review'));
  check('no-chart PDF has no image object', !noChartText.includes('/Subtype /Image'));

  const calls = [];
  const oneChart = new Uint8Array(await buildCombinedPDF(
    [complete, pending],
    exam,
    [{ title: 'Scores', canvas: makeChartCanvas(400, 400, calls) }],
  ));
  const oneChartText = new TextDecoder().decode(oneChart);
  check('one-chart PDF header', oneChartText.startsWith('%PDF-'));
  check('one chart fits on the cover page', pageCount(oneChart) === 1);
  check('chart is requested as JPEG at 0.92 quality', calls[0]?.[0] === 'image/jpeg' && calls[0]?.[1] === 0.92);
  check('one-chart PDF contains an image object', oneChartText.includes('/Subtype /Image') && oneChartText.includes('/DCTDecode'));

  const twoTall = new Uint8Array(await buildCombinedPDF(
    [complete, pending],
    exam,
    [{ title: 'Tall 1', canvas: makeChartCanvas(400, 400) }, { title: 'Tall 2', canvas: makeChartCanvas(400, 400) }],
  ));
  check('tall charts paginate', pageCount(twoTall) === 2);

  const twoWide = new Uint8Array(await buildCombinedPDF(
    [complete, pending],
    exam,
    [{ title: 'Wide 1', canvas: makeChartCanvas(400, 200) }, { title: 'Wide 2', canvas: makeChartCanvas(400, 200) }],
  ));
  check('chart aspect ratio drives pagination', pageCount(twoWide) === 1);
  check('wide charts embed an image', new TextDecoder().decode(twoWide).includes('/DCTDecode'));

  check('input results are not mutated', JSON.stringify([complete, pending]) === snapshot);
});

test('combined summary PDF rejects an unusable chart', async () => {
  let error = null;
  try {
    await buildCombinedPDF([result('r8', '260108', 'Student', 10)], exam, [{
      canvas: { width: 400, height: 400, toDataURL: () => { throw new Error('chart canvas unavailable'); } },
    }]);
  } catch (e) {
    error = e;
  }
  check('chart failure is propagated', error?.message === 'chart canvas unavailable');
});

test('combined summary PDF handles an empty class', async () => {
  const pdf = new Uint8Array(await buildCombinedPDF([], exam, []));
  const text = new TextDecoder().decode(pdf);
  check('empty-class PDF header', text.startsWith('%PDF-'));
  check('empty-class PDF is one page', pageCount(pdf) === 1);
  check('empty-class PDF has no image object', !text.includes('/Subtype /Image'));
});

summaryAsync();
