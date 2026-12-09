// Self-test for Rev4 G1.4: native adapter + atomic save (EvalBeeClone v5).
// Verifies the generated exam + keys + generation + artifacts save together or
// not at all, the conflict rule rejects a different key for the same
// exam/testId/set, failure injection leaves no partial records, and backup
// round-trips the new stores.
//
// Shared DB name => run sequentially inside one async test.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { EvalBeeClone, openEvalBeeClone } = await import('../src/db/evalbee-clone.js');
const { exportBackup, importBackup } = await import('../src/db/backup.js');

const DB = 'EvalBeeClone';
async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

function fixtures(suffix = '') {
  const exam = { id: `exam-1${suffix}`, name: 'E', maxMarks: 2 };
  const genId = `gen-1${suffix}`;
  const keySets = ['01', '02'].map((set) => ({
    id: `keyset-${genId}-${set}`,
    examId: exam.id, set, testId: '103', negative: false, negativeValue: null,
    questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'B' }],
  }));
  const generation = {
    generationId: genId, examId: exam.id, testId: '103', setCount: 2, status: 'draft',
    sets: keySets.map((k) => ({ set: k.set, seed: 123, algorithmVersion: 'v1' })),
  };
  const artifacts = [];
  for (const set of ['01', '02']) {
    artifacts.push({ set, artifactType: 'question-paper-docx', blob: new Uint8Array([1, 2, 3]), byteLength: 3 });
    artifacts.push({ set, artifactType: 'bubble-sheet-pdf', blob: new Uint8Array([4, 5]), byteLength: 2 });
  }
  return { exam, keySets, generation, artifacts };
}

test('generated-exam transaction (sequential)', async () => {
  // --- atomic save writes everything, marks committed + locked ---
  await freshDb();
  let db = await openEvalBeeClone();
  check('clone v5', db.db.version === 5);
  check('generations store', db.db.objectStoreNames.contains('generations'));
  check('generatedArtifacts store', db.db.objectStoreNames.contains('generatedArtifacts'));

  let f = fixtures();
  let res = await db.saveGeneratedExam(f);
  check('exam saved + locked', (await db.getAllExams()).find((e) => e.id === f.exam.id)?.generationLocked === true);
  check('key sets saved', (await db.getKeySetsByExam(f.exam.id)).length === 2);
  let gen = await db.getGeneration(f.generation.generationId);
  check('generation committed', gen?.status === 'committed');
  check('generation committedAt set', typeof gen?.committedAt === 'number');
  let arts = await db.getArtifactsByGeneration(f.generation.generationId);
  check('four artifacts saved', arts.length === 4);
  check('each artifact has generationId', arts.every((a) => a.generationId === f.generation.generationId));
  check('returned key sets have ids', res.keySets.every((k) => k.id));
  await db.close();

  // --- conflict rule: a different key for the same exam/testId/set is rejected ---
  await freshDb();
  db = await openEvalBeeClone();
  await db.saveGeneratedExam(fixtures());
  let f2 = fixtures();
  f2.generation.generationId = 'gen-2';
  f2.keySets = f2.keySets.map((k) => ({ ...k, id: `keyset-gen-2-${k.set}`, questions: [{ id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'C' }] }));
  let threw = false;
  let errName = '';
  try { await db.saveGeneratedExam(f2); } catch (e) { threw = true; errName = e.name; }
  check('conflict rejected', threw);
  check('typed conflict error', errName === 'GeneratedKeyConflictError');
  let keys = await db.getKeySetsByExam('exam-1');
  check('original keys intact', keys.length === 2 && keys[0].questions[0].answer === 'B');
  check('no second generation saved', (await db.getGenerationsByExam('exam-1')).length === 1);
  await db.close();

  // --- failure injection: a broken artifact aborts the whole transaction ---
  await freshDb();
  db = await openEvalBeeClone();
  f = fixtures();
  // Force a write failure by making one artifact non-cloneable (a function).
  f.artifacts[0] = { ...f.artifacts[0], blob: () => {} };
  threw = false;
  try { await db.saveGeneratedExam(f); } catch { threw = true; }
  check('save failed', threw);
  check('no exam', (await db.getAllExams()).length === 0);
  check('no keys', (await db.getKeySetsByExam('exam-1')).length === 0);
  check('no generation', (await db.getGenerationsByExam('exam-1')).length === 0);
  check('no artifacts', (await db.getArtifactsByExam('exam-1')).length === 0);
  // Retry with valid data succeeds.
  await db.saveGeneratedExam(fixtures());
  check('retry succeeds', (await db.getGenerationsByExam('exam-1')).length === 1);
  await db.close();

  // --- validation: missing artifact for a set is rejected ---
  await freshDb();
  db = await openEvalBeeClone();
  f = fixtures();
  f.artifacts = f.artifacts.filter((a) => !(a.set === '02' && a.artifactType === 'bubble-sheet-pdf'));
  threw = false;
  try { await db.saveGeneratedExam(f); } catch { threw = true; }
  check('missing bubble sheet rejected', threw);
  check('nothing saved', (await db.getAllExams()).length === 0);
  await db.close();

  // --- backup/restore includes generations + artifacts ---
  await freshDb();
  db = await openEvalBeeClone();
  await db.saveGeneratedExam(fixtures());
  const backup = await exportBackup();
  const tables = backup.databases.EvalBeeClone.tables;
  check('backup has generations', Array.isArray(tables.generations) && tables.generations.length === 1);
  check('backup has artifacts', Array.isArray(tables.generatedArtifacts) && tables.generatedArtifacts.length === 4);
  await db.close();

  await freshDb();
  const opened = await importBackup(backup);
  await opened.EvalBeeClone?.close?.();
  await opened.EvalBeeRecords?.close?.();
  const restored = await new EvalBeeClone().open();
  check('generation restored', (await restored.getGeneration('gen-1'))?.status === 'committed');
  check('artifacts restored', (await restored.getArtifactsByGeneration('gen-1')).length === 4);
  check('keys restored', (await restored.getKeySetsByExam('exam-1')).length === 2);
  await restored.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
