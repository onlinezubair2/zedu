// src/services/question-import.js
// Unified question-source import (Rev4 Q1.2, §7). CSV, XLSX and DOCX all feed
// ONE canonical preview model and ONE pending-question structure; PDF/DOC/image
// are rejected with a named `unsupported-format` error. Parsing never persists:
// the caller (view -> App.importQuestions) saves pending records only after the
// teacher explicitly confirms.
//
// Pure/service functions only: file/text reading happens in the view; here we
// take text/bytes and return { ok, format, mapping, counts, questions, issues }.
import ExcelJS from 'exceljs';
import { parseCsv } from '../utils/helpers.js';
import { extractDocxText } from './question-docx-import.js';
import {
  assignQuestionIdentity, validateQuestion,
} from '../utils/question-schema.js';
import { isChoiceQuestion } from '../utils/types.js';

export const SUPPORTED_QUESTION_FORMATS = ['.csv', '.xlsx', '.docx'];
export const UNSUPPORTED = {
  pdf: 'pdf', doc: 'doc', image: 'image',
};

/**
 * Detect a question-source format from a filename. Returns 'csv'|'xlsx'|'docx'
 * or null. PDF/DOC/images return a sentinel so callers can show the specific
 * unsupported-format message.
 * @param {string} filename
 * @returns {'csv'|'xlsx'|'docx'|'pdf'|'doc'|'image'|null}
 */
export function detectQuestionFormat(filename) {
  if (typeof filename !== 'string') return null;
  const m = /\.([a-z0-9]+)$/i.exec(filename.trim());
  if (!m) return null;
  const ext = m[1].toLowerCase();
  if (ext === 'csv') return 'csv';
  if (ext === 'xlsx' || ext === 'xls') return 'xlsx';
  if (ext === 'docx') return 'docx';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'doc') return 'doc';
  if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'tif', 'tiff', 'webp', 'heic'].includes(ext)) return 'image';
  return null;
}

function unsupportedResult(format) {
  const why = format === 'pdf'
    ? 'PDF question sources are not supported; export to CSV, XLSX or DOCX first.'
    : format === 'doc'
      ? 'Legacy .doc is not supported; convert to .docx outside the app first.'
      : format === 'image'
        ? 'Image/photo question sources are not supported in this release.'
        : `Unsupported file type. Supported: ${SUPPORTED_QUESTION_FORMATS.join(', ')}.`;
  return {
    ok: false,
    format: format || 'unknown',
    mapping: {},
    mappingCandidates: [],
    inference: { summary: '', requiresConfirmation: false },
    counts: { total: 0, valid: 0, errors: 1, warnings: 0, bySection: {}, byType: {} },
    questions: [],
    issues: [{ severity: 'error', code: 'unsupported-format', message: why, rowIndex: null }],
    strippedLabels: [],
    duplicateMatches: [],
  };
}

// ─── Header mapping ─────────────────────────────────────────────────────────
// Canonical question columns and aliases. One column per option (optionA..E).
const CANONICAL = [
  'itemId', 'type', 'stem', 'section', 'subject', 'marks', 'answer',
  'shuffle', 'groupId', 'difficulty',
  'optionA', 'optionB', 'optionC', 'optionD', 'optionE',
];

const HEADER_ALIASES = {
  itemId: ['itemid', 'item', 'questionid', 'qid', 'id'],
  type: ['type', 'questiontype', 'qtype'],
  stem: ['stem', 'question', 'questiontext', 'text', 'prompt'],
  section: ['section', 'part'],
  subject: ['subject', 'course', 'topic'],
  marks: ['marks', 'mark', 'points', 'score'],
  answer: ['answer', 'correct', 'correctanswer', 'key', 'ans'],
  shuffle: ['shuffle', 'shufflepolicy'],
  groupId: ['groupid', 'group', 'passage'],
  difficulty: ['difficulty', 'difficultytag', 'level'],
  optionA: ['optiona', 'a', 'opta', 'choicea'],
  optionB: ['optionb', 'b', 'optb', 'choiceb'],
  optionC: ['optionc', 'c', 'optc', 'choicec'],
  optionD: ['optiond', 'd', 'optd', 'choiced'],
  optionE: ['optione', 'e', 'opte', 'choicee'],
};

