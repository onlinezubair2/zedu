# STAGE B3.13 — Windows Trust-Anchor Protection and CI Coverage Correction

- Date: 2026-12-14
- Repository: `onlinezubair2/zedu`
- Local root: `D:\REA cloned apps\evalBee v2`
- Mode: targeted security remediation
- Platform executed: Windows, PowerShell 7, Node.js v24.14.0, non-elevated (medium-integrity) user token
- Final classification: **B3.13 CONDITIONAL — TRUST-ANCHOR CONTROLS IMPLEMENTED; DEPLOYMENT OR CI EVIDENCE INCOMPLETE**
- Actual status: OD-01 to OD-13 remain `OPEN`; collection release remains `BLOCKED`; P2.10, P3.5 and M3 remain incomplete; no genuine institutional trust anchor, physical corpus, institutional approval or real data exists.

## 1. Baseline and files changed

| Item | Value |
| --- | --- |
| Branch | `main` |
| `HEAD` commit | `5becf5578d649020d719083c807f94ecff5622f8` |
| Tracked files modified | 11 (including `.github/workflows/p2-10-corpus-safety.yml`; the other 10 are pre-existing uncommitted work) |
| Untracked entries / files | 33 entries / 149 files (including this report) |
| New files for B3.13 | `tests/corpus/trust-anchor-store.mjs`, `scripts/provision-trust-anchor.mjs`, `tests/trust-anchor-hardening-selftest.js`, `tests/corpus/TRUST_ANCHOR_PROVISIONING.md` |
| Modified B3.11 file | `tests/corpus/human-provenance.mjs` (untracked from B3.11, now hardened) |
| Modified workflow | `.github/workflows/p2-10-corpus-safety.yml` |

Committed as `bf66db4` and pushed to `origin/main`; GitHub Actions run `49276597852` passed on Ubuntu Linux. Existing unrelated untracked work was preserved. No project file outside the files listed above was changed; the full suite regenerates the canonical synthetic corpus deterministically and `git status` remained otherwise unchanged.

## 2. F-01 reproduction

B3.12 established that an ordinary unprivileged user could create `C:\ProgramData\ZEDU` and a junction at that path. B3.13 did not create or modify anything under `C:\ProgramData`; the vulnerability was reproduced only in isolated temporary directories and by reading the real `C:\ProgramData` security descriptor.

Executed evidence:

1. `Get-Acl C:\ProgramData` on this host returns a DACL containing a Creator Owner inherit-only `GENERIC_ALL` ACE and a `BUILTIN\Users` `Write` ACE:
   - `CREATOR OWNER | 268435456 | ContainerInherit, ObjectInherit | InheritOnly`
   - `BUILTIN\Users | Write | ContainerInherit`
   The new evaluator rejects this descriptor with `INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL`.
2. A temporary directory containing a structurally valid registry and SHA-256 sidecar, inspected with the real Windows ACL inspector, is rejected because its owner is a non-administrative user SID (`INSTITUTIONAL_TRUST_ANCHOR_INSECURE_OWNER`).
3. A real NTFS directory junction was created at a temporary trust-anchor path and in a temporary ancestor directory. The reader rejected both with `INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT`.
4. The provisioning `icacls` sequence was executed on a temporary directory as a non-elevated owner. It produced the intended protected DACL exactly:
   `D:PAI(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;0x1200a9;;;BU)`.
   The evaluator accepted the DACL and rejected only the non-administrative owner, which is the elevation-dependent step. The temporary directory was cleaned up.

## 3. Root cause

The B3.11 reader trusted the fixed path and the signature alone:

- `readProductionTrustAnchors()` used bare `fs.readFileSync` + `JSON.parse` with no `lstat`, `realpath`, owner, ACL, reparse-point or integrity check.
- The fixed path was assumed to be protected by deployment ACLs, but default `C:\ProgramData` permits standard users to create child directories and grants Creator Owner full control on created children. A user-created `ZEDU` directory was therefore user-owned and modifiable.
- A fixed path, a directory name or a valid Ed25519 signature did not establish that the registry was installed by an administrative authority.

## 4. Secure trust-anchor design

### 4.1 Secure reader — `tests/corpus/trust-anchor-store.mjs`

`readSecureTrustAnchorRegistry()` now enforces:

