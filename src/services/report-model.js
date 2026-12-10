// Report data adapter (Phase 0 of the live-annotation/report work).
//
// Persisted results exist in more than one shape: results from grade-scan use
// `totalScore` / `questionScores` / `subjectScores`, while older report code
// also accepts `total` / `outcomes` / `totalPercent`. This module normalises
// those records into one stable reporting contract without changing the stored
// schema or the scoring engine.
//
// Missing values are represented as null/undefined where the source is unknown
// (never silently coerced to a misleading zero).

const UNCLASSIFIED_ID = 'unclassified';
const UNCLASSIFIED_NAME = 'Unclassified';

export const REPORT_ROW_STATES = {
  COMPLETE: 'complete',
  PROVISIONAL: 'provisional',
  PENDING_REVIEW: 'pending-review',
  FAILED: 'failed',
};

function numberOrNull(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function roundNumber(value, places = 6) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const f = 10 ** places;
  return Math.round(value * f) / f;
}

export function normalizeReads(reads) {
  const out = [];
  for (const read of reads || []) {
    if (read && read.fills && typeof read.fills === 'object') {
      for (const [option, fillRatio] of Object.entries(read.fills)) {
        out.push({
          questionId: read.questionId,
          option,
          fillRatio: numberOrNull(fillRatio) ?? 0,
          confidence: numberOrNull(read.confidences?.[option]) ?? 0,
          state: read.states?.[option] ?? 'unmarked',
        });
      }
    } else {
      out.push(read);
    }
  }
  return out;
}

export function dominantPick(reads, questionId) {
  let best = null;
  let bestRatio = 0;
  for (const read of normalizeReads(reads)) {
    if (String(read.questionId) !== String(questionId)) continue;
    const ratio = numberOrNull(read.fillRatio) ?? 0;
    if (ratio >= 0.5 && ratio > bestRatio) {
      bestRatio = ratio;
      best = read.option;
    }
  }
  return best;
}

export function resolveTopic(meta = {}) {
  const topicName = meta.topicName || meta.topic || meta.chapterName || meta.chapter || null;
  const topicId = meta.topicId || meta.chapterId || null;
  if (!topicName && !topicId) {
    return { topicId: UNCLASSIFIED_ID, topicName: UNCLASSIFIED_NAME, classified: false };
  }
  return {
    topicId: topicId || String(topicName),
    topicName: topicName || String(topicId),
    classified: true,
  };
}

function findKeySet(keySets, setId) {
  const sets = Array.isArray(keySets) ? keySets : [];
  if (sets.length === 0) return null;
  return sets.find((set) => String(set.set) === String(setId))
    || sets.find((set) => String(set.set) === '01')
    || sets[0];
}

function keyQuestionMap(keySet) {
  const map = new Map();
  for (const question of keySet?.questions || []) {
    map.set(String(question.id ?? question.questionId), question);
  }
  return map;
}

export function reportRowState(result) {
  if (result?.provisional) return REPORT_ROW_STATES.PROVISIONAL;
  if (result?.status === 'failed' || result?.recognitionFailed) return REPORT_ROW_STATES.FAILED;
  if (result?.status === 'pending-review') return REPORT_ROW_STATES.PENDING_REVIEW;
  return REPORT_ROW_STATES.COMPLETE;
}

/**
 * Build one reporting model from a persisted result.
 * @param {{exam:object, result:object, keySets:object[], sheetImage?:object}} input
 * @returns {object} stable report contract
 */
