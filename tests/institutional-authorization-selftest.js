// B3.11 cryptographic institutional-authorization and forged-object self-test.
// All keys, approvals, reviews, corpora and governance documents here are
// synthetic test fixtures. No real institution, key, signature or approval is used.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { test, check, summary } from './_testkit.mjs';
import {
  EVIDENCE_CLASS_PHYSICAL, validateCorpus,
} from './corpus/corpus-manifest.mjs';
import {
  STATES, TEST_AUTHORIZATION_RESULT, PRODUCTION_TRUST_ANCHOR_PATH,
  datasetFromValidation, evaluateInstitutionalGate, evaluatePhysicalValidation,
  readProductionTrustAnchors, readRealInstitutionalGate,
  verifyInstitutionalAuthorization, INSTITUTIONAL_RELEASE_APPROVED, REAL_RELEASE_BLOCKED,
} from './corpus/human-provenance.mjs';
import {
  REPO_ROOT, SIM_ROOT, assertRealGovernanceBlocked, assertRealGovernanceUnchanged,
  generateSyntheticCorpus, snapshotRealGovernance,
} from './corpus/synthetic-governance/simulation.mjs';
import {
  createTestInstitutionalAuthority, signTestAuthorization, testGovernanceDigests,
  verifyTestAuthorization,
} from './corpus/institutional-authorization-test-harness.mjs';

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

function makePhysicalDataset(dir) {
  generateSyntheticCorpus(dir, {
    evidenceClass: EVIDENCE_CLASS_PHYSICAL,
    imageSize: 512,
    syntheticMarker: false,
  });
  return validateCorpus({ corpusDir: dir, repoRoot: REPO_ROOT });
}

function makeReview(dataset, overrides = {}) {
  const review = {
    recordType: 'human_provenance_review',
    recordVersion: '1.0',
    reviewId: 'B3.11-AUTH-REVIEW-001',
    reviewScope: 'production',
    datasetIdentifier: 'B3.11 authorization fixture',
    evidenceClass: dataset.evidenceClass,
    manifestSha256: dataset.manifestSha256,
    datasetFingerprint: dataset.fingerprint,
    imageInventory: dataset.images.map((image) => ({ ...image })),
    reviewer: {
      id: 'REVIEWER 001 — B3.11 AUDIT',
      role: 'Independent provenance reviewer',
      institution: 'INDEPENDENT REVIEW OFFICE — B3.11 AUDIT',
      independent: true,
    },
    datasetCreatorId: 'CUSTODIAN 001 — B3.11 AUDIT',
    reviewDate: '2026-12-13',
    expiresAt: '2027-12-13',
    evidenceSource: 'B3.11 synthetic authorization fixture; no physical capture.',
    captureCustodyEvidence: 'B3.11 synthetic fixture custody record.',
    deviceInstrument: 'B3.11 synthetic fixture generator.',
    printingCopying: 'B3.11 synthetic fixture generation.',
    inspectedUnderlyingEvidence: true,
    outcome: 'accepted',
    reason: 'B3.11 synthetic authorization fixture.',
    testRecord: false,
    syntheticNotice: false,
    auditHistory: [{ date: '2026-12-13', action: 'created', actor: 'REVIEWER 001 — B3.11 AUDIT' }],
  };
  return Object.assign(review, overrides);
}

const authority = createTestInstitutionalAuthority();
const governance = testGovernanceDigests();
const datasetCache = {};

function fixture(dir) {
  const preflight = makePhysicalDataset(dir);
  const dataset = datasetFromValidation(preflight);
  const review = makeReview(dataset);
  datasetCache.dataset = dataset;
  datasetCache.review = review;
  return { preflight, dataset, review };
}

