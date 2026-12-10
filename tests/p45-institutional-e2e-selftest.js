// P4.5 connected-stage institutional validation.
//
// This suite uses an isolated in-memory persistence adapter, the real identity
// resolver, promotion service, D-023 reconciliation, and P4.4 SIS builder. It
// deliberately does not claim the absent exam-bound pack/batch-PDF or delivery
// workflow.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';
import { parseCsv } from '../src/utils/helpers.js';
import { buildSISCsv, SIS_COLUMNS } from '../src/services/sis-export.js';

const {
  evaluatePromotionState,
} = await import('../src/services/promotion-state.js');
const {
  executeQuickScanPromotion,
} = await import('../src/services/quick-scan-promotion.js');
const { reconcileResultAttachments } = await import('../src/services/result-attachments.js');

const CLASS_ID = 'P45-E2E-DEMO';
const SESSION_ID = 'p45-e2e-session';
const KEY_ID = 'p45-e2e-key';

const students = [
  { id: '910001', roll: '910001', name: 'P4.5 Demo 01', classId: CLASS_ID },
  { id: '910002', roll: '910002', name: 'P4.5 Demo 02', classId: CLASS_ID },
  { id: '910003', roll: '910003', name: 'P4.5 Demo 03', classId: CLASS_ID },
  { id: '910004', roll: '910004', name: 'P4.5 Demo 04', classId: CLASS_ID },
  { id: '910005', roll: '910005', name: 'P4.5 Demo 05', classId: CLASS_ID },
];

const answers = ['A', 'B', 'C', 'D', 'A'];
const key = {
  id: KEY_ID,
  set: '01',
  testId: '001',
  questions: answers.map((answer, index) => ({
    id: index + 1,
    type: 'MCQ_4',
    answer,
  })),
};

function wrongFor(answer) {
  return answer === 'A' ? 'B' : 'A';
}

function readsFor(rollNumber, selected) {
  return selected.map((option, index) => ({
    questionId: index + 1,
    option,
    fillRatio: 1,
    state: 'marked',
  })) ?? [];
}

function sheet(rollNumber, selected, suffix) {
  return {
    sheetId: `sheet-${suffix}`,
    source: `p45-demo-${suffix}.pdf`,
    reads: readsFor(rollNumber, selected),
    setNumber: '01',
    testId: '001',
    rollNumber,
    identity: rollNumber,
    reviewItems: [],
    templateId: 'tpl-ADM-S50-v1',
  };
}

function row(sheetId) {
  return { sheetId, keySetId: KEY_ID };
}

