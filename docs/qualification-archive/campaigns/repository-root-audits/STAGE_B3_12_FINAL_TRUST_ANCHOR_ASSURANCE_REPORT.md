# STAGE B3.12 — Final Trust-Anchor Assurance Audit

- Date: 2026-12-14
- Repository: `onlinezubair2/zedu`
- Local root: `D:\REA cloned apps\evalBee v2`
- Mode: strict read-only independent audit of the B3.11 trust boundary
- Platform executed: Windows, PowerShell 7, Node.js v24.14.0, non-elevated (medium-integrity) user token
- Actual status: OD-01 to OD-13 remain `OPEN`; collection release remains `BLOCKED`; no genuine production trust anchor, physical corpus, institutional approval or real data exists.

## 1. Baseline commit and working-tree state

| Item | Value |
| --- | --- |
| Branch | `main` |
| `HEAD` commit | `5becf5578d649020d719083c807f94ecff5622f8` |
| Last commit subject | `docs(p2.10): record B3.3 CI verification result` |
| Tracked files modified | 11 |
| Untracked top-level entries | 27 |
| Untracked files (expanded) | 143 |

The B3.11 implementation is **not committed**. `tests/corpus/human-provenance.mjs`, `tests/corpus/verify-provenance.mjs`, `tests/corpus/institutional-authorization-test-harness.mjs` and `tests/institutional-authorization-selftest.js` are untracked files. `tests/corpus/corpus-manifest.mjs` and `tests/corpus-gate-selftest.js` are tracked files with uncommitted modifications. The audited target is therefore the working tree, not a reproducible commit. This audit does not commit, stage, push or alter status.

No project file or existing fixture was modified. The full test suite transiently regenerates the canonical synthetic corpus under `tests/corpus/synthetic-governance/corpus` with deterministic content; `git status` was byte-for-byte identical before and after the suite. The only non-repository state change was a temporary, deleted `C:\ProgramData` ACL/junction probe described in §3.

## 2. Source files and functions inspected

| File | Functions / regions |
| --- | --- |
| `tests/corpus/human-provenance.mjs` | `testModeActive` (51), `canonicalize` (62), `authorizationPayload` (71), `evaluateInstitutionalGate` (227), `readRealGovernanceDocuments` (302), `normaliseTrustAnchors` (322), `readProductionTrustAnchors` (367), `verifyInstitutionalAuthorization` (387), `verifyProductionInstitutionalAuthorization` (503), `evaluatePhysicalValidation` (549) |
| `tests/corpus/verify-provenance.mjs` | test-flag rejection (15-44), `--authorization` parsing (66-74), acceptance call (77-84), exit code (105) |
| `tests/corpus/institutional-authorization-test-harness.mjs` | ephemeral Ed25519 authority (13-48), test envelope signing (50-69), `allowTestAnchors: true` path (71-96) |
| `tests/corpus/corpus-manifest.mjs` | directory `realpathSync` containment (217-247), image `resolveImagePath` re-resolution (295-310), evidence-class and hash binding (351-709) |
| `tests/corpus/synthetic-governance/simulate.mjs`, `simulation.mjs` | simulation-only release path and real-governance snapshot assertions |
| `tests/institutional-authorization-selftest.js` | 57-assertion B3.11 suite |
| `tests/human-provenance-selftest.js` | 70-assertion B3.9 suite including the B3.10 forged-object path |
| `.github/workflows/p2-10-corpus-safety.yml` | CI triggers, required symlink mode, `npm test` |
| `package.json` | `test`, `lint`, `check`, `build` commands |

Production entry point: `tests/corpus/verify-provenance.mjs`. Simulation entry point: `tests/corpus/synthetic-governance/simulate.mjs`. Application source under `src/` does not import `human-provenance.mjs` or the test harness; the trust boundary is a verification/audit CLI, not a browser runtime feature.

## 3. Trust-anchor storage and access-control findings

