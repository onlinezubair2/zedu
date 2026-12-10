// Self-test for the Zedu School and College demonstration dataset.
//
// Proves: idempotent seeding, exactly 15 students per class, valid academic
// relationships, published immutable syllabi, valid examination keys, and that
// the original 50-MCQ worked examination is reconciled 15/15 students and
// 750/750 responses against the supplied ground truth. Removal is scoped to the
// demo manifest and preserves unrelated records.
import 'fake-indexeddb/auto';
import { test, check, summaryAsync } from './_testkit.mjs';
import fs from 'node:fs';

import { openEvalBeeRecords } from '../src/db/evalbee-records.js';
import { openEvalBeeClone } from '../src/db/evalbee-clone.js';
import {
  seedDemoSchool, removeDemoSchool, getDemoStatus, verifyDemoSchool, getDemoManifest, DEMO_MANIFEST_SETTING, ORIGINAL_EXAM_ID,
} from '../src/services/demo-school-seed.js';
import {
  DEMO_MANIFEST_ID, INSTITUTION, STAFF, CLASSES, SUBJECTS, CURRICULUM,
} from '../src/data/demo-school/demo-school-data.js';
import workedSource from '../src/data/demo-school/worked-exam-source.js';
import verifiedReads from '../src/data/demo-school/worked-exam-verified-reads.js';

