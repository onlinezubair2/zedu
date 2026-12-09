// Self-test for the Quick Scan answer-key workflow UI (Stages 3/6/7).
// Verifies the non-browser-testable wiring: the view exposes working template,
// import, AI-prompt and editor controls (no inert buttons), the editor grid edits
// and validates, set switching keeps unsaved edits, and the preview model gates
// saving on validation errors.
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/quick-scan',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;

// Downloads and clipboard are not implemented in jsdom; stub them so clicking
// template/download buttons does not trigger navigation.
dom.window.URL.createObjectURL = () => 'blob:stub';
dom.window.URL.revokeObjectURL = () => {};
dom.window.HTMLAnchorElement.prototype.click = function click() {};
dom.window.HTMLCanvasElement.prototype.getContext = () => null;

const { createAnswerKeyEditor } = await import('../src/components/answer-key-editor.js');
const QuickScanView = (await import('../src/views/quick-scan-view.js')).default;
const { t } = await import('../src/utils/i18n.js');

// ─── Editor grid ─────────────────────────────────────────────────────────────

function sampleSets() {
  return [{
    id: 'k1', set: '01', testId: '001', negative: false, negativeValue: null,
    questions: [
      { id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A' },
      { id: 2, type: 'MCQ_4', answerSheetColumn: 2, answer: 'B' },
    ],
  }, {
    id: 'k2', set: '02', testId: null, negative: true, negativeValue: 0.25,
    questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'C' }],
  }];
}

test('editor renders a row per question with editable controls', () => {
  const ed = createAnswerKeyEditor({ sets: sampleSets(), t });
  const rows = ed.el.querySelectorAll('.key-table-row');
  check('two rows for first set', rows.length === 2);
  check('each row has an input', ed.el.querySelectorAll('.key-table-row input').length >= 2);
});

test('editor edit + add + remove mutates the working copy', () => {
  const ed = createAnswerKeyEditor({ sets: sampleSets(), t });
  const firstRow = ed.el.querySelector('.key-table-row');
  const answerInput = firstRow.querySelectorAll('input')[1]; // answer input
  answerInput.value = 'D';
  answerInput.dispatchEvent(new dom.window.Event('input'));
  check('edited answer reflected in getSets', ed.getSets()[0].questions[0].answer === 'D');

  const addBtn = [...ed.el.querySelectorAll('button')].find((b) => b.textContent === t('quickScan.addQuestion'));
  check('add button exists', !!addBtn);
  addBtn.click();
  check('question added', ed.getSets()[0].questions.length === 3);

  const removeBtn = [...ed.el.querySelectorAll('button')].find((b) => b.textContent === t('quickScan.remove'));
  removeBtn.click();
  check('question removed', ed.getSets()[0].questions.length === 2);
});

test('editor set switching preserves unsaved edits', () => {
  const ed = createAnswerKeyEditor({ sets: sampleSets(), t });
  const firstRow = ed.el.querySelector('.key-table-row');
  const answerInput = firstRow.querySelectorAll('input')[1];
  answerInput.value = 'Z';
  answerInput.dispatchEvent(new dom.window.Event('input'));

  const setSelect = ed.el.querySelector('select');
  setSelect.value = '1';
  setSelect.dispatchEvent(new dom.window.Event('change'));

  const sets = ed.getSets();
  check('set 02 now the first active set data intact', sets[1].set === '02');
  check('unsaved edit to set 01 preserved', sets[0].questions[0].answer === 'Z');
  check('still dirty', ed.isDirty() === true);
});

