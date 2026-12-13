// B3.13 explicit institutional trust-anchor provisioning.
//
// This tool never generates an institutional key. It accepts an Ed25519 public
// key through an independently verified institutional process, requires
// administrative authority, creates the fixed trust-anchor directory with an
// administrator-owned protected DACL, writes the registry and its SHA-256
// sidecar, and verifies the result with the production reader.
//
// Usage:
//   node scripts/provision-trust-anchor.mjs \
//     --public-key <institution-public-key.pem> \
//     --issuer-id <issuer-id> --issuer-name <issuer-name> --key-id <key-id> \
//     --not-before YYYY-MM-DD --not-after YYYY-MM-DD --installed-at YYYY-MM-DD \
//     --authorization-reference <institutional-authorization-reference> \
//     --authorize-install
//
//   node scripts/provision-trust-anchor.mjs --revoke-authorization <id> --authorize-install
//   node scripts/provision-trust-anchor.mjs --revoke-key <keyId> --authorize-install
//   node scripts/provision-trust-anchor.mjs --replace-key <oldKeyId> --public-key <new.pem> ... --authorize-install
//
// --root is an explicit staging/test override. It is never honored by the
// production reader and is refused for a production installation.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import {
  REGISTRY_BASENAME,
  SIDECAR_BASENAME,
  assertNoReparsePath,
  defaultTrustDir,
  defaultTrustRoot,
  evaluatePosixAcl,
  evaluateWindowsSddl,
  inspectAcl,
  readSecureTrustAnchorRegistry,
  sha256Hex,
} from '../tests/corpus/trust-anchor-store.mjs';

