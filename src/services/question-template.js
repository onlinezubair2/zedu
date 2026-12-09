// src/services/question-template.js
// Blank question-source templates for import (Rev4 Q1.2). CSV and XLSX with the
// SAME canonical columns the import pipeline detects. The template carries a
// stable `itemId` column and one column per option (optionA..E). Mirrors
// answer-key-template.js conventions (BOM CSV via buildCsv; ExcelJS instructions
// sheet). Pure: returns strings/bytes, no DOM/IDB.
import ExcelJS from 'exceljs';
import { buildCsv } from '../utils/helpers.js';

// Canonical column order. Kept in one place so template + importer agree.
export const QUESTION_TEMPLATE_COLUMNS = [
  'itemId', 'type', 'stem', 'section', 'subject', 'marks', 'answer',
  'shuffle', 'groupId', 'difficulty',
  'optionA', 'optionB', 'optionC', 'optionD', 'optionE',
];

export const QUESTION_TEMPLATE_STARTER_ROWS = [
  ['Q-001', 'MCQ_4', 'What is the capital of France?', 'B', 'Geography', '1', 'B', 'free', '', '', 'Berlin', 'Paris', 'Madrid', 'Rome', ''],
  ['Q-002', 'MCQ_4', 'Which gas do plants absorb?', 'B', 'Biology', '1', 'B', 'free', '', '', 'Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen', ''],
];

export const QUESTION_TEMPLATE_HELP = [
  ['Column', 'Meaning', 'Notes'],
  ['itemId', 'Stable question identity', 'Keep the same id when re-importing an edited row; use a new id for a new question.'],
  ['type', 'Question type', 'MCQ_3..MCQ_10, TRUE_FALSE, NUMERICAL, DECIMAL, SUBJECTIVE. Blank = inferred.'],
  ['stem', 'Question text', 'Required.'],
  ['section', 'B or C', 'Every generated paper needs both Section-B and Section-C.'],
  ['subject', 'Course/subject label', 'Optional.'],
  ['marks', 'Positive number', 'Defaults to 1.'],
  ['answer', 'Correct answer', 'For choice types: letters (A..E), comma-joined for multi-select.'],
  ['shuffle', 'free | pinned | none', 'Use pinned if an option says "all of the above". TRUE_FALSE is always fixed.'],
  ['groupId', 'Passage/reference group', 'Questions sharing a group move together.'],
  ['difficulty', 'Teacher difficulty estimate', 'Optional; not computed difficulty.'],
  ['optionA..E', 'One option per column', 'In order. Blank trailing option columns are ignored.'],
  ['', '', ''],
  ['Unsupported', 'PDF, DOC, images', 'Not supported. Use CSV, XLSX or DOCX.'],
  ['Copying rows', 'New itemId required', 'Copied rows must receive a unique itemId so they are not treated as duplicates.'],
];

export function buildQuestionTemplateCsv() {
  return buildCsv([QUESTION_TEMPLATE_COLUMNS, ...QUESTION_TEMPLATE_STARTER_ROWS]);
}

export async function buildQuestionTemplateXlsx() {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Questions');
  sheet.addRow(QUESTION_TEMPLATE_COLUMNS);
  for (const row of QUESTION_TEMPLATE_STARTER_ROWS) sheet.addRow(row);
  // Keep itemId and answer columns textual so ids like 0012 survive.
  sheet.getColumn(1).numFmt = '@';
  sheet.getColumn(7).numFmt = '@';
  sheet.getRow(1).font = { bold: true };

  const help = wb.addWorksheet('Instructions');
  for (const row of QUESTION_TEMPLATE_HELP) help.addRow(row);
  help.getRow(1).font = { bold: true };

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf);
}

export default {
  QUESTION_TEMPLATE_COLUMNS,
  QUESTION_TEMPLATE_STARTER_ROWS,
  QUESTION_TEMPLATE_HELP,
  buildQuestionTemplateCsv,
  buildQuestionTemplateXlsx,
};
