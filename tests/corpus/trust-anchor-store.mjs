// B3.13 secure trust-anchor store.
//
// The trust anchor is the root of the institutional-authorization trust chain.
// A fixed path or a valid Ed25519 public key is not sufficient: the anchor is
// only trustworthy when its directory and key files are owned by an
// administrative authority and cannot be created, replaced or redirected by an
// ordinary user.
//
// This module reads and validates a provisioned registry. It never creates,
// repairs or changes the trust-anchor directory. Provisioning is a separate,
// explicit, administrator-authorized operation in scripts/provision-trust-anchor.mjs.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const REGISTRY_BASENAME = 'institutional-trust-anchors.json';
export const SIDECAR_BASENAME = 'institutional-trust-anchors.json.sha256';
export const TRUST_ANCHOR_FILENAMES = Object.freeze({
  registry: REGISTRY_BASENAME,
  sidecar: SIDECAR_BASENAME,
});

export const TRUST_STORE_STATUS = Object.freeze({
  SECURE: 'secure',
  UNAVAILABLE: 'unavailable',
  INVALID: 'invalid',
  INSECURE: 'insecure',
});

const isWindowsPlatform = () => process.platform === 'win32';

export function defaultTrustRoot() {
  return isWindowsPlatform() ? 'C:\\ProgramData' : '/etc';
}

export function defaultTrustDir() {
  return path.join(defaultTrustRoot(), isWindowsPlatform() ? 'ZEDU' : 'zedu');
}

export function defaultRegistryPath() {
  return path.join(defaultTrustDir(), REGISTRY_BASENAME);
}

export function sidecarPathFor(registryPath) {
  return path.join(path.dirname(registryPath), SIDECAR_BASENAME);
}

export function failure(status, code, message, extra = {}) {
  return { ok: false, status, reasons: [{ code, message }], ...extra };
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isoDate(value) {
  return nonEmptyString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function sha256Hex(value) {
  const buffer = Buffer.isBuffer(value) ? value : Buffer.from(String(value ?? ''), 'utf8');
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function normalizeForCompare(target) {
  const resolved = path.resolve(target);
  return isWindowsPlatform() ? resolved.toLowerCase() : resolved;
}

function samePath(a, b) {
  return normalizeForCompare(a) === normalizeForCompare(b);
}

function isWithin(child, parent) {
  const relative = path.relative(normalizeForCompare(parent), normalizeForCompare(child));
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function sameFileIdentity(a, b) {
  if (!a || !b) return false;
  if (String(a.ino) !== String(b.ino)) return false;
  if (String(a.dev) !== String(b.dev)) return false;
  if (a.size !== b.size) return false;
  return true;
}

// Walk every component from the trusted root to the target and reject
// symlinks, junctions and any resolved path that differs from the literal
// component. This runs before ACL checks and again after the files are read.
export function assertNoReparsePath(targetPath, trustedRoot, expected = 'file') {
  if (!path.isAbsolute(targetPath) || !path.isAbsolute(trustedRoot)) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_PATH_INVALID', 'The trust-anchor path must be absolute.');
  }
  if (!isWithin(targetPath, trustedRoot)) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_PATH_OUTSIDE_ROOT', 'The trust-anchor path is outside the trusted root.');
  }

  const relative = path.relative(path.resolve(trustedRoot), path.resolve(targetPath));
  const parts = relative.split(path.sep).filter(Boolean);
  let current = path.resolve(trustedRoot);

  const inspect = (candidate, kind) => {
    let stat;
    try {
      stat = fs.lstatSync(candidate);
    } catch (error) {
      if (error?.code === 'ENOENT') {
        return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_MISSING', `A trust-anchor path component is missing: ${candidate}`);
      }
      return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_UNREADABLE', `A trust-anchor path component is unreadable: ${candidate}`);
    }
    if (stat.isSymbolicLink()) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT', `A trust-anchor path component is a symlink or junction: ${candidate}`);
    }
    if (kind === 'directory' && !stat.isDirectory()) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_PATH_TYPE', `A trust-anchor path component is not a directory: ${candidate}`);
    }
    if (kind === 'file' && !stat.isFile()) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_PATH_TYPE', `A trust-anchor path component is not a regular file: ${candidate}`);
    }
    let real;
    try {
      real = fs.realpathSync(candidate);
    } catch {
      return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_UNREADABLE', `A trust-anchor path component cannot be resolved: ${candidate}`);
    }
    if (!samePath(real, candidate)) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT', `A trust-anchor path component resolves elsewhere: ${candidate}`);
    }
    return { ok: true };
  };

  const rootCheck = inspect(current, 'directory');
  if (!rootCheck.ok) {
    rootCheck.reasons[0].message = `The trusted root is not usable: ${rootCheck.reasons[0].message}`;
    return rootCheck;
  }

  for (let index = 0; index < parts.length; index += 1) {
    current = path.join(current, parts[index]);
    const last = index === parts.length - 1;
    const kind = last ? expected : 'directory';
    const result = inspect(current, kind);
    if (!result.ok) return result;
  }
  return { ok: true };
}

