// Topic-level performance aggregation for reports (Phase 3).
//
// Pure functions over normalised report models (see report-model.js). Marks are
// summed from the same question rows the scoring engine produced; percentages
// are used for cross-topic comparisons so topics with different maximum marks
// remain comparable. Pending/provisional results are excluded from confirmed
// class averages unless the caller explicitly opts in.
//
// Missing topic metadata is never guessed: those questions are grouped under
// "Unclassified" and counted in `unclassifiedQuestions`.

const UNCLASSIFIED_ID = 'unclassified';
const UNCLASSIFIED_NAME = 'Unclassified';

function round(value, places = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const f = 10 ** places;
  return Math.round(value * f) / f;
}

function pct(obtained, maximum) {
  if (typeof obtained !== 'number' || typeof maximum !== 'number' || maximum <= 0) return null;
  return round((obtained / maximum) * 100, 2);
}

export function eligibleModels(models, { includePending = false } = {}) {
  return (models || []).filter((model) => {
    if (includePending) return model?.result?.status !== 'failed';
    return model?.result?.status === 'complete' && !model.result.provisional;
  });
}

function studentTopicRows(model) {
  const byTopic = new Map();
  for (const question of model.questions || []) {
    const id = question.topicId || UNCLASSIFIED_ID;
    if (!byTopic.has(id)) {
      byTopic.set(id, {
        topicId: id,
        topicName: question.topicName || UNCLASSIFIED_NAME,
        classified: question.classified !== false,
        obtained: 0,
        maximum: 0,
        questionCount: 0,
      });
    }
    const row = byTopic.get(id);
    row.obtained += typeof question.obtainedMarks === 'number' ? question.obtainedMarks : 0;
    row.maximum += typeof question.maximumMarks === 'number' ? question.maximumMarks : 0;
    row.questionCount += 1;
  }
  return [...byTopic.values()].map((row) => ({
    ...row,
    percentage: pct(row.obtained, row.maximum),
  }));
}

/**
 * Compute class-level topic analytics plus per-student topic rows.
 * @param {Array} models - normalised report models
 * @param {{includePending?:boolean}} [opts]
 * @returns {{topics:Array, students:Array, eligibleCount:number, pendingCount:number, unclassifiedQuestions:number}}
 */
export function computeTopicAnalytics(models, { includePending = false } = {}) {
  const all = models || [];
  const included = eligibleModels(all, { includePending });
  const topicMap = new Map();
  const studentRows = [];

  for (const model of included) {
    const rows = studentTopicRows(model);
    studentRows.push({
      resultId: model.result?.id ?? null,
      rollNumber: model.student?.rollNumber ?? '',
      studentName: model.student?.studentName ?? '',
      topics: rows,
    });
    for (const row of rows) {
      if (!topicMap.has(row.topicId)) {
        topicMap.set(row.topicId, {
          topicId: row.topicId,
          topicName: row.topicName,
          classified: row.classified,
          students: [],
          questionCount: 0,
          maximumMarks: 0,
        });
      }
      const topic = topicMap.get(row.topicId);
      topic.students.push({ ...row, rollNumber: model.student?.rollNumber ?? '' });
      topic.questionCount = Math.max(topic.questionCount, row.questionCount);
      topic.maximumMarks = Math.max(topic.maximumMarks, row.maximum);
    }
  }

  const topics = [...topicMap.values()].map((topic) => {
    const percentages = topic.students.map((s) => s.percentage).filter((p) => p !== null);
    const classAveragePercentage = percentages.length
      ? round(percentages.reduce((sum, value) => sum + value, 0) / percentages.length, 2)
      : null;
    const maxPercentage = percentages.length ? Math.max(...percentages) : null;
    const topStudents = topic.students.filter((s) => s.percentage === maxPercentage);
    const averageMarks = classAveragePercentage === null || topic.maximumMarks <= 0
      ? null
      : round((classAveragePercentage / 100) * topic.maximumMarks, 2);
    return {
      topicId: topic.topicId,
      topicName: topic.topicName,
      classified: topic.classified,
      maximumMarks: topic.maximumMarks,
      classAverageMarks: averageMarks,
      classAveragePercentage,
      topStudentMarks: maxPercentage === null ? null : round((maxPercentage / 100) * topic.maximumMarks, 2),
      topStudentPercentage: maxPercentage,
      topStudentRollNumber: topStudents[0]?.rollNumber ?? null,
      topStudentRollNumbers: topStudents.map((s) => s.rollNumber),
      studentsIncluded: percentages.length,
      questionCount: topic.questionCount,
    };
  }).sort((a, b) => a.topicName.localeCompare(b.topicName));

  const unclassifiedQuestions = included.reduce((sum, model) => (
    sum + (model.questions || []).filter((q) => q.classified === false).length
  ), 0);

  return {
    topics,
    students: studentRows,
    eligibleCount: included.length,
    pendingCount: all.length - included.length,
    unclassifiedQuestions,
  };
}

/**
 * Student topic rows compared with the class topic summary.
 * @param {object} model - one normalised report model
 * @param {Array} classTopics - topics from computeTopicAnalytics
 */
export function studentTopicComparison(model, classTopics) {
  const own = new Map(studentTopicRows(model).map((row) => [row.topicId, row]));
  return (classTopics || []).map((topic) => {
    const row = own.get(topic.topicId) || {
      topicId: topic.topicId,
      topicName: topic.topicName,
      obtained: null,
      maximum: topic.maximumMarks,
      percentage: null,
      questionCount: 0,
    };
    const difference = row.percentage === null || topic.classAveragePercentage === null
      ? null
      : round(row.percentage - topic.classAveragePercentage, 2);
    return {
      topicId: topic.topicId,
      topicName: topic.topicName,
      studentMarks: row.obtained,
      maximumMarks: row.maximum ?? topic.maximumMarks,
      studentPercentage: row.percentage,
      classAveragePercentage: topic.classAveragePercentage,
      topStudentPercentage: topic.topStudentPercentage,
      topStudentRollNumber: topic.topStudentRollNumber,
      differenceFromAverage: difference,
      comparison: difference === null ? 'unavailable'
        : difference > 1 ? 'above' : difference < -1 ? 'below' : 'at-average',
    };
  });
}

export default {
  eligibleModels,
  computeTopicAnalytics,
  studentTopicComparison,
};
