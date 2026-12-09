// Self-test for P4.2 - Pre-filled Student-Info Sheet Packs.
// Verifies the spec §8.2 contract:
// - QR payload carries the student roll in the optional `r=` key
// - Build -> parse round-trip recovers the roll and the core template fields
// - ADM renderer pre-fills the roll grid and emits the extended QR payload
// - Backward compatibility: base (roll-less) payloads still parse and render
import { test, check, summary } from './_testkit.mjs';
import admSheet from '../src/services/adm-sheet.js';
import admRenderer from '../src/services/adm-renderer.js';
import { parseZeduPayload, buildPresetPackPayload, ROLL_KEY_PATTERN } from '../src/services/qr-decode.js';

function makeCtx() {
  return new Proxy({}, {
    get: (target, prop) => {
      if (prop === 'canvas') return { width: 0, height: 0 };
      if (prop === 'measureText') return () => ({ width: 0 });
      return () => {};
    },
  });
}

const ADM_IDS = admSheet.getAdmTemplateIds();

// TODO: append P4.2 tests

test('parse: base six-field payload has no roll and stays backward compatible', () => {
  const parsed = parseZeduPayload('ZEDU|EVB-S25|V01|Q25|ABCD|M01');
  check('base ok', parsed.ok);
  check('base no roll key', parsed.roll === undefined);
  check('base template id', parsed.templateId === 'EVB-S25');
  check('base question count', parsed.questionCount === 25);
  check('base schema', parsed.schema === 'M01');
});

test('parse: seven-field payload carries the roll and keeps core fields', () => {
  const payload = 'ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00|r=20240';
  const parsed = parseZeduPayload(payload);
  check('packed ok', parsed.ok);
  check('packed roll matches', parsed.roll === '20240');
  check('packed template id unchanged', parsed.templateId === 'tpl-ADM-S100-v1');
  check('packed question count unchanged', parsed.questionCount === 100);
  check('packed schema unchanged', parsed.schema === 'M00');
});

test('parse: invalid pack roll is rejected (bad-pack-roll)', () => {
  check('roll too long rejected', parseZeduPayload('ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00|r=' + '0'.repeat(13)).ok === false);
  check('roll with pipe char rejected', parseZeduPayload('ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00|r=ab|cd').ok === false);
  check('roll with symbol rejected', parseZeduPayload('ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00|r=ab-cd').ok === false);
  check('roll key prefix required', parseZeduPayload('ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00|20240').ok === false);
});

test('parse: non-numeric roll characters are accepted (register canonicalizes)', () => {
  const parsed = parseZeduPayload('ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00|r=abc123');
  check('alphanumeric roll ok', parsed.ok && parsed.roll === 'abc123');
});

test('buildPresetPackPayload: extends a base payload with the roll key', () => {
  const base = 'ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00';
  const extended = buildPresetPackPayload(base, '20240');
  check('payload ends with r=20240', extended.endsWith('|r=20240'));
  check('payload parses', parseZeduPayload(extended).roll === '20240');
  check('roll key pattern', ROLL_KEY_PATTERN.test('20240'));
});

test('buildPresetPackPayload: rejects invalid roll and non-base payloads', () => {
  const base = 'ZEDU|tpl-ADM-S100-v1|V01|Q100|ABCD|M00';
  let threw = false;
  try {
    buildPresetPackPayload(base, '0'.repeat(13));
  } catch (err) {
    threw = true;
  }
  check('long roll throws', threw);

  threw = false;
  try {
    buildPresetPackPayload(base + '|r=1', '2');
  } catch (err) {
    threw = true;
  }
  check('already-packed payload throws', threw);
});

test('adm renderer: base render (no roll) emits the template-only payload', () => {
  const geo = admSheet.buildAdmGeometry('tpl-ADM-S100-v1');
  const ctx = makeCtx();
  const meta = admRenderer.renderAdmSheet(ctx, geo, { instituteName: 'Zedu', title: 'OMR' });
  check('base qr payload equals template payload', meta.qrPayload === geo.qr_payload);
  check('base payload has no roll', parseZeduPayload(meta.qrPayload).roll === undefined);
});

test('adm renderer: pre-filled pack pre-bubbles the roll and extends the QR payload', () => {
  const roll = '20240';
  const geo = admSheet.buildAdmGeometry('tpl-ADM-S100-v1');
  const ctx = makeCtx();
  const meta = admRenderer.renderAdmSheet(ctx, geo, { instituteName: 'Zedu', title: 'OMR', roll, name: roll });
  const expected = geo.qr_payload + '|r=' + roll;
  check('qr payload carries r= roll', meta.qrPayload === expected);
  check('roll fits the roll grid', roll.length <= geo.roll_number.digit_columns);

  const parsed = parseZeduPayload(meta.qrPayload);
  check('embedded roll round-trips', parsed.roll === roll);
  check('embedded template id matches', parsed.templateId === geo.template_id);
  check('embedded question count matches', parsed.questionCount === geo.config.questionCount);
});

test('adm pack round-trip across every template and short rolls', () => {
  const rolls = ['20240', '00007', '12345', 'abc01'];
  for (const id of ADM_IDS) {
    for (const roll of rolls) {
      if (roll.length > 5) continue;
      const geo = admSheet.buildAdmGeometry(id);
      const ctx = makeCtx();
      const meta = admRenderer.renderAdmSheet(ctx, geo, { roll, name: roll });
      const expected = geo.qr_payload + '|r=' + roll;
      check(`${id} ${roll} pack render`, meta.qrPayload === expected);
      check(`${id} ${roll} roll fits grid`, roll.length <= geo.roll_number.digit_columns);
      const parsed = parseZeduPayload(meta.qrPayload);
      check(`${id} ${roll} round-trip roll`, parsed.ok && parsed.roll === roll);
      check(`${id} ${roll} round-trip template`, parsed.templateId === id);
      check(`${id} ${roll} round-trip schema`, parsed.schema === geo.qr_schema);
    }
  }
});

summary();
