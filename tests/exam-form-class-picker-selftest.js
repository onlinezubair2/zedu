// Self-test for the class-aware exam creation picker.
// Covers: register-class loading, readable labels, exact ID persistence,
// optional/clear behavior, edit prefill, legacy/custom IDs, assignment
// prefill precedence, missing optional fields, similar names, and a class-load
// failure that keeps the form usable.
import { test, check, summaryAsync } from './_testkit.mjs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.File = dom.window.File;

const { default: ExamFormView } = await import('../src/views/exams/exam-form-view.js');

const CLASSES = [
  {
    id: 'IU-PHARMD-S3-A', name: 'Pharm.D — Semester 3 — Section A',
    programme: 'Pharm.D', semester: 3, section: 'A', institutionId: 'IU-ISB',
  },
  {
    id: 'IU-PHARMD-S3-B', name: 'Pharm.D — Semester 3 — Section B',
    programme: 'Pharm.D', semester: 3, section: 'B', institutionId: 'IU-ISB',
  },
  // Same name as Section A but a different internal ID.
  {
    id: 'IU-PHARMD-S3-A2', name: 'Pharm.D — Semester 3 — Section A',
    programme: 'Pharm.D', semester: 3, section: 'A', institutionId: 'IU-ISB',
  },
  {
    id: 'ZSC-09-A', name: 'Grade 9 / SSC-I',
    semester: 1, section: 'A', institutionId: 'ZSC',
  },
  // Missing optional fields: no institution, programme, semester or section.
  { id: 'LEGACY-CLASS', name: 'Legacy Class' },
];

const INSTITUTIONS = [
  { id: 'IU-ISB', name: 'Iqra University' },
  { id: 'ZSC', name: 'Zedu School and College' },
];

const ASSIGNMENTS = [
  {
    id: 'asg-a', label: 'Iqra Section A assignment', institutionId: 'IU-ISB',
    academicContext: { classId: 'IU-PHARMD-S3-A', subjectLabel: 'Pharmacology' },
  },
  {
    id: 'asg-b', label: 'Iqra Section B assignment', institutionId: 'IU-ISB',
    academicContext: { classId: 'IU-PHARMD-S3-B', subjectLabel: 'Pharmacology' },
  },
  {
    id: 'asg-none', label: 'No class assignment', institutionId: 'IU-ISB',
    academicContext: { subjectLabel: 'General' },
  },
];

function makeApp({ classes = CLASSES, institutions = INSTITUTIONS, assignments = ASSIGNMENTS, exams = [], failClasses = false } = {}) {
  const captured = { created: [], updated: [] };
  return {
    captured,
    toast() {},
    routeTo() {},
    getClasses: async () => {
      if (failClasses) throw new Error('class-load-failed');
      return classes;
    },
    getInstitutions: async () => institutions,
    getTeachingAssignments: async () => assignments,
    getTeachingAssignment: async (id) => assignments.find((assignment) => assignment.id === id) ?? null,
    getAllExams: async () => exams,
    createExam: async (exam) => { captured.created.push(exam); return exam; },
    updateExam: async (exam) => { captured.updated.push(exam); return exam; },
    getCurrentUserId: () => null,
    getTeacher: async () => null,
    store: { nextExamNumber: () => 1 },
  };
}

async function renderView(app, ctx = { query: {} }) {
  const view = new ExamFormView(app, ctx);
  view.render();
  await Promise.all([
    view._classesReady,
    view._assignmentsReady,
    view._profileReady,
    view._examReady,
    view._prefillReady,
  ].filter(Boolean));
  return view;
}

function chooseClass(view, needle) {
  const input = view._classAuto.el.querySelector('input');
  input.value = needle;
  input.dispatchEvent(new dom.window.Event('focus', { bubbles: true }));
  const option = [...view._classAuto.el.querySelectorAll('.autocomplete__option')]
    .find((item) => item.textContent.includes(needle));
  check(`class option available for ${needle}`, Boolean(option));
  if (option) option.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
}

function chooseAssignment(view, needle) {
  const slot = view.root.querySelector('#assignment-slot');
  const input = slot.querySelector('input');
  input.value = needle;
  input.dispatchEvent(new dom.window.Event('focus', { bubbles: true }));
  const option = [...slot.querySelectorAll('.autocomplete__option')]
    .find((item) => item.textContent.includes(needle));
  check(`assignment option available for ${needle}`, Boolean(option));
  if (option) option.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
}

