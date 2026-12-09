// src/services/answer-key-csv.js
// Answer-key CSV import/export for P1.1.
//
// An answer key is a per-exam record carrying one or more answer sets (numeric
// 01-99, the scrambled test versions) with per-set negative marking, sections and subjects. This module round-trips
// a keySet to and from a single CSV document (multi-set encoded via a `set`
// column), so keys can be shared, versioned and audited as files.
//
// Convention (plan/03 §3.4): pure functions only; the DB layer persists records.

import { parseCsvWithSchema, buildCsv } from '../utils/helpers.js';
import { QUESTION_TYPES, validateQuestionType, ValidationError } from '../utils/types.js';
import { normaliseSetNumber, normaliseTestId } from '../utils/exam-metadata.js';

export const ANSWER_KEY_COLUMNS = ['set', 'id', 'type', 'answerSheetColumn', 'answer', 'negative', 'testId', 'negativeValue'];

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

function normalizeHeaderName(name) {
  return String(name ?? '').toLowerCase().replace(/[\s_-]+/g, '').trim();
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

// Parse an answer-key CSV into an ordered array of answer sets. A set is keyed
// by (set number, Test ID): two rows with the same set but different Test IDs
// form two separate keys. Recognised metadata columns are captured into each
// question's meta{} object.
export function parseAnswerKeyCsv(text) {
  const { rows, headers } = parseCsvWithSchema(text, {
    required: ['id', 'type', 'answerSheetColumn'],
    optional: { set: '01', answer: '', testId: null },
  });
  // Map any recognised metadata headers (present in the CSV) to meta fields.
  const headerToMeta = new Map();
  for (const header of headers ?? []) {
    const norm = normalizeHeaderName(header);
    for (const [field, aliases] of Object.entries(ANSWER_KEY_META_COLUMNS)) {
      if (aliases.includes(norm) && ![...headerToMeta.values()].includes(field)) {
        headerToMeta.set(header, field);
        break;
      }
    }
  }
  const sets = new Map();
  for (const row of rows) {
    const setLabel = normaliseSetNumber(row.set) ?? '01';
    const testIdLabel = normaliseTestId(row.testId);
    const groupKey = `${setLabel}|${testIdLabel ?? ''}`;
    let set = sets.get(groupKey);
    if (!set) {
      set = { set: setLabel, testId: testIdLabel, negative: false, negativeValue: null, questions: [] };
      sets.set(groupKey, set);
    }
    if (row.negative !== undefined && String(row.negative).trim() !== '') {
      const flag = row.negative === true || row.negative === 'true' || row.negative === '1';
      if (flag) set.negative = true;
    }
    if (row.negativeValue !== undefined && row.negativeValue !== null && String(row.negativeValue).trim() !== '') {
      const v = Number(row.negativeValue);
      if (Number.isFinite(v) && v >= 0) {
        set.negativeValue = v;
        if (v > 0) set.negative = true; // a positive deduction implies marking on
      }
    }
    const type = String(row.type).trim();
    validateQuestionType(type);
    const answer = row.answer === undefined || row.answer === null ? '' : String(row.answer).trim();
    set.questions.push({
      id: Number(row.id),
      type,
      answerSheetColumn: Number(row.answerSheetColumn),
      answer,
      meta: metaFromRow(row, headerToMeta),
    });
  }
  return [...sets.values()];
}

// Serialize an array of answer sets (or a full keySet with a .sets field) to a
// single-key CSV document. Negative marking, Test ID and the negative value are
// written on the first row of each set so subsequent rows stay compact.
export function serializeAnswerKeyCsv(keySet) {
  const sets = Array.isArray(keySet) ? keySet : (keySet?.sets ?? []);
  const lines = [[...ANSWER_KEY_COLUMNS]];
  const seen = new Set();
  for (const set of sets) {
    if (!set || !Array.isArray(set.questions)) continue;
    const setLabel = String(normaliseSetNumber(set.set) ?? '01');
    const testIdLabel = normaliseTestId(set.testId);
    const negValue = (set.negativeValue === 0 || Number.isFinite(Number(set.negativeValue)))
      ? String(Number(set.negativeValue)) : '';
    const groupKey = `${setLabel}|${testIdLabel ?? ''}`;
    set.questions.forEach((question, _index) => {
      const isFirst = !seen.has(groupKey);
      if (isFirst) seen.add(groupKey);
      lines.push([
        setLabel,
        String(question.id),
        String(question.type),
        String(question.answerSheetColumn ?? ''),
        question.answer === undefined || question.answer === null ? '' : String(question.answer),
        isFirst && set.negative ? String(!!set.negative) : '',
        testIdLabel || '',
        isFirst && set.negative ? negValue : '',
      ]);
    });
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
