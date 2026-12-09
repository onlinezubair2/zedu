// Self-test for canonical answer-key template generation (CSV + XLSX).
// Verifies the template is a blank starter key in the SAME canonical schema the
// importer/exporter use, and that the XLSX workbook carries the expected sheets
// and columns.
import { test, check, summaryAsync } from './_testkit.mjs';
import ExcelJS from 'exceljs';
import {
  buildAnswerKeyTemplateCsv,
  buildAnswerKeyTemplateXlsx,
  ANSWER_KEY_COLUMN_HELP,
  TEMPLATE_STARTER_ROWS,
} from '../src/services/answer-key-template.js';
import { parseAnswerKeyCsv, ANSWER_KEY_COLUMNS, serializeAnswerKeyCsv } from '../src/services/answer-key-csv.js';

test('CSV template has the canonical header and UTF-8 BOM', () => {
  const csv = buildAnswerKeyTemplateCsv();
  check('starts with BOM', csv.charCodeAt(0) === 0xfeff);
  const header = csv.replace(/^\uFEFF/, '').split(/\r?\n/)[0];
  check('header is canonical order', header === ANSWER_KEY_COLUMNS.join(','));
});

test('CSV template contains valid starter rows', () => {
  const csv = buildAnswerKeyTemplateCsv();
  const sets = parseAnswerKeyCsv(csv);
  check('one set', sets.length === 1);
  check('set is 01', sets[0].set === '01');
  check('has starter questions', sets[0].questions.length === TEMPLATE_STARTER_ROWS.length);
  check('ids are numeric & unique', new Set(sets[0].questions.map((q) => q.id)).size === sets[0].questions.length);
  check('answers present (sample data)', sets[0].questions.every((q) => typeof q.answer === 'string' && q.answer.length > 0));
  check('types valid', sets[0].questions.every((q) => typeof q.type === 'string' && q.type.length > 0));
});

test('CSV template imports to a non-empty key (no silent zero keys)', () => {
  const sets = parseAnswerKeyCsv(buildAnswerKeyTemplateCsv());
  const total = sets.reduce((n, s) => n + s.questions.length, 0);
  check('template imports at least one question', total >= 1);
});

test('CSV template round-trips through the canonical serializer', () => {
  // The CSV carries only the canonical 8 columns (metadata is XLSX-only), so
  // re-serializing the parsed sets reproduces the same canonical CSV.
  const csv = buildAnswerKeyTemplateCsv();
  const sets = parseAnswerKeyCsv(csv);
  const again = serializeAnswerKeyCsv({ sets });
  check('re-serialized canonical columns identical', again === csv);
});

test('XLSX template has Answer Key and Instructions worksheets', async () => {
  const buf = await buildAnswerKeyTemplateXlsx();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  check('has Answer Key sheet', !!wb.getWorksheet('Answer Key'));
  check('has Instructions sheet', !!wb.getWorksheet('Instructions'));
});

test('XLSX Answer Key worksheet carries the canonical headers first', async () => {
  const buf = await buildAnswerKeyTemplateXlsx();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const sheet = wb.getWorksheet('Answer Key');
  const headers = [];
  sheet.getRow(1).eachCell((cell) => headers.push(String(cell.value)));
  check('first 8 headers are canonical order', headers.slice(0, 8).join(',') === ANSWER_KEY_COLUMNS.join(','));
  check('18 columns total', headers.length === 18);
  check('has starter rows', sheet.rowCount >= 1 + TEMPLATE_STARTER_ROWS.length);
});

test('XLSX template keeps set/testId columns text-formatted (leading zeroes)', async () => {
  const buf = await buildAnswerKeyTemplateXlsx();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const sheet = wb.getWorksheet('Answer Key');
  const dataRow = sheet.getRow(2);
  // Column index (1-based): set=1, testId=7 per ANSWER_KEY_COLUMNS order.
  const setIdx = ANSWER_KEY_COLUMNS.indexOf('set') + 1;
  const testIdIdx = ANSWER_KEY_COLUMNS.indexOf('testId') + 1;
  check('set cell text format', dataRow.getCell(setIdx).numFmt === '@');
  check('testId cell text format', dataRow.getCell(testIdIdx).numFmt === '@');
});

test('Instructions worksheet documents every canonical column', async () => {
  const buf = await buildAnswerKeyTemplateXlsx();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const sheet = wb.getWorksheet('Instructions');
  const text = [];
  sheet.eachRow((row) => {
    const col = row.getCell(1).value;
    if (col) text.push(String(col));
  });
  for (const help of ANSWER_KEY_COLUMN_HELP) {
    check(`documents ${help.column}`, text.includes(help.column));
  }
});

test('CSV and XLSX templates represent the same starter data', async () => {
  const csvSets = parseAnswerKeyCsv(buildAnswerKeyTemplateCsv());
  const buf = await buildAnswerKeyTemplateXlsx();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const sheet = wb.getWorksheet('Answer Key');
  const col = (name) => ANSWER_KEY_COLUMNS.indexOf(name) + 1;
  const xlsxRows = [];
  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const id = row.getCell(col('id')).value;
    if (id === null || id === undefined || id === '') continue;
    xlsxRows.push({
      set: String(row.getCell(col('set')).value ?? ''),
      id: Number(id),
      type: String(row.getCell(col('type')).value ?? ''),
      column: Number(row.getCell(col('answerSheetColumn')).value),
    });
  }
  const csvRows = csvSets[0].questions.map((q) => ({
    set: '01', id: q.id, type: q.type, column: q.answerSheetColumn,
  }));
  check('same row count', xlsxRows.length === csvRows.length);
  for (let i = 0; i < csvRows.length; i++) {
    check(`row ${i} matches`, JSON.stringify(xlsxRows[i]) === JSON.stringify(csvRows[i]));
  }
});

await summaryAsync();
