// src/services/delivery.js
// P4.3 (plan/08 §8.3): the delivery layer that packages completed results for
// per-student hand-off.
//
// buildManifestCSV produces the manifest CSV that ships alongside the
// per-student PDF ZIP (reports.js buildPerStudentPDFs). One row per result,
// naming the student, their roster email, the per-student card filename the ZIP
// contains, the exam and the result date. The manifest is the index the ZIP
// comes with; the ZIP itself is produced by P1.6.
//
// This module stays free of PDF/zip/Excel deps so it is a pure, cheap CSV
// builder; the DOM-facing wiring (download / Web Share / D-033 relay) lives in
// the results view, not here (plan/03 §3.4).

import { buildCsv } from '../utils/helpers.js';
import { resultIsComplete } from './results.js';
import { studentCardFilename } from './result-card.js';

// Manifest column order, in the order the spec's Table 31 lists them:
// roll number, name, roster email, card filename, exam, date.
export const DELIVERY_MANIFEST_COLUMNS = [
  'rollNumber',
  'studentName',
  'rosterEmail',
  'cardFilename',
  'exam',
  'date',
];

// Normalise a result's date to a stable YYYY-MM-DD string for the manifest.
//
// This is deliberately timezone-stable: a date-only ISO string is preserved
// verbatim (parsing it as a Date and reformatting in UTC would shift the day by
// the viewer's offset), and a full timestamp emits its UTC calendar date so the
// manifest records the same day wherever it is opened. Non-date strings pass
// through trimmed so a caller-supplied value is preserved; an absent value
// renders as empty.
export function normalizeResultDate(value) {
  if (value === undefined || value === null) return '';
  const str = String(value).trim();
  if (str === '') return '';
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (isoDate) return str;
  const asDate = new Date(str);
  if (Number.isNaN(asDate.getTime())) return str;
  const yyyy = asDate.getUTCFullYear();
  const mm = String(asDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(asDate.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// Gate a results array on completeness (status = complete, with the same
// status-absent fallback as the reports layer) so the manifest and the report
// export agree on which students are included.
function gateResults(results) {
  const complete = [];
  const pending = [];
  for (const r of results) {
    const isComplete = r.status === 'complete' || (!r.status && resultIsComplete(r));
    if (isComplete) complete.push(r);
    else pending.push(r);
  }
  return { complete, pending };
}

// Spreadsheet formula injection guard (C1.9). A text field whose first
// significant character (after whitespace/control characters) is one of the
// spreadsheet formula leads is prefixed with an apostrophe so Excel/Calc treats
// it as text. This mirrors the D-085 SIS guard and is applied to every manifest
// text field.
const FORMULA_LEADS = new Set(['=', '+', '-', '@', '!', '$', '%', '^', '&', '(']);

function firstSignificantCharacter(value) {
  for (const character of value) {
    if (character.codePointAt(0) > 0x20) return character;
  }
  return '';
}

export function neutralizeFormula(value) {
  if (value === undefined || value === null) return '';
  const str = String(value);
  return FORMULA_LEADS.has(firstSignificantCharacter(str)) ? `'${str}` : str;
}

// Build a roll -> guardian email map from the student register. The register
// stores the roster contact as `guardianEmail`; `email` and `rosterEmail` are
// accepted as fallbacks for imported or legacy records.
export function rosterEmailsFromStudents(students = []) {
  const map = {};
  for (const student of students) {
    const roll = student?.roll ?? student?.rollNumber ?? student?.id;
    if (roll === undefined || roll === null) continue;
    const email = student?.guardianEmail ?? student?.email ?? student?.rosterEmail ?? '';
    if (email) map[String(roll)] = String(email);
  }
  return map;
}

// Detect two or more results that would produce the same card filename. The
// ZIP and manifest must never collapse one student's card onto another's.
export function findDuplicateCardFilenames(results = []) {
  const seen = new Map();
  const duplicates = new Set();
  for (const result of results) {
    const filename = studentCardFilename(result);
    if (seen.has(filename)) duplicates.add(filename);
    else seen.set(filename, true);
  }
  return [...duplicates];
}

// Build the delivery manifest CSV.
//   results       result records (must carry rollNumber, studentName, createdAt).
//   options.exam          exam context, written to the "exam" column.
//   options.rosterEmails  optional { rollNumber -> email } lookup, or a
//                         per-result `.rosterEmail` when a roll is absent.
//   options.includePending when true, pending-review results are included too.
// Returns an RFC 4180 CSV string (BOM-prefixed by buildCsv).
export function buildManifestCSV(results, { exam = {}, rosterEmails = {}, includePending = false } = {}) {
  if (!Array.isArray(results)) {
    throw new Error('buildManifestCSV requires an array of results');
  }
  const invalidIndex = results.findIndex((r) => !r || typeof r !== 'object');
  if (invalidIndex !== -1) {
    throw new Error(`buildManifestCSV received an invalid result record at index ${invalidIndex}`);
  }
  const { complete, pending } = gateResults(results);
  const rows = [...complete];
  if (includePending) {
    for (const r of pending) rows.push({ ...r, _pending: true });
  }

  const header = DELIVERY_MANIFEST_COLUMNS;
  const body = rows.map((r) => [
    neutralizeFormula(r.rollNumber ?? ''),
    neutralizeFormula(r.studentName ?? ''),
    neutralizeFormula(String(rosterEmails[r.rollNumber] ?? r.rosterEmail ?? '')),
    neutralizeFormula(studentCardFilename(r)),
    neutralizeFormula(exam.name ?? ''),
    neutralizeFormula(normalizeResultDate(r.createdAt ?? r.date ?? '')),
  ]);

  return buildCsv([header, ...body]);
}

export default {
  buildManifestCSV,
  DELIVERY_MANIFEST_COLUMNS,
  normalizeResultDate,
  neutralizeFormula,
  rosterEmailsFromStudents,
  findDuplicateCardFilenames,
};
