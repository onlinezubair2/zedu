// src/services/import-students.js
// Pure CSV import logic for the class-scoped register (Task 10).
//
// Convention: pure functions only. No DOM, no IndexedDB. The view reads the
// parsed rows and passes them to an App method that persists them; the DB layer
// runs the batch in a single transaction. Roll keys are canonicalized (six
// digits) so the roll doubles as the stable record key, matching addStudent.

import { parseCsv } from '../utils/helpers.js';
import { canonicalRoll } from '../db/roll.js';

// CSV column names. roll and name are required; classId is optional and lets a
// single file add students to several classes at once (falling back to the
// caller-supplied classId when the column is absent).
export const STUDENT_CSV_COLUMNS = ['roll', 'name', 'classId'];
export const STUDENT_REQUIRED_COLUMNS = ['roll', 'name'];
// Idempotent: the roll is the record key, so re-importing the same roll never
// creates a duplicate (D-034).
export const STUDENT_IMPORT_ID = 'import-students';

// Case-insensitive, whitespace-trimmed lookup of a column by display name.
function columnIndex(headers, name) {
  const lower = (headers ?? []).map((h) => String(h ?? '').trim().toLowerCase());
  return lower.indexOf(name.toLowerCase());
}

// Parse CSV text into a header row plus normalized rows: { roll, name, classId }
// with surrounding whitespace trimmed and missing columns as undefined.
export function parseStudentsCsv(text) {
  if (typeof text !== 'string') {
    throw new Error('CSV content must be a string');
  }
  const all = parseCsv(text);
  const headers = all[0] ?? [];
  const dataRows = all.slice(1);
  if ((headers ?? []).length < 2) {
    throw new Error('CSV must have a header row and at least one data column');
  }

  const rollIndex = columnIndex(headers, 'roll');
  const nameIndex = columnIndex(headers, 'name');
  if (rollIndex === -1 || nameIndex === -1) {
    throw new Error(`CSV must include "${STUDENT_REQUIRED_COLUMNS.join('", "')}" columns`);
  }
  const classIdIndex = columnIndex(headers, 'classId');

  const rowsOut = [];
  for (const raw of dataRows) {
    const roll = (rollIndex === -1 ? undefined : raw[rollIndex]) ?? undefined;
    const name = (nameIndex === -1 ? undefined : raw[nameIndex]) ?? undefined;
    const classId = classIdIndex === -1 ? undefined : raw[classIdIndex];
    if (
      (roll === undefined || roll === '' || String(roll).trim() === '') &&
      (name === undefined || name === '' || String(name).trim() === '')
    ) {
      continue; // blank line: nothing to import, not an error
    }
    rowsOut.push({
      roll: roll === undefined || String(roll).trim() === '' ? undefined : String(roll).trim(),
      name: name === undefined || String(name).trim() === '' ? undefined : String(name).trim(),
      classId: classId === undefined || String(classId).trim() === '' ? undefined : String(classId).trim(),
    });
  }

  return { headers, rows: rowsOut };
}

// Classify each parsed row against the existing rolls and prior valid rows.
//
// Per-row precedence (Task 10 §10.4):
//   (a) roll fails canonicalization         -> failed
//   (b) roll already exists in the class     -> skipped (never overwrite)
//   (c) roll matches an earlier valid row in this file -> duplicate
//   (d) otherwise -> valid/imported
//
// opts.classId is the class for the import; a row's own classId column overrides
// it when present.
//
// Returns:
//   rows            valid rows, each { roll, name, row, student } (student is
//                   the canonical { id, roll, name, classId } to insert)
//   failed          { roll, name, row, error }
//   skipped         { roll, name, row }
//   duplicate       { roll, name, row }
//   summary         { total, imported, failed, skipped, duplicate }
export function classifyStudentsCsv(text, existingIds, opts = {}) {
  const existing = existingIds instanceof Set ? existingIds : new Set(existingIds ?? []);
  const { rows } = parseStudentsCsv(text);

  const valid = [];
  const failed = [];
  const skipped = [];
  const duplicate = [];
  const seen = new Set();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNumber = i + 2; // 1-based, header is row 1
    const roll = row.roll;
    const name = row.name;
    const rowClassId = row.classId;
    const classId = opts.classId !== null && opts.classId !== undefined ? String(opts.classId) : undefined;

    let canonical;
    try {
      canonical = canonicalRoll(roll);
    } catch {
      failed.push({ roll, name, row: rowNumber, error: 'invalidRoll' });
      continue;
    }

    if (!name) {
      failed.push({ roll, name, row: rowNumber, error: 'missingName' });
      continue;
    }

    // Existing rolls win: never overwrite a student already in the class.
    if (existing.has(canonical)) {
      skipped.push({ roll: canonical, name, row: rowNumber });
      continue;
    }
    if (seen.has(canonical)) {
      duplicate.push({ roll: canonical, name, row: rowNumber });
      continue;
    }

    seen.add(canonical);
    valid.push({
      roll: canonical,
      name,
      row: rowNumber,
      student: {
        id: canonical,
        roll: canonical,
        name,
        classId: rowClassId !== null && rowClassId !== undefined ? String(rowClassId) : classId,
      },
    });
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