function readFileWithIdentity(filePath) {
  let before;
  try {
    before = fs.lstatSync(filePath);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_MISSING', `The trust-anchor file is missing: ${filePath}`);
    }
    return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_UNREADABLE', `The trust-anchor file is unreadable: ${filePath}`);
  }
  if (before.isSymbolicLink() || !before.isFile()) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT', `The trust-anchor file is not a regular file: ${filePath}`);
  }

  let descriptor;
  try {
    descriptor = fs.openSync(filePath, 'r');
  } catch {
    return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_UNREADABLE', `The trust-anchor file could not be opened: ${filePath}`);
  }
  try {
    const opened = fs.fstatSync(descriptor);
    const atOpen = fs.lstatSync(filePath);
    if (!sameFileIdentity(opened, atOpen) || !sameFileIdentity(opened, before)) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_TOCTOU', `The trust-anchor file changed while it was being opened: ${filePath}`);
    }
    const bytes = fs.readFileSync(descriptor);
    const after = fs.fstatSync(descriptor);
    const pathAfter = fs.lstatSync(filePath);
    if (!sameFileIdentity(opened, after) || !sameFileIdentity(opened, pathAfter) || bytes.length !== opened.size) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_TOCTOU', `The trust-anchor file changed while it was being read: ${filePath}`);
    }
    return { ok: true, bytes, stats: opened };
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_TOCTOU', `The trust-anchor file disappeared while it was being read: ${filePath}`);
    }
    return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_UNREADABLE', `The trust-anchor file could not be read: ${filePath}`);
  } finally {
    try { fs.closeSync(descriptor); } catch { /* ignore */ }
  }
}

// SDDL rights abbreviations used by Windows ACLs. Numeric 0x masks are parsed
// directly. Unknown abbreviations are rejected for non-administrative trustees.
const SDDL_RIGHTS = Object.freeze({
  FA: 0x1f01ff, // file all access
  FR: 0x120089, // file generic read
  FW: 0x120116, // file generic write
  FX: 0x1200a0, // file generic execute
  GA: 0x10000000, // generic all
  GR: 0x80000000, // generic read
  GW: 0x40000000, // generic write
  GX: 0x20000000, // generic execute
  RC: 0x00020000, // read control
  SD: 0x00010000, // delete
  WD: 0x00040000, // write DAC
  WO: 0x00080000, // write owner
});

const WRITE_MASK =
  0x10000000 // GENERIC_ALL
  | 0x40000000 // GENERIC_WRITE
  | 0x00000002 // FILE_WRITE_DATA / FILE_ADD_FILE
  | 0x00000004 // FILE_APPEND_DATA / FILE_ADD_SUBDIRECTORY
  | 0x00000010 // FILE_WRITE_EA
  | 0x00000040 // FILE_DELETE_CHILD
  | 0x00000100 // FILE_WRITE_ATTRIBUTES
  | 0x00010000 // DELETE
  | 0x00040000 // WRITE_DAC
  | 0x00080000; // WRITE_OWNER

const TRUSTED_OWNER_SIDS = new Set(['SY', 'BA', 'S-1-5-18', 'S-1-5-32-544']);
const TRUSTED_TRUSTEE_SIDS = TRUSTED_OWNER_SIDS;
const DYNAMIC_TRUSTEES = new Set(['CO', 'OW']);