export function buildReportModel({ exam = {}, result = {}, keySets = [], sheetImage = null } = {}) {
  const setId = result.setId ?? result.set ?? '01';
  const keySet = findKeySet(keySets, setId);
  const keyById = keyQuestionMap(keySet);
  const normalizedReads = normalizeReads(result.reads);
  const reviewQuestions = new Set(
    (result.reviewItems || [])
      .filter((item) => item && item.state !== 'resolved')
      .map((item) => String(item.questionId)),
  );

  const scoreRows = Array.isArray(result.questionScores) && result.questionScores.length > 0
    ? result.questionScores
    : (keySet?.questions || []).map((question) => ({
      questionId: question.id ?? question.questionId,
      key: question.answer,
      outcome: null,
      marks: null,
      max: numberOrNull(question.marks) ?? 1,
      attempted: null,
    }));

  const questions = scoreRows.map((row) => {
    const questionId = row.questionId ?? row.id;
    const keyQuestion = keyById.get(String(questionId)) || {};
    const meta = {
      ...(keyQuestion.meta || {}),
      ...(row.topic || row.topicName ? { topic: row.topic || row.topicName } : {}),
      ...(row.topicId ? { topicId: row.topicId } : {}),
      ...(keyQuestion.topic ? { topic: keyQuestion.topic } : {}),
      ...(keyQuestion.chapter ? { chapter: keyQuestion.chapter } : {}),
    };
    const topic = resolveTopic({ ...keyQuestion, ...row, ...meta });
    const studentAnswer = dominantPick(normalizedReads, questionId);
    return {
      questionId,
      topicId: topic.topicId,
      topicName: topic.topicName,
      classified: topic.classified,
      subtopicId: meta.subtopicId || null,
      subtopicName: meta.subtopic || meta.subtopicName || null,
      studentAnswer: studentAnswer ?? null,
      correctAnswer: row.key ?? keyQuestion.answer ?? null,
      outcome: row.outcome ?? row.state ?? null,
      obtainedMarks: numberOrNull(row.marks),
      maximumMarks: numberOrNull(row.max) ?? numberOrNull(keyQuestion.marks) ?? 1,
      attempted: row.attempted ?? Boolean(studentAnswer),
      reviewRequired: reviewQuestions.has(String(questionId)),
    };
  });

  const obtainedMarks = numberOrNull(result.totalScore)
    ?? numberOrNull(result.total?.score)
    ?? numberOrNull(result.total)
    ?? null;
  const maximumMarks = numberOrNull(result.maxMarks)
    ?? numberOrNull(result.max)
    ?? numberOrNull(exam.maxMarks)
    ?? null;
  const rawPercentage = numberOrNull(result.percentage)
    ?? numberOrNull(result.totalPercent)
    ?? (obtainedMarks !== null && maximumMarks ? obtainedMarks / maximumMarks * 100 : null);
  const percentage = roundNumber(rawPercentage);

  const image = sheetImage || null;
  return {
    exam: {
      id: exam.id ?? result.examId ?? null,
      name: exam.name ?? '',
      classId: exam.classId ?? null,
      subjectId: exam.subjectId ?? null,
      subjectLabel: exam.subjectLabel ?? exam.contextSnapshot?.context?.subjectLabel ?? '',
      academicYear: exam.academicYear ?? exam.contextSnapshot?.context?.academicYear ?? '',
      examDate: exam.examDate ?? '',
      institutionName: exam.instituteName ?? '',
      maximumMarks,
    },
    student: {
      studentId: result.studentId ?? result.rollNumber ?? '',
      rollNumber: result.rollNumber ?? '',
      studentName: result.studentName ?? '',
    },
    result: {
      id: result.id ?? null,
      obtainedMarks,
      maximumMarks,
      percentage: percentage === null ? null : Number(percentage),
      grade: result.grade ?? '',
      rank: numberOrNull(result.rank),
      percentile: numberOrNull(result.percentile),
      status: reportRowState(result),
      provisional: Boolean(result.provisional),
      reviewCount: (result.reviewItems || []).filter((item) => item && item.state !== 'resolved').length,
      setId,
      createdAt: result.createdAt ?? null,
    },
    questions,
    reads: normalizedReads,
    sheet: {
      sheetId: result.sheetId || image?.sheetId || '',
      imageId: image?.id ?? null,
      imageAvailable: Boolean(image?.blob),
      templateId: result.templateId || image?.templateId || null,
      width: image?.width ?? null,
      height: image?.height ?? null,
      homography: image?.homography ?? result.homography ?? null,
    },
    raw: { result, keySet },
  };
}

export function buildReportModels({ exam, results, keySets, imagesByResult = new Map() } = {}) {
  return (results || []).map((result) => buildReportModel({
    exam,
    result,
    keySets,
    sheetImage: imagesByResult.get(result.id) || null,
  }));
}

export function isEligibleForConfirmedAnalytics(model) {
  return model?.result?.status === REPORT_ROW_STATES.COMPLETE && !model.result.provisional;
}

export default {
  REPORT_ROW_STATES,
  dominantPick,
  normalizeReads,
  resolveTopic,
  reportRowState,
  buildReportModel,
  buildReportModels,
  isEligibleForConfirmedAnalytics,
};
