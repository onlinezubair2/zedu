// B3.7 production-versus-simulation evidence classification self-test.
// All fixtures are isolated synthetic unit fixtures. No real corpus is used.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, check, summary } from './_testkit.mjs';
import {
  EVIDENCE_CLASS_PHYSICAL, EVIDENCE_CLASS_SYNTHETIC, parseCsv, validateCorpus,
} from './corpus/corpus-manifest.mjs';
import {
  CORPUS_DIR, REPO_ROOT, SIM_ROOT, assertRealGovernanceBlocked,
  assertRealGovernanceUnchanged, generateSyntheticCorpus, runSimulation,
  snapshotRealGovernance,
} from './corpus/synthetic-governance/simulation.mjs';

function withTemp(prefix, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function generate(dir, evidenceClass = EVIDENCE_CLASS_SYNTHETIC, mutateRows = null, extra = {}) {
  return generateSyntheticCorpus(dir, { evidenceClass, mutateRows, ...extra });
}

function csv(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function removeColumn(dir, column) {
  const manifestPath = path.join(dir, 'manifest.csv');
  const rows = parseCsv(fs.readFileSync(manifestPath, 'utf8'));
  const header = rows.shift();
  const index = header.indexOf(column);
  if (index < 0) throw new Error(`Column ${column} not found`);
  const nextHeader = header.filter((_, i) => i !== index);
  const nextRows = rows.map((row) => row.filter((_, i) => i !== index));
  const lines = [nextHeader.join(',')];
  for (const row of nextRows) lines.push(row.map((value) => csv(value)).join(','));
  fs.writeFileSync(manifestPath, `${lines.join('\r\n')}\r\n`, 'utf8');
}

function codes(result) {
  return result.errors.map((item) => item.code);
}

function ensureCanonical() {
  const manifestPath = path.join(CORPUS_DIR, 'manifest.csv');
  const hasCurrentHeader = fs.existsSync(manifestPath)
    && (fs.readFileSync(manifestPath, 'utf8').split(/\r?\n/)[0] ?? '').includes('evidenceClass');
  if (!hasCurrentHeader) generateSyntheticCorpus();
}
ensureCanonical();

test('canonical synthetic corpus inside the repository is rejected by the production gate', () => {
  const result = validateCorpus({ corpusDir: CORPUS_DIR, repoRoot: REPO_ROOT });
  check('inside-repository synthetic corpus fails', result.ok === false);
  check('inside-repository failure is a containment error', codes(result).includes('CORPUS_DIR_INSIDE_REPO'));
});

test('byte-for-byte external synthetic copy is rejected by the production gate', () => withTemp('zedu-b3-7-copy-', (dir) => {
  const dest = path.join(dir, 'copied-synthetic-corpus');
  fs.cpSync(CORPUS_DIR, dest, { recursive: true });
  const result = validateCorpus({ corpusDir: dest, repoRoot: REPO_ROOT });
  check('external synthetic copy fails', result.ok === false);
  check('external synthetic copy is rejected by classification', codes(result).includes('CORPUS_EVIDENCE_CLASS_SYNTHETIC'));
}));

test('renamed synthetic corpus directory is rejected by the production gate', () => withTemp('zedu-b3-7-renamed-', (dir) => {
  const dest = path.join(dir, 'looks-like-physical-validation');
  generate(dest);
  const result = validateCorpus({ corpusDir: dest, repoRoot: REPO_ROOT });
  check('renamed synthetic corpus fails', result.ok === false);
  check('renamed synthetic corpus is rejected by classification', codes(result).includes('CORPUS_EVIDENCE_CLASS_SYNTHETIC'));
}));

test('missing evidence-classification column is rejected', () => withTemp('zedu-b3-7-missing-column-', (dir) => {
  generate(dir);
  removeColumn(dir, 'evidenceClass');
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('missing classification column fails', result.ok === false);
  check('missing classification column is reported distinctly', codes(result).includes('CORPUS_EVIDENCE_CLASS_MISSING'));
}));

test('blank evidence-classification values are rejected', () => withTemp('zedu-b3-7-missing-values-', (dir) => {
  generate(dir, EVIDENCE_CLASS_SYNTHETIC, (rows) => {
    for (const row of rows) row.evidenceClass = '';
    return rows;
  });
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('blank classification values fail', result.ok === false);
  check('blank classification values report missing classification', codes(result).includes('CORPUS_EVIDENCE_CLASS_MISSING'));
}));

test('malformed evidence-classification values are rejected', () => withTemp('zedu-b3-7-malformed-', (dir) => {
  generate(dir, EVIDENCE_CLASS_SYNTHETIC, (rows) => {
    for (const row of rows) row.evidenceClass = 'synthetic';
    return rows;
  });
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('malformed classification fails', result.ok === false);
  check('malformed classification is reported distinctly', codes(result).includes('CORPUS_EVIDENCE_CLASS_INVALID'));
}));

test('physical-validation classification is accepted only when the rest of the contract passes', () => withTemp('zedu-b3-7-physical-', (dir) => {
  generate(dir, EVIDENCE_CLASS_PHYSICAL, null, { imageSize: 512, syntheticMarker: false });
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('physical-classified isolated fixture passes', result.ok === true);
  check('physical fixture counts forty core', result.stats.core === 40);
  check('physical fixture counts ten photocopies', result.stats.degradedPhotocopy === 10);
  check('physical fixture counts ten tilted', result.stats.degradedTilted === 10);
}));

test('synthetic runner accepts synthetic classification', () => withTemp('zedu-b3-7-synthetic-accept-', (dir) => {
  generate(dir, EVIDENCE_CLASS_SYNTHETIC);
  const result = validateCorpus({
    corpusDir: dir,
    repoRoot: REPO_ROOT,
    expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
  });
  check('synthetic runner accepts synthetic corpus', result.ok === true);
  check('synthetic runner reports synthetic evidence class', result.stats.evidenceClass === EVIDENCE_CLASS_SYNTHETIC);
}));

test('synthetic runner rejects physical-validation classification', () => withTemp('zedu-b3-7-synthetic-reject-', (dir) => {
  generate(dir, EVIDENCE_CLASS_PHYSICAL, null, { imageSize: 512, syntheticMarker: false });
  const result = validateCorpus({
    corpusDir: dir,
    repoRoot: REPO_ROOT,
    expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC,
  });
  check('synthetic runner rejects physical classification', result.ok === false);
  check('synthetic runner reports physical classification distinctly', codes(result).includes('CORPUS_EVIDENCE_CLASS_PHYSICAL'));
}));

test('production gate rejects synthetic governance records as physical approval evidence', () => withTemp('zedu-b3-7-governance-', (dir) => {
  generate(dir, EVIDENCE_CLASS_SYNTHETIC);
  for (const entry of fs.readdirSync(SIM_ROOT)) {
    if (entry.startsWith('SIM_') && entry.endsWith('.md')) {
      fs.copyFileSync(path.join(SIM_ROOT, entry), path.join(dir, entry));
    }
  }
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('synthetic governance records do not make the corpus physical', result.ok === false);
  check('synthetic governance records leave classification rejection in force', codes(result).includes('CORPUS_EVIDENCE_CLASS_SYNTHETIC'));
}));

test('governance records without a manifest are not evidence', () => withTemp('zedu-b3-7-manifestless-', (dir) => {
  fs.copyFileSync(
    path.join(SIM_ROOT, 'SIM_12_FINAL_RELEASE_APPROVAL.md'),
    path.join(dir, 'SIM_12_FINAL_RELEASE_APPROVAL.md'),
  );
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('manifestless governance directory fails', result.ok === false);
  check('manifestless governance directory reports missing manifest', codes(result).includes('MANIFEST_MISSING'));
}));

test('simulation preserves real OD states and release status', () => {
  const before = snapshotRealGovernance();
  const result = runSimulation();
  check('simulation positive scenario is approved only for simulation', result.complete.ok === true && result.complete.release.includes('SYNTHETIC TEST ONLY'));
  check('simulation missing-ethics scenario is blocked', result.missingEthics.ok === false);
  check('simulation expired scenario is blocked', result.expired.ok === false);
  check('simulation external-evidence scenario is blocked', result.external.ok === false);
  check('production gate rejects external synthetic copy in full run', result.gate.productionExternal.ok === false && result.gate.productionExternal.errors.some((item) => item.code === 'CORPUS_EVIDENCE_CLASS_SYNTHETIC'));
  check('synthetic runner accepts its external synthetic copy', result.gate.syntheticExternal.ok === true);
  check('real governance remains blocked after simulation', result.realAfter.ok === true);
  check('real governance files remain unchanged', result.unchanged === true);
  check('real OD register remains OPEN', assertRealGovernanceBlocked().openCount === 13);
  check('real release checklist remains blocked', assertRealGovernanceBlocked().blocked === true);
  check('real governance is unchanged from the snapshot', assertRealGovernanceUnchanged(before) === true);
  check('real release is never changed by simulation', result.finalRealRelease === 'COLLECTION RELEASE: BLOCKED');
});

summary();