- The Ed25519 public key registry is stored at a fixed path computed from `process.platform`: `C:\ProgramData\ZEDU\institutional-trust-anchors.json` on Windows, `/etc/zedu/institutional-trust-anchors.json` elsewhere (`human-provenance.mjs:34-36`).
- The path is not settable by CLI flag, environment variable, caller parameter or repository default. The test `ZEDU_INSTITUTIONAL_TRUST_ANCHORS` and `trustAnchorPath` inputs are ignored (selftest 280-290).
- `readProductionTrustAnchors()` uses `fs.readFileSync(PRODUCTION_TRUST_ANCHOR_PATH)` followed by `JSON.parse` and schema validation. It performs **no** `lstat`, `realpath`, file-type, ownership, ACL, reparse-point or signature check on the file or its parent directory (`human-provenance.mjs:367-385`).
- On this host `C:\ProgramData\ZEDU` does not exist, so the anchor is `unavailable` and physical acceptance is blocked. That is correct fail-closed behavior.
- Windows default ACLs do **not** protect the fixed path. `icacls C:\ProgramData` shows:
  - `BUILTIN\Users:(OI)(CI)(RX)`
  - `BUILTIN\Users:(CI)(WD,AD,WEA,WA)`
- A non-elevated (medium-integrity) probe confirmed a standard user can create a directory directly under `C:\ProgramData` and can create an NTFS directory junction there (`mklink /J` succeeded). Both probes were deleted immediately; no trust-anchor file was created.
- Consequence: on default Windows security, `C:\ProgramData\ZEDU` can be pre-created or redirected by a standard local user before or after institutional provisioning. The application cannot detect this. A user-created `institutional-trust-anchors.json` containing a self-generated Ed25519 key labelled `environment: production`, `testOnly: false`, `scopes: ["P2.10"]` is read and trusted. A read-only probe confirmed that such an unmarked, self-generated "production" anchor verifies a matching envelope (`ok: true`).
- A fixed path is therefore not, by itself, evidence of trust on Windows. The B3.11 statement that the path is "protected by deployment ACLs" is a provisioning assumption, not an enforced or verified property. A correct deployment must create `C:\ProgramData\ZEDU` itself with an administrator-only DACL before any file is placed, and must prevent reparse points; the software cannot currently prove this happened.
- POSIX `/etc/zedu` is conventionally root-owned and root-writable, so the default POSIX path is materially stronger, but it was not executed or verified here (no Linux distribution available).

## 4. Cryptographic verification findings

| Property | Finding |
| --- | --- |
| Library | Node.js built-in `node:crypto`; Ed25519 SPKI public key, `crypto.verify(null, ...)` with `Buffer.from(value, 'base64url')` (`human-provenance.mjs:469-491`). No custom cryptography. |
| Canonical serialization | Sorted-key recursive JSON canonicalization of the envelope excluding `signature` (`human-provenance.mjs:62-80`). Sign and verify use the same function. |
| Signed-field binding | All envelope fields other than `signature` are signed. An added unsigned field and an altered signed field both fail (probe: rejected). |
| Dataset binding | Authorization binds `datasetIdentifier`, `manifestSha256`, `datasetFingerprint`, `evidenceClass`; the fingerprint is a SHA-256 over sorted `{file, sha256}` image inventory (`human-provenance.mjs:96-129`). |
| Image inventory binding | `inventoryMatches` requires identical sorted file/hash inventory. A changed image invalidates review and fingerprint. |
| Scope | `validationScope === 'production'`, `requirementSet === 'P2.10'`, physical evidence class, and anchor `scopes` must include `P2.10`. |
| Issuer identity | Signature `keyId` must equal `issuer.keyId`; the anchor must match by `keyId` and `issuerId` (`human-provenance.mjs:428-431`). The issuer display `name` is signed but not compared to the anchor. |
| Validity | `approvedAt`/`notBefore` must not be in the future; `expiresAt` must be strictly after the current UTC date; anchor `notBefore`/`notAfter` are enforced. |
| Revocation | Per-issuer `revoked`/`revokedAt` and registry `revokedAuthorizationIds` are enforced. |
| Key rotation | Multiple issuers/key IDs are supported. Revocation ergonomics are weak: `revoked: true` on any issuer rejects the whole registry (`human-provenance.mjs:360-362`), so a revoked key must be removed rather than retained; a revoked non-test issuer also reports the misleading `INSTITUTIONAL_TRUST_ANCHOR_TEST_ONLY` code. |
| Replay | No nonce or one-time-use ledger. A valid envelope can be replayed for the same dataset until expiry or revocation. Because the envelope is bound to the exact manifest/fingerprint/governance hashes, replay only re-authorizes the same evidence. |
| Cross-dataset reuse | Prevented by identifier + manifest + fingerprint + evidence class + scope + governance hash binding. |
| Change invalidates | Confirmed: altering `authorizationId`, `requirementSet`, adding an unsigned field, or mismatching dataset/manifest/scope all fail. |
| Malformed dates | The `YYYY-MM-DD` regex does not validate calendar month/day; `2027-99-99` is accepted as an unexpired far-future date (probe: accepted). This is lax validation, not a signature bypass, because the signer controls the date fields. |

