// tests/fixture-factory/config.js
// Fixture factory configuration (P2.3). Ground truth, student patterns,
// and layout parameters for deterministic OMR test set generation.
//
// Convention: pure data + pure functions. No imports.

const QUESTION_COUNT = 50; // Use EVB-S50 as the base preset for fixture generation

const ANSWER_KEY = [];
(function buildAnswerKey() {
  const options = ['A', 'B', 'C', 'D', 'E'];
  // Deterministic pseudo-random answer key (seed: 42)
  let seed = 42;
  function next() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  }
  for (let i = 0; i < QUESTION_COUNT; i++) {
    ANSWER_KEY[i] = options[next() % options.length];
  }
})();

// Student patterns - each exercises a different scenario
// Pattern types: allCorrect, allWrong, random, setCodeEdge, nearBlank, mixedConfidence,
//                faintMarks, heavyErasure, sparseAttempt, allOptionE
const STUDENTS = [
  {
    id: 1,
    name: 'Student_AlwaysRight',
    rollNumber: '2025001',
    pattern: 'allCorrect',
    description: 'All answers match the key, clean fills',
  },
  {
    id: 2,
    name: 'Student_AlwaysWrong',
    rollNumber: '2025002',
    pattern: 'allWrong',
    description: 'Every answer is the opposite of the key',
  },
  {
    id: 3,
    name: 'Student_Random',
    rollNumber: '2025003',
    pattern: 'random',
    description: 'Random answers, ~25% expected accuracy',
  },
  {
    id: 4,
    name: 'Student_NearBlank',
    rollNumber: '2025004',
    pattern: 'nearBlank',
    description: 'Only 10 questions attempted, rest empty',
  },
  {
    id: 5,
    name: 'Student_MixedConfidence',
    rollNumber: '2025005',
    pattern: 'mixedConfidence',
    description: 'Mix of strong and borderline fills',
  },
  {
    id: 6,
    name: 'Student_FaintMarks',
    rollNumber: '2025006',
    pattern: 'faintMarks',
    description: 'Light pencil marks, fills near review threshold',
  },
  {
    id: 7,
    name: 'Student_ErasureResidue',
    rollNumber: '2025007',
    pattern: 'heavyErasure',
    description: 'Erasure residue on wrong options, correct answer clean',
  },
  {
    id: 8,
    name: 'Student_Sparse',
    rollNumber: '2025008',
    pattern: 'sparseAttempt',
    description: 'Only questions divisible by 5 attempted',
  },
  {
    id: 9,
    name: 'Student_AllE',
    rollNumber: '2025009',
    pattern: 'allOptionE',
    description: 'All answers marked as E',
  },
  {
    id: 10,
    name: 'Student_Borderline',
    rollNumber: '2025010',
    pattern: 'borderline',
    description: 'Fills deliberately placed in the review band (0.09-0.14)',
  },
];

function generateStudentAnswers(student, key) {
  let seed = student.id * 1000 + 7;
  function next() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  }

  const options = ['A', 'B', 'C', 'D', 'E'];
  const answers = {};

  switch (student.pattern) {
    case 'allCorrect':
      for (let i = 0; i < key.length; i++) {
        answers[i] = key[i];
      }
      break;

    case 'allWrong':
      for (let i = 0; i < key.length; i++) {
        const keyIdx = options.indexOf(key[i]);
        let wrongIdx;
        do {
          wrongIdx = next() % options.length;
        } while (wrongIdx === keyIdx);
        answers[i] = options[wrongIdx];
      }
      break;

    case 'random':
      for (let i = 0; i < key.length; i++) {
        answers[i] = options[next() % options.length];
      }
      break;

    case 'nearBlank':
      // Only answer 10 questions (indices 0, 5, 10, 15, 20, 25, 30, 35, 40, 45)
      const attempted = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
      for (let i = 0; i < key.length; i++) {
        if (attempted.includes(i)) {
          answers[i] = key[i]; // All correct among attempted
        }
      }
      break;

    case 'mixedConfidence':
      for (let i = 0; i < key.length; i++) {
        if (i % 3 === 0) {
          answers[i] = key[i]; // Correct, strong fill
        } else if (i % 3 === 1) {
          const wrongIdx = (options.indexOf(key[i]) + 2) % options.length;
          answers[i] = options[wrongIdx]; // Wrong, strong fill
        } else {
          answers[i] = options[next() % options.length]; // Random
        }
      }
      break;

    case 'faintMarks':
      for (let i = 0; i < key.length; i++) {
        answers[i] = key[i]; // All correct but faint
      }
      break;

    case 'heavyErasure':
      for (let i = 0; i < key.length; i++) {
        const wrongIdx = (options.indexOf(key[i]) + 1) % options.length;
        answers[i] = key[i]; // Correct answer, but residue on wrong
      }
      break;

    case 'sparseAttempt':
      for (let i = 0; i < key.length; i++) {
        if (i % 5 === 0) {
          answers[i] = key[i];
        }
      }
      break;

    case 'allOptionE':
      for (let i = 0; i < key.length; i++) {
        answers[i] = 'E';
      }
      break;

    case 'borderline':
      for (let i = 0; i < key.length; i++) {
        if (i % 2 === 0) {
          answers[i] = key[i];
        } else {
          const wrongIdx = (options.indexOf(key[i]) + 2) % options.length;
          answers[i] = options[wrongIdx];
        }
      }
      break;

    default:
      for (let i = 0; i < key.length; i++) {
        answers[i] = key[i];
      }
      break;
  }

  return answers;
}

// Compute expected marks for each student
function computeExpectedMarks(student, answers, key) {
  const options = ['A', 'B', 'C', 'D', 'E'];
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;
  const perQuestion = [];

  for (let i = 0; i < key.length; i++) {
    const studentAnswer = answers[i];
    const correctAnswer = key[i];

    if (studentAnswer === undefined) {
      unattempted++;
      perQuestion.push({ question: i + 1, studentAnswer: null, correctAnswer, status: 'unattempted' });
    } else if (studentAnswer === correctAnswer) {
      correct++;
      perQuestion.push({ question: i + 1, studentAnswer, correctAnswer, status: 'correct' });
    } else {
      wrong++;
      perQuestion.push({ question: i + 1, studentAnswer, correctAnswer, status: 'wrong' });
    }
  }

  const total = key.length;
  const percent = total > 0 ? Math.round((correct / total) * 10000) / 100 : 0;

  return {
    studentId: student.id,
    name: student.name,
    rollNumber: student.rollNumber,
    pattern: student.pattern,
    total,
    correct,
    wrong,
    unattempted,
    percent,
    perQuestion,
  };
}

// CSV output format (mirrors predecessor fixture format)
function formatCSV(result) {
  const lines = [];
  lines.push('roll,student_name,question,student_answer,correct_answer,status');
  for (const q of result.perQuestion) {
    const sa = q.studentAnswer || '';
    lines.push(`${result.rollNumber},"${result.name}",${q.question},${sa},${q.correctAnswer},${q.status}`);
  }
  // Summary line
  lines.push(
    `SUMMARY,${result.rollNumber},"${result.name}",${result.total},${result.correct},${result.wrong},${result.unattempted},${result.percent}%`
  );
  return lines.join('\n');
}

export {
  QUESTION_COUNT,
  ANSWER_KEY,
  STUDENTS,
  generateStudentAnswers,
  computeExpectedMarks,
  formatCSV,
};