- **Fixed production path**: production mode must match `C:\ProgramData\ZEDU\institutional-trust-anchors.json` (Windows) or `/etc/zedu/...` (POSIX), with the trusted root `C:\ProgramData` / `/etc`. A temporary or redirected path is rejected (`INSTITUTIONAL_TRUST_ANCHOR_PATH_MISMATCH`).
- **Reparse and path substitution**: every component from the trusted root to the registry and sidecar is inspected with `lstat`; symlinks and junctions are rejected (`INSTITUTIONAL_TRUST_ANCHOR_REPARSE_POINT`). `realpath` must equal the literal component, catching resolved-path substitution and mount-point redirection. The check runs before and after reading.
- **Owner**: Windows owner must be `SYSTEM`, `BUILTIN\Administrators`, `S-1-5-18` or `S-1-5-32-544` (`INSTITUTIONAL_TRUST_ANCHOR_INSECURE_OWNER`). POSIX owner must be root.
- **DACL**: the DACL must be protected (`P`), must contain no inherited ACEs, must not grant to Creator Owner/Owner Rights, and must not grant write, delete, create or DAC/owner-change rights to any non-administrative trustee (`INSTITUTIONAL_TRUST_ANCHOR_INSECURE_ACL`). Read-only ACEs for `BUILTIN\Users`/Authenticated Users are allowed so the application can read the public key. Malformed ACEs are rejected.
- **Integrity**: the registry must match a sibling SHA-256 sidecar (`INSTITUTIONAL_TRUST_ANCHOR_INTEGRITY`).
- **TOCTOU**: the file is opened, `fstat` identity is compared with `lstat` before and after the read, and the path is re-checked after the read. A changed size, inode, device or path produces `INSTITUTIONAL_TRUST_ANCHOR_TOCTOU`. The SHA-256 sidecar catches same-size content changes.
- **Unexpected entries**: only `institutional-trust-anchors.json` and `institutional-trust-anchors.json.sha256` are permitted (`INSTITUTIONAL_TRUST_ANCHOR_UNEXPECTED_FILE`).
- **Provisioning metadata**: `provisionedAt`, `provisioningAuthority`, `provisioningReference`, per-issuer `installedAt`, and an SPKI SHA-256 `keyFingerprint` must be present and consistent.
- **POSIX**: root ownership and no group/other write permissions.
- **Fail closed**: if PowerShell or ownership/ACL data cannot be read, the reader returns an explicit failure and never accepts the anchor.

The reader never creates, repairs or changes the trust directory.

### 4.2 Provisioning — `scripts/provision-trust-anchor.mjs`

- Requires administrative authority (`S-1-16-12288` high-integrity or root) and `--authorize-install`.
- Never generates a key. It accepts only an SPKI `BEGIN PUBLIC KEY` PEM, rejects private keys and non-Ed25519 keys, and rejects test/synthetic/mock identities in production.
- Requires an institutional authorization reference and a complete validity window.
- Creates the fixed trust directory, sets the owner to `BUILTIN\Administrators`, and applies a protected DACL: full control to `SYSTEM` and `BUILTIN\Administrators`, read/execute to `BUILTIN\Users`. The registry and sidecar receive the same protected DACL.
- Writes both files atomically, then re-reads and verifies the result with the production reader.
- Refuses an insecure pre-existing directory; `--reclaim-existing` is the explicit, audited way to take ownership of a pre-existing real directory. A junction or symlink is never reclaimed and must be removed by an administrator.
- Supports controlled key replacement (`--replace-key`), authorization revocation (`--revoke-authorization`) and key revocation (`--revoke-key`) with a `rotationHistory` record.
- `--root` is staging/test only; a production installation refuses a non-production root and a test installation refuses the production root.

The procedure is documented in `tests/corpus/TRUST_ANCHOR_PROVISIONING.md`.

### 4.3 Authorization behavior

`normaliseTrustAnchors()` now additionally verifies an optional `keyFingerprint` and rejects issuers listed in `revokedKeyIds`. `readProductionTrustAnchors()` uses the secure reader. Any secure-store failure leaves `evaluatePhysicalValidation()` at `INSTITUTIONAL_APPROVAL_PENDING` with `authorizationStatus` `insecure`, `unavailable` or `invalid`; it cannot return `PHYSICAL_VALIDATION_ACCEPTED`. The seven-state chain, Ed25519 verification, canonical signing, dataset/manifest/fingerprint/inventory binding and governance binding are unchanged.

## 5. Attack regression results

