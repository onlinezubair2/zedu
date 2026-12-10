// Self-test for Quick Scan identity resolution, promotion, and D-023 recovery.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const {
  IDENTITY_OUTCOMES,
  resolveQuickScanIdentity,
} = await import('../src/services/quick-scan-identity.js');
const {
  planQuickScanPromotion,
  executeQuickScanPromotion,
} = await import('../src/services/quick-scan-promotion.js');
const { reconcileResultAttachments } = await import('../src/services/result-attachments.js');
const { openEvalBeeRecords } = await import('../src/db/evalbee-records.js');

const students = [
  { id: '000001', roll: '000001', name: 'Alice', classId: 'c1' },
  { id: '000002', roll: '000002', name: 'Bob', classId: 'c1' },
  { id: '000003', roll: '000003', name: 'Cara', classId: 'c2' },
  { id: '123456', roll: '123456', name: 'External', classId: 'c2', externalId: '9999123456' },
];

const key = {
  id: 'k1',
  set: '01',
  testId: '001',
  questions: [
    { id: 1, type: 'MCQ_4', answer: 'A' },
    { id: 2, type: 'MCQ_4', answer: 'B' },
  ],
};

function reads() {
  return [
    { questionId: 1, option: 'A', fillRatio: 1 },
    { questionId: 2, option: 'B', fillRatio: 1 },
  ];
}

function sheet(overrides = {}) {
  return {
    sheetId: 's1',
    source: 'one.jpg',
    reads: reads(),
    setNumber: '01',
    testId: '001',
    rollNumber: '000001',
    identity: '000001',
    reviewItems: [],
    ...overrides,
  };
}

function gradedRow(sheetId, keySetId = 'k1') {
  return { sheetId, keySetId };
}

test('canonical roll and externalId resolve to one student', () => {
  const canonical = resolveQuickScanIdentity({ rollNumber: '000001', students });
  check('canonical matched', canonical.outcome === IDENTITY_OUTCOMES.MATCHED);
  check('canonical student', canonical.studentId === '000001');

  const external = resolveQuickScanIdentity({ rollNumber: '9999123456', students });
  check('long external matched', external.outcome === IDENTITY_OUTCOMES.MATCHED);
  check('external uses full id', external.studentId === '123456');
  check('external roll is canonical tail', external.rollNumber === '123456');
  check('external id preserved', external.externalId === '9999123456');
});

test('externalId is never truncated onto a canonical-only student', () => {
  const roster = [{ id: '123456', roll: '123456', name: 'Canonical Only', classId: 'c2' }];
  const result = resolveQuickScanIdentity({ rollNumber: '9999123456', students: roster });
  check('not matched by tail', result.outcome === IDENTITY_OUTCOMES.UNMATCHED);
  check('no arbitrary student', result.studentId === null);
});

test('malformed, missing, class mismatch, and ambiguity are distinct outcomes', () => {
  const missing = resolveQuickScanIdentity({ rollNumber: '', students });
  check('missing is malformed', missing.outcome === IDENTITY_OUTCOMES.MALFORMED);
  check('missing reason', missing.reason === 'roll-missing');

  const bad = resolveQuickScanIdentity({ rollNumber: '12A45', students });
  check('non-numeric malformed', bad.outcome === IDENTITY_OUTCOMES.MALFORMED);
  check('format reason', bad.reason === 'roll-format-mismatch');

  const wrongClass = resolveQuickScanIdentity({ rollNumber: '000001', students, classId: 'c2' });
  check('class mismatch unmatched', wrongClass.outcome === IDENTITY_OUTCOMES.UNMATCHED);
  check('class mismatch reason', wrongClass.reason === 'class-mismatch');

  const duplicateRoster = [
    { id: '100001', roll: '000001', name: 'A', classId: 'c1' },
    { id: '100002', roll: '000001', name: 'B', classId: 'c1' },
  ];
  const ambiguous = resolveQuickScanIdentity({ rollNumber: '000001', students: duplicateRoster });
  check('duplicate ambiguous', ambiguous.outcome === IDENTITY_OUTCOMES.AMBIGUOUS);
  check('duplicate reason', ambiguous.reason === 'multiple-roster-matches');

  const scoped = resolveQuickScanIdentity({ rollNumber: '000001', students: duplicateRoster, classId: 'c2' });
  check('class filter removes candidates', scoped.outcome === IDENTITY_OUTCOMES.UNMATCHED);
});

test('a TEST ID is never treated as a roll', () => {
  const plan = planQuickScanPromotion({
    sheets: [sheet({ rollNumber: null, identity: '000001', testId: '000001' })],
    rows: [gradedRow('s1')],
    keys: [key],
    students,
    classId: 'c1',
    examName: 'No roll',
  });
  check('no result created', plan.results.length === 0);
  check('malformed outcome', plan.counts.malformed === 1);
  check('missing roll reason', plan.unresolved[0].reason === 'roll-missing');
});

