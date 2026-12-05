// tests/fixture-factory/omr-fixture-selftest.js
// Fixture factory self-test suite (P2.3). Verifies ground truth generation,
// geometry hashes, fill patterns, and CSV output determinism.
//
// Runs with: node tests/fixture-factory/omr-fixture-selftest.js

import {
  QUESTION_COUNT,
  ANSWER_KEY,
  STUDENTS,
  generateStudentAnswers,
  computeExpectedMarks,
  formatCSV,
} from './config.js';
import { generateFixtureSet, generateSummaryReport, renderSheet } from './factory.js';

let assertions = 0;
let passed = 0;

function assert(condition, message) {
  assertions++;
  if (condition) {
    passed++;
  } else {
    console.log(`  FAIL: ${message}`);
  }
}

function assertEq(actual, expected, message) {
  assertions++;
  if (actual === expected) {
    passed++;
  } else {
    console.log(`  FAIL: ${message} (expected ${expected}, got ${actual})`);
  }
}

function assertInRange(value, min, max, message) {
  assertions++;
  if (value >= min && value <= max) {
    passed++;
  } else {
    console.log(`  FAIL: ${message} (${value} not in [${min}, ${max}])`);
  }
}

// Test 1: Ground truth answer key properties
function testAnswerKey() {
  console.log('\n--- Test: Answer Key ---');
  assertEq(ANSWER_KEY.length, QUESTION_COUNT, 'Answer key length equals QUESTION_COUNT');

  const options = ['A', 'B', 'C', 'D', 'E'];
  for (const answer of ANSWER_KEY) {
    assert(options.includes(answer), `Each answer is a valid option (A-E)`);
  }
}

// Test 2: Student pattern definitions
function testStudentPatterns() {
  console.log('\n--- Test: Student Patterns ---');
  assertEq(STUDENTS.length, 10, 'Exactly 10 students');

  const patterns = STUDENTS.map((s) => s.pattern);
  const unique = new Set(patterns);
  assertEq(unique.size, 10, 'All 10 students have distinct patterns');

  const expectedPatterns = [
    'allCorrect',
    'allWrong',
    'random',
    'nearBlank',
    'mixedConfidence',
    'faintMarks',
    'heavyErasure',
    'sparseAttempt',
    'allOptionE',
    'borderline',
  ];
  for (const p of expectedPatterns) {
    assert(patterns.includes(p), `Pattern "${p}" is defined`);
  }
}

// Test 3: Answer generation correctness
function testAnswerGeneration() {
  console.log('\n--- Test: Answer Generation ---');

  const allCorrectStudent = STUDENTS.find((s) => s.pattern === 'allCorrect');
  const answers = generateStudentAnswers(allCorrectStudent, ANSWER_KEY);
  for (let i = 0; i < ANSWER_KEY.length; i++) {
    assertEq(answers[i], ANSWER_KEY[i], `Student 1 Q${i + 1} matches key`);
  }
  assertEq(Object.keys(answers).length, QUESTION_COUNT, 'Student 1 has answers for all questions');

  const allWrongStudent = STUDENTS.find((s) => s.pattern === 'allWrong');
  const wrongAnswers = generateStudentAnswers(allWrongStudent, ANSWER_KEY);
  let allDifferent = true;
  for (let i = 0; i < ANSWER_KEY.length; i++) {
    if (wrongAnswers[i] === ANSWER_KEY[i]) allDifferent = false;
  }
  assert(allDifferent, 'AllWrong student has no correct answers');

  const nearBlankStudent = STUDENTS.find((s) => s.pattern === 'nearBlank');
  const blankAnswers = generateStudentAnswers(nearBlankStudent, ANSWER_KEY);
  let attemptCount = 0;
  for (const key of Object.keys(blankAnswers)) {
    if (blankAnswers[key] !== undefined) attemptCount++;
  }
  assertEq(attemptCount, 10, 'NearBlank student attempted exactly 10 questions');

  const sparseStudent = STUDENTS.find((s) => s.pattern === 'sparseAttempt');
  const sparseAnswers = generateStudentAnswers(sparseStudent, ANSWER_KEY);
  attemptCount = 0;
  for (const key of Object.keys(sparseAnswers)) {
    if (sparseAnswers[key] !== undefined) attemptCount++;
  }
  assertEq(attemptCount, 10, 'SparseAttempt student attempted 10 questions (every 5th)');

  const allEStudent = STUDENTS.find((s) => s.pattern === 'allOptionE');
  const eAnswers = generateStudentAnswers(allEStudent, ANSWER_KEY);
  for (let i = 0; i < ANSWER_KEY.length; i++) {
    assertEq(eAnswers[i], 'E', `AllE student Q${i + 1} is 'E'`);
  }
}