test('register classes load and labels are human-readable', async () => {
  const view = await renderView(makeApp());
  check('all register classes loaded', view._classCandidates.length === CLASSES.length);
  const labelA = view._classLabel(CLASSES[0]);
  check('label includes institution', labelA.includes('Iqra University'));
  check('label includes programme', labelA.includes('Pharm.D'));
  check('label includes semester', labelA.includes('Semester 3'));
  check('label includes section', labelA.includes('Section A'));
  check('label includes class name', labelA.includes('Pharm.D — Semester 3 — Section A'));
  check('label includes internal id', labelA.includes('IU-PHARMD-S3-A'));

  const labelLegacy = view._classLabel(CLASSES[4]);
  check('missing optional fields omitted cleanly', !/undefined|\[object Object\]/.test(labelLegacy));
  check('legacy label keeps class name', labelLegacy.includes('Legacy Class'));
  check('legacy label keeps internal id', labelLegacy.includes('LEGACY-CLASS'));

  const labelA2 = view._classLabel(CLASSES[2]);
  check('similar names are distinguished by id', labelA !== labelA2 && labelA2.includes('IU-PHARMD-S3-A2'));

  const labels = view._classCandidates.map((klass) => view._classLabel(klass));
  check('class labels are unique', new Set(labels).size === labels.length);
});

test('selecting a class stores the exact ID and saves it', async () => {
  const app = makeApp();
  const view = await renderView(app);
  chooseClass(view, '(IU-PHARMD-S3-A)');
  check('class id stored', view._classId === 'IU-PHARMD-S3-A');
  check('input shows the class label', view._classAuto.el.querySelector('input').value.includes('IU-PHARMD-S3-A'));

  view._nameInput.value = 'Iqra Test Exam';
  view._maxMarksInput.value = '100';
  await view._save();
  check('exam created', app.captured.created.length === 1);
  check('saved exact class id', app.captured.created[0]?.classId === 'IU-PHARMD-S3-A');
});

test('class selection is optional and can be cleared', async () => {
  const app = makeApp();
  const view = await renderView(app);
  chooseClass(view, '(IU-PHARMD-S3-B)');
  check('class selected before clearing', view._classId === 'IU-PHARMD-S3-B');

  view._classClear.click();
  check('clear resets the stored id', view._classId === '');
  check('clear resets the input', view._classAuto.el.querySelector('input').value === '');

  view._nameInput.value = 'No Class Exam';
  view._maxMarksInput.value = '50';
  await view._save();
  check('exam saved without a class', app.captured.created[0]?.classId === '');
});

test('editing an exam preselects its registered class', async () => {
  const exam = { id: 'e1', name: 'Existing', maxMarks: 100, classId: 'IU-PHARMD-S3-B', examType: 1, examNumber: 1 };
  const view = await renderView(makeApp({ exams: [exam] }), { query: { id: 'e1' } });
  check('existing class id loaded', view._classId === 'IU-PHARMD-S3-B');
  check('existing class label shown', view._classAuto.el.querySelector('input').value.includes('IU-PHARMD-S3-B'));
});

test('unknown legacy class ID remains editable and is not discarded', async () => {
  const exam = { id: 'e2', name: 'Legacy', maxMarks: 100, classId: 'LEGACY-X', examType: 1, examNumber: 1 };
  const view = await renderView(makeApp({ exams: [exam] }), { query: { id: 'e2' } });
  check('legacy id loaded', view._classId === 'LEGACY-X');
  check('legacy id displayed verbatim', view._classAuto.el.querySelector('input').value === 'LEGACY-X');
  check('legacy id resolves unchanged', view._resolvedClassId() === 'LEGACY-X');
});

test('a custom typed class ID is preserved and saved', async () => {
  const app = makeApp();
  const view = await renderView(app);
  const input = view._classAuto.el.querySelector('input');
  input.value = 'IU-PHARMD-S3-A-custom';
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  check('custom text containing a class id stays custom', view._resolvedClassId() === 'IU-PHARMD-S3-A-custom');

  input.value = 'CUSTOM-42';
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  check('custom id resolves', view._resolvedClassId() === 'CUSTOM-42');

  view._nameInput.value = 'Custom Exam';
  view._maxMarksInput.value = '10';
  await view._save();
  check('custom id saved', app.captured.created[0]?.classId === 'CUSTOM-42');
});

