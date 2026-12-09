// src/services/scoring.js
// The normative scoring engine (P1.3, plan/05 §5.3).
//
// A result's reads[] are matched against an answer key's question objects and
// each question is scored to one of seven outcomes. Marks are the only currency
// that moves: every arithmetic step goes through roundMarks() so repeated
// 0.1-style additions stay exact. Aggregation is per-section, per-subject and
// total, using the same per-question outcomes for the section totals.
//
// Convention (plan/03 §3.4): pure functions only; the DB layer persists records.

const PASSING_FRACTION_THRESHOLD = 0.5;

import {
  QUESTION_TYPES,
  SELECTION_MODES,
  COUNTING_MODES,
  DEFAULT_DIGITS,
  isNumericQuestion,
  questionMaxMarks,
} from '../utils/types.js';
import { roundMarks } from '../utils/helpers.js';

// The seven provisional outcomes (D-032: checked against the predecessor's
// scoring.js before S4 closes; any change is a superseding decision record).
export const OUTCOMES = {
  UNATTEMPTED: 'unattempted', // no option selected; 0 marks
  CORRECT: 'correct', // selection equals the key (single or multi); full marks
  INCORRECT: 'incorrect', // other non-empty selection; minus negative when on
  PARTIAL_CORRECT: 'partial-correct', // multi, proper subset of key, no wrong option
  NUMERIC_MATCH: 'numeric-match', // NUMERICAL/DECIMAL digits match the key
  INVALID: 'invalid', // flagged invalid in the key; credited to everyone
  SUBJECTIVE: 'subjective', // not auto-scored; counted only after marks entered
};

// A question object in the key carries: id, type, answer, marks (optional;
// falls back to questionMaxMarks), section, subject, selection ('single'
// default / 'multi'), negative (per-question deduction), partial (partial
// credit ceiling), invalid, digits (NUMERICAL, default 5), decimalPlaces
// (DECIMAL). A set carries { set, negative, questions }.
function unwrapSets(keySet) {
  if (Array.isArray(keySet)) return keySet;
  const sets = keySet?.sets;
  if (Array.isArray(sets)) return sets;
  return [];
}

// Split the key's answer string into a set of option letters (for MCQ /
// TRUE_FALSE). 'A;C' -> Set{A,C}; 'A' -> Set{A}.
function keyOptionSet(answer) {
  const raw = String(answer ?? '').trim();
  if (!raw) return new Set();
  return new Set(raw.split(/[\s;|,]+/).map((s) => s.trim()).filter(Boolean));
}

// Read the selected option(s) for one question from the reads[]. An option
// counts as selected when its fill ratio is at least half. Returns a sorted
// array of option letters (empty when nothing is filled).
function readSelection(reads, questionId) {
  const scores = new Map();
  for (const r of reads || []) {
    if (!r || r.questionId !== questionId) continue;
    const fr = typeof r.fillRatio === 'number' && Number.isFinite(r.fillRatio) ? r.fillRatio : 0;
    if (!scores.has(r.option) || fr > scores.get(r.option)) scores.set(r.option, fr);
  }
  return [...scores.entries()]
    .filter(([, fr]) => fr >= PASSING_FRACTION_THRESHOLD)
    .map(([option]) => option)
    .sort();
}

// Full marks for a question: an explicit marks wins, otherwise derive it from
// the question type and the exam's maxMarks.
function questionMarks(question, examMaxMarks) {
  if (typeof question.marks === 'number' && Number.isFinite(question.marks)) {
    return roundMarks(question.marks);
  }
  return roundMarks(questionMaxMarks(question.type, examMaxMarks));
}

// DECIMAL compares at the key's decimal places; NUMERICAL compares the
// significant digits after stripping a leading sign (D-026) and any leading /
// trailing zeros. Returns true only when the two agree.
function numericMatch(studentStr, keyStr, type) {
  if (!studentStr || !keyStr) return false;
  if (type === 'DECIMAL') {
    const dp = keyStr.indexOf('.') === -1 ? 0 : keyStr.length - keyStr.indexOf('.') - 1;
    const student = Number(studentStr);
    const key = Number(keyStr);
    if (!Number.isFinite(student) || !Number.isFinite(key)) return false;
    const factor = Math.pow(10, dp);
    return roundMarks(student * factor) === roundMarks(key * factor);
  }
  return normalizeDigits(studentStr) === normalizeDigits(keyStr);
}

