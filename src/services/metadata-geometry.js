// src/services/metadata-geometry.js
// M01 metadata block geometry for the universal Zedu OMR sheet.
//
// Single source of truth for every metadata bubble's absolute pixel centre on
// the A4 page (300 dpi). The renderer draws from this; the decoder (Stage 3c)
// samples from this. Because both use the SAME function, what is printed is
// exactly what is read — for metadata schema M01.
//
// Layout (Option B, approved):
//   Paper Set A-Z (2x13) | Exam Type 1-9 | Exam No (2x10) | Class/Sem 01-12
//   | Section A-Z (2x13) | Exam Date (restricted-tens 39) | Subject (3x10)
// packed left-to-right into rows inside the safe printable width, under the
// candidate-identification block and above the answer grid.
//
// Convention: pure functions, no DOM/DB. Version-tagged M01; a future layout
// ships its own module so historical sheets stay decodable.

import sheetGeometry from './sheet-geometry.js';
import {
  PAPER_SET_CHOICES,
  SECTION_CHOICES,
  EXAM_TYPE_CODES,
  CLASS_SEMESTER_CHOICES,
  DATE_COLUMNS,
} from '../utils/exam-metadata.js';

const MM = sheetGeometry.PX_PER_MM;
const R = (v) => Math.round(v);

// Metadata bubble size (prototype 3.5 mm -> pitch 4.5 mm). Answer bubbles stay
// 4.0 mm. Approved for prototyping; finalised after print-and-scan (Stage 5).
export const METADATA_BUBBLE_MM = 3.5;
export const METADATA_PITCH_MM = 4.5;
export const METADATA_BUBBLE_PX = R(METADATA_BUBBLE_MM * MM);
export const METADATA_RADIUS_PX = METADATA_BUBBLE_PX / 2;
export const METADATA_PITCH_PX = R(METADATA_PITCH_MM * MM);

// Usable content frame (inside the ArUco reserves), in px.
export const META_CONTENT_LEFT_PX = sheetGeometry.CONTENT_LEFT_PX;
export const META_CONTENT_RIGHT_PX = sheetGeometry.CONTENT_RIGHT_PX;
export const META_CONTENT_WIDTH_PX = META_CONTENT_RIGHT_PX - META_CONTENT_LEFT_PX;

// Vertical origin of the metadata zone (below candidate ID header).
export const META_ZONE_TOP_PX = R(sheetGeometry.MARGIN_TOP_PX + (16 + 14 + 3 * (sheetGeometry.BUBBLE_CENTER_PX / MM) + 10) * MM);

// Block definitions: each has a title, an ordered list of columns, and the
// per-column choice labels. A column is { key, labels[] }.
export const META_BLOCKS = [
  {
    id: 'paperSet',
    title: 'PAPER SET',
    columns: [
      { key: 'paperSet0', labels: PAPER_SET_CHOICES.slice(0, 13) },
      { key: 'paperSet1', labels: PAPER_SET_CHOICES.slice(13, 26) },
    ],
  },
  {
    id: 'examType',
    title: 'EXAM TYPE',
    columns: [{ key: 'examType', labels: EXAM_TYPE_CODES.map(String) }],
  },
  {
    id: 'examNumber',
    title: 'EXAM NO.',
    columns: [
      { key: 'examNumberTens', labels: '0123456789'.split('') },
      { key: 'examNumberUnits', labels: '0123456789'.split('') },
    ],
  },
  {
    id: 'classSemester',
    title: 'CLASS / SEM',
    columns: [{ key: 'classSemester', labels: CLASS_SEMESTER_CHOICES }],
  },
  {
    id: 'section',
    title: 'SECTION',
    columns: [
      { key: 'section0', labels: SECTION_CHOICES.slice(0, 13) },
      { key: 'section1', labels: SECTION_CHOICES.slice(13, 26) },
    ],
  },
  {
    id: 'examDate',
    title: 'EXAM DATE (DD/MM/YY)',
    columns: [
      { key: 'ddTens', labels: DATE_COLUMNS.ddTens.map(String) },
      { key: 'ddUnits', labels: DATE_COLUMNS.ddUnits.map(String) },
      { key: 'mmTens', labels: DATE_COLUMNS.mmTens.map(String) },
      { key: 'mmUnits', labels: DATE_COLUMNS.mmUnits.map(String) },
      { key: 'yyTens', labels: DATE_COLUMNS.yyTens.map(String) },
      { key: 'yyUnits', labels: DATE_COLUMNS.yyUnits.map(String) },
    ],
  },
  {
    id: 'subject',
    title: 'SUBJECT',
    columns: [
      { key: 'subjectHundreds', labels: '0123456789'.split('') },
      { key: 'subjectTens', labels: '0123456789'.split('') },
      { key: 'subjectUnits', labels: '0123456789'.split('') },
    ],
  },
];

