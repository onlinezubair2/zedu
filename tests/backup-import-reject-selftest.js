// Self-test: importBackup rejects an invalid backup BEFORE mutating anything
// (integration plan §10.3). Uses fake-indexeddb so the real open/validate path
// runs.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { openEvalBeeRecords, EvalBeeRecords } = await import('../src/db/evalbee-records.js');
const { openEvalBeeClone } = await import('../src/db/evalbee-clone.js');
const { importBackup } = await import('../src/db/backup.js');

async function fresh(name) {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

test('invalid backup is rejected with structured problems and no mutation', async () => {
  await fresh('EvalBeeRecords');
  await fresh('EvalBeeClone');

  // Seed a real institution we expect to survive the rejected import.
  let records = await openEvalBeeRecords();
  await records.putInstitution({ id: 'keep-me', name: 'Original U' });
  await records.close();

  const invalid = {
    backupVersion: 1,
    databases: {
      EvalBeeRecords: {
        tables: {
          // Dangling reference: assignment points at a non-existent institution.
          institutions: [{ id: 'inst-x', name: 'X' }],
          teachingAssignments: [{ id: 'a-x', institutionId: 'does-not-exist', teacherId: 't' }],
        },
      },
    },
  };

  let error = null;
  try {
    await importBackup(invalid);
  } catch (err) {
    error = err;
  }
  check('throws', error !== null);
  check('named invalid backup', /Invalid backup/.test(error?.message ?? ''));
  check('reports problems', Array.isArray(error?.problems) && error.problems.length === 1);
  check('flags dangling ref', /dangling reference/.test(error?.problems?.[0]?.problem ?? ''));

  // Nothing was written: the seeded institution is intact, the bad one is absent.
  records = await new EvalBeeRecords().open();
  const institutions = await records.getInstitutions();
  check('original preserved', institutions.some((i) => i.id === 'keep-me'));
  check('bad data not written', !institutions.some((i) => i.id === 'inst-x'));
  await records.close();
});

test('duplicate-id backup is rejected', async () => {
  await fresh('EvalBeeRecords');
  const dup = {
    backupVersion: 1,
    databases: {
      EvalBeeRecords: { tables: { institutions: [{ id: 'i1' }, { id: 'i1' }] } },
    },
  };
  let threw = false;
  try { await importBackup(dup); } catch { threw = true; }
  check('throws on duplicate', threw);
});

test('missing databases field is rejected', async () => {
  let threw = false;
  try { await importBackup({ backupVersion: 1 }); } catch { threw = true; }
  check('throws on empty backup', threw);
});

await summaryAsync();
