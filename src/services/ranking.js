// Ranking and grade computation for P1.4 (plan/05 §5.4).

import { roundMarks } from '../utils/helpers.js';

/**
 * Compute total percent for a student result.
 * @param {number} total - The student's total score.
 * @param {number} maxTotal - The maximum possible total score for the exam.
 * @returns {number} Percent rounded to six decimals.
 */
export function totalPercent(total, maxTotal) {
  if (maxTotal === 0) return 0;
  return roundMarks(total / maxTotal * 100);
}

/**
 * DEFAULT rank: 1 + count of students with a strictly higher total.
 * Tied students share a rank; the next rank is skipped.
 * @param {Array} results - Array of result objects with a `total` field.
 * @returns {Array} Same result objects with `rank` added.
 */
export function rankDefault(results) {
  const sorted = results.map(r => ({ ...r, total: r.total ?? 0 }))
    .sort((a, b) => b.total - a.total);
  for (let i = 0; i < sorted.length; i++) {
    let rank = 1;
    for (let j = 0; j < sorted.length; j++) {
      if (sorted[j].total > sorted[i].total) rank++;
    }
    sorted[i].rank = rank;
  }
  return sorted;
}

/**
 * CONTINUOUS (dense) rank: 1 + count of distinct totals strictly higher.
 * No gaps after ties.
 * @param {Array} results - Array of result objects with a `total` field.
 * @returns {Array} Same result objects with `rank` added.
 */
export function rankContinuous(results) {
  const totals = results.map(r => r.total ?? 0);
  const distinct = [...new Set(totals)].sort((a, b) => b - a);
  const rankMap = new Map();
  for (let i = 0; i < distinct.length; i++) {
    rankMap.set(distinct[i], i + 1);
  }
  return results.map(r => ({ ...r, rank: rankMap.get(r.total ?? 0) }));
}

/**
 * Compute percentile for each student.
 * Formula: 100 * (count strictly below + 0.5 * count equal) / N, rounded to 1 decimal.
 * @param {Array} results - Array of result objects with a `total` field.
 * @returns {Array} Same result objects with `percentile` added.
 */
export function percentile(results) {
  const totals = results.map(r => r.total ?? 0);
  return results.map(r => {
    let below = 0;
    let equal = 0;
    for (const t of totals) {
      if (t < r.total) below++;
      if (t === r.total) equal++;
    }
     const n = totals.length;
     return { ...r, percentile: roundMarks(100 * (below + 0.5 * equal) / n) };
  });
}

/**
 * Grade lookup: sort bands by lower bound descending, return first band whose
 * lower bound is at or below the percent. Gap resolution returns the lower band.
 * A percent below the lowest bound returns the lowest labelled band.
 * @param {number} percent - The student's total percent.
 * @param {Array} bands - Array of {min, max, label, pass?} grade bands.
 * @param {object|null} settings - Exam settings; if settings has `passPercent`,
 *   a student below pass is never assigned a grade above the failing band (F).
 * @returns {string} The grade label.
 */
export function getGrade(percent, bands, settings = null) {
  // Validate: every band has a label; sort by min descending.
  const sorted = bands
    .map(b => ({ min: b.min ?? -Infinity, max: b.max ?? Infinity, label: b.label, pass: b.pass }))
    .filter(b => b.label)
    .sort((a, b) => b.min - a.min);

  if (sorted.length === 0) return '';

  // Find the first band whose lower bound is at or below the percent.
  let grade = sorted[sorted.length - 1].label; // fallback to lowest
  for (const band of sorted) {
    if (percent >= band.min) {
      grade = band.label;
      break;
    }
  }

  // Failing student protection: if exam sets a passPercent and the student
  // is below it, never assign a grade above the failing band (F).
  if (settings && settings.passPercent !== null && percent < settings.passPercent) {
    const failingBand = sorted.find(b => b.pass === false) || sorted[sorted.length - 1];
    const gradeIndex = sorted.findIndex(b => b.label === grade);
    const failIndex = sorted.findIndex(b => b.label === failingBand.label);
    if (gradeIndex < failIndex) {
      grade = failingBand.label;
    }
  }

  return grade;
}

/**
 * Batch-compute rank, percentile, totalPercent and grade for all results.
 * @param {Array} results - Array of result objects with `total` field.
 * @param {number} maxTotal - Maximum possible total score.
 * @param {Array} bands - Grade bands.
 * @param {string} method - 'DEFAULT' or 'CONTINUOUS'.
 * @param {object|null} settings - Exam settings (optional passPercent).
 * @returns {Array} Results with `totalPercent`, `rank`, `percentile`, `grade` added.
 */
export function computeBatch(results, maxTotal, bands, method = 'DEFAULT', settings = null) {
  let batch = results.map(r => ({
    ...r,
    totalPercent: totalPercent(r.total ?? 0, maxTotal)
  }));

  if (method === 'CONTINUOUS') {
    batch = rankContinuous(batch);
  } else {
    batch = rankDefault(batch);
  }

  batch = percentile(batch);

  for (const r of batch) {
    r.grade = getGrade(r.totalPercent, bands, settings);
  }

  return batch;
}
