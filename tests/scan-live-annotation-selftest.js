// Self-test for the linked Scan Sheet live annotation wiring: an individual
// decoded sheet is graded provisionally and rendered into the session list
// before the batch "Grade all" boundary.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/scan?examId=e1',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;

const ctx = new Proxy({
  clearRect() {}, fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {},
  lineTo() {}, stroke() {}, fill() {}, arc() {}, arcTo() {}, closePath() {}, save() {}, restore() {},
  drawImage() {}, measureText: () => ({ width: 100 }),
  fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '', lineCap: '',
}, { get(target, key) { return key in target ? target[key] : () => {}; }, set(target, key, value) { target[key] = value; return true; } });
dom.window.HTMLCanvasElement.prototype.getContext = () => ctx;
dom.window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,AAAA';

const { default: ScanView } = await import('../src/views/scan/scan-view.js');
const { EventEmitter } = await import('../src/utils/event-emitter.js');

const keySet = {
  id: 'k1', examId: 'e1', set: '01', testId: '201',
  questions: [
    { id: 1, type: 'MCQ_4', answer: 'A' },
    { id: 2, type: 'MCQ_4', answer: 'B' },
  ],
};
const exam = { id: 'e1', name: 'Live Annotation Exam', classId: 'c1', maxMarks: 2, expectedTestId: '201' };

function app() {
  return {
    store: {}, records: null, settings: {}, bus: new EventEmitter(), toast() {}, routeTo: () => Promise.resolve(),
    getAllExams: async () => [exam],
    listAnswerKeys: async () => [keySet],
    getSheetImage: async () => null,
    saveSheetImage: async () => ({}),
  };
}

test('one decoded sheet is provisionally graded immediately', async () => {
  const view = new ScanView(app(), { query: { examId: 'e1' } });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 10));

  const sheet = {
    sheetId: 'sheet-1', state: 'read', buffered: true, identity: '92361',
    templateId: 'tpl-ADM-S50-v1', homography: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    pendingResult: {
      reads: [
        { questionId: 1, option: 'A', fillRatio: 0.9 },
        { questionId: 2, option: 'B', fillRatio: 0.9 },
      ],
      reviewItems: [], rollNumber: '92361', testId: '201', setNumber: '01',
    },
  };
  view.session.sheets = [sheet];
  const provisional = await view._provisionalGrade(sheet);
  check('provisional result produced', Boolean(provisional));
  check('marked provisional', provisional.provisional === true);
  check('score computed', provisional.totalScore === 2 && provisional.maxMarks === 2);
  check('grade computed', provisional.grade === 'A+');

  sheet.provisionalResult = provisional;
  await view._renderAnnotation(sheet, provisional, { width: 100, height: 100 }, true);
  check('annotated preview produced', typeof sheet.annotatedDataUrl === 'string' && sheet.annotatedDataUrl.startsWith('data:image/png'));

  view._renderSessions();
  check('session list shows annotated image', Boolean(root.querySelector('.scan__annotation')));
  check('session list labels provisional score', root.textContent.includes('Provisional'));
  check('session list labels pending grade', root.textContent.includes('Grade pending review'));
});

test('a sheet with no answer key does not fabricate a provisional grade', async () => {
  const noKeyApp = app();
  noKeyApp.listAnswerKeys = async () => [];
  const view = new ScanView(noKeyApp, { query: { examId: 'e1' } });
  view.root = document.createElement('article');
  const sheet = {
    sheetId: 'sheet-2', pendingResult: { reads: [], reviewItems: [], setNumber: '01', testId: '201' },
  };
  const provisional = await view._provisionalGrade(sheet);
  check('no provisional without key', provisional === null);
});

test('a resolved review updates an already-open scan preview', async () => {
  const view = new ScanView(app(), { query: { examId: 'e1' } });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 10));
  const sheet = {
    sheetId: 'sheet-3', state: 'graded', identity: '92361',
    templateId: 'tpl-ADM-S50-v1', homography: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    result: { id: 'r-final', examId: 'e1', sheetId: 'sheet-3', rollNumber: '92361', totalScore: 1, maxMarks: 2, grade: 'D', status: 'pending-review', reviewItems: [{ id: 'rv1', questionId: 1, state: 'open' }], questionScores: [], reads: [] },
  };
  view.session.sheets = [sheet];
  view._renderSessions();
  const resolved = {
    ...sheet.result,
    status: 'complete',
    reviewItems: [{ id: 'rv1', questionId: 1, state: 'resolved' }],
  };
  view.app.bus.emit('result:updated', { result: resolved });
  await new Promise((resolve) => setTimeout(resolve, 10));
  check('sheet result updated from event', sheet.result.status === 'complete' && sheet.result.id === 'r-final');
  check('review count cleared', sheet.reviewCount === 0);
  check('sheet state becomes graded', sheet.state === 'graded');
  view._renderSessions();
  check('preview shows refreshed final state', !root.textContent.includes('Grade pending review') && root.textContent.includes('Graded'));
});

await summaryAsync();
