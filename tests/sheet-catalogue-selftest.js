// Self-test for the blank-sheet catalogue (sheet-catalogue.js).
// Verifies only the ADM family is offered (the legacy EVB "Set number A-D"
// family is retired, D-074) and that every entry carries specs; no DOM/DB.
import { test, check, summary } from './_testkit.mjs';
import { buildSheetCatalogue } from '../src/services/sheet-catalogue.js';
import { ADM_TEMPLATES } from '../src/services/adm-sheet.js';
import { listTemplates, getTemplate } from '../src/services/sheet-templates.js';

const catalogue = buildSheetCatalogue();
const byKey = new Map(catalogue.map((e) => [e.key, e]));

test('catalogue lists every ADM template exactly once', () => {
  const expected = Object.keys(ADM_TEMPLATES).length;
  check('entry count matches ADM templates', catalogue.length === expected);
  const keys = catalogue.map((e) => e.key);
  check('keys are unique', new Set(keys).size === keys.length);
});

test('catalogue excludes the retired EVB family', () => {
  check('no EVB entries', catalogue.every((e) => e.family === 'ADM'));
  check('no tpl-EVB entries', catalogue.every((e) => !e.templateId.startsWith('tpl-EVB')));
  check('no A-D set range', catalogue.every((e) => e.specs.setNumberRange !== 'A–D'));
});

test('ADM entries carry the Addmen-specific specs', () => {
  for (const [id, cfg] of Object.entries(ADM_TEMPLATES)) {
    const entry = byKey.get(id);
    check(`${id} present`, Boolean(entry));
    if (!entry) continue;
    check(`${id} family ADM`, entry.family === 'ADM');
    check(`${id} question count`, entry.questionCount === cfg.questionCount);
    check(`${id} roll digits`, entry.specs.rollDigits === cfg.rollNumberDigits);
    check(`${id} answer columns`, entry.specs.answerColumns === cfg.answerColumnCount);
    check(`${id} option count`, entry.specs.optionCount === cfg.optionCount);
    check(`${id} set number range`, entry.specs.setNumberRange === '01–99');
  }
});

test('every entry is downloadable (A4, QR, non-empty name/file)', () => {
  for (const entry of catalogue) {
    check(`${entry.key} A4`, entry.specs.paper === 'A4');
    check(`${entry.key} qr enabled`, entry.specs.qr === true);
    check(`${entry.key} has display name`, typeof entry.displayName === 'string' && entry.displayName.length > 0);
    check(`${entry.key} has file name`, typeof entry.fileName === 'string' && entry.fileName.length > 0);
  }
});

test('selectable templates match the catalogue (ADM only)', () => {
  const selectable = listTemplates();
  check('listTemplates has entries', selectable.length > 0);
  check('listTemplates is ADM-only', selectable.every((e) => e.family === 'ADM'));
  check('listTemplates matches catalogue keys',
    selectable.length === catalogue.length
    && selectable.every((e) => byKey.has(e.key)));
});

test('retired EVB templates stay resolvable for legacy renders', () => {
  const legacy = getTemplate('tpl-EVB-S50-v1');
  check('legacy EVB resolves', Boolean(legacy));
  if (legacy) check('legacy EVB family', legacy.family === 'EVB');
  check('ADM resolves', Boolean(getTemplate('tpl-ADM-S50-v1')));
});

summary();
