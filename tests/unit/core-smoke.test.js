// Vitest smoke coverage for the pure core modules. The project's main gate is
// `npm test` (self-tests); this file keeps `npm run test:unit` meaningful and
// verifies two pure contracts without a DOM or IndexedDB.
import { describe, it, expect } from 'vitest';
import { canonicalRoll } from '../../src/db/roll.js';
import { roundMarks } from '../../src/utils/helpers.js';
import { getGrade } from '../../src/services/ranking.js';

describe('core smoke', () => {
  it('canonicalises rolls to six digits', () => {
    expect(canonicalRoll('92361')).toBe('092361');
    expect(canonicalRoll(260101)).toBe('260101');
  });

  it('rounds marks without floating-point drift', () => {
    expect(roundMarks(0.1 + 0.2)).toBe(0.3);
  });

  it('resolves a grade from the configured bands', () => {
    const bands = [
      { min: 80, max: 100, label: 'A', pass: true },
      { min: 0, max: 79, label: 'F', pass: false },
    ];
    expect(getGrade(85, bands)).toBe('A');
    expect(getGrade(20, bands)).toBe('F');
  });
});
