// src/services/answer-key-import.js
// Multi-format answer-key import pipeline (Quick Scan answer-key workflow).
//
// Supported formats: CSV and XLSX. Every format is normalised into the SAME
// canonical answer-key structure the rest of the app uses — the `sets` array
// from answer-key-csv.js:
//   [{ set, testId, negative, negativeValue, questions:[{id,type,answerSheetColumn,answer}] }]
// so there is never a second, incompatible answer-key model.
//
// Pure/service functions only (no DOM, no IDB). File/text reading happens in the
// view; this module takes text/bytes and returns a canonical preview + issues.
//
// Convention (plan/03 §3.4): validation logic lives here, not in the view.

import ExcelJS from 'exceljs';
import {
  ANSWER_KEY_COLUMNS, parseAnswerKeyCsv,
} from './answer-key-csv.js';
import {
  normaliseSetNumber, normaliseTestId,
} from '../utils/exam-metadata.js';
import {
  BUILTIN_QUESTION_TYPES, validateQuestionType, isChoiceQuestion,
} from '../utils/types.js';

// ─── Format detection ────────────────────────────────────────────────────────

export const SUPPORTED_FORMATS = ['.csv', '.xlsx'];

/**
 * Detect file format from a filename extension. Returns a lowercase extension
 * without the dot, or null when unsupported.
 * @param {string} filename
 * @returns {'csv'|'xlsx'|null}
 */
export function detectFormat(filename) {
  if (typeof filename !== 'string') return null;
  const m = /\.([a-z0-9]+)$/i.exec(filename.trim());
  if (!m) return null;
  const ext = m[1].toLowerCase();
  if (ext === 'csv') return 'csv';
  if (ext === 'xlsx' || ext === 'xls') return 'xlsx';
  return null;
}

// ─── Canonical shape helpers ─────────────────────────────────────────────────

// Normalise a raw header row to the canonical field names or null. Accepts the
// exact canonical names (case/space-insensitive) plus a few common synonyms so
// AI- or human-authored sheets import reliably.
const HEADER_ALIASES = {
  set: ['set', 'setnumber', 'set#', 'setno', 'paper', 'version'],
  id: ['id', 'qid', 'qno', 'question', 'questionnumber', 'questionno', 'q'],
  type: ['type', 'questiontype', 'qtype'],
  answerSheetColumn: ['answersheetcolumn', 'column', 'answercolumn', 'omrcolumn', 'sheetcolumn', 'bubble'],
  answer: ['answer', 'key', 'correct', 'correctanswer', 'ans', 'value'],
  negative: ['negative', 'negativemarking', 'negative marks', 'penalty'],
  testId: ['testid', 'test', 'testno', 'paperid', 'form'],
  negativeValue: ['negativevalue', 'negativevalue', 'penaltyvalue', 'negativemarks', 'deduction'],
};

function canonicalHeader(raw) {
  const norm = String(raw ?? '').toLowerCase().replace(/[\s_]+/g, '').trim();
  if (norm === '') return null;
  for (const [canon, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.includes(norm)) return canon;
  }
  return null;
}

// Optional metadata columns captured into each question's meta{} object. These
// never affect the canonical lookup; a header can match at most one meta field.
const META_HEADER_ALIASES = {
  topic: ['topic'],
  subtopic: ['subtopic'],
  chapter: ['chapter'],
  difficulty: ['difficultylevel', 'difficulty'],
  bloomClass: ['bloomtaxonomyclass', 'bloomclass', 'bloom'],
  knowledgeDimension: ['knowledgedimension', 'knowledge'],
  tag7: ['tag7'],
  tag8: ['tag8'],
  tag9: ['tag9'],
  tag10: ['tag10'],
};

function canonicalMetaHeader(raw) {
  const norm = String(raw ?? '').toLowerCase().replace(/[\s_]+/g, '').trim();
  if (norm === '') return null;
  for (const [canon, aliases] of Object.entries(META_HEADER_ALIASES)) {
    if (aliases.includes(norm)) return canon;
  }
  return null;
}

