// Self-test for the answer-key import pipeline.
// Covers: format detection, CSV/XLSX extraction + normalization, validation
// issue classification, and the AI prompt.
import { test, check, summaryAsync } from './_testkit.mjs';
import ExcelJS from 'exceljs';
import {
  detectFormat,
  extractCsv,
  extractXlsx,
  extractAnswerKey,
  assembleSets,
  buildAiPrompt,
  SUPPORTED_FORMATS,
} from '../src/services/answer-key-import.js';
import { buildAnswerKeyTemplateXlsx } from '../src/services/answer-key-template.js';

// ─── Format detection ────────────────────────────────────────────────────────

test('detectFormat recognises the supported formats, case-insensitively', () => {
  check('csv', detectFormat('key.csv') === 'csv');
  check('xlsx', detectFormat('KEY.XLSX') === 'xlsx');
  check('xls alias', detectFormat('key.xls') === 'xlsx');
  check('docx unsupported', detectFormat('a.docx') === null);
  check('pdf unsupported', detectFormat('scan.pdf') === null);
  check('unsupported', detectFormat('notes.txt') === null);
  check('no extension', detectFormat('README') === null);
  check('two supported formats', SUPPORTED_FORMATS.length === 2);
});

// ─── CSV ─────────────────────────────────────────────────────────────────────

test('extractCsv parses a valid multi-row/multi-set key', () => {
  const csv = `set,id,type,answerSheetColumn,answer,negative,testId,negativeValue
01,1,MCQ_4,1,A,true,001,0.25
01,2,MCQ_4,2,B,,001,
02,1,MCQ_4,1,C,,002,
02,2,MCQ_4,2,D,,002,`;
  const r = extractCsv(csv);
  check('two sets', r.sets.length === 2);
  const s1 = r.sets.find((s) => s.set === '01');
  check('set 01 has 2 questions', s1.questions.length === 2);
  check('set 01 testId preserved', s1.testId === '001');
  check('set 01 negative on', s1.negative === true);
  check('set 01 negativeValue preserved', s1.negativeValue === 0.25);
});

test('extractCsv reports blank answers as warnings (not silent)', () => {
  const csv = `set,id,type,answerSheetColumn,answer
01,1,MCQ_4,1,
01,2,MCQ_4,2,B`;
  const r = extractCsv(csv);
  const blanks = r.issues.filter((i) => i.code === 'blank-answer');
  check('one blank-answer warning (only the truly blank row)', blanks.length === 1);
  check('all warnings', blanks.every((i) => i.severity === 'warning'));
});

// ─── XLSX ────────────────────────────────────────────────────────────────────

test('extractXlsx reads the generated template into canonical sets', async () => {
  const buf = await buildAnswerKeyTemplateXlsx();
  const r = await extractXlsx(buf);
  check('one set', r.sets.length === 1);
  check('starter questions parsed', r.sets[0].questions.length === 2);
  check('answers blank', r.sets[0].questions.every((q) => q.answer === ''));
});

test('extractXlsx honours leading zeroes in set/testId text cells', async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Answer Key');
  ws.addRow(['set', 'id', 'type', 'answerSheetColumn', 'answer', 'testId']);
  const row = ws.addRow(['07', 1, 'MCQ_4', 1, 'B', '005']);
  row.getCell(1).numFmt = '@';
  row.getCell(6).numFmt = '@';
  const buf = await wb.xlsx.writeBuffer();
  const r = await extractXlsx(buf);
  check('set leading zero preserved', r.sets[0].set === '07');
  check('testId leading zero preserved', r.sets[0].testId === '005');
});

test('extractXlsx rejects a workbook with no answer-key table', async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Random');
  ws.addRow(['foo', 'bar', 'baz']);
  ws.addRow([1, 2, 3]);
  const buf = await wb.xlsx.writeBuffer();
  const r = await extractXlsx(buf);
  check('no sets', r.sets.length === 0);
  check('error issue present', r.issues.some((i) => i.severity === 'error'));
});

