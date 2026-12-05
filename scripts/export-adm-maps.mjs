// scripts/export-adm-maps.mjs
// Export the coordinate maps for the Addmen-style templates (spec §16) and run
// map-to-geometry validation. Writes JSON maps to docs/omr-maps/ and exits
// non-zero if any validation fails.
//
// Usage: node scripts/export-adm-maps.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import adm from '../src/services/adm-sheet.js';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'docs', 'omr-maps');
mkdirSync(outDir, { recursive: true });

function validateMap(map) {
  const errors = [];
  const bubbleR = map.answer_bubble_diameter_px / 2;
  // Questions run 1..N with no gaps/repeats, each 4 ABCD options.
  const seen = new Set();
  for (const q of map.questions) {
    if (seen.has(q.question)) errors.push(`duplicate question ${q.question}`);
    seen.add(q.question);
    if (q.options.length !== 4) errors.push(`Q${q.question} not 4 options`);
    if (q.options.map((o) => o.label).join('') !== 'ABCD') errors.push(`Q${q.question} not ABCD`);
    for (const o of q.options) {
      if (o.centerX - bubbleR < map.content_frame.left || o.centerX + bubbleR > map.content_frame.right) {
        errors.push(`Q${q.question} option ${o.label} outside frame`);
      }
    }
    if (q.centerY + bubbleR > map.content_frame.bottom) errors.push(`Q${q.question} below frame`);
  }
  for (let i = 1; i <= map.config.questionCount; i++) {
    if (!seen.has(i)) errors.push(`missing question ${i}`);
  }
  // Answer bubbles = questions x 4.
  const answerBubbles = map.questions.reduce((s, q) => s + q.options.length, 0);
  if (answerBubbles !== map.config.questionCount * 4) {
    errors.push(`answer bubbles ${answerBubbles} != ${map.config.questionCount * 4}`);
  }
  // Column D bubble must clear the next column's question-number reserve.
  for (let k = 0; k < map.columns.length - 1; k++) {
    const cur = map.columns[k];
    const next = map.columns[k + 1];
    if (cur.bounds.right >= next.question_number.right_x - 48) {
      errors.push(`column ${k} D bubble overlaps column ${k + 1} question-number reserve`);
    }
  }
  // Identity grids: 10 rows, digit order 1..9,0, N*10 bubbles, write-in boxes.
  for (const [name, grid] of [['roll_number', map.roll_number], ['test_id', map.test_id]]) {
    if (!grid) continue;
    if (grid.digit_order.join('') !== '1234567890') errors.push(`${name} digit order not 1..9,0`);
    if (grid.rows.length !== 10) errors.push(`${name} not 10 rows`);
    const bubbles = grid.rows.reduce((s, r) => s + r.centers_x.length, 0);
    if (bubbles !== grid.digit_columns * 10) errors.push(`${name} bubble count ${bubbles} != ${grid.digit_columns * 10}`);
    if (grid.write_in_boxes.length !== grid.digit_columns) errors.push(`${name} write-in boxes mismatch`);
  }
  // S200 invariants.
  if (map.template_id === 'tpl-ADM-S200-v1') {
    if (!map.test_id || map.test_id.digit_columns !== 3) errors.push('S200 must have a 3-digit Test ID grid');
    if (map.qr_payload.includes('ABCDE')) errors.push('S200 payload contains ABCDE');
    if (map.questions.length !== 200) errors.push('S200 not 200 questions');
    if (answerBubbles !== 800) errors.push(`S200 must have 800 answer bubbles (got ${answerBubbles})`);
    if (map.roll_number.digit_columns !== 5) errors.push('S200 roll must be 5 digits (owner override)');
  }
  return errors;
}

let failed = false;
for (const id of adm.getAdmTemplateIds()) {
  const map = adm.buildAdmGeometry(id);
  const errors = validateMap(map);
  const file = join(outDir, `${id}.map.json`);
  writeFileSync(file, JSON.stringify(map, null, 2), 'utf-8');
  const ok = errors.length === 0;
  if (!ok) failed = true;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${id} -> ${file} (${map.questions.length} Q, ${map.roll_number.digit_columns}-digit roll, testId=${map.test_id ? map.test_id.digit_columns : 0}${errors.length ? ' :: ' + errors.join('; ') : ''})`);
}

if (failed) {
  console.error('\nMap validation FAILED');
  process.exit(1);
}
console.log('\nAll ADM coordinate maps exported and validated.');
