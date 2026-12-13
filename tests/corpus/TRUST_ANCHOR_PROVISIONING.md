# ZEDU Institutional Trust-Anchor Provisioning (B3.13)

This procedure is the only supported way to create or change the production
institutional trust anchor. It does not create an institutional Ed25519 key and
does not approve any decision. OD-01 to OD-13 remain `OPEN`; collection release
remains `BLOCKED` until a genuine institutional authorization is recorded.

## Fixed trust boundary

| Platform | Trusted root | Trust-anchor directory | Registry |
| --- | --- | --- | --- |
| Windows | `C:\ProgramData` | `C:\ProgramData\ZEDU` | `C:\ProgramData\ZEDU\institutional-trust-anchors.json` |
| POSIX | `/etc` | `/etc/zedu` | `/etc/zedu/institutional-trust-anchors.json` |

The registry is accompanied by `institutional-trust-anchors.json.sha256`. The
reader accepts only those two entries in the directory.

The production reader (`tests/corpus/human-provenance.mjs`) never creates or
repairs the directory. It fails closed and returns an explicit
`INSTITUTIONAL_TRUST_ANCHOR_*` security failure when:

- a path component is a symlink, junction or other reparse point;
- the resolved path differs from the literal path;
- the directory or key files are not owned by an administrative authority;
- the DACL is not protected or grants write/delete/create rights to a
  non-administrative trustee (including Creator Owner / Owner Rights);
- the registry is missing, unreadable, malformed, does not match its SHA-256
  sidecar, or contains unexpected files;
- files change between validation and use.

## Prerequisites

1. The institution has generated and retained an Ed25519 key pair in its own
   approved environment. The private key never leaves institutional control.
2. The institution has independently authorized the public key and its metadata
   (issuer, key ID, validity, P2.10 scope) through the process in the B3.4
   governance package.
3. The operator has an elevated administrator session on the target Windows
   host (or root on POSIX).
4. The public key is available as an SPKI PEM (`BEGIN PUBLIC KEY`). A private
   key PEM is rejected.

## Provision a new trust anchor

On Windows, open an elevated PowerShell window and run:

```powershell
node scripts\provision-trust-anchor.mjs `
  --public-key C:\secure-transfer\institution-ed25519-public.pem `
  --issuer-id "STATE EXAMINATION BOARD" `
  --issuer-name "State Examination Board" `
  --key-id "SEB-ED25519-2026" `
  --not-before 2026-01-01 `
  --not-after 2031-12-31 `
  --installed-at 2026-12-14 `
  --authorization-reference "SEB/AUTH/P2.10/2026-001" `
  --authorize-install
```

On POSIX, run the same command with `sudo` and the POSIX paths.

The tool:

- refuses to run without `--authorize-install`;
- requires administrative authority;
- refuses a private key, a non-Ed25519 key, test/synthetic/mock identities in
  production, an inverted validity window, or a missing authorization reference;
- creates the trust directory only at the fixed production root;
- applies a protected DACL that grants full control only to `SYSTEM` and
  `BUILTIN\Administrators` and read/execute to `BUILTIN\Users`;
- sets the owner to `BUILTIN\Administrators`;
- writes the registry and its SHA-256 sidecar atomically;
- re-reads and verifies the result with the production reader; the tool reports
  failure if the reader would fail closed.

If the directory already exists but is not administratively secure, the tool
refuses. An administrator must explicitly remove an attacker-created directory
or junction and rerun. `--reclaim-existing` is the explicit, audited way to
take ownership of a pre-existing real directory and establish the boundary.
The tool never silently repairs the directory.

## Controlled key replacement

1. Obtain a new institution-authorized public key.
2. Run the tool with `--replace-key <oldKeyId>` and the new key metadata.
3. The old issuer is removed, the new issuer is installed, and a
   `rotationHistory` entry records the old and new key IDs.
4. Re-run the production verifier and re-check the governance gate.

## Revocation

- Revoke an authorization:

  ```powershell
  node scripts\provision-trust-anchor.mjs --revoke-authorization <authorizationId> --authorize-install
  ```

- Revoke an issuer key:

  ```powershell
  node scripts\provision-trust-anchor.mjs --revoke-key <keyId> --authorize-install
  ```

Revocation rewrites the secure registry and its sidecar. The reader thereafter
rejects the revoked authorization or key.

## Verification

The production verifier exits `0` only for `PHYSICAL_VALIDATION_ACCEPTED`:

```powershell
node tests\corpus\verify-provenance.mjs --corpus <external-corpus> --review <review.json> --authorization <envelope.json>
```

Until a genuine production trust anchor is provisioned and a genuine
institutional authorization is signed, the verifier reports
`INSTITUTIONAL_APPROVAL_PENDING`, `AUTHORIZATION: unavailable` or
`AUTHORIZATION: insecure`, and physical validation remains blocked.

## Test and staging roots

`--environment test` with an explicit non-production `--root` writes a
test-labelled registry to an isolated temporary or staging directory. It is
never honored by the production reader. The automated tests use only temporary
directories and injected administrative ACLs; they never write to
`C:\ProgramData\ZEDU` or `/etc/zedu` and never install a real or test key as a
production trust anchor.

## Emergency handling

If the trust directory or any key file is suspected of tampering:

1. Do not attempt an in-application repair.
2. Block physical acceptance; the reader already fails closed.
3. Preserve the directory and registry for investigation.
4. Re-provision through the elevated procedure above after institutional
   re-authorization.