Cryptographic conclusion: the signature scheme, canonicalization and dataset/manifest/governance binding are sound. The failure mode is trust-root provisioning, not the Ed25519 envelope logic.

## 5. Production/test separation findings

- `evaluatePhysicalValidation()` accepts only an untrusted `authorization` envelope plus preflight/review/dataset metadata. It ignores caller-injected `institutional`, `trustAnchors`, `authorizationVerifier`, `authorizationVerified`, `trustAnchorPath` and `allowTestAnchors` properties (B3.11 selftest 134-148).
- The production wrapper rejects `ZEDU_TEST_MODE`, `ZEDU_AUTHORIZATION_TEST_MODE` and `ZEDU_MOCK_AUTHORIZATION`; reads only the fixed path; reads the real governance documents; applies `allowTestAnchors: false`; and uses the system date for authorization validity (`human-provenance.mjs:503-534`).
- The test harness generates an ephemeral Ed25519 key, marks anchors `environment: test`/`testOnly: true`, and can only return `SIMULATION AUTHORIZATION VERIFIED — TEST ONLY`. It is imported only by `tests/institutional-authorization-selftest.js` and never by the production CLI or `src/`.
- `normaliseTrustAnchors` rejects test-only issuers, non-production environments, revoked issuers, unsupported algorithms, invalid keys, missing P2.10 scope and test-looking issuer identifiers when `allowTestAnchors` is false.
- `verify-provenance.mjs` rejects `--test`, `--test-mode`, `--mock`, `--trust-anchor(s)`, `--verifier`, `--allow-test` and `--simulate-authorization`, and exits `0` only for `PHYSICAL_VALIDATION_ACCEPTED`.
- Test fixtures cannot change the production path through supported APIs. The only residual are inherent JavaScript in-process hazards (monkey-patching `fs`/`crypto` or modifying source), which are equivalent to source compromise and out of scope for a trusted-checkout model.

Test/production separation conclusion: verified and sound.

## 6. State-persistence and transition findings

- `evaluatePhysicalValidation()` is a pure function: it returns a state object and writes nothing. `verify-provenance.mjs` prints JSON and exits. There is no database, file or governance write for acceptance.
- An unauthorized call cannot persist `PHYSICAL_VALIDATION_ACCEPTED` because no acceptance is persisted at all; the state exists only in the process return value/console output.
- The simulation command writes only within `tests/corpus/synthetic-governance/` and asserts the real OD register and release checklist are unchanged; the B3.11 suite confirms this.
- Because nothing is cached, every invocation re-reads the trust-anchor registry and governance documents. A missing anchor blocks acceptance; an expired/revoked authorization blocks acceptance; a changed corpus changes the manifest/fingerprint and invalidates the prior review and any prior envelope. There is no stale "previously accepted" record to rely on.
- The real gate was measured during the audit: `total=13`, `OPEN=13`, `APPROVED=0`, `NOT APPLICABLE=0`, `releaseApproved=false`, `ok=false`. The production anchor is `unavailable` (`INSTITUTIONAL_TRUST_ANCHOR_MISSING`).

