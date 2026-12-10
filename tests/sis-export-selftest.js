// Self-test for P4.4 SIS gradebook CSV export.
import { test, check, summaryAsync } from './_testkit.mjs';
import { parseCsv, roundMarks } from '../src/utils/helpers.js';
import {
  SIS_COLUMNS, SISExportError, buildSISCsv, evaluateSISExport, sisFileName,
} from '../src/services/sis-export.js';

const exam = { id: 'exam-123', classId: 'c1' };
const students = [
  { id: '000023', roll: '000023', name: 'Ali Ahmed', classId: 'c1' },
  { id: '000024', roll: '000024', name: 'Sara Khan', classId: 'c1' },
  { id: '000025', roll: '000025', name: 'Usman Ali', classId: 'c1' },
  { id: '000099', roll: '000099', externalId: '123456789012', name: 'Long ID Student', classId: 'c1' },
  { id: '000200', roll: '000200', name: 'Other Class', classId: 'c2' },
];

function result(overrides = {}) {
  return {
    id: 'r1', examId: 'exam-123', setId: '01', rollNumber: '000023', studentId: '000023',
    studentName: 'Ali Ahmed', totalScore: 42, maxMarks: 50, percentage: 84,
    status: 'complete', createdAt: Date.UTC(2026, 11, 10, 9, 0, 0),
    identitySnapshot: { studentId: '000023', rollNumber: '000023', studentName: 'Ali Ahmed', classId: 'c1' },
    ...overrides,
  };
}

function build(results, opts = {}) {
  return buildSISCsv({ results, exam, students, ...opts });
}

function invalid(results, opts = {}) {
  try { build(results, opts); return null; } catch (err) { return err; }
}

test('A. exact six-column structure, BOM and CRLF', () => {
  const out = build([result()]);
  check('BOM present', out.csv.charCodeAt(0) === 0xfeff);
  check('CRLF present', out.csv.includes('\r\n'));
  const rows = parseCsv(out.csv);
  check('exact headers', JSON.stringify(rows[0]) === JSON.stringify(SIS_COLUMNS));
  check('exactly one data row', rows.length === 2);
  check('every row has six fields', rows.every((row) => row.length === 6));
  check('no grade/status column', !rows[0].includes('grade') && !rows[0].includes('status'));
});

test('A. CSV quoting for commas, quotes and line breaks', () => {
  const out = build([result({
    id: 'name-quote', rollNumber: '777777', studentId: '777777',
    identitySnapshot: { studentId: '777777', rollNumber: '777777', studentName: 'Ali, "The" Ahmed\nLine 2', classId: 'c1' },
    studentName: 'Ali, "The" Ahmed\nLine 2',
  })]);
  const rows = parseCsv(out.csv);
  check('comma name preserved', rows[1][1].includes('Ali, "The" Ahmed'));
  check('embedded newline preserved', rows[1][1].includes('\nLine 2'));
});

test('B. canonical six-digit roster IDs and long ID mapping', () => {
  const out = build([
    result({ id: 'a', rollNumber: '23', studentId: '23', identitySnapshot: { studentId: '23', rollNumber: '23', classId: 'c1' } }),
    result({ id: 'b', rollNumber: '123456789012', studentId: '123456789012', identitySnapshot: { studentId: '123456789012', classId: 'c1' } }),
    result({ id: 'c', rollNumber: '999999999999', studentId: '999999999999', identitySnapshot: { studentId: '999999999999', classId: 'c1' } }),
  ]);
  const rows = parseCsv(out.csv);
  check('short roll padded', rows[1][0] === '000023');
  check('long external matched to roster', rows[2][0] === '000099');
  check('unmatched long id left blank', rows[3][0] === '');
});

test('C. roster name priority and historical record preservation', () => {
  const r = result({ studentName: 'Old Scanned Name', identitySnapshot: { studentId: '000023', rollNumber: '000023', studentName: 'Historical Name', classId: 'c1' } });
  const before = JSON.stringify(r);
  const out = build([r]);
  const rows = parseCsv(out.csv);
  check('matched roster name used', rows[1][1] === 'Ali Ahmed');
  check('result not mutated', JSON.stringify(r) === before);

  const unmatched = build([result({
    id: 'u1', rollNumber: '777777', studentId: '777777', studentName: 'Scanned Name',
    identitySnapshot: { studentId: '777777', rollNumber: '777777', classId: 'c1' },
  })]);
  check('unmatched falls back to result name', parseCsv(unmatched.csv)[1][1] === 'Scanned Name');

  const noName = build([result({
    id: 'u2', rollNumber: '888888', studentId: '888888', studentName: '', identitySnapshot: { studentId: '888888', classId: 'c1' },
  })]);
  check('missing names produce empty field', parseCsv(noName.csv)[1][1] === '');
});