// Map a row of header cells to canonical column -> index. Returns an object of
// { field: columnIndex } for fields found, the count of recognised canonical
// fields, and a metaMap of metaField -> columnIndex for recognised metadata.
function mapHeaders(headerCells) {
  const map = {};
  const metaMap = {};
  let recognised = 0;
  headerCells.forEach((cell, idx) => {
    const canon = canonicalHeader(cell);
    if (canon && map[canon] === undefined) {
      map[canon] = idx;
      recognised += 1;
      return;
    }
    const meta = canonicalMetaHeader(cell);
    if (meta && metaMap[meta] === undefined) {
      metaMap[meta] = idx;
    }
  });
  return { map, metaMap, recognised };
}

// A table is a recognisable answer-key table when it has the three required
// canonical fields (id, type, answerSheetColumn).
function hasRequiredFields(map) {
  return map.id !== undefined && map.type !== undefined && map.answerSheetColumn !== undefined;
}

// Convert a 2D array of cells (first row = header) into canonical rows. Rows that
// are entirely blank are skipped. Values are trimmed strings.
function rowsFromMatrix(matrix) {
  const nonEmpty = matrix.filter((r) => r.some((c) => String(c ?? '').trim() !== ''));
  if (nonEmpty.length === 0) return { rows: [], map: {}, metaMap: {}, recognised: 0, headerRow: null };
  const headerCells = nonEmpty[0].map((c) => String(c ?? '').trim());
  const { map, metaMap, recognised } = mapHeaders(headerCells);
  if (!hasRequiredFields(map)) {
    return { rows: [], map, metaMap, recognised, headerRow: headerCells, unrecognised: true };
  }
  const rows = [];
  for (let i = 1; i < nonEmpty.length; i++) {
    const cells = nonEmpty[i];
    if (cells.every((c) => String(c ?? '').trim() === '')) continue;
    const pick = (field) => (map[field] !== undefined ? String(cells[map[field]] ?? '').trim() : '');
    // Collect recognised metadata (trimmed; blank values omitted).
    const meta = {};
    let anyMeta = false;
    for (const [field, idx] of Object.entries(metaMap)) {
      const v = String(cells[idx] ?? '').trim();
      if (v !== '') { meta[field] = v; anyMeta = true; }
    }
    rows.push({
      set: pick('set'),
      id: pick('id'),
      type: pick('type'),
      answerSheetColumn: pick('answerSheetColumn'),
      answer: pick('answer'),
      negative: pick('negative'),
      testId: pick('testId'),
      negativeValue: pick('negativeValue'),
      meta: anyMeta ? meta : null,
      _rowIndex: i + 1,
      _raw: cells.map((c) => String(c ?? '').trim()),
    });
  }
  return { rows, map, metaMap, recognised, headerRow: headerCells };
}

