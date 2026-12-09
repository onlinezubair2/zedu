// src/services/answer-key-template.js
// Canonical answer-key template generation (Quick Scan + exam-key workflows).
//
// A template is a filled-in starter key in the SAME canonical schema used by
// import/export (answer-key-csv.js) — the eight REQUIRED columns
//   set,id,type,answerSheetColumn,answer,negative,testId,negativeValue
// followed by ten OPTIONAL metadata columns captured into each question's
// meta{} object:
//   Topic, Subtopic, Chapter, Difficulty Level, Bloom Taxonomy Class,
//   Knowledge Dimension, Tag 7, Tag 8, Tag 9, Tag 10
//
// Without Type and Answer Sheet Column the parser rejects the file, so those are
// non-negotiable. Metadata columns are additive and round-trip through meta.
// Two renderings are offered: CSV (UTF-8 BOM) and XLSX (ExcelJS with an
// Instructions worksheet, styled frozen header, autofilter, text-formatted IDs).
//
// Convention (plan/03 §3.4): pure/service functions only; no DOM, no IDB.

import ExcelJS from 'exceljs';
import { serializeAnswerKeyCsv } from './answer-key-csv.js';
import { BUILTIN_QUESTION_TYPES } from '../utils/types.js';

// Canonical (required) columns followed by metadata columns, in fixed order.
export const META_COLUMNS = [
  'topic', 'subtopic', 'chapter', 'difficulty',
  'bloomClass', 'knowledgeDimension',
  'tag7', 'tag8', 'tag9', 'tag10',
];

// Human-readable header for each metadata field (used by the XLSX template).
export const META_COLUMN_HEADERS = {
  topic: 'Topic',
  subtopic: 'Subtopic',
  chapter: 'Chapter',
  difficulty: 'Difficulty Level',
  bloomClass: 'Bloom Taxonomy Class',
  knowledgeDimension: 'Knowledge Dimension',
  tag7: 'Tag 7',
  tag8: 'Tag 8',
  tag9: 'Tag 9',
  tag10: 'Tag 10',
};

// Full template column order: canonical 8 then metadata 10 = 18.
export const TEMPLATE_COLUMNS = [
  'set', 'id', 'type', 'answerSheetColumn', 'answer', 'negative', 'testId', 'negativeValue',
  ...META_COLUMNS.map((m) => META_COLUMN_HEADERS[m]),
];

// Starter rows: the user's example answered key (Set 01, Q1-10), extended with
// the canonical Type / Answer Sheet Column that the example omits, plus metadata.
export const TEMPLATE_STARTER_ROWS = [
  { set: '01', id: 1, type: 'MCQ_4', answerSheetColumn: 1, answer: 'B', meta: { topic: 'Microbial Cell Structure', subtopic: 'Gram-positive cell wall', chapter: 'Ch. 2', difficulty: 'Easy', bloomClass: 'Remember', knowledgeDimension: 'Factual' } },
  { set: '01', id: 2, type: 'MCQ_4', answerSheetColumn: 2, answer: 'D', meta: { topic: 'Sterilization', subtopic: 'Moist-heat sterilization', chapter: 'Ch. 5', difficulty: 'Moderate', bloomClass: 'Understand', knowledgeDimension: 'Conceptual' } },
  { set: '01', id: 3, type: 'MCQ_4', answerSheetColumn: 3, answer: 'A', meta: { topic: 'Culture Media', subtopic: 'Selective media', chapter: 'Ch. 3', difficulty: 'Easy', bloomClass: 'Remember', knowledgeDimension: 'Factual' } },
  { set: '01', id: 4, type: 'MCQ_4', answerSheetColumn: 4, answer: 'C', meta: { topic: 'Disinfection', subtopic: 'Factors affecting disinfectant', chapter: 'Ch. 6', difficulty: 'Moderate', bloomClass: 'Apply', knowledgeDimension: 'Procedural' } },
  { set: '01', id: 5, type: 'TRUE_FALSE', answerSheetColumn: 5, answer: 'True', meta: { topic: 'Bacterial Growth', subtopic: 'Binary fission', chapter: 'Ch. 4', difficulty: 'Easy', bloomClass: 'Understand', knowledgeDimension: 'Conceptual' } },
  { set: '01', id: 6, type: 'TRUE_FALSE', answerSheetColumn: 6, answer: 'False', meta: { topic: 'Sterilization', subtopic: 'Sterilization vs disinfection', chapter: 'Ch. 5', difficulty: 'Moderate', bloomClass: 'Understand', knowledgeDimension: 'Conceptual' } },
  { set: '01', id: 7, type: 'SUBJECTIVE', answerSheetColumn: 7, answer: 'Autoclaving', meta: { topic: 'Moist-heat sterilization', subtopic: 'Steam under pressure', chapter: 'Ch. 5', difficulty: 'Easy', bloomClass: 'Remember', knowledgeDimension: 'Factual' } },
  { set: '01', id: 8, type: 'SUBJECTIVE', answerSheetColumn: 8, answer: 'Aseptic technique', meta: { topic: 'Aseptic Processing', subtopic: 'Prevention of contamination', chapter: 'Ch. 7', difficulty: 'Moderate', bloomClass: 'Understand', knowledgeDimension: 'Conceptual' } },
  { set: '01', id: 9, type: 'NUMERICAL', answerSheetColumn: 9, answer: '5000', meta: { topic: 'Microbial Enumeration', subtopic: 'Colony-forming units calculation', chapter: 'Ch. 8', difficulty: 'Moderate', bloomClass: 'Apply', knowledgeDimension: 'Procedural' } },
  { set: '01', id: 10, type: 'DECIMAL', answerSheetColumn: 10, answer: '0.3', meta: { topic: 'Microbial Growth', subtopic: 'Generation time', chapter: 'Ch. 4', difficulty: 'Difficult', bloomClass: 'Analyze', knowledgeDimension: 'Procedural' } },
];