## 7. Attack scenarios attempted and results

| # | Scenario | Result |
| --- | --- | --- |
| 1 | B3.10-style forged `institutional: {ok:true, source:'real_governance_files'}` supplied to `evaluatePhysicalValidation` | Ignored; remains `PROVENANCE_REVIEW_REJECTED`/`INSTITUTIONAL_APPROVAL_PENDING`, never accepted |
| 2 | Fully populated forged envelope with a bogus signature | Rejected (`INSTITUTIONAL_SIGNATURE_INVALID`/malformed) |
| 3 | Test-signed envelope presented to production | Rejected; production stays pending |
| 4 | Test-only trust anchor forced to `environment: production` but retaining TEST names | Rejected (`INSTITUTIONAL_TRUST_ANCHOR_TEST_ONLY`) |
| 5 | Self-generated key, production-looking labels, no TEST markers, verified with `allowTestAnchors:false` | Accepted at the cryptographic layer (`ok:true`). Distinguishing it from a genuine key depends entirely on the protected fixed path |
| 6 | Extra unsigned field added to a valid envelope | Rejected |
| 7 | Altered signed field (`requirementSet`) | Rejected |
| 8 | Missing anchor registry | Fail-closed (`unavailable`) |
| 9 | Malformed date `2027-99-99` | Accepted as unexpired (lax date validation) |
| 10 | Test-mode environment variable | Rejected (`INSTITUTIONAL_TEST_MODE_REJECTED`) |
| 11 | `ZEDU_INSTITUTIONAL_TRUST_ANCHORS` / `trustAnchorPath` override | Ignored; fixed path used |
| 12 | CLI `--test` flag | Rejected, exit 1 |
| 13 | Standard user creates a directory and junction under `C:\ProgramData` | Succeeded (medium-integrity token); probes deleted |
| 14 | End-to-end forged anchor + edited governance + signed envelope | Not executed. It would require creating a fake production anchor at the fixed path and altering institutional governance records, which the read-only/no-real-approval constraint forbids. Source and ACL evidence show it is feasible for a local standard user on default Windows permissions if the governance files are writable |

## 8. Linux / CI evidence and limitations

- `wsl.exe --status` reports WSL2 present but `wsl.exe -l -v` reports **no installed distributions**; `node` in WSL is unavailable. No Linux execution was possible.
- B3.11 was not tested on Linux. The latest Linux evidence is B3.7 (WSL1 Ubuntu 24.04.3: corpus gate 231 assertions with all five `SYMLINK PASS` lines, evidence-class 48, synthetic 148). That evidence predates B3.11 and does not cover the trust-anchor path.
- The Windows corpus-gate suite skipped symlink containment tests (`218 assertions`), so there is no fresh symlink evidence for the trust-anchor path on any platform. The corpus `realpathSync` protections are unrelated to the trust-anchor file.
- `.github/workflows/p2-10-corpus-safety.yml` sets `ZEDU_REQUIRE_SYMLINK_TESTS=1`, runs `node tests/corpus-gate-selftest.js`, asserts five `SYMLINK PASS` lines, then runs `npm test`, lint, module checks and build. `npm test` would execute `institutional-authorization-selftest.js` because the runner collects every `tests/*-selftest.js` file.
- No workflow run exists for B3.6–B3.11: those artifacts are uncommitted, and the last recorded run (`49128968387`) is for B3.3 at commit `5861aff`. No workflow was pushed or triggered by this audit.
- The workflow path filters list several selftest files but **omit** `tests/institutional-authorization-selftest.js`. A change confined to that file would not trigger CI, although changes under `tests/corpus/**` would.
- The workflow is not designed to provision or test the production trust anchor and contains no ACL/reparse assertion.