test('extractXlsx finds a sheet even when not named "Answer Key"', async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sheet1');
  ws.addRow(['id', 'type', 'answerSheetColumn', 'answer']);
  ws.addRow([1, 'MCQ_4', 1, 'A']);
  const buf = await wb.xlsx.writeBuffer();
  const r = await extractXlsx(buf);
  check('detected by headers', r.sets.length === 1 && r.sets[0].questions.length === 1);
});

// ─── assembleSets validation ─────────────────────────────────────────────────

test('assembleSets flags duplicate ids within a set as errors', () => {
  const { sets, issues } = assembleSets([
    { set: '01', id: '1', type: 'MCQ_4', answerSheetColumn: '1', answer: 'A', negative: '', testId: '', negativeValue: '', _rowIndex: 2 },
    { set: '01', id: '1', type: 'MCQ_4', answerSheetColumn: '2', answer: 'B', negative: '', testId: '', negativeValue: '', _rowIndex: 3 },
  ]);
  check('one set', sets.length === 1);
  check('duplicate error', issues.some((i) => i.code === 'duplicate-id' && i.severity === 'error'));
  check('one question kept', sets[0].questions.length === 1);
});

test('assembleSets rejects invalid question types and ids', () => {
  const { sets, issues } = assembleSets([
    { set: '01', id: '1', type: 'BOGUS', answerSheetColumn: '1', answer: 'A', negative: '', testId: '', negativeValue: '', _rowIndex: 2 },
    { set: '01', id: '0', type: 'MCQ_4', answerSheetColumn: '1', answer: 'A', negative: '', testId: '', negativeValue: '', _rowIndex: 3 },
  ]);
  check('invalid-type error', issues.some((i) => i.code === 'invalid-type'));
  check('invalid-id error', issues.some((i) => i.code === 'invalid-id'));
  check('no valid questions', sets.length === 0);
});

test('assembleSets flags an out-of-range choice answer as a warning', () => {
  const { issues } = assembleSets([
    { set: '01', id: '1', type: 'MCQ_4', answerSheetColumn: '1', answer: 'E', negative: '', testId: '', negativeValue: '', _rowIndex: 2 },
  ]);
  check('answer-out-of-range warning', issues.some((i) => i.code === 'answer-out-of-range' && i.severity === 'warning'));
});

// ─── Unified entry point ─────────────────────────────────────────────────────

test('extractAnswerKey dispatches by extension and reports ok/fail', async () => {
  const csvOk = await extractAnswerKey({
    name: 'k.csv',
    text: 'set,id,type,answerSheetColumn,answer\n01,1,MCQ_4,1,A',
  });
  check('csv ok', csvOk.ok === true && csvOk.format === 'csv');
  const bad = await extractAnswerKey({ name: 'k.txt', text: 'nope' });
  check('unsupported not ok', bad.ok === false);
  check('unsupported error', bad.issues.some((i) => i.code === 'unsupported-format'));
});

test('extractAnswerKey fails an empty CSV with a clear error', async () => {
  const r = await extractAnswerKey({ name: 'empty.csv', text: '' });
  check('not ok', r.ok === false);
  check('has error issue', r.issues.some((i) => i.severity === 'error'));
});

// ─── AI prompt ───────────────────────────────────────────────────────────────

test('buildAiPrompt includes the canonical header and question types', () => {
  const p = buildAiPrompt();
  check('has canonical header', p.includes('set,id,type,answerSheetColumn,answer,negative,testId,negativeValue'));
  check('mentions MCQ_4', p.includes('MCQ_4'));
  check('forbids fabrication', /never guess|fabricate/i.test(p));
  check('mentions UNRESOLVED', p.includes('UNRESOLVED'));
  check('placeholders present', /Exam name:/i.test(p) && /<paste source material>/.test(p));
});

await summaryAsync();
