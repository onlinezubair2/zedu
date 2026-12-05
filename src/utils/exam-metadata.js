// src/utils/exam-metadata.js
// Shared constants and pure helpers for the universal-sheet metadata system
// (metadata schema M01). Used by the DB (exam-type defaults, occurrence
// allocation), the renderer, the decoder and the exam-profile UI.
//
// Everything here is pure and dependency-free so it can run in the browser, in
// the worker and under Node self-tests.

// Versions (D-053). The QR payload carries these; the decoder uses the metadata
// schema version to choose the correct block layout.
export const METADATA_SCHEMA_VERSION = 'M01';
export const TEMPLATE_VERSION = 'V01';
export const APP_ID = 'ZEDU';

// Paper Set and Section choices (A-Z).
export const PAPER_SET_CHOICES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const SECTION_CHOICES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// Examination Type codes 1-9. Defaults are editable by the teacher; a created
// examination snapshots the label it used (historical integrity).
export const EXAM_TYPE_CODES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const DEFAULT_EXAM_TYPES = [
  { code: 1, label: 'CATS — Continuous Assessment Tests' },
  { code: 2, label: 'Class Test' },
  { code: 3, label: 'Midterm' },
  { code: 4, label: 'Final Examination' },
  { code: 5, label: 'MOC' },
  { code: 6, label: 'Custom 6' },
  { code: 7, label: 'Custom 7' },
  { code: 8, label: 'Custom 8' },
  { code: 9, label: 'Custom 9' },
];

// Class/Semester direct choices 01-12.
export const CLASS_SEMESTER_CHOICES = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

// Date range supported by the sheet (restricted-tens encoding).
export const DATE_YEAR_MIN = 2026;
export const DATE_YEAR_MAX = 2040;

// Restricted-tens per-column bubble sets (M01 date encoding).
export const DATE_COLUMNS = {
  ddTens: [0, 1, 2, 3],
  ddUnits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  mmTens: [0, 1],
  mmUnits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  yyTens: [2, 3, 4],
  yyUnits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
};

export const META_REVIEW_REASONS = {
  MISSING: 'meta-missing',
  MULTIPLE: 'meta-multiple',
  INVALID_DATE: 'meta-invalid-date',
  INVALID_CLASS_SEMESTER: 'meta-invalid-class-semester',
  UNKNOWN_TYPE: 'meta-unknown-type',
  UNKNOWN_SET: 'meta-unknown-set',
  UNKNOWN_SECTION: 'meta-unknown-section',
  INVALID_SUBJECT: 'meta-invalid-subject',
  PROFILE_MISMATCH: 'meta-profile-mismatch',
  UNKNOWN_TEMPLATE: 'meta-unknown-template',
  UNSUPPORTED_SCHEMA: 'meta-unsupported-schema',
};

// --- Numeric field validation ---------------------------------------------

export function isValidExamNumber(n) {
  return Number.isInteger(n) && n >= 0 && n <= 99;
}

export function isValidSubjectCode(n) {
  return Number.isInteger(n) && n >= 0 && n <= 999;
}

export function isValidExamType(code) {
  return EXAM_TYPE_CODES.includes(Number(code));
}

export function isValidClassSemester(value) {
  return CLASS_SEMESTER_CHOICES.includes(String(value).padStart(2, '0'));
}

export function isValidPaperSet(letter) {
  return PAPER_SET_CHOICES.includes(String(letter).toUpperCase());
}

// --- Scrambled test-set number (01-99) ------------------------------------
// Answer-key "sets" are the scrambled test versions (formerly letters A-J).
// They are now numeric 01-99, printed on the sheet as a 2-column digit block.
export const SET_NUMBER_MIN = 1;
export const SET_NUMBER_MAX = 99;

/**
 * Normalise any legacy or numeric set value to a canonical '01'..'99' string.
 * Legacy letters map A->01, B->02, ... Z->26 (so old data keeps working).
 * Returns null when the value cannot be interpreted as a set number.
 * @param {string|number|null|undefined} value
 * @returns {string|null}
 */
export function normaliseSetNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const raw = String(value).trim();
  let n;
  if (/^[A-Za-z]$/.test(raw)) {
    n = raw.toUpperCase().charCodeAt(0) - 64; // A=1, B=2, ...
  } else if (/^\d+$/.test(raw)) {
    n = Number(raw);
  } else {
    return null;
  }
  if (!Number.isInteger(n) || n < SET_NUMBER_MIN || n > SET_NUMBER_MAX) return null;
  return String(n).padStart(2, '0');
}

/** True when a value is a valid set number in the 01-99 domain. */
export function isValidSetNumber(value) {
  return normaliseSetNumber(value) !== null;
}

// --- Test ID (3 digits, 000-999) ------------------------------------------
export const TEST_ID_MIN = 0;
export const TEST_ID_MAX = 999;

