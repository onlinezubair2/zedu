// B3.9 human provenance verification and physical-validation acceptance boundary.
//
// This module can verify record structure, exact dataset hashes, declared
// independence and the real governance gate. It cannot authenticate a person, a
// signature, an institution or the physical origin of an image. Those matters
// remain external institutional responsibilities.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVIDENCE_CLASS_PHYSICAL, EVIDENCE_CLASS_SYNTHETIC } from './corpus-manifest.mjs';
import { readSecureTrustAnchorRegistry } from './trust-anchor-store.mjs';

export const STATES = {
  TECHNICAL_PREFLIGHT_FAILED: 'TECHNICAL_PREFLIGHT_FAILED',
  TECHNICAL_PREFLIGHT_PASSED: 'TECHNICAL_PREFLIGHT_PASSED',
  PROVENANCE_REVIEW_PENDING: 'PROVENANCE_REVIEW_PENDING',
  PROVENANCE_REVIEW_REJECTED: 'PROVENANCE_REVIEW_REJECTED',
  PROVENANCE_REVIEW_ACCEPTED: 'PROVENANCE_REVIEW_ACCEPTED',
  INSTITUTIONAL_APPROVAL_PENDING: 'INSTITUTIONAL_APPROVAL_PENDING',
  PHYSICAL_VALIDATION_ACCEPTED: 'PHYSICAL_VALIDATION_ACCEPTED',
};

export const REVIEW_SCOPES = ['production', 'synthetic_test'];
export const REVIEW_OUTCOMES = ['accepted', 'rejected'];
export const INSTITUTIONAL_RELEASE_APPROVED = 'COLLECTION RELEASE: APPROVED — INSTITUTIONAL AUTHORIZATION RECORDED';
export const REAL_RELEASE_BLOCKED = 'COLLECTION RELEASE: BLOCKED';
export const INSTITUTIONAL_AUTHORIZATION_TYPE = 'zedu_institutional_authorization';
export const INSTITUTIONAL_AUTHORIZATION_VERSION = '1.0';
export const INSTITUTIONAL_TRUST_ANCHOR_TYPE = 'zedu_institutional_trust_anchors';
export const INSTITUTIONAL_TRUST_ANCHOR_VERSION = '1.0';
export const INSTITUTIONAL_REQUIREMENT_SET = 'P2.10';
export const INSTITUTIONAL_SIGNATURE_ALGORITHM = 'Ed25519';
export const TEST_AUTHORIZATION_RESULT = 'SIMULATION AUTHORIZATION VERIFIED — TEST ONLY';
export const PRODUCTION_TRUST_ROOT = process.platform === 'win32' ? 'C:\\ProgramData' : '/etc';
export const PRODUCTION_TRUST_DIR = process.platform === 'win32'
  ? 'C:\\ProgramData\\ZEDU'
  : '/etc/zedu';
export const PRODUCTION_TRUST_ANCHOR_PATH = process.platform === 'win32'
  ? 'C:\\ProgramData\\ZEDU\\institutional-trust-anchors.json'
  : '/etc/zedu/institutional-trust-anchors.json';
export const TEST_MODE_ENV_KEYS = ['ZEDU_TEST_MODE', 'ZEDU_AUTHORIZATION_TEST_MODE', 'ZEDU_MOCK_AUTHORIZATION'];

