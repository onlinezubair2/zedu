// src/utils/question-schema.js
// Canonical question-bank schema and validators for the Rev4 exam-production
// module (Q1.1, Rev4 §3.1, §6.3). Pure and DOM/IDB-free so it is unit-testable.
//
// This is a *new* question content model, distinct from the answer-key question
// rows (`{id,type,answerSheetColumn,answer}`). Generated answer keys are derived
// from these questions at generation time and written as native `keySets`; the
// scoring engine never reads this model.
//
// Validators return a structured `{ ok, errors, value }` result instead of
// throwing for ordinary invalid input (Rev4 §4.2 step 7).

import { BUILTIN_QUESTION_TYPES, isChoiceQuestion, isNumericQuestion } from './types.js';

export const QUESTION_STATUSES = ['pending', 'approved', 'rejected'];
export const SHUFFLE_OPTIONS = ['free', 'pinned', 'none'];
export const QUESTION_SECTIONS = ['B', 'C'];
export const QUESTION_SCHEMA_VERSION = 1;

function err(code, field, message) {
  return { code, field, message };
}

function shortId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Assign stable identity to a question draft. `itemId` is created once and must
 * never be derived from content (Rev4 §6.4).`optionId` is stable option identity.
 * Mutates a shallow copy; returns the normalized draft.
 * @param {object} draft
 */
export function assignQuestionIdentity(draft) {
  const q = { ...draft };
  if (!q.itemId) q.itemId = shortId('item');
  q.options = (q.options ?? []).map((o, i) => ({
    ...o,
    optionId: o.optionId || shortId(`opt${i + 1}`),
  }));
  return q;
}

/**
 * Validate a canonical question record.
 * @param {object} q
 * @param {{requireExamId?:boolean}} [opts]
 * @returns {{ok:boolean, errors:Array<{code,field,message}>, value:object|null}}
 */
export function validateQuestion(q, opts = {}) {
  const errors = [];
  if (!q || typeof q !== 'object') {
    return { ok: false, errors: [err('not-object', '', 'question must be an object')], value: null };
  }

  if (!q.itemId || typeof q.itemId !== 'string') {
    errors.push(err('itemId', 'itemId', 'itemId is required and stable'));
  }
  if (opts.requireExamId && (!q.examId || typeof q.examId !== 'string')) {
    errors.push(err('examId', 'examId', 'examId is required'));
  }
  if (!QUESTION_STATUSES.includes(q.status)) {
    errors.push(err('status', 'status', `status must be one of ${QUESTION_STATUSES.join(', ')}`));
  }
  if (!BUILTIN_QUESTION_TYPES.includes(q.type)) {
    errors.push(err('type', 'type', `unknown question type: ${q.type}`));
  }
  if (typeof q.stem !== 'string' || q.stem.trim() === '') {
    errors.push(err('stem', 'stem', 'stem is required'));
  }

  // Shuffle policy (three-value enum; Rev4 §3.1 field rules).
  const shuffle = q.shuffle ?? { options: 'free' };
  if (!SHUFFLE_OPTIONS.includes(shuffle.options)) {
    errors.push(err('shuffle', 'shuffle.options', `shuffle.options must be one of ${SHUFFLE_OPTIONS.join(', ')}`));
  }
  if (shuffle.options === 'pinned' && !shuffle.pinReason) {
    errors.push(err('pinReason', 'shuffle.pinReason', 'pinned options require a pinReason'));
  }

  const options = Array.isArray(q.options) ? q.options : [];
  if (isChoiceQuestion(q.type)) {
    if (options.length < 2) {
      errors.push(err('options', 'options', 'choice questions require at least two options'));
    }
    const ids = new Set();
    const texts = new Set();
    for (const o of options) {
      if (!o || typeof o.optionId !== 'string' || o.optionId === '') {
        errors.push(err('optionId', 'options', 'each option requires an optionId'));
        continue;
      }
      if (ids.has(o.optionId)) {
        errors.push(err('dup-optionId', 'options', `duplicate optionId: ${o.optionId}`));
      }
      ids.add(o.optionId);
      const text = String(o.text ?? '').trim();
      if (!text) {
        errors.push(err('option-text', 'options', 'each option requires text'));
      } else {
        if (texts.has(text)) {
          errors.push(err('dup-option-text', 'options', `duplicate option text: ${text}`));
        }
        texts.add(text);
      }
    }

    const answers = Array.isArray(q.answerOptionIds) ? q.answerOptionIds : [];
    if (answers.length === 0) {
      errors.push(err('answer', 'answerOptionIds', 'choice questions require a correct option'));
    }
    const answerSet = new Set(answers);
    for (const a of answers) {
      if (!ids.has(a)) {
        errors.push(err('answer-missing', 'answerOptionIds', `answer references missing optionId: ${a}`));
      }
    }
    if (answerSet.size > 1 && q.selection !== 'multi') {
      errors.push(err('answer-multi', 'answerOptionIds', 'multiple correct options require selection = multi'));
    }
    if (q.type === 'TRUE_FALSE' && options.length !== 2) {
      errors.push(err('tf-options', 'options', 'TRUE_FALSE requires exactly two options'));
    }
  }

  // Marks + numeric fields.
  const marks = Number(q.marks);
  if (!(marks > 0) || !Number.isFinite(marks)) {
    errors.push(err('marks', 'marks', 'marks must be a positive number'));
  }
  if (isNumericQuestion(q.type)) {
    const digits = Number(q.digits);
    if (q.digits !== undefined && q.digits !== null) {
      if (!Number.isInteger(digits) || digits <= 0) {
        errors.push(err('digits', 'digits', 'digits must be a positive integer'));
      }
    }
    if (q.type === 'DECIMAL' && q.decimalPlaces !== undefined && q.decimalPlaces !== null) {
      const dp = Number(q.decimalPlaces);
      if (!Number.isInteger(dp) || dp < 0) {
        errors.push(err('decimalPlaces', 'decimalPlaces', 'decimalPlaces must be a non-negative integer'));
      }
    }
  }

  if (q.section !== undefined && q.section !== null && !QUESTION_SECTIONS.includes(q.section)) {
    errors.push(err('section', 'section', `section must be one of ${QUESTION_SECTIONS.join(', ')}`));
  }

  if (q.rev !== undefined && (!Number.isInteger(Number(q.rev)) || Number(q.rev) < 1)) {
    errors.push(err('rev', 'rev', 'rev must be a positive integer'));
  }

  return { ok: errors.length === 0, errors, value: errors.length === 0 ? q : null };
}

