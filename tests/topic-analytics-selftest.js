// Self-test for the report-model adapter and topic analytics (Phase 3).
import { test, check, summary } from './_testkit.mjs';

import { buildReportModel, buildReportModels, resolveTopic } from '../src/services/report-model.js';
import { computeTopicAnalytics, studentTopicComparison } from '../src/services/topic-analytics.js';

const exam = {
  id: 'e1', name: 'Topic Fixture', maxMarks: 20, classId: 'c1',
  subjectLabel: 'Physics', academicYear: '2026-27', instituteName: 'Zedu School and College',
};

const keySets = [{
  id: 'k1', set: '01', testId: '201',
  questions: [
    { id: 1, answer: 'A', meta: { topic: 'Motion' } },
    { id: 2, answer: 'B', meta: { topic: 'Motion' } },
    { id: 3, answer: 'C', meta: { topic: 'Force' } },
    { id: 4, answer: 'D' },
  ],
}];

function result(id, roll, name, rows, status = 'complete') {
  return {
    id, examId: 'e1', setId: '01', rollNumber: roll, studentName: name,
    totalScore: rows.reduce((sum, row) => sum + (row.marks ?? 0), 0),
    maxMarks: 20, percentage: rows.reduce((sum, row) => sum + (row.marks ?? 0), 0) / 20 * 100,
    grade: 'A', rank: 1, status,
    questionScores: rows,
    reads: rows.map((row) => ({ questionId: row.questionId, option: row.option ?? 'A', fillRatio: 0.9 })),
    reviewItems: [],
  };
}

const rowsA = [
  { questionId: 1, key: 'A', outcome: 'correct', marks: 3, max: 5, attempted: true, option: 'A' },
  { questionId: 2, key: 'B', outcome: 'incorrect', marks: 0, max: 5, attempted: true, option: 'C' },
  { questionId: 3, key: 'C', outcome: 'correct', marks: 8, max: 10, attempted: true, option: 'C' },
  { questionId: 4, key: 'D', outcome: 'unattempted', marks: 0, max: 0, attempted: false },
];
const rowsB = [
  { questionId: 1, key: 'A', outcome: 'correct', marks: 4, max: 5, attempted: true, option: 'A' },
  { questionId: 2, key: 'B', outcome: 'correct', marks: 5, max: 5, attempted: true, option: 'B' },
  { questionId: 3, key: 'C', outcome: 'incorrect', marks: 0, max: 10, attempted: true, option: 'A' },
  { questionId: 4, key: 'D', outcome: 'unattempted', marks: 0, max: 0, attempted: false },
];
const rowsC = [
  { questionId: 1, key: 'A', outcome: 'correct', marks: 5, max: 5, attempted: true, option: 'A' },
  { questionId: 2, key: 'B', outcome: 'correct', marks: 5, max: 5, attempted: true, option: 'B' },
  { questionId: 3, key: 'C', outcome: 'correct', marks: 10, max: 10, attempted: true, option: 'C' },
  { questionId: 4, key: 'D', outcome: 'correct', marks: 0, max: 0, attempted: true, option: 'D' },
];

test('report model resolves key metadata without inventing topics', () => {
  const model = buildReportModel({ exam, result: result('r1', '101', 'A', rowsA), keySets });
  check('student identity', model.student.rollNumber === '101' && model.student.studentName === 'A');
  check('marks mapped', model.result.obtainedMarks === 11 && model.result.maximumMarks === 20);
  check('percentage mapped', model.result.percentage === 55);
  check('four questions', model.questions.length === 4);
  check('topic from key meta', model.questions[0].topicName === 'Motion');
  check('missing topic is Unclassified', model.questions[3].topicName === 'Unclassified' && model.questions[3].classified === false);
  check('student answer from reads', model.questions[0].studentAnswer === 'A');
  check('review flag false', model.questions[0].reviewRequired === false);
});

test('resolveTopic prefers topic then chapter, else Unclassified', () => {
  check('topic wins', resolveTopic({ topic: 'Motion', chapter: 'Ch 1' }).topicName === 'Motion');
  check('chapter fallback', resolveTopic({ chapter: 'Ch 1' }).topicName === 'Ch 1');
  check('unclassified', resolveTopic({}).topicId === 'unclassified');
});

test('class topic analytics uses per-student percentages', () => {
  const models = [
    buildReportModel({ exam, result: result('r1', '101', 'A', rowsA), keySets }),
    buildReportModel({ exam, result: result('r2', '102', 'B', rowsB), keySets }),
    buildReportModel({ exam, result: result('r3', '103', 'C', rowsC), keySets }),
  ];
  const analytics = computeTopicAnalytics(models);
  check('three eligible students', analytics.eligibleCount === 3);
  const motion = analytics.topics.find((t2) => t2.topicName === 'Motion');
  const force = analytics.topics.find((t2) => t2.topicName === 'Force');
  check('Motion class average 73.33%', motion.classAveragePercentage === 73.33);
  check('Force class average 60%', force.classAveragePercentage === 60);
  check('Motion top 100%', motion.topStudentPercentage === 100);
  check('Motion top roll is C', motion.topStudentRollNumber === '103' && motion.topStudentRollNumbers.length === 1);
  check('topic max marks summed', motion.maximumMarks === 10 && force.maximumMarks === 10);
  check('unclassified count', analytics.unclassifiedQuestions === 3);
  check('student topic comparison', (() => {
    const rows = studentTopicComparison(models[0], analytics.topics);
    const m = rows.find((r) => r.topicName === 'Motion');
    return m.studentPercentage === 30 && m.differenceFromAverage === -43.33;
  })());
});

test('pending results are excluded from confirmed averages', () => {
  const models = [
    buildReportModel({ exam, result: result('r1', '101', 'A', rowsA), keySets }),
    buildReportModel({ exam, result: result('r2', '102', 'B', rowsB, 'pending-review'), keySets }),
  ];
  const analytics = computeTopicAnalytics(models);
  check('only one eligible', analytics.eligibleCount === 1);
  check('one pending', analytics.pendingCount === 1);
  const motion = analytics.topics.find((t2) => t2.topicName === 'Motion');
  check('pending excluded from average', motion.classAveragePercentage === 30);
});

test('no eligible students yields empty topics without errors', () => {
  const models = [buildReportModel({ exam, result: result('r1', '101', 'A', rowsA, 'pending-review'), keySets })];
  const analytics = computeTopicAnalytics(models);
  check('no eligible', analytics.eligibleCount === 0);
  check('no topics', analytics.topics.length === 0);
});

test('compact reads are expanded for student answers', () => {
  const compact = result('r9', '109', 'Z', rowsA.slice(0, 1));
  compact.reads = [{ questionId: 1, fills: { A: 0.9, B: 0.1 }, confidences: { A: 0.9 }, states: { A: 'marked' } }];
  const model = buildReportModel({ exam, result: compact, keySets });
  check('compact read expanded to option fill', model.questions[0].studentAnswer === 'A');
  check('normalised reads available', model.reads.some((r) => r.option === 'A'));
});

test('buildReportModels keeps one row per result', () => {
  const models = buildReportModels({ exam, results: [result('r1', '101', 'A', rowsA)], keySets });
  check('one model', models.length === 1);
  check('exam context copied', models[0].exam.name === 'Topic Fixture');
});

summary();