function sddlSection(sddl, letter) {
  const token = `${letter}:`;
  const start = sddl.indexOf(token);
  if (start === -1) return null;
  const from = start + token.length;
  let end = sddl.length;
  for (const other of ['O:', 'G:', 'D:', 'S:']) {
    if (other === token) continue;
    const index = sddl.indexOf(other, from);
    if (index !== -1 && index < end) end = index;
  }
  return sddl.slice(from, end);
}

function parseSddlRights(rights) {
  if (/^0x[0-9a-f]+$/i.test(rights)) {
    return { mask: Number.parseInt(rights, 16), unknown: false };
  }
  let mask = 0;
  for (let index = 0; index < rights.length; index += 2) {
    const token = rights.slice(index, index + 2);
    if (!(token in SDDL_RIGHTS)) return { mask: 0, unknown: true };
    mask |= SDDL_RIGHTS[token];
  }
  return { mask, unknown: false };
}

export function parseWindowsSddlAces(sddl) {
  const dacl = sddlSection(sddl, 'D');
  if (!dacl) return { owner: sddlSection(sddl, 'O'), flags: null, aces: [] };
  const flagsMatch = dacl.match(/^([A-Z]+)/);
  const flags = flagsMatch ? flagsMatch[1] : '';
  const aces = [...dacl.matchAll(/\(([^)]*)\)/g)].map((match) => {
    const parts = match[1].split(';');
    return {
      type: parts[0] ?? '',
      flags: parts[1] ?? '',
      rights: parts[2] ?? '',
      trustee: parts[5] ?? '',
      malformed: parts.length < 6 || !nonEmptyString(parts[5]),
    };
  });
  return { owner: sddlSection(sddl, 'O'), flags, aces };
}

export function evaluateWindowsSddl(sddl) {
  if (!nonEmptyString(sddl)) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_ACL_UNAVAILABLE', 'The Windows security descriptor is unavailable.');
  }
  const { owner, flags, aces } = parseWindowsSddlAces(sddl);
  if (!nonEmptyString(owner) || !TRUSTED_OWNER_SIDS.has(owner)) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_OWNER', `The trust-anchor owner is not an administrative authority: ${owner || 'missing'}`);
  }
  const dacl = sddlSection(sddl, 'D');
  if (!dacl || /NO_ACCESS_CONTROL/i.test(dacl)) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', 'The trust-anchor DACL is missing or unrestricted.');
  }
  if (!flags || !flags.includes('P')) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', 'The trust-anchor DACL is not protected against inherited permissions.');
  }
  if (aces.length === 0) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', 'The trust-anchor DACL grants no read access and is not usable.');
  }
  for (const ace of aces) {
    if (ace.malformed) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', 'The trust-anchor DACL contains a malformed access-control entry.');
    }
    if (ace.flags.includes('ID')) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', 'The trust-anchor DACL contains inherited access-control entries.');
    }
    if (!['A', 'OA'].includes(ace.type)) continue;
    if (TRUSTED_TRUSTEE_SIDS.has(ace.trustee)) continue;
    if (DYNAMIC_TRUSTEES.has(ace.trustee)) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', `The trust-anchor DACL grants permissions to a dynamic trustee: ${ace.trustee}`);
    }
    const parsed = parseSddlRights(ace.rights);
    if (parsed.unknown) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', `The trust-anchor DACL uses an unrecognized rights value for ${ace.trustee}.`);
    }
    if ((parsed.mask & WRITE_MASK) !== 0) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', `The trust-anchor DACL grants write or delete rights to ${ace.trustee}.`);
    }
  }
  return { ok: true };
}

export function evaluatePosixAcl(stats) {
  if (!stats || typeof stats !== 'object') {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_ACL_UNAVAILABLE', 'The POSIX ownership and mode are unavailable.');
  }
  if (stats.uid !== 0) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_OWNER', `The trust-anchor owner is not root (uid=${stats.uid}).`);
  }
  if ((stats.mode & 0o022) !== 0) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL', 'The trust-anchor path is writable by group or other.');
  }
  return { ok: true };
}

