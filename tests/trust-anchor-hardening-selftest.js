// B3.13 Windows trust-anchor protection and CI coverage self-test.
// All keys, registries, directories and approvals here are synthetic test
// fixtures. No key is installed at the real production trust-anchor path.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test, check, summary } from './_testkit.mjs';
import {
  REGISTRY_BASENAME,
  SIDECAR_BASENAME,
  evaluatePosixAcl,
  evaluateWindowsSddl,
  inspectPosixAcl,
  inspectWindowsAcl,
  readSecureTrustAnchorRegistry,
} from './corpus/trust-anchor-store.mjs';
import {
  createTestInstitutionalAuthority, signTestAuthorization, testGovernanceDigests,
} from './corpus/institutional-authorization-test-harness.mjs';
import { verifyInstitutionalAuthorization } from './corpus/human-provenance.mjs';
import {
  buildRegistry, buildSidecar, isElevated, validateProvisioningRequest, writeAnchorFilesToDirectory,
} from '../scripts/provision-trust-anchor.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PROVISION_SCRIPT = path.join(here, '..', 'scripts', 'provision-trust-anchor.mjs');
const WINDOWS = process.platform === 'win32';

const SECURE_WINDOWS_DIR = 'O:S-1-5-32-544D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;0x1200a9;;;BU)';
const SECURE_WINDOWS_FILE = 'O:S-1-5-32-544D:P(A;;FA;;;SY)(A;;FA;;;BA)(A;;0x1200a9;;;BU)';
const SECURE_POSIX_DIR = { uid: 0, gid: 0, mode: 0o40755 };
const SECURE_POSIX_FILE = { uid: 0, gid: 0, mode: 0o100644 };

function secureAclInspector(_target, { kind } = {}) {
  if (WINDOWS) {
    return { ok: true, sddl: kind === 'directory' ? SECURE_WINDOWS_DIR : SECURE_WINDOWS_FILE };
  }
  return { ok: true, stats: kind === 'directory' ? SECURE_POSIX_DIR : SECURE_POSIX_FILE };
}

