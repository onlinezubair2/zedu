// Idempotent registration of the real Iqra University Pharm.D 3rd-semester
// cohort (Sections A and B) supplied by the owner.
//
// This is NOT demonstration data. Records created here carry
// provenance `institution_data` and never the `demo` flag, so the Zedu
// demonstration remover cannot touch them. The cohort is reconciled by
// deterministic ids:
//   institution  IU-ISB
//   classes      IU-PHARMD-S3-A, IU-PHARMD-S3-B
//   students     the six-digit roll key
//   enrolments   IU-ENR-<roll>-<subjectId>
//
// The seeder is safe to re-run. It never overwrites a student that belongs to a
// different institution/cohort: such rows are reported as conflicts instead.

import {
  IQRA_COHORT_ID, IQRA_INSTITUTION_ID, IQRA_ACADEMIC_SESSION, IQRA_PROVENANCE,
  IQRA_SOURCE, IQRA_PROGRAMME, IQRA_SEMESTER, IQRA_CLASSES,
  IQRA_INSTITUTION, IQRA_SEMESTER_3_SUBJECTS, IQRA_STUDENTS, IQRA_STUDENT_IDS,
} from '../data/iqra-pharmd/iqra-pharmd-cohort.js';

export const IQRA_MANIFEST_SETTING = 'cohort:iqra-pharmd-s3:manifest';
export const IQRA_AUTO_SEED_SETTING = 'cohort:iqra-pharmd-s3:auto-seed-complete';

export function iqraEnrolmentId(roll, subjectId) {
  return `IU-ENR-${roll}-${subjectId}`;
}

async function readManifest(store) {
  return store ? store.getSetting(IQRA_MANIFEST_SETTING) : null;
}

function studentConflictsWithOtherOwner(existing) {
  if (!existing) return false;
  const sameCohort = existing.cohortId === IQRA_COHORT_ID;
  const sameInstitution = existing.institutionId === IQRA_INSTITUTION_ID;
  return !sameCohort && !sameInstitution;
}

/**
 * Seed or reconcile the Iqra University Pharm.D 3rd-semester cohort.
 * @param {{records: object, store?: object, onStage?: (stage: object) => void}} deps
 */
