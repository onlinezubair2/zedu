// Self-test for Rev4 S1: syllabus management and versioning (EvalBeeRecords v4
// -> v5). Proves additive migration, class/course scope, version lifecycle
// (draft -> published -> superseded), published-version immutability, and that
// a question tagged to version 1 stays tagged to version 1 after version 2
// publishes (the version id, not the live scope, is the durable reference).
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const {
  EvalBeeRecords, openEvalBeeRecords, STORES, SYLLABUS_STATUSES,
} = await import('../src/db/evalbee-records.js');
const { exportBackup, importBackup, validateBackupTables } = await import('../src/db/backup.js');

const DB = 'EvalBeeRecords';
async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

test('syllabus management (sequential)', async () => {
  await freshDb();
  let db = await openEvalBeeRecords();
  check('db is v5', db.db.version === 5);
  check('syllabi store exists', db.db.objectStoreNames.contains('syllabi'));
  check('syllabusVersions store exists', db.db.objectStoreNames.contains('syllabusVersions'));

  // --- scope record ---
  const inst = await db.putInstitution({ name: 'Zedu U' });
  const syl = await db.putSyllabus({
    institutionId: inst.id, subjectId: 'PH101', classId: 'c1', title: 'Pharmaceutics I',
  });
  check('syllabus id', typeof syl.id === 'string' && syl.id.startsWith('syl-'));
  check('syllabus schemaVersion 5', syl.schemaVersion === 5);
  check('byInstitution index', (await db.getSyllabiByInstitution(inst.id)).length === 1);
  check('bySubject index', (await db.getSyllabiBySubject('PH101')).length === 1);
  check('byClass index', (await db.getSyllabiByClass('c1')).length === 1);

  let threw = false;
  try { await db.putSyllabus({ subjectId: 'PH101' }); } catch { threw = true; }
  check('rejects syllabus without institutionId', threw);

  // --- versions auto-increment + lifecycle ---
  const v1 = await db.putSyllabusVersion({
    syllabusId: syl.id, status: 'draft',
    units: [{ unitId: 'u1', title: 'Unit 1', chapters: [] }],
  });
  check('version 1 number', v1.versionNumber === 1);
  check('version 1 draft', v1.status === 'draft');
  const pub1 = await db.publishSyllabusVersion(v1.id);
  check('v1 published', pub1.status === 'published');
  check('v1 has publishedAt', typeof pub1.publishedAt === 'number');

  // published version is immutable via put (must create a new version)
  threw = false;
  try {
    await db.putSyllabusVersion({ id: v1.id, syllabusId: syl.id, status: 'draft', units: [] });
  } catch (e) { threw = e.name === 'SyllabusImmutableError'; }
  check('cannot overwrite a published version', threw);

  // publish version 2 supersedes version 1 without mutating its structure
  const v2 = await db.putSyllabusVersion({
    syllabusId: syl.id, status: 'draft',
    units: [{ unitId: 'u1', title: 'Unit 1 (revised)', chapters: [] }],
  });
  check('version 2 number', v2.versionNumber === 2);
  await db.publishSyllabusVersion(v2.id);
  const v1after = await db.getSyllabusVersion(v1.id);
  check('v1 now superseded', v1after.status === 'superseded');
  check('v1 structure unchanged', v1after.units[0].title === 'Unit 1');
  check('v2 published', (await db.getSyllabusVersion(v2.id)).status === 'published');
  check('byStatus published finds v2', (await db.getSyllabusVersionsByStatus('published')).some((v) => v.id === v2.id));

  // a tag pinned to v1 still resolves to v1 after v2 published
  const tag = { syllabusVersionId: v1.id, unitId: 'u1' };
  check('v1 remains retrievable by id after supersede', (await db.getSyllabusVersion(tag.syllabusVersionId))?.id === v1.id);

  // removing a published version is blocked
  threw = false;
  try { await db.removeSyllabusVersion(v2.id); } catch (e) { threw = e.name === 'SyllabusImmutableError'; }
  check('cannot remove a published version', threw);

  // statuses enum
  check('statuses include draft/published/superseded',
    SYLLABUS_STATUSES.includes('draft') && SYLLABUS_STATUSES.includes('published') && SYLLABUS_STATUSES.includes('superseded'));

  await db.close();

  // --- migration from a v4-shaped DB is additive ---
  await freshDb();
  const { openVersionedDB } = await import('../src/db/migration-runner.js');
  const v4Stores = STORES.filter((s) => s.name !== 'syllabi' && s.name !== 'syllabusVersions');
  const legacy = await openVersionedDB({
    name: DB, version: 4, stores: v4Stores,
    migrations: [
      { to: 1, name: 'initial', upgrade() {} },
      { to: 2, name: 'templates', upgrade() {} },
      { to: 3, name: 'academic', upgrade() {} },
      { to: 4, name: 'multi-user', upgrade() {} },
    ],
  });
  await new Promise((res, rej) => {
    const tx = legacy.transaction(['institutions'], 'readwrite');
    tx.objectStore('institutions').put({ id: 'i-old', name: 'Old U' });
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
  });
  legacy.close();
  db = await new EvalBeeRecords().open();
  check('upgraded to v5', db.db.version === 5);
  check('legacy institution survives v4->v5', (await db.getInstitution('i-old'))?.name === 'Old U');
  check('syllabi store added', db.db.objectStoreNames.contains('syllabi'));
  await db.close();

  // --- backup/restore includes syllabus stores ---
  await freshDb();
  db = await openEvalBeeRecords();
  const bi = await db.putInstitution({ name: 'Backup U' });
  const bs = await db.putSyllabus({ institutionId: bi.id, subjectId: 'PH101', title: 'B' });
  const bv = await db.putSyllabusVersion({ syllabusId: bs.id, units: [] });
  await db.publishSyllabusVersion(bv.id);
  const backup = await exportBackup();
  const tables = backup.databases.EvalBeeRecords.tables;
  check('backup includes syllabi', Array.isArray(tables.syllabi) && tables.syllabi.length === 1);
  check('backup includes syllabusVersions', Array.isArray(tables.syllabusVersions) && tables.syllabusVersions.length === 1);
  const keyPaths = Object.fromEntries(db.def.stores.map((s) => [s.name, s.keyPath]));
  const problems = validateBackupTables(tables, { keyPaths });
  check('backup validates with syllabus references', problems.length === 0, JSON.stringify(problems));
  await db.close();

  await freshDb();
  const opened = await importBackup(backup);
  await opened.EvalBeeClone?.close?.();
  await opened.EvalBeeRecords?.close?.();
  const restored = await new EvalBeeRecords().open();
  check('syllabus restored', (await restored.getSyllabi())[0]?.title === 'B');
  check('syllabus version restored as published',
    (await restored.getSyllabusVersions())[0]?.status === 'published');
  await restored.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