function normHeader(h) {
  return String(h ?? '').trim().toLowerCase().replace(/[\s_\-()]/g, '');
}

/**
 * Detect the header mapping from a header row. Returns
 * { mapping: canonicalField -> columnIndex, unknown: string[] }.
 */
export function detectHeaderMapping(headerRow) {
  const mapping = {};
  const unknown = [];
  (headerRow ?? []).forEach((h, i) => {
    const n = normHeader(h);
    if (!n) return;
    let matched = null;
    for (const field of CANONICAL) {
      if ((HEADER_ALIASES[field] || []).includes(n)) { matched = field; break; }
    }
    if (matched && mapping[matched] === undefined) {
      mapping[matched] = i;
    } else if (!matched) {
      unknown.push(String(h));
    }
  });
  return { mapping, unknown };
}

// ─── Row → question ─────────────────────────────────────────────────────────

const OPTION_FIELDS = ['optionA', 'optionB', 'optionC', 'optionD', 'optionE'];

// Conservative label stripping: remove a leading "A)" / "A." / "(A)" from an
// option cell only when it matches the column's implied label; remove a leading
// "Q4." / "4." from the stem only when it matches the row number. Every stripped
// token is reported.
function stripOptionLabel(text, letter, stripped) {
  const s = String(text ?? '');
  const re = new RegExp(`^\\s*\\(?${letter}\\)?[.):]\\s*`, 'i');
  const m = re.exec(s);
  if (m) {
    stripped.push({ field: `option${letter}`, removed: m[0].trim(), from: s });
    return s.slice(m[0].length);
  }
  return s;
}

function stripStemNumber(text, stripped) {
  const s = String(text ?? '');
  // Strip a leading "Q4." / "4." only when it is a plausible sequential label
  // (any positive integer). Reported so the teacher sees every stripped token.
  const m = /^\s*Q?\.?\s*(\d+)[.):]\s*/i.exec(s);
  if (m) {
    stripped.push({ field: 'stem', removed: m[0].trim(), from: s });
    return s.slice(m[0].length);
  }
  return s;
}

function answerLettersToOptionIndexes(answer, optionCount) {
  const raw = String(answer ?? '').trim();
  if (!raw) return [];
  const idx = [];
  for (const ch of raw.split(/[,;/\s+|]+/).filter(Boolean)) {
    const up = ch.toUpperCase();
    if (/^[A-Z]$/.test(up)) {
      const n = up.charCodeAt(0) - 64;
      if (n >= 1 && n <= optionCount) idx.push(n - 1);
    }
  }
  return [...new Set(idx)];
}

// Resolve a TRUE_FALSE answer (word or T/F) to an option index by matching the
// declared option text, then by T/F convention (True=0, False=1).
function resolveTruthAnswer(answer, options) {
  const raw = String(answer ?? '').trim().toLowerCase();
  if (!raw) return [];
  const byText = options.findIndex((o) => String(o.text).trim().toLowerCase() === raw);
  if (byText >= 0) return [byText];
  if (raw === 't' || raw === 'true') return [0];
  if (raw === 'f' || raw === 'false') return [1];
  return [];
}

/**
 * Build a question draft from a mapped row (object keyed by canonical field
 * index accessor already applied). Returns { draft, errors, warnings }.
 */
