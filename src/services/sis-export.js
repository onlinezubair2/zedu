// P4.4 SIS gradebook CSV export.
//
// Pure, read-only export of completed examination results into the fixed
// six-column SIS contract. It performs deterministic roster matching from
// read-only roster records, keeps historical result identity untouched, and
// blocks the export unless every included result has status === 'complete'.
//
// No DOM, IndexedDB, App, network or download APIs are used here.

import { buildCsv, roundMarks } from '../utils/helpers.js';
import { canonicalRoll } from '../db/roll.js';
import { normaliseSetNumber } from '../utils/exam-metadata.js';

export const SIS_COLUMNS = Object.freeze([
  'roster_id',
  'student_name',
  'assessment_id',
  'score',
  'percent',
  'submitted_at',
]);

export class SISExportError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'SISExportError';
    this.code = code;
    this.details = details;
  }
}

function isNumeric(value) {
  return /^\d+$/.test(String(value ?? '').trim());
}

function canonicalOrNull(value) {
  if (!isNumeric(value)) return null;
  try { return canonicalRoll(value); } catch { return null; }
}

function setSuffix(setId) {
  const set = normaliseSetNumber(setId);
  if (!set) return null;
  const n = Number(set);
  if (n >= 1 && n <= 26) return String.fromCharCode(64 + n);
  return set;
}

