// B3.9 human provenance verification and physical-acceptance boundary self-test.
// All governance/provenance fixtures are synthetic and clearly labelled.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test, check, summary } from './_testkit.mjs';
import {
  EVIDENCE_CLASS_PHYSICAL, EVIDENCE_CLASS_SYNTHETIC, MIN_PHYSICAL_IMAGE_DIMENSION,
  parseCsv, validateCorpus,
} from './corpus/corpus-manifest.mjs';
import {
  STATES, datasetFingerprint, datasetFromValidation, evaluateInstitutionalGate,
  evaluatePhysicalValidation, evaluateTechnicalPreflight, readRealInstitutionalGate,
  validateProvenanceReview, INSTITUTIONAL_RELEASE_APPROVED, REAL_RELEASE_BLOCKED,
} from './corpus/human-provenance.mjs';
import {
  CORPUS_DIR, REPO_ROOT, SIM_ROOT, assertRealGovernanceBlocked,
  assertRealGovernanceUnchanged, generateSyntheticCorpus, runSimulation,
  snapshotRealGovernance,
} from './corpus/synthetic-governance/simulation.mjs';
import { SIM_INSTITUTION, SIM_NOTICE } from './corpus/synthetic-governance/od-data.mjs';
import sheetGeometry from '../src/services/sheet-geometry.js';

const VERIFY_CLI = path.join(SIM_ROOT, '..', 'verify-provenance.mjs');
const SIMULATE_CLI = path.join(SIM_ROOT, 'simulate.mjs');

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

function relabelPhysical(dir, imageSize = 512) {
  generateSyntheticCorpus(dir, {
    evidenceClass: EVIDENCE_CLASS_PHYSICAL,
    imageSize,
    syntheticMarker: false,
  });
}

function makeSyntheticDataset(dir) {
  generateSyntheticCorpus(dir);
  return validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT, expectedEvidenceClass: EVIDENCE_CLASS_SYNTHETIC });
}

function makePhysicalDataset(dir) {
  relabelPhysical(dir);
  return validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
}

function makeReview(dataset, overrides = {}) {
  const review = {
    recordType: 'human_provenance_review',
    recordVersion: '1.0',
    reviewId: 'SIM-REVIEW-001',
    reviewScope: 'synthetic_test',
    datasetIdentifier: 'B3.6/B3.9 synthetic provenance fixture',
    evidenceClass: dataset.evidenceClass,
    manifestSha256: dataset.manifestSha256,
    datasetFingerprint: dataset.fingerprint,
    imageInventory: dataset.images.map((image) => ({ ...image })),
    reviewer: {
      id: 'TEST PERSON K — Synthetic Independent Reviewer',
      role: 'Synthetic Independent Provenance Reviewer',
      institution: SIM_INSTITUTION,
      independent: true,
    },
    datasetCreatorId: 'TEST PERSON A — Institutional Project Owner',
    reviewDate: '2026-12-13',
    expiresAt: '2027-12-13',
    evidenceSource: 'Synthetic generated fixtures; no physical capture.',
    captureCustodyEvidence: 'Synthetic test custody record only.',
    deviceInstrument: 'Synthetic image generator; no real device.',
    printingCopying: 'Synthetic test fixture generation; no real printer or copier.',
    inspectedUnderlyingEvidence: true,
    outcome: 'accepted',
    reason: 'Synthetic provenance review fixture for workflow testing.',
    testRecord: true,
    syntheticNotice: true,
    auditHistory: [{ date: '2026-12-13', action: 'created', reason: 'Synthetic test record', actor: 'TEST PERSON K' }],
  };
  return Object.assign(review, overrides);
}

function codes(result) {
  return (result.errors ?? []).map((item) => item.code);
}

test('seven validation states are defined and distinct', () => {
  const expected = [
    'TECHNICAL_PREFLIGHT_FAILED', 'TECHNICAL_PREFLIGHT_PASSED',
    'PROVENANCE_REVIEW_PENDING', 'PROVENANCE_REVIEW_REJECTED',
    'PROVENANCE_REVIEW_ACCEPTED', 'INSTITUTIONAL_APPROVAL_PENDING',
    'PHYSICAL_VALIDATION_ACCEPTED',
  ];
  check('all seven states exist', expected.every((name) => STATES[name] === name));
  check('states are unique', new Set(Object.values(STATES)).size === 7);
  check('passing technical preflight has its own state', evaluateTechnicalPreflight({ ok: true }).state === STATES.TECHNICAL_PREFLIGHT_PASSED);
  check('failed technical preflight has its own state', evaluateTechnicalPreflight({ ok: false }).state === STATES.TECHNICAL_PREFLIGHT_FAILED);
});