function buildQuestionFromRow(row, rowNumber, stripped) {
  const errors = [];
  const warnings = [];
  const stem = stripStemNumber(row.stem, stripped) ?? '';
  if (!String(stem).trim()) errors.push({ code: 'missing-stem', message: 'missing stem' });

  // Options in column order, preserving order and stripping matching labels.
  const options = [];
  for (let i = 0; i < OPTION_FIELDS.length; i += 1) {
    const letter = String.fromCharCode(65 + i);
    const raw = row[OPTION_FIELDS[i]];
    if (raw === undefined || raw === null || String(raw).trim() === '') continue;
    const text = stripOptionLabel(raw, letter, stripped).trim();
    if (!text) continue;
    options.push({ defaultLabel: letter, text });
  }

  // Type inference (safe evidence): explicit type wins; else option count.
  let type = String(row.type ?? '').trim().toUpperCase();
  if (!type) {
    if (options.length >= 2) type = 'MCQ_4';
    else if (options.length === 0) type = 'SUBJECTIVE';
    warnings.push({ code: 'type-inferred', message: `type inferred as ${type}` });
  }

  const answer = String(row.answer ?? '').trim();
  const marks = row.marks === undefined || row.marks === '' ? 1 : Number(row.marks);
  if (row.marks !== undefined && row.marks !== '' && (!Number.isFinite(marks) || marks <= 0)) {
    errors.push({ code: 'invalid-marks', message: `invalid marks: ${row.marks}` });
  }

  const section = row.section ? String(row.section).trim().toUpperCase() : null;
  if (section && section !== 'B' && section !== 'C') {
    errors.push({ code: 'invalid-section', message: `section must be B or C, got ${section}` });
  }

  const shufflePolicy = row.shuffle ? String(row.shuffle).trim().toLowerCase() : 'free';
  let shuffle = { options: ['free', 'pinned', 'none'].includes(shufflePolicy) ? shufflePolicy : 'free' };
  // TRUE_FALSE is always fixed-order.
  if (type === 'TRUE_FALSE') shuffle = { options: 'none' };
  // Detect option text that references letters / "all of the above" -> pin.
  if (isChoiceQuestion(type) && shuffle.options === 'free') {
    const refs = options.some((o) => /\b(all|none)\s+of\s+the\s+above\b/i.test(o.text)
      || /\boption\s+[A-E]\b/i.test(o.text));
    if (refs) {
      shuffle = { options: 'pinned', pinReason: 'option-references' };
      warnings.push({ code: 'pinned-options', message: 'options pinned (reference "all/none of the above" or option letters)' });
    }
  }

  let answerIndexes = [];
  if (isChoiceQuestion(type)) {
    if (!answer) {
      errors.push({ code: 'missing-answer', message: 'choice question has no correct answer' });
    } else if (options.length === 0) {
      errors.push({ code: 'missing-options', message: 'choice question has no options' });
    } else {
      answerIndexes = type === 'TRUE_FALSE'
        ? resolveTruthAnswer(answer, options)
        : answerLettersToOptionIndexes(answer, options.length);
      if (answerIndexes.length === 0) {
        errors.push({ code: 'invalid-answer', message: `answer "${answer}" does not match an option` });
      }
    }
  }

  const draft = assignQuestionIdentity({
    status: 'pending',
    type,
    stem: String(stem).trim(),
    options,
    answerOptionIds: [],
    shuffle,
    marks,
    section,
    subject: row.subject ? String(row.subject).trim() : null,
    difficultyTag: row.difficulty ? String(row.difficulty).trim() : null,
    groupId: row.groupId ? String(row.groupId).trim() : null,
    source: { sourceType: 'import', sourceRowOrLocation: rowNumber, raw: { ...row } },
  });
  // Resolve answer indexes to the stable optionIds created by
  // assignQuestionIdentity (answers are stored as option identity, never letters).
  draft.answerOptionIds = answerIndexes
    .map((i) => draft.options[i]?.optionId)
    .filter(Boolean);
  if (row.itemId) draft.itemId = String(row.itemId).trim();

  return { draft, errors, warnings };
}

// ─── Matrix → canonical questions ───────────────────────────────────────────