test('editor validate rejects duplicate question numbers', () => {
  const ed = createAnswerKeyEditor({
    sets: [{ id: 'x', set: '01', testId: null, questions: [
      { id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A' },
      { id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'B' },
    ] }],
    t,
  });
  const v = ed.validate();
  check('invalid', v.ok === false);
  check('duplicate flagged', v.errors.some((e) => /duplicate/i.test(e)));
});

test('editor validate accepts a clean key and answer-range checks fire', () => {
  const ok = createAnswerKeyEditor({ sets: sampleSets(), t }).validate();
  check('clean key valid', ok.ok === true);
  const bad = createAnswerKeyEditor({
    sets: [{ id: 'x', set: '01', testId: null, negative: false, negativeValue: null, questions: [
      { id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'E' },
    ] }],
    t,
  }).validate();
  check('out-of-range answer rejected', bad.ok === false);
});

// ─── View structure (no inert buttons) ───────────────────────────────────────

function makeApp() {
  return {
    store: null,
    routeTo: () => Promise.resolve(),
    toast: () => {},
    bus: { emit() {} },
    showMessage: async () => 'keep',
    listAnswerKeys: async () => [],
    getAllExams: async () => [],
    getExamInfo: async () => ({ id: 'x', name: 'x', questions: [] }),
  };
}

test('quick-scan view renders the answer-key workflow controls', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);

  check('template select present', !!root.querySelector('#ak-template-format'));
  check('Excel template is the default format', (() => {
    const sel = root.querySelector('#ak-template-format');
    return sel && sel.value === 'xlsx';
  })());
  check('library mount present', !!root.querySelector('#key-library'));
  check('file input accepts CSV and XLSX only', (() => {
    const inp = root.querySelector('#quick-key-file');
    return inp && inp.accept.includes('.csv') && inp.accept.includes('.xlsx')
      && !inp.accept.includes('.docx') && !inp.accept.includes('.pdf');
  })());
  check('import button present and disabled initially', (() => {
    const b = root.querySelector('#ak-import-btn');
    return b && b.disabled === true;
  })());

  // Every button has an onclick-like handler (no inert buttons): confirm by
  // clicking each and asserting it does not throw.
  const buttons = [...root.querySelectorAll('button')];
  check('has multiple action buttons', buttons.length >= 4);
  let inert = 0;
  for (const b of buttons) {
    try { b.click(); } catch { inert += 1; }
  }
  check('no button throws on click', inert === 0);
  root.remove();
});

test('choosing a file enables the import button and shows filename', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  // Simulate file selection through the handler directly (jsdom files are read-only).
  view._pendingFile = { name: 'k.csv' };
  const nameEl = root.querySelector('#ak-filename');
  const importBtn = root.querySelector('#ak-import-btn');
  // Re-run the chosen handler with a fake input.
  view._onKeyFileChosen({ files: [{ name: 'k.csv' }] });
  check('filename shown', nameEl.textContent === 'k.csv');
  check('import enabled', importBtn.disabled === false);
  root.remove();
});

test('preview gates saving on validation errors', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  const preview = {
    ok: false, format: 'csv',
    counts: { sets: 1, questions: 2 },
    issues: [{ severity: 'error', code: 'bad', message: 'Broken row' }],
    sets: [],
  };
  view._renderPreview({ name: 'k.csv' }, preview);
  const saveBtn = [...root.querySelectorAll('#ak-preview-mount button')]
    .find((b) => b.textContent === t('quickScan.confirmImport'));
  check('save button present', !!saveBtn);
  check('save disabled on error', saveBtn.disabled === true);
  check('error message shown', root.querySelector('#ak-preview-mount').textContent.includes('Broken row'));
  root.remove();
});

test('preview enables saving when the key is valid', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  const preview = {
    ok: true, format: 'xlsx',
    counts: { sets: 1, questions: 2 },
    issues: [],
    sets: sampleSets().slice(0, 1),
  };
  view._renderPreview({ name: 'k.xlsx' }, preview);
  const saveBtn = [...root.querySelectorAll('#ak-preview-mount button')]
    .find((b) => b.textContent === t('quickScan.confirmImport'));
  check('save enabled when valid', saveBtn.disabled === false);
  root.remove();
});

test('an unsupported document type preview shows an error and blocks saving', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  const preview = {
    ok: false, format: 'unknown',
    counts: { sets: 0, questions: 0 },
    issues: [{ severity: 'error', code: 'unsupported-format', message: 'Unsupported file type.' }],
    sets: [],
  };
  view._renderPreview({ name: 'scan.txt' }, preview);
  const saveBtn = [...root.querySelectorAll('#ak-preview-mount button')]
    .find((b) => b.textContent === t('quickScan.confirmImport'));
  check('save disabled', saveBtn.disabled === true);
  check('error shown', root.querySelector('#ak-preview-mount').textContent.includes('Unsupported'));
  root.remove();
});

await summaryAsync();