const here = path.dirname(fileURLToPath(import.meta.url));
export const REAL_OD_PATH = path.join(here, 'P2.10_OWNER_DECISIONS.md');
export const REAL_CHECKLIST_PATH = path.join(here, 'P2.10_COLLECTION_RELEASE_CHECKLIST.md');

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isoDate(value) {
  return nonEmptyString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function testModeActive(env = process.env) {
  return TEST_MODE_ENV_KEYS.some((key) => {
    const value = env[key];
    return value !== undefined && value !== '' && value !== '0' && value !== 'false';
  });
}

function sha256Text(value) {
  return crypto.createHash('sha256').update(String(value ?? ''), 'utf8').digest('hex');
}

function canonicalize(value) {
  if (Array.isArray(value)) return `[${value.map((item) => canonicalize(item)).join(',')}]`;
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function authorizationPayload(approval) {
  if (!approval || typeof approval !== 'object' || Array.isArray(approval)) return null;
  const { signature, ...payload } = approval;
  return payload;
}

export function canonicalAuthorizationPayload(approval) {
  const payload = authorizationPayload(approval);
  return payload ? canonicalize(payload) : '';
}

function tableField(text, label) {
  const line = String(text ?? '').split(/\r?\n/).find((entry) => entry.startsWith(`| ${label} |`));
  const cells = line ? line.split('|').map((cell) => cell.trim()).filter(Boolean) : [];
  return cells[1] ?? '';
}

function isPending(value) {
  return !nonEmptyString(value) || /PENDING/i.test(value);
}

function failure(status, code, message, extra = {}) {
  return { ok: false, status, reasons: [{ code, message }], ...extra };
}

export function datasetFingerprint({ manifestSha256, images }) {
  const normalized = images
    .map((image) => ({ file: image.file, sha256: image.sha256 }))
    .sort((a, b) => a.file.localeCompare(b.file));
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ manifestSha256, images: normalized }))
    .digest('hex');
}

export function datasetFromValidation(validation) {
  if (!validation || validation.ok !== true) {
    throw new Error('datasetFromValidation requires a passing validateCorpus result');
  }
  const images = validation.rows
    .map((row) => ({ file: row.file, sha256: row.sha256 }))
    .sort((a, b) => a.file.localeCompare(b.file));
  return {
    manifestSha256: validation.manifestHash,
    images,
    evidenceClass: validation.stats?.evidenceClass ?? null,
    fingerprint: datasetFingerprint({ manifestSha256: validation.manifestHash, images }),
  };
}

function inventoryMatches(review, dataset) {
  if (!Array.isArray(review.imageInventory) || review.imageInventory.length !== dataset.images.length) {
    return false;
  }
  const actual = review.imageInventory
    .map((image) => ({ file: image?.file, sha256: image?.sha256 }))
    .sort((a, b) => String(a.file).localeCompare(String(b.file)));
  return actual.every((image, index) => image.file === dataset.images[index].file && image.sha256 === dataset.images[index].sha256);
}