/**
 * Validate a group of questions destined for one exam, including cross-record
 * uniqueness of `itemId`.
 * @param {object[]} questions
 * @param {{requireExamId?:boolean}} [opts]
 * @returns {{ok:boolean, errors:object[], byId:Map<string,object>}}
 */
export function validateQuestionSet(questions, opts = {}) {
  const errors = [];
  const byId = new Map();
  for (const [i, q] of (questions ?? []).entries()) {
    const res = validateQuestion(q, opts);
    for (const e of res.errors) errors.push({ ...e, index: i });
    if (q && q.itemId) {
      if (byId.has(q.itemId)) {
        errors.push({ code: 'dup-itemId', field: 'itemId', message: `duplicate itemId: ${q.itemId}`, index: i });
      } else {
        byId.set(q.itemId, q);
      }
    }
  }
  return { ok: errors.length === 0, errors, byId };
}

// Fields whose change counts as an "approved content/tag" change for revision
// purposes. Status transitions (accept/reject/undo) are NOT content changes.
const CONTENT_FIELDS = [
  'stem', 'type', 'options', 'answerOptionIds', 'marks', 'section', 'subject',
  'selection', 'digits', 'decimalPlaces', 'invalid', 'shuffle', 'tags',
  'difficultyTag', 'groupId',
];

function contentChanged(existing, patch) {
  return CONTENT_FIELDS.some((f) => {
    if (!(f in patch)) return false;
    return JSON.stringify(patch[f]) !== JSON.stringify(existing?.[f]);
  });
}

/**
 * Increment a question's revision when its approved content/tags change
 * (Rev4 §6.4). Status-only transitions (accept/reject/undo) do NOT bump; an
 * edit to the content of an already-approved question does.
 * @param {object} existing - persisted question
 * @param {object} patch - fields to apply
 * @returns {object} next record
 */
export function bumpRevision(existing, patch = {}) {
  const wasApproved = existing?.status === 'approved';
  const next = { ...existing, ...patch };
  if (wasApproved && contentChanged(existing, patch)) {
    next.rev = (Number(existing.rev) || 1) + 1;
  } else if (next.rev === undefined) {
    next.rev = 1;
  }
  return next;
}

export default {
  QUESTION_STATUSES,
  SHUFFLE_OPTIONS,
  QUESTION_SECTIONS,
  QUESTION_SCHEMA_VERSION,
  assignQuestionIdentity,
  validateQuestion,
  validateQuestionSet,
  bumpRevision,
};