`tests/trust-anchor-hardening-selftest.js`: **59 assertions on Windows / 56 on Linux, exit 0**. All keys and registries are synthetic and temporary; no key was installed at the production path.

| # | Required scenario | Result |
| --- | --- | --- |
| 1 | Attacker-created `C:\ProgramData\ZEDU` directory | ProgramData ACL rejected as a trust boundary; a user-owned trust directory rejected (`INSECURE_OWNER`/`INSECURE_ACL`) |
| 2 | Attacker-created junction at the trust-anchor path | Rejected (`REPARSE_POINT`) |
| 3 | Junction in an ancestor directory | Rejected (`REPARSE_POINT`) |
| 4 | Symlink or reparse-point substitution | Junction/reparse rejected on Windows; the POSIX file-symlink case passed on Linux CI (Windows file symlink requires privilege and is skipped locally) |
| 5 | Untrusted directory owner | Rejected (`INSECURE_OWNER`) |
| 6 | Weak or unexpected ACL permissions | Write ACE, inherited DACL, Creator Owner and malformed ACE rejected (`INSECURE_ACL`) |
| 7 | Key-file replacement | Rejected (`INTEGRITY`) |
| 8 | Key-file modification after provisioning | Rejected (`INTEGRITY`) |
| 9 | Missing trust-anchor directory | Fail-closed (`unavailable`) |
| 10 | Missing key file | Fail-closed (`unavailable`) |
| 11 | Malformed key file | Fail-closed (`invalid`) |
| 12 | Unauthorized provisioning attempt | Refused without `--authorize-install`; refused without elevation; no directory created |
| 13 | Test key presented as production | Production request rejected; test registry rejected in production verification (`TEST_ONLY`) |
| 14 | Replacement between validation and use | Detected (`INTEGRITY`/`TOCTOU`) |
| 15 | Valid secure anchor in an isolated test environment | Secure store accepted; a test-signed envelope verifies only with `allowTestAnchors: true` and is rejected in production mode |
| 16 | GitHub Actions Linux execution | **PASS — run `49276597852`**: corpus 232 with five symlink tests, B3.11 57, B3.13 56, synthetic 148, full suite 91 suites / 4,902 assertions, lint/check/build green |

Additional checks: unexpected directory entries, key-fingerprint mismatch, revoked key IDs, production-path redirection, private-key input, inverted validity and missing authorization reference.

Executed reparse evidence on Windows: `TRUST-ANCHOR REPARSE PASS` for the trust path and ancestor junction; the file-symlink case was skipped locally (`TRUST-ANCHOR REPARSE SKIP`). On Linux, GitHub Actions run `49276597852` emitted all three `TRUST-ANCHOR REPARSE PASS` lines, including file-symlink substitution.

## 6. GitHub Actions correction

`.github/workflows/p2-10-corpus-safety.yml` now:

- triggers on changes to `tests/institutional-authorization-selftest.js`, `tests/trust-anchor-hardening-selftest.js`, `tests/corpus/**`, `scripts/**` and the other B3.11/B3.13 security files;
- runs the corpus-gate suite and asserts all five `SYMLINK PASS` lines (`ZEDU_REQUIRE_SYMLINK_TESTS=1`);
- runs `tests/institutional-authorization-selftest.js` explicitly and asserts `assertions passed`;
- runs `tests/trust-anchor-hardening-selftest.js` explicitly and asserts at least three `TRUST-ANCHOR REPARSE PASS` lines on Linux;
- runs the complete `npm test` suite, lint, module checks and build on `ubuntu-latest`.

The workflow was pushed in commit `bf66db4`. GitHub Actions run `49276597852` passed on `ubuntu-latest`: all five corpus symlink tests, B3.11 57 assertions, B3.13 56 assertions with three `TRUST-ANCHOR REPARSE PASS` lines, full suite 91 suites / 4,902 assertions, lint, module checks and build.

## 7. Regression results