// Assemble canonical `sets` from normalized raw rows (already field-keyed), with
// per-row validation. Returns { sets, issues }. A row with a blocking error is
// excluded from the set but recorded as an issue; blank answers are kept and
// flagged as incomplete warnings.
export function assembleSets(rawRows) {
  const issues = [];
  const groups = new Map();

  const addIssue = (severity, code, message, rowIndex) => {
    issues.push({ severity, code, message, rowIndex: rowIndex ?? null });
  };

  for (const row of rawRows) {
    const rowIndex = row._rowIndex ?? null;
    const setLabel = normaliseSetNumber(row.set) ?? '01';
    if (row.set !== '' && row.set !== undefined && normaliseSetNumber(row.set) === null) {
      addIssue('error', 'invalid-set', `Row ${rowIndex}: invalid set "${row.set}" (expected 01-99).`, rowIndex);
      continue;
    }
    const testIdLabel = normaliseTestId(row.testId);
    if (row.testId !== '' && row.testId !== undefined && testIdLabel === null) {
      addIssue('error', 'invalid-testid', `Row ${rowIndex}: invalid Test ID "${row.testId}" (expected 000-999).`, rowIndex);
      continue;
    }

    const type = String(row.type || '').trim();
    try {
      validateQuestionType(type);
    } catch (err) {
      addIssue('error', 'invalid-type', `Row ${rowIndex}: ${err.message}`, rowIndex);
      continue;
    }

    const idNum = Number(row.id);
    if (!Number.isInteger(idNum) || idNum < 1) {
      addIssue('error', 'invalid-id', `Row ${rowIndex}: invalid question id "${row.id}".`, rowIndex);
      continue;
    }
    const colNum = Number(row.answerSheetColumn);
    if (!Number.isInteger(colNum) || colNum < 1) {
      addIssue('error', 'invalid-column', `Row ${rowIndex}: invalid answer-sheet column "${row.answerSheetColumn}".`, rowIndex);
      continue;
    }

    const answer = row.answer === undefined || row.answer === null ? '' : String(row.answer).trim();
    if (answer !== '' && isChoiceQuestion(type)) {
      // Choice answers must be a letter within the option range (A..).
      const expected = /^MCQ_(\d+)$/.exec(type);
      const maxLetter = expected ? Number(expected[1]) : 2;
      const letters = /^[A-Za-z]+$/.test(answer);
      if (!letters) {
        addIssue('warning', 'answer-not-letter', `Row ${rowIndex}: answer "${answer}" is not a letter for ${type}.`, rowIndex);
      } else if (answer.toUpperCase().charCodeAt(0) - 64 > maxLetter) {
        addIssue('warning', 'answer-out-of-range', `Row ${rowIndex}: answer "${answer}" exceeds ${type} options.`, rowIndex);
      }
    }
    if (answer === '') {
      addIssue('warning', 'blank-answer', `Row ${rowIndex}: question ${idNum} has a blank answer (incomplete).`, rowIndex);
    }

    const groupKey = `${setLabel}|${testIdLabel ?? ''}`;
    let group = groups.get(groupKey);
    if (!group) {
      group = { set: setLabel, testId: testIdLabel, negative: false, negativeValue: null, questions: [], _meta: {} };
      groups.set(groupKey, group);
    }

    // Negative marking metadata (first non-empty wins per set; conflicting values
    // across rows of a set are flagged).
    if (row.negative !== '' && row.negative !== undefined) {
      const flag = row.negative === true || row.negative === 'true' || row.negative === '1';
      if (group._meta.negative !== undefined && group._meta.negative !== flag) {
        addIssue('warning', 'conflicting-negative', `Set ${setLabel}: conflicting negative-marking flags.`, rowIndex);
      }
      group._meta.negative = flag;
      if (flag) group.negative = true;
    }
    if (row.negativeValue !== '' && row.negativeValue !== undefined) {
      const v = Number(row.negativeValue);
      if (!Number.isFinite(v) || v < 0) {
        addIssue('error', 'invalid-negative-value', `Row ${rowIndex}: invalid negative value "${row.negativeValue}".`, rowIndex);
      } else {
        if (group._meta.negativeValue !== undefined && group._meta.negativeValue !== v) {
          addIssue('warning', 'conflicting-negative-value', `Set ${setLabel}: conflicting negative values.`, rowIndex);
        }
        group._meta.negativeValue = v;
        group.negativeValue = v;
        if (v > 0) group.negative = true;
      }
    }

    // Duplicate question id within a set.
    if (group.questions.some((q) => q.id === idNum)) {
      addIssue('error', 'duplicate-id', `Set ${setLabel}: duplicate question id ${idNum}.`, rowIndex);
      continue;
    }

    group.questions.push({ id: idNum, type, answerSheetColumn: colNum, answer, meta: normalizeMeta(row.meta) });
  }

  const sets = [...groups.values()].map((g) => {
    const { _meta, ...rest } = g;
    void _meta;
    return rest;
  });
  return { sets, issues };
}

// A meta object is kept only when it has at least one non-empty key; otherwise
// it is null (never persist empty {}) (Rev4 §2.4 / spec).
function normalizeMeta(meta) {
  if (!meta || typeof meta !== 'object') return null;
  const keys = Object.keys(meta).filter((k) => String(meta[k] ?? '').trim() !== '');
  if (keys.length === 0) return null;
  const out = {};
  for (const k of keys) out[k] = String(meta[k]).trim();
  return out;
}

// ─── CSV ─────────────────────────────────────────────────────────────────────

export function extractCsv(text) {
  const sets = parseAnswerKeyCsv(text);
  // Re-run structural validation over the parsed sets so CSV and XLSX share one
  // issue vocabulary (parseAnswerKeyCsv throws on truly malformed CSV).
  const { issues } = validateSets(sets);
  return { sets, issues, format: 'csv' };
}

// ─── XLSX ────────────────────────────────────────────────────────────────────

