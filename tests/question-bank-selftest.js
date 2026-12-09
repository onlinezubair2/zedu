// Self-test for Rev4 Q1.1: question-bank schema + ownership (EvalBeeClone v3 ->
// v4). Proves additive migration, the `questions` store + indexes, canonical
// schema validation, CRUD, revision bumping on approved edits, and backup.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { openVersionedDB } = await import('../src/db/migration-runner.js');
const { EvalBeeClone, openEvalBeeClone, STORES } = await import('../src/db/evalbee-clone.js');
const { validateQuestion, validateQuestionSet, bumpRevision, assignQuestionIdentity } =
  await import('../src/utils/question-schema.js');
const { exportBackup, importBackup } = await import('../src/db/backup.js');

const DB = 'EvalBeeClone';
async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

function mcq4(overrides = {}) {
  return {
    itemId: 'item-1', examId: 'exam-1', status: 'pending', type: 'MCQ_4',
    stem: 'What is 2+2?',
    options: [
      { optionId: 'o-a', defaultLabel: 'A', text: '3' },
      { optionId: 'o-b', defaultLabel: 'B', text: '4' },
      { optionId: 'o-c', defaultLabel: 'C', text: '5' },
      { optionId: 'o-d', defaultLabel: 'D', text: '6' },
    ],
    answerOptionIds: ['o-b'],
    shuffle: { options: 'free' },
    marks: 1, section: 'B',
    ...overrides,
  };
}

test('question schema validation (pure)', () => {
  check('valid mcq4', validateQuestion(mcq4()).ok === true);
  check('missing stem rejected', validateQuestion(mcq4({ stem: '' })).ok === false);
  check('bad status rejected', validateQuestion(mcq4({ status: 'nope' })).errors.some((e) => e.code === 'status'));
  check('bad type rejected', validateQuestion(mcq4({ type: 'NOPE' })).errors.some((e) => e.code === 'type'));
  const dupId = mcq4({ options: [
    { optionId: 'x', text: 'a' }, { optionId: 'x', text: 'b' }] });
  check('duplicate optionId rejected', validateQuestion(dupId).errors.some((e) => e.code === 'dup-optionId'));
  const dupText = mcq4({ options: [
    { optionId: 'a', text: 'same' }, { optionId: 'b', text: 'same' }] });
  check('duplicate option text rejected', validateQuestion(dupText).errors.some((e) => e.code === 'dup-option-text'));
  const missingAnswer = mcq4({ answerOptionIds: ['ghost'] });
  check('answer referencing missing option rejected', validateQuestion(missingAnswer).errors.some((e) => e.code === 'answer-missing'));
  const multiNoFlag = mcq4({ answerOptionIds: ['o-a', 'o-b'], selection: 'single' });
  check('multiple answers without multi rejected', validateQuestion(multiNoFlag).errors.some((e) => e.code === 'answer-multi'));
  check('multiple answers with multi accepted', validateQuestion(mcq4({ answerOptionIds: ['o-a', 'o-b'], selection: 'multi' })).ok === true);
  check('bad shuffle enum rejected', validateQuestion(mcq4({ shuffle: { options: 'random' } })).errors.some((e) => e.code === 'shuffle'));
  check('pinned without pinReason rejected', validateQuestion(mcq4({ shuffle: { options: 'pinned' } })).errors.some((e) => e.code === 'pinReason'));
  check('pinned with pinReason accepted', validateQuestion(mcq4({ shuffle: { options: 'pinned', pinReason: 'all-of-the-above' } })).ok === true);
  check('non-positive marks rejected', validateQuestion(mcq4({ marks: 0 })).errors.some((e) => e.code === 'marks'));
  check('bad section rejected', validateQuestion(mcq4({ section: 'A' })).errors.some((e) => e.code === 'section'));
  check('TRUE_FALSE needs two options', validateQuestion({
    itemId: 't', status: 'pending', type: 'TRUE_FALSE', stem: 'T?', marks: 1,
    options: [{ optionId: 'a', text: 'True' }, { optionId: 'b', text: 'False' }],
    answerOptionIds: ['a'],
  }).ok === true);

  // identity assignment is stable / option ids unique
  const draft = assignQuestionIdentity({ stem: 's', options: [{ text: 'x' }, { text: 'y' }] });
  check('assigned itemId', typeof draft.itemId === 'string' && draft.itemId.startsWith('item-'));
  check('assigned option ids unique', new Set(draft.options.map((o) => o.optionId)).size === 2);

  // set-level duplicate itemId
  const dup = validateQuestionSet([mcq4(), mcq4()]);
  check('duplicate itemId across set rejected', dup.errors.some((e) => e.code === 'dup-itemId'));

  // revision bumping only after approval
  check('pending edit does not bump', bumpRevision({ ...mcq4(), status: 'pending', rev: 1 }, { stem: 'x' }).rev === 1);
  check('approved edit bumps rev', bumpRevision({ ...mcq4(), status: 'approved', rev: 1 }, { stem: 'x' }).rev === 2);
});

