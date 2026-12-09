// src/services/answer-key-csv.js
// Answer-key CSV import/export for P1.1.
//
// An answer key is a per-exam record carrying one or more answer sets (numeric
// 01-99, the scrambled test versions) with per-set negative marking, sections and subjects. This module round-trips
// a keySet to and from a single CSV document (multi-set encoded via a `set`
// column), so keys can be shared, versioned and audited as files.
//
// Convention (plan/03 §3.4): pure functions only; the DB layer persists records.

import { parseCsv, buildCsv } from '../utils/helpers.js';
import { QUESTION_TYPES, ValidationError } from '../utils/types.js';
import { normaliseSetNumber, normaliseTestId } from '../utils/exam-metadata.js';

// D-075: the answer key carries only what a teacher actually fills in. Type is
// always MCQ_4 and the answer-sheet column always equals the question number
// (one question per sheet row), so only these four columns remain.
export const ANSWER_KEY_COLUMNS = ['set', 'QNo', 'answer', 'testId'];

// Header spellings accepted on import. Legacy sheets that still carry
// type / answerSheetColumn / negative / negativeValue are tolerated: those
// columns are recognised and ignored, never required.
const HEADER_ALIASES = {
  set: ['set', 'setnumber', 'paper', 'version'],
  qno: ['qno', 'q', 'question', 'questionno', 'questionnumber', 'qid', 'id'],
  answer: ['answer', 'key', 'correct', 'correctanswer', 'ans'],
  testId: ['testid', 'test', 'form'],
};

function normaliseHeader(name) {
  return String(name ?? '').toLowerCase().replace(/[\s_.-]+/g, '').trim();
}

// Optional metadata columns recognised on import (mapped into question.meta).
// Keys are the canonical meta field; values are accepted header spellings
// (case/space-insensitive).
export const ANSWER_KEY_META_COLUMNS = {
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

// Answer-sheet column for a question: MCQs are one-per-row, so the column
// always equals the question number (QNo).
export function defaultAnswerSheetColumn(id) {
  const n = Number(id);
  return Number.isInteger(n) && n >= 1 ? n : '';
}

// Extract a question's meta{} from a raw schema row. Returns null when every
// metadata value is blank (so empty objects are never persisted).
function metaFromRow(row, headerToMeta) {
  const meta = {};
  let any = false;
  for (const [header, field] of headerToMeta) {
    const v = row[header];
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      meta[field] = String(v).trim();
      any = true;
    }
  }
  return any ? meta : null;
}

// Map the CSV header row to canonical field -> column index. Accepts QNo / id
// (and common synonyms); legacy columns (type, answerSheetColumn, negative,
// negativeValue) are intentionally ignored.
function mapHeaderRow(headerCells) {
  const index = {};
  headerCells.forEach((cell, i) => {
    const norm = normaliseHeader(cell);
    if (norm === '') return;
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (index[field] === undefined && aliases.includes(norm)) {
        index[field] = i;
        return;
      }
    }
  });
  return index;
}

// Parse an answer-key CSV into an ordered array of answer sets. A set is keyed
// by (set number, Test ID). Type is always MCQ_4 and the sheet column derives
// from the question number. Recognised metadata columns feed question.meta{}.
export function parseAnswerKeyCsv(text) {
  const rawRows = parseCsv(text).filter((r) => r.some((c) => String(c ?? '').trim() !== ''));
  if (rawRows.length === 0) {
    throw new ValidationError('CSV is empty');
  }
  const headerCells = rawRows[0].map((h) => String(h ?? '').trim());
  const index = mapHeaderRow(headerCells);
  if (index.qno === undefined) {
    throw new ValidationError('Missing required column: QNo');
  }

  // Map recognised metadata headers to meta fields for this file.
  const headerToMeta = new Map();
  headerCells.forEach((header) => {
    const norm = normaliseHeader(header);
    for (const [field, aliases] of Object.entries(ANSWER_KEY_META_COLUMNS)) {
      if (aliases.includes(norm) && ![...headerToMeta.values()].includes(field)) {
        headerToMeta.set(header, field);
        break;
      }
    }
  });

  const pick = (row, field) => (index[field] !== undefined ? row[index[field]] : undefined);
  const sets = new Map();
  for (const raw of rawRows.slice(1)) {
    const row = {};
    for (const [field, i] of Object.entries(index)) row[field] = raw[i];
    const qno = Number(pick(raw, 'qno'));
    if (!Number.isInteger(qno) || qno < 1) {
      throw new ValidationError(`Invalid question number "${pick(raw, 'qno') ?? ''}" (expected 1, 2, 3 …)`);
    }
    const setLabel = normaliseSetNumber(pick(raw, 'set')) ?? '01';
    const testIdLabel = normaliseTestId(pick(raw, 'testId'));
    const groupKey = `${setLabel}|${testIdLabel ?? ''}`;
    let set = sets.get(groupKey);
    if (!set) {
      set = { set: setLabel, testId: testIdLabel, questions: [] };
      sets.set(groupKey, set);
    }
    const answer = pick(raw, 'answer') === undefined || pick(raw, 'answer') === null
      ? '' : String(pick(raw, 'answer')).trim();
    const metaRow = {};
    for (const [header] of headerToMeta) metaRow[header] = raw[headerCells.indexOf(header)];
    set.questions.push({
      id: qno,
      type: QUESTION_TYPES.MCQ_4,
      answerSheetColumn: defaultAnswerSheetColumn(qno),
      answer,
      meta: metaFromRow(metaRow, headerToMeta),
    });
  }
  return [...sets.values()];
}

// Serialize answer sets (or a full keySet with a .sets field) to the canonical
// four-column CSV document.
export function serializeAnswerKeyCsv(keySet) {
  const sets = Array.isArray(keySet) ? keySet : (keySet?.sets ?? []);
  const lines = [[...ANSWER_KEY_COLUMNS]];
  for (const set of sets) {
    if (!set || !Array.isArray(set.questions)) continue;
    const setLabel = String(normaliseSetNumber(set.set) ?? '01');
    const testIdLabel = normaliseTestId(set.testId);
    for (const question of set.questions) {
      lines.push([
        setLabel,
        String(question.id),
        question.answer === undefined || question.answer === null ? '' : String(question.answer),
        testIdLabel || '',
      ]);
    }
  }
  return buildCsv(lines);
}

// Round-trip helper: export a keySet, import it, export again, and assert the
// two documents are byte-identical. Used by the self-test.
export function roundTripAnswerKeyCsv(keySet) {
  const first = serializeAnswerKeyCsv(keySet);
  const parsed = parseAnswerKeyCsv(first);
  const second = serializeAnswerKeyCsv({ sets: parsed });
  return { csv: first, sets: parsed, matches: first === second };
}

export { QUESTION_TYPES, ValidationError };