export async function seedIqraPharmD({ records, store, onStage } = {}) {
  if (!records) throw new Error('seedIqraPharmD requires the EvalBeeRecords database');
  const stages = [];
  const report = (name, detail) => {
    const stage = { stage: name, at: Date.now(), ...detail };
    stages.push(stage);
    if (typeof onStage === 'function') onStage(stage);
    return stage;
  };

  const previousManifest = await readManifest(store);

  const subjectRecords = await records.getSubjects();
  const presentSubjects = new Set((subjectRecords ?? []).map((subject) => subject.id));
  const subjectIds = IQRA_SEMESTER_3_SUBJECTS.filter((id) => presentSubjects.has(id));
  const missingSubjects = IQRA_SEMESTER_3_SUBJECTS.filter((id) => !presentSubjects.has(id));

  await records.putInstitution({ ...IQRA_INSTITUTION });
  await report('institution', { id: IQRA_INSTITUTION_ID, name: IQRA_INSTITUTION.name });

  for (const klass of IQRA_CLASSES) {
    await records.putClass({ ...klass });
  }
  await report('classes', { count: IQRA_CLASSES.length });

  const conflicts = [];
  const studentIds = [];
  for (const student of IQRA_STUDENTS) {
    const existing = await records.getStudent(student.id);
    if (studentConflictsWithOtherOwner(existing)) {
      conflicts.push({ id: student.id, existingClassId: existing.classId ?? null });
      continue;
    }
    await records.putStudent({ ...student });
    studentIds.push(student.id);
  }
  await report('students', {
    count: studentIds.length,
    sectionA: IQRA_STUDENTS.filter((s) => s.section === 'A' && studentIds.includes(s.id)).length,
    sectionB: IQRA_STUDENTS.filter((s) => s.section === 'B' && studentIds.includes(s.id)).length,
    conflicts: conflicts.length,
  });

  const enrolmentRows = [];
  for (const studentId of studentIds) {
    for (const subjectId of subjectIds) {
      enrolmentRows.push({
        id: iqraEnrolmentId(studentId, subjectId),
        studentId,
        subjectId,
        classId: IQRA_STUDENTS.find((s) => s.id === studentId)?.classId ?? null,
        institutionId: IQRA_INSTITUTION_ID,
        cohortId: IQRA_COHORT_ID,
        academicYear: IQRA_ACADEMIC_SESSION,
        status: 'enrolled',
        enrolledAt: Date.now(),
        provenance: IQRA_PROVENANCE,
        source: IQRA_SOURCE,
      });
    }
  }
  if (typeof records.putEnrolments === 'function') {
    await records.putEnrolments(enrolmentRows);
  } else {
    for (const row of enrolmentRows) await records.putEnrolment(row);
  }
  await report('enrolments', {
    count: enrolmentRows.length,
    subjects: subjectIds.length,
    missingSubjects,
  });

  const manifest = {
    manifestId: 'iqra-pharmd-s3',
    cohortId: IQRA_COHORT_ID,
    institutionId: IQRA_INSTITUTION_ID,
    programme: IQRA_PROGRAMME,
    semester: IQRA_SEMESTER,
    academicSession: IQRA_ACADEMIC_SESSION,
    version: 1,
    seededAt: previousManifest?.seededAt ?? Date.now(),
    updatedAt: Date.now(),
    status: 'complete',
    stages,
    ids: {
      institution: [IQRA_INSTITUTION_ID],
      classes: IQRA_CLASSES.map((klass) => klass.id),
      students: studentIds,
      enrolments: enrolmentRows.map((row) => row.id),
    },
    counts: {
      institution: 1,
      classes: IQRA_CLASSES.length,
      students: studentIds.length,
      sectionA: IQRA_STUDENTS.filter((s) => s.section === 'A' && studentIds.includes(s.id)).length,
      sectionB: IQRA_STUDENTS.filter((s) => s.section === 'B' && studentIds.includes(s.id)).length,
      enrolments: enrolmentRows.length,
    },
    missingSubjects,
    conflicts,
    provenance: {
      records: 'Institutional class lists supplied by the owner (real students)',
      rolls: 'Derived from the numeric token in each institutional email address',
      source: IQRA_SOURCE,
    },
  };

  if (store) {
    await store.setSetting(IQRA_MANIFEST_SETTING, manifest);
    // Retry automatically on a later start if the Semester-3 subjects were not
    // available yet; conflicts are stable, so mark them as handled.
    if (missingSubjects.length === 0) {
      await store.setSetting(IQRA_AUTO_SEED_SETTING, true);
    }
  }

  if (typeof onStage === 'function') {
    onStage({ stage: 'manifest', at: Date.now(), manifestId: manifest.manifestId });
  }

  return {
    manifestId: manifest.manifestId,
    stages,
    counts: manifest.counts,
    conflicts,
    missingSubjects,
    manifest,
  };
}

async function deleteIds(records, storeName, ids) {
  let deleted = 0;
  for (const id of ids ?? []) {
    await records.delete(storeName, id);
    deleted += 1;
  }
  return deleted;
}

/**
 * Remove only the Iqra cohort records named in its manifest. Unrelated students,
 * classes and institutions are always preserved.
 * @param {{records: object, store?: object}} deps
 */
export async function removeIqraPharmD({ records, store } = {}) {
  if (!records) throw new Error('removeIqraPharmD requires the EvalBeeRecords database');
  const manifest = await readManifest(store);
  if (!manifest) return { removed: false, reason: 'no-cohort-manifest', counts: {} };

  const ids = manifest.ids ?? {};
  const counts = {
    enrolments: await deleteIds(records, 'enrolments', ids.enrolments),
    students: await deleteIds(records, 'students', ids.students),
    classes: await deleteIds(records, 'classes', ids.classes),
    institution: await deleteIds(records, 'institutions', ids.institution),
  };

  if (store) {
    await store.setSetting(IQRA_MANIFEST_SETTING, null);
    // A deliberate removal must not silently re-seed on the next app start.
    await store.setSetting(IQRA_AUTO_SEED_SETTING, true);
  }

  return { removed: true, manifestId: manifest.manifestId, counts };
}

/**
 * Seed automatically once, if the owner has not already loaded or removed it.
 * The settings tombstone makes the operation "safe": removal is respected.
 */
export async function ensureIqraPharmDSeeded({ records, store } = {}) {
  if (!records) return { skipped: true, reason: 'no-records-database' };
  if (store) {
    const alreadyHandled = await store.getSetting(IQRA_AUTO_SEED_SETTING);
    if (alreadyHandled) return { skipped: true, reason: 'already-auto-seeded' };
  }
  const result = await seedIqraPharmD({ records, store });
  return { skipped: false, ...result };
}

