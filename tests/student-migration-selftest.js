// Self-test for the EvalBeeRecords v5 -> v6 migration (student optional fields).
// Proves existing student rows are preserved and gain null defaults for the new
// optional fields (non-destructive cursor backfill).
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

test('v5 -> v6 backfills optional student fields with null', async () => {
  await freshDb();
  // Build a v5 database with a legacy student row (no optional fields).
  const v5 = {
    name: DB,
    version: 5,
    stores: STORES,
    migrations: [
      { to: 1, name: 'initial', upgrade() {} },
      { to: 2, name: 'templates', upgrade() {} },
      { to: 3, name: 'academic', upgrade() {} },
      { to: 4, name: 'multi-user', upgrade() {} },
      { to: 5, name: 'syllabus', upgrade() {} },
    ],
  };
  const db0 = await openVersionedDB(v5);
  await new Promise((resolve, reject) => {
    const tx = db0.transaction(['students'], 'readwrite');
    tx.objectStore('students').put({ id: '000123', roll: '000123', name: 'Legacy Student', classId: 'c1' });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db0.close();

  // Open through the real class -> triggers v6 migration.
  const db = await new EvalBeeRecords().open();
  check('db at v6', db.db.version === 6);
  const student = await db.getStudent('000123');
  check('legacy data preserved', student && student.name === 'Legacy Student');
  check('section defaulted null', student.section === null);
  check('firstName defaulted null', student.firstName === null);
  check('fatherWhatsapp defaulted null', student.fatherWhatsapp === null);
  check('guardianEmail defaulted null', student.guardianEmail === null);
  await db.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
