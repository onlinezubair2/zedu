// src/services/import-students.js
// Pure bulk student import logic for the class-scoped register (Task 10).
//
// Supports CSV and XLSX. The importer is deliberately tolerant about column
// names (aliases below) and produces one canonical result shape regardless of
// source format. It is also backward compatible with the legacy 3-column CSV
// (roll,name,classId).
//
// Convention: pure functions only. No DOM, no IndexedDB. The view reads the file
// and passes text/bytes; persistence (`putStudents`) happens through the App
// controller. Roll keys are canonicalized (six digits) so the roll doubles as the
// stable record key (D-034 idempotency: re-importing the same roll overwrites in
// place, never duplicates).

import ExcelJS from 'exceljs';
import { parseCsv } from '../utils/helpers.js';
import { canonicalRoll } from '../db/roll.js';

// Legacy CSV column names (kept for compatibility). New files may use the richer
// template columns (aliases below).
export const STUDENT_CSV_COLUMNS = ['roll', 'name', 'classId'];
// `roll` and a name source are always required. A name may come from a `name`
// column or from First + Last Name columns.
export const STUDENT_REQUIRED_COLUMNS = ['roll', 'name'];
export const STUDENT_IMPORT_ID = 'import-students';

// Header aliases (normalised to lower-case, whitespace/underscore stripped).
// Mirrors HEADER_ALIASES in answer-key-import.js.
const STUDENT_HEADER_ALIASES = {
  roll: ['roll', 'studentid', 'studentno', 'id', 'rollno', 'rollnumber'],
  classId: ['classid', 'class', 'classname', 'grade'],
  section: ['section'],
  firstName: ['firstname', 'first', 'givenname'],
  lastName: ['lastname', 'last', 'surname', 'familyname'],
  gender: ['gender', 'sex'],
  fatherName: ['fathername', 'father'],
  fatherWhatsapp: ['fatherwhatsapp', 'fatherphone', 'fathercontact', 'whatsapp'],
  guardianEmail: ['guardianemail', 'email', 'guardiancontact'],
  name: ['name', 'fullname', 'studentname'],
};

function normalizeHeader(raw) {
  return String(raw ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '');
}

// Map a header row to canonical field -> column index. Unknown columns ignored.
function mapStudentHeaders(headerCells) {
  const map = {};
  (headerCells ?? []).forEach((cell, idx) => {
    const norm = normalizeHeader(cell);
    if (!norm) return;
    for (const [field, aliases] of Object.entries(STUDENT_HEADER_ALIASES)) {
      if (aliases.includes(norm) && map[field] === undefined) {
        map[field] = idx;
        return;
      }
    }
  });
  return map;
}

// Detect student-import format from a filename. CSV or XLSX only.
export function detectStudentFormat(filename) {
  if (typeof filename !== 'string') return null;
  const m = /\.([a-z0-9]+)$/i.exec(filename.trim());
  if (!m) return null;
  const ext = m[1].toLowerCase();
  if (ext === 'csv') return 'csv';
  if (ext === 'xlsx' || ext === 'xls') return 'xlsx';
  return null;
}

// Trim a value to a string, or undefined when blank.
function cell(value) {
  if (value === undefined || value === null) return undefined;
  const s = String(value).trim();
  return s === '' ? undefined : s;
}

// Build a normalized student row from a header map + a raw cell row.
function rowFromCells(map, cells) {
  const pick = (field) => (map[field] === undefined ? undefined : cell(cells[map[field]]));
  const firstName = pick('firstName');
  const lastName = pick('lastName');
  const explicitName = pick('name');

  // Name derivation (priority): explicit Name column > First + Last > single.
  let name;
  if (explicitName) {
    name = explicitName;
  } else if (firstName && lastName) {
    name = `${firstName} ${lastName}`;
  } else if (firstName || lastName) {
    name = firstName || lastName;
  } else {
    name = undefined;
  }

  return {
    roll: pick('roll'),
    name,
    classId: pick('classId'),
    section: pick('section'),
    firstName,
    lastName,
    gender: pick('gender'),
    fatherName: pick('fatherName'),
    fatherWhatsapp: pick('fatherWhatsapp'),
    guardianEmail: pick('guardianEmail'),
  };
}

// Shared matrix -> normalized rows assembler (CSV and XLSX both use this).
// Returns { headers, rows }. Throws when the header cannot supply roll + a name
// source (so a mis-mapped file fails loudly rather than importing garbage).
export function assembleStudentsFromMatrix(matrix) {
  const all = Array.isArray(matrix) ? matrix : [];
  const headers = all[0] ?? [];
  const dataRows = all.slice(1);
  if ((headers ?? []).length < 2) {
    throw new Error('File must have a header row and at least one data column');
  }
  const map = mapStudentHeaders(headers);

  const hasNameSource = map.name !== undefined || map.firstName !== undefined
    || map.lastName !== undefined;
  if (map.roll === undefined) {
    throw new Error(`File must include a "${STUDENT_REQUIRED_COLUMNS[0]}" column`);
  }
  if (!hasNameSource) {
    throw new Error('File must include a "name" column or "First Name"/"Last Name" columns');
  }

  const rowsOut = [];
  for (const raw of dataRows) {
    const row = rowFromCells(map, raw ?? []);
    // Skip fully-blank lines.
    if (!row.roll && !row.name) continue;
    rowsOut.push(row);
  }
  return { headers: headers.map((h) => String(h ?? '').trim()), rows: rowsOut, map };
}