const LABEL_COL_PX = R(6 * MM);   // reserved label/text width left of a column
const HEADER_PX = R(5 * MM);      // block title height
const BLOCK_GAP_X_PX = R(3 * MM); // gap between blocks on a row
const BLOCK_GAP_Y_PX = R(4 * MM);

/**
 * Compute the absolute pixel layout for every metadata bubble, plus the block
 * rectangles used for labels. Deterministic; same output for renderer/decoder.
 * @returns {{ bubbles: Array<{key:string, block:string, columnKey:string, label:string, x:number, y:number, r:number}>,
 *             blocks: Array<{id:string, title:string, x:number, y:number, w:number, h:number, headerY:number}>,
 *             zoneBottomPx:number }}
 */
export function getMetadataLayout() {
  const bubbles = [];
  const blocks = [];

  let x = META_CONTENT_LEFT_PX;
  let rowTop = META_ZONE_TOP_PX;
  let rowHeight = 0;

  for (const block of META_BLOCKS) {
    const colCount = block.columns.length;
    const maxRows = Math.max(...block.columns.map((c) => c.labels.length));
    const blockW = LABEL_COL_PX + colCount * METADATA_PITCH_PX;
    const blockH = HEADER_PX + maxRows * METADATA_PITCH_PX;

    // Wrap to next row if this block would overflow the safe width.
    if (x > META_CONTENT_LEFT_PX && x + blockW > META_CONTENT_RIGHT_PX) {
      rowTop += rowHeight + BLOCK_GAP_Y_PX;
      x = META_CONTENT_LEFT_PX;
      rowHeight = 0;
    }

    blocks.push({ id: block.id, title: block.title, x, y: rowTop, w: blockW, h: blockH, headerY: rowTop + R(3 * MM) });

    block.columns.forEach((col, ci) => {
      const colX = x + LABEL_COL_PX + ci * METADATA_PITCH_PX + METADATA_PITCH_PX / 2;
      col.labels.forEach((label, li) => {
        bubbles.push({
          key: col.key,
          block: block.id,
          columnKey: col.key,
          label,
          columnIndex: ci,
          rowIndex: li,
          x: R(colX),
          y: R(rowTop + HEADER_PX + li * METADATA_PITCH_PX + METADATA_PITCH_PX / 2),
          r: METADATA_RADIUS_PX,
        });
      });
    });

    x += blockW + BLOCK_GAP_X_PX;
    rowHeight = Math.max(rowHeight, blockH);
  }

  const zoneBottomPx = rowTop + rowHeight;
  return { bubbles, blocks, zoneBottomPx };
}

/**
 * Metadata zone height in px (for the answer grid to start below it).
 */
export function getMetadataZoneHeightPx() {
  const { zoneBottomPx } = getMetadataLayout();
  return zoneBottomPx - META_ZONE_TOP_PX;
}

// Gap between the metadata zone and the answer grid (mm).
export const META_TO_ANSWERS_GAP_MM = 4;

/**
 * Absolute top Y (px) of the 25-question answer grid for a preset. This is the
 * SINGLE source of truth shared by the renderer and the reader, so the printed
 * grid and the sampled grid are identical. It is the lower of the preset's own
 * question-zone top and just below the metadata zone.
 * @param {object} preset
 * @returns {number}
 */
export function getAnswerGridTopPx(preset) {
  const metaBottom = getMetadataLayout().zoneBottomPx + Math.round(META_TO_ANSWERS_GAP_MM * MM);
  return Math.max(sheetGeometry.getQuestionsZoneTopPx(preset), metaBottom);
}

export default {
  METADATA_BUBBLE_MM,
  METADATA_PITCH_MM,
  METADATA_BUBBLE_PX,
  METADATA_RADIUS_PX,
  METADATA_PITCH_PX,
  META_CONTENT_LEFT_PX,
  META_CONTENT_RIGHT_PX,
  META_ZONE_TOP_PX,
  META_BLOCKS,
  getMetadataLayout,
  getMetadataZoneHeightPx,
  getAnswerGridTopPx,
  META_TO_ANSWERS_GAP_MM,
};
