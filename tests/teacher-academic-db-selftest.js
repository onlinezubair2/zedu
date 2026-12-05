// Self-test for the teacher/academic data layer (integration plan Phase 1):
// EvalBeeRecords v2 -> v3 migration (legacy preserved), teacher profile CRUD,
// institution + teaching-assignment CRUD, referential validation, and a
// backup/restore round-trip including the new stores.
//
// The DB tests share one IndexedDB name, so they run sequentially inside a
// single async test (the self-test kit runs async tests concurrently).
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { openVersionedDB } = await import('../src/db/migration-runner.js');
const { EvalBeeRecords, STORES, normalizeName } = await import('../src/db/evalbee-records.js');
const { exportBackup, importBackup } = await import('../src/db/backup.js');

const DB = 'EvalBeeRecords';

async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

async function createLegacyV2() {
  const v2 = {
    name: DB,
    version: 2,
    stores: STORES.filter((s) => s.name !== 'institutions' && s.name !== 'teachingAssignments'),
    migrations: [
      { to: 1, name: 'initial', upgrade() {} },
      { to: 2, name: 'add-templates-store', upgrade() {} },
    ],
  };
  const db = await openVersionedDB(v2);
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['teacher', 'subjects'], 'readwrite');
    tx.objectStore('teacher').put({ id: 'teacher-primary', name: 'Legacy Teacher', role: 'teacher' });
    tx.objectStore('subjects').put({ id: 'PH101', code: 'PH101', name: 'Pharmaceutics', semesterNumber: 1 });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

test('teacher/academic data layer (sequential)', async () => {
  // --- v2 -> v3 migration ---
  await freshDb();
  await createLegacyV2();
  let records = await new EvalBeeRecords().open();
  let teacher = await records.getTeacher('teacher-primary');
  let subject = await records.getSubject('PH101');
  check('legacy teacher preserved', teacher && teacher.name === 'Legacy Teacher');
  check('legacy subject preserved', subject && subject.name === 'Pharmaceutics');
  check('version 3', records.db.version === 3);
  check('institutions store exists', records.db.objectStoreNames.contains('institutions'));
  check('teachingAssignments store exists', records.db.objectStoreNames.contains('teachingAssignments'));
  await records.close();

  // --- teacher profile update preserves id + createdAt ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  await records.putTeacher({ id: 'teacher-primary', name: 'Old', displayName: 'Old' });
  const first = await records.getTeacher();
  await records.putTeacher({ id: 'teacher-primary', displayName: 'Dr Ada', email: 'ada@example.edu' });
  const second = await records.getTeacher();
  check('same id', second.id === 'teacher-primary');
  check('display updated', second.displayName === 'Dr Ada');
  check('email saved', second.email === 'ada@example.edu');
  check('createdAt preserved', second.createdAt === first.createdAt);
  check('updatedAt set', typeof second.updatedAt === 'number');
  check('schemaVersion 3', second.schemaVersion === 3);
  await records.close();

  // --- institution CRUD + normalized name ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  const inst = await records.putInstitution({ name: '  Zedu   Institute ', countryCode: 'PK' });
  check('has id', typeof inst.id === 'string' && inst.id.startsWith('inst-'));
  check('name trimmed', inst.name === 'Zedu   Institute');
  check('normalized', inst.normalizedName === 'zedu institute');
  check('default unverified', inst.verificationStatus === 'unverified');
  check('default provenance', inst.provenance === 'teacher_supplied');
  check('one institution', (await records.getInstitutions()).length === 1);
  await records.putInstitution({ ...inst, city: 'Lahore' });
  const updated = await records.getInstitution(inst.id);
  check('city updated', updated.city === 'Lahore');
  check('still one institution', (await records.getInstitutions()).length === 1);
  await records.removeInstitution(inst.id);
  check('removed', (await records.getInstitution(inst.id)) === undefined);
  await records.close();

  // --- teaching assignment CRUD + indexes + reference validation ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  const inst2 = await records.putInstitution({ name: 'Zedu Institute' });
  const a = await records.putTeachingAssignment({
    institutionId: inst2.id,
    label: 'Pharm Sem 1',
    academicContext: { subjectCode: 'PH101', semester: 1, academicYear: '2024-25' },
  });
  check('assignment id', typeof a.id === 'string' && a.id.startsWith('assign-'));
  check('teacherId default', a.teacherId === 'teacher-primary');
  check('active default', a.active === true);
  const b = await records.putTeachingAssignment({ institutionId: inst2.id, label: 'Chem Sem 1' });
  check('two assignments', (await records.getTeachingAssignments()).length === 2);
  check('by institution index', (await records.getAssignmentsByInstitution(inst2.id)).length === 2);
  check('by teacher index', (await records.getAssignmentsByTeacher()).length === 2);
  await records.removeTeachingAssignment(a.id);
  check('one after remove', (await records.getTeachingAssignments()).length === 1);
  check('other remains', (await records.getTeachingAssignment(b.id))?.label === 'Chem Sem 1');
  let threw = false;
  try { await records.putTeachingAssignment({ label: 'no inst' }); } catch { threw = true; }
  check('rejects assignment without institution', threw);
  await records.close();

  // --- normalizeName helper ---
  check('normalize trims/collapses/lowers', normalizeName('  Foo   BAR ') === 'foo bar');
  check('normalize empty', normalizeName(undefined) === '');

  // --- backup/restore round-trip incl. new stores ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  await records.putTeacher({ id: 'teacher-primary', name: 'Backup Teacher' });
  const inst3 = await records.putInstitution({ name: 'Backup U' });
  await records.putTeachingAssignment({ institutionId: inst3.id, label: 'A1' });
  const backup = await exportBackup();
  check('backup has records db', Boolean(backup.databases.EvalBeeRecords));
  const tables = backup.databases.EvalBeeRecords.tables;
  check('backup includes institutions', Array.isArray(tables.institutions) && tables.institutions.length === 1);
  check('backup includes assignments', Array.isArray(tables.teachingAssignments) && tables.teachingAssignments.length === 1);
  await records.close();

  await freshDb();
  await importBackup(backup);
  const restored = await new EvalBeeRecords().open();
  check('institution restored', (await restored.getInstitutions())[0]?.name === 'Backup U');
  check('assignment restored', (await restored.getTeachingAssignments())[0]?.label === 'A1');
  await restored.close();
});

await summaryAsync();