function approvalFor({ dataset, review, governanceDigests = governance, overrides = {} }) {
  const payload = {
    authorizationId: 'B3.11-AUTH-001',
    issuer: { id: authority.issuerId, name: authority.name, keyId: authority.keyId },
    subject: {
      datasetIdentifier: review.datasetIdentifier,
      manifestSha256: dataset.manifestSha256,
      datasetFingerprint: dataset.fingerprint,
      evidenceClass: EVIDENCE_CLASS_PHYSICAL,
      validationScope: 'production',
      requirementSet: 'P2.10',
      odRegisterSha256: governanceDigests.odRegisterSha256,
      releaseChecklistSha256: governanceDigests.releaseChecklistSha256,
    },
    approvedAt: '2026-12-13',
    notBefore: '2026-12-13',
    expiresAt: '2027-12-13',
  };
  const merged = { ...payload, ...overrides };
  if (overrides.issuer) merged.issuer = { ...payload.issuer, ...overrides.issuer };
  if (overrides.subject) merged.subject = { ...payload.subject, ...overrides.subject };
  return signTestAuthorization(authority, merged);
}

function verifyFixture(approval, overrides = {}) {
  const { dataset, review } = datasetCache;
  return verifyInstitutionalAuthorization({
    approval,
    dataset,
    review,
    now: '2026-12-14',
    trustAnchors: authority.trustAnchors,
    expectedGovernance: governance,
    allowTestAnchors: true,
    ...overrides,
  });
}