## 9. Findings by severity

| ID | Severity | Finding | Evidence | Impact |
| --- | --- | --- | --- | --- |
| F-01 | **High** | The Windows trust-anchor parent (`C:\ProgramData`) is writable by standard users; the code does not verify ACLs, ownership, non-reparse status or resolved path for the registry. A standard user can create or junction `C:\ProgramData\ZEDU` and install a self-generated "production" anchor. | `icacls C:\ProgramData` grants `Users:(CI)(WD,AD,WEA,WA)`; directory + junction creation succeeded under a medium-integrity token; `readProductionTrustAnchors` uses bare `readFileSync` and a self-generated production-labelled anchor verified `ok:true` | Deployment assurance is not established. Combined with writable governance markdown, a local standard user could forge acceptance. This is a provisioning/OS-permission gap, not a flaw in Ed25519 verification |
| F-02 | Medium | No production trust anchor exists | `readProductionTrustAnchors` → `unavailable` | Correct fail-closed status; production acceptance remains impossible |
| F-03 | Medium | No Linux/native or CI execution for B3.11; no symlink/reparse test for the anchor path | WSL has no distro; uncommitted tree; workflow omission of the B3.11 selftest in path filters | Cross-platform assurance for the trust anchor is unproven |
| F-04 | Medium | `evaluatePhysicalValidation()` trusts caller-supplied `preflight` and `dataset`; it does not recompute corpus hashes itself | `human-provenance.mjs:558-563`; the CLI derives them via `validateCorpus`, but the exported API does not | An internal caller could pass a fabricated dataset matching a genuine authorization, bypassing API-level corpus re-hashing. It cannot authorize an unauthorized dataset, but the API contract should be explicit/enforced |
| F-05 | Low | Caller-controlled `now` can shift provenance-review validity | `human-provenance.mjs:554,563` | Authorization still uses the system clock, so this cannot enable acceptance without a currently valid signed envelope |
| F-06 | Low | Date regex accepts impossible calendar dates | `2026-13-45`/`2027-99-99` patterns; probe accepted `2027-99-99` as unexpired | Lax validation; signer-controlled data, no signature bypass |
| F-07 | Low | Revoking one issuer invalidates the whole registry and reuses the `TEST_ONLY` error code | `human-provenance.mjs:354-362` | Fail-closed but hinders clean key rotation/revocation audit |
| F-08 | Low | The signed authorization binds dataset/scope/governance but not the provenance-review content or reviewer | `human-provenance.mjs:453-468` | Review is separately validated but not cryptographically attested by the institution |
| F-09 | Info | No nonce; a valid envelope can be replayed for the same dataset until expiry/revocation | `verifyInstitutionalAuthorization` | Hash binding makes replay equivalent to re-authorizing identical evidence |
| F-10 | Info | In-process monkey-patching of Node core modules or source modification can subvert any JS verifier | module imports `fs`/`crypto` | Out of scope for a trusted-checkout, fresh-process CLI |
| F-11 | Low | Governance documents are plain markdown under `tests/corpus/`; `readRealGovernanceDocuments` throws on missing files | `human-provenance.mjs:302-311,514` | Editing docs alone cannot forge acceptance (hashes are signed), but the location is surprising and a missing file produces an uncaught exception (still non-zero exit) |

There is no finding of a cryptographic authorization bypass in the B3.11 code as written. The material finding is the trust-root deployment gap (F-01).

## 10. Regression verification (executed this audit)

