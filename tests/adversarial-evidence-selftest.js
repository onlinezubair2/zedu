// B3.8 adversarial evidence-integrity self-test.
// All fixtures are synthetic unit fixtures. No real corpus is used.
import crypto from 'node:crypto';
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
import { SIM_NOTICE } from './corpus/synthetic-governance/od-data.mjs';

const REGISTRY_PATH = path.join(SIM_ROOT, 'synthetic-fingerprints.json');

function withTemp(prefix, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function csv(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function readManifest(dir) {
  const parsed = parseCsv(fs.readFileSync(path.join(dir, 'manifest.csv'), 'utf8'));
  const header = parsed.shift();
  const rows = parsed
    .filter((row) => row.length > 1 || (row[0] ?? '').trim() !== '')
    .map((row) => Object.fromEntries(header.map((column, index) => [column, row[index] ?? ''])));
  return { header, rows };
}

function writeManifest(dir, manifest) {
  const lines = [manifest.header.join(',')];
  for (const row of manifest.rows) lines.push(manifest.header.map((column) => csv(row[column])).join(','));
  fs.writeFileSync(path.join(dir, 'manifest.csv'), `${lines.join('\r\n')}\r\n`, 'utf8');
}

function mutateClass(dir, evidenceClass) {
  const manifest = readManifest(dir);
  for (const row of manifest.rows) row.evidenceClass = evidenceClass;
  writeManifest(dir, manifest);
  return manifest;
}

function codes(result) {
  return result.errors.map((item) => item.code);
}

function containsAny(result, expected) {
  return expected.some((code) => codes(result).includes(code));
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function makeCanonicalTemp(dir) {
  generateSyntheticCorpus(dir);
}

function makePhysicalUnitFixture(dir) {
  generateSyntheticCorpus(dir, {
    evidenceClass: EVIDENCE_CLASS_PHYSICAL,
    imageSize: 512,
    syntheticMarker: false,
  });
}

function ensureCanonical() {
  const manifestPath = path.join(CORPUS_DIR, 'manifest.csv');
  const hasCurrentHeader = fs.existsSync(manifestPath)
    && (fs.readFileSync(manifestPath, 'utf8').split(/\r?\n/)[0] ?? '').includes('evidenceClass');
  if (!hasCurrentHeader) generateSyntheticCorpus();
}
ensureCanonical();

test('synthetic fingerprint registry covers all canonical fixtures', () => {
  const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  const manifest = readManifest(CORPUS_DIR);
  check('registry declares the synthetic notice', registry.notice === SIM_NOTICE);
  check('registry contains sixty fingerprints', registry.count === 60 && registry.hashes.length === 60);
  check('every manifest hash is in the registry', manifest.rows.every((row) => registry.hashes.includes(row.sha256)));
});

test('changing only evidenceClass to physical is rejected', () => withTemp('zedu-b3-8-class-', (dir) => {
  makeCanonicalTemp(dir);
  mutateClass(dir, EVIDENCE_CLASS_PHYSICAL);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('relabelled synthetic corpus fails', result.ok === false);
  check('known fixture fingerprint is detected', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
  check('synthetic image marker is detected', codes(result).includes('CORPUS_SYNTHETIC_MARKER'));
}));

test('changing classification and renaming the dataset directory is rejected', () => withTemp('zedu-b3-8-rename-dir-', (dir) => {
  const renamed = path.join(dir, 'looks-physical');
  makeCanonicalTemp(renamed);
  mutateClass(renamed, EVIDENCE_CLASS_PHYSICAL);
  const result = validateCorpus({ corpusDir: renamed, repoRoot: REPO_ROOT });
  check('renamed relabelled corpus fails', result.ok === false);
  check('renamed corpus still matches synthetic fingerprints', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
}));

test('external copy with classification changed is rejected', () => withTemp('zedu-b3-8-copy-', (dir) => {
  const source = path.join(dir, 'source');
  const copied = path.join(dir, 'copied');
  makeCanonicalTemp(source);
  fs.cpSync(source, copied, { recursive: true });
  mutateClass(copied, EVIDENCE_CLASS_PHYSICAL);
  const result = validateCorpus({ corpusDir: copied, repoRoot: REPO_ROOT });
  check('external relabelled copy fails', result.ok === false);
  check('external relabelled copy matches synthetic fingerprint', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
}));

test('removing synthetic participant and metadata labels is rejected', () => withTemp('zedu-b3-8-labels-', (dir) => {
  makeCanonicalTemp(dir);
  const manifest = mutateClass(dir, EVIDENCE_CLASS_PHYSICAL);
  for (const row of manifest.rows) {
    row.studentId = row.studentId.replace(/^SYN-/, 'P');
    row.phone = row.phone.replace(/^SYN-/, 'DEVICE-');
    row.printer = row.printer.replace(/^SYN-/, 'PRINTER-');
    row.paper = row.paper.replace(/^SYN-/, 'PAPER-');
  }
  writeManifest(dir, manifest);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('relabelled identifiers do not hide synthetic images', result.ok === false);
  check('image fingerprint survives identifier changes', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
}));

test('renaming PNG files and updating manifest paths is rejected', () => withTemp('zedu-b3-8-rename-files-', (dir) => {
  makeCanonicalTemp(dir);
  const manifest = mutateClass(dir, EVIDENCE_CLASS_PHYSICAL);
  let index = 0;
  for (const row of manifest.rows) {
    const next = `IMAGE-${String(index).padStart(3, '0')}.png`;
    fs.renameSync(path.join(dir, row.file), path.join(dir, next));
    row.file = next;
    index += 1;
  }
  writeManifest(dir, manifest);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('renamed synthetic images fail', result.ok === false);
  check('renamed images match synthetic fingerprints', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
}));

test('modifying manifest metadata while preserving images is rejected', () => withTemp('zedu-b3-8-metadata-', (dir) => {
  makeCanonicalTemp(dir);
  const manifest = mutateClass(dir, EVIDENCE_CLASS_PHYSICAL);
  for (const row of manifest.rows) {
    row.lighting = 'PHY-LIGHT';
    row.instrument = 'PHY-INSTRUMENT';
    row.printer = 'PHY-PRINTER';
    row.paper = 'PHY-PAPER';
  }
  writeManifest(dir, manifest);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('manifest metadata changes do not hide synthetic images', result.ok === false);
  check('unchanged image bytes match synthetic fingerprints', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
}));

test('altering image bytes while retaining synthetic markers is rejected', () => withTemp('zedu-b3-8-image-bytes-', (dir) => {
  makeCanonicalTemp(dir);
  const manifest = mutateClass(dir, EVIDENCE_CLASS_PHYSICAL);
  const first = manifest.rows[0];
  const buffer = Buffer.concat([fs.readFileSync(path.join(dir, first.file)), Buffer.from('altered')]);
  fs.writeFileSync(path.join(dir, first.file), buffer);
  first.sha256 = sha256(buffer);
  writeManifest(dir, manifest);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('altered synthetic image fails', result.ok === false);
  check('synthetic marker is still detected after byte changes', codes(result).includes('CORPUS_SYNTHETIC_MARKER'));
  check('small synthetic image is also rejected by dimensions', codes(result).includes('CORPUS_IMAGE_TOO_SMALL'));
}));

test('relabelled small synthetic image with markers stripped is rejected by dimensions', () => withTemp('zedu-b3-8-small-stripped-', (dir) => {
  generateSyntheticCorpus(dir, {
    evidenceClass: EVIDENCE_CLASS_PHYSICAL,
    imageSize: 64,
    syntheticMarker: false,
  });
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('small relabelled image fails', result.ok === false);
  check('small relabelled image is rejected by the physical dimension floor', codes(result).includes('CORPUS_IMAGE_TOO_SMALL'));
}));

test('fully re-encoded and upscaled synthetic image is a documented automated limitation', () => withTemp('zedu-b3-8-upscaled-', (dir) => {
  generateSyntheticCorpus(dir, {
    evidenceClass: EVIDENCE_CLASS_PHYSICAL,
    imageSize: 512,
    syntheticMarker: false,
  });
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('fully re-encoded upscaled synthetic image has no automated synthetic marker', result.ok === true);
  console.log('LIMITATION: a fully upscaled synthetic image with markers stripped and a new hash is not distinguishable by the automated gate; human provenance verification is required.');
}));

test('physical-validation unit fixture is accepted only when the rest of the contract passes', () => withTemp('zedu-b3-8-physical-', (dir) => {
  makePhysicalUnitFixture(dir);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('isolated physical unit fixture passes', result.ok === true);
  check('physical fixture counts forty core', result.stats.core === 40);
  check('physical fixture counts ten photocopies', result.stats.degradedPhotocopy === 10);
  check('physical fixture counts ten tilted', result.stats.degradedTilted === 10);
}));

test('synthetic governance records cannot act as physical approval evidence', () => withTemp('zedu-b3-8-governance-', (dir) => {
  makePhysicalUnitFixture(dir);
  fs.copyFileSync(
    path.join(SIM_ROOT, 'SIM_12_FINAL_RELEASE_APPROVAL.md'),
    path.join(dir, 'SIM_12_FINAL_RELEASE_APPROVAL.md'),
  );
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('physical fixture with synthetic governance record fails', result.ok === false);
  check('synthetic governance record is detected in the corpus', codes(result).includes('CORPUS_SYNTHETIC_GOVERNANCE_RECORD'));
}));

test('synthetic images combined with a new physical manifest are rejected', () => withTemp('zedu-b3-8-new-manifest-', (dir) => {
  makeCanonicalTemp(dir);
  const manifest = readManifest(dir);
  for (const row of manifest.rows) {
    row.evidenceClass = EVIDENCE_CLASS_PHYSICAL;
    row.studentId = row.studentId.replace(/^SYN-/, 'P');
    row.phone = 'PHONE-X';
    row.printer = 'PRINTER-X';
    row.paper = 'PAPER-X';
  }
  writeManifest(dir, manifest);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('new physical manifest over synthetic images fails', result.ok === false);
  check('new manifest still matches synthetic images', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
}));

test('mixed synthetic and physical-classified records are rejected', () => withTemp('zedu-b3-8-mixed-', (dir) => {
  makePhysicalUnitFixture(dir);
  const manifest = readManifest(dir);
  manifest.rows[0].evidenceClass = EVIDENCE_CLASS_SYNTHETIC;
  writeManifest(dir, manifest);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('mixed evidence classes fail', result.ok === false);
  check('mixed evidence class is reported', codes(result).includes('CORPUS_EVIDENCE_CLASS_MIXED'));
  check('synthetic row is rejected', codes(result).includes('CORPUS_EVIDENCE_CLASS_SYNTHETIC'));
}));

test('mixed synthetic images in a physical dataset are rejected', () => withTemp('zedu-b3-8-mixed-images-', (dir) => {
  makePhysicalUnitFixture(dir);
  const syntheticSource = path.join(dir, 'synthetic-source');
  makeCanonicalTemp(syntheticSource);
  const syntheticManifest = readManifest(syntheticSource);
  const firstSynthetic = syntheticManifest.rows[0];
  const target = path.join(dir, manifestTargetName(dir));
  fs.copyFileSync(path.join(syntheticSource, firstSynthetic.file), target);
  const manifest = readManifest(dir);
  manifest.rows[0].file = path.basename(target);
  manifest.rows[0].sha256 = firstSynthetic.sha256;
  writeManifest(dir, manifest);
  const result = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('physical dataset with one synthetic image fails', result.ok === false);
  check('mixed synthetic image is detected', codes(result).includes('CORPUS_SYNTHETIC_FIXTURE'));
}));

function manifestTargetName(dir) {
  const manifest = readManifest(dir);
  return `mixed-${manifest.rows[0].file}`;
}

test('synthetic approvals do not change actual OD states or collection release', () => {
  const before = snapshotRealGovernance();
  const result = runSimulation();
  check('simulated positive scenario is simulation-only', result.complete.ok === true && result.complete.release.includes('SYNTHETIC TEST ONLY'));
  check('simulated missing-ethics scenario is blocked', result.missingEthics.ok === false);
  check('simulated expired scenario is blocked', result.expired.ok === false);
  check('real OD register remains OPEN', assertRealGovernanceBlocked().openCount === 13);
  check('real release checklist remains blocked', assertRealGovernanceBlocked().blocked === true);
  check('real governance files are unchanged', assertRealGovernanceUnchanged(before) === true);
  check('real release remains blocked', result.finalRealRelease === 'COLLECTION RELEASE: BLOCKED');
});

summary();
