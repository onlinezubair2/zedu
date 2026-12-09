// Self-test for the scan -> graded-result bridge (grade-scan.js).
import { test, check, summary } from './_testkit.mjs';
import { buildResultFromScan } from '../src/services/grade-scan.js';

const keySet = {
  set: 'A',
  negative: true,
  questions: [
    { id: 1, type: 'MCQ', answer: 'B', section: 'S1', subject: 'Pharm', marks: 4, negative: 1 },
    { id: 2, type: 'MCQ', answer: 'C', section: 'S1', subject: 'Pharm', marks: 4, negative: 1 },
    { id: 3, type: 'MCQ', answer: 'A', section: 'S2', subject: 'Chem', marks: 4, negative: 1 },
  ],
};

// Helper: mark exactly one option per question.
function reads(answers) {
  const out = [];
  answers.forEach((ans, i) => {
    for (const opt of ['A', 'B', 'C', 'D']) {
      out.push({ questionId: i + 1, option: opt, fillRatio: opt === ans ? 0.9 : 0.02, state: opt === ans ? 'marked' : 'empty' });
    }
  });
  return out;
}

const exam = { id: 'exam-1', maxMarks: 12 };

test('all-correct scan scores full marks and grades A+', () => {
  const scan = { reads: reads(['B', 'C', 'A']), reviewItems: [], rollNumber: '12345' };
  const r = buildResultFromScan({ scan, keySet, exam, sheetId: 's1', studentName: 'Alice' });
  check('totalScore 12', r.totalScore === 12);
  check('maxMarks 12', r.maxMarks === 12);
  check('percentage 100', r.percentage === 100);
  check('grade A+', r.grade === 'A+');
  check('complete', r.status === 'complete');
  check('roll carried', r.rollNumber === '12345');
  check('exam id', r.examId === 'exam-1');
});

test('negative marking deducts per wrong answer', () => {
  // Spec §64: wrong = -negative (here -1) when negative marking is on.
  // q1 correct B (+4); q2 wrong A (-1); q3 wrong B (-1) => 2
  const scan = { reads: reads(['B', 'A', 'B']), reviewItems: [], rollNumber: '1' };
  const r = buildResultFromScan({ scan, keySet, exam });
  check('totalScore 2', r.totalScore === 2);
  check('question scores length 3', r.questionScores.length === 3);
  const wrong = r.questionScores.filter((q) => q.outcome === 'incorrect');
  check('two incorrect', wrong.length === 2);
  check('wrong each -1 marks', wrong.every((q) => q.marks === -1));
});

test('negative marking on without per-question amount defaults to -0.25', () => {
  const keyNoAmount = {
    set: '01', negative: true,
    questions: [{ id: 1, type: 'MCQ', answer: 'A', section: 'S1', subject: 'P', marks: 4 }],
  };
  const scan = { reads: reads(['B']), reviewItems: [], rollNumber: '1' };
  const r = buildResultFromScan({ scan, keySet: keyNoAmount, exam });
  const wrong = r.questionScores.find((q) => q.outcome === 'incorrect');
  check('wrong deducts 0.25', wrong && wrong.marks === -0.25);
});

test('teacher-defined set negativeValue overrides the 0.25 default', () => {
  const keyVal = {
    set: '01', negative: true, negativeValue: 0.5,
    questions: [{ id: 1, type: 'MCQ', answer: 'A', section: 'S1', subject: 'P', marks: 4 }],
  };
  const scan = { reads: reads(['B']), reviewItems: [], rollNumber: '1' };
  const r = buildResultFromScan({ scan, keySet: keyVal, exam });
  const wrong = r.questionScores.find((q) => q.outcome === 'incorrect');
  check('wrong deducts 0.5', wrong && wrong.marks === -0.5);
});

test('section and subject aggregation are present', () => {
  const scan = { reads: reads(['B', 'C', 'A']), reviewItems: [], rollNumber: '1' };
  const r = buildResultFromScan({ scan, keySet, exam });
  check('two sections', r.sectionScores.length === 2);
  check('two subjects', r.subjectScores.length === 2);
  const s1 = r.sectionScores.find((s) => s.section === 'S1');
  check('S1 score 8', s1 && s1.score === 8);
});

test('open review items make the result pending-review', () => {
  const scan = {
    reads: reads(['B', 'C', 'A']),
    reviewItems: [{ questionId: 2, reason: 'ambiguous-margin', state: 'open' }],
    rollNumber: '1',
  };
  const r = buildResultFromScan({ scan, keySet, exam });
  check('pending-review', r.status === 'pending-review');
  check('one review item', r.reviewItems.length === 1);
});

test('blank school: unattempted contributes 0 and no negative', () => {
  const scan = { reads: [], reviewItems: [], rollNumber: '1' };
  const r = buildResultFromScan({ scan, keySet, exam });
  check('totalScore 0', r.totalScore === 0);
  check('retains max', r.maxMarks > 0);
  check('grade F', r.grade === 'F');
});

test('missing inputs throw', () => {
  let threw = 0;
  try { buildResultFromScan({ keySet, exam }); } catch { threw++; }
  try { buildResultFromScan({ scan: { reads: [] }, exam }); } catch { threw++; }
  try { buildResultFromScan({ scan: { reads: [] }, keySet }); } catch { threw++; }
  check('three throws', threw === 3);
});

// D-075: negative marking is an exam-level setting; the key no longer carries it.
test('exam.negativeMarking + negativeMarks deduct per wrong answer (key has no negative)', () => {
  const plainKey = {
    set: '01',
    questions: [{ id: 1, type: 'MCQ_4', answer: 'A', section: 'S1', subject: 'P', marks: 4 }],
  };
  const negExam = { id: 'exam-2', maxMarks: 4, negativeMarking: true, negativeMarks: 0.5 };
  const scan = { reads: reads(['B']), reviewItems: [], rollNumber: '1' };
  const r = buildResultFromScan({ scan, keySet: plainKey, exam: negExam });
  const wrong = r.questionScores.find((q) => q.outcome === 'incorrect');
  check('wrong deducts 0.5 from exam setting', wrong && wrong.marks === -0.5);
  check('totalScore is -0.5', r.totalScore === -0.5);
});

test('exam.negativeMarking off ignores legacy key negative flag', () => {
  const legacyKey = {
    set: '01', negative: true, negativeValue: 1,
    questions: [{ id: 1, type: 'MCQ_4', answer: 'A', section: 'S1', subject: 'P', marks: 4 }],
  };
  const offExam = { id: 'exam-3', maxMarks: 4, negativeMarking: false };
  const scan = { reads: reads(['B']), reviewItems: [], rollNumber: '1' };
  const r = buildResultFromScan({ scan, keySet: legacyKey, exam: offExam });
  const wrong = r.questionScores.find((q) => q.outcome === 'incorrect');
  check('wrong earns 0 when exam marking is off', wrong && wrong.marks === 0);
});

summary();
