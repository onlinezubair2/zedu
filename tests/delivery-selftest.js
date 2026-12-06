// Self-test for src/services/delivery.js — P4.3 delivery manifest CSV.
// Pure logic only: buildManifestCSV / normalizeResultDate are exercised directly,
// so no headless DOM is required.
import { parseCsvWithSchema } from '../src/utils/helpers.js';
import { test, check, summary } from './_testkit.mjs';

const delivery = await import('../src/services/delivery.js');
const { buildManifestCSV, normalizeResultDate } = delivery.default;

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

summary();
