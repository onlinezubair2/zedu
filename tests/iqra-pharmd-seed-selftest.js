// Self-test for the Iqra University Pharm.D 3rd-semester cohort seeder.
//
// Proves: 76 real students across Sections A (36) and B (40), two classes, one
// institution, semester-3 enrolments, idempotent reconciliation, safe removal
// scoped to the cohort, the auto-seed tombstone, and protection of a roll that
// already belongs to another institution.
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { test, check, summaryAsync } from './_testkit.mjs';

import { openEvalBeeRecords } from '../src/db/evalbee-records.js';
import { openEvalBeeClone } from '../src/db/evalbee-clone.js';
import { seedDefaultCatalogue } from '../src/db/seed.js';
import {
  seedIqraPharmD, removeIqraPharmD, verifyIqraPharmD, getIqraPharmDStatus,
  ensureIqraPharmDSeeded, getIqraPharmDManifest,
  IQRA_MANIFEST_SETTING, IQRA_AUTO_SEED_SETTING,
} from '../src/services/iqra-pharmd-seed.js';
import {
  IQRA_INSTITUTION_ID, IQRA_CLASS_IDS, IQRA_CLASSES, IQRA_STUDENTS,
  IQRA_SEMESTER_3_SUBJECTS, IQRA_PROGRAMME,
} from '../src/data/iqra-pharmd/iqra-pharmd-cohort.js';

