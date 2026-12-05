// P2.1 - Standard sheet presets self-test.
// Preset definitions EVB-S25 to EVB-S200, template IDs, numeric block
// capacity, two-up enablement, and preset fit verification.

import { test, check, summary } from './_testkit.mjs';
import standardSheets, {
  getPresetIds,
  getPresetById,
  getAllPresets,
  verifyPresetFit,
  countTotalNumericBlocks,
} from '../src/services/standard-sheets.js';

test('preset definitions: 8 presets from S25 to S200', () => {
  const ids = getPresetIds();
  check('count', ids.length === 8);
});

test('preset definitions: ascending numeric order', () => {
  const ids = getPresetIds();
  const expected = 'EVB-S25,EVB-S50,EVB-S75,EVB-S100,EVB-S125,EVB-S150,EVB-S175,EVB-S200';
  check('order', ids.join(',') === expected);
});

test('preset definitions: template IDs match pattern', () => {
  const ids = getPresetIds();
  ids.forEach((id) => {
    const preset = getPresetById(id);
    check(`${id} templateId pattern`, /^tpl-EVB-S\d+-v1$/.test(preset.templateId));
  });
});

test('preset definitions: question counts match preset ID', () => {
  const ids = getPresetIds();
  ids.forEach((id) => {
    const num = parseInt(id.replace('EVB-S', ''), 10);
    const preset = getPresetById(id);
    check(`${id} questionCount`, preset.questionCount === num);
  });
});

test('layout: all presets A4 at 300 dpi with 10 columns', () => {
  const ids = getPresetIds();
  ids.forEach((id) => {
    const preset = getPresetById(id);
    check(`${id}.paper`, preset.layout.paper === 'A4');
    check(`${id}.dpi`, preset.layout.dpi === 300);
    check(`${id}.columns`, preset.layout.columns === 10);
    check(`${id}.version`, preset.layout.version === 'v1');
  });
});

test('layout: row counts per preset', () => {
  const expected = {
    'EVB-S25': 3,
    'EVB-S50': 5,
    'EVB-S75': 8,
    'EVB-S100': 10,
    'EVB-S125': 13,
    'EVB-S150': 15,
    'EVB-S175': 18,
    'EVB-S200': 20,
  };
  Object.entries(expected).forEach(([id, expRows]) => {
    const preset = getPresetById(id);
    check(`${id} rows`, preset.layout.rows === expRows);
  });
});

test('numeric config: all presets have default numeric config', () => {
  const ids = getPresetIds();
  ids.forEach((id) => {
    const preset = getPresetById(id);
    check(`${id}.digits`, preset.numeric.digits === 5);
    check(`${id}.hasSign`, preset.numeric.hasSign === false);
    check(`${id}.hasDecimal`, preset.numeric.hasDecimal === false);
    check(`${id}.blockCount>0`, preset.numeric.blockCount > 0);
  });
});

test('numeric config: block counts reported per preset', () => {
  const counts = countTotalNumericBlocks();
  Object.entries(counts).forEach(([id, count]) => {
    check(`${id} blockCount>0`, count > 0);
    check(`${id} blockCount is integer`, Number.isInteger(count));
  });
});

test('print: all presets support 1-up', () => {
  const ids = getPresetIds();
  ids.forEach((id) => {
    const preset = getPresetById(id);
    check(`${id}.1up.enabled`, preset.print['1-up'].enabled === true);
    check(`${id}.1up.copies`, preset.print['1-up'].copiesPerPage === 1);
  });
});

test('print: small presets (<=100) enable 2-up', () => {
  ['EVB-S25', 'EVB-S50', 'EVB-S75', 'EVB-S100'].forEach((id) => {
    const preset = getPresetById(id);
    check(`${id}.2up.enabled`, preset.print['2-up'].enabled === true);
    check(`${id}.2up.copies`, preset.print['2-up'].copiesPerPage === 2);
  });
});

test('print: large presets (>100) disable 2-up', () => {
  ['EVB-S125', 'EVB-S150', 'EVB-S175', 'EVB-S200'].forEach((id) => {
    const preset = getPresetById(id);
    check(`${id}.2up.disabled`, preset.print['2-up'].enabled === false);
  });
});

test('preset fit: all presets pass the fit check', () => {
  const ids = getPresetIds();
  ids.forEach((id) => {
    const result = verifyPresetFit(id);
    check(`${id} valid`, result.valid === true);
    check(`${id} fits`, result.fits === true);
    const expectedQ = parseInt(id.replace('EVB-S', ''), 10);
    check(`${id} questionCount`, result.questionCount === expectedQ);
  });
});

test('preset fit: unknown preset returns null', () => {
  check('getPresetById null', getPresetById('EVB-S999') === null);
});

test('preset fit: unknown preset returns error', () => {
  const result = verifyPresetFit('EVB-S999');
  check('valid false', result.valid === false);
  check('error message', result.error === 'Preset not found');
});

test('getAllPresets: returns copy of all presets', () => {
  const all = getAllPresets();
  check('count', Object.keys(all).length === 8);
  // Mutation doesn't affect internal state
  delete all['EVB-S25'];
  const ids = getPresetIds();
  check('internal unaffected', ids.includes('EVB-S25'));
});

test('template immutability (D-026): IDs contain version suffix', () => {
  const ids = getPresetIds();
  ids.forEach((id) => {
    const preset = getPresetById(id);
    check(`${id} has version`, /-v\d+$/.test(preset.templateId));
  });
});

test('template immutability (D-026): all template IDs unique', () => {
  const ids = getPresetIds();
  const templates = new Set(ids.map((id) => getPresetById(id).templateId));
  check('unique count', templates.size === 8);
});

summary();
