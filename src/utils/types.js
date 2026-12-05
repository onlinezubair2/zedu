// src/utils/types.js
// Core type definitions for the grading engine (P1.1).
//
// Covers the ten question types, build and counting modes, per-question
// selection and numeric conventions, and the grade-band table. All values are
// constants so that exams, answer keys, the scanner and the scoring engine can
// reference them without guessing a string in the wrong place.
//
// Precedence (README §4): plan/05 §5.1 (P1.1) is the authoritative source for
// grade bands and overrides plan/04 §4.4 (P0.4 app shell).

export const QUESTION_TYPES = {
  MCQ_3: 'MCQ_3',
  MCQ_4: 'MCQ_4',
  MCQ_5: 'MCQ_5',
  MCQ_6: 'MCQ_6',
  MCQ_7: 'MCQ_7',
  MCQ_8: 'MCQ_8',
  MCQ_9: 'MCQ_9',
  MCQ_10: 'MCQ_10',
  TRUE_FALSE: 'TRUE_FALSE',
  NUMERICAL: 'NUMERICAL',
  DECIMAL: 'DECIMAL',
  SUBJECTIVE: 'SUBJECTIVE',
};

export const BUILTIN_QUESTION_TYPES = Object.values(QUESTION_TYPES);

// Build modes (P1.1): how the scanner lays out questions on the answer sheet.
export const BUILD_MODES = {
  CONTINUOUS: 'CONTINUOUS',
  SUBJECT_IN_COLUMN: 'SUBJECT_IN_COLUMN',
};

// Optional counting modes (P1.1): which questions on the sheet get counted.
export const COUNTING_MODES = {
  DEFAULT: 'DEFAULT', // first N questions
  MAX_MARKS: 'MAX_MARKS',
  MIN_MARKS: 'MIN_MARKS',
};

// Per-question selection (D-022).
export const SELECTION_MODES = {
  SINGLE: 'single',
  MULTI: 'multi',
};

export const DEFAULT_DIGITS = 5;

// A question with no fills counts as unanswered, not wrong.
export const ANSWERED_STATE = 'answered';

// Default grade bands (P1.1 §5.1). A+ at 90-100 through F at 0-39, contiguous
// 0-100. Each band carries a label and a pass flag; the failing band (F) is the
// only one with pass: false. This table is the canonical default for
// DEFAULT_SETTINGS.gradeBands.
export const DEFAULT_GRADE_BANDS = [
  { min: 90, max: 100, label: 'A+', pass: true },
  { min: 80, max: 89, label: 'A', pass: true },
  { min: 70, max: 79, label: 'B', pass: true },
  { min: 60, max: 69, label: 'C', pass: true },
  { min: 50, max: 59, label: 'D', pass: true },
  { min: 40, max: 49, label: 'E', pass: true },
  { min: 0, max: 39, label: 'F', pass: false },
];

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Question type validation (P1.1).
export function validateQuestionType(type) {
  if (!BUILTIN_QUESTION_TYPES.includes(type)) {
    throw new ValidationError(`Unknown question type: ${type}`);
  }
  return true;
}

export function isNumericQuestion(type) {
  return type === 'NUMERICAL' || type === 'DECIMAL';
}

export function isChoiceQuestion(type) {
  return type === 'TRUE_FALSE' || /^MCQ_\d+$/.test(type);
}

// Question max marks (P1.2/P1.5): 1 for MCQ and TRUE_FALSE; NUMERICAL, DECIMAL
// and SUBJECTIVE use the exam's maxMarks as the question-level total.
export function questionMaxMarks(type, examMaxMarks = 1) {
  return isChoiceQuestion(type) ? 1 : Number(examMaxMarks) || 1;
}

// Grade-band validation (P1.1 §5.1). Each band has a non-empty label and a
// lower bound; lower bounds are unique. Returns the bands sorted by lower
// bound, descending, so the lookup can iterate once.
export function validateGradeBands(bands) {
  if (!Array.isArray(bands) || bands.length === 0) {
    throw new ValidationError('Grade bands must be a non-empty array');
  }
  const mins = new Set();
  for (const band of bands) {
    if (typeof band !== 'object' || band === null) {
      throw new ValidationError('Each grade band must be an object');
    }
    if (typeof band.label !== 'string' || band.label.trim() === '') {
      throw new ValidationError(`Grade band at lower bound ${band.min} is missing a label`);
    }
    if (typeof band.min !== 'number' || !Number.isFinite(band.min)) {
      throw new ValidationError(`Grade band "${band.label}" is missing a lower bound`);
    }
    if (mins.has(band.min)) {
      throw new ValidationError(`Grade bands share lower bound ${band.min}; bounds must be unique`);
    }
    mins.add(band.min);
  }
  return bands.slice().sort((a, b) => b.min - a.min);
}

// Result record enums (plan/05 §5.2). A result is complete only while every
// review item is resolved; this enum is the single source of truth for the
// status field and its transition rules.
export const RESULT_STATUSES = {
  COMPLETE: 'complete',
  PENDING_REVIEW: 'pending-review',
};

// Attachment lifecycle (D-023): the authoritative results/exams record is
// written first with `pending`, then the deterministic link is resolved and the
// status moves to `done`.
export const ATTACHMENT_STATUSES = {
  PENDING: 'pending',
  DONE: 'done',
};

// Enumerated reasons a reviewer can attach to a review item (D-032: PROVISIONAL
// pending check against the predecessor's scoring.js). The gate in
// services/results.js treats any item whose state is not `resolved` as
// unresolved, so these reasons drive only reporting and audit, not state.
export const REVIEW_ITEM_REASONS = {
  AMBIGUOUS: 'ambiguous',
  MARGINAL: 'marginal',
  DISPUTED: 'disputed',
  MANUAL_OVERRIDE: 'manualOverride',
  INCOMPLETE: 'incomplete',
};

export default {
  QUESTION_TYPES,
  BUILTIN_QUESTION_TYPES,
  BUILD_MODES,
  COUNTING_MODES,
  SELECTION_MODES,
  DEFAULT_DIGITS,
  DEFAULT_GRADE_BANDS,
  RESULT_STATUSES,
  ATTACHMENT_STATUSES,
  REVIEW_ITEM_REASONS,
  ValidationError,
  validateQuestionType,
  isNumericQuestion,
  isChoiceQuestion,
  questionMaxMarks,
  validateGradeBands,
};