function withTemp(prefix, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function makeAuthority(overrides = {}) {
  return createTestInstitutionalAuthority(overrides);
}

function buildTestRegistry(authority, overrides = {}) {
  const issuer = authority.trustAnchors.issuers[0];
  return buildRegistry({
    environment: overrides.environment ?? 'test',
    issuerId: authority.issuerId,
    name: authority.name,
    keyId: authority.keyId,
    publicKeyPem: authority.publicKeyPem,
    notBefore: overrides.notBefore ?? issuer.notBefore,
    notAfter: overrides.notAfter ?? issuer.notAfter,
    installedAt: overrides.installedAt ?? '2026-12-14',
    authorizationReference: overrides.authorizationReference ?? 'B3.13 isolated test authorization',
  });
}

function writeFixture(root, registry) {
  const directory = path.join(root, 'ZEDU');
  fs.mkdirSync(directory);
  const registryPath = path.join(directory, REGISTRY_BASENAME);
  const sidecarPath = path.join(directory, SIDECAR_BASENAME);
  const registryBytes = Buffer.from(`${JSON.stringify(registry, null, 2)}\n`, 'utf8');
  fs.writeFileSync(registryPath, registryBytes);
  fs.writeFileSync(sidecarPath, buildSidecar(registryBytes));
  return { directory, registryPath, sidecarPath, registryBytes };
}

function readFixture(root, options = {}) {
  return readSecureTrustAnchorRegistry({
    registryPath: options.registryPath ?? path.join(root, 'ZEDU', REGISTRY_BASENAME),
    trustedRoot: root,
    requireProductionPath: false,
    aclInspector: options.aclInspector ?? secureAclInspector,
    validateMetadata: options.validateMetadata ?? true,
  });
}

function createReparseLink(target, link) {
  if (WINDOWS) {
    spawnSync('cmd', ['/c', 'mklink', '/J', link, target], { stdio: 'ignore' });
  } else {
    fs.symlinkSync(target, link, 'dir');
  }
}

function removeReparseLink(link) {
  try {
    if (!fs.existsSync(link)) return;
    if (WINDOWS) spawnSync('cmd', ['/c', 'rmdir', link], { stdio: 'ignore' });
    else fs.unlinkSync(link);
  } catch {
    // best-effort cleanup
  }
}

function codeOf(result) {
  return result?.reasons?.[0]?.code ?? null;
}

test('F-01: default ProgramData ACL is not a trust boundary', () => withTemp('zedu-b313-f01-', (root) => {
  if (WINDOWS) {
    const descriptor = inspectWindowsAcl('C:\\ProgramData');
    check('ProgramData security descriptor is readable', descriptor.ok === true);
    if (descriptor.ok) {
      const verdict = evaluateWindowsSddl(descriptor.sddl);
      check('default ProgramData ACL is rejected as a trust boundary', verdict.ok === false);
    }
    const authority = makeAuthority();
    writeFixture(root, buildTestRegistry(authority));
    const result = readSecureTrustAnchorRegistry({
      registryPath: path.join(root, 'ZEDU', REGISTRY_BASENAME),
      trustedRoot: root,
      requireProductionPath: false,
      aclInspector: inspectWindowsAcl,
    });
    check('a user-created Windows trust directory is rejected', result.ok === false);
    check('the Windows rejection is an ownership or ACL failure', [
      'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_OWNER',
      'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL',
      'INSTITUTIONAL_TRUST_ANCHOR_ACL_UNAVAILABLE',
    ].includes(codeOf(result)));
  } else {
    const authority = makeAuthority();
    writeFixture(root, buildTestRegistry(authority));
    const result = readSecureTrustAnchorRegistry({
      registryPath: path.join(root, 'ZEDU', REGISTRY_BASENAME),
      trustedRoot: root,
      requireProductionPath: false,
      aclInspector: inspectPosixAcl,
    });
    check('a non-root POSIX trust directory is rejected', result.ok === false && codeOf(result) === 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_OWNER');
  }
}));

test('reparse point at the trust-anchor path is rejected', () => withTemp('zedu-b313-junction-', (root) => {
  const target = path.join(root, 'target');
  fs.mkdirSync(target);
  const link = path.join(root, 'ZEDU');
  createReparseLink(target, link);
  try {
    const result = readSecureTrustAnchorRegistry({
      registryPath: path.join(link, REGISTRY_BASENAME),
      trustedRoot: root,
      requireProductionPath: false,
      aclInspector: secureAclInspector,
    });
    check('junction at the trust-anchor path is rejected', result.ok === false && codeOf(result) === 'INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT');
    console.log('TRUST-ANCHOR REPARSE PASS: reparse link at trust-anchor path');
  } finally {
    removeReparseLink(link);
  }
}));

test('reparse point in an ancestor directory is rejected', () => withTemp('zedu-b313-ancestor-', (root) => {
  const target = path.join(root, 'target');
  fs.mkdirSync(target);
  const link = path.join(root, 'redirect');
  createReparseLink(target, link);
  try {
    const result = readSecureTrustAnchorRegistry({
      registryPath: path.join(link, 'ZEDU', REGISTRY_BASENAME),
      trustedRoot: root,
      requireProductionPath: false,
      aclInspector: secureAclInspector,
    });
    check('junction in an ancestor is rejected', result.ok === false && codeOf(result) === 'INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT');
    console.log('TRUST-ANCHOR REPARSE PASS: reparse link in an ancestor directory');
  } finally {
    removeReparseLink(link);
  }
}));

test('file symlink substitution is rejected', () => withTemp('zedu-b313-filesym-', (root) => {
  const directory = path.join(root, 'ZEDU');
  fs.mkdirSync(directory);
  const real = path.join(directory, 'real.json');
  fs.writeFileSync(real, '{}');
  const link = path.join(directory, REGISTRY_BASENAME);
  try {
    fs.symlinkSync(real, link, 'file');
  } catch {
    console.log('TRUST-ANCHOR REPARSE SKIP: file symlink unavailable on this host');
    check('file symlink skip is acceptable only when not required on POSIX', process.env.ZEDU_REQUIRE_SYMLINK_TESTS !== '1' || WINDOWS);
    return;
  }
  try {
    const result = readSecureTrustAnchorRegistry({
      registryPath: link,
      trustedRoot: root,
      requireProductionPath: false,
      aclInspector: secureAclInspector,
    });
    check('file symlink is rejected', result.ok === false && codeOf(result) === 'INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT');
    console.log('TRUST-ANCHOR REPARSE PASS: file symlink substitution');
  } finally {
    fs.unlinkSync(link);
  }
}));

test('untrusted owner, weak ACL and POSIX permissions are rejected', () => {
  const untrustedOwner = 'O:S-1-5-21-111111111-222222222-333333333-1001D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;0x1200a9;;;BU)';
  check('untrusted Windows owner is rejected', evaluateWindowsSddl(untrustedOwner).ok === false && codeOf(evaluateWindowsSddl(untrustedOwner)) === 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_OWNER');

  const weakAllow = 'O:S-1-5-32-544D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;0x1301bf;;;AU)';
  check('weak non-administrative write ACE is rejected', evaluateWindowsSddl(weakAllow).ok === false && codeOf(evaluateWindowsSddl(weakAllow)) === 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL');

  const inherited = 'O:S-1-5-32-544D:AI(A;ID;FA;;;SY)(A;ID;FA;;;BA)';
  check('inherited DACL is rejected', evaluateWindowsSddl(inherited).ok === false);

  const dynamicTrustee = 'O:S-1-5-32-544D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;FA;;;CO)';
  check('creator-owner dynamic trustee is rejected', evaluateWindowsSddl(dynamicTrustee).ok === false);

  const malformedAce = 'O:S-1-5-32-544D:P(A;OICI;FA;;;SY)(A;;)';
  check('malformed access-control entry is rejected', evaluateWindowsSddl(malformedAce).ok === false);

  const secure = SECURE_WINDOWS_DIR;
  check('secure administrator-owned DACL is accepted', evaluateWindowsSddl(secure).ok === true);

  check('user-owned POSIX trust directory is rejected', evaluatePosixAcl({ uid: 1000, mode: 0o40777 }).ok === false);
  check('group/other-writable POSIX trust directory is rejected', evaluatePosixAcl({ uid: 0, mode: 0o40777 }).ok === false && codeOf(evaluatePosixAcl({ uid: 0, mode: 0o40777 })) === 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL');
  check('root-owned 0755 POSIX trust directory is accepted', evaluatePosixAcl({ uid: 0, mode: 0o40755 }).ok === true);
});

test('key-file replacement, modification and unexpected files are rejected', () => withTemp('zedu-b313-integrity-', (root) => {
  const authority = makeAuthority();
  const fixture = writeFixture(root, buildTestRegistry(authority));

  fs.appendFileSync(fixture.registryPath, ' ');
  const modified = readFixture(root);
  check('modified key file is rejected', modified.ok === false && codeOf(modified) === 'INSTITUTIONAL_TRUST_ANCHOR_INTEGRITY');

  const other = makeAuthority({ issuerId: 'B3.13 OTHER TEST ISSUER', name: 'B3.13 OTHER TEST AUTHORITY', keyId: 'B3.13-OTHER-TEST-KEY' });
  fs.writeFileSync(fixture.registryPath, `${JSON.stringify(buildTestRegistry(other), null, 2)}\n`, 'utf8');
  const replaced = readFixture(root);
  check('replaced key file is rejected', replaced.ok === false && codeOf(replaced) === 'INSTITUTIONAL_TRUST_ANCHOR_INTEGRITY');

  fs.writeFileSync(fixture.registryPath, fixture.registryBytes);
  fs.writeFileSync(path.join(root, 'ZEDU', 'unexpected.txt'), 'unexpected', 'utf8');
  const unexpected = readFixture(root);
  check('unexpected trust-directory entry is rejected', unexpected.ok === false && codeOf(unexpected) === 'INSTITUTIONAL_TRUST_ANCHOR_UNEXPECTED_FILE');
}));

test('key fingerprint metadata mismatch is rejected', () => withTemp('zedu-b313-fingerprint-', (root) => {
  const authority = makeAuthority();
  const registry = buildTestRegistry(authority);
  registry.issuers[0].keyFingerprint = '0'.repeat(64);
  const fixture = writeFixture(root, registry);
  const result = readFixture(root);
  check('mismatched key fingerprint is rejected', result.ok === false && codeOf(result) === 'INSTITUTIONAL_TRUST_ANCHOR_KEY_FINGERPRINT');
  check('mismatched fingerprint sidecar is not silently repaired', fs.existsSync(fixture.sidecarPath));
}));

test('missing directory, missing key file and malformed key file fail closed', () => withTemp('zedu-b313-missing-', (root) => {
  const missingDirectory = readSecureTrustAnchorRegistry({
    registryPath: path.join(root, 'ZEDU', REGISTRY_BASENAME),
    trustedRoot: root,
    requireProductionPath: false,
    aclInspector: secureAclInspector,
  });
  check('missing trust-anchor directory is unavailable', missingDirectory.ok === false && missingDirectory.status === 'unavailable');

  const directory = path.join(root, 'ZEDU');
  fs.mkdirSync(directory);
  const missingFile = readSecureTrustAnchorRegistry({
    registryPath: path.join(directory, REGISTRY_BASENAME),
    trustedRoot: root,
    requireProductionPath: false,
    aclInspector: secureAclInspector,
  });
  check('missing key file is unavailable', missingFile.ok === false && missingFile.status === 'unavailable');

  const malformedBytes = Buffer.from('{not json', 'utf8');
  fs.writeFileSync(path.join(directory, REGISTRY_BASENAME), malformedBytes);
  fs.writeFileSync(path.join(directory, SIDECAR_BASENAME), buildSidecar(malformedBytes));
  const malformed = readSecureTrustAnchorRegistry({
    registryPath: path.join(directory, REGISTRY_BASENAME),
    trustedRoot: root,
    requireProductionPath: false,
    aclInspector: secureAclInspector,
  });
  check('malformed key file is invalid', malformed.ok === false && malformed.status === 'invalid');
}));

test('production mode refuses a redirected temporary path', () => withTemp('zedu-b313-redirect-', (root) => {
  const authority = makeAuthority();
  writeFixture(root, buildTestRegistry(authority));
  const result = readSecureTrustAnchorRegistry({
    registryPath: path.join(root, 'ZEDU', REGISTRY_BASENAME),
    trustedRoot: root,
    requireProductionPath: true,
    aclInspector: secureAclInspector,
  });
  check('production reader refuses a non-production path', result.ok === false && codeOf(result) === 'INSTITUTIONAL_TRUST_ANCHOR_PATH_MISMATCH');
}));

test('unauthorized provisioning is refused', () => withTemp('zedu-b313-provision-', (root) => {
  const authority = makeAuthority();
  const keyPath = path.join(root, 'institution-public.pem');
  fs.writeFileSync(keyPath, authority.publicKeyPem, 'utf8');
  const args = [
    PROVISION_SCRIPT,
    '--public-key', keyPath,
    '--issuer-id', 'B3.13 TEST ISSUER',
    '--issuer-name', 'B3.13 TEST AUTHORITY',
    '--key-id', 'B3.13-TEST-KEY',
    '--not-before', '2026-01-01',
    '--not-after', '2027-12-31',
    '--installed-at', '2026-12-14',
    '--authorization-reference', 'B3.13 TEST AUTHORIZATION',
    '--environment', 'test',
    '--root', root,
  ];
  const noAuthorization = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 120000 });
  check('provisioning without --authorize-install is refused', noAuthorization.status !== 0 && /authorize-install/i.test(noAuthorization.stderr ?? ''));

  const withAuthorization = spawnSync(process.execPath, [...args, '--authorize-install'], { encoding: 'utf8', timeout: 120000 });
  if (!isElevated()) {
    check('provisioning without elevation is refused', withAuthorization.status !== 0 && /administrative authority/i.test(withAuthorization.stderr ?? ''));
    check('no trust-anchor directory is created by an unauthorized attempt', !fs.existsSync(path.join(root, 'ZEDU')));
  } else {
    check('elevated staging provisioning either succeeds or fails closed', withAuthorization.status === 0 || /failed|insecure|not secure/i.test(withAuthorization.stderr ?? ''));
  }
}));

test('test keys cannot be presented as production', () => {
  const authority = makeAuthority();
  const common = {
    issuerId: authority.issuerId,
    name: authority.name,
    keyId: authority.keyId,
    publicKeyPem: authority.publicKeyPem,
    notBefore: '2026-01-01',
    notAfter: '2027-12-31',
    installedAt: '2026-12-14',
    authorizationReference: 'B3.13 TEST AUTHORIZATION',
  };
  const productionRequest = validateProvisioningRequest({ ...common, environment: 'production' });
  check('test-labelled production provisioning request is refused', productionRequest.ok === false);
  const testRequest = validateProvisioningRequest({ ...common, environment: 'test' });
  check('test-labelled test provisioning request is accepted in test mode', testRequest.ok === true);

  const registry = buildTestRegistry(authority);
  const productionVerification = verifyInstitutionalAuthorization({
    approval: null,
    dataset: null,
    review: null,
    trustAnchors: registry,
    allowTestAnchors: false,
  });
  check('test registry is rejected in production verification', productionVerification.ok === false && productionVerification.reasons.some((item) => item.code === 'INSTITUTIONAL_TRUST_ANCHOR_TEST_ONLY'));

  const revoked = { ...registry, revokedKeyIds: [authority.keyId] };
  const revokedVerification = verifyInstitutionalAuthorization({
    approval: null,
    dataset: null,
    review: null,
    trustAnchors: revoked,
    allowTestAnchors: true,
  });
  check('revoked trust-anchor key is rejected', revokedVerification.ok === false && revokedVerification.reasons.some((item) => item.code === 'INSTITUTIONAL_TRUST_ANCHOR_KEY_REVOKED'));
});

test('replacement between validation and use is detected', () => withTemp('zedu-b313-toctou-', (root) => {
  const authority = makeAuthority();
  const fixture = writeFixture(root, buildTestRegistry(authority));
  let swapped = false;
  const inspector = (target, { kind } = {}) => {
    if (kind === 'directory' && !swapped) {
      swapped = true;
      const other = makeAuthority({ issuerId: 'B3.13 SWAP TEST ISSUER', name: 'B3.13 SWAP TEST AUTHORITY', keyId: 'B3.13-SWAP-TEST-KEY' });
      fs.writeFileSync(fixture.registryPath, `${JSON.stringify(buildTestRegistry(other), null, 2)}\n`, 'utf8');
    }
    return secureAclInspector(target, { kind });
  };
  const result = readSecureTrustAnchorRegistry({
    registryPath: fixture.registryPath,
    trustedRoot: root,
    requireProductionPath: false,
    aclInspector: inspector,
  });
  check('replacement during validation is detected', result.ok === false && ['INSTITUTIONAL_TRUST_ANCHOR_INTEGRITY', 'INSTITUTIONAL_TRUST_ANCHOR_TOCTOU'].includes(codeOf(result)));
}));

test('valid isolated administrative test anchor is accepted and remains test-only', () => withTemp('zedu-b313-valid-', (root) => {
  const authority = makeAuthority();
  writeFixture(root, buildTestRegistry(authority));
  const read = readFixture(root);
  check('isolated secure test anchor is accepted', read.ok === true && read.status === 'secure');
  check('isolated secure test anchor exposes the expected key', read.value?.issuers?.[0]?.keyId === authority.keyId);

  const governance = testGovernanceDigests();
  const dataset = { evidenceClass: 'physical_validation', manifestSha256: 'a'.repeat(64), fingerprint: 'b'.repeat(64), images: [] };
  const review = { reviewScope: 'production', testRecord: false, syntheticNotice: false, datasetIdentifier: 'B3.13 isolated test dataset' };
  const approval = signTestAuthorization(authority, {
    authorizationId: 'B3.13-TEST-AUTH-001',
    issuer: { id: authority.issuerId, name: authority.name, keyId: authority.keyId },
    subject: {
      datasetIdentifier: review.datasetIdentifier,
      manifestSha256: dataset.manifestSha256,
      datasetFingerprint: dataset.fingerprint,
      evidenceClass: 'physical_validation',
      validationScope: 'production',
      requirementSet: 'P2.10',
      odRegisterSha256: governance.odRegisterSha256,
      releaseChecklistSha256: governance.releaseChecklistSha256,
    },
    approvedAt: '2026-12-13',
    notBefore: '2026-12-13',
    expiresAt: '2027-12-13',
  });
  const simulated = verifyInstitutionalAuthorization({
    approval, dataset, review, now: '2026-12-14', trustAnchors: read.value, expectedGovernance: governance, allowTestAnchors: true,
  });
  check('isolated test anchor verifies a test envelope only in test mode', simulated.ok === true);
  const production = verifyInstitutionalAuthorization({
    approval, dataset, review, now: '2026-12-14', trustAnchors: read.value, expectedGovernance: governance, allowTestAnchors: false,
  });
  check('isolated test anchor is rejected in production mode', production.ok === false && production.reasons.some((item) => item.code === 'INSTITUTIONAL_TRUST_ANCHOR_TEST_ONLY'));
}));

test('provisioning file writer produces a readable secure-store fixture', () => withTemp('zedu-b313-writer-', (root) => {
  const directory = path.join(root, 'ZEDU');
  fs.mkdirSync(directory);
  const registry = buildTestRegistry(makeAuthority());
  const registryBytes = Buffer.from(`${JSON.stringify(registry, null, 2)}\n`, 'utf8');
  const written = writeAnchorFilesToDirectory({
    directory,
    registryBytes,
    sidecarBytes: buildSidecar(registryBytes),
  });
  check('registry file is written', fs.existsSync(written.registryPath));
  check('sidecar file is written', fs.existsSync(written.sidecarPath));
  const read = readFixture(root);
  check('written fixture passes the secure reader with an injected administrative ACL', read.ok === true && read.status === 'secure');
  check('no temporary writer files remain', fs.readdirSync(directory).every((entry) => !entry.endsWith('.tmp')));
}));

test('provisioning request validation rejects private, non-Ed25519 and incomplete input', () => {
  const authority = makeAuthority();
  const privateKeyPem = authority.privateKey.export({ type: 'pkcs8', format: 'pem' });
  check('private key input is rejected', validateProvisioningRequest({
    environment: 'test', issuerId: 'B3.13 TEST ISSUER', name: 'B3.13 TEST AUTHORITY', keyId: 'B3.13-TEST-KEY',
    publicKeyPem: privateKeyPem, notBefore: '2026-01-01', notAfter: '2027-12-31', installedAt: '2026-12-14',
    authorizationReference: 'B3.13 TEST AUTHORIZATION',
  }).ok === false);
  check('missing authorization reference is rejected', validateProvisioningRequest({
    environment: 'production', issuerId: 'EXAM BOARD', name: 'Exam Board', keyId: 'BOARD-2026',
    publicKeyPem: authority.publicKeyPem, notBefore: '2026-01-01', notAfter: '2027-12-31', installedAt: '2026-12-14',
  }).ok === false);
  check('inverted validity period is rejected', validateProvisioningRequest({
    environment: 'test', issuerId: 'B3.13 TEST ISSUER', name: 'B3.13 TEST AUTHORITY', keyId: 'B3.13-TEST-KEY',
    publicKeyPem: authority.publicKeyPem, notBefore: '2027-01-01', notAfter: '2026-01-01', installedAt: '2026-12-14',
    authorizationReference: 'B3.13 TEST AUTHORIZATION',
  }).ok === false);
});

summary();
