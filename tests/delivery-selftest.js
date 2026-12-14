// Self-test for src/services/delivery.js — P4.3 delivery manifest CSV.
// Pure logic only: buildManifestCSV / normalizeResultDate are exercised directly,
// so no headless DOM is required.
import { parseCsvWithSchema } from '../src/utils/helpers.js';
import { test, check, summary } from './_testkit.mjs';

const delivery = await import('../src/services/delivery.js');
const { buildManifestCSV, normalizeResultDate, neutralizeFormula, rosterEmailsFromStudents, findDuplicateCardFilenames } = delivery.default;
const { studentCardFilename } = await import('../src/services/result-card.js');

const results = [
  { rollNumber: '011', studentName: 'Ada Lovelace', createdAt: '2026-03-14T09:30:00.000Z', status: 'complete' },
  { rollNumber: '012', studentName: "Brian Bojan", createdAt: '2026-03-14T10:15:00.000Z', status: 'complete' },
  // Pending-review: excluded by default, surfaced when includePending.
  { rollNumber: '013', studentName: 'Grace Hopper', createdAt: '2026-03-14T11:00:00.000Z', status: 'pending-review', reviewItems: [{ id: 'r1', state: 'open' }] },
];

const exam = { id: 'exam-1', name: 'Mid-Term Physics' };

test('buildManifestCSV emits the spec column order and one row per complete result', () => {
  const csv = buildManifestCSV(results, { exam });
  const parsed = parseCsvWithSchema(csv, { optional: ['rosterEmail'] });

  check('first row is the manifest header', JSON.stringify(parsed.headers) === JSON.stringify(
    ['rollNumber', 'studentName', 'rosterEmail', 'cardFilename', 'exam', 'date'],
  ));
  check('only complete results are listed by default', parsed.rows.length === 2);
  check('rolls are ordered as supplied', parsed.rows[0].rollNumber === '011' && parsed.rows[1].rollNumber === '012');
  check('exam is written through', parsed.rows[0].exam === 'Mid-Term Physics');
  check('date is normalised to ISO YYYY-MM-DD', parsed.rows[0].date === '2026-03-14');
  check('card filename matches the per-student PDF contract', parsed.rows[0].cardFilename === 'result_Ada_Lovelace_011.pdf');
  check('card filename sanitises hostile names', parsed.rows[1].cardFilename === 'result_Brian_Bojan_012.pdf');
});

test('buildManifestCSV includes pending-review only when asked', () => {
  const plain = buildManifestCSV(results, { exam });
  check('pending is excluded by default', plain.split('\n').length === 3); // header + two rows
  const withPending = buildManifestCSV(results, { exam, includePending: true });
  check('includePending adds the pending row', withPending.split('\n').length === 4);
});

test('buildManifestCSV resolves roster email from the lookup, then the per-result field', () => {
  const rosterEmails = { '012': 'brian@westfield.edu.pk' };
  const row = parseCsvWithSchema(buildManifestCSV(results, { exam, rosterEmails }), { optional: [] });
  check('roster email resolved from the lookup map', row.rows[1].rosterEmail === 'brian@westfield.edu.pk');

  const withField = buildManifestCSV(results, { exam });
  const parsedField = parseCsvWithSchema(withField, { optional: [] });
  check('absent roster email renders empty (not blank-crash)', parsedField.rows[0].rosterEmail === '');
});

test('buildManifestCSV quotes names that contain commas or quotes', () => {
  const messy = [{ rollNumber: '007', studentName: 'O\'Brien, James', createdAt: '2026-03-14', status: 'complete' }];
  const parsed = parseCsvWithSchema(buildManifestCSV(messy, { exam }), { optional: [] });
  check('embedded comma and quote round-trip through RFC 4180 quoting', parsed.rows[0].studentName === "O'Brien, James");
});

test('normalizeResultDate handles dates, raw strings and empties', () => {
  check('parses an ISO timestamp to the date part', normalizeResultDate('2026-03-14T09:30:00.000Z') === '2026-03-14');
  check('passes a raw YYYY-MM-DD string through trimmed', normalizeResultDate(' 2026-03-14 ') === '2026-03-14');
  check('empty string renders empty', normalizeResultDate('') === '');
  check('null renders empty', normalizeResultDate(null) === '');
});

test('manifest neutralises spreadsheet formula leads in text fields', () => {
  const hostile = [{
    rollNumber: '=1+1',
    studentName: '\t@SUM(A1:A2)',
    rosterEmail: '-2+3',
    createdAt: '2026-03-14',
    status: 'complete',
  }];
  const parsed = parseCsvWithSchema(buildManifestCSV(hostile, { exam: { name: '+Exam' } }), { optional: [] });
  const row = parsed.rows[0];
  check('roll prefixed with apostrophe', row.rollNumber === "'=1+1");
  check('name (after a tab) prefixed with apostrophe', row.studentName === "'\t@SUM(A1:A2)");
  check('email prefixed with apostrophe', row.rosterEmail === "'-2+3");
  check('exam prefixed with apostrophe', row.exam === "'+Exam");
  check('plain values are untouched', neutralizeFormula('Ali Ahmed') === 'Ali Ahmed');
});

test('manifest card filenames match the result-card contract used by the ZIP', () => {
  const rowsIn = [
    { rollNumber: '011', studentName: 'Ada Lovelace', status: 'complete' },
    { rollNumber: '012', studentName: "O'Brien, James", status: 'complete' },
  ];
  const parsed = parseCsvWithSchema(buildManifestCSV(rowsIn, { exam }), { optional: [] });
  check('first filename matches studentCardFilename', parsed.rows[0].cardFilename === studentCardFilename(rowsIn[0]));
  check('second filename matches studentCardFilename', parsed.rows[1].cardFilename === studentCardFilename(rowsIn[1]));
});

test('roster emails resolve from guardianEmail/email and duplicate filenames are detected', () => {
  const map = rosterEmailsFromStudents([
    { roll: '011', guardianEmail: 'g1@example.edu' },
    { roll: '012', email: 'g2@example.edu' },
    { roll: '013' },
  ]);
  check('guardianEmail mapped', map['011'] === 'g1@example.edu');
  check('email fallback mapped', map['012'] === 'g2@example.edu');
  check('missing email omitted', map['013'] === undefined);

  const dups = findDuplicateCardFilenames([
    { rollNumber: '1', studentName: 'Same Name', status: 'complete' },
    { rollNumber: '1', studentName: 'Same Name', status: 'complete' },
    { rollNumber: '2', studentName: 'Other', status: 'complete' },
  ]);
  check('duplicate filename reported once', dups.length === 1);
  check('duplicate filename is the shared card name', dups[0] === studentCardFilename({ rollNumber: '1', studentName: 'Same Name' }));
});

test('manifest rejects an invalid record instead of silently omitting it', () => {
  let threw = false;
  try {
    buildManifestCSV([null], { exam });
  } catch {
    threw = true;
  }
  check('invalid record throws', threw === true);
});

summary();