async function freshDb(name) {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

test('Iqra University Pharm.D Semester 3 cohort (sequential)', async () => {
  await freshDb('EvalBeeRecords');
  await freshDb('EvalBeeClone');
  const records = await openEvalBeeRecords();
  const store = await openEvalBeeClone();

  const catalogue = JSON.parse(readFileSync(
    new URL('../src/data/pharmd_courses_by_semester.json', import.meta.url),
    'utf8',
  ));
  await seedDefaultCatalogue(records, catalogue);

  // Pre-existing unrelated records must survive cohort removal.
  await records.putClass({ id: 'USER-CLASS', name: 'Existing User Class' });
  await records.putStudent({
    id: '999999', roll: '999999', name: 'Existing User Student', classId: 'USER-CLASS',
  });

  const first = await seedIqraPharmD({ records, store });
  check('cohort counts 76 students', first.counts.students === 76);
  check('cohort counts 36 in Section A', first.counts.sectionA === 36);
  check('cohort counts 40 in Section B', first.counts.sectionB === 40);
  check('cohort counts 2 classes', first.counts.classes === 2);
  check('cohort counts 608 enrolments', first.counts.enrolments === 608);
  check('no student conflicts', first.conflicts.length === 0);
  check('no missing subjects', first.missingSubjects.length === 0);

  const manifest = await getIqraPharmDManifest(store);
  check('manifest stored', manifest?.cohortId === 'iqra-pharmd-s3');
  check('manifest complete', manifest?.status === 'complete');
  check('manifest student ids', manifest?.ids.students.length === 76);
  check('manifest enrolment ids', manifest?.ids.enrolments.length === 608);
  check('auto-seed tombstone set', (await store.getSetting(IQRA_AUTO_SEED_SETTING)) === true);

  const institution = await records.getInstitution(IQRA_INSTITUTION_ID);
  check('institution is Iqra University', institution?.name === 'Iqra University');
  check('institution is real institutional data', institution?.provenance === 'institution_data');
  check('institution is not demo', !institution?.demo);
  check('institution is Islamabad', institution?.city === 'Islamabad');

  const classes = [];
  for (const klass of IQRA_CLASSES) classes.push(await records.getClass(klass.id));
  check('two cohort classes', classes.length === 2 && classes.every(Boolean));
  check('both classes are Semester 3', classes.every((c) => c.semester === 3));
  check('both classes are Pharm.D', classes.every((c) => c.programme === IQRA_PROGRAMME));
  check('sections are A and B', classes.map((c) => c.section).sort().join('') === 'AB');

  const sectionA = (await records.getStudentsByClass(IQRA_CLASS_IDS.A)).filter((s) => s.cohortId === 'iqra-pharmd-s3');
  const sectionB = (await records.getStudentsByClass(IQRA_CLASS_IDS.B)).filter((s) => s.cohortId === 'iqra-pharmd-s3');
  check('36 Section A students', sectionA.length === 36);
  check('40 Section B students', sectionB.length === 40);
  check('all rolls six digits', [...sectionA, ...sectionB].every((s) => /^\d{6}$/.test(s.roll)));
  check('all student ids unique', new Set([...sectionA, ...sectionB].map((s) => s.id)).size === 76);
  check('students are not demo', [...sectionA, ...sectionB].every((s) => !s.demo));
  check('students carry institutional emails', [...sectionA, ...sectionB].every((s) => /@iqra\.edu\.pk$/.test(s.email)));

  const knownA = await records.getStudent('148929');
  check('known Section A roll present', knownA?.name === 'FABASHIR ABDULLAH');
  check('email-numeric roll derived for short token', Boolean(await records.getStudent('043296')));
  const fallback = await records.getStudent('000036');
  check('fallback roll for no-numeric email', fallback?.name === 'MUHAMMAD ZUBAIR');
  const knownB = await records.getStudent('046362');
  check('Section B row without Sno included', knownB?.name === 'IQRA ZAHID');
  const dashLast = await records.getStudent('146130');
  check('lone dash last name normalised', dashLast?.name === 'Ummerehman' && dashLast.lastName === '');

  const enrolments = (await records.getEnrolments()).filter((e) => e.cohortId === 'iqra-pharmd-s3');
  check('608 enrolments', enrolments.length === 608);
  check('all enrolments enrolled', enrolments.every((e) => e.status === 'enrolled'));
  check('enrolments use Semester-3 subjects', enrolments.every((e) => IQRA_SEMESTER_3_SUBJECTS.includes(e.subjectId)));
  check('every student enrolled 8 times', [...sectionA, ...sectionB].every((s) => enrolments.filter((e) => e.studentId === s.id).length === 8));
  check('every enrolment links to a subject', (await Promise.all(enrolments.map((e) => records.getSubject(e.subjectId)))).every(Boolean));

  const verification = await verifyIqraPharmD({ records, store });
  check('verification all passed', verification.allPassed === true);
  check('verification 76 students', verification.counts.students === 76);
  check('verification 608 enrolments', verification.counts.enrolments === 608);

  const second = await seedIqraPharmD({ records, store });
  check('second seed is idempotent (76 students)', second.counts.students === 76);
  check('second seed keeps 608 enrolments', second.counts.enrolments === 608);
  check('second seed adds no duplicates', (await records.getStudents()).filter((s) => s.cohortId === 'iqra-pharmd-s3').length === 76);

  const skipAfterSeed = await ensureIqraPharmDSeeded({ records, store });
  check('auto-seed skipped after seed', skipAfterSeed.skipped === true);

  const removal = await removeIqraPharmD({ records, store });
  check('removal succeeded', removal.removed === true);
  check('removal counts 76 students', removal.counts.students === 76);
  check('removal counts 608 enrolments', removal.counts.enrolments === 608);
  check('removal counts 2 classes', removal.counts.classes === 2);
  check('cohort institution removed', !(await records.getInstitution(IQRA_INSTITUTION_ID)));
  check('unrelated class preserved', Boolean(await records.getClass('USER-CLASS')));
  check('unrelated student preserved', Boolean(await records.getStudent('999999')));
  check('manifest cleared', (await store.getSetting(IQRA_MANIFEST_SETTING)) === null);
  const statusAfterRemoval = await getIqraPharmDStatus({ records, store });
  check('status reports not loaded after removal', statusAfterRemoval.loaded === false);

  const skipAfterRemoval = await ensureIqraPharmDSeeded({ records, store });
  check('auto-seed respects deliberate removal', skipAfterRemoval.skipped === true);

  // A roll already owned by another institution must never be overwritten.
  await records.putStudent({
    id: '148929', roll: '148929', name: 'Foreign Student', classId: 'USER-CLASS',
    institutionId: 'OTHER-INSTITUTION',
  });
  const conflicted = await seedIqraPharmD({ records, store });
  check('one conflict reported', conflicted.conflicts.length === 1);
  check('conflicted roll not counted', conflicted.counts.students === 75);
  const foreign = await records.getStudent('148929');
  check('conflicted record preserved', foreign?.name === 'Foreign Student' && foreign.institutionId === 'OTHER-INSTITUTION');
  const conflictedRemoval = await removeIqraPharmD({ records, store });
  check('conflict-aware removal succeeded', conflictedRemoval.removed === true);
  check('conflicted foreign roll survives removal', (await records.getStudent('148929'))?.name === 'Foreign Student');

  await records.close();
  await store.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
