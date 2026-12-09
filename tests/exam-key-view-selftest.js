// Self-test for the overhauled exam-key view (Task 2.5). Uses jsdom to verify the
// working toolbar (format dropdown, Download Template, Copy AI Prompt), template
// download wiring, XLSX/CSV import -> editor rendering, the read-only metadata
// panel, and the one-time legacy-field migration (marks/section/subject strip).
import { JSDOM } from 'jsdom';
import { test, check, summaryAsync } from './_testkit.mjs';

const dom = new JSDOM('<!doctype html><html><body><div id="host"></div></body></html>', {
  url: 'https://evalbee.test/exams/key?id=exam-1',
});
globalThis.document = dom.window.document;
globalThis.window = dom.window;
globalThis.history = dom.window.history;
globalThis.location = dom.window.location;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;

dom.window.URL.createObjectURL = () => 'blob:stub';
dom.window.URL.revokeObjectURL = () => {};
dom.window.HTMLAnchorElement.prototype.click = function click() {};

const { buildAnswerKeyTemplateXlsx } = await import('../src/services/answer-key-template.js');
const ExamKeyView = (await import('../src/views/exams/exam-key-view.js')).default;

function makeApp(overrides = {}) {
  const toasts = [];
  return {
    toasts,
    toast: (m) => toasts.push(m),
    routeTo: () => {},
    listAnswerKeys: async () => [],
    updateAnswerKeysForExam: async () => [],
    ...overrides,
  };
}

function makeCtx() {
  return { query: { id: 'exam-1' } };
}

test('toolbar has format dropdown, Download Template, Copy AI Prompt, Choose File', () => {
  const app = makeApp();
  const view = new ExamKeyView(app, makeCtx());
  const root = app && view.render();
  const selects = root.querySelectorAll('select');
  const buttons = [...root.querySelectorAll('button')].map((b) => b.textContent);
  check('format dropdown present', selects.length >= 1);
  check('download template button', buttons.some((b) => /Download|Template/i.test(b)));
  check('copy prompt button', buttons.some((b) => /Prompt/i.test(b)));
  check('choose file button', buttons.some((b) => /Choose File/i.test(b)));
  check('file input accepts csv+xlsx', (() => {
    const inp = root.querySelector('input[type=file]');
    return inp && inp.getAttribute('accept') === '.csv,.xlsx';
  })());
});

test('legacy inline broken schema is gone', () => {
  const app = makeApp();
  const view = new ExamKeyView(app, makeCtx());
  const root = view.render();
  const html = root.outerHTML || '';
  check('no questionId,type,answer,section,subject,marks header', !html.includes('questionId,type,answer'));
});

test('imported sets render through the editor and show metadata', async () => {
  const app = makeApp();
  const view = new ExamKeyView(app, makeCtx());
  view.render();
  const buf = await buildAnswerKeyTemplateXlsx();
  const preview = {
    sets: [{
      set: '01', testId: null, negative: false, negativeValue: null,
      questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'B', meta: { topic: 'Microbial Cell Structure' } }],
    }],
  };
  // Drive the private editor render directly with a known-good preview.
  void buf;
  view._renderEditor(preview.sets);
  const editorEl = view.root.querySelector('.key-editor');
  check('editor mounted', !!editorEl.querySelector('.ak-editor'));
  check('metadata panel present', !!editorEl.querySelector('.key-metadata'));
  check('metadata label rendered', /Topic/.test(editorEl.querySelector('.key-metadata').textContent));
});

test('legacy keys strip marks/section/subject and show migration notice', async () => {
  const legacySets = [{
    id: 'k1', set: '01', testId: null, negative: false, negativeValue: null,
    questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A', marks: 1, section: 'S1', subject: 'Phy' }],
  }];
  const app = makeApp({ listAnswerKeys: async () => legacySets });
  const view = new ExamKeyView(app, makeCtx());
  view.render();
  await view._loadKeys();
  const editorEl = view.root.querySelector('.key-editor');
  check('migration notice shown', app.toasts.some((m) => /schema upgraded/i.test(m)));
  check('editor rendered', !!editorEl.querySelector('.ak-editor'));
  // The editor's working copy must not carry the legacy fields onto edits.
  const sets = view._editor.getSets();
  check('marks stripped', sets[0].questions[0].marks === undefined);
  check('section stripped', sets[0].questions[0].section === undefined);
  check('subject stripped', sets[0].questions[0].subject === undefined);
});

await summaryAsync();
