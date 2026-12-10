// Idempotent demonstration-data seeder for Zedu School and College.
//
// Two IndexedDB databases are involved and CANNOT share an atomic transaction:
//   - EvalBeeRecords: institution, users, memberships, teaching assignments,
//     subjects, classes, students, enrolments, syllabi and syllabus versions.
//   - EvalBeeClone: examinations, answer keys, questions and results.
//
// Every record uses a deterministic id and carries `demo: true` plus
// `demoManifestId`. Re-running the seeder reconciles the same logical dataset
// instead of creating copies. If the process is interrupted, re-running is safe;
// completion is reported stage by stage. Do not treat this as cross-database
// atomicity.
//
// The original 50-MCQ worked examination is seeded from verified reads produced
// by the REAL recognition pipeline (see scripts/build-worked-exam-fixture.mjs).
// The other examinations use clearly labelled synthetic read patterns.

import {
  DEMO_MANIFEST_ID, DEMO_INSTITUTION_ID, DEMO_ACADEMIC_SESSION,
  DEMO_PROVENANCE, DEMO_LOGO_PATH, INSTITUTION, STAFF, CLASSES, SUBJECTS,
  CURRICULUM, GRADE10_STUDENTS, DEMO_EXAMS, SAMPLE_QUESTIONS,
  SOURCE_GRADE_BANDS,
} from '../data/demo-school/demo-school-data.js';
import workedExamSource from '../data/demo-school/worked-exam-source.js';
import workedExamReads from '../data/demo-school/worked-exam-verified-reads.js';
import { canonicalRoll } from '../db/roll.js';
import { buildResultFromScan } from './grade-scan.js';
import { rankDefault, percentile, getGrade } from './ranking.js';
import { DEFAULT_GRADE_BANDS } from '../utils/types.js';
import { normaliseTestId, normaliseSetNumber } from '../utils/exam-metadata.js';

export const DEMO_MANIFEST_SETTING = 'demo:zedu:manifest';
export const DEMO_SOURCE = 'zedu-demo-school';
export const ORIGINAL_EXAM_ID = 'ZSC-9-ORIG-50';
export const ORIGINAL_QUICK_KEY_ID = 'ZSC-KEY-QUICK-ORIG-50';
const QUICK_SCAN_LIBRARY_ID = '__quick_scan_library__';

const ORIGINAL_SOURCE_SECTION = {
  '92361': 'A', '68579': 'B', '87881': 'A', '13444': 'B', '94018': 'A',
  '81567': 'B', '56283': 'A', '61609': 'B', '18666': 'A', '63191': 'B',
  '30005': 'A', '15992': 'B', '82138': 'A', '91843': 'B', '07395': 'A',
};

const GENDER_BY_NAME = {
  'Ahmed Raza': 'Male', 'Fatima Noor': 'Female', 'Hamza Khan': 'Male',
  'Ayesha Siddiqui': 'Female', 'Bilal Ahmad': 'Male', 'Sana Malik': 'Female',
  'Usman Tariq': 'Male', 'Maryam Iqbal': 'Female', 'Zainab Hussain': 'Female',
  'Ali Hassan': 'Male', 'Hira Aslam': 'Female', 'Omar Farooq': 'Male',
  'Noor ul Ain': 'Female', 'Saad Mehmood': 'Male', 'Areeba Shah': 'Female',
};

const FATHER_BY_NAME = {
  'Ahmed Raza': 'Muhammad Raza', 'Fatima Noor': 'Abdul Noor', 'Hamza Khan': 'Sher Khan',
  'Ayesha Siddiqui': 'Khalid Siddiqui', 'Bilal Ahmad': 'Naveed Ahmad', 'Sana Malik': 'Tariq Malik',
  'Usman Tariq': 'Tariq Mahmood', 'Maryam Iqbal': 'Iqbal Hussain', 'Zainab Hussain': 'Hussain Ali',
  'Ali Hassan': 'Hassan Ahmed', 'Hira Aslam': 'Aslam Khan', 'Omar Farooq': 'Farooq Ahmed',
  'Noor ul Ain': 'Muhammad Yousaf', 'Saad Mehmood': 'Mehmood Khan', 'Areeba Shah': 'Shahid Ali',
};

const SUBJECT_SHORT = {
  'ZSC-SSC-ENG': 'ENG', 'ZSC-SSC-URD': 'URD', 'ZSC-SSC-MATH': 'MATH',
  'ZSC-SSC-PHY': 'PHY', 'ZSC-SSC-CHM': 'CHM', 'ZSC-SSC-BIO': 'BIO',
  'ZSC-SSC-CS': 'CS', 'ZSC-SSC-ISL': 'ISL', 'ZSC-SSC-PST': 'PST',
  'ZSC-SSC-TQ': 'TQ',
};