function assembleFromMatrix(matrix, format, opts = {}) {
  const issues = [];
  const stripped = [];
  if (!matrix || matrix.length === 0) {
    return {
      ok: false, format, mapping: {}, mappingCandidates: [],
      inference: { summary: '', requiresConfirmation: false },
      counts: { total: 0, valid: 0, errors: 1, warnings: 0, bySection: {}, byType: {} },
      questions: [], issues: [{ severity: 'error', code: 'empty', message: 'file has no rows', rowIndex: null }],
      strippedLabels: [], duplicateMatches: [],
    };
  }
  const { mapping, unknown } = detectHeaderMapping(matrix[0]);
  if (unknown.length > 0) {
    issues.push({ severity: 'info', code: 'unmapped-columns', message: `Ignored columns: ${unknown.join(', ')}`, rowIndex: 0 });
  }
  if (mapping.stem === undefined) {
    issues.push({ severity: 'error', code: 'missing-stem-column', message: 'No stem/question column detected.', rowIndex: 0 });
  }

  const questions = [];
  const seenItemIds = new Set();
  for (let r = 1; r < matrix.length; r += 1) {
    const rawRow = matrix[r];
    if (!rawRow || rawRow.every((c) => c === null || c === undefined || String(c).trim() === '')) continue;
    const rowNumber = r + 1;
    const row = {};
    for (const [field, colIdx] of Object.entries(mapping)) row[field] = rawRow[colIdx];
    const { draft, errors, warnings } = buildQuestionFromRow(row, rowNumber, stripped);
    const v = validateQuestion({ ...draft, examId: opts.examId ?? undefined }, { requireExamId: false });
    const allErrors = [...errors, ...v.errors.map((e) => ({ code: e.code, message: e.message }))];
    if (draft.itemId && seenItemIds.has(draft.itemId)) {
      allErrors.push({ code: 'duplicate-itemId', message: `duplicate itemId ${draft.itemId} in file` });
    }
    if (draft.itemId) seenItemIds.add(draft.itemId);
    for (const w of warnings) {
      issues.push({ severity: 'warning', code: w.code, message: `Row ${rowNumber}: ${w.message}`, rowIndex: rowNumber });
    }
    if (allErrors.length > 0) {
      for (const e of allErrors) {
        issues.push({ severity: 'error', code: e.code, message: `Row ${rowNumber}: ${e.message}`, rowIndex: rowNumber });
      }
      // Keep the draft out of `questions` but count it for the preview total.
      questions.push({ ...draft, _rowNumber: rowNumber, _errors: allErrors });
    } else {
      questions.push({ ...draft, _rowNumber: rowNumber });
    }
  }

  const valid = questions.filter((q) => !q._errors);
  const errorRows = questions.filter((q) => q._errors);
  const bySection = {};
  const byType = {};
  for (const q of valid) {
    bySection[q.section || '(none)'] = (bySection[q.section || '(none)'] || 0) + 1;
    byType[q.type] = (byType[q.type] || 0) + 1;
  }
  const requiresConfirmation = issues.some((i) => i.code === 'type-inferred');
  return {
    ok: errorRows.length === 0 && (mapping.stem !== undefined),
    format,
    mapping,
    mappingCandidates: CANONICAL,
    inference: {
      summary: requiresConfirmation ? 'Some question types were inferred; confirm before saving.' : '',
      requiresConfirmation,
    },
    counts: {
      total: questions.length,
      valid: valid.length,
      errors: errorRows.length,
      warnings: issues.filter((i) => i.severity === 'warning').length,
      bySection,
      byType,
    },
    questions,
    issues,
    strippedLabels: stripped,
    duplicateMatches: [],
  };
}

// ─── CSV / XLSX ─────────────────────────────────────────────────────────────

export function extractQuestionCsv(text, opts = {}) {
  const matrix = parseCsv(String(text ?? ''));
  return assembleFromMatrix(matrix, 'csv', opts);
}

