// Regression test: a stale EvalBeeRecords DB whose persisted `templates` store
// drifted from the current spec (created by an older version with a different
// keyPath) previously crashed the app with a DataError on put(). The runtime
// drift-recovery recreates just that store and lets writes succeed, while data
// in other (matching) stores is preserved.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { openVersionedDB } = await import('../src/db/migration-runner.js');
const { EvalBeeRecords, STORES } = await import('../src/db/evalbee-records.js');

const DB = 'EvalBeeRecords';

async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

// Build a stale v2 DB where the `templates` store was created with a drifted
// keyPath ('key' instead of the current 'id').
async function makeDriftedTemplates() {
  // Include every store, but with the templates store using a drifted keyPath
  // ('key' instead of the current 'id'), simulating an older app's schema.
  const v2Stores = STORES.filter(
    (s) => s.name !== 'institutions' && s.name !== 'teachingAssignments',
  ).map((s) => (s.name === 'templates' ? { name: 'templates', keyPath: 'key' } : s));
  const db = await openVersionedDB({
    name: DB,
    version: 2,
    stores: v2Stores,
    migrations: [
      { to: 1, name: 'initial', upgrade() {} },
      { to: 2, name: 'add-templates-store', upgrade() {} },
    ],
  });
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['teacher', 'subjects', 'templates'], 'readwrite');
    const templatesStore = tx.objectStore('templates');
    // keyPath 'key' -> drifted; the current spec uses 'id'.
    templatesStore.put({ key: 'tpl-old', title: 'Old Template' });
    tx.objectStore('teacher').put({ id: 'teacher-primary', name: 'Legacy Teacher', role: 'teacher' });
    tx.objectStore('subjects').put({ id: 'PH101', code: 'PH101', name: 'Pharmaceutics', semesterNumber: 1 });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

test('runtime drift recovery recreates drifted templates store', async () => {
  await freshDb();
  await makeDriftedTemplates();

  const records = await new EvalBeeRecords().open();

  // Legacy rows in matching stores survive (only templates is recreated).
  const teacher = await records.getTeacher('teacher-primary');
  check('legacy teacher preserved through drift', teacher && teacher.name === 'Legacy Teacher');
  const subject = await records.getSubject('PH101');
  check('legacy subject preserved through drift', subject && subject.name === 'Pharmaceutics');

  // Writing the drifted store must now succeed (auto-recovered).
  await records.put('templates', { id: 'tpl-1', title: 'Math', answerRows: 5 });
  const tpl = await records.get('templates', 'tpl-1');
  check('drifted record written after recovery', tpl && tpl.id === 'tpl-1' && tpl.title === 'Math');
  check('recovered store exposes new keyPath', tpl && typeof tpl.answerRows === 'number');

  // A second write to the now-healthy store works too.
  await records.put('templates', { id: 'tpl-2', title: 'Science', answerRows: 3 });
  const tpl2 = await records.get('templates', 'tpl-2');
  check('second write after recovery', tpl2 && tpl2.id === 'tpl-2');

  await records.close();

  // Re-open to confirm the store persisted in its recovered (keyPath 'id') form.
  const records2 = await new EvalBeeRecords().open();
  const tpl3 = await records2.get('templates', 'tpl-1');
  check('drift store remains healthy after reopen', tpl3 && tpl3.id === 'tpl-1');
  await records2.close();
});

await summaryAsync();
