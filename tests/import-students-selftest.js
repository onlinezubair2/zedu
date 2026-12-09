// Self-test for the class-scoped import service (Task 10). Exercises the pure
// parsing/classification rules (rolls, precedence, idempotency) and that the
// canonical student record is shaped correctly for putStudents.

import { test, check, summary } from './_testkit.mjs';
import en from '../src/i18n/en.js';
import {
  parseStudentsCsv,
  classifyStudentsCsv,
  classifyStudentsXlsx,
  detectStudentFormat,
  STUDENT_REQUIRED_COLUMNS,
  STUDENT_IMPORT_ID,
} from '../src/services/import-students.js';
import { buildStudentTemplateXlsx } from '../src/services/student-template.js';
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

test('legacy 3-column CSV still imports identically (regression)', () => {
  const { rows } = classifyStudentsCsv('roll,name,classId\n260801,Alice,8\n', [], { classId: '8' });
  check('one imported', rows.length === 1);
  check('legacy name preserved', rows[0].student.name === 'Alice');
  check('no optional keys leak', rows[0].student.firstName === undefined && rows[0].student.gender === undefined);
});

test('new 9-column CSV maps optional fields and derives name', () => {
  const csv = [
    'Student ID,Class,Section,First Name,Last Name,Gender,Father Name,Father Whatsapp,Guardian Email',
    '260801,8,A,Ahmed,Khan,Male,Imran Khan,0300-1234501,imran.khan@example.com',
  ].join('\n');
  const { rows } = classifyStudentsCsv(csv, [], { classId: '8' });
  const s = rows[0].student;
  check('name derived First Last', s.name === 'Ahmed Khan');
  check('firstName', s.firstName === 'Ahmed');
  check('lastName', s.lastName === 'Khan');
  check('section', s.section === 'A');
  check('gender', s.gender === 'Male');
  check('fatherName', s.fatherName === 'Imran Khan');
  check('whatsapp preserved', s.fatherWhatsapp === '0300-1234501');
  check('email', s.guardianEmail === 'imran.khan@example.com');
});

test('legacy Name column wins over First+Last', () => {
  const csv = ['roll,name,firstname,lastname', '260801,Full Name,First,Last'].join('\n');
  const { rows } = classifyStudentsCsv(csv, [], { classId: '8' });
  check('name column wins', rows[0].student.name === 'Full Name');
});

test('detectStudentFormat recognises csv and xlsx', () => {
  check('csv', detectStudentFormat('a.csv') === 'csv');
  check('xlsx', detectStudentFormat('a.xlsx') === 'xlsx');
  check('xls', detectStudentFormat('a.xls') === 'xlsx');
  check('other null', detectStudentFormat('a.txt') === null);
});

test('XLSX template round-trips through classifyStudentsXlsx', async () => {
  const buf = await buildStudentTemplateXlsx();
  const { rows, summary: sum } = await classifyStudentsXlsx(buf, [], { classId: '8' });
  check('five valid', sum.imported === 5);
  check('first id canonical', rows[0].student.id === canonicalRoll('260801'));
  check('first name derived', rows[0].student.name === 'Ahmed Khan');
  check('optional carried', rows[0].student.fatherWhatsapp === '0300-1234501');
});

test('unknownClass failure when class not in knownClassIds', async () => {
  const buf = await buildStudentTemplateXlsx();
  const { failed } = await classifyStudentsXlsx(buf, [], { knownClassIds: new Set(['999']) });
  check('rows failed', failed.length === 5);
  check('error unknownClass', failed.every((f) => f.error === 'unknownClass'));
});

test('mutation: swapped Student ID / Class headers must not silently mis-map', () => {
  const csv = ['Class,Student ID', '260801,8'].join('\n');
  let threw = false;
  let result = null;
  try { result = classifyStudentsCsv(csv, [], { classId: '8' }); } catch { threw = true; }
  // No name source after the swap -> the importer refuses loudly, never imports
  // a mis-mapped row silently.
  const noSilentImport = threw || (result && result.rows.length === 0);
  check('did not import a bogus row silently', noSilentImport);
});

summary();