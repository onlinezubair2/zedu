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

// Build the delivery manifest CSV.
//   results       result records (must carry rollNumber, studentName, createdAt).
//   options.exam          exam context, written to the "exam" column.
//   options.rosterEmails  optional { rollNumber -> email } lookup, or a
//                         per-result `.rosterEmail` when a roll is absent.
//   options.includePending when true, pending-review results are included too.
// Returns an RFC 4180 CSV string (BOM-prefixed by buildCsv).
export function buildManifestCSV(results, { exam = {}, rosterEmails = {}, includePending = false } = {}) {
  const { complete, pending } = gateResults(results);
  const rows = [...complete];
  if (includePending) {
    for (const r of pending) rows.push({ ...r, _pending: true });
  }

  const header = DELIVERY_MANIFEST_COLUMNS;
  const body = rows.map((r) => [
    r.rollNumber ?? '',
    r.studentName ?? '',
    String(rosterEmails[r.rollNumber] ?? r.rosterEmail ?? ''),
    studentCardFilename(r),
    exam.name ?? '',
    normalizeResultDate(r.createdAt ?? r.date ?? ''),
  ]);

  return buildCsv([header, ...body]);
}

export default {
  buildManifestCSV,
  DELIVERY_MANIFEST_COLUMNS,
  normalizeResultDate,
};