// Human-readable column help. Shared by the XLSX Instructions worksheet and any
// CSV help section so both formats describe exactly the same schema.
export const ANSWER_KEY_COLUMN_HELP = [
  { column: 'set', required: 'no (default 01)', description: 'Answer set / paper version. Numeric 01-99. Use the same value on every row of a set.', example: '01' },
  { column: 'id', required: 'yes', description: 'Question number. A valid numeric id, unique within its set. Preserve the paper numbering.', example: '1' },
  { column: 'type', required: 'yes', description: `Question type. One of: ${BUILTIN_QUESTION_TYPES.join(', ')}.`, example: 'MCQ_4' },
  { column: 'answerSheetColumn', required: 'yes', description: 'Numeric answer-sheet column the OMR scanner reads for this question.', example: '1' },
  { column: 'answer', required: 'no', description: 'Correct answer. Blank is allowed but is treated as incomplete, never as a valid answer.', example: 'A' },
  { column: 'negative', required: 'no', description: 'Negative-marking flag for the set. true / false. Written on the first row of a set.', example: 'false' },
  { column: 'testId', required: 'no', description: 'Test / paper id (000-999, leading zeroes preserved) used for key matching. Same for all rows of a set.', example: '001' },
  { column: 'negativeValue', required: 'no', description: 'Deduction per wrong answer when negative marking is on (a positive number, e.g. 0.25).', example: '0.25' },
  { column: 'Topic', required: 'no', description: 'Optional metadata: syllabus topic.', example: 'Microbial Cell Structure' },
  { column: 'Subtopic', required: 'no', description: 'Optional metadata: subtopic.', example: 'Gram-positive cell wall' },
  { column: 'Chapter', required: 'no', description: 'Optional metadata: chapter reference.', example: 'Ch. 2' },
  { column: 'Difficulty Level', required: 'no', description: 'Optional teacher difficulty estimate (not computed difficulty).', example: 'Easy' },
  { column: 'Bloom Taxonomy Class', required: 'no', description: 'Optional metadata: Bloom level.', example: 'Remember' },
  { column: 'Knowledge Dimension', required: 'no', description: 'Optional metadata: knowledge dimension.', example: 'Factual' },
  { column: 'Tag 7', required: 'no', description: 'Optional free-form tag.', example: '' },
  { column: 'Tag 8', required: 'no', description: 'Optional free-form tag.', example: '' },
  { column: 'Tag 9', required: 'no', description: 'Optional free-form tag.', example: '' },
  { column: 'Tag 10', required: 'no', description: 'Optional free-form tag.', example: '' },
];