function createStore() {
  const exams = [];
  const results = [];
  const keys = new Map();
  const links = new Map();
  let failTarget = null;
  let failResults = false;

  const adapters = {
    createExam: async (exam) => { exams.push({ ...exam }); return exam; },
    updateExam: async (exam) => {
      const index = exams.findIndex((item) => item.id === exam.id);
      if (index >= 0) exams[index] = { ...exam };
      return exam;
    },
    createAnswerKey: async (keySet) => { keys.set(keySet.id, keySet); return keySet; },
    saveScanResult: async (result) => {
      if (failResults && result.rollNumber === '910003') throw new Error('simulated result write failure');
      results.push(result);
      return result;
    },
    updateResult: async (result) => {
      const index = results.findIndex((item) => item.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    upsertLink: async (link) => {
      if (failTarget && link.targetId === failTarget) throw new Error('simulated link failure');
      links.set(`${link.kind}:${link.cloneId}`, link);
      return link;
    },
    getAllExams: async () => exams,
    getAllResults: async (examId) => results.filter((item) => !examId || item.examId === examId),
    getLink: async ({ cloneId, kind }) => links.get(`${kind}:${cloneId}`) || null,
    getStudent: async (id) => students.find((student) => student.id === id) || null,
    getLinks: async () => [...links.values()],
    removeLink: async ({ cloneId, kind }) => { links.delete(`${kind}:${cloneId}`); },
  };

  return {
    exams,
    results,
    keys,
    links,
    adapters,
    setFailTarget: (value) => { failTarget = value; },
    setFailResults: (value) => { failResults = value; },
  };
}

function promoteInput(store, extra = {}) {
  const selected = [
    ['910001', ['A', 'B', 'C', 'D', 'A']],
    ['910002', ['A', 'B', 'A', 'D', 'A']],
    ['910003', ['A', 'A', 'C', 'D', 'B']],
    ['910004', ['B', 'A', 'A', 'A', 'B']],
    ['910005', ['A', 'A', 'C', 'A', 'A']],
  ];
  const sheets = selected.map(([roll, picks], index) => sheet(roll, picks, index + 1));
  return {
    sessionId: SESSION_ID,
    name: 'P4.5 E2E Exam',
    classId: CLASS_ID,
    keys: [key],
    students,
    sheets,
    rows: sheets.map((item) => row(item.sheetId)),
    ...store.adapters,
    ...extra,
  };
}

test('connected pipeline: key -> five deterministic results -> native records -> SIS CSV', async () => {
  const store = createStore();
  const outcome = await executeQuickScanPromotion(promoteInput(store));

  check('promotion completed', outcome.complete === true);
  check('promotion status complete', outcome.status === 'complete');
  check('one exam created', store.exams.length === 1);
  check('one key copy created', store.keys.size === 1);
  check('five results created', store.results.length === 5);
  check('five student links created', store.links.size === 5);
  check('exam expected-result manifest has five rows', store.exams[0].quickScanExpectedResults.length === 5);

  const byRoll = new Map(store.results.map((result) => [result.rollNumber, result]));
  const expected = [
    ['910001', 5, 100],
    ['910002', 4, 80],
    ['910003', 3, 60],
    ['910004', 0, 0],
    ['910005', 3, 60],
  ];
  for (const [roll, score, percent] of expected) {
    const result = byRoll.get(roll);
    check(`${roll} exists`, Boolean(result));
    check(`${roll} score ${score}`, result?.totalScore === score);
    check(`${roll} percent ${percent}`, result?.percentage === percent);
    check(`${roll} complete`, result?.status === 'complete');
    check(`${roll} attachment done`, result?.attachment === 'done');
    check(`${roll} class snapshot`, result?.identitySnapshot?.classId === CLASS_ID);
  }

  const sis = buildSISCsv({
    results: store.results,
    exam: store.exams[0],
    students,
    classId: CLASS_ID,
  });
  const rows = parseCsv(sis.csv);
  check('SIS header exact', JSON.stringify(rows[0]) === JSON.stringify(SIS_COLUMNS));
  check('SIS five data rows', rows.length === 6);
  check('SIS rows have six columns', rows.slice(1).every((row) => row.length === 6));
  check('SIS assessment id', rows.slice(1).every((row) => row[2] === `${store.exams[0].id}-setA`));
  check('SIS roster ids canonical', rows.slice(1).map((row) => row[0]).join(',') === '910001,910002,910003,910004,910005');
  check('SIS names match roster', rows.slice(1).map((row) => row[1]).join('|') === students.map((s) => s.name).join('|'));
  check('SIS scores match results', rows.slice(1).map((row) => Number(row[3])).join(',') === '5,4,3,0,3');
  check('SIS percents match results', rows.slice(1).map((row) => row[4]).join(',') === '100.0,80.0,60.0,0.0,60.0');
  check('SIS dates are ISO date-only', rows.slice(1).every((row) => /^\d{4}-\d{2}-\d{2}$/.test(row[5])));
});

test('duplicate promotion reuses the same exam, keys, results and links', async () => {
  const store = createStore();
  const first = await executeQuickScanPromotion(promoteInput(store));
  const second = await executeQuickScanPromotion(promoteInput(store));

  check('first complete', first.complete === true);
  check('second resumed', second.resumed === true);
  check('second wrote no new results', second.newResults === 0);
  check('one exam only', store.exams.length === 1);
  check('one key only', store.keys.size === 1);
  check('five results only', store.results.length === 5);
  check('five links only', store.links.size === 5);
  check('same result ids', first.persistedResults.map((r) => r.id).join('|') === second.persistedResults.map((r) => r.id).join('|'));
});

test('attachment failure leaves pending-attachments and reconcile repairs it after reload', async () => {
  const store = createStore();
  store.setFailTarget('910002');
  const failed = await executeQuickScanPromotion(promoteInput(store));

  check('first attempt incomplete', failed.complete === false);
  check('status pending-attachments', failed.status === 'pending-attachments');
  check('one attachment error', failed.attachmentErrors.length === 1);
  check('exam pending-attachments', store.exams[0].quickScanPromotionStatus === 'pending-attachments');
  check('failed result remains pending', store.results.find((r) => r.rollNumber === '910002').attachment === 'pending');

  // Simulate reload: reconstruct from persisted arrays, repair all links.
  store.setFailTarget(null);
  const firstReconcile = await reconcileResultAttachments(store.adapters);
  check('reconcile repaired one link', firstReconcile.repaired === 1);
  check('result now done', store.results.find((r) => r.rollNumber === '910002').attachment === 'done');
  check('exam now complete', store.exams[0].quickScanPromotionStatus === 'complete');
  check('parent status recalculated by promotion-state',
    evaluatePromotionState({ exam: store.exams[0], results: store.results }).status === 'complete');

  const secondReconcile = await reconcileResultAttachments(store.adapters);
  check('reconcile idempotent', secondReconcile.completed === 0 && secondReconcile.examsUpdated === 0);
  check('no duplicate exam', store.exams.length === 1);
  check('no duplicate results', store.results.length === 5);
  check('no duplicate links', store.links.size === 5);
});

test('unresolved identity blocks completion; explicit exclusion allows completion', async () => {
  const store = createStore();
  const base = promoteInput(store);
  const sheets = [
    sheet('910001', ['A', 'B', 'C', 'D', 'A'], 'review-1'),
    { ...sheet('910001', [], 'review-2'), rollNumber: 'ABC', identity: 'ABC', reads: [] },
  ];
  const input = {
    ...base,
    sessionId: 'p45-e2e-review',
    sheets,
    rows: sheets.map((item) => row(item.sheetId)),
    identityDecisions: [],
  };

  const first = await executeQuickScanPromotion(input);
  check('unresolved identity blocks completion', first.complete === false);
  check('status pending-review', first.status === 'pending-review');
  check('exam pending-review', store.exams[0].quickScanPromotionStatus === 'pending-review');
  check('one matched result only', store.results.length === 1);

  const second = await executeQuickScanPromotion({
    ...input,
    identityDecisions: [{ sheetId: 'sheet-review-2', action: 'excluded', decodedIdentity: 'ABC' }],
  });
  check('exclusion allows completion', second.complete === true);
  check('exclusion status complete', second.status === 'complete');
  check('one result only after exclusion', store.results.length === 1);
  check('exclusion retained', store.exams[0].quickScanIdentityDecisions.some((item) => item.action === 'excluded'));
});

test('promotion-state exposes a single authoritative status decision', () => {
  const exam = {
    quickScanExpectedResults: [{ rollNumber: '910001', studentId: '910001' }],
    quickScanIdentityReview: [{ sheetId: 's2', outcome: 'malformed', decision: null }],
  };
  const status = evaluatePromotionState({ exam, results: [] });
  check('shared evaluator returns pending-review', status.status === 'pending-review');
  check('shared evaluator not complete', status.complete === false);
});

await summaryAsync();