const TEACHER_BY_SUBJECT = {
  'ZSC-SSC-ENG': 'ZSC-T004',
  'ZSC-SSC-URD': 'ZSC-T005',
  'ZSC-SSC-MATH': 'ZSC-T006',
  'ZSC-SSC-PHY': 'ZSC-T007',
  'ZSC-SSC-CHM': 'ZSC-T008',
  'ZSC-SSC-BIO': 'ZSC-T009',
  'ZSC-SSC-CS': 'ZSC-T010',
  'ZSC-SSC-ISL': 'ZSC-T002',
  'ZSC-SSC-PST': 'ZSC-T003',
  'ZSC-SSC-TQ': 'ZSC-T005',
};

function demoFields(extra = {}) {
  return { demo: true, demoManifestId: DEMO_MANIFEST_ID, ...extra };
}

function subjectById(id) {
  return SUBJECTS.find((s) => s.id === id);
}

function classById(id) {
  return CLASSES.find((c) => c.id === id);
}

function slug(value) {
  return String(value).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase();
}

function examTestId(exam) {
  return String((Number(exam.examType) * 100) + Number(exam.examNumber)).padStart(3, '0');
}

function keyAnswerFor(exam, q) {
  const code = exam.id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return 'ABCD'[(q + code) % 4];
}

function buildDemoKeySet(exam) {
  const questions = [];
  for (let q = 1; q <= exam.questionCount; q += 1) {
    questions.push({
      id: q,
      type: 'MCQ_4',
      answerSheetColumn: q,
      answer: keyAnswerFor(exam, q),
    });
  }
  return {
    id: `ZSC-KEY-${exam.id}`,
    examId: exam.id,
    set: '01',
    testId: examTestId(exam),
    questions,
    createdAt: Date.now(),
    ...demoFields(),
  };
}

