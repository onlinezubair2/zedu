// Self-test for Stage 3b: metadata geometry (M01), QR payload parse, and the
// shared answer-grid origin. Locks the physical layout contract.
import { test, check, summary } from './_testkit.mjs';
import metadataGeometry from '../src/services/metadata-geometry.js';
import sheetGeometry from '../src/services/sheet-geometry.js';
import { parseZeduPayload } from '../src/services/qr-decode.js';
import sheetRenderer from '../src/services/sheet-renderer.js';
const { buildZeduPayload } = sheetRenderer;

test('metadata layout has exactly 162 bubbles across 7 blocks', () => {
  const { bubbles, blocks } = metadataGeometry.getMetadataLayout();
  check('162 bubbles', bubbles.length === 162);
  check('7 blocks', blocks.length === 7);
  const counts = {};
  for (const b of bubbles) counts[b.block] = (counts[b.block] || 0) + 1;
  check('paperSet 26', counts.paperSet === 26);
  check('examType 9', counts.examType === 9);
  check('examNumber 20', counts.examNumber === 20);
  check('classSemester 12', counts.classSemester === 12);
  check('section 26', counts.section === 26);
  check('examDate 39', counts.examDate === 39);
  check('subject 30', counts.subject === 30);
});

test('every metadata bubble is inside the safe printable frame', () => {
  const { bubbles } = metadataGeometry.getMetadataLayout();
  const dims = sheetGeometry.getPageDimensions();
  const left = metadataGeometry.META_CONTENT_LEFT_PX;
  const right = metadataGeometry.META_CONTENT_RIGHT_PX;
  check('all x >= content left', bubbles.every((b) => b.x - b.r >= left - 1));
  check('all x <= content right', bubbles.every((b) => b.x + b.r <= right + 1));
  check('all y inside page', bubbles.every((b) => b.y - b.r > 0 && b.y + b.r < dims.height));
});

test('metadata zone bottom is above the answer grid origin', () => {
  const { zoneBottomPx } = metadataGeometry.getMetadataLayout();
  const ansTop = metadataGeometry.getAnswerGridTopPx({ numeric: { blockCount: 0 } });
  check('answer grid below metadata', ansTop > zoneBottomPx);
});

test('answer-grid origin is below the metadata zone for real presets', () => {
  const ansTop = metadataGeometry.getAnswerGridTopPx({ numeric: { blockCount: 3 } });
  const { zoneBottomPx } = metadataGeometry.getMetadataLayout();
  check('answer grid starts below metadata', ansTop >= zoneBottomPx);
});

test('ZEDU payload round-trips through the parser', () => {
  const payload = buildZeduPayload({ templateId: 'EVB-S25', questionCount: 25 });
  check('payload format', payload === 'ZEDU|EVB-S25|V01|Q25|ABCD|M01');
  const parsed = parseZeduPayload(payload);
  check('parses ok', parsed.ok === true);
  check('template', parsed.templateId === 'EVB-S25');
  check('version', parsed.templateVersion === 'V01');
  check('question count', parsed.questionCount === 25);
  check('options', parsed.options === 'ABCD');
  check('schema', parsed.schema === 'M01');
});

test('ZEDU parser accepts M00 (Addmen) and M01 (metadata-block) schemas', () => {
  const m00 = parseZeduPayload('ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00');
  check('M00 parses', m00.ok === true && m00.schema === 'M00');
  check('M00 template', m00.templateId === 'tpl-ADM-S100-v1');
  const m01 = parseZeduPayload('ZEDU|EVB-S25|V01|Q25|ABCD|M01');
  check('M01 still parses', m01.ok === true && m01.schema === 'M01');
});

test('ZEDU parser rejects bad payloads', () => {
  check('wrong app rejected', parseZeduPayload('XEDU|EVB-S25|V01|Q25|ABCD|M01').ok === false);
  check('wrong field count rejected', parseZeduPayload('ZEDU|EVB-S25|V01').ok === false);
  check('bad schema version rejected', parseZeduPayload('ZEDU|EVB-S25|V01|Q25|ABCD|M99').ok === false);
  check('empty rejected', parseZeduPayload('').ok === false);
  check('non-ZEDU rejected', parseZeduPayload('EVB1;t=x;x=y').ok === false);
});

test('payload carries no examination-specific data', () => {
  const p = buildZeduPayload({ templateId: 'EVB-S50', questionCount: 50 });
  check('no exam id', !/EXAM/i.test(p));
  check('no date', !/\d{4}-\d{2}-\d{2}/.test(p));
  check('no subject word', !/subject/i.test(p));
  check('no set word', !/set/i.test(p));
});

summary();
