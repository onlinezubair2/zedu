import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { toCardResult } = await import('../src/services/delivery-html.js');
const { EvalBeeClone } = await import('../src/db/evalbee-clone.js');
const { importBackup } = await import('../src/db/backup.js');

function deleteDb(name) {
  return new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

test('card stats derive from persisted outcome rows, not only state rows', () => {
  const stored = {
    rollNumber: '007',
    questionScores: [
      { questionId: 1, outcome: 'correct' },
      { questionId: 2, outcome: 'partial-correct' },
      { questionId: 3, outcome: 'numeric-match' },
      { questionId: 4, outcome: 'incorrect' },
      { questionId: 5, outcome: 'unattempted' },
    ],
  };
  const card = toCardResult(stored);
  check('correct outcomes aggregate', card.stats.correct === 3);
  check('wrong outcomes aggregate', card.stats.wrong === 1);
  check('unattempted outcomes aggregate', card.stats.unanswered === 1);
});

test('backup restore replaces stale records instead of merging them', async () => {
  await deleteDb('EvalBeeClone');
  let db = await new EvalBeeClone().open();
  await db.put('exams', { id: 'stale', name: 'Stale exam' });
  await db.close();

  const imported = await importBackup({
    backupVersion: 1,
    databases: {
      EvalBeeClone: {
        tables: {
          exams: [{ id: 'fresh', name: 'Fresh exam' }],
        },
      },
    },
  });
  const exams = await imported.EvalBeeClone.getAll('exams');
  check('only backup rows remain', exams.length === 1);
  check('fresh row preserved', exams[0].id === 'fresh');
  check('stale row removed', !exams.some((e) => e.id === 'stale'));
  await imported.EvalBeeClone.close();
  await deleteDb('EvalBeeClone');
});

await summaryAsync();