| Gate | Result |
| --- | --- |
| B3.13 trust-anchor hardening | **59 assertions on Windows / 56 on Linux, exit 0** |
| B3.11 institutional authorization | **57 assertions, exit 0** |
| B3.10 forged-object probe (`D:\Temp\opencode\b310-probe.mjs`, temp-only) | `realGateState`/`forgedGateState` = `PROVENANCE_REVIEW_REJECTED`; no acceptance |
| B3.9 human provenance | **70 assertions, exit 0** |
| B3.8 adversarial evidence | **58 assertions, exit 0** |
| B3.7 evidence class | **48 assertions, exit 0** |
| B3.7 corpus/symlink | **218 assertions on Windows / 232 on Linux, exit 0**; 5 symlink tests skipped locally, all five passed on Linux CI |
| B3.6 synthetic governance | **147 assertions on Windows / 148 on Linux, exit 0**; 1 synthetic symlink case skipped locally, passed on Linux CI |
| Full suite | **Windows 91 suites / 4,890 assertions; Linux 91 suites / 4,902 assertions**, exit 0, no failures |
| GitHub Actions (Linux) | **PASS — run `49276597852`** (Ubuntu): all five corpus symlink tests, B3.11 57, B3.13 56 with three `TRUST-ANCHOR REPARSE PASS` lines, lint/check/build green |
| Lint | exit 0, 0 errors |
| Module checks | exit 0; 131 modules resolve; 7 bare imports declared; 7 runtime dependencies used |
| License audit | exit 0; 662 components within the allowed set (re-verified 2026-12-14) |
| Build | exit 0; Vite build + service worker (64 files, 3,045 KB) |
| `git diff --check` | exit 0 |

Skipped tests are the known Windows symlink cases (file symlink creation requires privilege). No WSL distribution is installed locally (`wsl -l -v` reports none), so no local Linux run was performed; GitHub Actions run `49276597852` executed the full suite on Ubuntu Linux, including the corpus symlink tests, the B3.13 file-symlink case and the non-Windows branch of the trust-anchor suite.

## 8. Remaining deployment limitations

1. **Elevated provisioning not executed here.** The `icacls` sequence was executed on an isolated temporary directory and produced the exact protected DACL. The `setowner BUILTIN\Administrators` step requires elevation and was not executed on this medium-integrity host. A real elevated provisioning run is the outstanding deployment evidence.
2. **CI/Linux is green; local WSL is unavailable.** GitHub Actions run `49276597852` passed on Ubuntu Linux, including the corpus symlink tests and the B3.13 file-symlink/reparse cases. Local WSL still has no distribution, so the Linux result is CI evidence, not a local native run.
3. **Institutional provenance is external.** The tool cannot prove that a public key came from the institution. It requires an authorization reference and an independently verified key, but that process is institutional, not software-proven.
4. **Exotic reparse tags.** Symlinks, junctions and resolved-path/mount-point substitution are detected through `lstat`/`realpath`. Other reparse tags that are neither symbolic links nor resolve elsewhere are not separately attribute-checked; the secure DACL and path checks remain the primary boundary.
5. **PowerShell dependency.** Windows ACL retrieval uses `pwsh` with a `powershell.exe` fallback. If neither is available or the security descriptor cannot be read, the reader fails closed.
6. **TOCTOU residual.** Open-handle identity, post-read re-statement and sidecar hashing detect replacement during validation and use, but no user-space check can fully eliminate races against an attacker with administrative write access.
7. **No genuine anchor.** Production authorization remains unavailable. OD-01 to OD-13 are `OPEN` and the release checklist remains `BLOCKED`.

## 9. Confirmation

- No genuine institutional key, signature, approval or trust-anchor registry was created.
- No test key was installed at `C:\ProgramData\ZEDU`, `/etc/zedu` or any production path.
- No physical corpus, participant data or real approval was used.
- Committed as `bf66db4` and pushed to `origin/main`; GitHub Actions run `49276597852` passed on Ubuntu Linux. No genuine institutional key, signature, approval or production anchor was created.
- The only temporary filesystem changes were isolated test directories and one temporary ACL probe, all removed.

## Final classification

**B3.13 CONDITIONAL — TRUST-ANCHOR CONTROLS IMPLEMENTED; DEPLOYMENT OR CI EVIDENCE INCOMPLETE**

The B3.12 F-01 path is closed in code: the production reader now rejects user-created or reparse-point trust directories, untrusted owners, weak/protected-DACL violations, key-file replacement/modification and unexpected entries, with executable tests showing that an ordinary unprivileged user cannot substitute the anchor. All local security tests pass, and GitHub Actions run `49276597852` passed on Ubuntu Linux. The remaining condition for a full PASS is an executed elevated provisioning run (owner set to `BUILTIN\Administrators` with the protected DACL). Until a genuine institution-provisioned anchor is installed and a genuine authorization is signed, production physical acceptance remains blocked.
