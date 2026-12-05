// src/services/grade-scan.js
// Bridge from a decoded scan to a persisted result (spec §17.2/§34: the PDF,
// map, scanner interpretation and answer-key/scoring workflow must be
// consistent). Pure function so it is testable without the DB: given the scan
// read output, the exam's key set and exam metadata, produce the result record
// shape the results views consume (totalScore, sectionScores, subjectScores,
// percentage, grade, rank placeholder, status, reviewItems).
//
// Convention: pure functions; app.js persists via store.createResult().

import { scoreResult } from './scoring.js';
import { resultStatus } from './results.js';
import { getGrade, totalPercent } from './ranking.js';
import { roundMarks } from '../utils/helpers.js';
import { DEFAULT_GRADE_BANDS } from '../utils/types.js';
import { normaliseSetNumber } from '../utils/exam-metadata.js';

function totalsToRows(totals, nameKey, extra = {}) {
  return Object.entries(totals || {}).map(([key, bucket]) => ({
    [nameKey]: key,
    score: roundMarks(bucket.score ?? 0),
    max: roundMarks(bucket.max ?? 0),
    attempted: bucket.attempted ?? 0,
    ...extra,
  }));
}

/**
 * Build a result record from a graded scan.
 *
 * @param {object} input
 * @param {object} input.scan - output of readAdmSheet/decodeSheet (reads[], reviewItems[], rollNumber, testId, templateId, questions)
 * @param {object} input.keySet - the exam's answer key set ({ negative, questions:[...] })
 * @param {object} input.exam - { id, name, maxMarks }
 * @param {string} [input.sheetId] - physical/logical sheet id
 * @param {string} [input.studentName]
 * @param {Array}  [input.gradeBands] - grade bands (default DEFAULT_GRADE_BANDS)
 * @param {object} [input.marking] - { correct, wrong, unanswered } (unused by scoreResult; kept for parity)
 * @returns {object} result record
 */
export function buildResultFromScan({ scan, keySet, exam, sheetId, studentName, gradeBands, marking } = {}) {
  if (!scan || !Array.isArray(scan.reads)) throw new Error('buildResultFromScan: scan.reads required');
  if (!keySet) throw new Error('buildResultFromScan: keySet required');
  if (!exam || !exam.id) throw new Error('buildResultFromScan: exam.id required');

  // scoreResult accepts an array of sets or a {sets:[...]} wrapper; a persisted
  // keySet is a single set object. Normalise so callers can pass the DB record.
  const scoringKey = Array.isArray(keySet)
    ? keySet
    : (Array.isArray(keySet.sets) ? keySet.sets : [keySet]);

  const scored = scoreResult({ reads: scan.reads, keySet: scoringKey, exam });
  const totalScore = roundMarks(scored.total?.score ?? 0);
  const maxMarks = roundMarks(scored.total?.max ?? (exam.maxMarks ?? 0));
  const percentage = totalPercent(totalScore, maxMarks);
  const bands = gradeBands || DEFAULT_GRADE_BANDS;
  const grade = getGrade(percentage, bands);

  const sectionScores = totalsToRows(scored.sectionTotals, 'section');
  const subjectScores = totalsToRows(scored.subjectTotals, 'subject');
  const questionScores = (scored.outcomes || []).map((row) => ({
    questionId: row.questionId,
    key: row.key,
    outcome: row.outcome,
    marks: roundMarks(row.marks ?? 0),
    max: roundMarks(row.max ?? 0),
    attempted: row.attempted === true,
  }));

  const reviewItems = (scan.reviewItems || []).map((item, i) => ({
    id: item.id || `rvi-${i}`,
    questionId: item.questionId ?? '',
    reason: item.reason || 'ambiguous',
    state: item.state === 'resolved' ? 'resolved' : 'open',
    note: item.note || '',
  }));

  const record = {
    examId: exam.id,
    setId: normaliseSetNumber(keySet.set) ?? (keySet.set || keySet.id || '01'),
    rollNumber: scan.rollNumber || '',
    studentId: scan.rollNumber || '',
    studentName: studentName || scan.studentName || '',
    sheetId: sheetId || `sheet-${exam.id}-${scan.rollNumber || Date.now()}`,
    templateId: scan.templateId || null,
    testId: scan.testId || null,
    createdAt: Date.now(),
    totalScore,
    maxMarks,
    percentage,
    grade,
    rank: null,
    percentile: null,
    sectionScores,
    subjectScores,
    questionScores,
    reads: scan.reads,
    reviewItems,
    status: resultStatus({ reviewItems }),
    attachment: 'pending',
    metadata: { marking: marking || null },
  };
  return record;
}

export default { buildResultFromScan };