/**
 * Read an XLSX workbook from bytes and extract the answer-key table.
 * Prefers a worksheet named "Answer Key"; else the first sheet with the required
 * canonical headers. Ignores "Instructions". Never silently accepts a workbook
 * with no recognisable table.
 * @param {ArrayBuffer|Uint8Array} bytes
 * @returns {Promise<{sets:Array, issues:Array, format:'xlsx'}>}
 */
export async function extractXlsx(bytes) {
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
  // Prefer the sheet explicitly named "Answer Key".
  candidates.sort((a, b) => {
    const aKey = /answer\s*key/i.test(a.name) ? 0 : 1;
    const bKey = /answer\s*key/i.test(b.name) ? 0 : 1;
    return aKey - bKey;
  });

  let matrix = null;
  let chosen = null;
  for (const sheet of candidates) {
    const m = sheetToMatrix(sheet);
    const { map } = mapHeaders(m.length ? m[0].map((c) => String(c ?? '')) : []);
    if (hasRequiredFields(map)) { matrix = m; chosen = sheet; break; }
  }
  if (!matrix) {
    return {
      sets: [],
      issues: [{ severity: 'error', code: 'no-answer-key-sheet', message: 'No worksheet with a recognisable answer-key header (id, type, answerSheetColumn) was found.', rowIndex: null }],
      format: 'xlsx',
    };
  }

  const { rows } = rowsFromMatrix(matrix);
  const { sets, issues } = assembleSets(rows);
  if (sets.length === 0) {
    issues.push({ severity: 'error', code: 'empty-table', message: `Worksheet "${chosen.name}" produced no valid answer-key rows.`, rowIndex: null });
  }
  return { sets, issues, format: 'xlsx' };
}

// ExcelJS worksheet -> 2D array of cell values (text/number/formula-result).
function sheetToMatrix(sheet) {
  const matrix = [];
  const maxCol = sheet.columnCount || 0;
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const cells = [];
    for (let c = 1; c <= maxCol; c++) {
      const cell = row.getCell(c);
      cells.push(cell.value);
    }
    matrix.push(cells);
  });
  return matrix;
}

// ─── Validation (post-assembly) ──────────────────────────────────────────────

/**
 * Validate already-assembled canonical sets. Returns { issues, counts }.
 * Structural row issues are produced during assembly; this adds set-level checks
 * and the summary counts used by the preview.
 * @param {Array} sets
 * @returns {{ issues:Array, counts:{sets:number, questions:number} }}
 */
export function validateSets(sets) {
  const issues = [];
  let questions = 0;
  for (const set of sets || []) {
    if (!Array.isArray(set.questions) || set.questions.length === 0) {
      issues.push({ severity: 'error', code: 'empty-set', message: `Set ${set.set} has no questions.`, rowIndex: null });
      continue;
    }
    questions += set.questions.length;
    for (const q of set.questions) {
      if (q.answer === '' || q.answer === undefined || q.answer === null) {
        issues.push({ severity: 'warning', code: 'blank-answer', message: `Set ${set.set} question ${q.id} has a blank answer (incomplete).`, rowIndex: null });
      }
      // Normalise an empty meta object to null (never persist {}).
      if (q.meta && typeof q.meta === 'object' && Object.keys(q.meta).length === 0) {
        q.meta = null;
      }
    }
  }
  if (!sets || sets.length === 0) {
    issues.push({ severity: 'error', code: 'no-sets', message: 'No answer-key sets were detected.', rowIndex: null });
  }
  return { issues, counts: { sets: (sets || []).length, questions } };
}

// ─── Unified entry point ─────────────────────────────────────────────────────

/**
 * Extract an answer key from a file, dispatching by format.
 * @param {{ name:string, format?:string, text?:string, bytes?:Uint8Array|ArrayBuffer }} input
 *   Provide `text` for CSV, or `bytes` for XLSX.
 * @returns {Promise<{ ok:boolean, format:string, sets:Array, issues:Array,
 *                     counts:{sets:number,questions:number} }>}
 */
