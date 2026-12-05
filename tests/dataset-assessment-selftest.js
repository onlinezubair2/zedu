// Self-test for the Phase 5 dataset assessment logic. Builds tiny synthetic
// datasets and a temp file so assess-education-dataset.mjs runs deterministically
// and its recommendation heuristic is exercised for each branch.
import { test, check, summary, summaryAsync } from './_testkit.mjs';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.resolve(here, '..', 'scripts', 'assess-education-dataset.mjs');
const dir = mkdtempSync(path.join(tmpdir(), 'zedu-assess-'));

function run(dataset) {
  const file = path.join(dir, `ds-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(file, JSON.stringify(dataset), 'utf8');
  const out = execFileSync(process.execPath, [script, file], { encoding: 'utf8' });
  const recommendation = out.match(/RECOMMENDATION:\s+(\w+)/)?.[1];
  const json = out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1);
  return { recommendation, report: JSON.parse(json), out };
}

function baseDataset(overrides = {}) {
  // Use a subject name that exists in the app's Pharm.D. catalogue so the
  // relevance gate can pass in the "should import" branch.
  const subject = { name: 'Human Anatomy I' };
  const countries = [{ id: 'pakistan', name: 'Pakistan', children: [
    { id: 'pk.class9', name: 'Class 9', children: [
      { id: 'pk.class9.anat', name: 'Human Anatomy I', type: 'subject', subjectRef: 'human-anatomy-i' },
    ] },
  ] }];
  return {
    schemaVersion: '3.0.0',
    datasetId: 'test',
    release: { version: '3.0.0', generatedOn: '2026-12-01', primaryScope: ['Pakistan'] },
    coverage: { countries: ['PK'] },
    registries: {
      boards: [{ id: 'board.pk.x', name: 'Board X', countryCode: 'PK', sourceIds: ['src-1'] }],
      sources: [{ id: 'src-1' }],
      subjects: { 'human-anatomy-i': subject },
    },
    taxonomy: { countries },
    searchIndex: {
      records: [
        { id: 'pakistan', name: 'Pakistan', type: 'country' },
        { id: 'pk.class9.anat', name: 'Human Anatomy I', type: 'subject', subjectRef: 'human-anatomy-i' },
      ],
      gradeAliases: [],
      boardAliases: [],
    },
    ...overrides,
  };
}

test('assessment script exists and runs on a synthetic dataset', async () => {
  const { recommendation, report } = run(baseDataset());
  check('script produced a recommendation', typeof recommendation === 'string');
  check('report has structure counts', typeof report.structure.boards === 'number');
});

test('clean, relevant, licensed dataset -> IMPORT_CANDIDATE', async () => {
  const ds = baseDataset();
  ds.licence = { licence: 'MIT License' };
  const { recommendation } = run(ds);
  check('imports when clean+relevant+licensed', recommendation === 'IMPORT_CANDIDATE');
});

test('missing licence -> DO_NOT_IMPORT', async () => {
  const { recommendation } = run(baseDataset());
  check('no licence blocks import', recommendation === 'DO_NOT_IMPORT');
});

test('duplicate board id -> DO_NOT_IMPORT', async () => {
  const ds = baseDataset();
  ds.licence = { licence: 'MIT License' };
  ds.registries.boards.push({ ...ds.registries.boards[0] });
  const { recommendation, report } = run(ds);
  check('duplicate detected', report.integrity.duplicateBoardIds === 1);
  check('blocked', recommendation === 'DO_NOT_IMPORT');
});

test('unresolved subjectRef -> DO_NOT_IMPORT', async () => {
  const ds = baseDataset();
  ds.licence = { licence: 'MIT License' };
  ds.searchIndex.records.push({ id: 'x', name: 'Ghost', type: 'subject', subjectRef: 'ghost-subject' });
  const { recommendation, report } = run(ds);
  check('unresolved detected', report.integrity.unresolvedSubjectRefs === 1);
  check('blocked', recommendation === 'DO_NOT_IMPORT');
});

test('irrelevant scope (no subject overlap with app) -> DO_NOT_IMPORT', async () => {
  const ds = baseDataset();
  ds.licence = { licence: 'MIT License' };
  // Replace the overlapping subject with one absent from the Pharm.D. catalogue.
  ds.registries.subjects = { 'quantum-foo': { name: 'Quantum Foo' } };
  ds.searchIndex.records = [
    { id: 'pakistan', name: 'Pakistan', type: 'country' },
    { id: 'q', name: 'Quantum Foo', type: 'subject', subjectRef: 'quantum-foo' },
  ];
  const { recommendation, report } = run(ds);
  check('zero overlap reported', report.relevance.subjectNameOverlap === 0);
  check('blocked on relevance', recommendation === 'DO_NOT_IMPORT');
});

await summaryAsync();