// Read the XLSX workbook, choose a data sheet (prefer one with a stem column,
// skip obvious "Instructions" sheets), and return a matrix.
function pickWorkbookMatrix(workbook) {
  const candidates = [];
  workbook.eachSheet((sheet) => {
    if (/instruction/i.test(sheet.name)) return;
    const matrix = [];
    sheet.eachRow((row) => {
      const values = [];
      // row.values is 1-based; slice(1) makes it 0-based and drops the empty 0th.
      const arr = Array.isArray(row.values) ? row.values.slice(1) : [];
      for (const v of arr) values.push(v === null || v === undefined ? '' : v);
      matrix.push(values);
    });
    if (matrix.length > 0) candidates.push({ name: sheet.name, matrix });
  });
  if (candidates.length === 0) return null;
  // Prefer a sheet whose header maps a stem column.
  const scored = candidates.map((c) => ({
    ...c,
    score: detectHeaderMapping(c.matrix[0]).mapping.stem !== undefined ? 1 : 0,
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].matrix;
}

export async function extractQuestionXlsx(bytes, opts = {}) {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(bytes);
  } catch {
    return unsupportedResult('unknown');
  }
  const matrix = pickWorkbookMatrix(wb);
  if (!matrix) {
    return {
      ok: false, format: 'xlsx', mapping: {}, mappingCandidates: [],
      inference: { summary: '', requiresConfirmation: false },
      counts: { total: 0, valid: 0, errors: 1, warnings: 0, bySection: {}, byType: {} },
      questions: [], issues: [{ severity: 'error', code: 'empty-workbook', message: 'Workbook has no data sheet.', rowIndex: null }],
      strippedLabels: [], duplicateMatches: [],
    };
  }
  return assembleFromMatrix(matrix, 'xlsx', opts);
}

// ─── DOCX ───────────────────────────────────────────────────────────────────
// DOCX is paragraph-oriented, unlike the tabular CSV/XLSX. We parse the common
// "Q<n>. stem" + "A) ..." option paragraph layout and section headings. Tables
// are handled by treating each table row as a CSV-like matrix row via the same
// assembler.
export function extractQuestionDocx(bytes, opts = {}) {
  const { blocks, issues: docxIssues } = extractDocxText(bytes);
  const issues = [...docxIssues];
  const stripped = [];

  // If the DOCX is mostly a table, route table rows through the matrix path.
  const tableRows = blocks.filter((b) => b.kind === 'table-row');
  if (tableRows.length >= 2) {
    const byTable = new Map();
    for (const b of tableRows) {
      if (!byTable.has(b.tableIndex)) byTable.set(b.tableIndex, []);
      byTable.get(b.tableIndex).push(b.text.split('\t'));
    }
    let best = null;
    for (const matrix of byTable.values()) {
      if (!best || matrix.length > best.length) best = matrix;
    }
    const assembled = assembleFromMatrix(best, 'docx', opts);
    assembled.issues = [...issues, ...assembled.issues];
    return assembled;
  }

  // Paragraph layout parse.
  const paragraphs = blocks.filter((b) => b.kind === 'paragraph').map((b) => b.text);
  const questions = [];
  let currentSection = null;
  let current = null;
  let rowCounter = 0;
  const flush = () => {
    if (current && (current.stem || current.options.length > 0)) {
      questions.push(finalizeDocxQuestion(current, currentSection, rowCounter, stripped, issues));
    }
    current = null;
  };
  for (const p of paragraphs) {
    const text = p.trim();
    if (!text) continue;
    const sectionMatch = /^section\s*[:-]?\s*([bc])\b/i.exec(text);
    if (sectionMatch) {
      flush();
      currentSection = sectionMatch[1].toUpperCase();
      continue;
    }
    const qMatch = /^\s*Q?\.?\s*(\d+)[.):]\s*(.*)$/i.exec(text);
    if (qMatch) {
      flush();
      rowCounter += 1;
      current = { stem: qMatch[2] || '', options: [], answer: '' };
      continue;
    }
    const optMatch = /^\s*\(?([A-E])\)?[.):]\s*(.*)$/.exec(text);
    if (optMatch && current) {
      current.options.push({ label: optMatch[1].toUpperCase(), text: optMatch[2] || '' });
      continue;
    }
    const ansMatch = /^\s*(?:ans|answer|correct)\s*[:=]\s*(.+)$/i.exec(text);
    if (ansMatch && current) {
      current.answer = ansMatch[1].trim();
      continue;
    }
    // Continuation of the current stem.
    if (current) current.stem = `${current.stem} ${text}`.trim();
  }
  flush();

  const valid = questions.filter((q) => !q._errors);
  const errorRows = questions.filter((q) => q._errors);
  const bySection = {};
  const byType = {};
  for (const q of valid) {
    bySection[q.section || '(none)'] = (bySection[q.section || '(none)'] || 0) + 1;
    byType[q.type] = (byType[q.type] || 0) + 1;
  }
  if (questions.length === 0) {
    issues.push({ severity: 'error', code: 'docx-no-questions', message: 'No questions detected in DOCX paragraphs.', rowIndex: null });
  }
  return {
    ok: errorRows.length === 0 && questions.length > 0,
    format: 'docx',
    mapping: { layout: 'paragraph' },
    mappingCandidates: [],
    inference: { summary: '', requiresConfirmation: false },
    counts: {
      total: questions.length,
      valid: valid.length,
      errors: errorRows.length,
      warnings: issues.filter((i) => i.severity === 'warning').length,
      bySection,
      byType,
    },
    questions,
    issues,
    strippedLabels: stripped,
    duplicateMatches: [],
  };
}