test('assignment prefill fills the class when nothing explicit is selected', async () => {
  const view = await renderView(makeApp());
  chooseAssignment(view, 'Iqra Section A assignment');
  check('assignment prefilled the class id', view._classId === 'IU-PHARMD-S3-A');
  check('assignment prefilled the class label', view._classAuto.el.querySelector('input').value.includes('IU-PHARMD-S3-A'));
});

test('explicit class selection wins over a later assignment change', async () => {
  const view = await renderView(makeApp());
  chooseClass(view, '(IU-PHARMD-S3-B)');
  chooseAssignment(view, 'Iqra Section A assignment');
  check('explicit class id preserved', view._classId === 'IU-PHARMD-S3-B');
  check('explicit class label preserved', view._classAuto.el.querySelector('input').value.includes('IU-PHARMD-S3-B'));
});

test('assignment changes update an automatically populated class', async () => {
  const view = await renderView(makeApp());
  chooseAssignment(view, 'Iqra Section A assignment');
  check('first assignment prefilled Section A', view._classId === 'IU-PHARMD-S3-A');
  chooseAssignment(view, 'Iqra Section B assignment');
  check('second assignment updated the class to Section B', view._classId === 'IU-PHARMD-S3-B');
  check('second assignment updated the displayed label', view._classAuto.el.querySelector('input').value.includes('IU-PHARMD-S3-B'));
});

test('assignment without a class clears an automatically populated class', async () => {
  const view = await renderView(makeApp());
  chooseAssignment(view, 'Iqra Section A assignment');
  check('assignment populated a class first', view._classId === 'IU-PHARMD-S3-A');
  chooseAssignment(view, 'No class assignment');
  check('class cleared by class-less assignment', view._classId === '');
  check('displayed class cleared by class-less assignment', view._classAuto.el.querySelector('input').value === '');
});

test('assignment without a class does not clear an explicit class', async () => {
  const view = await renderView(makeApp());
  chooseClass(view, '(IU-PHARMD-S3-B)');
  chooseAssignment(view, 'No class assignment');
  check('explicit class survives a class-less assignment', view._classId === 'IU-PHARMD-S3-B');
  check('explicit class label survives a class-less assignment', view._classAuto.el.querySelector('input').value.includes('IU-PHARMD-S3-B'));
});

test('clearing an explicit class restores assignment-prefill eligibility', async () => {
  const view = await renderView(makeApp());
  chooseClass(view, '(IU-PHARMD-S3-B)');
  view._classClear.click();
  check('class is empty after clear', view._classId === '');
  check('explicit flag is reset after clear', view._classExplicit === false);
  chooseAssignment(view, 'Iqra Section A assignment');
  check('assignment prefills after an explicit clear', view._classId === 'IU-PHARMD-S3-A');
});

test('editing preserves the saved class against assignment changes', async () => {
  const exam = { id: 'e3', name: 'Existing', maxMarks: 100, classId: 'IU-PHARMD-S3-B', examType: 1, examNumber: 1 };
  const view = await renderView(makeApp({ exams: [exam] }), { query: { id: 'e3' } });
  check('saved class loaded', view._classId === 'IU-PHARMD-S3-B');
  chooseAssignment(view, 'Iqra Section A assignment');
  check('saved class is not overwritten by an assignment change', view._classId === 'IU-PHARMD-S3-B');
});

test('class-loading failure keeps the form usable with a custom ID', async () => {
  const app = makeApp({ failClasses: true });
  const view = await renderView(app);
  check('no class candidates after failure', view._classCandidates.length === 0);
  check('failure status is shown', /Could not load/.test(view._classStatus.textContent));

  const input = view._classAuto.el.querySelector('input');
  input.value = 'FALLBACK-1';
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  check('custom id resolves after failure', view._resolvedClassId() === 'FALLBACK-1');
});

await summaryAsync();
process.exit(process.exitCode || 0);
