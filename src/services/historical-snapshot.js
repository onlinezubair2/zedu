// src/services/historical-snapshot.js
// Pure builders for immutable historical snapshots (Rev4 I0.3, §4.7-§4.8).
//
// A snapshot captures the display values that existed at creation time so that
// later edits to institution, class, course, teacher, or student MASTER records
// never rewrite a past exam or past result. Snapshots are plain data copied into
// the exam/result record; they are never resolved from live master records at
// render time.
//
// Pure and DOM/IDB-free so it is unit-testable.

const SCHEMA_VERSION = 2;

/**
 * Build the exam-time snapshot bundle from the relevant master records.
 * Missing records simply contribute null fields; a partially-known snapshot is
 * still valid (different institutions seed different amounts of data).
 *
 * @param {{
 *   institution?: {id?:string,name?:string,logo?:string,logoAssetId?:string}|null,
 *   klass?: {id?:string,name?:string,semester?:string|number,section?:string}|null,
 *   course?: {id?:string,name?:string,code?:string}|null,
 *   examType?: {code?:number,label?:string}|null,
 *   creator?: {userId?:string,displayName?:string}|null,
 *   examNumber?: number|string|null,
 *   testId?: string|null,
 *   examDate?: string|null,
 *   syllabusVersionId?: string|null,
 * }} input
 * @param {number} [now]
 */
export function buildExamSnapshot(input = {}, now = Date.now()) {
  const inst = input.institution || {};
  const klass = input.klass || {};
  const course = input.course || {};
  const examType = input.examType || {};
  const creator = input.creator || {};
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    institution: {
      id: inst.id ?? null,
      name: inst.name ?? null,
      // Prefer an immutable logo asset id; fall back to the stored logo value.
      logoAssetId: inst.logoAssetId ?? null,
      logo: inst.logo ?? null,
    },
    class: {
      id: klass.id ?? null,
      name: klass.name ?? null,
      semester: klass.semester ?? null,
      section: klass.section ?? null,
    },
    course: {
      id: course.id ?? null,
      name: course.name ?? null,
      code: course.code ?? null,
    },
    examType: {
      code: examType.code ?? null,
      label: examType.label ?? null,
    },
    examNumber: input.examNumber ?? null,
    testId: input.testId ?? null,
    examDate: input.examDate ?? null,
    syllabusVersionId: input.syllabusVersionId ?? null,
    creator: {
      userId: creator.userId ?? null,
      displayName: creator.displayName ?? null,
    },
  };
}

/**
 * Build the student result-time identity snapshot (Rev4 §4.8: "preserve the
 * student display identity used for that sitting").
 * @param {{
 *   rollNumber?: string|null,
 *   studentId?: string|null,
 *   studentName?: string|null,
 *   classId?: string|null,
 *   className?: string|null,
 * }} input
 * @param {number} [now]
 */
export function buildResultIdentitySnapshot(input = {}, now = Date.now()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    rollNumber: input.rollNumber ?? null,
    studentId: input.studentId ?? null,
    studentName: input.studentName ?? null,
    classId: input.classId ?? null,
    className: input.className ?? null,
    // Optional student identity fields (additive; null when absent).
    section: input.section ?? null,
    gender: input.gender ?? null,
    fatherName: input.fatherName ?? null,
    fatherWhatsapp: input.fatherWhatsapp ?? null,
    guardianEmail: input.guardianEmail ?? null,
  };
}

const SNAPSHOT_SCHEMA_VERSION = SCHEMA_VERSION;
export { SNAPSHOT_SCHEMA_VERSION };

export default { buildExamSnapshot, buildResultIdentitySnapshot, SNAPSHOT_SCHEMA_VERSION };