test('promotion plan copies keys, creates matched results, and reports unresolved rows', () => {
  const plan = planQuickScanPromotion({
    sheets: [
      sheet(),
      sheet({ sheetId: 's2', source: 'two.jpg', rollNumber: '000002', identity: '000002' }),
      sheet({ sheetId: 's3', source: 'bad.jpg', rollNumber: 'ABC', identity: 'ABC' }),
    ],
    rows: [gradedRow('s1'), gradedRow('s2')],
    keys: [key],
    students,
    classId: 'c1',
    examName: 'Midterm',
    examId: 'exam-test',
  });

  check('exam created', plan.exam?.id === 'exam-test');
  check('exam name kept', plan.exam.name === 'Midterm');
  check('two results', plan.results.length === 2);
  check('one key copy', plan.keySets.length === 1);
  check('key copy gets new id', plan.keySets[0].id !== key.id);
  check('key copy points at exam', plan.keySets[0].examId === 'exam-test');
  check('matched count', plan.counts.matched === 2);
  check('malformed count', plan.counts.malformed === 1);
  check('unresolved retained', plan.unresolved.length === 1);
  check('results have pending attachment', plan.results.every((r) => r.attachment === 'pending'));
  check('results carry studentId', plan.results.every((r) => r.studentId));
  check('identity review stored on exam', plan.exam.quickScanIdentityReview.length === 1);
});

test('duplicate rolls in one session are ambiguous, never arbitrarily promoted', () => {
  const plan = planQuickScanPromotion({
    sheets: [
      sheet({ sheetId: 's1' }),
      sheet({ sheetId: 's2' }),
      sheet({ sheetId: 's3', rollNumber: '000002', identity: '000002' }),
    ],
    rows: [gradedRow('s1'), gradedRow('s2'), gradedRow('s3')],
    keys: [key],
    students,
    classId: 'c1',
    examName: 'Duplicate test',
  });

  check('only one promoted result', plan.results.length === 1);
  check('duplicate student is Bob', plan.results[0].studentId === '000002');
  check('two ambiguous', plan.counts.ambiguous === 2);
  check('ambiguous reason', plan.unresolved.every((item) => item.reason === 'duplicate-in-session'));
});

test('execute promotion writes result pending, link, then done', async () => {
  const writes = [];
  const savedResults = [];
  const links = new Map();
  const outcome = await executeQuickScanPromotion({
    sheets: [sheet()],
    rows: [gradedRow('s1')],
    keys: [key],
    students,
    classId: 'c1',
    examName: 'Execution',
    createExam: async (exam) => { writes.push('exam'); return exam; },
    createAnswerKey: async (keySet) => { writes.push('key'); return keySet; },
    saveScanResult: async (result) => {
      writes.push('result:pending');
      const saved = { ...result, attachment: 'pending' };
      savedResults.push(saved);
      return saved;
    },
    updateResult: async (result) => {
      writes.push('result:done');
      const index = savedResults.findIndex((row) => row.id === result.id);
      savedResults[index] = result;
      return result;
    },
    upsertLink: async (link) => {
      writes.push('link');
      links.set(`${link.kind}:${link.cloneId}`, link);
      return link;
    },
  });

  check('created one', outcome.created === 1);
  check('ordered writes', writes.join(',') === 'exam,key,result:pending,link,result:done');
  check('final result done', savedResults[0].attachment === 'done');
  check('link points at student', links.get(`student:${savedResults[0].id}`).targetId === '000001');
  check('no attachment errors', outcome.attachmentErrors.length === 0);
});

test('a crash between result and link leaves pending for reconcile', async () => {
  const savedResults = [];
  const links = new Map();
  const failed = await executeQuickScanPromotion({
    sheets: [sheet()],
    rows: [gradedRow('s1')],
    keys: [key],
    students,
    classId: 'c1',
    examName: 'Crash',
    createExam: async (exam) => exam,
    createAnswerKey: async (keySet) => keySet,
    saveScanResult: async (result) => {
      const saved = { ...result, attachment: 'pending' };
      savedResults.push(saved);
      return saved;
    },
    updateResult: async (result) => {
      const index = savedResults.findIndex((row) => row.id === result.id);
      savedResults[index] = result;
      return result;
    },
    upsertLink: async () => { throw new Error('simulated crash'); },
  });

  check('result still pending', savedResults[0].attachment === 'pending');
  check('error reported', failed.attachmentErrors.length === 1);

  links.set('orphan:missing', { kind: 'student', cloneId: 'missing', targetId: '000001' });
  const reconciled = await reconcileResultAttachments({
    getAllResults: async () => savedResults,
    getLink: async ({ cloneId, kind }) => links.get(`${kind}:${cloneId}`) || null,
    getStudent: async (id) => students.find((student) => student.id === id) || null,
    upsertLink: async (link) => { links.set(`${link.kind}:${link.cloneId}`, link); return link; },
    updateResult: async (result) => {
      const index = savedResults.findIndex((row) => row.id === result.id);
      savedResults[index] = result;
      return result;
    },
    getLinks: async () => [...links.values()],
    removeLink: async ({ cloneId, kind }) => { links.delete(`${kind}:${cloneId}`); },
  });

  check('pending completed', reconciled.completed === 1);
  check('link repaired', reconciled.repaired === 1);
  check('orphan removed', reconciled.removed === 1);
  check('attachment now done', savedResults[0].attachment === 'done');
});

test('records link upsert and removal are idempotent', async () => {
  const records = await openEvalBeeRecords();
  await records.upsertLink({ cloneId: 'r-link-test', kind: 'student', targetId: '000001' });
  await records.upsertLink({ cloneId: 'r-link-test', kind: 'student', targetId: '000002' });
  const links = await records.getLinks();
  check('one link after upsert twice', links.filter((link) => link.cloneId === 'r-link-test').length === 1);
  check('upsert overwrote target', (await records.getLink({ cloneId: 'r-link-test', kind: 'student' })).targetId === '000002');
  await records.removeLink({ cloneId: 'r-link-test', kind: 'student' });
  check('link removed', (await records.getLink({ cloneId: 'r-link-test', kind: 'student' })) === undefined);
  await records.close();
});

await summaryAsync();
