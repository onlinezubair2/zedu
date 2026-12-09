// src/services/answer-key-template.js
// Canonical answer-key template generation (Quick Scan answer-key workflow).
//
// A template is just an empty answer key in the SAME canonical schema used by
// import/export (answer-key-csv.js): the eight columns
//   set,id,type,answerSheetColumn,answer,negative,testId,negativeValue
// so a filled-in template imports through the ordinary parser with no separate
// template-only format. Two renderings are offered: CSV (UTF-8 BOM) and XLSX
// (ExcelJS, with an Instructions worksheet).
//
// Convention (plan/03 §3.4): pure/service functions only; no DOM, no IDB.

import ExcelJS from 'exceljs';
import { ANSWER_KEY_COLUMNS, serializeAnswerKeyCsv } from './answer-key-csv.js';
import { BUILTIN_QUESTION_TYPES } from '../utils/types.js';

// The starter rows are deliberately structural, not an exam: question 1 and 2 of
// set 01, type MCQ_4, columns 1 and 2, with BLANK answers. Importing an untouched
// template therefore yields one question-bearing set (never zero keys), while the
// teacher fills `answer` in. No correct answers are invented.
export const TEMPLATE_STARTER_ROWS = [
  { set: '01', id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: '' },
  { set: '01', id: 2, type: 'MCQ_4', answerSheetColumn: 2, answer: '' },
];

// Human-readable column help. Shared by the XLSX Instructions worksheet and any
// CSV help section so both formats describe exactly the same schema.
export const ANSWER_KEY_COLUMN_HELP = [
  {
    column: 'set',
    required: 'no (default 01)',
    description: 'Answer set / paper version. Numeric 01-99. Use the same value on every row of a set.',
    example: '01',
  },
  {
    column: 'id',
    required: 'yes',
    description: 'Question number. A valid numeric id, unique within its set. Preserve the paper numbering.',
    example: '1',
  },
  {
    column: 'type',
    required: 'yes',
    description: `Question type. One of: ${BUILTIN_QUESTION_TYPES.join(', ')}.`,
    example: 'MCQ_4',
  },
  {
    column: 'answerSheetColumn',
    required: 'yes',
    description: 'Numeric answer-sheet column the OMR scanner reads for this question.',
    example: '1',
  },
  {
    column: 'answer',
    required: 'no',
    description: 'Correct answer. Blank is allowed but is treated as incomplete, never as a valid answer.',
    example: 'A',
  },
  {
    column: 'negative',
    required: 'no',
    description: 'Negative-marking flag for the set. true / false. Written on the first row of a set.',
    example: 'false',
  },
  {
    column: 'testId',
    required: 'no',
    description: 'Test / paper id (000-999, leading zeroes preserved) used for key matching. Same for all rows of a set.',
    example: '001',
  },
  {
    column: 'negativeValue',
    required: 'no',
    description: 'Deduction per wrong answer when negative marking is on (a positive number, e.g. 0.25).',
    example: '0.25',
  },
];

function templateKeySet() {
  const negative = false;
  const negativeValue = null;
  const testId = null;
  return {
    sets: [{
      set: '01',
      testId,
      negative,
      negativeValue,
      questions: TEMPLATE_STARTER_ROWS.map((r) => ({
        id: r.id,
        type: r.type,
        answerSheetColumn: r.answerSheetColumn,
        answer: r.answer,
      })),
    }],
  };
}

/**
 * Build the blank answer-key template as CSV text in the canonical schema.
 * Uses the repository's serializer so the header order, BOM and line endings
 * exactly match ordinary answer-key exports.
 * @returns {string} CSV text (UTF-8 BOM included by buildCsv).
 */
export function buildAnswerKeyTemplateCsv() {
  return serializeAnswerKeyCsv(templateKeySet());
}

/**
 * Build the blank answer-key template as an XLSX workbook buffer.
 * Two worksheets:
 *  - "Answer Key": canonical eight columns, starter rows, `set`/`testId` as
 *    text so leading zeroes survive.
 *  - "Instructions": one row per column explaining it.
 * @returns {Promise<Uint8Array|ArrayBuffer>} workbook bytes.
 */
export async function buildAnswerKeyTemplateXlsx() {
  const workbook = new ExcelJS.Workbook();

  const sheet = workbook.addWorksheet('Answer Key');
  sheet.columns = ANSWER_KEY_COLUMNS.map((key) => ({
    header: key,
    key,
    width: key === 'description' ? 60 : 18,
  }));

  for (const row of TEMPLATE_STARTER_ROWS) {
    sheet.addRow({
      set: row.set,
      id: row.id,
      type: row.type,
      answerSheetColumn: row.answerSheetColumn,
      answer: row.answer,
      negative: '',
      testId: '',
      negativeValue: '',
    });
  }

  // Keep set/testId/code-like columns as text so 01 / 001 are not coerced.
  for (const row of sheet.getRows(2, TEMPLATE_STARTER_ROWS.length) || []) {
    row.getCell('set').numFmt = '@';
    row.getCell('testId').numFmt = '@';
  }

  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3498DB' } };

  const instructions = workbook.addWorksheet('Instructions');
  instructions.columns = [
    { header: 'Column', key: 'column', width: 22 },
    { header: 'Required', key: 'required', width: 18 },
    { header: 'Description', key: 'description', width: 70 },
    { header: 'Example', key: 'example', width: 14 },
  ];
  instructions.addRow({
    column: 'Canonical Zedu answer-key schema',
    required: '',
    description: `Fill the "Answer Key" worksheet only. Columns, in order: ${ANSWER_KEY_COLUMNS.join(', ')}.`,
    example: '',
  });
  for (const help of ANSWER_KEY_COLUMN_HELP) {
    instructions.addRow(help);
  }
  const helpHeader = instructions.getRow(1);
  helpHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  helpHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3498DB' } };

  return workbook.xlsx.writeBuffer();
}

export default {
  TEMPLATE_STARTER_ROWS,
  ANSWER_KEY_COLUMN_HELP,
  buildAnswerKeyTemplateCsv,
  buildAnswerKeyTemplateXlsx,
};
