// Self-test for records DB frozen-template seeding (regression: buildFrozenTemplates
// must handle getAllPresets() returning an object and map the real preset shape).
import { test, check, summary } from './_testkit.mjs';
import { buildFrozenTemplates, ENROLMENT_STATUSES } from '../src/db/evalbee-records.js';
import { getAllPresets } from '../src/services/standard-sheets.js';

test('buildFrozenTemplates returns one row per preset', () => {
  const templates = buildFrozenTemplates();
  const presetCount = Object.keys(getAllPresets()).length;
  check('count matches presets', templates.length === presetCount);
  check('non-empty', templates.length > 0);
});

test('every frozen template has required fields', () => {
  for (const t of buildFrozenTemplates()) {
    check(`${t.id} has id`, typeof t.id === 'string' && t.id.length > 0);
    check(`${t.id} has questionsPerSheet > 0`, typeof t.questionsPerSheet === 'number' && t.questionsPerSheet > 0);
    check(`${t.id} is frozen`, t.frozen === true);
    check(`${t.id} supportsTwoUp boolean`, typeof t.supportsTwoUp === 'boolean');
  }
});

test('enrolment statuses are stable', () => {
  check('has enrolled', ENROLMENT_STATUSES.includes('enrolled'));
  check('has dropped', ENROLMENT_STATUSES.includes('dropped'));
});

summary();