export function validateProvenanceReview({
  review,
  dataset,
  now = new Date().toISOString().slice(0, 10),
  allowTestRecord = false,
} = {}) {
  const errors = [];
  if (!review || typeof review !== 'object') {
    return { ok: false, errors: [{ code: 'PROVENANCE_REVIEW_MISSING', message: 'No provenance review record was supplied.' }] };
  }
  if (review.recordType !== 'human_provenance_review') {
    errors.push({ code: 'PROVENANCE_RECORD_TYPE', message: 'recordType must be human_provenance_review.' });
  }
  if (!nonEmptyString(review.recordVersion) || !nonEmptyString(review.reviewId)) {
    errors.push({ code: 'PROVENANCE_RECORD_IDENTITY', message: 'recordVersion and reviewId are required.' });
  }
  if (!nonEmptyString(review.datasetIdentifier)) {
    errors.push({ code: 'PROVENANCE_DATASET_IDENTIFIER', message: 'datasetIdentifier is required.' });
  }
  if (!REVIEW_SCOPES.includes(review.reviewScope)) {
    errors.push({ code: 'PROVENANCE_SCOPE_INVALID', message: 'reviewScope must be production or synthetic_test.' });
  }
  if (![EVIDENCE_CLASS_PHYSICAL, EVIDENCE_CLASS_SYNTHETIC].includes(review.evidenceClass)) {
    errors.push({ code: 'PROVENANCE_EVIDENCE_CLASS', message: 'evidenceClass is invalid.' });
  } else if (dataset?.evidenceClass && review.evidenceClass !== dataset.evidenceClass) {
    errors.push({ code: 'PROVENANCE_EVIDENCE_CLASS', message: 'evidenceClass does not match the dataset.' });
  }
  if (review.testRecord === true && !allowTestRecord) {
    errors.push({ code: 'PROVENANCE_SYNTHETIC_RECORD', message: 'Synthetic test provenance records are not valid production evidence.' });
  }
  if (review.syntheticNotice === true && !allowTestRecord) {
    errors.push({ code: 'PROVENANCE_SYNTHETIC_RECORD', message: 'A synthetic-notice provenance record is not valid production evidence.' });
  }
  if (!allowTestRecord) {
    const identityText = [review.reviewId, review.datasetIdentifier, review.reviewer?.id, review.reviewer?.institution].filter(Boolean).join(' ');
    if (/\b(TEST|SYNTHETIC|SIMULATION|MOCK)\b/i.test(identityText)) {
      errors.push({ code: 'PROVENANCE_SYNTHETIC_IDENTITY', message: 'Synthetic or test identities are not valid production provenance evidence.' });
    }
  }
  if (!nonEmptyString(review.manifestSha256) || !/^[a-f0-9]{64}$/.test(review.manifestSha256)) {
    errors.push({ code: 'PROVENANCE_MANIFEST_HASH', message: 'manifestSha256 must be a lowercase SHA-256.' });
  } else if (review.manifestSha256 !== dataset?.manifestSha256) {
    errors.push({ code: 'PROVENANCE_HASH_MISMATCH', message: 'The review manifest hash does not match the dataset.' });
  }
  if (!nonEmptyString(review.datasetFingerprint) || review.datasetFingerprint !== dataset?.fingerprint) {
    errors.push({ code: 'PROVENANCE_HASH_MISMATCH', message: 'The review dataset fingerprint does not match the dataset.' });
  }
  if (!inventoryMatches(review, dataset ?? { images: [] })) {
    errors.push({ code: 'PROVENANCE_HASH_MISMATCH', message: 'The review image inventory does not match the dataset image hashes.' });
  }
  const reviewer = review.reviewer;
  if (!reviewer || typeof reviewer !== 'object') {
    errors.push({ code: 'PROVENANCE_REVIEWER_MISSING', message: 'A reviewer identity is required.' });
  } else {
    if (!nonEmptyString(reviewer.id)) errors.push({ code: 'PROVENANCE_REVIEWER_MISSING', message: 'reviewer.id is required.' });
    if (!nonEmptyString(reviewer.role)) errors.push({ code: 'PROVENANCE_REVIEWER_ROLE', message: 'reviewer.role is required.' });
    if (!nonEmptyString(reviewer.institution)) errors.push({ code: 'PROVENANCE_REVIEWER_INSTITUTION', message: 'reviewer.institution is required.' });
    if (reviewer.independent !== true) errors.push({ code: 'PROVENANCE_INDEPENDENCE', message: 'reviewer.independent must be true.' });
    if (nonEmptyString(review.datasetCreatorId) && reviewer.id === review.datasetCreatorId) {
      errors.push({ code: 'PROVENANCE_SELF_REVIEW', message: 'The dataset creator cannot be the provenance reviewer.' });
    }
  }
  if (!nonEmptyString(review.datasetCreatorId)) {
    errors.push({ code: 'PROVENANCE_CREATOR_MISSING', message: 'datasetCreatorId is required for independence checking.' });
  }
  if (!isoDate(review.reviewDate) || !isoDate(review.expiresAt)) {
    errors.push({ code: 'PROVENANCE_DATES_INVALID', message: 'reviewDate and expiresAt must be YYYY-MM-DD dates.' });
  } else {
    if (review.reviewDate > now) errors.push({ code: 'PROVENANCE_REVIEW_DATE_FUTURE', message: 'The review date is in the future.' });
    if (review.expiresAt <= now) errors.push({ code: 'PROVENANCE_REVIEW_EXPIRED', message: 'The provenance review has expired.' });
  }
  if (!nonEmptyString(review.evidenceSource)) errors.push({ code: 'PROVENANCE_EVIDENCE_SOURCE', message: 'evidenceSource is required.' });
  if (!nonEmptyString(review.captureCustodyEvidence)) errors.push({ code: 'PROVENANCE_CUSTODY_EVIDENCE', message: 'captureCustodyEvidence is required.' });
  if (!nonEmptyString(review.deviceInstrument)) errors.push({ code: 'PROVENANCE_DEVICE_INSTRUMENT', message: 'deviceInstrument is required.' });
  if (!nonEmptyString(review.printingCopying)) errors.push({ code: 'PROVENANCE_PRINTING_COPYING', message: 'printingCopying is required.' });
  if (review.inspectedUnderlyingEvidence !== true) {
    errors.push({ code: 'PROVENANCE_INSPECTION_MISSING', message: 'The reviewer must confirm inspection of the underlying evidence.' });
  }
  if (!REVIEW_OUTCOMES.includes(review.outcome)) {
    errors.push({ code: 'PROVENANCE_OUTCOME_INVALID', message: 'outcome must be accepted or rejected.' });
  }
  if (!nonEmptyString(review.reason)) errors.push({ code: 'PROVENANCE_REASON_MISSING', message: 'A review reason is required.' });
  if (!Array.isArray(review.auditHistory) || review.auditHistory.length === 0) {
    errors.push({ code: 'PROVENANCE_AUDIT_HISTORY', message: 'auditHistory must contain at least one entry.' });
  }
  if (review.outcome === 'rejected' && errors.length === 0) {
    errors.push({ code: 'PROVENANCE_REVIEW_REJECTED', message: 'The reviewer rejected the provenance evidence.' });
  }
  return {
    ok: errors.length === 0,
    errors,
    reviewScope: review.reviewScope,
    testRecord: review.testRecord === true,
  };
}

