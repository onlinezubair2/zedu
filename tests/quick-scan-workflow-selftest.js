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
const { runScanUnits, scanUnitLabel } = await import('../src/services/scan-batch.js');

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

test('editor renders a compact multi-column grid with one cell per question', () => {
  const ed = createAnswerKeyEditor({ sets: sampleSets(), t });
  check('grid container present', !!ed.el.querySelector('.ak-grid'));
  const cells = ed.el.querySelectorAll('.ak-cell');
  check('two cells for first set', cells.length === 2);
  check('each cell has an answer selector', cells.length > 0 && [...cells].every((c) => !!c.querySelector('.ak-cell__answer')));
  check('answer selector offers A-D', (() => {
    const opts = [...cells[0].querySelectorAll('.ak-cell__answer option')].map((o) => o.value);
    return ['A', 'B', 'C', 'D'].every((l) => opts.includes(l));
  })());
});

test('editor edit + add + remove mutates the working copy', () => {
  const ed = createAnswerKeyEditor({ sets: sampleSets(), t });
  const firstCell = ed.el.querySelector('.ak-cell');
  const answerSelect = firstCell.querySelector('.ak-cell__answer');
  answerSelect.value = 'D';
  answerSelect.dispatchEvent(new dom.window.Event('change'));
  check('edited answer reflected in getSets', ed.getSets()[0].questions[0].answer === 'D');

  const addBtn = [...ed.el.querySelectorAll('button')].find((b) => b.textContent === t('quickScan.addQuestion'));
  check('add button exists', !!addBtn);
  addBtn.click();
  check('question added', ed.getSets()[0].questions.length === 3);

  const removeBtn = [...ed.el.querySelectorAll('.ak-cell__remove')][0];
  check('remove control exists', !!removeBtn);
  removeBtn.click();
  check('question removed', ed.getSets()[0].questions.length === 2);
});

