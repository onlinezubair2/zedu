// Self-test for Rev4 I0.1: multi-user + institution schema (EvalBeeRecords v3 ->
// v4). Proves the migration is additive, existing records survive, new stores
// exist, teachingAssignments gains the new indexes and canonical fields, the
// legacy teacher-primary maps to a user, and backup/restore covers new stores.
//
// Shared DB name => run sequentially inside one async test (self-test kit runs
// async tests concurrently).
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';

const { openVersionedDB } = await import('../src/db/migration-runner.js');
const {
  EvalBeeRecords, openEvalBeeRecords, STORES, ROLES, USER_STATUSES, MEMBERSHIP_STATUSES,
  LEGACY_PRIMARY_USER_ID,
} = await import('../src/db/evalbee-records.js');
const { exportBackup, importBackup, validateBackupTables } = await import('../src/db/backup.js');

const DB = 'EvalBeeRecords';

async function freshDb() {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

// Build a legacy v3 database (pre-v4 stores/indexes) with representative rows.
async function createLegacyV3() {
  const v3Stores = STORES
    .filter((s) => s.name !== 'users' && s.name !== 'institutionMemberships')
    .map((s) => {
      if (s.name !== 'teachingAssignments') return s;
      // Legacy v3 index set (no byUser/bySubject/byClass).
      return {
        ...s,
        indexes: s.indexes.filter((i) => ['byInstitution', 'byTeacher'].includes(i.name)),
      };
    });
  const v3 = {
    name: DB,
    version: 3,
    stores: v3Stores,
    migrations: [
      { to: 1, name: 'initial', upgrade() {} },
      { to: 2, name: 'add-templates-store', upgrade() {} },
      { to: 3, name: 'add-teacher-academic-stores', upgrade() {} },
    ],
  };
  const db = await openVersionedDB(v3);
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['teacher', 'institutions', 'teachingAssignments', 'subjects'], 'readwrite');
    tx.objectStore('teacher').put({
      id: 'teacher-primary', name: 'Legacy Teacher', displayName: 'Legacy Teacher',
      email: 'legacy@example.edu', createdAt: 1000,
    });
    tx.objectStore('subjects').put({ id: 'PH101', code: 'PH101', name: 'Pharmaceutics', semesterNumber: 1 });
    tx.objectStore('institutions').put({ id: 'inst-legacy', name: 'Legacy U', normalizedName: 'legacy u', schemaVersion: 3 });
    tx.objectStore('teachingAssignments').put({
      id: 'assign-legacy', institutionId: 'inst-legacy', teacherId: 'teacher-primary',
      label: 'Legacy Assignment', active: true, schemaVersion: 3,
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

test('Rev4 I0.1 multi-user + institution schema (sequential)', async () => {
  // --- v3 -> v4 migration is additive ---
  await freshDb();
  await createLegacyV3();
  // openEvalBeeRecords() runs the open-path migration (legacy primary user).
  let records = await openEvalBeeRecords();
  check('db upgraded to v6', records.db.version === 6);
  check('users store exists', records.db.objectStoreNames.contains('users'));
  check('institutionMemberships store exists', records.db.objectStoreNames.contains('institutionMemberships'));

  // existing records survive
  check('legacy teacher preserved', (await records.getTeacher())?.name === 'Legacy Teacher');
  check('legacy subject preserved', (await records.getSubject('PH101'))?.name === 'Pharmaceutics');
  check('legacy institution preserved', (await records.getInstitution('inst-legacy'))?.name === 'Legacy U');
  const legacyAssign = await records.getTeachingAssignment('assign-legacy');
  check('legacy assignment preserved', legacyAssign?.label === 'Legacy Assignment');
  check('legacy teacherId still readable', legacyAssign?.teacherId === 'teacher-primary');

  // teachingAssignments gained the v4 indexes
  const tx = records.db.transaction(['teachingAssignments'], 'readonly');
  const idxNames = tx.objectStore('teachingAssignments').indexNames;
  check('byUser index added', idxNames.contains('byUser'));
  check('bySubject index added', idxNames.contains('bySubject'));
  check('byClass index added', idxNames.contains('byClass'));
  check('byTeacher index retained', idxNames.contains('byTeacher'));

  // teacher-primary mapped to a user (legacy compatibility)
  const legacyUser = await records.getUser(LEGACY_PRIMARY_USER_ID);
  check('teacher-primary maps to user', legacyUser && legacyUser.id === 'teacher-primary');
  check('legacy user flagged', legacyUser?.legacyTeacher === true);
  check('legacy user active', legacyUser?.status === 'active');
  await records.close();

  // --- user CRUD ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  const u = await records.putUser({ email: 'ada@example.edu', displayName: 'Dr Ada' });
  check('user has id', typeof u.id === 'string' && u.id.startsWith('user-'));
  check('user default active', u.status === 'active');
  check('user email trimmed', u.email === 'ada@example.edu');
  check('user schemaVersion 4', u.schemaVersion === 4);
  const u2 = await records.putUser({ ...u, displayName: 'Dr Ada Lovelace', status: 'invited' });
  check('user id stable', u2.id === u.id);
  check('user display updated', u2.displayName === 'Dr Ada Lovelace');
  check('user status updated', u2.status === 'invited');
  check('user createdAt preserved', u2.createdAt === u.createdAt);
  check('one user', (await records.getUsers()).length === 1);
  check('getUser', (await records.getUser(u.id))?.displayName === 'Dr Ada Lovelace');
  await records.removeUser(u.id);
  check('user removed', (await records.getUser(u.id)) === undefined);
  await records.close();

  // --- membership CRUD + role/status validation + indexes ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  const inst = await records.putInstitution({ name: 'Zedu U' });
  const teacher = await records.putUser({ email: 't@edu', displayName: 'Teacher' });
  const hod = await records.putUser({ email: 'h@edu', displayName: 'HOD' });
  const m1 = await records.putInstitutionMembership({ institutionId: inst.id, userId: teacher.id, role: 'teacher' });
  check('membership id', typeof m1.id === 'string' && m1.id.startsWith('member-'));
  check('membership default active', m1.status === 'active');
  check('membership schemaVersion 4', m1.schemaVersion === 4);
  const m2 = await records.putInstitutionMembership({ institutionId: inst.id, userId: hod.id, role: 'hod' });
  check('two memberships', (await records.getInstitutionMemberships()).length === 2);
  check('byInstitution index', (await records.getMembershipsByInstitution(inst.id)).length === 2);
  check('byUser index', (await records.getMembershipsByUser(teacher.id)).length === 1);
  check('byRole index (hod)', (await records.getMembershipsByRole('hod')).length === 1);
  const pair = await records.getMembershipForUserInInstitution(inst.id, teacher.id);
  check('byInstitutionUser compound index', pair?.id === m1.id);

  // invalid role/status fall back to safe defaults
  const mBad = await records.putInstitutionMembership({
    institutionId: inst.id, userId: teacher.id, id: 'm-bad', role: 'godmode', status: 'whatever',
  });
  check('invalid role -> default teacher', mBad.role === 'teacher');
  check('invalid status -> default active', mBad.status === 'active');

  // required-reference validation
  let threw = false;
  try { await records.putInstitutionMembership({ userId: teacher.id }); } catch { threw = true; }
  check('rejects membership without institutionId', threw);
  threw = false;
  try { await records.putInstitutionMembership({ institutionId: inst.id }); } catch { threw = true; }
  check('rejects membership without userId', threw);

  // a user may belong to more than one institution (m1 + m-bad already exist)
  const inst2 = await records.putInstitution({ name: 'Second U' });
  const beforeMulti = (await records.getMembershipsByUser(teacher.id)).length;
  await records.putInstitutionMembership({ institutionId: inst2.id, userId: teacher.id, role: 'teacher' });
  const afterMulti = await records.getMembershipsByUser(teacher.id);
  check('multi-institution membership allowed', afterMulti.length === beforeMulti + 1);
  check('membership spans two institutions',
    new Set(afterMulti.map((m) => m.institutionId)).size === 2);
  await records.close();

  // --- canonical teachingAssignments fields + new index accessors ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  const inst3 = await records.putInstitution({ name: 'Assign U' });
  const usr = await records.putUser({ email: 'a@edu', displayName: 'Assigner' });
  const asg = await records.putTeachingAssignment({
    institutionId: inst3.id, userId: usr.id, subjectId: 'PH101', classId: 'class-1',
    label: 'Pharm / Pharma', assignedByUserId: usr.id,
    effectiveFrom: '2026-01-01', effectiveTo: '2026-06-30',
  });
  check('assignment userId', asg.userId === usr.id);
  check('assignment subjectId', asg.subjectId === 'PH101');
  check('assignment classId', asg.classId === 'class-1');
  check('assignment assignedByUserId', asg.assignedByUserId === usr.id);
  check('assignment effectiveFrom', asg.effectiveFrom === '2026-01-01');
  check('assignment schemaVersion 4', asg.schemaVersion === 4);
  check('byUser accessor', (await records.getAssignmentsByUser(usr.id)).length === 1);
  check('bySubject accessor', (await records.getAssignmentsBySubject('PH101')).length === 1);
  check('byClass accessor', (await records.getAssignmentsByClass('class-1')).length === 1);
  // userId defaults to legacy teacherId when not supplied
  const asg2 = await records.putTeachingAssignment({ institutionId: inst3.id, label: 'no user' });
  check('userId defaults to teacherId', asg2.userId === asg2.teacherId);
  await records.close();

  // --- exported enums ---
  check('ROLES includes teacher/hod/principal',
    ROLES.includes('teacher') && ROLES.includes('hod') && ROLES.includes('principal'));
  check('USER_STATUSES', USER_STATUSES.includes('active') && USER_STATUSES.includes('suspended'));
  check('MEMBERSHIP_STATUSES', MEMBERSHIP_STATUSES.includes('invited'));

  // --- backup/restore round-trip includes the new stores ---
  await freshDb();
  records = await new EvalBeeRecords().open();
  await records.putTeacher({ id: 'teacher-primary', name: 'Backup Teacher' });
  const bi = await records.putInstitution({ name: 'Backup U' });
  const bu = await records.putUser({ email: 'b@edu', displayName: 'Backup User' });
  await records.putInstitutionMembership({ institutionId: bi.id, userId: bu.id, role: 'principal' });
  await records.putTeachingAssignment({ institutionId: bi.id, userId: bu.id, subjectId: 'PH101' });
  const backup = await exportBackup();
  const tables = backup.databases.EvalBeeRecords.tables;
  // users includes the backup user plus the auto-migrated legacy teacher-primary.
  check('backup includes users',
    Array.isArray(tables.users) && tables.users.some((x) => x.email === 'b@edu'));
  check('backup includes memberships',
    Array.isArray(tables.institutionMemberships) && tables.institutionMemberships.length === 1);
  const keyPaths = Object.fromEntries(
    records.def.stores.map((s) => [s.name, Array.isArray(s.keyPath) ? s.keyPath[0] : s.keyPath]),
  );
  const problems = validateBackupTables(tables, { keyPaths });
  check('backup validates (no dangling refs)', problems.length === 0, JSON.stringify(problems));
  await records.close();

  await freshDb();
  const opened = await importBackup(backup);
  // importBackup opens and returns live connections; close them so the process
  // can exit, then reopen fresh for assertions.
  await opened.EvalBeeClone?.close?.();
  await opened.EvalBeeRecords?.close?.();
  const restored = await new EvalBeeRecords().open();
  check('user restored', (await restored.getUsers()).some((x) => x.email === 'b@edu'));
  check('membership restored', (await restored.getInstitutionMemberships())[0]?.role === 'principal');
  check('assignment restored with userId',
    (await restored.getTeachingAssignments()).some((a) => a.subjectId === 'PH101'));
  await restored.close();

  // --- dangling membership reference is rejected ---
  const badTables = {
    institutions: [{ id: 'inst-x', name: 'X' }],
    users: [{ id: 'user-x', email: 'x@edu' }],
    institutionMemberships: [{ id: 'm-x', institutionId: 'inst-x', userId: 'ghost' }],
  };
  const badProblems = validateBackupTables(badTables, { keyPaths: { users: 'id', institutions: 'id', institutionMemberships: 'id' } });
  check('dangling membership userId rejected', badProblems.some((p) => p.store === 'institutionMemberships'));
});

await summaryAsync();
process.exit(process.exitCode || 0);