// Test 4: Expected marks computation
function testExpectedMarks() {
  console.log('\n--- Test: Expected Marks ---');

  const allCorrectStudent = STUDENTS.find((s) => s.pattern === 'allCorrect');
  const answers = generateStudentAnswers(allCorrectStudent, ANSWER_KEY);
  const marks = computeExpectedMarks(allCorrectStudent, answers, ANSWER_KEY);
  assertEq(marks.correct, QUESTION_COUNT, 'AllCorrect student has all questions correct');
  assertEq(marks.wrong, 0, 'AllCorrect student has 0 wrong');
  assertEq(marks.unattempted, 0, 'AllCorrect student has 0 unattempted');
  assertEq(marks.percent, 100, 'AllCorrect student has 100%');
  assertEq(marks.total, QUESTION_COUNT, 'Total equals QUESTION_COUNT');

  const allWrongStudent = STUDENTS.find((s) => s.pattern === 'allWrong');
  const wrongAnswers = generateStudentAnswers(allWrongStudent, ANSWER_KEY);
  const wrongMarks = computeExpectedMarks(allWrongStudent, wrongAnswers, ANSWER_KEY);
  assertEq(wrongMarks.correct, 0, 'AllWrong student has 0 correct');
  assertEq(wrongMarks.wrong, QUESTION_COUNT, 'AllWrong student has all wrong');
  assertEq(wrongMarks.unattempted, 0, 'AllWrong student has 0 unattempted');

  const nearBlankStudent = STUDENTS.find((s) => s.pattern === 'nearBlank');
  const blankAnswers = generateStudentAnswers(nearBlankStudent, ANSWER_KEY);
  const blankMarks = computeExpectedMarks(nearBlankStudent, blankAnswers, ANSWER_KEY);
  assertEq(blankMarks.unattempted, QUESTION_COUNT - 10, 'NearBlank student has 40 unattempted');
  assertEq(blankMarks.correct, 10, 'NearBlank student has 10 correct');
}

// Test 5: CSV format
function testCSVFormat() {
  console.log('\n--- Test: CSV Format ---');

  const student = STUDENTS[0];
  const answers = generateStudentAnswers(student, ANSWER_KEY);
  const marks = computeExpectedMarks(student, answers, ANSWER_KEY);
  const csv = formatCSV(marks);
  const lines = csv.split('\n');

  assertEq(lines[0], 'roll,student_name,question,student_answer,correct_answer,status', 'CSV header is correct');
  assert(lines.length > 50, `CSV has many lines (${lines.length})`);
  assert(lines[lines.length - 1].startsWith('SUMMARY'), 'Last line is SUMMARY');
}