| Gate | Command | Result |
| --- | --- | --- |
| B3.11 authorization | `node tests/institutional-authorization-selftest.js` | **57 assertions passed**, exit 0 |
| B3.10 forged-object path | `node D:\Temp\opencode\b310-probe.mjs` (temp-only probe) | Forged gate now `PROVENANCE_REVIEW_REJECTED`; forged institutional text gate `ok:false`; no acceptance |
| B3.9 provenance | `node tests/human-provenance-selftest.js` | **70 assertions passed**, exit 0 |
| B3.8 adversarial | `node tests/adversarial-evidence-selftest.js` | **58 assertions passed**, exit 0 |
| B3.7 evidence class | `node tests/evidence-class-selftest.js` | **48 assertions passed**, exit 0 |
| B3.7 corpus/symlink | `node tests/corpus-gate-selftest.js` | **218 assertions passed**; five symlink tests skipped (Windows) |
| B3.6 simulation | `node tests/synthetic-governance-selftest.js` | **147 assertions passed**; synthetic symlink case skipped (Windows) |
| Full suite | `npm test` | **90 suites / 4,831 assertions**, exit 0, no failures |
| Lint | `npm run lint` | exit 0, 0 errors |
| Static checks | `npm run check` | exit 0; 131 modules resolve; 7 bare imports declared; 7 runtime deps used |
| Build | `npm run build` | exit 0; Vite build plus service worker (64 files, 3045 KB) |
| Whitespace | `git diff --check` | exit 0 |

Working tree before and after the suite: identical. No real governance file, corpus, fixture or status was changed.

## 11. Final recommendation

The B3.11 **cryptographic design is sound and can be frozen**: Ed25519 verification, canonical signing, dataset/manifest/fingerprint/inventory binding, scope/requirement/evidence-class binding, governance-hash binding, expiry, revocation, fixed-path-only lookup, system-clock authorization, and test/production separation all behave correctly. Forged objects, test keys, test verifiers, test anchors, test-mode flags and the production CLI's test flags cannot produce `PHYSICAL_VALIDATION_ACCEPTED`.

The B3.11 **deployment assurance is not established**, because:
1. On default Windows permissions a standard user can create or redirect the fixed trust-anchor directory and install a self-generated production-labelled key (F-01).
2. No Linux or CI execution exists for B3.11, and no ACL/reparse test covers the anchor path (F-03).

A material security defect is therefore present, and a bounded remediation is warranted before any claim of production trust:
- Provision `C:\ProgramData\ZEDU` (or relocate the registry to an administrator-only store) with an explicit administrator-only DACL, create the registry before deployment, and prohibit reparse points.
- Have `readProductionTrustAnchors()` verify the resolved path, file type (not a symlink/reparse point), owner and restrictive ACL, and fail closed otherwise; consider a platform key store (for example Windows DPAPI/CryptoAPI or an admin-owned registry key) instead of a user-creatable directory.
- Add Linux execution and CI coverage for the B3.11 suite, and add the B3.11 selftest to the workflow path filters.
- Make the `evaluatePhysicalValidation()` contract explicit (require a validation-produced dataset, or re-derive hashes internally) and reject caller-supplied review clocks.

No change to the cryptographic acceptance logic is required. Real physical acceptance still requires all of the following and nothing in this audit substitutes for them:
1. A genuine institution-provisioned Ed25519 production anchor at a protected path.
2. OD-01 to OD-13 approved (or not applicable) with answer, approver and date, and a completed, signed, unblocked release record.
3. An independent non-test provenance review bound to the exact manifest, fingerprint and image inventory.
4. An institutional authorization signed over the exact dataset, P2.10 scope and current governance hashes, valid and not revoked.
5. The production verifier returning `PHYSICAL_VALIDATION_ACCEPTED`.

## Final classification

**B3.12 CONDITIONAL — CORE CRYPTOGRAPHIC CONTROLS VERIFIED; DEPLOYMENT ASSURANCE INCOMPLETE**

OD-01 to OD-13 remain `OPEN`. Collection remains `BLOCKED`. No genuine production trust anchor, institutional approval, physical corpus or real data was created, and no commit, push or workflow trigger occurred.
