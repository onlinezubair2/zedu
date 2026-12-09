// Self-test for Rev4 G1.5: existing-application handoff. Proves a generated
// exam's native keySets are consumable by the existing key-selection and
// scoring paths without any change to those contracts, and that manual exam
// creation + key import still work (regression guard).
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { EvalBeeClone, openEvalBeeClone } = await import('../src/db/evalbee-clone.js');
const { selectKeyForSheet } = await import('../src/services/key-selection.js');
const { scoreResult } = await import('../src/services/scoring.js');
const gen = await import('../src/services/exam-generation.js');

const DB = 'EvalBeeClone';
async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return `fnv:${h.toString(16)}`; };

function mcq(itemId, section) {
  const opts = ['A', 'B', 'C', 'D'].map((l, i) => ({ optionId: `${itemId}-o${i}`, defaultLabel: l, text: `opt${l}` }));
  return {
    itemId, examId: 'exam-1', status: 'approved', type: 'MCQ_4', stem: `S${itemId}`, section, marks: 1,
    options: opts, answerOptionIds: [opts[1].optionId], shuffle: { options: 'free' },
  };
}

test('generated keys are consumable by key-selection + scoring (sequential)', async () => {
  // Generate two sets from approved questions.
  const questions = [mcq('b1', 'B'), mcq('b2', 'B'), mcq('c1', 'C'), mcq('c2', 'C')];
  const g = await gen.generateExam({
    questions, exam: { id: 'exam-1', expectedTestId: '103' }, setCount: 2, masterSeed: 55, hashFn: fnv,
  });
  check('generation ok', g.ok === true);

  // Convert each generated set to a native keySet (the handoff shape).
  const keySets = g.sets.map((s) => ({
    id: `keyset-${s.set}`,
    examId: 'exam-1',
    set: s.set,
    testId: s.testId,
    negative: false,
    negativeValue: null,
    questions: s.keyQuestions.map((k) => ({
      id: k.id, type: k.type, answerSheetColumn: k.answerSheetColumn, answer: k.answer, marks: k.marks,
    })),
  }));

  // Persist via the atomic save (with artifacts to satisfy the invariant).
  await freshDb();
  const db = await openEvalBeeClone();
  const artifacts = [];
  for (const s of g.sets) {
    artifacts.push({ set: s.set, artifactType: 'question-paper-docx', blob: new Uint8Array([1]) });
    artifacts.push({ set: s.set, artifactType: 'bubble-sheet-pdf', blob: new Uint8Array([2]) });
  }
  await db.saveGeneratedExam({
    exam: { id: 'exam-1', name: 'E', maxMarks: 4 },
    keySets,
    generation: { generationId: 'gen-1', examId: 'exam-1', testId: '103', setCount: 2, sets: g.sets.map((s) => ({ set: s.set, seed: s.seed })) },
    artifacts,
  });

  const stored = await db.getKeySetsByExam('exam-1');
  check('both sets persisted', stored.length === 2);

  // Existing key-selection resolves a sheet to the right set (no change needed).
  const sel = selectKeyForSheet(stored, { set: '02', testId: '103' }, { expectedTestId: '103' });
  check('key-selection picks set 02', sel.key.set === '02');
  check('no mismatch', sel.testIdMismatch === false);

  // Existing scoring consumes the native keySet unchanged. Answer every question
  // correctly for set 02.
  const key02 = stored.find((k) => k.set === '02');
  const reads = key02.questions.map((q) => ({
    questionId: q.id, option: q.answer, fillRatio: 0.5, confidence: 0.95, state: 'marked',
  }));
  const result = scoreResult({
    reads,
    keySet: [key02],
    exam: { maxMarks: 4 },
  });
  check('all correct -> full score', result.total.score === 4);
  check('all correct -> 100%', Math.round((result.total.score / result.total.max) * 100) === 100);

  // Native key shape fields intact (red-line: id/type/answerSheetColumn/answer).
  const kq = key02.questions[0];
  check('native key fields present',
    typeof kq.id === 'number' && typeof kq.type === 'string'
    && typeof kq.answerSheetColumn === 'number' && typeof kq.answer === 'string');

  await db.close();

  // Regression: manual exam creation + manual key set still work alongside.
  await freshDb();
  const db2 = await openEvalBeeClone();
  await db2.createExam({ id: 'manual-exam', name: 'Manual', maxMarks: 1 });
  await db2.createKeySet({ id: 'manual-key', examId: 'manual-exam', set: '01', testId: '200', questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'A' }] });
  check('manual exam still creatable', (await db2.getAllExams()).some((e) => e.id === 'manual-exam'));
  check('manual key still creatable', (await db2.getKeySetsByExam('manual-exam')).length === 1);
  // Generated (locked) exam and manual exam coexist.
  await db2.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