function isoDate(value) {
  if (value === undefined || value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function safeText(value) {
  const text = String(value ?? '');
  if (/^[=+\-@!$%^&()]/.test(text)) return "'" + text;
  return text;
}

function resultClassId(result, exam) {
  return result?.identitySnapshot?.classId ?? result?.classId ?? exam?.classId ?? null;
}

function buildRosterIndex(students) {
  const byId = new Map();
  const byRoll = new Map();
  const byExternalId = new Map();
  for (const student of students || []) {
    if (!student) continue;
    const id = String(student.id ?? '').trim();
    const roll = String(student.roll ?? '').trim();
    const external = String(student.externalId ?? '').trim();
    if (id) byId.set(id, student);
    if (roll) byRoll.set(roll, student);
    const canonical = canonicalOrNull(id) || canonicalOrNull(roll);
    if (canonical) {
      if (!byId.has(canonical)) byId.set(canonical, student);
      if (!byRoll.has(canonical)) byRoll.set(canonical, student);
    }
    if (external) byExternalId.set(external, student);
  }
  return { byId, byRoll, byExternalId };
}

function matchRoster(result, index) {
  const snapshot = result?.identitySnapshot || {};
  const candidates = [snapshot.studentId, snapshot.rollNumber, result?.studentId, result?.rollNumber]
    .map((value) => String(value ?? '').trim())
    .filter(Boolean);
  for (const candidate of candidates) {
    if (candidate.length > 6) {
      if (index.byExternalId.has(candidate)) return index.byExternalId.get(candidate);
      // Never truncate an unmatched long ID into a guessed roster identity.
      continue;
    }
    const canonical = canonicalOrNull(candidate);
    if (canonical && index.byId.has(canonical)) return index.byId.get(canonical);
    if (canonical && index.byRoll.has(canonical)) return index.byRoll.get(canonical);
    if (index.byId.has(candidate)) return index.byId.get(candidate);
    if (index.byRoll.has(candidate)) return index.byRoll.get(candidate);
  }
  return null;
}

function rosterIdentity(result, matched) {
  if (matched) {
    const id = canonicalOrNull(matched.id) || canonicalOrNull(matched.roll);
    if (id) return id;
  }
  const snapshot = result?.identitySnapshot || {};
  return canonicalOrNull(snapshot.studentId)
    || canonicalOrNull(snapshot.rollNumber)
    || canonicalOrNull(result?.studentId)
    || canonicalOrNull(result?.rollNumber)
    || '';
}

function studentName(result, matched) {
  if (matched) {
    const name = String(matched.name ?? '').trim();
    if (name) return name;
  }
  return String(result?.identitySnapshot?.studentName ?? '').trim()
    || String(result?.studentName ?? '').trim()
    || '';
}

/**
 * Validate a candidate SIS export without generating CSV.
 * @param {{results:Array, exam:object, students?:Array, classId?:string|null}} input
 * @returns {object} validation summary with included rows or errors
 */
export function evaluateSISExport({ results, exam, students = [], classId = null } = {}) {
  const errors = [];
  if (!exam || !exam.id) {
    return { ok: false, code: 'exam-required', message: 'examination is required', errors: [{ code: 'exam-required' }] };
  }
  if (!Array.isArray(results)) {
    return { ok: false, code: 'results-invalid', message: 'results must be an array', errors: [{ code: 'results-invalid' }] };
  }
  const selected = classId
    ? results.filter((result) => resultClassId(result, exam) === classId)
    : results.slice();
  if (selected.length === 0) {
    return { ok: false, code: 'no-results', message: 'no results are available for this export', errors: [{ code: 'no-results' }], total: results.length, selected: 0 };
  }

  const incomplete = selected.filter((result) => result?.status !== 'complete');
  if (incomplete.length > 0) {
    return {
      ok: false,
      code: 'pending-review',
      message: 'all included results must be complete',
      errors: incomplete.map((result) => ({ code: 'pending-review', resultId: result.id ?? null })),
      total: results.length,
      selected: selected.length,
      complete: selected.length - incomplete.length,
      pending: incomplete.length,
    };
  }

  const seenIds = new Set();
  const seenKeys = new Set();
  const rows = [];
  const index = buildRosterIndex(students);

  for (const result of selected) {
    const error = (code, message, extra = {}) => errors.push({ code, message, resultId: result?.id ?? null, ...extra });
    if (String(result.examId ?? '') !== String(exam.id)) {
      error('exam-mismatch', 'result belongs to another examination');
      continue;
    }
    if (result.id !== undefined && result.id !== null) {
      if (seenIds.has(result.id)) { error('duplicate-result', 'duplicate result id'); continue; }
      seenIds.add(result.id);
    }
    const set = normaliseSetNumber(result.setId);
    if (!set) { error('invalid-set', 'result has no valid set identifier'); continue; }
    const duplicateKey = `${exam.id}|${result.rollNumber ?? result.studentId ?? ''}|set${set}`;
    if (seenKeys.has(duplicateKey)) { error('duplicate-result', 'duplicate roll/set result'); continue; }
    seenKeys.add(duplicateKey);

    const totalScore = Number.isFinite(result.totalScore)
      ? result.totalScore
      : (Number.isFinite(result.total) ? result.total : null);
    if (totalScore === null) { error('invalid-score', 'result has no valid score'); continue; }
    const rawPercent = Number.isFinite(result.percentage)
      ? result.percentage
      : (Number.isFinite(result.totalPercent) ? result.totalPercent : null);
    if (rawPercent === null) { error('invalid-percent', 'result has no valid percentage'); continue; }
    const submitted = isoDate(result.createdAt);
    if (!submitted) { error('invalid-date', 'result has no valid submission date'); continue; }

    const matched = matchRoster(result, index);
    const rosterId = rosterIdentity(result, matched);
    const suffix = setSuffix(set);
    rows.push({
      resultId: result.id ?? null,
      roster_id: safeText(rosterId),
      student_name: safeText(studentName(result, matched)),
      assessment_id: safeText(`${exam.id}-set${suffix}`),
      score: roundMarks(totalScore),
      percent: Number(rawPercent).toFixed(1),
      submitted_at: submitted,
      matchedRoster: Boolean(matched),
      classId: resultClassId(result, exam),
    });
  }

  if (errors.length > 0) {
    return { ok: false, code: 'invalid-results', message: 'one or more results are invalid', errors, rows, total: results.length, selected: selected.length };
  }
  return {
    ok: true,
    code: 'ready',
    rows,
    total: results.length,
    selected: selected.length,
    complete: selected.length,
    pending: 0,
    classes: [...new Set(selected.map((result) => resultClassId(result, exam)).filter(Boolean))],
  };
}

/**
 * Build the fixed six-column SIS CSV. Throws SISExportError when the batch is
 * not exportable. Uses the existing buildCsv() serializer.
 */
export function buildSISCsv({ results, exam, students = [], classId = null } = {}) {
  const evaluation = evaluateSISExport({ results, exam, students, classId });
  if (!evaluation.ok) {
    throw new SISExportError(evaluation.code, evaluation.message, evaluation);
  }
  const rows = evaluation.rows.map((row) => [
    row.roster_id, row.student_name, row.assessment_id,
    row.score, row.percent, row.submitted_at,
  ]);
  return {
    csv: buildCsv([SIS_COLUMNS, ...rows], { bom: true }),
    rowCount: rows.length,
    fileSuffix: classId || null,
  };
}

export function sisFileName(examId, classId = null) {
  const safeExam = String(examId ?? 'exam').replace(/[^A-Za-z0-9._-]+/g, '-');
  const safeClass = classId ? String(classId).replace(/[^A-Za-z0-9._-]+/g, '-') : null;
  return `zedu-sis-gradebook-${safeExam}${safeClass ? `-${safeClass}` : ''}.csv`;
}

export default {
  SIS_COLUMNS,
  SISExportError,
  evaluateSISExport,
  buildSISCsv,
  sisFileName,
};