function finalizeDocxQuestion(cur, section, rowNumber, stripped, issues) {
  const options = cur.options.map((o) => {
    const text = stripOptionLabel(o.text, o.label, stripped).trim();
    return { defaultLabel: o.label, text };
  }).filter((o) => o.text);
  const row = {
    type: options.length >= 2 ? 'MCQ_4' : (cur.answer ? '' : 'SUBJECTIVE'),
    stem: cur.stem,
    section: section || undefined,
    marks: 1,
    answer: cur.answer,
  };
  for (let i = 0; i < options.length && i < 5; i += 1) row[`option${String.fromCharCode(65 + i)}`] = options[i].text;
  const { draft, errors, warnings } = buildQuestionFromRow(row, rowNumber, stripped);
  for (const w of warnings) issues.push({ severity: 'warning', code: w.code, message: `Q${rowNumber}: ${w.message}`, rowIndex: rowNumber });
  draft.source = { sourceType: 'docx', sourceRowOrLocation: rowNumber };
  const v = validateQuestion(draft, { requireExamId: false });
  const allErrors = [...errors, ...v.errors.map((e) => ({ code: e.code, message: e.message }))];
  if (allErrors.length > 0) {
    for (const e of allErrors) issues.push({ severity: 'error', code: e.code, message: `Q${rowNumber}: ${e.message}`, rowIndex: rowNumber });
    return { ...draft, _rowNumber: rowNumber, _errors: allErrors };
  }
  return { ...draft, _rowNumber: rowNumber };
}

// ─── Unified entry point ────────────────────────────────────────────────────

/**
 * Extract a canonical question preview from any supported source.
 * @param {{name:string, text?:string, bytes?:Uint8Array|ArrayBuffer}} input
 * @param {{examId?:string}} [opts]
 */
export async function extractQuestions(input, opts = {}) {
  const format = detectQuestionFormat(input?.name);
  if (!format || UNSUPPORTED[format] || (format !== 'csv' && format !== 'xlsx' && format !== 'docx')) {
    return unsupportedResult(format);
  }
  if (format === 'csv') return extractQuestionCsv(input.text ?? '', opts);
  if (format === 'xlsx') return extractQuestionXlsx(input.bytes, opts);
  return extractQuestionDocx(input.bytes, opts);
}

/**
 * Strip internal preview bookkeeping (`_rowNumber`, `_errors`) from validated
 * questions so callers persist only canonical records. Returns only rows with no
 * blocking errors.
 */
export function approvedPreviewQuestions(preview) {
  return (preview.questions || [])
    .filter((q) => !q._errors)
    .map((q) => {
      // eslint-disable-next-line no-unused-vars
      const { _rowNumber, _errors, ...clean } = q;
      return { ...clean, source: { ...(clean.source || {}), sourceRowOrLocation: _rowNumber } };
    });
}

export default {
  SUPPORTED_QUESTION_FORMATS,
  detectQuestionFormat,
  detectHeaderMapping,
  extractQuestionCsv,
  extractQuestionXlsx,
  extractQuestionDocx,
  extractQuestions,
  approvedPreviewQuestions,
};
