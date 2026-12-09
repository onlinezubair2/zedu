// Self-test for Rev4 Q1.4: teacher question review and approval lifecycle.
// Verifies pending -> approved -> rejected transitions, that an invalid question
// cannot be approved (validation guard), source provenance is retained, and
// approved edits bump `rev` while status-only changes keep content.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { EvalBeeClone, openEvalBeeClone } = await import('../src/db/evalbee-clone.js');

const DB = 'EvalBeeClone';
async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

function q(overrides = {}) {
  return {
    itemId: 'item-1', examId: 'exam-1', status: 'pending', type: 'MCQ_4',
    stem: 'Stem?', marks: 1, section: 'B',
    options: [
      { optionId: 'a', defaultLabel: 'A', text: 'x' },
      { optionId: 'b', defaultLabel: 'B', text: 'y' },
    ],
    answerOptionIds: ['a'], shuffle: { options: 'free' },
    source: { sourceType: 'csv', sourceFileName: 'q.csv', sourceRowOrLocation: 2 },
    ...overrides,
  };
}

test('review lifecycle (sequential)', async () => {
  await freshDb();
  const db = await openEvalBeeClone();

  // Imported row enters pending with provenance retained.
  const created = await db.createQuestion(q());
  check('imported as pending', created.status === 'pending');
  check('source provenance retained', created.source.sourceFileName === 'q.csv');

  // Accept -> approved.
  const approved = await db.createQuestion(q({ status: 'approved' }));
  check('accepted', (await db.getQuestion('item-1')).status === 'approved');
  check('status-only change did not bump rev', approved.rev === 1);

  // Reject retains the record + source (never deleted).
  await db.createQuestion(q({ status: 'rejected' }));
  const rejected = await db.getQuestion('item-1');
  check('rejected retained', rejected.status === 'rejected');
  check('rejected keeps source', rejected.source.sourceRowOrLocation === 2);

  // Undo rejection -> pending.
  await db.createQuestion(q({ status: 'pending' }));
  check('undo restores pending', (await db.getQuestion('item-1')).status === 'pending');

  // Approved content edit bumps rev.
  await db.createQuestion(q({ status: 'approved' }));
  const edited = await db.createQuestion(q({ status: 'approved', stem: 'Edited stem?' }));
  check('approved content edit bumps rev', edited.rev === 2);
  check('edited stem persisted', edited.stem === 'Edited stem?');

  // Invalid question cannot be approved (validation guard blocks persistence).
  let threw = false;
  try {
    await db.createQuestion(q({ itemId: 'bad', status: 'approved', stem: '' }));
  } catch (e) { threw = e.name === 'QuestionValidationError'; }
  check('invalid approval blocked', threw && (await db.getQuestion('bad')) === undefined);

  // Filter by status works for the review UI.
  await db.createQuestion(q({ itemId: 'item-2', status: 'pending' }));
  await db.createQuestion(q({ itemId: 'item-3', status: 'approved' }));
  check('byStatus pending', (await db.getQuestionsByStatus('pending')).every((x) => x.status === 'pending'));
  check('byStatus approved', (await db.getQuestionsByStatus('approved')).every((x) => x.status === 'approved'));
  check('byExam scopes to exam', (await db.getQuestionsByExam('exam-1')).length >= 3);

  await db.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
