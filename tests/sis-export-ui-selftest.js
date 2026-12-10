// UI self-test for the P4.4 SIS export action in the Results workflow.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/results?examId=e1',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;
globalThis.URL.createObjectURL = () => 'blob:stub';
globalThis.URL.revokeObjectURL = () => {};
dom.window.URL.createObjectURL = globalThis.URL.createObjectURL;
dom.window.URL.revokeObjectURL = globalThis.URL.revokeObjectURL;
dom.window.HTMLAnchorElement.prototype.click = function click() {};

const { default: ResultsListView } = await import('../src/views/results/results-list-view.js');
const { t } = await import('../src/utils/i18n.js');

function result(overrides = {}) {
  return {
    id: 'r1', examId: 'e1', setId: '01', rollNumber: '000023', studentId: '000023',
    studentName: 'Ali Ahmed', totalScore: 42, maxMarks: 50, percentage: 84,
    status: 'complete', rank: 1, createdAt: Date.UTC(2026, 11, 10),
    identitySnapshot: { studentId: '000023', rollNumber: '000023', studentName: 'Ali Ahmed', classId: 'c1' },
    ...overrides,
  };
}

function makeApp({ results = [result()], students = [{ id: '000023', roll: '000023', name: 'Ali Ahmed', classId: 'c1' }] } = {}) {
  const toasts = [];
  return {
    toasts,
    toast: (message) => toasts.push(message),
    routeTo: () => Promise.resolve(),
    bus: { emit() {} },
    getAllExams: async () => [{ id: 'e1', name: 'Exam', classId: 'c1' }],
    getAllResults: async () => results,
    listAnswerKeys: async () => [{ id: 'k1', set: '01' }],
    getStudents: async () => students,
    getClasses: async () => [{ id: 'c1', name: 'Class One' }, { id: 'c2', name: 'Class Two' }],
  };
}

async function renderView(extra) {
  const app = makeApp(extra);
  const view = new ResultsListView(app, { query: { examId: 'e1' } });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  await new Promise((resolve) => setTimeout(resolve, 30));
  return { view, app, root };
}

test('SIS export action appears beside existing exports', async () => {
  const { root } = await renderView();
  check('SIS button present', Boolean(root.querySelector('#export-sis')));
  check('SIS label translated', root.querySelector('#export-sis').textContent === t('result.sis.export'));
  check('general CSV remains', root.textContent.includes(t('result.export.csv')));
  check('Excel remains', root.textContent.includes(t('result.export.excel')));
  check('JSON remains', root.textContent.includes(t('result.export.json')));
  check('class PDF remains', root.textContent.includes(t('result.export.classPdf')));
  root.remove();
});

test('complete results enable SIS export', async () => {
  const { root } = await renderView();
  check('button enabled', root.querySelector('#export-sis').disabled === false);
  check('ready status', root.querySelector('#sis-status').textContent.includes('SIS export ready'));
  root.remove();
});

test('pending results disable SIS export and explain why', async () => {
  const { root } = await renderView({ results: [result(), result({ id: 'r2', rollNumber: '000024', status: 'pending-review', identitySnapshot: { studentId: '000024', classId: 'c1' } })] });
  check('button disabled', root.querySelector('#export-sis').disabled === true);
  const status = root.querySelector('#sis-status').textContent;
  check('pending count shown', status.includes('1 complete') && status.includes('1 require review'));
  root.remove();
});

test('empty results disable SIS export', async () => {
  const { root } = await renderView({ results: [] });
  check('button disabled', root.querySelector('#export-sis').disabled === true);
  check('no results status', root.querySelector('#sis-status').textContent.includes('no results'));
  root.remove();
});

test('class filter appears only when multiple historical classes exist', async () => {
  const results = [
    result(),
    result({ id: 'r2', rollNumber: '000200', studentId: '000200', identitySnapshot: { studentId: '000200', classId: 'c2' } }),
  ];
  const { root } = await renderView({ results });
  const select = root.querySelector('#sis-class-filter');
  check('class filter visible', !select.classList.contains('hidden'));
  check('all classes option', [...select.options].some((o) => o.value === ''));
  check('class names displayed', [...select.options].some((o) => o.value === 'c1' && o.textContent === 'Class One'));
  check('class ids retained as values', [...select.options].some((o) => o.value === 'c2'));
  select.value = 'c1';
  select.dispatchEvent(new dom.window.Event('change'));
  check('filtered status shows one result', root.querySelector('#sis-status').textContent.includes('1 complete'));
  root.remove();
});

test('successful export downloads and reports actual row count', async () => {
  const { root, app } = await renderView();
  await root.querySelector('#export-sis').dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 30));
  check('success toast', app.toasts.some((message) => message.includes('SIS gradebook exported (1 row')));
  root.remove();
});

test('failed export reports an error and restores state', async () => {
  const { root, app } = await renderView({ results: [result({ status: 'pending-review' })] });
  // Force the action despite the disabled state to exercise the service guard.
  await root.querySelector('#export-sis').dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 30));
  check('error toast shown', app.toasts.some((message) => message.includes(t('result.sis.error'))));
  check('button remains disabled', root.querySelector('#export-sis').disabled === true);
  root.remove();
});

await summaryAsync();