export async function extractAnswerKey(input) {
  const format = input.format || detectFormat(input.name);
  if (!format) {
    return {
      ok: false, format: 'unknown', sets: [], issues: [{ severity: 'error', code: 'unsupported-format', message: `Unsupported file type. Supported: ${SUPPORTED_FORMATS.join(', ')}.`, rowIndex: null }],
      counts: { sets: 0, questions: 0 },
    };
  }
  let result;
  try {
    if (format === 'csv') {
      result = extractCsv(input.text ?? '');
    } else if (format === 'xlsx') {
      result = await extractXlsx(input.bytes);
    }
  } catch (err) {
    return {
      ok: false, format, sets: [], counts: { sets: 0, questions: 0 },
      issues: [{ severity: 'error', code: 'parse-error', message: err.message || String(err), rowIndex: null }],
    };
  }

  const { issues: setIssues, counts } = validateSets(result.sets);
  const issues = [...(result.issues || []), ...setIssues];
  // Deduplicate blank-answer warnings introduced by both passes.
  const seen = new Set();
  const deduped = issues.filter((i) => {
    const k = `${i.severity}|${i.code}|${i.message}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const hasError = deduped.some((i) => i.severity === 'error');
  return {
    ok: !hasError && result.sets.length > 0,
    format,
    sets: result.sets,
    issues: deduped,
    counts: { sets: counts.sets, questions: counts.questions },
  };
}

// ─── AI prompt ───────────────────────────────────────────────────────────────

/**
 * Build the canonical AI answer-key generation prompt with the exact schema and
 * the supported question types. Returned as a single string for the clipboard.
 * @returns {string}
 */
export function buildAiPrompt() {
  const cols = ANSWER_KEY_COLUMNS.join(',');
  return [
    'You are helping a teacher prepare an answer key for the Zedu OMR exam-grading app.',
    '',
    'TASK',
    'Read the supplied question paper / marking scheme / source answer key and extract only the correct answers that are clearly stated in that source.',
    'Never guess or fabricate an answer. If a correct answer is missing, ambiguous or contradictory, leave the answer cell blank and list that question id under "UNRESOLVED" at the very end, outside the CSV.',
    '',
    'OUTPUT FORMAT (STRICT)',
    `Produce a single CSV with EXACTLY these columns, in this exact order:\n${cols}`,
    'Do NOT add extra columns, question text, explanations, Markdown fences, or commentary inside the CSV.',
    'Use standard CSV quoting: wrap any field containing a comma, quote, or line break in double quotes and double inner quotes.',
    '',
    'COLUMN MEANINGS',
    '- set: answer set / paper version, numeric 01-99. Use the SAME value on every row of a set.',
    '- id: question number, a positive integer, unique within its set. Preserve the original paper numbering.',
    '- type: the Zedu question type. Use only one of these exact identifiers:',
    `    ${BUILTIN_QUESTION_TYPES.join(', ')}`,
    '- answerSheetColumn: numeric OMR column that the scanner reads for this question (1-based). Keep it ascending across the paper unless the source states otherwise.',
    '- answer: the correct answer. For MCQ_* use a single option letter (A, B, C, ...). For TRUE_FALSE use T or F. For NUMERICAL/DECIMAL use the number. Leave blank only when genuinely unknown.',
    '- negative: negative-marking flag for the set (true or false). Write it on the first row of a set; leave blank elsewhere.',
    '- testId: Test / paper id (000-999), same for all rows of a set. Leave blank if not applicable.',
    '- negativeValue: deduction per wrong answer when negative marking is on (e.g. 0.25). Leave blank otherwise.',
    '',
    'RULES',
    '1. Preserve multiple sets and their Test IDs if the source has more than one version.',
    '2. Never invent an answer; blank + UNRESOLVED is always preferred to a guess.',
    '3. Validate that question ids are unique within each set and that no question number is skipped silently.',
    '4. Output ONLY the CSV first, then an "UNRESOLVED" section listing any blank-question ids and why.',
    '',
    'INPUTS (fill these in before sending to your assistant)',
    '- Exam name: <fill in>',
    '- Number of questions: <fill in or "unknown">',
    '- Question types: <e.g. MCQ_4, or list per section>',
    '- Number of answer sets: <fill in>',
    '- Test ID (if known): <fill in>',
    '- Negative marking: <true/false and per-wrong value>',
    '- Source (paste the question paper / answer key here):',
    '  <paste source material>',
    '- Any special teacher instructions: <fill in>',
  ].join('\n');
}

export default {
  SUPPORTED_FORMATS,
  detectFormat,
  assembleSets,
  validateSets,
  extractCsv,
  extractXlsx,
  extractAnswerKey,
  buildAiPrompt,
};