function runPowerShellSddl(target) {
  const script = "$ErrorActionPreference='Stop'; $a=Get-Acl -LiteralPath $env:ZEDU_ACL_TARGET; [Console]::Out.Write($a.Sddl)";
  const environment = { ...process.env, ZEDU_ACL_TARGET: target };
  for (const executable of ['pwsh', 'powershell.exe']) {
    try {
      const output = execFileSync(executable, ['-NoProfile', '-NonInteractive', '-Command', script], {
        encoding: 'utf8',
        env: environment,
        windowsHide: true,
        timeout: 15000,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const sddl = String(output ?? '').trim();
      if (sddl) return { ok: true, sddl };
    } catch {
      // Try the next PowerShell host. If both fail, the caller fails closed.
    }
  }
  return { ok: false, code: 'INSTITUTIONAL_TRUST_ANCHOR_ACL_UNAVAILABLE', message: 'The Windows security descriptor could not be read.' };
}

export function inspectWindowsAcl(target) {
  return runPowerShellSddl(target);
}

export function inspectPosixAcl(target) {
  try {
    const stats = fs.statSync(target);
    return { ok: true, stats: { uid: stats.uid, gid: stats.gid, mode: stats.mode } };
  } catch {
    return { ok: false, code: 'INSTITUTIONAL_TRUST_ANCHOR_ACL_UNAVAILABLE', message: 'The POSIX ownership and mode could not be read.' };
  }
}

export function inspectAcl(target, { platform = process.platform } = {}) {
  return platform === 'win32' ? inspectWindowsAcl(target) : inspectPosixAcl(target);
}

function evaluateAclDescriptor(descriptor, platform = process.platform) {
  if (!descriptor || descriptor.ok !== true) {
    return failure(TRUST_STORE_STATUS.INSECURE, descriptor?.code ?? 'INSTITUTIONAL_TRUST_ANCHOR_ACL_UNAVAILABLE', descriptor?.message ?? 'The trust-anchor access control could not be read.');
  }
  if (platform === 'win32') return evaluateWindowsSddl(descriptor.sddl);
  return evaluatePosixAcl(descriptor.stats);
}

function validateRegistryMetadata(registry) {
  if (!registry || typeof registry !== 'object' || Array.isArray(registry)) {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'The trust-anchor registry is not an object.');
  }
  if (!isoDate(registry.provisionedAt)) {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_PROVISIONING_METADATA', 'The trust-anchor registry lacks a provisioning date.');
  }
  if (!nonEmptyString(registry.provisioningAuthority) || !nonEmptyString(registry.provisioningReference)) {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_PROVISIONING_METADATA', 'The trust-anchor registry lacks a provisioning authority or authorization reference.');
  }
  if (!Array.isArray(registry.issuers) || registry.issuers.length === 0) {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'The trust-anchor registry has no issuers.');
  }
  if (registry.revokedKeyIds !== undefined && !Array.isArray(registry.revokedKeyIds)) {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'revokedKeyIds must be an array.');
  }
  if (registry.rotationHistory !== undefined && !Array.isArray(registry.rotationHistory)) {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'rotationHistory must be an array.');
  }
  for (const issuer of registry.issuers) {
    if (!issuer || typeof issuer !== 'object') {
      return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'A trust-anchor issuer entry is not an object.');
    }
    if (!isoDate(issuer.installedAt)) {
      return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_PROVISIONING_METADATA', 'A trust-anchor issuer lacks an installation date.');
    }
    if (!nonEmptyString(issuer.keyFingerprint) || !/^[a-f0-9]{64}$/.test(issuer.keyFingerprint)) {
      return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_KEY_FINGERPRINT', 'A trust-anchor issuer lacks a valid key fingerprint.');
    }
    let publicKey;
    try {
      publicKey = crypto.createPublicKey(issuer.publicKeyPem);
    } catch {
      return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_KEY_INVALID', 'A trust-anchor issuer public key is invalid.');
    }
    if (publicKey.asymmetricKeyType !== 'ed25519') {
      return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_KEY_INVALID', 'A trust-anchor issuer key is not Ed25519.');
    }
    const der = publicKey.export({ type: 'spki', format: 'der' });
    if (sha256Hex(der) !== issuer.keyFingerprint) {
      return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_KEY_FINGERPRINT', 'A trust-anchor issuer key fingerprint does not match its public key.');
    }
  }
  return { ok: true };
}