// Parse CSV text into normalized rows. Preserves the historical signature.
export function parseStudentsCsv(text) {
  if (typeof text !== 'string') {
    throw new Error('CSV content must be a string');
  }
  const { headers, rows, map } = assembleStudentsFromMatrix(parseCsv(text));
  void map;
  return { headers, rows };
}

// Read an XLSX workbook and return the first worksheet whose header recognises
// roll + a name source. Skips Instructions/Help sheets. Throws when none found.
export async function extractStudentsXlsx(bytes) {
  const wb = new ExcelJS.Workbook();
  const buffer = bytes instanceof Uint8Array
    ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    : bytes;
  await wb.xlsx.load(buffer);

  const candidates = [];
  wb.eachSheet((sheet) => {
    if (/instructions?|help/i.test(sheet.name)) return;
    candidates.push(sheet);
  });

  for (const sheet of candidates) {
    const matrix = [];
    const maxCol = sheet.columnCount || 0;
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const cells = [];
      for (let c = 1; c <= maxCol; c += 1) {
        const v = row.getCell(c).value;
        // ExcelJS rich-text / formula cells: take the plain result when present.
        cells.push(v && typeof v === 'object' && 'result' in v ? v.result : v);
      }
      matrix.push(cells);
    });
    if (matrix.length === 0) continue;
    const map = mapStudentHeaders(matrix[0]);
    const hasNameSource = map.name !== undefined || map.firstName !== undefined || map.lastName !== undefined;
    if (map.roll !== undefined && hasNameSource) {
      return assembleStudentsFromMatrix(matrix);
    }
  }
  throw new Error('No worksheet with recognisable student columns (Student ID / roll + name) was found');
}

// Classify normalized rows against existing ids and prior valid rows. Shared by
// the CSV and XLSX paths so both behave identically.
function classifyRows(rows, existingIds, opts = {}) {
  const existing = existingIds instanceof Set ? existingIds : new Set(existingIds ?? []);
  const knownClassIds = opts.knownClassIds instanceof Set
    ? opts.knownClassIds : (opts.knownClassIds ? new Set(opts.knownClassIds) : null);
  const classNameToId = opts.classNameToId instanceof Map ? opts.classNameToId : null;
  const fallbackClassId = opts.classId !== null && opts.classId !== undefined
    ? String(opts.classId) : undefined;

  const valid = [];
  const failed = [];
  const skipped = [];
  const duplicate = [];
  const seen = new Set();

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const rowNumber = i + 2; // 1-based, header is row 1

    let canonical;
    try {
      canonical = canonicalRoll(row.roll);
    } catch {
      failed.push({ roll: row.roll, name: row.name, row: rowNumber, error: 'invalidRoll' });
      continue;
    }

    if (!row.name) {
      failed.push({ roll: row.roll, name: row.name, row: rowNumber, error: 'missingName' });
      continue;
    }

    // Resolve the class id. A row's Class may be an id or a class name; when a
    // knownClassIds set is supplied, anything that resolves to neither is a hard
    // failure (unknownClass). Otherwise the row's own value, or the caller
    // fallback, is used.
    let rowClassId;
    if (row.classId !== undefined && row.classId !== null && String(row.classId).trim() !== '') {
      const raw = String(row.classId).trim();
      if (knownClassIds && knownClassIds.has(raw)) {
        rowClassId = raw;
      } else if (classNameToId && classNameToId.has(raw.toLowerCase())) {
        rowClassId = classNameToId.get(raw.toLowerCase());
      } else if (knownClassIds) {
        failed.push({ roll: row.roll, name: row.name, row: rowNumber, error: 'unknownClass', classId: raw });
        continue;
      } else {
        rowClassId = raw;
      }
    }
    const classId = rowClassId !== undefined ? rowClassId : fallbackClassId;

    if (existing.has(canonical)) {
      skipped.push({ roll: canonical, name: row.name, row: rowNumber });
      continue;
    }
    if (seen.has(canonical)) {
      duplicate.push({ roll: canonical, name: row.name, row: rowNumber });
      continue;
    }
    seen.add(canonical);

    // Optional fields are included only when present, so the IDB record stays
    // compact for the legacy CSV path.
    const student = { id: canonical, roll: canonical, name: row.name, classId };
    for (const field of ['section', 'firstName', 'lastName', 'gender', 'fatherName', 'fatherWhatsapp', 'guardianEmail']) {
      if (row[field] !== undefined) student[field] = row[field];
    }

    valid.push({ roll: canonical, name: row.name, row: rowNumber, student });
  }

  const summary = {
    total: rows.length,
    imported: valid.length,
    failed: failed.length,
    skipped: skipped.length,
    duplicate: duplicate.length,
  };
  return { rows: valid, failed, skipped, duplicate, summary };
}

// Classify a CSV text import. Preserves the historical signature.
export function classifyStudentsCsv(text, existingIds, opts = {}) {
  const { rows } = parseStudentsCsv(text);
  return classifyRows(rows, existingIds, opts);
}

// Classify an XLSX bytes import. Same result shape as classifyStudentsCsv.
export async function classifyStudentsXlsx(bytes, existingIds, opts = {}) {
  const { rows } = await extractStudentsXlsx(bytes);
  return classifyRows(rows, existingIds, opts);
}

export default {
  STUDENT_CSV_COLUMNS,
  STUDENT_REQUIRED_COLUMNS,
  STUDENT_IMPORT_ID,
  detectStudentFormat,
  assembleStudentsFromMatrix,
  parseStudentsCsv,
  extractStudentsXlsx,
  classifyStudentsCsv,
  classifyStudentsXlsx,
};