function normalizeDigits(str) {
  return String(str)
    .trim()
    .replace(/^[+-]/, '')
    .replace(/\.\d*$/, '')
    .replace(/^0+(?=\d)/, '');
}

// Score one question. selection is the array of filled option letters.
function scoreQuestion({ question, selection, key, examMaxMarks, exam }) {
  const marks = questionMarks(question, examMaxMarks);
  const keyAnswer = String(question.answer ?? '');
  const keyOptions = keyOptionSet(keyAnswer);
  const selected = new Set(selection);

  const outcome = { outcome: null, marks: 0 };

  // (6) INVALID: credited to every student, excluded from item analytics.
  if (question.invalid) {
    outcome.outcome = OUTCOMES.INVALID;
    outcome.marks = marks;
    outcome.invalid = true;
    return outcome;
  }

  // (7) SUBJECTIVE: not auto-scored; contributes only after marks entered.
  if (question.type === QUESTION_TYPES.SUBJECTIVE) {
    outcome.outcome = OUTCOMES.SUBJECTIVE;
    outcome.subjective = true;
    return outcome;
  }

  if (isNumericQuestion(question.type)) {
    if (selected.size === 0) {
      outcome.outcome = OUTCOMES.UNATTEMPTED;
      return outcome;
    }
    const studentStr = selection[selection.length - 1];
    if (numericMatch(studentStr, keyAnswer, question.type)) {
      outcome.outcome = OUTCOMES.NUMERIC_MATCH;
      outcome.marks = marks;
    } else {
      outcome.outcome = OUTCOMES.INCORRECT;
      outcome.marks = markForIncorrect(question, key, exam);
    }
    return outcome;
  }

  // Choice questions (MCQ, TRUE_FALSE).
  if (selected.size === 0) {
    outcome.outcome = OUTCOMES.UNATTEMPTED;
    return outcome;
  }

  // (2) CORRECT: selection equals the key.
  if (sameSet(selected, keyOptions)) {
    outcome.outcome = OUTCOMES.CORRECT;
    outcome.marks = marks;
    return outcome;
  }

  // (4) PARTIAL_CORRECT: multi only, proper subset of the key, no wrong option.
  // A key with more than one option can never be single-select, so infer the
  // multi mode when none was recorded on the key.
  const wrongOption = [...selected].some((option) => !keyOptions.has(option));
  const isProperSubset = selected.size < keyOptions.size;
  const isMulti = question.selection === SELECTION_MODES.MULTI || keyOptions.size > 1;
  if (isMulti && isProperSubset && !wrongOption) {
    const k = selected.size;
    const n = keyOptions.size;
    let credited = roundMarks(marks * k / n);
    if (typeof question.partial === 'number' && Number.isFinite(question.partial)) {
      credited = roundMarks(Math.min(credited, question.partial));
    }
    outcome.outcome = OUTCOMES.PARTIAL_CORRECT;
    outcome.marks = credited;
    return outcome;
  }

  // (3) INCORRECT: any other non-empty selection.
  outcome.outcome = OUTCOMES.INCORRECT;
  outcome.marks = markForIncorrect(question, key, exam);
  return outcome;
}

// INCORRECT scoring (spec 05 §64). Negative marking is an exam-level setting
// (D-075): `exam.negativeMarking` turns it on and `exam.negativeMarks` sets the
// deduction. Legacy answer-key sets that still carry `negative`/`negativeValue`
// keep working. The deduction is, in priority order: the question's own
// `negative` amount, the exam's `negativeMarks`, the set's legacy
// `negativeValue`, then the default DEFAULT_NEGATIVE_MARK (0.25). A clearly
// wrong answer therefore never earns the question's marks.
export const DEFAULT_NEGATIVE_MARK = 0.25;

function negativeMarkingEnabled(key, exam) {
  if (exam && typeof exam.negativeMarking === 'boolean') return exam.negativeMarking;
  return Boolean(key && key.negative);
}