export function readSecureTrustAnchorRegistry({
  registryPath = defaultRegistryPath(),
  trustedRoot = defaultTrustRoot(),
  requireProductionPath = true,
  aclInspector = inspectAcl,
  validateMetadata = true,
} = {}) {
  if (!nonEmptyString(registryPath) || !nonEmptyString(trustedRoot)) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_PATH_INVALID', 'The trust-anchor path is not configured.');
  }
  if (requireProductionPath) {
    if (!samePath(registryPath, defaultRegistryPath()) || !samePath(trustedRoot, defaultTrustRoot())) {
      return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_PATH_MISMATCH', 'The production trust-anchor path does not match the fixed provisioning path.');
    }
  }

  const directory = path.dirname(registryPath);
  const sidecarPath = sidecarPathFor(registryPath);

  const directoryCheck = assertNoReparsePath(directory, trustedRoot, 'directory');
  if (!directoryCheck.ok) return directoryCheck;
  const registryPathCheck = assertNoReparsePath(registryPath, trustedRoot, 'file');
  if (!registryPathCheck.ok) return registryPathCheck;
  const sidecarPathCheck = assertNoReparsePath(sidecarPath, trustedRoot, 'file');
  if (!sidecarPathCheck.ok) return sidecarPathCheck;

  let entries;
  try {
    entries = fs.readdirSync(directory);
  } catch {
    return failure(TRUST_STORE_STATUS.UNAVAILABLE, 'INSTITUTIONAL_TRUST_ANCHOR_UNREADABLE', 'The trust-anchor directory could not be listed.');
  }
  const expectedNames = new Set([path.basename(registryPath), path.basename(sidecarPath)]);
  const unexpected = entries.filter((entry) => !expectedNames.has(entry));
  if (unexpected.length > 0) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_UNEXPECTED_FILE', `The trust-anchor directory contains unexpected entries: ${unexpected.join(', ')}.`);
  }

  for (const [target, kind] of [[directory, 'directory'], [registryPath, 'file'], [sidecarPath, 'file']]) {
    const descriptor = aclInspector(target, { kind });
    const verdict = evaluateAclDescriptor(descriptor, process.platform);
    if (!verdict.ok) return verdict;
  }

  const registryRead = readFileWithIdentity(registryPath);
  if (!registryRead.ok) return registryRead;
  const sidecarRead = readFileWithIdentity(sidecarPath);
  if (!sidecarRead.ok) return sidecarRead;

  const expectedHash = sidecarRead.bytes.toString('utf8').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(expectedHash)) {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_INTEGRITY', 'The trust-anchor sidecar does not contain a valid SHA-256.');
  }
  const actualHash = sha256Hex(registryRead.bytes);
  if (actualHash !== expectedHash) {
    return failure(TRUST_STORE_STATUS.INSECURE, 'INSTITUTIONAL_TRUST_ANCHOR_INTEGRITY', 'The trust-anchor registry does not match its provisioned SHA-256 sidecar.');
  }

  const finalPathCheck = assertNoReparsePath(directory, trustedRoot, 'directory');
  if (!finalPathCheck.ok) return finalPathCheck;

  let registry;
  try {
    registry = JSON.parse(registryRead.bytes.toString('utf8'));
  } catch {
    return failure(TRUST_STORE_STATUS.INVALID, 'INSTITUTIONAL_TRUST_ANCHOR_MALFORMED', 'The trust-anchor registry is not valid JSON.');
  }
  if (validateMetadata) {
    const metadata = validateRegistryMetadata(registry);
    if (!metadata.ok) return metadata;
  }

  return {
    ok: true,
    status: TRUST_STORE_STATUS.SECURE,
    source: 'provisioned_trust_anchor',
    value: registry,
    registrySha256: actualHash,
    registryPath,
    registryDirectory: directory,
  };
}