test('valid synthetic provenance review is structurally accepted but cannot become physical acceptance', () => withTemp('zedu-b3-9-valid-', (dir) => {
  const preflight = makeSyntheticDataset(dir);
  const dataset = datasetFromValidation(preflight);
  const review = makeReview(dataset);
  const validation = validateProvenanceReview({ review, dataset, allowTestRecord: true });
  check('mock review structure passes', validation.ok === true);
  const result = evaluatePhysicalValidation({
    scope: 'synthetic_test', preflight, review, dataset, allowTestRecord: true,
    institutional: { ok: true, source: 'synthetic_test' },
  });
  check('synthetic scope stops at review acceptance', result.state === STATES.PROVENANCE_REVIEW_ACCEPTED);
  check('synthetic scope never becomes physical acceptance', result.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
}));

test('missing reviewer is rejected', () => withTemp('zedu-b3-9-reviewer-', (dir) => {
  const dataset = datasetFromValidation(makeSyntheticDataset(dir));
  const review = makeReview(dataset, { reviewer: undefined });
  const result = validateProvenanceReview({ review, dataset, allowTestRecord: true });
  check('missing reviewer fails', result.ok === false && codes(result).includes('PROVENANCE_REVIEWER_MISSING'));
}));

test('self-review is rejected', () => withTemp('zedu-b3-9-self-', (dir) => {
  const dataset = datasetFromValidation(makeSyntheticDataset(dir));
  const review = makeReview(dataset);
  review.reviewer.id = review.datasetCreatorId;
  const result = validateProvenanceReview({ review, dataset, allowTestRecord: true });
  check('creator self-review fails', result.ok === false && codes(result).includes('PROVENANCE_SELF_REVIEW'));
}));

test('rejected provenance outcome is rejected', () => withTemp('zedu-b3-9-rejected-', (dir) => {
  const dataset = datasetFromValidation(makeSyntheticDataset(dir));
  const review = makeReview(dataset, { outcome: 'rejected' });
  const result = validateProvenanceReview({ review, dataset, allowTestRecord: true });
  check('rejected review fails', result.ok === false && codes(result).includes('PROVENANCE_REVIEW_REJECTED'));
}));

test('expired provenance review is rejected', () => withTemp('zedu-b3-9-expired-', (dir) => {
  const dataset = datasetFromValidation(makeSyntheticDataset(dir));
  const review = makeReview(dataset, { expiresAt: '2026-01-01' });
  const result = validateProvenanceReview({ review, dataset, now: '2026-12-13', allowTestRecord: true });
  check('expired review fails', result.ok === false && codes(result).includes('PROVENANCE_REVIEW_EXPIRED'));
}));

test('wrong manifest hash is rejected', () => withTemp('zedu-b3-9-manifest-hash-', (dir) => {
  const dataset = datasetFromValidation(makeSyntheticDataset(dir));
  const review = makeReview(dataset, { manifestSha256: '0'.repeat(64) });
  const result = validateProvenanceReview({ review, dataset, allowTestRecord: true });
  check('wrong manifest hash fails', result.ok === false && codes(result).includes('PROVENANCE_HASH_MISMATCH'));
}));

test('changed image after review is rejected', () => withTemp('zedu-b3-9-image-change-', (dir) => {
  const dataset = datasetFromValidation(makeSyntheticDataset(dir));
  const review = makeReview(dataset);
  const changed = {
    ...dataset,
    images: dataset.images.map((image, index) => index === 0 ? { ...image, sha256: '0'.repeat(64) } : image),
  };
  changed.fingerprint = datasetFingerprint({ manifestSha256: changed.manifestSha256, images: changed.images });
  const result = validateProvenanceReview({ review, dataset: changed, allowTestRecord: true });
  check('changed image hash fails', result.ok === false && codes(result).includes('PROVENANCE_HASH_MISMATCH'));
}));

test('synthetic image with relabelled classification fails technical preflight', () => withTemp('zedu-b3-9-relabel-', (dir) => {
  generateSyntheticCorpus(dir);
  const manifest = readManifest(dir);
  for (const row of manifest.rows) row.evidenceClass = EVIDENCE_CLASS_PHYSICAL;
  writeManifest(dir, manifest);
  const preflight = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('relabelled synthetic corpus fails preflight', preflight.ok === false);
  check('preflight failure is a synthetic-evidence control', codes(preflight).includes('CORPUS_SYNTHETIC_FIXTURE'));
  const result = evaluatePhysicalValidation({ scope: 'production', preflight, review: null, dataset: null });
  check('relabelled synthetic corpus cannot proceed to provenance review', result.state === STATES.TECHNICAL_PREFLIGHT_FAILED);
}));

test('synthetic governance records fail technical preflight', () => withTemp('zedu-b3-9-governance-', (dir) => {
  relabelPhysical(dir);
  fs.copyFileSync(path.join(SIM_ROOT, 'SIM_12_FINAL_RELEASE_APPROVAL.md'), path.join(dir, 'SIM_12_FINAL_RELEASE_APPROVAL.md'));
  const preflight = validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
  check('synthetic governance record fails preflight', preflight.ok === false);
  check('synthetic governance error is explicit', codes(preflight).includes('CORPUS_SYNTHETIC_GOVERNANCE_RECORD'));
  const result = evaluatePhysicalValidation({ scope: 'production', preflight, review: null, dataset: null });
  check('governance-record preflight failure cannot reach provenance review', result.state === STATES.TECHNICAL_PREFLIGHT_FAILED);
}));

test('missing provenance review leaves the state pending', () => withTemp('zedu-b3-9-missing-review-', (dir) => {
  const preflight = makePhysicalDataset(dir);
  const dataset = datasetFromValidation(preflight);
  const result = evaluatePhysicalValidation({ scope: 'production', preflight, review: null, dataset });
  check('missing review is pending', result.state === STATES.PROVENANCE_REVIEW_PENDING);
  check('missing review is not physical acceptance', result.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
}));

test('missing institutional approval blocks physical acceptance', () => withTemp('zedu-b3-9-institutional-', (dir) => {
  const preflight = makePhysicalDataset(dir);
  const dataset = datasetFromValidation(preflight);
  const review = makeReview(dataset, { reviewScope: 'production', evidenceClass: EVIDENCE_CLASS_PHYSICAL });
  const result = evaluatePhysicalValidation({
    scope: 'production', preflight, review, dataset, allowTestRecord: true,
    institutional: { ok: false, source: 'real_governance_files', reasons: ['OD decisions remain OPEN.'] },
  });
  check('open institutional approvals leave the state pending', result.state === STATES.INSTITUTIONAL_APPROVAL_PENDING);
  check('pending institutional approval is not physical acceptance', result.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
}));

test('synthetic test approval cannot produce physical acceptance', () => withTemp('zedu-b3-9-test-cap-', (dir) => {
  const preflight = makePhysicalDataset(dir);
  const dataset = datasetFromValidation(preflight);
  const review = makeReview(dataset, { reviewScope: 'production', evidenceClass: EVIDENCE_CLASS_PHYSICAL });
  const result = evaluatePhysicalValidation({
    scope: 'production', preflight, review, dataset, allowTestRecord: true,
    institutional: { ok: true, source: 'real_governance_files' },
  });
  check('synthetic test record cannot reach physical acceptance', result.state === STATES.INSTITUTIONAL_APPROVAL_PENDING);
  check('caller-supplied institutional object is ignored', result.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
}));

test('real governance gate is pending and blocked', () => {
  const gate = readRealInstitutionalGate();
  check('real gate uses real governance files', gate.source === 'real_governance_files');
  check('real gate has thirteen OPEN decisions', gate.openCount === 13);
  check('real gate has zero APPROVED decisions', gate.approvedCount === 0);
  check('real gate is not authorized', gate.ok === false && gate.releaseApproved === false);
});

test('synthetic institutional approvals cannot produce physical acceptance', () => {
  const odText = Array.from({ length: 13 }, (_, index) => `| OD-${String(index + 1).padStart(2, '0')} | Synthetic | Synthetic decision | Synthetic default | Synthetic answer | Synthetic approver | 2026-12-13 | \`APPROVED\` |`).join('\n');
  const checklistText = [
    INSTITUTIONAL_RELEASE_APPROVED,
    '| Decision | APPROVE |',
    '| Decision reference | SIM-REF-001 |',
    '| Decision date | 2026-12-13 |',
    '| Authorised approver name/designation | Synthetic approver |',
    '| Signature | Synthetic signature |',
    '| Data Custodian confirmation | Synthetic custodian |',
  ].join('\n');
  const gate = evaluateInstitutionalGate({ odText, checklistText, source: 'synthetic_test' });
  check('synthetic gate structure can be evaluated', gate.ok === true);
  check('synthetic gate is not authoritative', gate.authoritative === false);
  check('synthetic gate still declares its source', gate.source === 'synthetic_test');
  const syntheticDataset = {
    evidenceClass: EVIDENCE_CLASS_SYNTHETIC,
    manifestSha256: '0'.repeat(64),
    fingerprint: '0'.repeat(64),
    images: [],
  };
  const result = evaluatePhysicalValidation({
    scope: 'synthetic_test',
    preflight: { ok: true },
    review: makeReview(syntheticDataset),
    dataset: syntheticDataset,
    allowTestRecord: true,
    institutional: gate,
  });
  check('synthetic institutional path is not physical acceptance', result.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
});

test('dimension floor boundary is enforced and technically justified below A4/300dpi', () => withTemp('zedu-b3-9-dimensions-', (dir) => {
  const page = sheetGeometry.getPageDimensions();
  check('A4/300dpi recognition target is much larger than the floor', page.width > MIN_PHYSICAL_IMAGE_DIMENSION * 4 && page.height > MIN_PHYSICAL_IMAGE_DIMENSION * 4);
  const tooSmall = path.join(dir, 'too-small');
  relabelPhysical(tooSmall, 255);
  const smallResult = validateCorpus({ corpusDir: tooSmall, repoRoot: REPO_ROOT });
  check('255 x 255 physical-classified fixture is rejected', smallResult.ok === false && codes(smallResult).includes('CORPUS_IMAGE_TOO_SMALL'));
  const boundary = path.join(dir, 'boundary');
  relabelPhysical(boundary, 256);
  const boundaryResult = validateCorpus({ corpusDir: boundary, repoRoot: REPO_ROOT });
  check('256 x 256 physical-classified fixture passes the floor', boundaryResult.ok === true);
}));

test('production CLI rejects synthetic provenance and keeps real governance blocked', () => withTemp('zedu-b3-9-cli-', (dir) => {
  const preflight = makePhysicalDataset(path.join(dir, 'corpus'));
  const dataset = datasetFromValidation(preflight);
  const review = makeReview(dataset, { reviewScope: 'production', evidenceClass: EVIDENCE_CLASS_PHYSICAL });
  const reviewPath = path.join(dir, 'review.json');
  fs.writeFileSync(reviewPath, JSON.stringify(review), 'utf8');
  const before = snapshotRealGovernance();
  const result = spawnSync(process.execPath, [VERIFY_CLI, '--corpus', path.join(dir, 'corpus'), '--review', reviewPath, '--json'], { encoding: 'utf8', timeout: 120000 });
  check('production CLI exits non-zero without real institutional approval', result.status === 1);
  check('production CLI rejects synthetic test provenance', (result.stdout ?? '').includes('PROVENANCE_REVIEW_REJECTED'));
  check('production CLI never prints physical acceptance', !(result.stdout ?? '').includes('PHYSICAL_VALIDATION_ACCEPTED'));
  check('real governance remains unchanged after CLI', assertRealGovernanceUnchanged(before) === true);
  check('real OD register remains OPEN', assertRealGovernanceBlocked().openCount === 13);
  check('real release remains blocked', assertRealGovernanceBlocked().blocked === true);
}));

test('production CLI reports missing review as pending', () => withTemp('zedu-b3-9-cli-pending-', (dir) => {
  const preflight = makePhysicalDataset(path.join(dir, 'corpus'));
  check('physical unit fixture preflight passes', preflight.ok === true);
  const result = spawnSync(process.execPath, [VERIFY_CLI, '--corpus', path.join(dir, 'corpus'), '--json'], { encoding: 'utf8', timeout: 120000 });
  check('missing review exits non-zero', result.status === 1);
  check('missing review reports pending state', (result.stdout ?? '').includes('PROVENANCE_REVIEW_PENDING'));
  check('missing review is not physical acceptance', !(result.stdout ?? '').includes('PHYSICAL_VALIDATION_ACCEPTED'));
}));

test('simulation command cannot change real governance', () => {
  const before = snapshotRealGovernance();
  const result = spawnSync(process.execPath, [SIMULATE_CLI, '--scenario=complete'], { encoding: 'utf8', timeout: 120000 });
  check('simulation command exits successfully', result.status === 0);
  check('simulation command prints simulation approval', (result.stdout ?? '').includes('SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY'));
  check('simulation command keeps real release blocked', (result.stdout ?? '').includes(REAL_RELEASE_BLOCKED));
  check('simulation command does not change real governance', assertRealGovernanceUnchanged(before) === true);
  check('real OD register remains OPEN after simulation', assertRealGovernanceBlocked().openCount === 13);
});

summary();