async function freshDb(name) {
  await new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

function selectedFromReads(reads) {
  const best = new Map();
  for (const read of reads || []) {
    const q = Number(read.questionId);
    if (!Number.isInteger(q)) continue;
    const ratio = Number(read.fillRatio ?? 0);
    if (!best.has(q) || ratio > best.get(q).ratio) best.set(q, { ratio, option: read.option });
  }
  const out = {};
  for (const [q, value] of best) if (value.ratio >= 0.5) out[q] = value.option;
  return out;
}

test('Zedu demonstration dataset (sequential)', async () => {
  await freshDb('EvalBeeRecords');
  await freshDb('EvalBeeClone');
  const records = await openEvalBeeRecords();
  const store = await openEvalBeeClone();

  // A pre-existing user record that must survive demo removal.
  await records.putStudent({
    id: '999999', roll: '999999', name: 'Existing User Student', classId: 'USER-CLASS',
  });
  await records.putClass({ id: 'USER-CLASS', name: 'Existing User Class' });
  await store.createExam({ id: 'USER-EXAM', name: 'Existing User Exam', classId: 'USER-CLASS', maxMarks: 10 });

  const first = await seedDemoSchool({ records, store });
  check('manifest id', first.manifestId === DEMO_MANIFEST_ID);
  check('30 total students', first.counts.students === 30);
  const manifest = await getDemoManifest(store);
  check('seed manifest complete', manifest.status === 'complete');
  check('seed stages recorded', Array.isArray(manifest.completedStages) && manifest.completedStages.length >= 10);
  const verification = await verifyDemoSchool({ records, store });
  check('verification all passed', verification.allPassed === true);
  check('verification original fixture available', verification.originalAvailable === true);
  check('verification counts 30 students', verification.counts.students === 30);

  // --- institution + staff + relationships ---
  const institutions = await records.getInstitutions();
  check('exactly one institution', institutions.length === 1);
  check('institution name', institutions[0].name === INSTITUTION.name);
  check('institution unverified', institutions[0].verificationStatus === 'unverified');
  check('institution provenance', institutions[0].provenance === 'demonstration_data');
  check('logo path recorded', institutions[0].logo === '/assets/zedu-school-monogram.svg');
  check('logo asset exists', fs.existsSync('public/assets/zedu-school-monogram.svg'));

  const users = await records.getUsers();
  check('ten demo users', users.filter((u) => u.demo).length === 10);
  const memberships = await records.getInstitutionMemberships();
  check('ten memberships', memberships.length === 10);
  const roles = new Set(memberships.map((m) => m.role));
  check('principal role exists', roles.has('principal'));
  check('hod role exists', roles.has('hod'));
  check('teacher role exists', roles.has('teacher'));
  for (const m of memberships) {
    check(`membership user exists ${m.id}`, Boolean(await records.getUser(m.userId)));
    check(`membership institution exists ${m.id}`, Boolean(await records.getInstitution(m.institutionId)));
  }
  const assignments = await records.getTeachingAssignments();
  check('22 teaching assignments', assignments.length === 22);
  for (const a of assignments) {
    check(`assignment institution ${a.id}`, Boolean(await records.getInstitution(a.institutionId)));
    check(`assignment user ${a.id}`, Boolean(await records.getUser(a.userId)));
    if (a.classId) check(`assignment class ${a.id}`, Boolean(await records.getClass(a.classId)));
    if (a.subjectId) check(`assignment subject ${a.id}`, Boolean(await records.getSubject(a.subjectId)));
  }
  check('legacy teacher primary populated', (await records.getTeacher('teacher-primary')).displayName === 'Dr. Hamid Khan');

  // --- classes, students, enrolments ---
  const classes = (await records.getClasses()).filter((c) => c.demo);
  check('two demo classes', classes.length === 2);
  const g9 = (await records.getStudentsByClass('ZSC-09-A')).filter((s) => s.demo);
  const g10 = (await records.getStudentsByClass('ZSC-10-A')).filter((s) => s.demo);
  check('15 Grade 9 students', g9.length === 15);
  check('15 Grade 10 students', g10.length === 15);
  check('all students have class', [...g9, ...g10].every((s) => s.classId));
  check('no duplicate student ids', new Set([...g9, ...g10].map((s) => s.id)).size === 30);
  check('no duplicate rolls', new Set([...g9, ...g10].map((s) => s.roll)).size === 30);
  check('original rolls preserved', g9.some((s) => s.roll === '92361') && g9.some((s) => s.roll === '07395'));
  check('canonical id for five-digit roll', (await records.getStudent('092361'))?.roll === '92361');
  const enrolments = (await records.getEnrolments()).filter((e) => e.demo);
  check('30 demo enrolments', enrolments.length === 30);
  check('all enrolments active', enrolments.every((e) => e.status === 'enrolled'));
  for (const e of enrolments) {
    check(`enrolment student ${e.id}`, Boolean(await records.getStudent(e.studentId)));
    check(`enrolment subject ${e.id}`, Boolean(await records.getSubject(e.subjectId)));
  }

  // --- subjects + syllabi ---
  const subjects = (await records.getSubjects()).filter((s) => s.demo);
  check('ten demo subjects', subjects.length === 10);
  check('subject ids stable', SUBJECTS.every((s) => subjects.some((r) => r.id === s.id)));
  const syllabi = (await records.getSyllabi()).filter((s) => s.demo);
  check('20 class-specific syllabi', syllabi.length === 20);
  const versions = (await records.getSyllabusVersions()).filter((v) => v.demo);
  check('20 syllabus versions', versions.length === 20);
  check('all versions published', versions.every((v) => v.status === 'published'));
  check('every syllabus has units', syllabi.every((s) => {
    const v = versions.find((x) => x.syllabusId === s.id);
    return v && Array.isArray(v.units) && v.units.length >= 5;
  }));
  check('grade-specific content differs', (() => {
    const s9 = syllabi.find((s) => s.classId === 'ZSC-09-A' && s.subjectId === 'ZSC-SSC-MATH');
    const s10 = syllabi.find((s) => s.classId === 'ZSC-10-A' && s.subjectId === 'ZSC-SSC-MATH');
    const v9 = versions.find((v) => v.syllabusId === s9.id);
    const v10 = versions.find((v) => v.syllabusId === s10.id);
    return v9.units[0].title !== v10.units[0].title;
  })());
  let immutable = false;
  try {
    const published = versions[0];
    await records.putSyllabusVersion({ ...published, units: [] });
  } catch (err) {
    immutable = err.name === 'SyllabusImmutableError';
  }
  check('published syllabus cannot be edited in place', immutable);

  // --- examinations + answer keys ---
  const exams = (await store.getAllExams()).filter((e) => e.demo);
  check('eight demo examinations', exams.length === 8);
  check('original exam present', exams.some((e) => e.id === ORIGINAL_EXAM_ID));
  for (const exam of exams) {
    check(`exam class ${exam.id}`, Boolean(await records.getClass(exam.classId)));
    check(`exam key ${exam.id}`, (await store.getKeySetsByExam(exam.id)).length === 1);
  }
  for (const exam of exams) {
    const [key] = await store.getKeySetsByExam(exam.id);
    const expectedCount = exam.id === ORIGINAL_EXAM_ID ? 50 : exam.totalQuestions;
    check(`key count ${exam.id}`, key.questions.length === expectedCount);
    check(`key ids unique ${exam.id}`, new Set(key.questions.map((q) => q.id)).size === expectedCount);
    check(`key answers valid ${exam.id}`, key.questions.every((q) => /^[ABCD]$/.test(String(q.answer))));
    check(`key set/test id ${exam.id}`, key.set === '01' && key.testId === exam.expectedTestId);
  }
  const originalKey = await store.getKeySet(`ZSC-KEY-${ORIGINAL_EXAM_ID}`);
  check('original key matches source exactly', originalKey.questions.every((q, i) => (
    q.id === workedSource.key[i].questionNumber && q.answer === workedSource.key[i].answer
  )));
  const quickKey = await store.getKeySet('ZSC-KEY-QUICK-ORIG-50');
  check('original key available in Quick Scan library', quickKey?.examId === '__quick_scan_library__' && quickKey.questions.length === 50);

  // --- question bank ---
  const questions = (await store.getQuestions()).filter((q) => q.demo);
  check('sample question bank populated', questions.length > 0);
  check('questions linked to demo exams', questions.every((q) => exams.some((e) => e.id === q.examId)));
  check('questions tagged to syllabus versions', questions.every((q) => Boolean(q.syllabusVersionId)));

  // --- original worked-exam reconciliation ---
  const originalResults = await store.getAllResults(ORIGINAL_EXAM_ID);
  check('15 original results', originalResults.length === 15);
  check('no duplicate original rolls', new Set(originalResults.map((r) => r.rollNumber)).size === 15);
  let compared = 0;
  let mismatches = 0;
  for (const expected of workedSource.students) {
    const result = originalResults.find((r) => r.rollNumber === expected.roll);
    check(`result exists ${expected.roll}`, Boolean(result));
    if (!result) continue;
    check(`result name ${expected.roll}`, result.studentName === expected.name);
    check(`result student id ${expected.roll}`, result.studentId === String(expected.roll).padStart(6, '0'));
    check(`result marks ${expected.roll}`, result.totalScore === expected.marks);
    check(`result percentage ${expected.roll}`, result.percentage === expected.percentage);
    check(`result grade ${expected.roll}`, result.grade === expected.grade);
    check(`result rank ${expected.roll}`, result.rank === expected.rank);
    const full = await store.getResult(result.id);
    const answers = selectedFromReads(full.reads);
    for (let q = 1; q <= 50; q += 1) {
      compared += 1;
      if ((answers[q] ?? null) !== (expected.answers[q] ?? null)) mismatches += 1;
    }
  }
  check('750 responses compared', compared === 750);
  check('100% answer agreement with ground truth', mismatches === 0);
  check('original 15/15 accounted for', originalResults.length === 15);

  // --- demo synthetic results are clearly separated ---
  const demoExam = exams.find((e) => e.id === 'ZSC-10-MTH-01');
  const demoResults = await store.getAllResults(demoExam.id);
  check('demo exam has 15 results', demoResults.length === 15);
  check('demo results marked synthetic', demoResults.every((r) => r.metadata?.source === 'demo-synthetic'));
  check('original results marked source', originalResults.every((r) => r.metadata?.source === 'original-worked-exam-scan'));

  // --- idempotency ---
  const before = await getDemoStatus({ records, store });
  const second = await seedDemoSchool({ records, store });
  const after = await getDemoStatus({ records, store });
  check('re-seed counts stable', JSON.stringify(before.counts) === JSON.stringify(after.counts));
  check('re-seed reports same students', second.counts.students === 30);
  check('one institution after re-seed', (await records.getInstitutions()).length === 1);
  check('one demo class set after re-seed', (await records.getClasses()).filter((c) => c.demo).length === 2);
  check('no duplicate results after re-seed', (await store.getAllResults(ORIGINAL_EXAM_ID)).length === 15);

  // --- edited-record conflict policy ---
  const editedClass = await records.getClass('ZSC-09-A');
  await records.putClass({ ...editedClass, name: 'Edited demonstration class' });
  const blocked = await removeDemoSchool({ records, store });
  check('edited demo records block silent removal', blocked.removed === false && blocked.reason === 'edited-demo-records');
  check('conflict list names the edited record', blocked.conflicts.some((c) => c.store === 'classes' && c.id === 'ZSC-09-A'));
  check('blocked removal preserves data', (await records.getClasses()).filter((c) => c.demo).length === 2);

  // --- scoped removal (force after explicit confirmation) ---
  const removal = await removeDemoSchool({ records, store, force: true });
  check('removal succeeded', removal.removed === true);
  check('manifest cleared', (await store.getSetting(DEMO_MANIFEST_SETTING)) === null);
  check('demo institution removed', (await records.getInstitutions()).filter((x) => x.demo).length === 0);
  check('demo students removed', (await records.getStudents()).filter((x) => x.demo).length === 0);
  check('demo exams removed', (await store.getAllExams()).filter((x) => x.demo).length === 0);
  check('unrelated student preserved', Boolean(await records.getStudent('999999')));
  check('unrelated class preserved', Boolean(await records.getClass('USER-CLASS')));
  check('unrelated exam preserved', (await store.getAllExams()).some((x) => x.id === 'USER-EXAM'));
  check('demo-populated legacy teacher row removed when none pre-existed', !(await records.getTeacher('teacher-primary')));
  check('demo-populated legacy user removed when none pre-existed', !(await records.getUser('teacher-primary')));

  // --- removal restores pre-existing legacy rows ---
  await records.putTeacher({ id: 'teacher-primary', name: 'Existing Teacher', displayName: 'Existing Teacher', role: 'teacher' });
  await records.putUser({ id: 'teacher-primary', displayName: 'Existing Teacher', email: 'existing@example.edu' });
  await seedDemoSchool({ records, store });
  await removeDemoSchool({ records, store });
  check('pre-existing teacher restored', (await records.getTeacher('teacher-primary'))?.displayName === 'Existing Teacher');
  check('pre-existing legacy user restored', (await records.getUser('teacher-primary'))?.displayName === 'Existing Teacher');

  // --- committed reconciliation evidence ---
  const reconciliationPath = 'docs/generated/worked-exam-reconciliation.json';
  if (fs.existsSync(reconciliationPath)) {
    const report = JSON.parse(fs.readFileSync(reconciliationPath, 'utf8'));
    check('reconciliation evidence: 750 comparisons', report.questionComparisons === 750);
    check('reconciliation evidence: zero mismatches', report.questionMismatches === 0);
    check('reconciliation evidence: all decoded', report.allDecoded === true);
    check('verified fixture mirrors 15 students', verifiedReads.students.length === 15);
  }

  await records.close();
  await store.close();
});

await summaryAsync();
process.exit(process.exitCode || 0);
