// Self-test for backup pre-import validation (integration plan §10.3):
// malformed tables, duplicate keys, and dangling foreign references are
// rejected before any database mutation.
import { test, check, summary } from './_testkit.mjs';
import { validateBackupTables } from '../src/db/backup.js';

test('valid tables pass with no problems', () => {
  const problems = validateBackupTables({
    institutions: [{ id: 'i1', name: 'A' }, { id: 'i2', name: 'B' }],
    teachingAssignments: [{ id: 'a1', institutionId: 'i1' }, { id: 'a2', institutionId: 'i2' }],
  });
  check('no problems', problems.length === 0);
});

test('legacy backup missing new stores is valid', () => {
  const problems = validateBackupTables({
    exams: [{ id: 'e1', name: 'Old' }],
    results: [{ id: 'r1', examId: 'e1' }],
  });
  check('legacy empty new stores fine', problems.length === 0);
});

test('non-array store is rejected', () => {
  const problems = validateBackupTables({ institutions: { not: 'array' } });
  check('one problem', problems.length === 1);
  check('store flagged', problems[0].store === 'institutions');
});

test('duplicate ids are rejected', () => {
  const problems = validateBackupTables({
    institutions: [{ id: 'i1' }, { id: 'i1' }],
  });
  check('duplicate detected', problems.some((p) => p.problem === 'duplicate key'));
});

test('row missing key is rejected', () => {
  const problems = validateBackupTables({ institutions: [{ name: 'no id' }] });
  check('missing key detected', problems.some((p) => /missing key/.test(p.problem)));
});

test('dangling assignment institution reference is rejected', () => {
  const problems = validateBackupTables({
    institutions: [{ id: 'i1' }],
    teachingAssignments: [{ id: 'a1', institutionId: 'missing-inst' }],
  });
  check('dangling ref detected', problems.some((p) => /dangling reference/.test(p.problem)));
  check('ref names the field', problems.some((p) => /institutionId/.test(p.problem)));
});

test('dangling references may be allowed explicitly', () => {
  const problems = validateBackupTables(
    { institutions: [], teachingAssignments: [{ id: 'a1', institutionId: 'x' }] },
    { allowDangling: true },
  );
  check('no dangling problem when allowed', !problems.some((p) => /dangling/.test(p.problem)));
});

test('valid reference resolves and passes', () => {
  const problems = validateBackupTables({
    institutions: [{ id: 'i1' }],
    teachingAssignments: [{ id: 'a1', institutionId: 'i1' }],
  });
  check('no problems', problems.length === 0);
});

test('custom key path is honoured', () => {
  const problems = validateBackupTables(
    { examTypes: [{ code: 1 }, { code: 1 }] },
    { keyPaths: { examTypes: 'code' } },
  );
  check('duplicate code detected via keyPath', problems.some((p) => p.problem === 'duplicate key'));
});

test('null/undefined tables rejected', () => {
  check('null rejected', validateBackupTables(null).length === 1);
  check('undefined rejected', validateBackupTables(undefined).length === 1);
});

summary();