test('editor set switching preserves unsaved edits', () => {
  const ed = createAnswerKeyEditor({ sets: sampleSets(), t });
  const answerSelect = ed.el.querySelector('.ak-cell__answer');
  answerSelect.value = 'C';
  answerSelect.dispatchEvent(new dom.window.Event('change'));

  const setSelect = ed.el.querySelector('select');
  setSelect.value = '1';
  setSelect.dispatchEvent(new dom.window.Event('change'));

  const sets = ed.getSets();
  check('set 02 now the first active set data intact', sets[1].set === '02');
  check('unsaved edit to set 01 preserved', sets[0].questions[0].answer === 'C');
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

test('quick-scan view separates answer-key preparation from upload', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);

  const prepare = root.querySelector('.ak-prepare');
  const upload = root.querySelector('.ak-upload');
  check('prepare card present', !!prepare);
  check('upload card present', !!upload);
  check('prepare heading', prepare.textContent.includes(t('quickScan.prepareTitle')));
  check('upload heading', upload.textContent.includes(t('quickScan.uploadTitle')));

  check('Excel template action present', !!root.querySelector('#ak-template-xlsx'));
  check('CSV template action present', !!root.querySelector('#ak-template-csv'));
  check('AI prompt action present', !!root.querySelector('#ak-ai-prompt'));
  check('exactly one primary upload action', root.querySelectorAll('#ak-upload-btn').length === 1);
  check('upload button is primary', root.querySelector('#ak-upload-btn').classList.contains('btn--primary'));

  check('redundant Import / Continue removed', !root.querySelector('#ak-import-btn'));
  check('redundant View / Edit button removed', !root.querySelector('#ak-edit-btn'));
  check('key export control removed', ![...root.querySelectorAll('button')]
    .some((b) => b.textContent === t('quickScan.exportCsv')));
  check('uploaded filename display removed', !root.querySelector('#ak-filename'));
  check('upload status starts with no key', root.querySelector('#ak-upload-status').textContent === t('quickScan.noAnswerKey'));

  check('library mount present', !!root.querySelector('#key-library'));
  check('file input accepts CSV and XLSX only', (() => {
    const inp = root.querySelector('#quick-key-file');
    return inp && inp.accept.includes('.csv') && inp.accept.includes('.xlsx')
      && !inp.accept.includes('.docx') && !inp.accept.includes('.pdf');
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

test('choosing a file starts the import workflow automatically', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  let imports = 0;
  view._runImport = async () => { imports += 1; };
  view._onKeyFileChosen({ files: [{ name: 'k.csv' }] });
  check('pending file retained', view._pendingFile && view._pendingFile.name === 'k.csv');
  check('import runs once on selection', imports === 1);
  check('no second import button needed', !root.querySelector('#ak-import-btn'));
  root.remove();
});

test('saved keys show a ready status and an edit route without export', async () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  const keys = [{
    id: 'k1', set: '01', testId: '001',
    questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A' }],
  }];
  view.app.store = { getKeySetsByExam: async () => keys };
  await view._loadLibrary();
  check('status says answer key ready', root.querySelector('#ak-upload-status').textContent === t('quickScan.answerKeyReady'));
  const items = [...root.querySelectorAll('#key-library .key-item')];
  check('one saved key shown', items.length === 1);
  check('key labelled by SET and TEST ID', items[0].textContent.includes('SET 01') && items[0].textContent.includes('TEST ID 001'));
  check('no filename shown', !items[0].textContent.includes('answer_key.xlsx'));
  check('no export control on the key row', !root.querySelector('.key-item-export'));
  root.remove();
});

test('quick-scan summary starts empty and can show an error with retry', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  const summary = root.querySelector('#quick-summary');
  check('no permanent loading state', !summary.querySelector('.loading-state'));
  check('empty state shown', summary.textContent.includes(t('quickScan.noSession')));

  view._renderSummaryError();
  check('error message shown', summary.textContent.includes(t('quickScan.summaryError')));
  check('retry action offered', [...summary.querySelectorAll('button')]
    .some((b) => b.textContent === t('common.retry')));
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

test('editor is collapsible without losing unsaved edits', async () => {
  const keys = [{
    id: 'k1', set: '01', testId: null,
    questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A' }],
  }];
  const app = makeApp();
  app.store = {
    getKeySetsByExam: async () => keys.map((k) => ({ ...k, questions: k.questions.map((q) => ({ ...q })) })),
    createKeySet: async (k) => k,
  };
  const view = new QuickScanView(app, { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  view._openEditor();
  await new Promise((r) => setTimeout(r, 10));

  const card = root.querySelector('.ak-editor-card');
  check('editor card mounted', !!card);
  const toggle = root.querySelector('#ak-editor-toggle');
  const body = card && card.querySelector('.ak-editor__body');
  check('toggle present', !!toggle);
  check('starts expanded', body && !body.classList.contains('hidden'));

  const answer = card.querySelector('.ak-cell__answer');
  answer.value = 'B';
  answer.dispatchEvent(new dom.window.Event('change'));
  check('dirty after edit', view._editor.isDirty() === true);

  toggle.click();
  check('collapsed', body.classList.contains('hidden'));
  check('edits kept while collapsed', view._editor.getSets()[0].questions[0].answer === 'B');
  check('toggle shows Expand', toggle.textContent === t('quickScan.expand'));
  check('aria-expanded false', toggle.getAttribute('aria-expanded') === 'false');

  toggle.click();
  check('expanded again', !body.classList.contains('hidden'));
  check('edits still kept', view._editor.getSets()[0].questions[0].answer === 'B');

  root.remove();
});

// ─── Multi-file / multi-page scanning ───────────────────────────────────────
test('scanUnitLabel appends the PDF page number', () => {
  check('pdf page label', scanUnitLabel({ fileName: 'Class_A.pdf', pageNumber: 2 }) === 'Class_A.pdf (Page 2)');
  check('image label', scanUnitLabel({ fileName: 'Sheet_01.jpg' }) === 'Sheet_01.jpg');
});

test('runScanUnits processes in order, continues past failures, counts accurately', async () => {
  const order = [];
  const progress = [];
  const units = [{ name: 'u1' }, { name: 'u2' }, { name: 'u3' }];
  const r = await runScanUnits(units, async (u) => {
    order.push(u.name);
    if (u.name === 'u2') return { ok: false, reason: 'boom' };
    return { ok: true, value: u.name };
  }, { onProgress: (p) => progress.push(p) });

  check('sequential order', order.join(',') === 'u1,u2,u3');
  check('total 3', r.total === 3);
  check('processed 3', r.processed === 3);
  check('succeeded 2', r.succeeded === 2);
  check('failed 1', r.failed === 1);
  check('failure reason retained', r.failures[0].reason === 'boom');
  check('progress fired per unit', progress.length === 3 && progress[2].processed === 3);
});

test('runScanUnits catches thrown errors and continues the batch', async () => {
  const r = await runScanUnits([{ n: 1 }, { n: 2 }], async (u) => {
    if (u.n === 1) throw new Error('render failed');
    return { ok: true, value: u.n };
  });
  check('continued after throw', r.processed === 2);
  check('one failed', r.failed === 1);
  check('one succeeded', r.succeeded === 1);
  check('error reason captured', r.failures[0].reason === 'render failed');
});

test('intake expands every PDF page and keeps images, in deterministic order', async () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  view.render();
  const pageCounts = [5, 1];
  let call = 0;
  const openPdfFn = async () => {
    const pageCount = pageCounts[call++];
    return { pageCount, renderPage: async () => null, destroy: async () => {} };
  };
  const files = [
    { name: 'Class_A.pdf', size: 10, arrayBuffer: async () => new ArrayBuffer(4) },
    { name: 'Student_06.pdf', size: 10, arrayBuffer: async () => new ArrayBuffer(4) },
    { name: 'Sheet_01.jpg', size: 10, type: 'image/jpeg' },
    { name: 'Sheet_02.png', size: 10, type: 'image/png' },
  ];
  const { units, setupFailures } = await view._buildScanUnits(files, openPdfFn);
  check('all units total 8', units.length === 8);
  check('no setup failures', setupFailures.length === 0);
  check('first five are Class_A pages 1-5', units.slice(0, 5).every((u, i) => u.fileName === 'Class_A.pdf' && u.pageNumber === i + 1));
  check('sixth is Student_06 page 1', units[5].fileName === 'Student_06.pdf' && units[5].pageNumber === 1);
  check('then the images in selection order', units[6].fileName === 'Sheet_01.jpg' && units[7].fileName === 'Sheet_02.png');
  check('page label metadata', scanUnitLabel(units[2]) === 'Class_A.pdf (Page 3)');
});

test('a corrupt PDF is reported without dropping other files', async () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  view.render();
  const openPdfFn = async () => { throw new Error('corrupt'); };
  const files = [
    { name: 'broken.pdf', size: 10, arrayBuffer: async () => new ArrayBuffer(4) },
    { name: 'Sheet_01.jpg', size: 10, type: 'image/jpeg' },
    { name: 'notes.txt', size: 10, type: 'text/plain' },
  ];
  const { units, setupFailures } = await view._buildScanUnits(files, openPdfFn);
  check('image still queued', units.length === 1 && units[0].fileName === 'Sheet_01.jpg');
  check('two setup failures (pdf + unsupported)', setupFailures.length === 2);
  check('pdf failure named', setupFailures.some((f) => f.unit.fileName === 'broken.pdf'));
  check('unsupported failure named', setupFailures.some((f) => f.unit.fileName === 'notes.txt'));
});

test('grading keeps TEST ID majority detection and SET-based key selection', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  view.render();
  view._allKeys = [
    { id: 'k1', set: '01', questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A' }] },
    { id: 'k2', set: '02', questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'B' }] },
  ];
  const out = view.gradeSheets([
    { reads: [], setNumber: '01', testId: '001', source: 'Class_A.pdf (Page 1)' },
    { reads: [], setNumber: '02', testId: '001', source: 'Class_A.pdf (Page 2)' },
    { reads: [], setNumber: '02', testId: '001', source: 'Sheet_01.jpg' },
  ]);
  check('all three graded in one session', out.rows.length === 3 && view.results.length === 3);
  check('expected TEST ID is the majority', out.expectedTestId === '001');
  check('sheet 1 matched SET 01', out.rows[0].matchedSet === '01');
  check('sheet 2 matched SET 02', out.rows[1].matchedSet === '02');
  check('source retained per row', out.rows[0].source === 'Class_A.pdf (Page 1)');
});

test('manual identity review resolves a sheet and records the decision', async () => {
  const app = makeApp();
  app.getStudents = async () => [{ id: '000001', roll: '000001', name: 'Alice', classId: 'c1' }];
  let lastInput = null;
  app.previewQuickScanPromotion = async (input) => {
    lastInput = input;
    const decision = input.identityDecisions?.[0] ?? null;
    return {
      outcomes: [{
        sheetId: 's1',
        source: 'one.jpg',
        decodedIdentity: '999999',
        identity: '999999',
        outcome: decision?.action === 'resolved' ? 'matched' : 'unmatched',
        reason: decision ? null : 'no-roster-match',
        decision,
      }],
    };
  };
  const view = new QuickScanView(app, { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  view.results = [{ sheetId: 's1' }];
  view._scannedSheets = [{ sheetId: 's1' }];

  await view._refreshIdentityReview();
  const select = root.querySelector('#quick-promote-review select');
  check('student selector rendered', !!select);
  select.value = '000001';
  const resolve = [...root.querySelectorAll('#quick-promote-review button')]
    .find((button) => button.textContent === t('quickScan.resolve'));
  check('resolve button rendered', !!resolve);
  resolve.click();
  await new Promise((done) => setTimeout(done, 0));

  check('decision stored', view._identityDecisions.get('s1')?.action === 'resolved');
  check('selected student stored', view._identityDecisions.get('s1')?.studentId === '000001');
  check('original identity preserved', view._identityDecisions.get('s1')?.decodedIdentity === '999999');
  check('decision sent to preview', lastInput.identityDecisions[0].studentId === '000001');
  check('decision list rendered', root.querySelector('#quick-promote-review').textContent.includes(t('quickScan.manualDecisions')));
  root.remove();
});

test('incomplete promotion keeps retry enabled and is not shown as success', async () => {
  const app = makeApp();
  let calls = 0;
  let lastInput = null;
  app.promoteQuickScanSession = async (input) => {
    calls += 1;
    lastInput = input;
    return {
      created: 1,
      complete: false,
      status: 'pending-attachments',
      exam: { id: 'exam-incomplete', quickScanPromotionStatus: 'pending-attachments' },
      state: { pendingAttachmentCount: 1, openReviewCount: 0 },
      attachmentErrors: [{ resultId: 'r1' }],
      outcomes: [],
    };
  };
  const view = new QuickScanView(app, { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  view.results = [{ sheetId: 's1' }];
  view._scannedSheets = [{ sheetId: 's1', rollNumber: '000001' }];
  view._allKeys = [{ id: 'k1', set: '01', questions: [] }];

  const button = root.querySelector('#quick-promote-btn');
  button.click();
  await new Promise((resolve) => setTimeout(resolve, 0));

  const firstSessionId = lastInput.sessionId;
  check('retry remains enabled', button.disabled === false);
  check('pending attachment message shown',
    root.querySelector('#quick-promote-status').textContent.includes(t('quickScan.promotePendingAttachments', { count: 1 })));
  check('not reported as success',
    !root.querySelector('#quick-promote-status').textContent.includes(t('quickScan.promoteDone', { created: 1 })));
  check('attachment warning shown', root.querySelector('#quick-promote-review').textContent.includes(t('quickScan.promoteAttachmentWarning', { count: 1 })));
  check('exam link preserved', root.querySelector('#quick-promote-status a')?.getAttribute('href') === '/results?examId=exam-incomplete');

  button.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  check('retry calls service again', calls === 2);
  check('retry reuses session id', lastInput.sessionId === firstSessionId);

  app.promoteQuickScanSession = async () => ({
    created: 1,
    complete: true,
    status: 'complete',
    exam: { id: 'exam-incomplete', quickScanPromotionStatus: 'complete' },
    state: { pendingAttachmentCount: 0, openReviewCount: 0 },
    attachmentErrors: [],
    outcomes: [],
  });
  button.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
  check('success disables promotion', button.disabled === true);
  check('success message shown',
    root.querySelector('#quick-promote-status').textContent.includes(t('quickScan.promoteDone', { created: 1 })));
  root.remove();
});

test('pending-review promotion is shown as review, not success', () => {
  const view = new QuickScanView(makeApp(), { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  view._renderPromotionOutcome({
    created: 1,
    complete: false,
    status: 'pending-review',
    exam: { id: 'exam-review', quickScanPromotionStatus: 'pending-review' },
    state: { openReviewCount: 2, pendingAttachmentCount: 0 },
    attachmentErrors: [],
    outcomes: [],
  });
  check('review message shown',
    root.querySelector('#quick-promote-status').textContent.includes(t('quickScan.promotePendingReview', { count: 2 })));
  check('review is not success',
    !root.querySelector('#quick-promote-status').textContent.includes(t('quickScan.promoteDone', { created: 1 })));
  check('review keeps exam link', root.querySelector('#quick-promote-status a')?.getAttribute('href') === '/results?examId=exam-review');
  root.remove();
});

test('promotion sends the current graded session through the app mutation', async () => {
  const app = makeApp();
  let payload = null;
  app.promoteQuickScanSession = async (input) => {
    payload = input;
    return {
      created: 1,
      counts: { matched: 1, unmatched: 0, malformed: 0, ambiguous: 0 },
      outcomes: [{ outcome: 'matched', source: 'one.jpg', identity: '000001' }],
      exam: { id: 'exam-1' },
    };
  };
  const view = new QuickScanView(app, { query: {} });
  const root = view.render();
  document.getElementById('host').appendChild(root);
  view.results = [{ sheetId: 's1' }];
  view._scannedSheets = [{ sheetId: 's1', rollNumber: '000001' }];
  view._allKeys = [{ id: 'k1', set: '01', questions: [] }];
  view._promoteName.value = 'Promotion Test';

  root.querySelector('#quick-promote-btn').click();
  await new Promise((resolve) => setTimeout(resolve, 0));

  check('app called with sheets', payload.sheets === view._scannedSheets);
  check('app called with rows', payload.rows === view.results);
  check('app called with keys', payload.keys === view._allKeys);
  check('exam name passed', payload.name === 'Promotion Test');
  check('stable session id passed', typeof payload.sessionId === 'string' && payload.sessionId.length > 0);
  check('manual decisions passed', Array.isArray(payload.identityDecisions));
  check('success message shown', root.querySelector('#quick-promote-status').textContent.includes(t('quickScan.viewExam')));
  check('results link points at exam', root.querySelector('#quick-promote-status a')?.getAttribute('href') === '/results?examId=exam-1');
  root.remove();
});

await summaryAsync();
