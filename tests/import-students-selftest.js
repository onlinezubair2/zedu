// Self-test for the class-scoped import service (Task 10). Exercises the pure
// parsing/classification rules (rolls, precedence, idempotency) and that the
// canonical student record is shaped correctly for putStudents.

import { test, check, summary } from './_testkit.mjs';
import en from '../src/i18n/en.js';
import {
  parseStudentsCsv,
  classifyStudentsCsv,
  STUDENT_REQUIRED_COLUMNS,
  STUDENT_IMPORT_ID,
} from '../src/services/import-students.js';
import { canonicalRoll } from '../src/db/roll.js';

const CSV = 'roll,name,classId\n000001,Alice,cls1\n000002,Bob,cls1\n';

test('parseStudentsCsv trims column values and keeps roll/name/classId', () => {
  // parseCsv does not trim headers; parseStudentsCsv trims data-row values.
  const { headers, rows } = parseStudentsCsv(' roll , name , classId \n 000001 , Alice , cls1 ');
  check('headers present (untrimmed)', Array.isArray(headers) && headers.length === 3);
  check('one data row', rows.length === 1);
  check('roll trimmed', rows[0].roll === '000001');
  check('name trimmed', rows[0].name === 'Alice');
  check('classId trimmed', rows[0].classId === 'cls1');
});

test('parseStudentsCsv skips fully blank lines', () => {
  const { rows } = parseStudentsCsv('roll,name\n000001,Alice\n\n  \n000002,Bob\n');
  check('two non-blank rows kept', rows.length === 2);
  check('first row roll', rows[0].roll === '000001');
  check('second row roll', rows[1].roll === '000002');
});

test('parseStudentsCsv throws when a required column is missing', () => {
  let threw = false;
  try { parseStudentsCsv('roll\n000001'); } catch { threw = true; }
  check('throws on missing name column', threw);
  check('name is a required column', STUDENT_REQUIRED_COLUMNS.includes('name'));
});

test('parseStudentsCsv throws without a header row', () => {
  let threw = false;
  try { parseStudentsCsv('000001'); } catch { threw = true; }
  check('throws on single column', threw);
});

test('classifyStudentsCsv produces a canonical student for a valid row', () => {
  const { rows, summary: sum } = classifyStudentsCsv(CSV, [], { classId: 'cls1' });
  check('two valid rows', sum.imported === 2 && sum.total === 2);
  const alice = rows[0].student;
  check('id equals canonical roll', alice.id === canonicalRoll('000001'));
  check('roll equals canonical roll', alice.roll === alice.id);
  check('name preserved', alice.name === 'Alice');
  check('classId set from opts', alice.classId === 'cls1');
});

test('classifyStudentsCsv classifies by precedence: invalid, missing, existing, duplicate', () => {
  const csv = [
    'roll,name',
    'ABCD,Alice', // invalid roll -> failed
    '000002,Bob', // valid roll and name -> imported
    '000003', // missing name -> failed
    '000001,Cara', // existing -> skipped
    '000002,Bob2', // repeated non-existing roll -> duplicate
  ].join('\n');
  const { rows, failed, skipped, duplicate, summary: sum } = classifyStudentsCsv(csv, ['000001'], {});

  check('one imported', rows.length === 1 && rows[0].student.roll === '000002');
  check('two failed', failed.length === 2);
  check('one skipped', skipped.length === 1);
  check('one duplicate', duplicate.length === 1);
  check('summary counts', sum.total === 5 && sum.imported === 1 && sum.failed === 2 && sum.skipped === 1 && sum.duplicate === 1);
  check('invalid roll is failed first', failed[0].error === 'invalidRoll');
});

test('classifyStudentsCsv row-level precedence keeps invalid-roll before missing-name', () => {
  // A row with an invalid roll AND missing name must be classified failed as an
  // invalid roll (the roll check is first in precedence).
  const { failed } = classifyStudentsCsv('roll,name\nZZ,');
  check('failed', failed.length === 1);
  check('invalid-roll precedence', failed[0].error === 'invalidRoll');
});

test('classifyStudentsCsv never overwrites an existing roll', () => {
  const { skipped } = classifyStudentsCsv(CSV, ['000001'], { classId: 'cls1' });
  check('existing roll skipped', skipped.length === 1 && skipped[0].roll === '000001');
});

test('classifyStudentsCsv classId column overrides opts.classId', () => {
  const { rows } = classifyStudentsCsv(CSV, [], { classId: 'other' });
  check('row classId wins', rows[0].student.classId === 'cls1');
});

test('classifyStudentsCsv accepts a Set of existing ids', () => {
  const { skipped } = classifyStudentsCsv(CSV, new Set(['000002']), { classId: 'cls1' });
  check('set-based skip', skipped.length === 1 && skipped[0].roll === '000002');
});

test('Task 10 marker constants and i18n keys are present', () => {
  check('STUDENT_IMPORT_ID exported', STUDENT_IMPORT_ID === 'import-students');
  for (const key of [
    'register.import.title',
    'register.import.upload',
    'register.import.chooseFile',
    'register.import.instructions',
    'register.import.import',
    'register.import.done',
    'register.import.ready',
    'register.import.failed',
    'register.import.skipped',
    'register.import.duplicate',
    'register.import.summary',
    'register.import.required',
    'register.import.nothingToImport',
  ]) {
    check(`${key} is a non-empty string`, typeof en[key] === 'string' && en[key].length > 0);
  }
});

summary();