function buildExamRecord(exam) {
  const klass = classById(exam.classId);
  const subject = subjectById(exam.subjectId);
  const teacherUserId = TEACHER_BY_SUBJECT[exam.subjectId] ?? 'teacher-primary';
  return {
    id: exam.id,
    name: exam.name,
    classId: exam.classId,
    maxMarks: exam.maxMarks,
    instituteName: INSTITUTION.name,
    instituteLogo: DEMO_LOGO_PATH,
    examType: exam.examType,
    examNumber: exam.examNumber,
    expectedTestId: examTestId(exam),
    negativeMarking: false,
    negativeMarks: null,
    cancelled: false,
    subjectId: exam.subjectId,
    subjectLabel: subject?.name ?? exam.subjectId,
    academicYear: DEMO_ACADEMIC_SESSION,
    durationMinutes: exam.durationMinutes,
    totalQuestions: exam.questionCount,
    examDate: exam.examDate,
    description: exam.description,
    instructions: exam.instructions,
    status: 'ready',
    assignmentId: `ZSC-ASG-${slug(exam.classId)}-${subject ? SUBJECT_SHORT[subject.id] : 'GEN'}`,
    contextSnapshot: {
      schemaVersion: 1,
      createdAt: Date.now(),
      context: {
        institutionId: DEMO_INSTITUTION_ID,
        classId: exam.classId,
        className: klass?.name ?? exam.classId,
        gradeLevel: klass?.gradeLevel ?? null,
        section: klass?.section ?? null,
        subjectCode: exam.subjectId,
        subjectLabel: subject?.name ?? exam.subjectId,
        academicYear: DEMO_ACADEMIC_SESSION,
        teacherUserId,
      },
    },
    provenance: DEMO_PROVENANCE,
    source: 'demo-exam',
    ...demoFields(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function buildOriginalExamRecord() {
  const subject = subjectById('ZSC-SSC-BIO');
  return {
    id: ORIGINAL_EXAM_ID,
    name: workedExamSource.meta.title,
    classId: 'ZSC-09-A',
    maxMarks: workedExamSource.meta.questionCount,
    instituteName: INSTITUTION.name,
    instituteLogo: DEMO_LOGO_PATH,
    examType: 5,
    examNumber: 0,
    expectedTestId: workedExamSource.meta.testId,
    negativeMarking: false,
    negativeMarks: null,
    cancelled: false,
    subjectId: 'ZSC-SSC-BIO',
    subjectLabel: 'Biology (source fixture: Applied Microbiology)',
    academicYear: DEMO_ACADEMIC_SESSION,
    durationMinutes: 60,
    totalQuestions: workedExamSource.meta.questionCount,
    examDate: workedExamSource.meta.sourceDate,
    description: 'Original 50-MCQ worked examination supplied with the repository. Its key, rolls, answer sheets and ground truth are preserved unchanged.',
    instructions: 'Original source fixture. Do not edit the key or the source results.',
    status: 'ready',
    assignmentId: 'ZSC-ASG-ZSC-09-A-BIO',
    contextSnapshot: {
      schemaVersion: 1,
      createdAt: Date.now(),
      context: {
        institutionId: DEMO_INSTITUTION_ID,
        classId: 'ZSC-09-A',
        className: 'Grade 9 / SSC-I',
        gradeLevel: 9,
        section: 'A',
        subjectCode: 'ZSC-SSC-BIO',
        subjectLabel: subject?.name ?? 'Biology',
        academicYear: DEMO_ACADEMIC_SESSION,
        teacherUserId: 'ZSC-T009',
        sourceSubject: workedExamSource.meta.sourceSubject,
        sourceClassSemester: workedExamSource.meta.sourceClassSemester,
      },
    },
    provenance: 'original_worked_exam_fixture',
    source: 'original-worked-exam',
    ...demoFields(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function buildOriginalKeySet() {
  return {
    id: `ZSC-KEY-${ORIGINAL_EXAM_ID}`,
    examId: ORIGINAL_EXAM_ID,
    set: normaliseSetNumber(workedExamSource.meta.set) ?? '01',
    testId: normaliseTestId(workedExamSource.meta.testId) ?? '001',
    questions: workedExamSource.key.map((row) => ({
      id: row.questionNumber,
      type: 'MCQ_4',
      answerSheetColumn: row.questionNumber,
      answer: row.answer,
      meta: {
        topic: row.metadata.topic,
        subtopic: row.metadata.subtopic,
        chapter: row.metadata.chapter,
        difficulty: row.metadata.difficulty,
        bloomClass: row.metadata.bloomClass,
        knowledgeDimension: row.metadata.knowledgeDimension,
      },
    })),
    createdAt: Date.now(),
    source: 'original-worked-exam',
    ...demoFields(),
  };
}

function grade9Students() {
  return workedExamSource.students.map((student, index) => {
    const first = String(student.name).split(/\s+/)[0];
    const last = String(student.name).split(/\s+/).slice(1).join(' ');
    const roll = String(student.roll);
    return {
      id: canonicalRoll(roll),
      roll,
      sourceRoll: roll,
      firstName: first,
      lastName: last,
      name: student.name,
      gender: GENDER_BY_NAME[student.name] ?? null,
      fatherName: FATHER_BY_NAME[student.name] ?? null,
      classId: 'ZSC-09-A',
      section: 'A',
      sourceSection: ORIGINAL_SOURCE_SECTION[roll] ?? student.section ?? null,
      admissionNumber: `ZSC-ADM-09-${String(index + 1).padStart(3, '0')}`,
      admissionDate: '2026-08-15',
      academicSession: DEMO_ACADEMIC_SESSION,
      status: 'active',
      guardianContact: {
        phone: '0000-0000000 (demonstration only)',
        email: `guardian.${roll}@example.com`,
      },
      institutionId: DEMO_INSTITUTION_ID,
      source: 'original-worked-exam-roster',
      ...demoFields(),
    };
  });
}

function grade10Students() {
  return GRADE10_STUDENTS.map((student) => demoFields({
    ...student,
    institutionId: DEMO_INSTITUTION_ID,
    source: 'demo-synthetic-roster',
  }));
}

function buildSyllabusUnits(subjectId, gradeLevel) {
  const chapters = CURRICULUM[subjectId]?.[gradeLevel] ?? [];
  return chapters.map((entry, index) => {
    const [title, topics] = entry;
    const unitId = `u${index + 1}`;
    return {
      unitId,
      title,
      learningObjectives: [`Understand ${title.toLowerCase()}`],
      chapters: [{
        chapterId: `${unitId}-c1`,
        title,
        topics: topics.map((topic, topicIndex) => ({
          topicId: `${unitId}-c1-t${topicIndex + 1}`,
          title: topic,
          learningObjectives: [`Explain ${topic.toLowerCase()}`],
        })),
      }],
    };
  });
}

function buildDemoStudentsForExam(exam, students, keySet) {
  const answers = new Map(keySet.questions.map((q) => [q.id, q.answer]));
  return students.map((student, index) => {
    const reads = [];
    for (let q = 1; q <= exam.questionCount; q += 1) {
      const correct = answers.get(q);
      const pattern = (index * 11 + q * 7 + exam.examNumber * 13) % 20;
      if (pattern < 2) continue; // deliberately unanswered
      const option = pattern < 13
        ? correct
        : 'ABCD'[('ABCD'.indexOf(correct) + 1 + (pattern % 3)) % 4];
      reads.push({
        questionId: q,
        option,
        fillRatio: pattern < 13 ? 0.94 : 0.9,
        confidence: 0.96,
        state: 'answered',
      });
    }
    return {
      student,
      scan: {
        reads,
        rollNumber: student.roll,
        testId: keySet.testId,
        setNumber: keySet.set,
        templateId: `tpl-ADM-S${exam.questionCount}-v1`,
        reviewItems: [],
      },
    };
  });
}

function applyRanking(rows) {
  if (rows.length === 0) return rows;
  const ranked = percentile(rankDefault(rows.map((r) => ({ ...r, total: r.totalScore }))));
  const byId = new Map(ranked.map((r) => [r.id, r]));
  return rows.map((row) => {
    const scored = byId.get(row.id);
    return { ...row, rank: scored?.rank ?? null, percentile: scored?.percentile ?? null };
  });
}

async function readManifest(store) {
  return store.getSetting(DEMO_MANIFEST_SETTING);
}

async function writeManifest(store, manifest) {
  await store.setSetting(DEMO_MANIFEST_SETTING, manifest);
  return manifest;
}

/**
 * Seed or reconcile the Zedu demonstration dataset.
 * @param {{records: object, store: object, onStage?: (stage: object) => void}} deps
 * @returns {Promise<object>} completion report
 */
export async function seedDemoSchool({ records, store, onStage } = {}) {
  if (!records || !store) throw new Error('seedDemoSchool requires both EvalBeeRecords and EvalBeeClone');
  const stages = [];
  const report = (name, detail) => {
    const stage = { stage: name, at: Date.now(), ...detail };
    stages.push(stage);
    if (typeof onStage === 'function') onStage(stage);
    return stage;
  };

  const previousManifest = await readManifest(store);
  // On a re-seed the current teacher/user are already demo-populated, so keep
  // the ORIGINAL pre-demo rows from the existing manifest. Only capture the
  // current rows on the first seed.
  const previousTeacher = previousManifest?.previous
    ? (previousManifest.previous.teacher ?? null)
    : (await records.getTeacher('teacher-primary')) ?? null;
  const previousLegacyUser = previousManifest?.previous
    ? (previousManifest.previous.legacyUser ?? null)
    : (await records.getUser('teacher-primary')) ?? null;

  const ids = {
    institution: [DEMO_INSTITUTION_ID],
    users: STAFF.map((s) => s.userId),
    memberships: STAFF.map((s, i) => `ZSC-M${String(i + 1).padStart(3, '0')}`),
    teachingAssignments: [],
    subjects: SUBJECTS.map((s) => s.id),
    classes: CLASSES.map((c) => c.id),
    students: [],
    enrolments: [],
    syllabi: [],
    syllabusVersions: [],
    exams: [ORIGINAL_EXAM_ID, ...DEMO_EXAMS.map((e) => e.id)],
    keySets: [`ZSC-KEY-${ORIGINAL_EXAM_ID}`, ORIGINAL_QUICK_KEY_ID, ...DEMO_EXAMS.map((e) => `ZSC-KEY-${e.id}`)],
    questions: [],
    results: [],
  };

  // --- 1. Institution -------------------------------------------------------
  await records.putInstitution({ ...INSTITUTION, externalIdentifiers: { ...INSTITUTION.externalIdentifiers } });
  report('institution', { id: DEMO_INSTITUTION_ID, name: INSTITUTION.name });

  // --- 2. Staff, users and memberships -------------------------------------
  const principal = STAFF[0];
  await records.putTeacher({
    id: 'teacher-primary',
    name: principal.displayName,
    displayName: principal.displayName,
    role: principal.role,
    designation: principal.designation,
    email: 'principal@zedu.example',
    phone: '0000-0000000 (demonstration only)',
    institutionId: DEMO_INSTITUTION_ID,
    staffId: principal.staffId,
    provenance: DEMO_PROVENANCE,
    preferences: previousTeacher?.preferences ?? { defaultAssignmentId: null, examDefaults: {} },
  });
  for (const staff of STAFF) {
    await records.putUser({
      id: staff.userId,
      staffId: staff.staffId,
      displayName: staff.displayName,
      email: staff.userId === 'teacher-primary'
        ? 'principal@zedu.example'
        : `${staff.staffId.toLowerCase()}@zedu.example`,
      status: 'active',
      authProvider: 'local',
      authSubject: null,
      role: staff.role,
      designation: staff.designation,
      institutionId: DEMO_INSTITUTION_ID,
      legacyTeacher: staff.userId === 'teacher-primary',
      provenance: DEMO_PROVENANCE,
      ...demoFields(),
    });
  }
  for (let i = 0; i < STAFF.length; i += 1) {
    const staff = STAFF[i];
    await records.putInstitutionMembership({
      id: `ZSC-M${String(i + 1).padStart(3, '0')}`,
      institutionId: DEMO_INSTITUTION_ID,
      userId: staff.userId,
      role: staff.role,
      status: 'active',
      joinedAt: Date.now(),
      provenance: DEMO_PROVENANCE,
      ...demoFields(),
    });
  }
  report('staff', { users: STAFF.length, memberships: STAFF.length });

  // --- 3. Subjects ----------------------------------------------------------
  for (const subject of SUBJECTS) {
    await records.putSubject({ ...subject, ...demoFields() });
  }
  report('subjects', { count: SUBJECTS.length });

  // --- 4. Classes -----------------------------------------------------------
  for (const klass of CLASSES) {
    await records.putClass({ ...klass, ...demoFields() });
  }
  report('classes', { count: CLASSES.length });

  // --- 5. Students ----------------------------------------------------------
  const g9 = grade9Students();
  const g10 = grade10Students();
  const allStudents = [...g9, ...g10];
  for (const student of allStudents) {
    await records.putStudent({ ...student, ...demoFields() });
    ids.students.push(student.id);
  }
  report('students', { count: allStudents.length, grade9: g9.length, grade10: g10.length });

  // --- 6. Enrolments --------------------------------------------------------
  // One active class-scoped enrolment per student (exactly 30 records). The
  // subject cycles across the class catalogue so every subject appears.
  const enrolmentIds = [];
  for (let i = 0; i < allStudents.length; i += 1) {
    const student = allStudents[i];
    const subject = SUBJECTS[i % SUBJECTS.length];
    const id = `ZSC-ENR-${student.id}`;
    enrolmentIds.push(id);
    await records.putEnrolment({
      id,
      studentId: student.id,
      subjectId: subject.id,
      classId: student.classId,
      institutionId: DEMO_INSTITUTION_ID,
      academicYear: DEMO_ACADEMIC_SESSION,
      status: 'enrolled',
      enrolledAt: Date.now(),
      ...demoFields(),
    });
  }
  ids.enrolments = enrolmentIds;
  report('enrolments', { count: enrolmentIds.length });

  // --- 7. Teaching assignments ---------------------------------------------
  for (const klass of CLASSES) {
    for (const subject of SUBJECTS) {
      const teacherId = TEACHER_BY_SUBJECT[subject.id] ?? 'teacher-primary';
      const id = `ZSC-ASG-${slug(klass.id)}-${SUBJECT_SHORT[subject.id]}`;
      ids.teachingAssignments.push(id);
      await records.putTeachingAssignment({
        id,
        institutionId: DEMO_INSTITUTION_ID,
        teacherId,
        userId: teacherId,
        subjectId: subject.id,
        classId: klass.id,
        label: `${klass.name} · ${subject.name}`,
        role: 'teacher',
        active: true,
        academicContext: {
          subjectCode: subject.id,
          subjectLabel: subject.name,
          academicYear: DEMO_ACADEMIC_SESSION,
          classId: klass.id,
          className: klass.name,
          gradeLevel: klass.gradeLevel,
          section: klass.section,
          institutionId: DEMO_INSTITUTION_ID,
        },
        assignedByUserId: 'teacher-primary',
        effectiveFrom: '2026-08-01',
        effectiveTo: '2027-06-30',
        provenance: DEMO_PROVENANCE,
        ...demoFields(),
      });
    }
  }
  // HOD coordination assignments (valid subject references, no class scope).
  for (const [id, userId, subjectId, label] of [
    ['ZSC-ASG-COORD-BIO', 'ZSC-T002', 'ZSC-SSC-BIO', 'Science coordination'],
    ['ZSC-ASG-COORD-MATH', 'ZSC-T003', 'ZSC-SSC-MATH', 'Mathematics coordination'],
  ]) {
    ids.teachingAssignments.push(id);
    await records.putTeachingAssignment({
      id,
      institutionId: DEMO_INSTITUTION_ID,
      teacherId: userId,
      userId,
      subjectId,
      classId: null,
      label,
      role: 'hod',
      active: true,
      academicContext: { subjectCode: subjectId, academicYear: DEMO_ACADEMIC_SESSION },
      assignedByUserId: 'teacher-primary',
      effectiveFrom: '2026-08-01',
      effectiveTo: '2027-06-30',
      provenance: DEMO_PROVENANCE,
      ...demoFields(),
    });
  }
  report('teachingAssignments', { count: ids.teachingAssignments.length });

  // --- 8. Syllabi + published versions -------------------------------------
  for (const klass of CLASSES) {
    for (const subject of SUBJECTS) {
      const syllabusId = `ZSC-SYL-${slug(klass.id)}-${SUBJECT_SHORT[subject.id]}`;
      const versionId = `ZSC-SYLV-${slug(klass.id)}-${SUBJECT_SHORT[subject.id]}-V1`;
      ids.syllabi.push(syllabusId);
      ids.syllabusVersions.push(versionId);
      await records.putSyllabus({
        id: syllabusId,
        institutionId: DEMO_INSTITUTION_ID,
        subjectId: subject.id,
        classId: klass.id,
        title: `${klass.name} — ${subject.name} (KPK Board-style demonstration)`,
        academicYear: DEMO_ACADEMIC_SESSION,
        status: 'active',
        source: 'KPK Board-style demonstration syllabus — not officially verified',
        provenance: DEMO_PROVENANCE,
        ...demoFields(),
      });
      const existing = await records.getSyllabusVersion(versionId);
      if (!existing || existing.status !== 'published') {
        await records.putSyllabusVersion({
          id: versionId,
          syllabusId,
          versionNumber: 1,
          status: 'draft',
          academicYear: DEMO_ACADEMIC_SESSION,
          title: `${subject.name} — Grade ${klass.gradeLevel}`,
          source: 'KPK Board-style demonstration syllabus — not officially verified',
          units: buildSyllabusUnits(subject.id, klass.gradeLevel),
          createdByUserId: 'teacher-primary',
          provenance: DEMO_PROVENANCE,
          ...demoFields(),
        });
        await records.publishSyllabusVersion(versionId);
      }
    }
  }
  report('syllabi', { syllabi: ids.syllabi.length, publishedVersions: ids.syllabusVersions.length });

  // --- 9. Examinations and answer keys -------------------------------------
  for (const exam of DEMO_EXAMS) {
    await store.updateExam(buildExamRecord(exam));
    const keySet = buildDemoKeySet(exam);
    await store.createKeySet(keySet);
  }
  await store.updateExam(buildOriginalExamRecord());
  const originalKeySet = buildOriginalKeySet();
  await store.createKeySet(originalKeySet);
  // Quick Scan is exam-independent and reads the dedicated library exam id.
  // Keep the verified original key available there without changing the
  // exam-bound copy used by the full workflow.
  await store.createKeySet({
    ...originalKeySet,
    id: ORIGINAL_QUICK_KEY_ID,
    examId: QUICK_SCAN_LIBRARY_ID,
    name: 'Original 50 MCQs — Zedu demonstration',
    source: 'original-worked-exam',
    ...demoFields(),
  });
  report('examinations', { exams: ids.exams.length, keySets: ids.keySets.length });

  // --- 10. Question-bank sample -------------------------------------------
  for (const exam of DEMO_EXAMS) {
    const samples = SAMPLE_QUESTIONS[exam.id] ?? [];
    const subject = subjectById(exam.subjectId);
    const syllabusVersionId = `ZSC-SYLV-${slug(exam.classId)}-${SUBJECT_SHORT[exam.subjectId]}-V1`;
    for (let i = 0; i < samples.length; i += 1) {
      const [stem, options, answer, chapter, topic] = samples[i];
      const itemId = `ZSC-Q-${exam.id}-${String(i + 1).padStart(2, '0')}`;
      ids.questions.push(itemId);
      const optionRecords = options.map((text, oi) => ({
        optionId: `${itemId}-${'ABCD'[oi]}`,
        text,
      }));
      const answerOptionId = optionRecords['ABCD'.indexOf(answer)].optionId;
      await store.createQuestion({
        itemId,
        examId: exam.id,
        status: 'approved',
        type: 'MCQ_4',
        stem,
        options: optionRecords,
        answerOptionIds: [answerOptionId],
        selection: 'single',
        shuffle: { options: 'free' },
        marks: 1,
        section: 'B',
        subject: exam.subjectId,
        subjectLabel: subject?.name ?? exam.subjectId,
        chapter,
        topic,
        difficultyTag: i % 3 === 0 ? 'Easy' : i % 3 === 1 ? 'Moderate' : 'Difficult',
        syllabusVersionId,
        provenance: DEMO_PROVENANCE,
        ...demoFields(),
      });
    }
  }
  report('questionBank', { questions: ids.questions.length });

  // --- 11. Original worked-exam results ------------------------------------
  const originalKey = await store.getKeySet(`ZSC-KEY-${ORIGINAL_EXAM_ID}`);
  const originalExam = (await store.getAllExams()).find((e) => e.id === ORIGINAL_EXAM_ID);
  const existingOriginal = await store.getAllResults(ORIGINAL_EXAM_ID);
  for (const result of existingOriginal) {
    if (result.demo && result.demoManifestId === DEMO_MANIFEST_ID) {
      await store.deleteResult(result.id);
    }
  }
  const originalRows = [];
  for (const student of workedExamSource.students) {
    const decoded = workedExamReads.students.find((s) => s.roll === student.roll);
    if (!decoded) throw new Error(`verified worked-exam reads missing for roll ${student.roll}`);
    if (student.decoded.answers && JSON.stringify(student.decoded.answers) !== JSON.stringify(decoded.answers)) {
      throw new Error(`verified worked-exam answers drift for roll ${student.roll}`);
    }
    const record = buildResultFromScan({
      scan: {
        reads: decoded.reads,
        rollNumber: student.roll,
        testId: decoded.testId,
        setNumber: decoded.setNumber,
        templateId: decoded.templateId,
        reviewItems: decoded.reviewItems,
      },
      keySet: originalKey,
      exam: originalExam,
      sheetId: `ZSC-SHEET-ORIG-${student.roll}`,
      studentName: student.name,
      className: 'Grade 9 / SSC-I',
      gradeBands: SOURCE_GRADE_BANDS,
    });
    const resultId = `ZSC-RES-${ORIGINAL_EXAM_ID}-${student.roll}`;
    ids.results.push(resultId);
    originalRows.push({
      ...record,
      id: resultId,
      studentId: canonicalRoll(student.roll),
      grade: student.grade,
      metadata: {
        marking: null,
        source: 'original-worked-exam-scan',
        provenance: 'original_fixture',
        sourceFolder: workedExamSource.meta.sourceFolder,
        sourceFile: decoded.sourceFile,
        testId: decoded.testId,
        set: decoded.setNumber,
        groundTruthMarks: student.marks,
        groundTruthPercentage: student.percentage,
        agreement: 'verified-750-of-750',
      },
      source: 'original-worked-exam',
      ...demoFields(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
  const rankedOriginal = applyRanking(originalRows);
  for (const row of rankedOriginal) {
    await store.createResult({ ...row, status: 'complete', attachment: 'done' });
  }
  report('workedExamResults', { results: rankedOriginal.length, responses: rankedOriginal.length * workedExamSource.meta.questionCount });

  // --- 12. Demonstration synthetic results --------------------------------
  const allStudentsByClass = new Map([
    ['ZSC-09-A', g9],
    ['ZSC-10-A', g10],
  ]);
  for (const exam of DEMO_EXAMS) {
    const keySet = await store.getKeySet(`ZSC-KEY-${exam.id}`);
    const examRecord = (await store.getAllExams()).find((e) => e.id === exam.id);
    const students = allStudentsByClass.get(exam.classId) ?? [];
    const existing = await store.getAllResults(exam.id);
    for (const result of existing) {
      if (result.demo && result.demoManifestId === DEMO_MANIFEST_ID) {
        await store.deleteResult(result.id);
      }
    }
    const rows = buildDemoStudentsForExam(exam, students, keySet).map(({ student, scan }) => {
      const record = buildResultFromScan({
        scan,
        keySet,
        exam: examRecord,
        sheetId: `ZSC-SHEET-${exam.id}-${student.roll}`,
        studentName: student.name,
        className: classById(exam.classId)?.name ?? exam.classId,
      });
      const resultId = `ZSC-RES-${exam.id}-${student.roll}`;
      ids.results.push(resultId);
      return {
        ...record,
        id: resultId,
        studentId: student.id,
        grade: getGrade(record.percentage, DEFAULT_GRADE_BANDS),
        metadata: {
          marking: null,
          source: 'demo-synthetic',
          note: 'Synthetic demonstration read pattern; not a scanned sheet.',
        },
        source: 'demo-synthetic',
        ...demoFields(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    });
    for (const row of applyRanking(rows)) {
      await store.createResult({ ...row, status: 'complete', attachment: 'done' });
    }
  }
  report('demoResults', { results: ids.results.length - rankedOriginal.length, synthetic: true });

  // --- Manifest -------------------------------------------------------------
  const manifest = {
    manifestId: DEMO_MANIFEST_ID,
    institutionId: DEMO_INSTITUTION_ID,
    version: 1,
    seededAt: previousManifest?.seededAt ?? Date.now(),
    updatedAt: Date.now(),
    academicSession: DEMO_ACADEMIC_SESSION,
    ids,
    counts: {
      institution: ids.institution.length,
      users: ids.users.length,
      memberships: ids.memberships.length,
      teachingAssignments: ids.teachingAssignments.length,
      subjects: ids.subjects.length,
      classes: ids.classes.length,
      students: ids.students.length,
      enrolments: ids.enrolments.length,
      syllabi: ids.syllabi.length,
      syllabusVersions: ids.syllabusVersions.length,
      exams: ids.exams.length,
      keySets: ids.keySets.length,
      questions: ids.questions.length,
      results: ids.results.length,
      originalResults: rankedOriginal.length,
    },
    provenance: {
      institution: 'fictional demonstration record — unverified',
      staff: 'fictional demonstration names',
      syllabi: 'KPK Board-style demonstration syllabus — not officially verified',
      originalExam: 'original source fixture; key and ground truth preserved',
      demoExams: 'fictional demonstration examinations',
      originalResults: 'genuine source-ground-truth records decoded through the real scan pipeline',
      demoResults: 'synthetic demonstration results (not scans)',
    },
    previous: {
      teacher: previousTeacher ?? null,
      legacyUser: previousLegacyUser ?? null,
    },
  };
  await writeManifest(store, manifest);
  report('manifest', { manifestId: DEMO_MANIFEST_ID });

  return {
    manifestId: DEMO_MANIFEST_ID,
    stages,
    counts: manifest.counts,
    manifest,
  };
}

async function deleteById(store, storeName, ids) {
  let deleted = 0;
  for (const id of ids ?? []) {
    await store.delete(storeName, id);
    deleted += 1;
  }
  return deleted;
}

/**
 * Remove only the demonstration dataset. Never performs a global reset and
 * never removes records that are not marked with this manifest.
 * @param {{records: object, store: object}} deps
 */
export async function removeDemoSchool({ records, store } = {}) {
  if (!records || !store) throw new Error('removeDemoSchool requires both databases');
  const manifest = await readManifest(store);
  if (!manifest) return { removed: false, reason: 'no-demo-manifest', counts: {} };

  const ids = manifest.ids ?? {};
  const counts = {};

  // Clone database first: results -> key sets -> exams/questions.
  counts.results = await deleteById(store, 'results', ids.results);
  counts.keySets = await deleteById(store, 'keySets', ids.keySets);
  counts.questions = await deleteById(store, 'questions', ids.questions);
  counts.exams = await deleteById(store, 'exams', ids.exams);

  // Records database.
  counts.syllabusVersions = await deleteById(records, 'syllabusVersions', ids.syllabusVersions);
  counts.syllabi = await deleteById(records, 'syllabi', ids.syllabi);
  counts.enrolments = await deleteById(records, 'enrolments', ids.enrolments);
  counts.students = await deleteById(records, 'students', ids.students);
  counts.teachingAssignments = await deleteById(records, 'teachingAssignments', ids.teachingAssignments);
  counts.classes = await deleteById(records, 'classes', ids.classes);
  counts.subjects = await deleteById(records, 'subjects', ids.subjects);
  counts.memberships = await deleteById(records, 'institutionMemberships', ids.memberships);
  // Keep the legacy teacher-primary user unless a previous row was captured.
  const staffUsers = (ids.users ?? []).filter((id) => id !== 'teacher-primary');
  counts.users = await deleteById(records, 'users', staffUsers);
  counts.institution = await deleteById(records, 'institutions', ids.institution);

  // Restore the pre-demo legacy records when they were captured. When there was
  // no pre-demo legacy row, remove the demo-populated legacy row we created.
  let restoredTeacher = false;
  let restoredLegacyUser = false;
  let removedTeacher = false;
  let removedLegacyUser = false;
  if (manifest.previous?.teacher) {
    await records.putTeacher(manifest.previous.teacher);
    restoredTeacher = true;
  } else {
    await records.delete('teacher', 'teacher-primary');
    removedTeacher = true;
  }
  if (manifest.previous?.legacyUser) {
    await records.putUser(manifest.previous.legacyUser);
    restoredLegacyUser = true;
  } else {
    await records.delete('users', 'teacher-primary');
    removedLegacyUser = true;
  }

  await store.setSetting(DEMO_MANIFEST_SETTING, null);
  return {
    removed: true,
    manifestId: manifest.manifestId,
    counts,
    restoredTeacher,
    restoredLegacyUser,
    removedTeacher,
    removedLegacyUser,
  };
}

export async function getDemoManifest(store) {
  if (!store) return null;
  return readManifest(store);
}

export async function getDemoStatus({ records, store } = {}) {
  const manifest = store ? await readManifest(store) : null;
  if (!manifest) return { loaded: false, manifest: null };
  const counts = {};
  try {
    counts.institutions = (await records.getInstitutions()).filter((r) => r.demo).length;
    counts.classes = (await records.getClasses()).filter((r) => r.demo).length;
    counts.students = (await records.getStudents()).filter((r) => r.demo).length;
    counts.enrolments = (await records.getEnrolments()).filter((r) => r.demo).length;
    counts.subjects = (await records.getSubjects()).filter((r) => r.demo).length;
    counts.exams = (await store.getAllExams()).filter((r) => r.demo).length;
    const results = [];
    for (const exam of await store.getAllExams()) {
      if (!exam.demo) continue;
      results.push(...(await store.getAllResults(exam.id)).filter((r) => r.demo));
    }
    counts.results = results.length;
  } catch {
    // status is best-effort; the manifest itself is authoritative
  }
  return { loaded: true, manifest, counts };
}

export default {
  DEMO_MANIFEST_SETTING,
  DEMO_MANIFEST_ID,
  ORIGINAL_EXAM_ID,
  seedDemoSchool,
  removeDemoSchool,
  getDemoManifest,
  getDemoStatus,
};