test('D. set suffixes 01/02/26/27 and legacy letters', () => {
  const ids = ['01', '02', '26', '27', 'A'].map((setId, i) => parseCsv(build([
    result({ id: 's' + i, setId, rollNumber: String(100 + i), studentId: String(100 + i), identitySnapshot: { studentId: String(100 + i), classId: 'c1' } }),
  ]).csv)[1][2]);
  check('set 01 -> setA', ids[0] === 'exam-123-setA');
  check('set 02 -> setB', ids[1] === 'exam-123-setB');
  check('set 26 -> setZ', ids[2] === 'exam-123-setZ');
  check('set 27 -> set27', ids[3] === 'exam-123-set27');
  check('legacy A -> setA', ids[4] === 'exam-123-setA');
  check('invalid set blocks', invalid([result({ setId: 'bad' })])?.code === 'invalid-results');
});

test('E. stored score and one-decimal percentage', () => {
  const out = build([
    result({ id: 'p1', rollNumber: '000023', totalScore: 42, percentage: 84 }),
    result({ id: 'p2', rollNumber: '000024', totalScore: 42.1234567, percentage: 84.46 }),
    result({ id: 'p3', rollNumber: '000025', totalScore: 42.1234567, percentage: 84.44 }),
  ]);
  const rows = parseCsv(out.csv);
  check('score stored/rounded', rows[1][3] === String(roundMarks(42)));
  check('84 -> 84.0', rows[1][4] === '84.0');
  check('84.46 -> 84.5', rows[2][4] === '84.5');
  check('84.44 -> 84.4', rows[3][4] === '84.4');
});

test('F. ISO UTC submission date', () => {
  const out = build([result({ createdAt: Date.UTC(2026, 11, 10, 23, 30, 0) })]);
  check('numeric timestamp -> UTC date', parseCsv(out.csv)[1][5] === '2026-12-10');
  const iso = build([result({ createdAt: '2026-12-10T01:00:00.000Z' })]);
  check('ISO timestamp -> date', parseCsv(iso.csv)[1][5] === '2026-12-10');
  check('missing date blocks', invalid([result({ createdAt: null })])?.code === 'invalid-results');
  check('invalid date blocks', invalid([result({ createdAt: 'not-a-date' })])?.code === 'invalid-results');
});

test('G. strict completeness gate, empty set, other exam and duplicates', () => {
  check('complete allowed', evaluateSISExport({ results: [result()], exam, students }).ok === true);
  check('pending blocks', invalid([result(), result({ id: 'p', rollNumber: '000024', status: 'pending-review' })])?.code === 'pending-review');
  check('missing status blocks', invalid([result({ status: undefined })])?.code === 'pending-review');
  check('unknown status blocks', invalid([result({ status: 'weird' })])?.code === 'pending-review');
  check('empty blocks', invalid([])?.code === 'no-results');
  check('other exam blocks', invalid([result({ examId: 'other' })])?.code === 'invalid-results');
  check('duplicate id blocks', invalid([result(), result()])?.code === 'invalid-results');
  check('duplicate roll/set blocks', invalid([result(), result({ id: 'r2' })])?.code === 'invalid-results');
});

test('H. optional class filter uses historical class', () => {
  const r1 = result();
  const r2 = result({ id: 'r2', rollNumber: '000200', studentId: '000200', identitySnapshot: { studentId: '000200', classId: 'c2' } });
  const all = build([r1, r2]);
  check('null class includes both', parseCsv(all.csv).length === 3);
  const c1 = build([r1, r2], { classId: 'c1' });
  check('class c1 excludes c2', parseCsv(c1.csv).length === 2);
  const legacy = build([result({ identitySnapshot: undefined, classId: undefined })], { classId: 'c1' });
  check('legacy uses exam class fallback', parseCsv(legacy.csv).length === 2);
});

test('I. spreadsheet formula injection protection', () => {
  const out = build([result({
    id: 'formula-name', rollNumber: '777777', studentId: '777777',
    identitySnapshot: { studentId: '777777', rollNumber: '777777', studentName: '=SUM(1,1)', classId: 'c1' },
    studentName: '=SUM(1,1)',
  })]);
  const rows = parseCsv(out.csv);
  check('formula-like name neutralised', rows[1][1] === "'=SUM(1,1)");
  check('score remains numeric', rows[1][3] === '42');
  const formulaExam = { id: '@exam', classId: 'c1' };
  const formula = buildSISCsv({ results: [result({ examId: '@exam', id: 'formula-exam', rollNumber: '777777', studentId: '777777', identitySnapshot: { studentId: '777777', rollNumber: '777777', classId: 'c1' } })], exam: formulaExam, students });
  check('formula-like assessment neutralised', parseCsv(formula.csv)[1][2].startsWith("'@exam-setA"));
});