export const PROVISIONING_RESULT = Object.freeze({
  OK: 'provisioned',
  NOT_ELEVATED: 'not_elevated',
  INVALID: 'invalid',
  INSECURE: 'insecure',
});

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isoDate(value) {
  return nonEmptyString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function samePath(a, b) {
  const normalize = (value) => {
    const resolved = path.resolve(value);
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  };
  return normalize(a) === normalize(b);
}

function decodeWhoami(buffer) {
  if (buffer.length > 2 && buffer[1] === 0) return buffer.toString('utf16le');
  return buffer.toString('utf8');
}

export function isElevated() {
  if (process.platform !== 'win32') {
    return typeof process.getuid === 'function' && process.getuid() === 0;
  }
  try {
    const raw = execFileSync('whoami', ['/groups'], {
      windowsHide: true,
      timeout: 10000,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const text = decodeWhoami(raw);
    return /S-1-16-12288|S-1-16-16384/.test(text)
      || /High Mandatory Level|System Mandatory Level/i.test(text);
  } catch {
    return false;
  }
}

export function validateProvisioningRequest({
  environment = 'production',
  issuerId,
  name,
  keyId,
  publicKeyPem,
  notBefore,
  notAfter,
  installedAt,
  authorizationReference,
} = {}) {
  const reasons = [];
  if (!['production', 'test'].includes(environment)) {
    reasons.push('environment must be production or test.');
  }
  if (!nonEmptyString(issuerId) || !nonEmptyString(name) || !nonEmptyString(keyId)) {
    reasons.push('issuerId, issuer name and keyId are required.');
  }
  if (!isoDate(notBefore) || !isoDate(notAfter)) {
    reasons.push('notBefore and notAfter must be YYYY-MM-DD dates.');
  } else if (notBefore > notAfter) {
    reasons.push('notBefore must not be after notAfter.');
  }
  if (!isoDate(installedAt)) {
    reasons.push('installedAt must be a YYYY-MM-DD date.');
  }
  if (!nonEmptyString(authorizationReference)) {
    reasons.push('An institutional authorization reference is required.');
  }
  if (environment === 'production') {
    const identityText = `${issuerId ?? ''} ${name ?? ''} ${keyId ?? ''} ${authorizationReference ?? ''}`;
    if (/\b(TEST|SYNTHETIC|SIMULATION|MOCK)\b/i.test(identityText)) {
      reasons.push('Production provisioning rejects test, synthetic, simulation or mock identities.');
    }
  }
  if (!nonEmptyString(publicKeyPem)) {
    reasons.push('A public key PEM is required.');
  } else {
    if (/PRIVATE KEY/i.test(publicKeyPem)) {
      reasons.push('A private key must never be installed as a trust anchor.');
    }
    if (!/BEGIN PUBLIC KEY/.test(publicKeyPem)) {
      reasons.push('The public key must be an SPKI PUBLIC KEY PEM.');
    }
    try {
      const key = crypto.createPublicKey(publicKeyPem);
      if (key.asymmetricKeyType !== 'ed25519') {
        reasons.push('The public key must be Ed25519.');
      }
    } catch {
      reasons.push('The public key could not be parsed.');
    }
  }
  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}

export function buildRegistry({
  environment = 'production',
  issuerId,
  name,
  keyId,
  publicKeyPem,
  notBefore,
  notAfter,
  installedAt,
  authorizationReference,
  provisioningAuthority = 'ZEDU institutional provisioning',
  scopes = ['P2.10'],
  revokedAuthorizationIds = [],
  revokedKeyIds = [],
  rotationHistory = [],
} = {}) {
  const validation = validateProvisioningRequest({
    environment, issuerId, name, keyId, publicKeyPem, notBefore, notAfter, installedAt, authorizationReference,
  });
  if (!validation.ok) {
    throw new Error(`Invalid provisioning request: ${validation.reasons.join(' ')}`);
  }
  const publicKey = crypto.createPublicKey(publicKeyPem);
  const der = publicKey.export({ type: 'spki', format: 'der' });
  return {
    registryType: 'zedu_institutional_trust_anchors',
    registryVersion: '1.0',
    provisionedAt: installedAt,
    provisioningAuthority,
    provisioningReference: authorizationReference,
    issuers: [{
      issuerId,
      name,
      keyId,
      algorithm: 'Ed25519',
      publicKeyPem,
      keyFingerprint: sha256Hex(der),
      environment,
      testOnly: environment === 'test',
      notBefore,
      notAfter,
      scopes,
      revoked: false,
      installedAt,
    }],
    revokedAuthorizationIds,
    revokedKeyIds,
    rotationHistory,
  };
}

export function buildSidecar(registryBytes) {
  return Buffer.from(`${sha256Hex(registryBytes)}\n`, 'utf8');
}

function writeAtomic(targetPath, bytes) {
  const temporary = `${targetPath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(temporary, bytes, { flag: 'wx', mode: 0o600 });
    try {
      fs.renameSync(temporary, targetPath);
    } catch (error) {
      if (error?.code === 'EEXIST' || error?.code === 'EPERM') {
        fs.rmSync(targetPath, { force: true });
        fs.renameSync(temporary, targetPath);
      } else {
        throw error;
      }
    }
  } finally {
    if (fs.existsSync(temporary)) fs.rmSync(temporary, { force: true });
  }
}

export function writeAnchorFilesToDirectory({ directory, registryBytes, sidecarBytes }) {
  if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) {
    throw new Error('The trust-anchor directory must exist before files are written.');
  }
  const registryPath = path.join(directory, REGISTRY_BASENAME);
  const sidecarPath = path.join(directory, SIDECAR_BASENAME);
  writeAtomic(registryPath, registryBytes);
  writeAtomic(sidecarPath, sidecarBytes);
  return { registryPath, sidecarPath };
}

function runIcacls(args) {
  execFileSync('icacls', args, {
    windowsHide: true,
    timeout: 30000,
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
}

export function applyWindowsTrustAcl(target, kind = 'directory') {
  if (process.platform !== 'win32') throw new Error('Windows ACLs are only available on Windows.');
  const inheritance = kind === 'directory' ? '(OI)(CI)' : '';
  const readRights = kind === 'directory' ? '(OI)(CI)RX' : 'R';
  runIcacls([target, '/reset']);
  runIcacls([target, '/inheritance:r']);
  runIcacls([
    target,
    '/grant:r',
    `*S-1-5-18:${inheritance}F`,
    `*S-1-5-32-544:${inheritance}F`,
    `*S-1-5-32-545:${readRights}`,
  ]);
  runIcacls([target, '/setowner', '*S-1-5-32-544']);
}

export function applyPosixTrustPermissions(target, kind = 'directory') {
  if (process.platform === 'win32') throw new Error('POSIX permissions are not available on Windows.');
  if (typeof process.getuid !== 'function' || process.getuid() !== 0) {
    throw new Error('POSIX trust-anchor provisioning requires root.');
  }
  fs.chownSync(target, 0, 0);
  fs.chmodSync(target, kind === 'directory' ? 0o755 : 0o644);
}

function applyTrustAcl(target, kind) {
  if (process.platform === 'win32') applyWindowsTrustAcl(target, kind);
  else applyPosixTrustPermissions(target, kind);
}

function verifyAcl(target) {
  const descriptor = inspectAcl(target);
  if (!descriptor.ok) return descriptor;
  return process.platform === 'win32'
    ? evaluateWindowsSddl(descriptor.sddl)
    : evaluatePosixAcl(descriptor.stats);
}

function readExistingRegistry({ registryPath, trustedRoot, requireProductionPath }) {
  const result = readSecureTrustAnchorRegistry({ registryPath, trustedRoot, requireProductionPath });
  if (!result.ok) {
    throw new Error(`The existing trust-anchor registry is not secure: ${result.reasons?.[0]?.code ?? result.status}`);
  }
  return result.value;
}

function updateRegistry(existing, { revokeAuthorizationIds, revokeKeyIds, replacement, updatedAt }) {
  const registry = JSON.parse(JSON.stringify(existing));
  registry.revokedAuthorizationIds = Array.from(new Set([...(registry.revokedAuthorizationIds ?? []), ...revokeAuthorizationIds]));
  registry.revokedKeyIds = Array.from(new Set([...(registry.revokedKeyIds ?? []), ...revokeKeyIds]));
  registry.rotationHistory = Array.isArray(registry.rotationHistory) ? registry.rotationHistory : [];
  registry.updatedAt = updatedAt;

  if (revokeKeyIds.length > 0) {
    registry.issuers = registry.issuers.filter((issuer) => !revokeKeyIds.includes(issuer.keyId));
    for (const keyId of revokeKeyIds) {
      registry.rotationHistory.push({ action: 'revoked', keyId, at: updatedAt });
    }
  }

  if (replacement) {
    const index = registry.issuers.findIndex((issuer) => issuer.keyId === replacement.oldKeyId);
    if (index === -1) throw new Error(`The replacement keyId was not found: ${replacement.oldKeyId}`);
    const old = registry.issuers[index];
    const publicKey = crypto.createPublicKey(replacement.publicKeyPem);
    const der = publicKey.export({ type: 'spki', format: 'der' });
    registry.issuers[index] = {
      issuerId: replacement.issuerId,
      name: replacement.name,
      keyId: replacement.keyId,
      algorithm: 'Ed25519',
      publicKeyPem: replacement.publicKeyPem,
      keyFingerprint: sha256Hex(der),
      environment: replacement.environment,
      testOnly: replacement.environment === 'test',
      notBefore: replacement.notBefore,
      notAfter: replacement.notAfter,
      scopes: replacement.scopes,
      revoked: false,
      installedAt: replacement.installedAt,
    };
    registry.rotationHistory.push({
      action: 'replaced',
      oldKeyId: old.keyId,
      newKeyId: replacement.keyId,
      at: updatedAt,
    });
  }

  if (registry.issuers.length === 0) throw new Error('Refusing to provision a registry with no issuers.');
  return registry;
}

export function provisionTrustAnchor(options) {
  if (!isElevated()) {
    return {
      ok: false,
      status: PROVISIONING_RESULT.NOT_ELEVATED,
      message: 'Institutional trust-anchor provisioning requires administrative authority. No files were written.',
    };
  }

  const {
    environment = 'production',
    root,
    publicKeyPem,
    issuerId,
    name,
    keyId,
    notBefore,
    notAfter,
    installedAt,
    authorizationReference,
    reclaimExisting = false,
    replaceKeyId,
    revokeAuthorizationIds = [],
    revokeKeyIds = [],
  } = options;

  const productionRoot = defaultTrustRoot();
  const trustedRoot = root ? path.resolve(root) : productionRoot;
  if (environment === 'production') {
    if (!samePath(trustedRoot, productionRoot)) {
      return { ok: false, status: PROVISIONING_RESULT.INVALID, message: 'A production trust anchor must be installed at the fixed production root.' };
    }
  } else if (!root || samePath(trustedRoot, productionRoot)) {
    return { ok: false, status: PROVISIONING_RESULT.INVALID, message: 'Test or staging provisioning requires an explicit non-production --root.' };
  }

  const rootCheck = assertNoReparsePath(trustedRoot, trustedRoot, 'directory');
  if (!rootCheck.ok) {
    return {
      ok: false,
      status: PROVISIONING_RESULT.INSECURE,
      message: `The trusted root is not usable: ${rootCheck.reasons?.[0]?.message ?? rootCheck.status}`,
    };
  }

  const directory = path.join(trustedRoot, process.platform === 'win32' ? 'ZEDU' : 'zedu');
  const registryPath = path.join(directory, REGISTRY_BASENAME);
  const requireProductionPath = environment === 'production';

  let directoryStat;
  try {
    directoryStat = fs.lstatSync(directory);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      return { ok: false, status: PROVISIONING_RESULT.INSECURE, message: `The trust-anchor directory could not be inspected: ${error.code}` };
    }
    directoryStat = null;
  }
  if (directoryStat?.isSymbolicLink()) {
    return { ok: false, status: PROVISIONING_RESULT.INSECURE, message: 'The trust-anchor directory is a symlink or junction. Remove it explicitly and re-provision.' };
  }
  if (directoryStat && !directoryStat.isDirectory()) {
    return { ok: false, status: PROVISIONING_RESULT.INSECURE, message: 'The trust-anchor path exists and is not a directory.' };
  }

  const isUpdate = Boolean(replaceKeyId) || revokeAuthorizationIds.length > 0 || revokeKeyIds.length > 0;
  let registry;
  if (isUpdate) {
    try {
      const existing = readExistingRegistry({ registryPath, trustedRoot, requireProductionPath });
      const replacement = replaceKeyId
        ? { oldKeyId: replaceKeyId, issuerId, name, keyId, publicKeyPem, notBefore, notAfter, installedAt, environment, scopes: ['P2.10'] }
        : null;
      if (replaceKeyId) {
        const validation = validateProvisioningRequest({
          environment, issuerId, name, keyId, publicKeyPem, notBefore, notAfter, installedAt, authorizationReference,
        });
        if (!validation.ok) return { ok: false, status: PROVISIONING_RESULT.INVALID, message: validation.reasons.join(' ') };
      }
      registry = updateRegistry(existing, {
        revokeAuthorizationIds,
        revokeKeyIds,
        replacement,
        updatedAt: installedAt ?? new Date().toISOString().slice(0, 10),
      });
    } catch (error) {
      return { ok: false, status: PROVISIONING_RESULT.INSECURE, message: error.message };
    }
  } else {
    try {
      registry = buildRegistry({
        environment, issuerId, name, keyId, publicKeyPem, notBefore, notAfter, installedAt, authorizationReference,
      });
    } catch (error) {
      return { ok: false, status: PROVISIONING_RESULT.INVALID, message: error.message };
    }
    if (fs.existsSync(registryPath)) {
      return { ok: false, status: PROVISIONING_RESULT.INVALID, message: 'A trust-anchor registry already exists. Use controlled replacement or revocation.' };
    }
  }

  try {
    if (!directoryStat) {
      fs.mkdirSync(directory);
    } else if (!reclaimExisting) {
      const acl = verifyAcl(directory);
      if (!acl.ok) {
        return {
          ok: false,
          status: PROVISIONING_RESULT.INSECURE,
          message: 'The existing trust-anchor directory is not administratively secure. Re-run with --reclaim-existing to establish an authorized trust boundary.',
        };
      }
    } else {
      // Explicit administrative reclaim: reset and re-establish the trust boundary.
    }
    applyTrustAcl(directory, 'directory');

    const permittedEntries = new Set([REGISTRY_BASENAME, SIDECAR_BASENAME]);
    const unexpectedEntries = fs.readdirSync(directory).filter((entry) => !permittedEntries.has(entry));
    if (unexpectedEntries.length > 0) {
      return {
        ok: false,
        status: PROVISIONING_RESULT.INSECURE,
        message: `The trust-anchor directory contains unexpected entries after ACL establishment: ${unexpectedEntries.join(', ')}. Remove them explicitly and re-provision.`,
      };
    }

    const registryBytes = Buffer.from(`${JSON.stringify(registry, null, 2)}\n`, 'utf8');
    const sidecarBytes = buildSidecar(registryBytes);
    const written = writeAnchorFilesToDirectory({ directory, registryBytes, sidecarBytes });
    applyTrustAcl(written.registryPath, 'file');
    applyTrustAcl(written.sidecarPath, 'file');

    const verified = readSecureTrustAnchorRegistry({ registryPath, trustedRoot, requireProductionPath });
    if (!verified.ok) {
      return {
        ok: false,
        status: PROVISIONING_RESULT.INSECURE,
        message: `Provisioning verification failed: ${verified.reasons?.[0]?.code ?? verified.status}. The reader will fail closed.`,
      };
    }
    return {
      ok: true,
      status: PROVISIONING_RESULT.OK,
      registryPath,
      issuers: registry.issuers.length,
      registrySha256: verified.registrySha256,
    };
  } catch (error) {
    return { ok: false, status: PROVISIONING_RESULT.INSECURE, message: `Provisioning failed closed: ${error.message}` };
  }
}

export function parseArgs(argv) {
  const options = {
    environment: 'production',
    reclaimExisting: false,
    authorizeInstall: false,
    revokeAuthorizationIds: [],
    revokeKeyIds: [],
  };
  const take = (index, name) => {
    const value = argv[index];
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${name}.`);
    return value;
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    switch (arg) {
      case '--public-key': options.publicKeyPath = take(index + 1, arg); index += 1; break;
      case '--issuer-id': options.issuerId = take(index + 1, arg); index += 1; break;
      case '--issuer-name': options.name = take(index + 1, arg); index += 1; break;
      case '--key-id': options.keyId = take(index + 1, arg); index += 1; break;
      case '--not-before': options.notBefore = take(index + 1, arg); index += 1; break;
      case '--not-after': options.notAfter = take(index + 1, arg); index += 1; break;
      case '--installed-at': options.installedAt = take(index + 1, arg); index += 1; break;
      case '--authorization-reference': options.authorizationReference = take(index + 1, arg); index += 1; break;
      case '--environment': options.environment = take(index + 1, arg); index += 1; break;
      case '--root': options.root = take(index + 1, arg); index += 1; break;
      case '--replace-key': options.replaceKeyId = take(index + 1, arg); index += 1; break;
      case '--revoke-authorization': options.revokeAuthorizationIds.push(take(index + 1, arg)); index += 1; break;
      case '--revoke-key': options.revokeKeyIds.push(take(index + 1, arg)); index += 1; break;
      case '--reclaim-existing': options.reclaimExisting = true; break;
      case '--authorize-install': options.authorizeInstall = true; break;
      case '--help': options.help = true; break;
      default: throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

function usage() {
  return [
    'Usage:',
    '  node scripts/provision-trust-anchor.mjs --public-key <pem> --issuer-id <id> --issuer-name <name>',
    '    --key-id <id> --not-before YYYY-MM-DD --not-after YYYY-MM-DD --installed-at YYYY-MM-DD',
    '    --authorization-reference <ref> --authorize-install',
    '  node scripts/provision-trust-anchor.mjs --revoke-authorization <id> --authorize-install',
    '  node scripts/provision-trust-anchor.mjs --revoke-key <keyId> --authorize-install',
    '  node scripts/provision-trust-anchor.mjs --replace-key <oldKeyId> --public-key <new.pem> ... --authorize-install',
    '',
    'Options: --environment production|test, --root <staging-or-test-root>, --reclaim-existing, --authorize-install.',
    'The tool never generates a key. Test/staging provisioning requires an explicit non-production --root.',
  ].join('\n');
}

export function main(argv = process.argv.slice(2)) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(error.message);
    return 1;
  }
  if (options.help) {
    console.log(usage());
    return 0;
  }
  if (!options.authorizeInstall) {
    console.error('Refusing to change the trust anchor without --authorize-install.');
    return 1;
  }
  if (options.publicKeyPath) {
    try {
      options.publicKeyPem = fs.readFileSync(options.publicKeyPath, 'utf8');
    } catch {
      console.error('The public key file could not be read.');
      return 1;
    }
  }
  const result = provisionTrustAnchor(options);
  if (!result.ok) {
    console.error(`${result.status}: ${result.message}`);
    return 1;
  }
  console.log(`Provisioned trust anchor: ${result.registryPath}`);
  console.log(`Issuers: ${result.issuers}`);
  console.log(`Registry SHA-256: ${result.registrySha256}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}

// Keep the default trust directory importable for provisioning documentation.
export { defaultTrustDir };