test('question store migration + CRUD (sequential)', async () => {
  // --- v3 -> v4 migration is additive ---
  await freshDb();
  const v3Stores = STORES.filter((s) => s.name !== 'questions');
  const legacy = await openVersionedDB({
    name: DB, version: 3, stores: v3Stores,
    migrations: [
      { to: 1, name: 'initial', upgrade() {} },
      { to: 3, name: 'm01', upgrade() {} },
    ],
  });
  await new Promise((res, rej) => {
    const tx = legacy.transaction(['exams'], 'readwrite');
    tx.objectStore('exams').put({ id: 'exam-old', name: 'Old Exam', maxMarks: 10 });
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
  });
  legacy.close();

  let db = await openEvalBeeClone();
  check('clone upgraded to v5', db.db.version === 5);
  check('questions store exists', db.db.objectStoreNames.contains('questions'));
  check('legacy exam survives', (await db.getAllExams()).find((e) => e.id === 'exam-old')?.name === 'Old Exam');

  // --- CRUD + validation guard ---
  const q = await db.createQuestion(mcq4({ itemId: 'item-1', examId: 'exam-1' }));
  check('created question has rev 1', q.rev === 1);
  check('created question schemaVersion 4', q.schemaVersion === 4);
  check('getQuestion', (await db.getQuestion('item-1'))?.stem === 'What is 2+2?');
  check('byExam index', (await db.getQuestionsByExam('exam-1')).length === 1);
  check('byExam excludes others', (await db.getQuestionsByExam('nope')).length === 0);
  await db.createQuestion(mcq4({ itemId: 'item-2', examId: 'exam-2' }));
  check('byExam scopes to exam', (await db.getQuestionsByExam('exam-2')).length === 1);

  // invalid question is rejected before persistence
  let threw = false;
  try { await db.createQuestion(mcq4({ itemId: 'bad', stem: '' })); } catch (e) { threw = e.name === 'QuestionValidationError'; }
  check('invalid question rejected (no row)', threw && (await db.getQuestion('bad')) === undefined);

  // approved edit bumps rev
  await db.createQuestion(mcq4({ itemId: 'item-3', status: 'approved' }));
  const bumped = await db.createQuestion(mcq4({ itemId: 'item-3', status: 'approved', stem: 'Edited?' }));
  check('approved edit bumps rev', bumped.rev === 2);
  check('approved edit keeps stem', bumped.stem === 'Edited?');

  // pending edit does not bump
  await db.createQuestion(mcq4({ itemId: 'item-4', status: 'pending' }));
  const pendingEdit = await db.createQuestion(mcq4({ itemId: 'item-4', status: 'pending', stem: 'Draft edit' }));
  check('pending edit keeps rev 1', pendingEdit.rev === 1);

  // status index
  check('byStatus approved', (await db.getQuestionsByStatus('approved')).some((x) => x.itemId === 'item-3'));
  await db.deleteQuestion('item-2');
  check('deleteQuestion', (await db.getQuestion('item-2')) === undefined);

  // --- backup round-trip includes questions ---
  const backup = await exportBackup();
  check('backup includes questions', Array.isArray(backup.databases.EvalBeeClone.tables.questions)
    && backup.databases.EvalBeeClone.tables.questions.length >= 1);
  await db.close();

  await freshDb();
  const opened = await importBackup(backup);
  await opened.EvalBeeClone?.close?.();
  await opened.EvalBeeRecords?.close?.();
  const restored = await new EvalBeeClone().open();
  check('question restored', (await restored.getQuestion('item-1'))?.stem === 'What is 2+2?');
  await restored.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