// Test 6: Full fixture generation
async function testFullFixtureGeneration() {
  console.log('\n--- Test: Full Fixture Generation ---');

  const { results, fixtures, preset } = await generateFixtureSet();

  assertEq(results.length, 10, 'Generated 10 student results');
  assertEq(fixtures.length, 10, 'Generated 10 fixture records');
  assertEq(preset.id, 'EVB-S50', 'Preset is EVB-S50');
  assertEq(preset.questionCount, QUESTION_COUNT, 'Preset question count matches');

  // Check geometry hashes exist and differ between students
  const hashes = fixtures.map((f) => f.geometryHash);
  for (const h of hashes) {
    assert(h > 0, `Geometry hash is non-zero`);
  }

  // All students should have different patterns
  const patterns = fixtures.map((f) => f.pattern);
  const unique = new Set(patterns);
  assertEq(unique.size, 10, 'All fixture patterns are unique');

  // Check per-student geometry hashes are consistent (determinism)
  const { results: results2 } = await generateFixtureSet();
  for (let i = 0; i < results.length; i++) {
    assertEq(
      results[i].geometryHash,
      results2[i].geometryHash,
      `Student ${i + 1} geometry hash is deterministic`
    );
  }

  // Verify student 1 (allCorrect) has 100%
  const s1 = results.find((r) => r.student.id === 1);
  assertEq(s1.marks.percent, 100, 'Student 1 (allCorrect) has 100%');
  assertEq(s1.marks.correct, QUESTION_COUNT, 'Student 1 has all correct');

  // Verify student 4 (nearBlank) has 10 attempted
  const s4 = results.find((r) => r.student.id === 4);
  assertEq(s4.marks.unattempted, 40, 'Student 4 (nearBlank) has 40 unattempted');
  assertInRange(s4.marks.percent, 15, 25, 'Student 4 (nearBlank) percent is ~20%');

  // Verify student 9 (allOptionE)
  const s9 = results.find((r) => r.student.id === 9);
  const eCount = ANSWER_KEY.filter((a) => a === 'E').length;
  assertEq(s9.marks.correct, eCount, `Student 9 (allOptionE) correct = count of E in key (${eCount})`);
}

// Test 7: Summary report format
function testSummaryReport() {
  console.log('\n--- Test: Summary Report ---');

  const { results, preset } = {
    results: [],
    preset: { id: 'EVB-S50', questionCount: 50 },
  };

  // Generate minimal results for report testing
  const s1 = STUDENTS[0];
  const a1 = generateStudentAnswers(s1, ANSWER_KEY);
  const m1 = computeExpectedMarks(s1, a1, ANSWER_KEY);
  results.push({ student: s1, marks: m1, geometryHash: 12345 });

  const report = generateSummaryReport({ results, preset });
  assert(report.includes('EVALBEE Fixture Factory'), 'Report title present');
  assert(report.includes('Preset: EVB-S50'), 'Preset in report');
  assert(report.includes('Students: 1'), 'Student count in report');
  assert(report.includes('Aggregate:'), 'Aggregate section present');
}

// Test 8: Determinism of answer generation
function testDeterminism() {
  console.log('\n--- Test: Answer Determinism ---');

  const student = STUDENTS[2]; // random pattern (seeded)
  const a1 = generateStudentAnswers(student, ANSWER_KEY);
  const a2 = generateStudentAnswers(student, ANSWER_KEY);

  for (let i = 0; i < ANSWER_KEY.length; i++) {
    assertEq(a1[i], a2[i], `Random student Q${i + 1} is deterministic`);
  }
}

// Run all tests
async function run() {
  console.log('========================================');
  console.log('Fixture Factory Self-Test Suite (P2.3)');
  console.log('========================================');

  testAnswerKey();
  testStudentPatterns();
  testAnswerGeneration();
  testExpectedMarks();
  testCSVFormat();
  await testFullFixtureGeneration();
  testSummaryReport();
  testDeterminism();

  console.log('\n========================================');
  console.log(`Results: ${passed}/${assertions} assertions passed`);
  if (passed === assertions) {
    console.log('ALL TESTS PASSED');
  } else {
    console.log(`${assertions - passed} TEST(S) FAILED`);
    process.exit(1);
  }
  console.log('========================================');
}

run().catch((err) => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
