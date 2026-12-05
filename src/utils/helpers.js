// src/utils/helpers.js
// Parsers and CSV helpers shared across the grading engine (P1.1).
//
// parseCsv is a strict RFC 4180 reader: it strips a leading BOM, tolerates CRLF
// or LF line endings, and honours quoted fields (embedded commas, quotes and
// newlines). parseCsvWithSchema layers a { required, optional } header contract
// on top of it and coerces the id-type columns to numbers.
//
// Convention (plan/03 §3.4): pure functions only, no DOM, no IndexedDB.

import { ValidationError } from './types.js';

export function parseCsv(text) {
  if (typeof text !== 'string') {
    throw new ValidationError('parseCsv expects a string');
  }
  // Strip a leading BOM so the first header is clean.
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ',') {
      row.push(field);
      field = '';
      i += 1;
      continue;
    }
    if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
      continue;
    }
    if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }
  // Flush a row left open by a missing trailing newline.
  if (row.length > 0 || field !== '') {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

// Round a score to six decimals without floating-point drift (P1.3). All score
// arithmetic in the scoring engine goes through this: multiply by 1e6, round to
// an integer, divide back. parseFloat / toFixed are never used for scores, so
// repeated 0.1-style additions stay exact.
export function roundMarks(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  return Math.round(value * 1e6) / 1e6;
}

// Build an RFC 4180 CSV string (rows of arrays). Fields that contain a comma,
// quote, CR or LF are quoted and inner quotes doubled. BOM is prepended by
// default so spreadsheet viewers detect the encoding.
export function buildCsv(rows, { bom = true } = {}) {
  const lines = rows.map((row) => row.map(escapeCsvField).join(',')).filter((line) => line.length > 0);
  return (bom ? '\uFEFF' : '') + lines.join('\r\n');
}

export function escapeCsvField(value) {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Parse CSV through a header schema.
//   schema.required  array of column names that must be present and non-empty.
//   schema.optional  object of columnName -> default, OR an array of names that
//                    are skipped (defaulted to null) when absent.
// Returns { headers, rows, missing }. Throws if any required column is absent
// or left empty in a data row.
export function parseCsvWithSchema(text, schema = {}) {
  const rows = parseCsv(text);
  if (rows.length === 0) {
    throw new ValidationError('CSV is empty');
  }
  const headers = rows[0].map((h) => h.trim());
  const index = new Map();
  headers.forEach((h, i) => {
    if (h !== '' && !index.has(h)) index.set(h, i);
  });

  const required = Array.isArray(schema.required) ? schema.required : [];
  const missingRequired = required.filter((col) => !index.has(col));
  if (missingRequired.length > 0) {
    throw new ValidationError(`Missing required column(s): ${missingRequired.join(', ')}`);
  }

  const defaults = {};
  const optionalNames = [];
  if (Array.isArray(schema.optional)) {
    for (const col of schema.optional) optionalNames.push(col);
  } else if (schema.optional && typeof schema.optional === 'object') {
    for (const [col, def] of Object.entries(schema.optional)) {
      defaults[col] = def;
      optionalNames.push(col);
    }
  }

  const body = rows.slice(1).filter((r) => r.length > 0 && r.some((c) => c.trim() !== ''));
  const out = [];
  for (const raw of body) {
    const row = {};
    for (const [key, idx] of index) {
      row[key] = raw[idx] ?? '';
    }
    for (const col of required) {
      if (row[col] === undefined || String(row[col]).trim() === '') {
        throw new ValidationError(`Empty value for required column "${col}"`);
      }
    }
    for (const col of Object.keys(row)) {
      const v = row[col];
      const isKnownNumeric = /^(id|number|questionNumber|answerSheetColumn|marks)$/.test(col);
      const isOptional = optionalNames.includes(col);
      if (
        typeof v === 'string' &&
        v.trim() !== '' &&
        (isKnownNumeric || isOptional) &&
        /^-?\d+(?:\.\d+)?$/.test(v.trim())
      ) {
        row[col] = Number(v.trim());
      }
    }
    for (const col of optionalNames) {
      if (row[col] === undefined || String(row[col]).trim() === '') {
        row[col] = defaults[col] ?? null;
      }
    }
    out.push(row);
  }
  return { headers, rows: out, missing: missingRequired };
}

export default {
  parseCsv,
  buildCsv,
  escapeCsvField,
  parseCsvWithSchema,
  roundMarks,
};
