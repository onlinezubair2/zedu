// B3.11 test-only institutional authorization harness.
// This module is never imported by production entry points. It generates an
// ephemeral Ed25519 authority in memory and marks every anchor as test-only.
import crypto from 'node:crypto';
import {
  INSTITUTIONAL_AUTHORIZATION_TYPE, INSTITUTIONAL_AUTHORIZATION_VERSION,
  INSTITUTIONAL_REQUIREMENT_SET, INSTITUTIONAL_SIGNATURE_ALGORITHM,
  INSTITUTIONAL_TRUST_ANCHOR_TYPE, INSTITUTIONAL_TRUST_ANCHOR_VERSION,
  TEST_AUTHORIZATION_RESULT, canonicalAuthorizationPayload,
  verifyInstitutionalAuthorization,
} from './human-provenance.mjs';

export function createTestInstitutionalAuthority({
  issuerId = 'B3.11 TEST ISSUER',
  name = 'B3.11 TEST INSTITUTIONAL AUTHORITY',
  keyId = 'B3.11-TEST-KEY-001',
  notBefore = '2026-01-01',
  notAfter = '2027-12-31',
} = {}) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' });
  const trustAnchors = {
    registryType: INSTITUTIONAL_TRUST_ANCHOR_TYPE,
    registryVersion: INSTITUTIONAL_TRUST_ANCHOR_VERSION,
    issuers: [{
      issuerId,
      name,
      keyId,
      algorithm: INSTITUTIONAL_SIGNATURE_ALGORITHM,
      publicKeyPem,
      environment: 'test',
      testOnly: true,
      notBefore,
      notAfter,
      scopes: [INSTITUTIONAL_REQUIREMENT_SET],
      revoked: false,
    }],
    revokedAuthorizationIds: [],
  };
  return {
    issuerId,
    name,
    keyId,
    publicKeyPem,
    privateKey,
    trustAnchors,
  };
}

export function signTestAuthorization(authority, payload) {
  const unsigned = {
    authorizationType: INSTITUTIONAL_AUTHORIZATION_TYPE,
    authorizationVersion: INSTITUTIONAL_AUTHORIZATION_VERSION,
    ...payload,
  };
  const signature = crypto.sign(
    null,
    Buffer.from(canonicalAuthorizationPayload(unsigned), 'utf8'),
    authority.privateKey,
  ).toString('base64url');
  return {
    ...unsigned,
    signature: {
      algorithm: INSTITUTIONAL_SIGNATURE_ALGORITHM,
      keyId: authority.keyId,
      value: signature,
    },
  };
}

export function verifyTestAuthorization({
  authority,
  approval,
  dataset,
  review,
  now = new Date().toISOString().slice(0, 10),
  expectedGovernance,
  trustAnchors = authority.trustAnchors,
}) {
  const result = verifyInstitutionalAuthorization({
    approval,
    dataset,
    review,
    now,
    trustAnchors,
    expectedGovernance,
    allowTestAnchors: true,
  });
  if (!result.ok) return result;
  return {
    ...result,
    status: 'test_verified',
    state: TEST_AUTHORIZATION_RESULT,
    testOnly: true,
  };
}

export function testGovernanceDigests({ od = 'B3.11 test OD register', checklist = 'B3.11 test release checklist' } = {}) {
  return {
    odRegisterSha256: crypto.createHash('sha256').update(od).digest('hex'),
    releaseChecklistSha256: crypto.createHash('sha256').update(checklist).digest('hex'),
  };
}