export function evaluateInstitutionalGate({
  odText,
  checklistText,
  source = 'unknown',
} = {}) {
  const parsedRows = String(odText ?? '')
    .split(/\r?\n/)
    .filter((line) => line.startsWith('| OD-'))
    .map((line) => {
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
      return {
        id: cells[0] ?? '',
        answer: cells[4] ?? '',
        approver: cells[5] ?? '',
        date: cells[6] ?? '',
        status: (cells.at(-1) ?? '').replace(/`/g, ''),
      };
    });
  const total = parsedRows.length;
  const openCount = parsedRows.filter((row) => row.status === 'OPEN').length;
  const approvedCount = parsedRows.filter((row) => row.status === 'APPROVED').length;
  const notApplicableCount = parsedRows.filter((row) => row.status === 'NOT APPLICABLE').length;
  const releaseApproved = String(checklistText ?? '').includes(INSTITUTIONAL_RELEASE_APPROVED);
  const releaseBlocked = String(checklistText ?? '').includes(REAL_RELEASE_BLOCKED);
  const reasons = [];
  if (total !== 13) reasons.push(`Expected 13 OD rows; found ${total}.`);
  if (openCount > 0) reasons.push(`${openCount} OD decision(s) remain OPEN.`);
  if (approvedCount + notApplicableCount !== total) reasons.push('Every OD decision must be APPROVED or NOT APPLICABLE.');
  for (const row of parsedRows) {
    if (row.status === 'APPROVED') {
      if (!nonEmptyString(row.answer) || !nonEmptyString(row.approver) || !isoDate(row.date)) {
        reasons.push(`${row.id || 'OD row'} is APPROVED but lacks an owner answer, approver or YYYY-MM-DD approval date.`);
      }
    } else if (row.status === 'NOT APPLICABLE' && !nonEmptyString(row.answer)) {
      reasons.push(`${row.id || 'OD row'} is NOT APPLICABLE but lacks a recorded reason.`);
    } else if (!['OPEN', 'APPROVED', 'NOT APPLICABLE'].includes(row.status)) {
      reasons.push(`${row.id || 'OD row'} has an unrecognized status.`);
    }
  }
  if (!releaseApproved) reasons.push('No institutional release authorization marker was recorded.');
  if (releaseBlocked) reasons.push('The release checklist still contains COLLECTION RELEASE: BLOCKED.');
  const decision = tableField(checklistText, 'Decision');
  const reference = tableField(checklistText, 'Decision reference');
  const decisionDate = tableField(checklistText, 'Decision date');
  const approver = tableField(checklistText, 'Authorised approver name/designation');
  const signature = tableField(checklistText, 'Signature');
  const custodian = tableField(checklistText, 'Data Custodian confirmation');
  const releaseRecordOk = /APPROVE/i.test(decision)
    && !/PENDING/i.test(decision)
    && !isPending(reference)
    && isoDate(decisionDate)
    && !isPending(approver)
    && !isPending(signature)
    && !isPending(custodian);
  if (!releaseRecordOk) reasons.push('The release decision record is incomplete or still pending.');
  return {
    ok: total === 13
      && openCount === 0
      && approvedCount + notApplicableCount === total
      && reasons.length === 0
      && releaseApproved
      && !releaseBlocked,
    authoritative: false,
    source,
    total,
    openCount,
    approvedCount,
    notApplicableCount,
    releaseApproved: releaseApproved && !releaseBlocked && releaseRecordOk,
    odRegisterSha256: sha256Text(odText),
    releaseChecklistSha256: sha256Text(checklistText),
    reasons,
  };
}

export function readRealGovernanceDocuments() {
  const odText = fs.readFileSync(REAL_OD_PATH, 'utf8');
  const checklistText = fs.readFileSync(REAL_CHECKLIST_PATH, 'utf8');
  return {
    odText,
    checklistText,
    odRegisterSha256: sha256Text(odText),
    releaseChecklistSha256: sha256Text(checklistText),
  };
}

export function readRealInstitutionalGate() {
  const documents = readRealGovernanceDocuments();
  return evaluateInstitutionalGate({
    odText: documents.odText,
    checklistText: documents.checklistText,
    source: 'real_governance_files',
  });
}

function normaliseTrustAnchors(trustAnchors, allowTestAnchors) {
  if (!trustAnchors || typeof trustAnchors !== 'object' || Array.isArray(trustAnchors)) {
    return failure('unavailable', 'INSTITUTIONAL_TRUST_ANCHOR_MISSING', 'No institutional trust-anchor registry is available.');
  }
  if (trustAnchors.registryType !== INSTITUTIONAL_TRUST_ANCHOR_TYPE || trustAnchors.registryVersion !== INSTITUTIONAL_TRUST_ANCHOR_VERSION) {
    return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'The institutional trust-anchor registry has an invalid type or version.');
  }
  if (!Array.isArray(trustAnchors.issuers) || trustAnchors.issuers.length === 0) {
    return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_EMPTY', 'The institutional trust-anchor registry has no issuers.');
  }
  if (trustAnchors.revokedAuthorizationIds !== undefined && !Array.isArray(trustAnchors.revokedAuthorizationIds)) {
    return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'revokedAuthorizationIds must be an array.');
  }
  if (trustAnchors.revokedKeyIds !== undefined && !Array.isArray(trustAnchors.revokedKeyIds)) {
    return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'revokedKeyIds must be an array.');
  }
  const testAnchor = trustAnchors.issuers.some((issuer) => issuer?.testOnly === true
    || issuer?.environment === 'test'
    || /\b(TEST|SYNTHETIC|SIMULATION|MOCK)\b/i.test(`${issuer?.issuerId ?? ''} ${issuer?.name ?? ''} ${issuer?.keyId ?? ''}`));
  if (testAnchor && !allowTestAnchors) {
    return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_TEST_ONLY', 'Test-only trust anchors are not valid production trust anchors.');
  }
  for (const issuer of trustAnchors.issuers) {
    if (!issuer || typeof issuer !== 'object') {
      return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'A trust-anchor issuer entry is not an object.');
    }
    if (!nonEmptyString(issuer.issuerId) || !nonEmptyString(issuer.name) || !nonEmptyString(issuer.keyId)) {
      return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'A trust-anchor issuer is missing issuerId, name or keyId.');
    }
    if (issuer.algorithm !== INSTITUTIONAL_SIGNATURE_ALGORITHM) {
      return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'A trust-anchor issuer uses an unsupported algorithm.');
    }
    if (!nonEmptyString(issuer.publicKeyPem) || /PRIVATE KEY/i.test(issuer.publicKeyPem) || !/BEGIN PUBLIC KEY/.test(issuer.publicKeyPem)) {
      return failure('invalid', 'INSTITUTIONAL_KEY_INVALID', 'A trust-anchor issuer does not contain a public Ed25519 key.');
    }
    if (Array.isArray(trustAnchors.revokedKeyIds) && trustAnchors.revokedKeyIds.includes(issuer.keyId)) {
      return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_KEY_REVOKED', 'A trust-anchor issuer key has been revoked.');
    }
    if (issuer.keyFingerprint !== undefined) {
      if (!nonEmptyString(issuer.keyFingerprint) || !/^[a-f0-9]{64}$/.test(issuer.keyFingerprint)) {
        return failure('invalid', 'INSTITUTIONAL_KEY_FINGERPRINT', 'A trust-anchor issuer key fingerprint is invalid.');
      }
      let fingerprintKey;
      try {
        fingerprintKey = crypto.createPublicKey(issuer.publicKeyPem);
      } catch {
        return failure('invalid', 'INSTITUTIONAL_KEY_INVALID', 'A trust-anchor issuer public key is invalid.');
      }
      const der = fingerprintKey.export({ type: 'spki', format: 'der' });
      const fingerprint = crypto.createHash('sha256').update(der).digest('hex');
      if (fingerprint !== issuer.keyFingerprint) {
        return failure('invalid', 'INSTITUTIONAL_KEY_FINGERPRINT', 'A trust-anchor issuer key fingerprint does not match its public key.');
      }
    }
    if (!isoDate(issuer.notBefore) || !isoDate(issuer.notAfter)) {
      return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'A trust-anchor issuer has invalid validity dates.');
    }
    if (!Array.isArray(issuer.scopes) || !issuer.scopes.includes(INSTITUTIONAL_REQUIREMENT_SET)) {
      return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'A trust-anchor issuer is not scoped for P2.10.');
    }
    if (!allowTestAnchors && (issuer.testOnly === true || issuer.environment !== 'production' || issuer.revoked === true)) {
      return failure('invalid', 'INSTITUTIONAL_TRUST_ANCHOR_TEST_ONLY', 'A trust anchor is test-only, non-production or revoked.');
    }
  }
  return { ok: true, value: trustAnchors };
}

export function readProductionTrustAnchors() {
  const secure = readSecureTrustAnchorRegistry({
    registryPath: PRODUCTION_TRUST_ANCHOR_PATH,
    trustedRoot: PRODUCTION_TRUST_ROOT,
    requireProductionPath: true,
  });
  if (!secure.ok) return secure;
  const normalised = normaliseTrustAnchors(secure.value, false);
  if (!normalised.ok) return normalised;
  return { ...secure, ok: true, value: secure.value };
}

export function verifyInstitutionalAuthorization({
  approval,
  dataset,
  review,
  now = new Date().toISOString().slice(0, 10),
  trustAnchors,
  expectedGovernance,
  allowTestAnchors = false,
} = {}) {
  const anchors = normaliseTrustAnchors(trustAnchors, allowTestAnchors);
  if (!anchors.ok) return anchors;
  if (!approval || typeof approval !== 'object' || Array.isArray(approval)) {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_MALFORMED', 'No institutional authorization envelope was supplied.');
  }
  if (approval.authorizationType !== INSTITUTIONAL_AUTHORIZATION_TYPE || approval.authorizationVersion !== INSTITUTIONAL_AUTHORIZATION_VERSION) {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_MALFORMED', 'The institutional authorization type or version is invalid.');
  }
  if (!nonEmptyString(approval.authorizationId) || !approval.issuer || typeof approval.issuer !== 'object' || !approval.subject || typeof approval.subject !== 'object') {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_MALFORMED', 'The institutional authorization is missing identity, issuer or subject fields.');
  }
  if (!nonEmptyString(approval.issuer.id) || !nonEmptyString(approval.issuer.name) || !nonEmptyString(approval.issuer.keyId)) {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_MALFORMED', 'The institutional authorization issuer is incomplete.');
  }
  if (!approval.signature || typeof approval.signature !== 'object' || approval.signature.algorithm !== INSTITUTIONAL_SIGNATURE_ALGORITHM) {
    return failure('invalid', 'INSTITUTIONAL_SIGNATURE_INVALID', 'The institutional authorization has no valid Ed25519 signature.');
  }
  if (!nonEmptyString(approval.signature.keyId)
    || !nonEmptyString(approval.signature.value)
    || !/^[A-Za-z0-9_-]+$/.test(approval.signature.value)
    || approval.signature.keyId !== approval.issuer.keyId) {
    return failure('invalid', 'INSTITUTIONAL_SIGNATURE_INVALID', 'The institutional authorization signature identity is invalid.');
  }
  if (!isoDate(approval.approvedAt) || !isoDate(approval.notBefore) || !isoDate(approval.expiresAt)) {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_MALFORMED', 'The institutional authorization has invalid validity dates.');
  }
  if (approval.approvedAt > now || approval.notBefore > now) {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_NOT_YET_VALID', 'The institutional authorization is not yet valid.');
  }
  if (approval.expiresAt <= now) {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_EXPIRED', 'The institutional authorization has expired.');
  }
  const anchor = anchors.value.issuers.find((issuer) => issuer.keyId === approval.signature.keyId);
  if (!anchor || anchor.issuerId !== approval.issuer.id) {
    return failure('invalid', 'INSTITUTIONAL_ISSUER_UNKNOWN', 'The institutional authorization issuer is not a trusted anchor.');
  }
  if (anchor.revoked === true || (anchor.revokedAt && anchor.revokedAt <= now) || (anchors.value.revokedAuthorizationIds ?? []).includes(approval.authorizationId)) {
    return failure('invalid', 'INSTITUTIONAL_AUTHORIZATION_REVOKED', 'The institutional authorization or issuer has been revoked.');
  }
  if (anchor.notBefore > now || anchor.notAfter <= now) {
    return failure('invalid', 'INSTITUTIONAL_ISSUER_UNKNOWN', 'The institutional trust anchor is outside its validity period.');
  }
  if (!Array.isArray(anchor.scopes) || !anchor.scopes.includes(INSTITUTIONAL_REQUIREMENT_SET)) {
    return failure('invalid', 'INSTITUTIONAL_SCOPE_MISMATCH', 'The institutional trust anchor is not scoped for P2.10.');
  }
  if (!expectedGovernance || !nonEmptyString(expectedGovernance.odRegisterSha256) || !nonEmptyString(expectedGovernance.releaseChecklistSha256)) {
    return failure('invalid', 'INSTITUTIONAL_GOVERNANCE_MISMATCH', 'The current institutional governance documents are not available for binding.');
  }
  if (approval.subject.validationScope !== 'production') {
    return failure('invalid', 'INSTITUTIONAL_SCOPE_MISMATCH', 'The institutional authorization is not for production validation scope.');
  }
  if (approval.subject.requirementSet !== INSTITUTIONAL_REQUIREMENT_SET) {
    return failure('invalid', 'INSTITUTIONAL_REQUIREMENT_SET_MISMATCH', 'The institutional authorization is not for the P2.10 requirement set.');
  }
  if (approval.subject.evidenceClass !== EVIDENCE_CLASS_PHYSICAL || dataset?.evidenceClass !== EVIDENCE_CLASS_PHYSICAL) {
    return failure('invalid', 'INSTITUTIONAL_DATASET_MISMATCH', 'The institutional authorization is not for a physical-validation dataset.');
  }
  if (!review || review.reviewScope !== 'production' || review.testRecord === true || review.syntheticNotice === true) {
    return failure('invalid', 'INSTITUTIONAL_SCOPE_MISMATCH', 'The institutional authorization requires a non-test production provenance review.');
  }
  if (approval.subject.datasetIdentifier !== review.datasetIdentifier) {
    return failure('invalid', 'INSTITUTIONAL_DATASET_MISMATCH', 'The institutional authorization dataset identifier does not match the review.');
  }
  if (approval.subject.manifestSha256 !== dataset?.manifestSha256) {
    return failure('invalid', 'INSTITUTIONAL_MANIFEST_MISMATCH', 'The institutional authorization manifest hash does not match the dataset.');
  }
  if (approval.subject.datasetFingerprint !== dataset?.fingerprint) {
    return failure('invalid', 'INSTITUTIONAL_FINGERPRINT_MISMATCH', 'The institutional authorization dataset fingerprint does not match the dataset.');
  }
  if (approval.subject.odRegisterSha256 !== expectedGovernance.odRegisterSha256
    || approval.subject.releaseChecklistSha256 !== expectedGovernance.releaseChecklistSha256) {
    return failure('invalid', 'INSTITUTIONAL_GOVERNANCE_MISMATCH', 'The institutional authorization does not bind the current governance documents.');
  }
  let publicKey;
  try {
    publicKey = crypto.createPublicKey(anchor.publicKeyPem);
  } catch {
    return failure('invalid', 'INSTITUTIONAL_KEY_INVALID', 'The institutional trust-anchor public key is invalid.');
  }
  if (publicKey.asymmetricKeyType !== 'ed25519') {
    return failure('invalid', 'INSTITUTIONAL_KEY_INVALID', 'The institutional trust-anchor key is not Ed25519.');
  }
  let signatureOk = false;
  try {
    signatureOk = crypto.verify(
      null,
      Buffer.from(canonicalAuthorizationPayload(approval), 'utf8'),
      publicKey,
      Buffer.from(approval.signature.value, 'base64url'),
    );
  } catch {
    signatureOk = false;
  }
  if (!signatureOk) {
    return failure('invalid', 'INSTITUTIONAL_SIGNATURE_INVALID', 'The institutional authorization signature did not verify against the trusted anchor.');
  }
  return {
    ok: true,
    status: 'verified',
    source: 'institutional_trust_anchor',
    authorizationId: approval.authorizationId,
    issuerId: approval.issuer.id,
    keyId: approval.signature.keyId,
    reasons: [],
  };
}

export function verifyProductionInstitutionalAuthorization({
  approval,
  dataset,
  review,
} = {}) {
  const now = new Date().toISOString().slice(0, 10);
  if (testModeActive()) {
    return failure('unavailable', 'INSTITUTIONAL_TEST_MODE_REJECTED', 'Test-mode configuration is not valid for production institutional authorization.');
  }
  const anchors = readProductionTrustAnchors();
  if (!anchors.ok) return anchors;
  const documents = readRealGovernanceDocuments();
  const governance = evaluateInstitutionalGate({
    odText: documents.odText,
    checklistText: documents.checklistText,
    source: 'real_governance_files',
  });
  if (!governance.ok) {
    return failure('invalid', 'INSTITUTIONAL_GOVERNANCE_PENDING', `Real institutional governance is not approved: ${governance.reasons.join(' ')}`, {
      governance,
    });
  }
  return verifyInstitutionalAuthorization({
    approval,
    dataset,
    review,
    now,
    trustAnchors: anchors.value,
    expectedGovernance: documents,
    allowTestAnchors: false,
  });
}

export function evaluateTechnicalPreflight(preflight) {
  if (preflight?.ok === true) {
    return {
      state: STATES.TECHNICAL_PREFLIGHT_PASSED,
      reasons: ['Software corpus checks passed; this is not physical validation.'],
    };
  }
  return {
    state: STATES.TECHNICAL_PREFLIGHT_FAILED,
    reasons: ['Technical corpus preflight did not pass.'],
  };
}

export function evaluatePhysicalValidation({
  scope = 'synthetic_test',
  preflight,
  review,
  dataset,
  now = new Date().toISOString().slice(0, 10),
  authorization = null,
  allowTestRecord = false,
} = {}) {
  const technical = evaluateTechnicalPreflight(preflight);
  if (technical.state !== STATES.TECHNICAL_PREFLIGHT_PASSED) return technical;
  if (!review) {
    return { state: STATES.PROVENANCE_REVIEW_PENDING, reasons: ['No human provenance review record exists.'] };
  }
  const reviewResult = validateProvenanceReview({ review, dataset, now, allowTestRecord });
  if (!reviewResult.ok) {
    return { state: STATES.PROVENANCE_REVIEW_REJECTED, reasons: reviewResult.errors.map((item) => `${item.code}: ${item.message}`) };
  }
  if (scope !== 'production' || reviewResult.reviewScope !== 'production') {
    return {
      state: STATES.PROVENANCE_REVIEW_ACCEPTED,
      reasons: ['Provenance review accepted for the declared scope; physical validation still requires production scope and institutional authorization.'],
    };
  }
  if (reviewResult.testRecord) {
    return {
      state: STATES.INSTITUTIONAL_APPROVAL_PENDING,
      authorizationStatus: 'unavailable',
      reasons: ['Synthetic test provenance records cannot produce physical-validation acceptance.'],
    };
  }
  const authorizationResult = verifyProductionInstitutionalAuthorization({ approval: authorization, dataset, review });
  if (!authorizationResult.ok) {
    return {
      state: STATES.INSTITUTIONAL_APPROVAL_PENDING,
      authorizationStatus: authorizationResult.status ?? 'unavailable',
      reasons: authorizationResult.reasons.map((item) => `${item.code}: ${item.message}`),
    };
  }
  return {
    state: STATES.PHYSICAL_VALIDATION_ACCEPTED,
    authorizationStatus: 'verified',
    authorizationId: authorizationResult.authorizationId,
    issuerId: authorizationResult.issuerId,
    reasons: ['Technical preflight, independent human provenance review and cryptographically verified institutional authorization all passed.'],
  };
}