/**
 * Normalise a Test ID to a canonical 3-digit string ('000'..'999'). Returns
 * null for blank or non-numeric input so callers can fall back.
 * @param {string|number|null|undefined} value
 * @returns {string|null}
 */
export function normaliseTestId(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const raw = String(value).trim();
  if (!/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < TEST_ID_MIN || n > TEST_ID_MAX) return null;
  return String(n).padStart(3, '0');
}

/** True when a value is a valid Test ID in the 000-999 domain. */
export function isValidTestId(value) {
  return normaliseTestId(value) !== null;
}

export function isValidSection(letter) {
  return SECTION_CHOICES.includes(String(letter).toUpperCase());
}

// --- Date reconstruction + calendar validation ----------------------------

/**
 * Validate and normalise a date decoded from the restricted-tens columns.
 * Returns { ok, iso, dd, mm, yy, reason }.
 * @param {{ddTens:number, ddUnits:number, mmTens:number, mmUnits:number, yyTens:number, yyUnits:number}} d
 */
export function validateExamDate(d) {
  const dd = d.ddTens * 10 + d.ddUnits;
  const mm = d.mmTens * 10 + d.mmUnits;
  const yy = d.yyTens * 10 + d.yyUnits;
  const year = 2000 + yy;

  if (mm < 1 || mm > 12) return { ok: false, reason: 'invalid-month' };
  if (year < DATE_YEAR_MIN || year > DATE_YEAR_MAX) return { ok: false, reason: 'year-out-of-range' };

  // Real calendar validity, month lengths and leap years.
  const daysInMonth = new Date(Date.UTC(year, mm, 0)).getUTCDate();
  if (dd < 1 || dd > daysInMonth) return { ok: false, reason: 'invalid-day' };

  const iso = `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  return { ok: true, iso, dd, mm, yy, year };
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// --- Examination code construction ----------------------------------------

/**
 * Build the human-readable TYPE-NUMBER reference, e.g. "1-02".
 * @param {number} examType 1-9
 * @param {number} examNumber 00-99
 */
export function buildExamCode(examType, examNumber) {
  if (!isValidExamType(examType) || !isValidExamNumber(examNumber)) return null;
  return `${Number(examType)}-${String(examNumber).padStart(2, '0')}`;
}

/** Format a class/semester value as two digits. */
export function formatClassSemester(value) {
  const s = String(value ?? '').padStart(2, '0');
  return isValidClassSemester(s) ? s : null;
}

// --- TEST ID assignment from the exam profile (D-065) ----------------------
//
// When a teacher sets the exam profile (exam type + occurrence number), the app
// assigns a single TEST ID shared by every sheet of that exam. This is printed
// on the ADM sheet and pre-seeded into the exam-bound /scan path so students do
// not have to write (and the batch does not have to infer) a per-student TEST ID.
//
// Formula: TEST_ID = examType * 100 + examNumber, clamped to the 000-999 domain
// and zero-padded. Type 1..9 maps to the 100..999 band, so each (type, number)
// pair yields a distinct, stable, human-predictable id without manual entry.

/**
 * Derive the shared TEST ID (000-999) for an exam profile.
 * @param {{examType:number|0-9, examNumber:number|00-99}} profile
 * @returns {string|null} canonical '000'..'999', or null when the profile is
 *   invalid so callers can fall back to manual entry.
 */
export function deriveTestIdFromProfile(profile) {
  const examType = Number((profile || {}).examType);
  const examNumber = Number((profile || {}).examNumber);
  if (!isValidExamType(examType) || !isValidExamNumber(examNumber)) return null;
  const n = examType * 100 + examNumber;
  if (n < TEST_ID_MIN || n > TEST_ID_MAX) return null;
  return String(n).padStart(3, '0');
}

export default {
  METADATA_SCHEMA_VERSION,
  TEMPLATE_VERSION,
  APP_ID,
  PAPER_SET_CHOICES,
  SECTION_CHOICES,
  EXAM_TYPE_CODES,
  DEFAULT_EXAM_TYPES,
  CLASS_SEMESTER_CHOICES,
  DATE_YEAR_MIN,
  DATE_YEAR_MAX,
  DATE_COLUMNS,
  META_REVIEW_REASONS,
  isValidExamNumber,
  isValidSubjectCode,
  isValidExamType,
  isValidClassSemester,
  isValidPaperSet,
  isValidSection,
  SET_NUMBER_MIN,
  SET_NUMBER_MAX,
  normaliseSetNumber,
  isValidSetNumber,
  TEST_ID_MIN,
  TEST_ID_MAX,
  normaliseTestId,
  isValidTestId,
  validateExamDate,
  isLeapYear,
  buildExamCode,
  formatClassSemester,
  deriveTestIdFromProfile,
};
