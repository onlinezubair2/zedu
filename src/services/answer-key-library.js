// src/services/answer-key-library.js
// Persistent answer-key library (P2.9): CRUD over the EvalBeeClone `keySets`
// store, exam-type aware. Reuses the store's createKeySet / getKeySetsByExam /
// deleteKeySet and the answer-key CSV codec for import/export. Sessions (quick
// scan) persist independently of full exams via a dedicated library exam id.
//
// Convention: no direct IDB here; the store instance is injected.

import { parseAnswerKeyCsv, serializeAnswerKeyCsv } from './answer-key-csv.js';
import { getPresetById } from './standard-sheets.js';
import { normaliseSetNumber, normaliseTestId } from '../utils/exam-metadata.js';

// A synthetic "exam" id under which standalone quick-scan keys live so they do
// not collide with real exam keys (quick scan is exam-independent).
export const QUICK_SCAN_LIBRARY_ID = '__quick_scan_library__';

// Normalise a set-level negative-marking deduction to a non-negative number, or
// null when unset (scoring then falls back to its 0.25 default). The deduction
// only applies when the set's `negative` flag is on.
export function normaliseNegativeValue(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

/**
 * Save (create or update) a key into the library.
 * @param {object} store - EvalBeeClone instance
 * @param {{id?:string, name?:string, examId?:string, set?:string, negative?:boolean, questions?:Array}} key
 * @returns {Promise<object>} the stored key
 */
export async function saveKey(store, key) {
  const keySet = {
    id: key.id || `keyset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: key.name || '',
    examId: key.examId || QUICK_SCAN_LIBRARY_ID,
    set: normaliseSetNumber(key.set) ?? '01',
    testId: normaliseTestId(key.testId),
    negative: !!key.negative,
    negativeValue: normaliseNegativeValue(key.negativeValue),
    questions: Array.isArray(key.questions) ? key.questions : [],
    createdAt: key.createdAt || Date.now(),
  };
  validateKey(keySet);
  return store.createKeySet(keySet);
}

/**
 * List keys in the library (optionally for one exam id).
 * @param {object} store
 * @param {string} [examId]
 * @returns {Promise<Array>}
 */
export async function listKeys(store, examId) {
  if (examId) return store.getKeySetsByExam(examId);
  return store.getKeySetsByExam(QUICK_SCAN_LIBRARY_ID);
}

/**
 * Load one key by id.
 * @param {object} store
 * @param {string} id
 */
export async function loadKey(store, id) {
  return store.getKeySet(id);
}

/**
 * Delete a key by id.
 * @param {object} store
 * @param {string} id
 */
export async function deleteKey(store, id) {
  return store.deleteKeySet(id);
}

/**
 * Import a key from CSV text into the library.
 * @param {object} store
 * @param {string} csvText
 * @param {{name?:string, examId?:string}} [meta]
 * @returns {Promise<Array>} stored key sets (one per set code)
 */
export async function importKeysFromCsv(store, csvText, meta = {}) {
  const sets = parseAnswerKeyCsv(csvText);
  const stored = [];
  for (const set of sets) {
    const saved = await saveKey(store, {
      name: meta.name || `Imported ${set.set}`,
      examId: meta.examId,
      set: set.set,
      testId: set.testId,
      negative: set.negative,
      negativeValue: set.negativeValue,
      questions: set.questions,
    });
    stored.push(saved);
  }
  return stored;
}

/**
 * Export a key to CSV text.
 * @param {object} keySet
 * @returns {string}
 */
export function exportKeyToCsv(keySet) {
  // The library stores a single flat keySet ({set, negative, questions}); the
  // CSV codec expects { sets: [...] }, so wrap it.
  if (keySet && Array.isArray(keySet.sets)) return serializeAnswerKeyCsv(keySet);
  return serializeAnswerKeyCsv({
    sets: [{
      set: normaliseSetNumber(keySet.set) ?? '01',
      testId: normaliseTestId(keySet.testId),
      negative: !!keySet.negative,
      negativeValue: normaliseNegativeValue(keySet.negativeValue),
      questions: keySet.questions || [],
    }],
  });
}

/**
 * Validate a key: non-empty questions, known preset capacity for numeric
 * blocks (D-026). Throws with a readable message on the first problem.
 * @param {{questions:Array, negative?:boolean}} keySet
 * @returns {true}
 */
export function validateKey(keySet) {
  if (!Array.isArray(keySet.questions) || keySet.questions.length === 0) {
    throw new Error('Answer key must have at least one question');
  }
  for (let i = 0; i < keySet.questions.length; i++) {
    const q = keySet.questions[i];
    if (q === null || q === undefined || q.id === undefined || q.id === null) {
      throw new Error(`Answer key question ${i + 1} is missing an id`);
    }
  }
  return true;
}

/**
 * Check that a key's numeric questions fit a preset's numeric-block capacity.
 * @param {Array} questions
 * @param {string} presetId - e.g. 'EVB-S50'
 * @returns {{ fits:boolean, needed:number, capacity:number }}
 */
export function numericCapacity(questions, presetId) {
  const needed = (questions || []).filter((q) => q.type === 'NUMERICAL' || q.type === 'DECIMAL').length;
  const preset = getPresetById(presetId);
  const capacity = preset && preset.numeric ? (preset.numeric.blockCount ?? 0) : 0;
  return { fits: needed <= capacity, needed, capacity };
}

export default {
  QUICK_SCAN_LIBRARY_ID,
  saveKey,
  listKeys,
  loadKey,
  deleteKey,
  importKeysFromCsv,
  exportKeyToCsv,
  validateKey,
  numericCapacity,
};