test('class-aware roster matching disambiguates same roll and external IDs', () => {
  const classStudents = [
    { id: 'c1-000023', roll: '000023', name: 'Class One Ali', classId: 'c1' },
    { id: 'c2-000023', roll: '000023', name: 'Class Two Ali', classId: 'c2' },
    { id: 'c1-ext', roll: '111111', externalId: '999999999999', name: 'External C1', classId: 'c1' },
    { id: 'c2-ext', roll: '222222', externalId: '999999999999', name: 'External C2', classId: 'c2' },
  ];
  const c1 = buildSISCsv({ results: [result({
    id: 'c1r', rollNumber: '000023', studentId: '000023',
    identitySnapshot: { studentId: '000023', rollNumber: '000023', classId: 'c1' },
  })], exam, students: classStudents });
  check('class c1 same-roll name', parseCsv(c1.csv)[1][1] === 'Class One Ali');
  const c2 = buildSISCsv({ results: [result({
    id: 'c2r', rollNumber: '000023', studentId: '000023',
    identitySnapshot: { studentId: '000023', rollNumber: '000023', classId: 'c2' },
  })], exam, students: classStudents });
  check('class c2 same-roll name', parseCsv(c2.csv)[1][1] === 'Class Two Ali');
  const ext1 = buildSISCsv({ results: [result({
    id: 'e1r', rollNumber: '999999999999', studentId: '999999999999',
    identitySnapshot: { studentId: '999999999999', classId: 'c1' },
  })], exam, students: classStudents });
  check('duplicate external ID class c1', parseCsv(ext1.csv)[1][1] === 'External C1');
  const ext2 = buildSISCsv({ results: [result({
    id: 'e2r', rollNumber: '999999999999', studentId: '999999999999',
    identitySnapshot: { studentId: '999999999999', classId: 'c2' },
  })], exam, students: classStudents });
  check('duplicate external ID class c2', parseCsv(ext2.csv)[1][1] === 'External C2');
  const ambiguous = buildSISCsv({ results: [result({
    id: 'amb', rollNumber: '000023', studentId: '000023',
    studentName: 'Scanned Ambiguous', identitySnapshot: { studentId: '000023', classId: null },
  })], exam: { id: 'exam-123', classId: null }, students: classStudents });
  const ambiguousRow = parseCsv(ambiguous.csv)[1];
  check('ambiguous match does not choose a class name', ambiguousRow[1] === 'Scanned Ambiguous');
});

test('formula protection catches leading whitespace/control characters', () => {
  for (const value of [' =SUM(1,1)', '\t=SUM(1,1)', '\r+cmd', '\n-1+1', '\u0000@x']) {
    const out = build([result({
      id: 'f-' + value, rollNumber: '777777', studentId: '777777',
      identitySnapshot: { studentId: '777777', rollNumber: '777777', classId: 'c1', studentName: value },
      studentName: value,
    })]);
    const cell = parseCsv(out.csv)[1][1];
    check('neutralised: ' + JSON.stringify(value), cell.startsWith("'"));
  }
});

test('J. CSV round-trip preserves the six-column contract', () => {
  const out = build([result({ totalScore: 42, percentage: 84 })]);
  const rows = parseCsv(out.csv);
  check('headers round-trip', JSON.stringify(rows[0]) === JSON.stringify(SIS_COLUMNS));
  check('roster id leading zeros round-trip', rows[1][0] === '000023');
  check('name round-trip', rows[1][1] === 'Ali Ahmed');
  check('assessment round-trip', rows[1][2] === 'exam-123-setA');
  check('score round-trip', rows[1][3] === '42');
  check('percent round-trip', rows[1][4] === '84.0');
  check('date round-trip', rows[1][5] === '2026-12-10');
});

test('filename is safe and class-aware', () => {
  check('exam filename', sisFileName('exam-123') === 'zedu-sis-gradebook-exam-123.csv');
  check('class filename', sisFileName('exam-123', 'c 1') === 'zedu-sis-gradebook-exam-123-c-1.csv');
});

test('SISExportError is typed', () => {
  const err = invalid([result({ status: 'pending-review' })]);
  check('named error', err instanceof SISExportError);
  check('pending code', err.code === 'pending-review');
});

await summaryAsync();
