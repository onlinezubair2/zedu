// src/services/quick-scan-identity.js
// Resolve a decoded Quick Scan roll to one student register row (P4.5/D-034).
//
// Outcomes are deliberately exhaustive so the caller never drops a sheet:
// matched | unmatched | malformed | ambiguous. Matching is by exact canonical
// roll or exact externalId only: never by name similarity, never by truncating
// an external ID to a roll, and never by choosing one of several candidates.
//
// Convention: pure functions; no IndexedDB access.

import { mapRoll } from '../db/roll.js';

export const IDENTITY_OUTCOMES = Object.freeze({
  MATCHED: 'matched',
  UNMATCHED: 'unmatched',
  MALFORMED: 'malformed',
  AMBIGUOUS: 'ambiguous',
});

export const IDENTITY_REASONS = Object.freeze({
  ROLL_MISSING: 'roll-missing',
  ROLL_FORMAT_MISMATCH: 'roll-format-mismatch',
  NO_ROSTER_MATCH: 'no-roster-match',
  CLASS_MISMATCH: 'class-mismatch',
  MULTIPLE_ROSTER_MATCHES: 'multiple-roster-matches',
  DUPLICATE_IN_SESSION: 'duplicate-in-session',
  NO_KEY: 'no-key',
});

function text(value) {
  return String(value ?? '').trim();
}

function displayName(student) {
  const first = text(student.firstName);
  const last = text(student.lastName);
  if (first || last) return `${first} ${last}`.trim();
  return text(student.name);
}

function studentKey(student) {
  return text(student.id) || text(student.roll);
}

function outcome(outcomeName, fields = {}) {
  return {
    outcome: outcomeName,
    reason: fields.reason ?? null,
    rollNumber: fields.rollNumber ?? null,
    externalId: fields.externalId ?? null,
    studentId: fields.studentId ?? null,
    studentName: fields.studentName ?? null,
    classId: fields.classId ?? null,
  };
}

// Class membership is the register's students.classId. The separate enrolments
// store is subject-level (studentId + subjectId + status) and carries no
// classId, so it is not a second class-membership source.
function dedupeStudents(students) {
  const byKey = new Map();
  for (const student of students) {
    const key = studentKey(student);
    if (key && !byKey.has(key)) byKey.set(key, student);
  }
  return [...byKey.values()];
}

/**
 * Resolve one decoded identity against register rows.
 *
 * @param {object} input
 * @param {string|number|null} input.rollNumber - decoded roll or barcode payload
 * @param {string|null} [input.externalId] - explicit full external ID, if known
 * @param {Array<object>} [input.students] - EvalBeeRecords students
 * @param {string|null} [input.classId] - selected/exam class scope
 * @returns {{outcome:string, reason:string|null, rollNumber:string|null,
 *   externalId:string|null, studentId:string|null, studentName:string|null,
 *   classId:string|null}}
 */
export function resolveQuickScanIdentity({
  rollNumber,
  externalId,
  students = [],
  classId = null,
} = {}) {
  const rawRoll = text(rollNumber);
  const requestedExternal = text(externalId);
  const selectedClassId = text(classId) || null;

  if (!rawRoll && !requestedExternal) {
    return outcome(IDENTITY_OUTCOMES.MALFORMED, {
      reason: IDENTITY_REASONS.ROLL_MISSING,
      classId: selectedClassId,
    });
  }

  let mapped;
  try {
    mapped = mapRoll(rawRoll || requestedExternal);
  } catch {
    return outcome(IDENTITY_OUTCOMES.MALFORMED, {
      reason: IDENTITY_REASONS.ROLL_FORMAT_MISMATCH,
      externalId: requestedExternal || null,
      classId: selectedClassId,
    });
  }

  const canonicalRoll = mapped.roll;
  const fullExternal = requestedExternal || mapped.externalId || null;

  let candidates;
  if (fullExternal) {
    // An external ID must match the stored externalId exactly. Falling back to
    // the canonical six digits would attach a barcode to the wrong student.
    candidates = students.filter((student) => text(student.externalId) === fullExternal);
  } else {
    candidates = students.filter(
      (student) => text(student.roll) === canonicalRoll || text(student.id) === canonicalRoll,
    );
  }
  candidates = dedupeStudents(candidates);

  let classMismatch = false;
  if (selectedClassId) {
    const scoped = candidates.filter((student) => text(student.classId) === selectedClassId);
    classMismatch = candidates.length > 0 && scoped.length === 0;
    candidates = scoped;
  }

  if (candidates.length === 0) {
    return outcome(IDENTITY_OUTCOMES.UNMATCHED, {
      reason: classMismatch ? IDENTITY_REASONS.CLASS_MISMATCH : IDENTITY_REASONS.NO_ROSTER_MATCH,
      rollNumber: canonicalRoll,
      externalId: fullExternal,
      classId: selectedClassId,
    });
  }

  if (candidates.length > 1) {
    return outcome(IDENTITY_OUTCOMES.AMBIGUOUS, {
      reason: IDENTITY_REASONS.MULTIPLE_ROSTER_MATCHES,
      rollNumber: canonicalRoll,
      externalId: fullExternal,
      classId: selectedClassId,
    });
  }

  const student = candidates[0];
  return outcome(IDENTITY_OUTCOMES.MATCHED, {
    rollNumber: canonicalRoll,
    externalId: fullExternal,
    studentId: studentKey(student),
    studentName: displayName(student),
    classId: text(student.classId) || selectedClassId,
  });
}

export default { IDENTITY_OUTCOMES, IDENTITY_REASONS, resolveQuickScanIdentity };