/**
 * Build the answer-key template as CSV text in the canonical schema.
 * Only the canonical eight columns are emitted (metadata is XLSX-only); the CSV
 * still imports cleanly.
 * @returns {string} CSV text (UTF-8 BOM included by buildCsv).
 */
export function buildAnswerKeyTemplateCsv() {
  // Serialize the canonical starter set through the shared serializer so the
  // header order, BOM and per-set negative-marking placement match ordinary
  // answer-key exports exactly (and round-trip byte-for-byte).
  const keySet = {
    sets: [{
      set: '01',
      testId: null,
      negative: false,
      negativeValue: null,
      questions: TEMPLATE_STARTER_ROWS.map((r) => ({
        id: r.id,
        type: r.type,
        answerSheetColumn: r.answerSheetColumn,
        answer: r.answer,
      })),
    }],
  };
  return serializeAnswerKeyCsv(keySet);
}

/**
 * Build the answer-key template as an XLSX workbook buffer.
 * Two worksheets:
 *  - "Answer Key": canonical 8 + metadata 10 columns (18), starter rows, text
 *    format on Set / Q / Type / Column / Answer / Test ID, styled frozen header,
 *    autofilter.
 *  - "Instructions": one row per column explaining it.
 * @returns {Promise<Uint8Array>} workbook bytes.
 */
export async function buildAnswerKeyTemplateXlsx() {
  const workbook = new ExcelJS.Workbook();

  const sheet = workbook.addWorksheet('Answer Key');
  sheet.columns = TEMPLATE_COLUMNS.map((header) => ({
    header,
    key: header,
    width: metaWidth(header),
  }));

  for (const r of TEMPLATE_STARTER_ROWS) {
    const row = {
      set: r.set,
      id: r.id,
      type: r.type,
      answerSheetColumn: r.answerSheetColumn,
      answer: r.answer,
      negative: '',
      testId: '',
      negativeValue: '',
    };
    for (const m of META_COLUMNS) {
      row[META_COLUMN_HEADERS[m]] = (r.meta && r.meta[m]) || '';
    }
    sheet.addRow(row);
  }

  // Text format on ID/code-like columns so 01 / 001 / letter answers survive
  // Excel's auto-coercion.
  const textColumns = ['set', 'id', 'type', 'answerSheetColumn', 'answer', 'testId'];
  for (const name of textColumns) sheet.getColumn(name).numFmt = '@';

  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3498DB' } };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = { from: 'A1', to: 'R1' }; // 18 columns = A..R

  const instructions = workbook.addWorksheet('Instructions');
  instructions.columns = [
    { header: 'Column', key: 'column', width: 26 },
    { header: 'Required', key: 'required', width: 18 },
    { header: 'Description', key: 'description', width: 70 },
    { header: 'Example', key: 'example', width: 28 },
  ];
  instructions.addRow({
    column: 'Canonical Zedu answer-key schema',
    required: '',
    description: `Fill the "Answer Key" worksheet only. The first 8 columns are required; the metadata columns are optional. Columns: ${TEMPLATE_COLUMNS.join(', ')}.`,
    example: '',
  });
  for (const help of ANSWER_KEY_COLUMN_HELP) {
    instructions.addRow(help);
  }
  const helpHeader = instructions.getRow(1);
  helpHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  helpHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3498DB' } };
  instructions.views = [{ state: 'frozen', ySplit: 1 }];

  const buf = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buf);
}

function metaWidth(header) {
  switch (header) {
    case 'set': return 6;
    case 'id': return 6;
    case 'type': return 14;
    case 'answerSheetColumn': return 12;
    case 'answer': return 12;
    case 'negative': return 10;
    case 'testId': return 10;
    case 'negativeValue': return 14;
    case 'Topic':
    case 'Subtopic':
    case 'Chapter':
      return 28;
    case 'Difficulty Level':
    case 'Knowledge Dimension':
      return 20;
    case 'Bloom Taxonomy Class':
      return 22;
    default: return 14;
  }
}

export default {
  TEMPLATE_STARTER_ROWS,
  TEMPLATE_COLUMNS,
  META_COLUMNS,
  META_COLUMN_HEADERS,
  ANSWER_KEY_COLUMN_HELP,
  buildAnswerKeyTemplateCsv,
  buildAnswerKeyTemplateXlsx,
};
