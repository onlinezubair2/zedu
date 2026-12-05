// Item analytics for P1.5 (plan/05 §5.5).
//
// Computes per-item difficulty, discrimination (point-biserial), and flags
// from a batch of scored results. Invalid and SUBJECTIVE questions are excluded
// from difficulty/discrimination; their count is reported.

import { OUTCOMES } from './scoring.js';
import { roundMarks } from '../utils/helpers.js';

const DISCRIMINATION_LOW_THRESHOLD = 0.20;
const DIFFICULTY_EXTREME_LOW = 0.05;
const DIFFICULTY_EXTREME_HIGH = 0.95;
const DIFFICULTY_WRONG_KEY_SUSPECT = 0.15;

/**
 * Compute standard deviation of an array of numbers.
 * @param {number[]} values
 * @returns {number} Population standard deviation (zero if length < 2).
 */
function populationStdDev(values) {
  if (values.length < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const sq = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(sq);
}

/**
 * Compute item statistics for a single question across all results.
 * @param {Array} allResults - Full results array (each has outcomes[], total).
 * @param {object} exam - Exam data (maxMarks, keySet).
 * @param {string} questionId - The question to compute stats for.
 * @param {string} setId - The answer-key set label.
 * @returns {object|null} Stats object or null if excluded.
 */
function computeItemStatsForQuestion(allResults, exam, questionId, setId) {
  // Gather question objects from the key to determine type/invalid flags.
  const keySets = Array.isArray(exam.keySet) ? exam.keySet : (exam.keySet?.sets ?? []);
  let questionMeta = null;
  for (const set of keySets) {
    for (const q of set?.questions ?? []) {
      if (q.id === questionId && set.set === setId) {
        questionMeta = q;
        break;
      }
    }
    if (questionMeta) break;
  }

  if (!questionMeta) return null;

  // Exclude invalid and SUBJECTIVE from difficulty/discrimination.
  if (questionMeta.invalid || questionMeta.type === 'SUBJECTIVE') {
    return { questionId, set: setId, excluded: true };
  }

  const correctCount = [];
  const totalScores = [];

  for (const result of allResults) {
    const outcomeRow = result.outcomes?.find((o) => o.questionId === questionId && o.set === setId);
    if (!outcomeRow) continue;

    const outcome = outcomeRow.outcome;
    const isCorrect = outcome === OUTCOMES.CORRECT || outcome === OUTCOMES.PARTIAL_CORRECT || outcome === OUTCOMES.NUMERIC_MATCH;
    const isScored = outcome !== OUTCOMES.UNATTEMPTED && outcome !== OUTCOMES.INVALID && outcome !== OUTCOMES.SUBJECTIVE;

    if (isScored) {
      totalScores.push(result.total?.score ?? 0);
      correctCount.push(isCorrect);
    }
  }

  const scoredCount = correctCount.length;
  if (scoredCount === 0) return { questionId, set: setId, attempts: 0, correct: 0, difficulty: null, discrimination: null, flags: [] };

  const correctSum = correctCount.reduce((s, v) => s + (v ? 1 : 0), 0);

  // Difficulty = correct / scored
  const difficulty = roundMarks(correctSum / scoredCount);

  // Discrimination: point-biserial correlation
  let discrimination = null;
  if (correctSum > 0 && correctSum < scoredCount) {
    const s = populationStdDev(totalScores);
    if (s > 0) {
      const m1Arr = totalScores.filter((_, i) => correctCount[i]);
      const m0Arr = totalScores.filter((_, i) => !correctCount[i]);
      const m1 = m1Arr.reduce((s, v) => s + v, 0) / m1Arr.length;
      const m0 = m0Arr.reduce((s, v) => s + v, 0) / m0Arr.length;
      const p = correctSum / scoredCount;
      const q = 1 - p;
      discrimination = roundMarks((m1 - m0) / s * Math.sqrt(p * q));
    }
  }

  // Flags
  const flags = [];
  if (discrimination !== null && discrimination < DISCRIMINATION_LOW_THRESHOLD) flags.push('low-discrimination');
  if (difficulty !== null && (difficulty < DIFFICULTY_EXTREME_LOW || difficulty > DIFFICULTY_EXTREME_HIGH)) flags.push('extreme-difficulty');
  if (difficulty !== null && discrimination !== null && difficulty < DIFFICULTY_WRONG_KEY_SUSPECT && discrimination <= 0) {
    flags.push('wrong-key-suspect');
  }

  return { questionId, set: setId, attempts: scoredCount, correct: correctSum, difficulty, discrimination, flags };
}

/**
 * Compute item analytics for all questions across all answer-key sets.
 * @param {Array} results - Array of result objects (each has outcomes[], total).
 * @param {object} exam - Exam data (keySet, maxMarks).
 * @returns {object} { items: [{questionId, set, attempts, correct, difficulty, discrimination, flags}], excludedCount: number }
 */
export function computeItemStats(results, exam) {
  if (!results || results.length === 0) {
    return { items: [], excludedCount: 0 };
  }

  const keySets = Array.isArray(exam.keySet) ? exam.keySet : (exam.keySet?.sets ?? []);
  const items = [];
  let excludedCount = 0;

  for (const set of keySets) {
    const setId = set.set ?? '';
    for (const q of set?.questions ?? []) {
      const stats = computeItemStatsForQuestion(results, exam, q.id, setId);
      if (!stats) continue;
      if (stats.excluded) {
        excludedCount++;
        continue;
      }
      items.push(stats);
    }
  }

  return { items, excludedCount };
}