test('production has no caller-supplied trust anchor and no acceptance', () => withTemp('zedu-b3-11-no-anchor-', (dir) => {
  const { preflight, dataset, review } = fixture(dir);
  const approval = approvalFor({ dataset, review });
  const result = evaluatePhysicalValidation({
    scope: 'production', preflight, review, dataset, authorization: approval,
    institutional: { ok: true, source: 'real_governance_files' },
    trustAnchors: authority.trustAnchors,
    authorizationVerifier: () => ({ ok: true }),
    allowTestAnchors: true,
    authorizationVerified: { ok: true, status: 'verified' },
  });
  check('forged institutional object is ignored', result.state === STATES.INSTITUTIONAL_APPROVAL_PENDING);
  check('test trust anchors are not selectable in production', result.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
  check('production path reports an unavailable authorization', ['unavailable', 'invalid'].includes(result.authorizationStatus));
}));

test('missing, empty and malformed production trust-anchor registries fail closed', () => {
  const missing = readProductionTrustAnchors();
  check('missing production trust anchor is unavailable', missing.ok === false && missing.status === 'unavailable');
  check('missing anchor code is explicit', missing.reasons.some((item) => item.code === 'INSTITUTIONAL_TRUST_ANCHOR_MISSING'));
  const empty = verifyInstitutionalAuthorization({
    approval: null,
    trustAnchors: { registryType: 'zedu_institutional_trust_anchors', registryVersion: '1.0', issuers: [] },
    allowTestAnchors: true,
  });
  check('empty trust-anchor registry is invalid', empty.ok === false && empty.reasons.some((item) => item.code === 'INSTITUTIONAL_TRUST_ANCHOR_EMPTY'));
  const malformed = verifyInstitutionalAuthorization({
    approval: null,
    trustAnchors: { registryType: 'wrong', registryVersion: '1.0', issuers: 'not-an-array' },
    allowTestAnchors: true,
  });
  check('malformed trust-anchor registry is invalid', malformed.ok === false && malformed.status === 'invalid');
  const testOnly = verifyInstitutionalAuthorization({
    approval: null,
    trustAnchors: authority.trustAnchors,
    allowTestAnchors: false,
  });
  check('test-only trust anchor is rejected in production mode', testOnly.ok === false && testOnly.reasons.some((item) => item.code === 'INSTITUTIONAL_TRUST_ANCHOR_TEST_ONLY'));
  check('production trust-anchor path is outside the repository', !path.resolve(PRODUCTION_TRUST_ANCHOR_PATH).startsWith(path.resolve(REPO_ROOT)));
});

test('forged approval objects with every expected property cannot establish authorization', () => withTemp('zedu-b3-11-forged-', (dir) => {
  const { dataset, review } = fixture(dir);
  const fullyPopulated = {
    authorizationType: 'zedu_institutional_authorization',
    authorizationVersion: '1.0',
    authorizationId: 'FORGED-001',
    issuer: { id: 'FORGED ISSUER', name: 'FORGED ISSUER', keyId: 'FORGED KEY' },
    subject: {
      datasetIdentifier: review.datasetIdentifier,
      manifestSha256: dataset.manifestSha256,
      datasetFingerprint: dataset.fingerprint,
      evidenceClass: EVIDENCE_CLASS_PHYSICAL,
      validationScope: 'production',
      requirementSet: 'P2.10',
      odRegisterSha256: governance.odRegisterSha256,
      releaseChecklistSha256: governance.releaseChecklistSha256,
    },
    approvedAt: '2026-12-13',
    notBefore: '2026-12-13',
    expiresAt: '2027-12-13',
    approved: true,
    status: 'approved',
    signature: { algorithm: 'Ed25519', keyId: 'FORGED KEY', value: 'not-a-signature' },
  };
  const result = verifyInstitutionalAuthorization({
    approval: fullyPopulated, dataset, review, now: '2026-12-14',
    trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true,
  });
  check('fully populated forged object is not trusted', result.ok === false);
  check('forged object does not reach verified status', result.status !== 'verified');
  const simple = verifyInstitutionalAuthorization({
    approval: { approved: true }, dataset, review, now: '2026-12-14',
    trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true,
  });
  check('simple forged approval is malformed', simple.ok === false && simple.status === 'invalid');
}));

test('valid test signature is simulation-only and cannot become production acceptance', () => withTemp('zedu-b3-11-test-success-', (dir) => {
  const { preflight, dataset, review } = fixture(dir);
  const approval = approvalFor({ dataset, review });
  const simulated = verifyTestAuthorization({
    authority, approval, dataset, review, now: '2026-12-14',
    expectedGovernance: governance,
  });
  check('test verifier demonstrates successful cryptographic verification', simulated.ok === true);
  check('test success is labelled test-only', simulated.state === TEST_AUTHORIZATION_RESULT);
  check('test success is not a production acceptance state', simulated.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
  const production = evaluatePhysicalValidation({ scope: 'production', preflight, review, dataset, authorization: approval });
  check('the same test-signed approval is rejected by production', production.state === STATES.INSTITUTIONAL_APPROVAL_PENDING);
  check('production never reports test verification as acceptance', production.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
}));

test('unknown issuer, arbitrary signature, altered approval, expiry and revocation are rejected', () => withTemp('zedu-b3-11-adversarial-', (dir) => {
  const { preflight, dataset, review } = fixture(dir);
  const valid = approvalFor({ dataset, review });
  const another = createTestInstitutionalAuthority({ issuerId: 'B3.11 OTHER TEST ISSUER', keyId: 'B3.11-OTHER-TEST-KEY' });
  const unknownIssuer = signTestAuthorization(another, {
    authorizationId: 'B3.11-AUTH-OTHER-001',
    issuer: { id: another.issuerId, name: another.name, keyId: another.keyId },
    subject: valid.subject,
    approvedAt: '2026-12-13', notBefore: '2026-12-13', expiresAt: '2027-12-13',
  });
  check('unknown issuer is rejected', verifyInstitutionalAuthorization({ approval: unknownIssuer, dataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_ISSUER_UNKNOWN'));

  const fakeInstitution = approvalFor({ dataset, review, overrides: { issuer: { id: 'FAKE INSTITUTION', name: 'FAKE INSTITUTION' } } });
  check('fake institution is rejected', verifyInstitutionalAuthorization({ approval: fakeInstitution, dataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_ISSUER_UNKNOWN'));

  const arbitrary = { ...valid, signature: { ...valid.signature, value: crypto.randomBytes(64).toString('base64url') } };
  check('arbitrary signature is rejected', verifyInstitutionalAuthorization({ approval: arbitrary, dataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_SIGNATURE_INVALID'));

  const altered = { ...valid, authorizationId: 'B3.11-ALTERED-AFTER-SIGNING' };
  check('altered signed approval is rejected', verifyInstitutionalAuthorization({ approval: altered, dataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_SIGNATURE_INVALID'));

  const expired = approvalFor({ dataset, review, overrides: { expiresAt: '2026-01-01' } });
  check('expired approval is rejected', verifyInstitutionalAuthorization({ approval: expired, dataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_AUTHORIZATION_EXPIRED'));

  const revokedAnchors = { ...authority.trustAnchors, revokedAuthorizationIds: ['B3.11-AUTH-001'] };
  check('revoked approval is rejected', verifyInstitutionalAuthorization({ approval: valid, dataset, review, now: '2026-12-14', trustAnchors: revokedAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_AUTHORIZATION_REVOKED'));

  const differentDataset = { ...dataset, manifestSha256: '1'.repeat(64), fingerprint: '2'.repeat(64) };
  check('different dataset is rejected', verifyInstitutionalAuthorization({ approval: valid, dataset: differentDataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).ok === false);

  const differentManifest = approvalFor({ dataset, review, overrides: { subject: { manifestSha256: '3'.repeat(64) } } });
  check('different manifest is rejected', verifyInstitutionalAuthorization({ approval: differentManifest, dataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_MANIFEST_MISMATCH'));

  const differentScope = approvalFor({ dataset, review, overrides: { subject: { validationScope: 'synthetic_test' } } });
  check('different validation scope is rejected', verifyInstitutionalAuthorization({ approval: differentScope, dataset, review, now: '2026-12-14', trustAnchors: authority.trustAnchors, expectedGovernance: governance, allowTestAnchors: true }).reasons.some((item) => item.code === 'INSTITUTIONAL_SCOPE_MISMATCH'));

  const production = evaluatePhysicalValidation({ scope: 'production', preflight, review, dataset, authorization: valid });
  check('valid test-signed approval is still not production acceptance', production.state !== STATES.PHYSICAL_VALIDATION_ACCEPTED);
}));

test('test-mode flags and environment variables cannot activate production authorization', () => withTemp('zedu-b3-11-env-', (dir) => {
  const { preflight, dataset, review } = fixture(dir);
  const approval = approvalFor({ dataset, review });
  const previous = process.env.ZEDU_TEST_MODE;
  process.env.ZEDU_TEST_MODE = '1';
  try {
    const result = evaluatePhysicalValidation({ scope: 'production', preflight, review, dataset, authorization: approval });
    check('test-mode environment is rejected', result.state === STATES.INSTITUTIONAL_APPROVAL_PENDING);
    check('test-mode rejection is explicit', result.reasons.some((reason) => reason.includes('INSTITUTIONAL_TEST_MODE_REJECTED')));
  } finally {
    if (previous === undefined) delete process.env.ZEDU_TEST_MODE;
    else process.env.ZEDU_TEST_MODE = previous;
  }
  const anchorPath = path.join(dir, 'test-anchors.json');
  fs.writeFileSync(anchorPath, JSON.stringify(authority.trustAnchors), 'utf8');
  const oldPath = process.env.ZEDU_INSTITUTIONAL_TRUST_ANCHORS;
  process.env.ZEDU_INSTITUTIONAL_TRUST_ANCHORS = anchorPath;
  try {
    const result = evaluatePhysicalValidation({ scope: 'production', preflight, review, dataset, authorization: approval, trustAnchorPath: anchorPath });
    check('test anchor path environment variable is not selected', result.state === STATES.INSTITUTIONAL_APPROVAL_PENDING);
  } finally {
    if (oldPath === undefined) delete process.env.ZEDU_INSTITUTIONAL_TRUST_ANCHORS;
    else process.env.ZEDU_INSTITUTIONAL_TRUST_ANCHORS = oldPath;
  }
}));

test('production CLI rejects test flags, test approvals and remains fail-closed', () => withTemp('zedu-b3-11-cli-', (dir) => {
  const { preflight, dataset, review } = fixture(path.join(dir, 'corpus'));
  check('physical fixture passes preflight', preflight.ok === true);
  const reviewPath = path.join(dir, 'review.json');
  const approvalPath = path.join(dir, 'approval.json');
  fs.writeFileSync(reviewPath, JSON.stringify(review), 'utf8');
  fs.writeFileSync(approvalPath, JSON.stringify(approvalFor({ dataset, review })), 'utf8');
  const before = snapshotRealGovernance();
  const result = spawnSync(process.execPath, [VERIFY_CLI, '--corpus', path.join(dir, 'corpus'), '--review', reviewPath, '--authorization', approvalPath, '--json'], { encoding: 'utf8', timeout: 120000 });
  check('production CLI with test-signed approval exits non-zero', result.status === 1);
  check('production CLI reports pending, never acceptance', (result.stdout ?? '').includes('INSTITUTIONAL_APPROVAL_PENDING') && !(result.stdout ?? '').includes('PHYSICAL_VALIDATION_ACCEPTED'));
  check('production CLI reports unavailable authorization', (result.stdout ?? '').includes('unavailable') || (result.stdout ?? '').includes('invalid'));
  check('production CLI does not change real governance', assertRealGovernanceUnchanged(before) === true);
  const testFlag = spawnSync(process.execPath, [VERIFY_CLI, '--corpus', path.join(dir, 'corpus'), '--review', reviewPath, '--test'], { encoding: 'utf8', timeout: 120000 });
  check('production CLI rejects test-mode flags', testFlag.status === 1 && (testFlag.stderr ?? '').includes('not accepted'));
  check('real OD register remains OPEN', assertRealGovernanceBlocked().openCount === 13);
  check('real release remains blocked', assertRealGovernanceBlocked().blocked === true);
}));

test('institutional document precheck requires authorization fields and is non-authoritative', () => {
  const blank = Array.from({ length: 13 }, (_, index) => `| OD-${String(index + 1).padStart(2, '0')} | Topic | Decision | Default | | | | \`APPROVED\` |`).join('\n');
  const blankGate = evaluateInstitutionalGate({ odText: blank, checklistText: `${INSTITUTIONAL_RELEASE_APPROVED}\n`, source: 'forged' });
  check('blank OD authorization fields are rejected', blankGate.ok === false);
  check('blank OD rows do not become an authorization', blankGate.authoritative === false);
  const real = readRealInstitutionalGate();
  check('real governance remains blocked', real.ok === false && real.openCount === 13);
  check('real governance documents remain unapproved', real.approvedCount === 0 && real.releaseApproved === false);
  const fakeText = Array.from({ length: 13 }, (_, index) => `| OD-${String(index + 1).padStart(2, '0')} | Topic | Decision | Default | Answer | Approver | 2026-12-13 | \`APPROVED\` |`).join('\n');
  const fakeGate = evaluateInstitutionalGate({ odText: fakeText, checklistText: [INSTITUTIONAL_RELEASE_APPROVED, '| Decision | APPROVE |', '| Decision reference | REF-001 |', '| Decision date | 2026-12-13 |', '| Authorised approver name/designation | Approver |', '| Signature | Signature |', '| Data Custodian confirmation | Custodian |'].join('\n'), source: 'forged' });
  check('a complete text precheck is explicitly non-authoritative', fakeGate.ok === true && fakeGate.authoritative === false);
});

test('simulation command cannot change persisted production governance', () => {
  const before = snapshotRealGovernance();
  const result = spawnSync(process.execPath, [SIMULATE_CLI, '--scenario=complete'], { encoding: 'utf8', timeout: 120000 });
  check('simulation command exits successfully', result.status === 0);
  check('simulation command reports synthetic approval only', (result.stdout ?? '').includes('SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY'));
  check('simulation command keeps real release blocked', (result.stdout ?? '').includes(REAL_RELEASE_BLOCKED));
  check('simulation command does not change real governance', assertRealGovernanceUnchanged(before) === true);
  check('real OD remains OPEN after simulation', assertRealGovernanceBlocked().openCount === 13);
});

summary();