export async function getIqraPharmDManifest(store) {
  return readManifest(store);
}

export async function getIqraPharmDStatus({ records, store } = {}) {
  if (!records) return { loaded: false, counts: {}, manifest: null };
  const manifest = await readManifest(store);
  const institution = await records.getInstitution(IQRA_INSTITUTION_ID);
  const students = (await records.getStudents()).filter((s) => s.cohortId === IQRA_COHORT_ID);
  const enrolments = (await records.getEnrolments()).filter((e) => e.cohortId === IQRA_COHORT_ID);
  const classes = [];
  for (const klass of IQRA_CLASSES) {
    const record = await records.getClass(klass.id);
    if (record) classes.push(record);
  }
  return {
    loaded: Boolean(institution || students.length > 0),
    manifest,
    counts: {
      institution: institution ? 1 : 0,
      classes: classes.length,
      students: students.length,
      sectionA: students.filter((s) => s.section === 'A').length,
      sectionB: students.filter((s) => s.section === 'B').length,
      enrolments: enrolments.length,
    },
  };
}

/**
 * Compare the live database with the expected cohort. Counts come from the
 * database; the expected values come from the supplied data module.
 */
export async function verifyIqraPharmD({ records, store } = {}) {
  if (!records) throw new Error('verifyIqraPharmD requires the EvalBeeRecords database');
  const manifest = await readManifest(store);
  const institution = await records.getInstitution(IQRA_INSTITUTION_ID);
  const students = (await records.getStudents()).filter((s) => s.cohortId === IQRA_COHORT_ID);
  const enrolments = (await records.getEnrolments()).filter((e) => e.cohortId === IQRA_COHORT_ID);
  const classes = [];
  for (const klass of IQRA_CLASSES) {
    const record = await records.getClass(klass.id);
    if (record) classes.push(record);
  }

  const expectedEnrolments = IQRA_STUDENT_IDS.length * IQRA_SEMESTER_3_SUBJECTS.length;
  const subjectIds = await records.getSubjects();
  const presentSubjects = new Set(subjectIds.map((s) => s.id));
  const missingSubjects = IQRA_SEMESTER_3_SUBJECTS.filter((id) => !presentSubjects.has(id));

  const checks = [
    { key: 'institution', label: 'Iqra University institution', expected: 1, actual: institution ? 1 : 0 },
    { key: 'classes', label: 'Pharm.D Semester 3 classes', expected: IQRA_CLASSES.length, actual: classes.length },
    { key: 'students', label: 'Total students', expected: IQRA_STUDENTS.length, actual: students.length },
    { key: 'sectionA', label: 'Section A students', expected: IQRA_STUDENTS.filter((s) => s.section === 'A').length, actual: students.filter((s) => s.section === 'A').length },
    { key: 'sectionB', label: 'Section B students', expected: IQRA_STUDENTS.filter((s) => s.section === 'B').length, actual: students.filter((s) => s.section === 'B').length },
    { key: 'enrolments', label: 'Semester-3 enrolments', expected: expectedEnrolments, actual: enrolments.length },
    { key: 'subjects', label: 'Semester-3 subjects present', expected: IQRA_SEMESTER_3_SUBJECTS.length, actual: IQRA_SEMESTER_3_SUBJECTS.length - missingSubjects.length },
    {
      key: 'class-links',
      label: 'Every student linked to a cohort class',
      expected: students.length,
      actual: students.filter((s) => classes.some((c) => c.id === s.classId)).length,
    },
    {
      key: 'unique-rolls',
      label: 'Unique six-digit rolls',
      expected: students.length,
      actual: new Set(students.map((s) => s.id)).size,
    },
    {
      key: 'enrolment-links',
      label: 'Every enrolment references a cohort student and subject',
      expected: enrolments.length,
      actual: enrolments.filter((e) => students.some((s) => s.id === e.studentId) && presentSubjects.has(e.subjectId)).length,
    },
  ].map((check) => ({ ...check, passed: check.actual === check.expected }));

  const allPassed = checks.every((check) => check.passed);
  return {
    loaded: Boolean(manifest || institution),
    manifest,
    checks,
    counts: Object.fromEntries(checks.map((check) => [check.key, check.actual])),
    allPassed,
    missingSubjects,
  };
}
