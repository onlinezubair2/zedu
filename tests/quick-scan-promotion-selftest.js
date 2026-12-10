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
const {
  PROMOTION_STATUSES,
  evaluatePromotionState,
} = await import('../src/services/promotion-state.js');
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

test('promotion state precedence honours unresolved identities and exclusions', () => {
  const expected = [{ resultId: 'r1', rollNumber: '000001', studentId: '000001' }];
  const doneResult = { id: 'r1', rollNumber: '000001', studentId: '000001', attachment: 'done' };
  const pendingResult = { id: 'r1', rollNumber: '000001', studentId: '000001', attachment: 'pending' };

  const openReview = evaluatePromotionState({
    exam: {
      quickScanExpectedResults: expected,
      quickScanIdentityReview: [{ sheetId: 's2', outcome: 'malformed', decision: null }],
    },
    results: [pendingResult],
  });
  check('open review wins over attachments', openReview.status === PROMOTION_STATUSES.PENDING_REVIEW);
  check('open review is incomplete', openReview.complete === false);

  const excludedOnly = evaluatePromotionState({
    exam: {
      quickScanExpectedResults: expected,
      quickScanIdentityReview: [{ sheetId: 's2', outcome: 'unmatched', decision: { action: 'excluded' } }],
    },
    results: [doneResult],
  });
  check('explicit exclusion is not open review', excludedOnly.openReviewCount === 0);
  check('excluded row counted separately', excludedOnly.excludedCount === 1);
  check('excluded row does not block completion', excludedOnly.status === PROMOTION_STATUSES.COMPLETE);

  const missing = evaluatePromotionState({
    exam: { quickScanExpectedResults: expected, quickScanIdentityReview: [] },
    results: [],
  });
  check('missing result is pending', missing.status === PROMOTION_STATUSES.PENDING);

  const pendingAttachment = evaluatePromotionState({
    exam: { quickScanExpectedResults: expected, quickScanIdentityReview: [] },
    results: [pendingResult],
  });
  check('pending attachment status', pendingAttachment.status === PROMOTION_STATUSES.PENDING_ATTACHMENTS);
  check('pending attachment is incomplete', pendingAttachment.complete === false);

  const complete = evaluatePromotionState({
    exam: { quickScanExpectedResults: expected, quickScanIdentityReview: [] },
    results: [doneResult],
  });
  check('complete status', complete.status === PROMOTION_STATUSES.COMPLETE);
  check('complete flag', complete.complete === true);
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
    sessionId: 'session-execution',
    sheets: [sheet()],
    rows: [gradedRow('s1')],
    keys: [key],
    students,
    classId: 'c1',
    examName: 'Execution',
    getAllExams: async () => [],
    getAllResults: async () => savedResults,
    updateExam: async (exam) => exam,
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
    sessionId: 'session-crash',
    sheets: [sheet()],
    rows: [gradedRow('s1')],
    keys: [key],
    students,
    classId: 'c1',
    examName: 'Crash',
    getAllExams: async () => [],
    getAllResults: async () => savedResults,
    updateExam: async (exam) => exam,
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

test('the exam name entered by the user is persisted exactly', async () => {
  const exams = [];
  const outcome = await executeQuickScanPromotion({
    sessionId: 'session-name',
    name: 'Pharmacology Midterm',
    sheets: [sheet()],
    rows: [gradedRow('s1')],
    keys: [key],
    students,
    classId: 'c1',
    getAllExams: async () => exams,
    getAllResults: async () => [],
    updateExam: async (exam) => exam,
    createExam: async (exam) => { exams.push(exam); return exam; },
    createAnswerKey: async (keySet) => keySet,
    saveScanResult: async (result) => result,
    updateResult: async (result) => result,
    upsertLink: async (link) => link,
  });
  check('exact name persisted', exams[0].name === 'Pharmacology Midterm');
  check('plan reports exact name', outcome.exam.name === 'Pharmacology Midterm');
});

test('repeated promotion with the same session id returns the existing exam', async () => {
  const exams = [];
  const results = [];
  const keys = new Map();
  const links = new Map();
  const adapters = {
    sessionId: 'session-idempotent',
    sheets: [
      sheet(),
      sheet({ sheetId: 's2', source: 'two.jpg', rollNumber: '000002', identity: '000002' }),
    ],
    rows: [gradedRow('s1'), gradedRow('s2')],
    keys: [key],
    students,
    classId: 'c1',
    name: 'Idempotent exam',
    getAllExams: async () => exams,
    getAllResults: async (examId) => results.filter((result) => result.examId === examId),
    createExam: async (exam) => { exams.push(exam); return exam; },
    updateExam: async (exam) => {
      const index = exams.findIndex((row) => row.id === exam.id);
      if (index >= 0) exams[index] = exam;
      return exam;
    },
    createAnswerKey: async (keySet) => { keys.set(keySet.id, keySet); return keySet; },
    saveScanResult: async (result) => { results.push(result); return result; },
    updateResult: async (result) => {
      const index = results.findIndex((row) => row.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    upsertLink: async (link) => { links.set(`${link.kind}:${link.cloneId}`, link); return link; },
  };

  const first = await executeQuickScanPromotion(adapters);
  const second = await executeQuickScanPromotion(adapters);

  check('one exam only', exams.length === 1);
  check('keys not duplicated', keys.size === 1);
  check('results not duplicated', results.length === 2);
  check('first created two', first.created === 2);
  check('second resumed', second.resumed === true);
  check('second wrote no new results', second.newResults === 0);
  check('exam marked complete', exams[0].quickScanPromotionStatus === 'complete');
  check('second returns complete', second.complete === true);
});

test('a failed promotion resumes and fills only the missing results', async () => {
  const exams = [];
  const results = [];
  const keys = new Map();
  const links = new Map();
  let failThird = true;
  const adapters = {
    sessionId: 'session-resume',
    sheets: [
      sheet(),
      sheet({ sheetId: 's2', source: 'two.jpg', rollNumber: '000002', identity: '000002' }),
      sheet({ sheetId: 's3', source: 'three.jpg', rollNumber: '000003', identity: '000003' }),
    ],
    rows: [gradedRow('s1'), gradedRow('s2'), gradedRow('s3')],
    keys: [key],
    students,
    classId: null,
    name: 'Resume exam',
    getAllExams: async () => exams,
    getAllResults: async (examId) => results.filter((result) => result.examId === examId),
    createExam: async (exam) => { exams.push(exam); return exam; },
    updateExam: async (exam) => {
      const index = exams.findIndex((row) => row.id === exam.id);
      if (index >= 0) exams[index] = exam;
      return exam;
    },
    createAnswerKey: async (keySet) => { keys.set(keySet.id, keySet); return keySet; },
    saveScanResult: async (result) => {
      if (failThird && results.length === 2) throw new Error('simulated result write failure');
      results.push(result);
      return result;
    },
    updateResult: async (result) => {
      const index = results.findIndex((row) => row.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    upsertLink: async (link) => { links.set(`${link.kind}:${link.cloneId}`, link); return link; },
  };

  let failed = null;
  try {
    await executeQuickScanPromotion(adapters);
  } catch (error) {
    failed = error;
  }
  check('first attempt failed', failed?.message.includes('simulated'));
  check('partial results retained', results.length === 2);
  check('exam retained', exams.length === 1);
  check('exam still pending', exams[0].quickScanPromotionStatus === 'pending');

  failThird = false;
  const resumed = await executeQuickScanPromotion(adapters);
  check('one exam after resume', exams.length === 1);
  check('all three results', results.length === 3);
  check('no duplicate rolls', new Set(results.map((row) => row.rollNumber)).size === 3);
  check('resume created one', resumed.newResults === 1);
  check('resume complete', resumed.complete === true);
  check('exam now complete', exams[0].quickScanPromotionStatus === 'complete');
});

test('manual resolution and exclusion are recorded without silent attachment', () => {
  const plan = planQuickScanPromotion({
    sessionId: 'session-manual',
    sheets: [
      sheet({ sheetId: 's1', rollNumber: '999999', identity: '999999' }),
      sheet({ sheetId: 's2', rollNumber: 'ABC', identity: 'ABC' }),
    ],
    rows: [gradedRow('s1'), gradedRow('s2')],
    keys: [key],
    students,
    classId: 'c1',
    name: 'Manual review',
    identityDecisions: [
      { sheetId: 's1', action: 'resolved', studentId: '000003', decodedIdentity: '999999' },
      { sheetId: 's2', action: 'excluded', decodedIdentity: 'ABC' },
    ],
  });

  const resolved = plan.outcomes.find((item) => item.sheetId === 's1');
  const excluded = plan.outcomes.find((item) => item.sheetId === 's2');
  check('resolved becomes matched', resolved.outcome === 'matched');
  check('resolved student is explicit', resolved.studentId === '000003');
  check('resolved is marked manual', resolved.manual === true);
  check('original decoded identity preserved', resolved.decodedIdentity === '999999');
  check('excluded does not match', excluded.outcome === 'unmatched');
  check('exclusion reason', excluded.reason === 'manual-exclusion');
  check('one promoted result', plan.results.length === 1);
  check('result preserves decoded identity', plan.results[0].decodedIdentity === '999999');
  check('result records decision', plan.results[0].identityReviewDecision?.action === 'resolved');
  check('exam stores decisions', plan.exam.quickScanIdentityDecisions.length === 2);
  check('exam stores unresolved exclusion', plan.exam.quickScanIdentityReview.length === 1);
});

test('unresolved identity keeps promotion pending-review until an explicit decision', async () => {
  const exams = [];
  const results = [];
  const links = new Map();
  const adapters = {
    sessionId: 'session-review-gate',
    sheets: [
      sheet(),
      sheet({ sheetId: 's2', source: 'bad.jpg', rollNumber: 'ABC', identity: 'ABC' }),
    ],
    rows: [gradedRow('s1'), gradedRow('s2')],
    keys: [key],
    students,
    classId: 'c1',
    name: 'Review gate',
    getAllExams: async () => exams,
    getAllResults: async (examId) => results.filter((result) => result.examId === examId),
    createExam: async (exam) => { exams.push({ ...exam }); return exam; },
    updateExam: async (exam) => {
      const index = exams.findIndex((row) => row.id === exam.id);
      if (index >= 0) exams[index] = { ...exam };
      return exam;
    },
    createAnswerKey: async (keySet) => keySet,
    saveScanResult: async (result) => { results.push(result); return result; },
    updateResult: async (result) => {
      const index = results.findIndex((row) => row.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    upsertLink: async (link) => { links.set(`${link.kind}:${link.cloneId}`, link); return link; },
  };

  const first = await executeQuickScanPromotion(adapters);
  check('one matched result', first.created === 1);
  check('unresolved review blocks completion', first.status === PROMOTION_STATUSES.PENDING_REVIEW);
  check('first is incomplete', first.complete === false);
  check('exam status pending-review', exams[0].quickScanPromotionStatus === PROMOTION_STATUSES.PENDING_REVIEW);

  const second = await executeQuickScanPromotion({
    ...adapters,
    identityDecisions: [{ sheetId: 's2', action: 'excluded', decodedIdentity: 'ABC' }],
  });
  check('exclusion completes review', second.status === PROMOTION_STATUSES.COMPLETE);
  check('retry is complete', second.complete === true);
  check('no duplicate result', results.length === 1);
  check('no duplicate exam', exams.length === 1);
  check('exclusion retained', exams[0].quickScanIdentityDecisions.some((item) => item.action === 'excluded'));
});

test('attachment failure leaves promotion pending and retry completes it', async () => {
  const exams = [];
  const results = [];
  const links = new Map();
  let failLink = true;
  const adapters = {
    sessionId: 'session-attachment-retry',
    sheets: [sheet()],
    rows: [gradedRow('s1')],
    keys: [key],
    students,
    classId: 'c1',
    name: 'Attachment retry',
    getAllExams: async () => exams,
    getAllResults: async (examId) => results.filter((result) => result.examId === examId),
    createExam: async (exam) => { exams.push({ ...exam }); return exam; },
    updateExam: async (exam) => {
      const index = exams.findIndex((row) => row.id === exam.id);
      if (index >= 0) exams[index] = { ...exam };
      return exam;
    },
    createAnswerKey: async (keySet) => keySet,
    saveScanResult: async (result) => { results.push(result); return result; },
    updateResult: async (result) => {
      const index = results.findIndex((row) => row.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    upsertLink: async (link) => {
      if (failLink) throw new Error('simulated link failure');
      links.set(`${link.kind}:${link.cloneId}`, link);
      return link;
    },
  };

  const first = await executeQuickScanPromotion(adapters);
  check('result remains pending', results[0].attachment === 'pending');
  check('first attempt is incomplete', first.complete === false);
  check('attachment error reported', first.attachmentErrors.length === 1);
  check('exam is pending attachments', exams[0].quickScanPromotionStatus === 'pending-attachments');

  failLink = false;
  const second = await executeQuickScanPromotion(adapters);
  check('retry completed', second.complete === true);
  check('retry wrote no new result', second.newResults === 0);
  check('one result only', results.length === 1);
  check('result now done', results[0].attachment === 'done');
  check('link exists', links.has(`student:${results[0].id}`));
  check('exam now complete', exams[0].quickScanPromotionStatus === 'complete');
});

test('one failed attachment among several keeps the whole promotion incomplete', async () => {
  const exams = [];
  const results = [];
  const links = new Map();
  let failStudent = '000002';
  const adapters = {
    sessionId: 'session-multi-attachment',
    sheets: [
      sheet(),
      sheet({ sheetId: 's2', source: 'two.jpg', rollNumber: '000002', identity: '000002' }),
      sheet({ sheetId: 's3', source: 'three.jpg', rollNumber: '000003', identity: '000003' }),
    ],
    rows: [gradedRow('s1'), gradedRow('s2'), gradedRow('s3')],
    keys: [key],
    students,
    classId: null,
    name: 'Multi attachment',
    getAllExams: async () => exams,
    getAllResults: async (examId) => results.filter((result) => result.examId === examId),
    createExam: async (exam) => { exams.push({ ...exam }); return exam; },
    updateExam: async (exam) => {
      const index = exams.findIndex((row) => row.id === exam.id);
      if (index >= 0) exams[index] = { ...exam };
      return exam;
    },
    createAnswerKey: async (keySet) => keySet,
    saveScanResult: async (result) => { results.push(result); return result; },
    updateResult: async (result) => {
      const index = results.findIndex((row) => row.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    upsertLink: async (link) => {
      if (link.targetId === failStudent) throw new Error('simulated student link failure');
      links.set(`${link.kind}:${link.cloneId}`, link);
      return link;
    },
  };

  const first = await executeQuickScanPromotion(adapters);
  check('three results persisted', results.length === 3);
  check('two attachments done', results.filter((result) => result.attachment === 'done').length === 2);
  check('one attachment pending', results.filter((result) => result.attachment === 'pending').length === 1);
  check('promotion incomplete', first.complete === false);
  check('status pending-attachments', first.status === PROMOTION_STATUSES.PENDING_ATTACHMENTS);
  check('one attachment error', first.attachmentErrors.length === 1);
  check('exam pending-attachments', exams[0].quickScanPromotionStatus === PROMOTION_STATUSES.PENDING_ATTACHMENTS);

  failStudent = null;
  const second = await executeQuickScanPromotion(adapters);
  check('retry reuses one exam', exams.length === 1);
  check('retry reuses three results', results.length === 3);
  check('all attachments done', results.every((result) => result.attachment === 'done'));
  check('retry completes', second.complete === true);
  check('exam complete', exams[0].quickScanPromotionStatus === PROMOTION_STATUSES.COMPLETE);
});

test('D-023 reconcile repairs attachments and recalculates parent status idempotently', async () => {
  const exams = [{
    id: 'exam-reconcile',
    quickScanSessionId: 'session-reconcile',
    quickScan: true,
    quickScanPromotionStatus: PROMOTION_STATUSES.PENDING_ATTACHMENTS,
    quickScanExpectedResults: [{ resultId: 'r1', rollNumber: '000001', studentId: '000001' }],
    quickScanIdentityReview: [],
  }];
  const results = [{
    id: 'r1',
    examId: 'exam-reconcile',
    rollNumber: '000001',
    studentId: '000001',
    attachment: 'pending',
  }];
  const links = new Map();
  const adapters = {
    getAllResults: async () => results,
    getAllExams: async () => exams,
    getLink: async ({ cloneId, kind }) => links.get(`${kind}:${cloneId}`) || null,
    getStudent: async (id) => students.find((student) => student.id === id) || null,
    upsertLink: async (link) => { links.set(`${link.kind}:${link.cloneId}`, link); return link; },
    updateResult: async (result) => {
      const index = results.findIndex((row) => row.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    updateExam: async (exam) => {
      const index = exams.findIndex((row) => row.id === exam.id);
      if (index >= 0) exams[index] = exam;
      return exam;
    },
    getLinks: async () => [...links.values()],
    removeLink: async ({ cloneId, kind }) => { links.delete(`${kind}:${cloneId}`); },
  };

  const first = await reconcileResultAttachments(adapters);
  check('link repaired', first.repaired === 1);
  check('result attachment done', results[0].attachment === 'done');
  check('parent exam complete', exams[0].quickScanPromotionStatus === PROMOTION_STATUSES.COMPLETE);
  check('completedAt set', typeof exams[0].completedAt === 'number');
  check('one exam updated', first.examsUpdated === 1);

  const second = await reconcileResultAttachments(adapters);
  check('second pass idempotent', second.completed === 0 && second.examsUpdated === 0);
  check('one link only', links.size === 1);
});

test('reconciliation preserves pending-review and pending-attachments correctly', async () => {
  const exams = [
    {
      id: 'exam-review',
      quickScanSessionId: 'session-review',
      quickScan: true,
      quickScanPromotionStatus: PROMOTION_STATUSES.PENDING_ATTACHMENTS,
      quickScanExpectedResults: [{ resultId: 'r1', rollNumber: '000001', studentId: '000001' }],
      quickScanIdentityReview: [{ sheetId: 's2', outcome: 'malformed', decision: null }],
    },
    {
      id: 'exam-missing-student',
      quickScanSessionId: 'session-missing',
      quickScan: true,
      quickScanPromotionStatus: PROMOTION_STATUSES.COMPLETE,
      quickScanExpectedResults: [{ resultId: 'r2', rollNumber: '000002', studentId: 'missing' }],
      quickScanIdentityReview: [],
    },
    {
      id: 'exam-excluded',
      quickScanSessionId: 'session-excluded',
      quickScan: true,
      quickScanPromotionStatus: PROMOTION_STATUSES.PENDING_REVIEW,
      quickScanExpectedResults: [{ resultId: 'r3', rollNumber: '000003', studentId: '000003' }],
      quickScanIdentityReview: [{
        sheetId: 's4',
        outcome: 'unmatched',
        decision: { sheetId: 's4', action: 'excluded' },
      }],
    },
  ];
  const results = [
    { id: 'r1', examId: 'exam-review', rollNumber: '000001', studentId: '000001', attachment: 'done' },
    { id: 'r2', examId: 'exam-missing-student', rollNumber: '000002', studentId: 'missing', attachment: 'pending' },
    { id: 'r3', examId: 'exam-excluded', rollNumber: '000003', studentId: '000003', attachment: 'done' },
  ];
  const links = new Map();
  const adapters = {
    getAllResults: async () => results,
    getAllExams: async () => exams,
    getLink: async ({ cloneId, kind }) => links.get(`${kind}:${cloneId}`) || null,
    getStudent: async (id) => students.find((student) => student.id === id) || null,
    upsertLink: async (link) => { links.set(`${link.kind}:${link.cloneId}`, link); return link; },
    updateResult: async (result) => {
      const index = results.findIndex((row) => row.id === result.id);
      if (index >= 0) results[index] = result;
      return result;
    },
    updateExam: async (exam) => {
      const index = exams.findIndex((row) => row.id === exam.id);
      if (index >= 0) exams[index] = exam;
      return exam;
    },
    getLinks: async () => [...links.values()],
    removeLink: async ({ cloneId, kind }) => { links.delete(`${kind}:${cloneId}`); },
  };

  await reconcileResultAttachments(adapters);
  check('unresolved identity keeps pending-review',
    exams.find((exam) => exam.id === 'exam-review').quickScanPromotionStatus === PROMOTION_STATUSES.PENDING_REVIEW);
  check('missing student keeps pending-attachments',
    exams.find((exam) => exam.id === 'exam-missing-student').quickScanPromotionStatus === PROMOTION_STATUSES.PENDING_ATTACHMENTS);
  check('explicit exclusion allows complete',
    exams.find((exam) => exam.id === 'exam-excluded').quickScanPromotionStatus === PROMOTION_STATUSES.COMPLETE);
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