function negativeMarkForIncorrect(question, key, exam) {
  let deduction;
  if (question.negative !== undefined && question.negative !== null && question.negative !== '') {
    deduction = Number(question.negative);
  } else if (exam && exam.negativeMarks !== undefined && exam.negativeMarks !== null && exam.negativeMarks !== '') {
    deduction = Number(exam.negativeMarks);
  } else if (key && key.negativeValue !== undefined && key.negativeValue !== null && key.negativeValue !== '') {
    deduction = Number(key.negativeValue);
  } else {
    deduction = DEFAULT_NEGATIVE_MARK;
  }
  if (!Number.isFinite(deduction) || deduction < 0) deduction = 0;
  return roundMarks(-deduction);
}

function markForIncorrect(question, key, exam) {
  if (!negativeMarkingEnabled(key, exam)) return 0;
  return negativeMarkForIncorrect(question, key, exam);
}

function sameSet(a, b) {
  if (a.size !== b.size) return false;
  for (const item of a) if (!b.has(item)) return false;
  return true;
}

// Which questions in a section count toward its total (optional counting).
// DEFAULT counts the first N (count omitted counts all); MAX_MARKS and
// MIN_MARKS both count every question in the section. Provisional pending the
// predecessor's exact mode semantics (D-032).
function selectCounted(questionIndex, mode, count) {
  if (mode === COUNTING_MODES.MAX_MARKS || mode === COUNTING_MODES.MIN_MARKS) {
    return questionIndex;
  }
  if (typeof count === 'number' && count >= 0) {
    return questionIndex.slice(0, Math.floor(count));
  }
  return questionIndex;
}

// Score every read in one pass. Returns the per-question outcomes plus the
// section / subject / total aggregation.
export function scoreResult({ reads, keySet, exam = {}, counting = {} }) {
  const examMaxMarks = exam.maxMarks ?? 1;
  const sets = unwrapSets(keySet);
  const rows = [];
  const countedSections = new Map();
  const countedSubjects = new Map();

  for (const set of sets) {
    const questions = Array.isArray(set?.questions) ? set.questions : [];

    for (const section of new Set(questions.map((q) => q.section ?? ''))) {
      countedSections.set(section, selectCounted(questions, counting[section]?.mode, counting[section]?.count).map((q) => q.id));
    }
    for (const subject of new Set(questions.map((q) => q.subject ?? ''))) {
      countedSubjects.set(subject, selectCounted(questions, counting[subject]?.mode, counting[subject]?.count).map((q) => q.id));
    }

    for (const question of questions) {
      const section = question.section ?? '';
      const subject = question.subject ?? '';
      const selection = readSelection(reads, question.id);
      const scored = scoreQuestion({ question, selection, key: set, examMaxMarks, exam });
      rows.push({
        questionId: question.id,
        set: set.set,
        type: question.type,
        section,
        subject,
        ...scored,
        key: String(question.answer ?? ''),
        max: questionMarks(question, examMaxMarks),
        attempted: selection.length > 0,
      });
    }
  }

  const sectionTotals = aggregate(rows, (row) => row.section, countedSections);
  const subjectTotals = aggregate(rows, (row) => row.subject, countedSubjects);
  const totalRows = rows.filter((row) => countedSections.get(row.section ?? []).includes(row.questionId));
  const totals = aggregate(totalRows, () => '');
  const total = totals[''] ?? { score: 0, max: 0, attempted: 0 };

  return { outcomes: rows, sectionTotals, subjectTotals, total };
}

function aggregate(rows, keyOf, countedSet) {
  const totals = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    const counted = countedSet ? countedSet.get(key) : null;
    if (counted && !counted.includes(row.questionId)) continue;
    if (row.outcome === OUTCOMES.SUBJECTIVE) continue;
    if (!totals.has(key)) totals.set(key, { score: 0, max: 0, attempted: 0 });
    const bucket = totals.get(key);
    bucket.score = roundMarks(bucket.score + row.marks);
    if (!(row.invalid && !row.attempted)) bucket.max = roundMarks(bucket.max + row.max);
    bucket.attempted++;
  }
  return Object.fromEntries(totals);
}

export { COUNTING_MODES, DEFAULT_DIGITS };
