// Self-test for the downloadable student-import templates (CSV + XLSX).
// Verifies the XLSX workbook structure (2 sheets, styled/frozen header,
// autofilter, text-formatted ID columns), the CSV BOM + headers, and that an
// untouched template round-trips through the student importer.
import { test, check, summaryAsync } from './_testkit.mjs';
import ExcelJS from 'exceljs';
import {
  buildStudentTemplateCsv,
  buildStudentTemplateXlsx,
  STUDENT_TEMPLATE_COLUMNS,
  STUDENT_TEMPLATE_STARTER_ROWS,
} from '../src/services/student-template.js';
import { extractStudentsXlsx, classifyStudentsXlsx } from '../src/services/import-students.js';
import { canonicalRoll } from '../src/db/roll.js';

test('CSV template has BOM, all 9 headers, and 5 sample rows', () => {
  const csv = buildStudentTemplateCsv();
  check('starts with UTF-8 BOM', csv.charCodeAt(0) === 0xfeff);
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/);
  check('header matches template columns', lines[0] === STUDENT_TEMPLATE_COLUMNS.join(','));
  check('9 columns', STUDENT_TEMPLATE_COLUMNS.length === 9);
  check('5 sample rows', lines.length - 1 === STUDENT_TEMPLATE_STARTER_ROWS.length);
  check('first row is 260801', lines[1].startsWith('260801,'));
});

test('XLSX template has Students + Instructions worksheets', async () => {
  const buf = await buildStudentTemplateXlsx();
  check('non-trivial byte length', buf instanceof Uint8Array && buf.length > 1000);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  check('Students sheet', !!wb.getWorksheet('Students'));
  check('Instructions sheet', !!wb.getWorksheet('Instructions'));
});

test('XLSX header is styled, frozen, and autofiltered', async () => {
  const buf = await buildStudentTemplateXlsx();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const sheet = wb.getWorksheet('Students');
  const header = sheet.getRow(1);
  check('header bold', header.font && header.font.bold === true);
  check('header filled', header.fill && header.fill.fgColor && header.fill.fgColor.argb === 'FF3498DB');
  check('header frozen', Array.isArray(sheet.views) && sheet.views[0].state === 'frozen' && sheet.views[0].ySplit === 1);
  check('autofilter covers A1:I1', String(sheet.autoFilter) === 'A1:I1');
});

test('XLSX keeps Student ID and Father Whatsapp text-formatted', async () => {
  const buf = await buildStudentTemplateXlsx();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const sheet = wb.getWorksheet('Students');
  check('Student ID text', sheet.getColumn(1).numFmt === '@');
  check('Father Whatsapp text', sheet.getColumn(8).numFmt === '@');
});

test('XLSX template round-trips through the importer (5 valid rows)', async () => {
  const buf = await buildStudentTemplateXlsx();
  const { rows } = await extractStudentsXlsx(buf);
  check('5 rows extracted', rows.length === 5);
  check('first roll', rows[0].roll === '260801');
  check('first name derived', rows[0].name === 'Ahmed Khan');
  check('canonical id matches', canonicalRoll(rows[0].roll) === '260801');
  check('optional fields present', rows[0].gender === 'Male' && rows[0].fatherWhatsapp === '0300-1234501');
});

test('classifying the template yields valid rows (no unknownClass when classes known)', async () => {
  const buf = await buildStudentTemplateXlsx();
  // Provide class 8 + 9 as known ids to exercise the class resolution path.
  const known = new Set(['8', '9']);
  const result = await classifyStudentsXlsx(buf, [], { knownClassIds: known });
  check('five imported', result.summary.imported === 5);
  check('no failures', result.summary.failed === 0);
});

test('unknown class is rejected when class set supplied', async () => {
  const buf = await buildStudentTemplateXlsx();
  const known = new Set(['9']); // template rows use class 8, so 8 is unknown here
  const result = await classifyStudentsXlsx(buf, [], { knownClassIds: known });
  check('all failed', result.failed.length === 5);
  check('failure reason unknownClass', result.failed.every((f) => f.error === 'unknownClass'));
});

await summaryAsync();
