# STAGE B3.11 - Institutional Authorization Trust Boundary

- Date: 2026-12-14
- Repository: `D:\REA cloned apps\evalBee v2`
- Mode: targeted security correction and adversarial verification
- Final classification: **B3.11 PASS — FORGED AUTHORIZATION REJECTED; PRODUCTION TRUST BOUNDARY ENFORCED**
- Actual status: OD-01 to OD-13 remain `OPEN`; collection release remains `BLOCKED`; no real institutional trust anchor or approval exists.

## 1. Root cause from B3.10

B3.10 proved that `evaluatePhysicalValidation()` reached `PHYSICAL_VALIDATION_ACCEPTED` from a caller-forged institutional object:

```js
institutional: { ok: true, source: 'real_governance_files' }
```

The accepting function trusted only two caller-supplied properties. There was no independent authority, no cryptographic proof and no binding to a provisioned institutional key.

Two related defects existed:

1. `evaluateInstitutionalGate()` read only the last cell of each OD row and searched for the release marker. It did not require the OD owner answer, approver, approval date or the release sign-off fields. A complete-looking text gate could therefore return `ok: true` without genuine authorization fields.
2. `testRecord` was a self-declared review flag. A caller could set it to `false` on a synthetic review, and the B3.9 test cap no longer applied.

The root cause was an **acceptance API that trusted caller-constructed authorization state** instead of requiring a verifiable institutional authorization object.

## 2. Security requirement and threat model

A caller-supplied JavaScript object, JSON document, database row, editable form or environment variable must never independently establish production institutional authorization.

The production pathway now requires:

- an independently provisioned Ed25519 institutional trust anchor;
- a signed authorization envelope whose signature verifies against that anchor;
- matching issuer, authorization scope, dataset identity, manifest SHA-256, dataset fingerprint and P2.10 requirement set;
- matching current governance document hashes;
- a valid approval period and a non-revoked issuer/authorization;
- a non-test, production-scope human provenance review.

No real key, institution, certificate, signature or approval was invented.

## 3. Trusted authorization design

`tests/corpus/human-provenance.mjs` now implements:

- `PRODUCTION_TRUST_ANCHOR_PATH`: a fixed OS path, outside the repository.
  - Windows: `C:\ProgramData\ZEDU\institutional-trust-anchors.json`
  - POSIX: `/etc/zedu/institutional-trust-anchors.json`
- `readProductionTrustAnchors()`: reads only that fixed path. There is no CLI flag, environment-variable path, caller parameter or default repository trust anchor.
- `verifyInstitutionalAuthorization()`: verifies a signed authorization envelope against a supplied trust-anchor registry. This is the cryptographic primitive; it is not the acceptance function.
- `verifyProductionInstitutionalAuthorization()`: the production wrapper. It rejects test-mode environment variables, reads the fixed trust-anchor path, reads the real governance documents, runs the structural governance precheck, and calls the verifier with `allowTestAnchors: false`.
- `evaluatePhysicalValidation()`: no longer accepts `institutional`, `trustAnchors`, a verifier or a pre-verified result. It accepts only the untrusted authorization envelope and calls the production wrapper internally. Extra caller properties are ignored.

The authorization envelope is canonicalized with sorted JSON keys, excluding the `signature` member. The signature is Ed25519 over that canonical payload. The envelope binds:

- authorization type and version;
- authorization ID and issuer identity;
- issuer key ID;
- dataset identifier;
- manifest SHA-256;
- dataset fingerprint;
- `evidenceClass: physical_validation`;
- `validationScope: production`;
- `requirementSet: P2.10`;
- OD register SHA-256;
- release checklist SHA-256;
- approval date, not-before date and expiry date.

The trust-anchor registry binds issuer ID, issuer name, key ID, Ed25519 public key, environment, validity period, P2.10 scope and revocation state. It also carries a revoked-authorization-ID list.

## 4. Institutional trust-anchor provisioning requirements

A genuine trust anchor can only be provisioned through an explicit institutional process:

1. The institution generates an Ed25519 key pair in an approved environment.
2. The private key remains under institutional control and is never stored in this repository or application.
3. The institution delivers a trust-anchor registry containing only production issuer metadata and the public key.
4. A deployment administrator installs the registry at the fixed production path with restrictive OS ACLs.
5. The registry identifies `environment: production`, has `testOnly: false`, includes `P2.10` scope, has a validity period and is not revoked.
6. The institution signs a production authorization envelope for the exact dataset and current governance documents.
7. Revocation is performed by updating the trusted registry or the revoked-authorization list.

The application does not create, infer or default to any key. If the fixed registry is missing, empty or malformed, production authorization is unavailable and physical acceptance is blocked.

## 5. Cryptographic verification behavior

The production verifier rejects or blocks:

- missing, unreadable, empty or malformed trust-anchor registries;
- test-only, synthetic, mock or non-production trust anchors;
- unknown issuers, invalid keys and non-Ed25519 keys;
- invalid signatures and altered signed payloads;
- expired, not-yet-valid or revoked authorizations;
- revoked issuers;
- wrong validation scope, wrong requirement set and wrong evidence class;
- wrong dataset identifier, manifest SHA-256 or dataset fingerprint;
- governance documents that do not match the signed hashes;
- test provenance records, synthetic identities and synthetic governance records in production;
- test-mode environment variables;
- caller-provided trust anchors, verifiers or pre-verified results.

The production wrapper uses the current system date for institutional authorization validity. A caller cannot set the authorization clock through the acceptance API.

The textual `evaluateInstitutionalGate()` remains a precheck only. It now requires OD owner answer, approver and approval date for `APPROVED` rows, a recorded reason for `NOT APPLICABLE` rows, and the release decision, reference, date, approver, signature and Data Custodian confirmation fields. It returns `authoritative: false`; it can never establish production acceptance by itself.

## 6. Test/production separation

`tests/corpus/institutional-authorization-test-harness.mjs` is test-only:

- It generates an ephemeral Ed25519 key pair in memory.
- Its trust anchors are explicitly marked `environment: test`, `testOnly: true`.
- It signs test authorization envelopes and can demonstrate a successful simulated verification.
- A simulated success is reported only as:

```text
SIMULATION AUTHORIZATION VERIFIED — TEST ONLY
```

It is not imported by `tests/corpus/verify-provenance.mjs`, `tests/corpus/corpus-gate.mjs` or application source. It cannot produce `PHYSICAL_VALIDATION_ACCEPTED`.

The production CLI `tests/corpus/verify-provenance.mjs`:

- accepts an untrusted `--authorization <envelope.json>` only for cryptographic verification;
- rejects test-mode flags such as `--test`, `--mock`, `--trust-anchor` and `--verifier`;
- reads the real governance documents and fixed trust-anchor path;
- exits `0` only for `PHYSICAL_VALIDATION_ACCEPTED`;
- prints `AUTHORIZATION: unavailable` or `invalid` when no genuine authorization is verifiable.

Tests prove that a mock successful verification, a test-signed envelope, a test trust anchor, a test-mode environment variable and a caller-supplied institutional object all leave production at `INSTITUTIONAL_APPROVAL_PENDING`.

## 7. Adversarial test results

`tests/institutional-authorization-selftest.js` passed 57 assertions covering all required scenarios:

| # | Scenario | Result |
| --- | --- | --- |
| 1 | Forged object with `approved: true` | Rejected; malformed/invalid |
| 2 | Forged object with every expected property | Rejected; no verified signature |
| 3 | Fake institution and fake authorization identifier | Rejected; unknown issuer or invalid signature |
| 4 | Arbitrary signature without a trusted key | Rejected; signature invalid |
| 5 | Self-generated public/private key pair | Simulated success only; production remains pending |
| 6 | Unknown institutional issuer | Rejected; issuer unknown |
| 7 | Altered signed approval | Rejected; signature invalid |
| 8 | Expired approval | Rejected; authorization expired |
| 9 | Revoked approval | Rejected; authorization revoked |
| 10 | Approval for a different dataset | Rejected; dataset mismatch |
| 11 | Approval for a different manifest hash | Rejected; manifest mismatch |
| 12 | Approval for a different validation scope | Rejected; scope mismatch |
| 13 | Synthetic approval presented to production | Rejected; production pending |
| 14 | Test-only verifier injected into production | Ignored; production pending |
| 15 | Test-mode environment variable | Rejected; test mode refused |
| 16 | Test-only trust anchor in a production-readable location | Not selected; production reads only the fixed path |
| 17 | Missing trust-anchor registry | Unavailable; physical acceptance blocked |
| 18 | Empty trust-anchor registry | Invalid; physical acceptance blocked |
| 19 | Malformed trust-anchor registry | Invalid; physical acceptance blocked |
| 20 | Direct invocation of acceptance entry points | Forged object, test envelope, test anchor and test verifier all fail closed |
| 21 | CLI, API, application and internal paths | CLI rejects test flags and test-signed approvals; API/internal acceptance ignores injected state; no production application entry point accepts test authorization |
| 22 | Simulation command changing production status | Simulation reports synthetic approval only; real governance unchanged |

The original B3.10 style forged institutional object now leaves the state at `INSTITUTIONAL_APPROVAL_PENDING`, never `PHYSICAL_VALIDATION_ACCEPTED`.

## 8. Preserved controls

The correction preserves:

- the seven-state validation chain;
- independent exact-hash human provenance review;
- synthetic fingerprint registry and image-marker detection;
- mixed-origin rejection;
- synthetic governance-record rejection;
- realpath and symlink protections;
- existing P2.10 corpus requirements;
- the 256 × 256 anti-tamper floor as a screen, not proof of physical origin.

The human provenance review still cannot authenticate reviewer identity or physical origin. That remains a documented human/institutional responsibility, not a software proof.

## 9. Regression and verification results

Executed on Windows:

| Gate | Result |
| --- | --- |
| B3.11 institutional authorization focused suite | 57 assertions, exit 0 |
| B3.9 human provenance suite | 70 assertions, exit 0 |
| B3.8 adversarial evidence integrity | 58 assertions, exit 0 |
| B3.7 evidence-class suite | 48 assertions, exit 0 |
| B3.7 corpus-gate suite (Windows) | 218 assertions, exit 0; symlink tests skipped on Windows |
| B3.6 synthetic governance/corpus suite | 147 assertions, exit 0 |
| Complete project suite | 90 suites / 4,831 assertions, exit 0 |
| `npm run lint` | exit 0; 0 errors |
| `npm run check` | exit 0; 131 modules resolve; 7 bare imports declared; 7 runtime dependencies used |
| `npm run build` | exit 0; production build and service worker generated |
| `git diff --check` | exit 0; no whitespace errors |

The complete suite regenerated the canonical synthetic corpus as part of its existing synthetic tests; no real corpus, governance file or release checklist was changed.

Linux:

- WSL is not installed in this environment, so the required symlink tests were not run here.
- The latest Linux evidence remains B3.7 WSL1 Ubuntu 24.04.3: corpus 231 assertions with all five symlink tests passing, evidence-class 48, synthetic 148. That evidence predates B3.11.
- No GitHub Actions workflow was run for B3.11. CI execution is not claimed.
- B3.11 is therefore verified on Windows only; the Linux/symlink assurance is not current for this working tree.

## 10. Remaining limitations

- No genuine institutional trust anchor is provisioned. Production authorization is unavailable and physical acceptance is impossible.
- The software can verify signatures against a provisioned registry but cannot prove how that registry was installed. The fixed production path must be protected by OS ACLs and the institution's provisioning process.
- An unmarked test key installed at the fixed production path by an administrator would be indistinguishable from a production key. That is a trust-anchor compromise, not a caller-object bypass; the fixed path must remain institution-controlled.
- Human provenance reviewer identity and independence remain self-declared. Cryptographic authorization does not authenticate a person.
- The B3.8 fully re-encoded/upscaled synthetic image with stripped markers remains an automated limitation requiring human provenance review.
- The filesystem validation-to-read TOCTOU residual remains documented.
- No native Linux or CI run exists for B3.11.

## 11. Actual status and conditions for real acceptance

Actual status:

- OD-01 through OD-13: 13 `OPEN`, 0 `APPROVED`.
- Collection release: `BLOCKED`; the checklist still contains the blocking markers and pending decision fields.
- No physical corpus was collected or accepted.
- No real institutional key, signature, approval or participant data was created.
- No production trust-anchor registry was created.

Real physical acceptance could occur only after all of the following:

1. The institution independently provisions a production Ed25519 trust anchor at the fixed protected path.
2. Every applicable OD-01 to OD-13 decision is approved or not applicable with the recorded answer, approver and date as required.
3. The release decision record is completed and signed by the authorised approver and Data Custodian; the release is no longer blocked.
4. An independent non-test provenance review is bound to the exact manifest SHA-256, dataset fingerprint and image inventory.
5. The institution signs an authorization envelope binding the exact dataset, manifest, fingerprint, P2.10 scope and current governance document hashes.
6. The signature verifies against the provisioned production anchor; the authorization is valid, in scope and not revoked.
7. The production verifier returns `PHYSICAL_VALIDATION_ACCEPTED`.

Until then, a valid-looking approval object cannot change the result.

## 12. Final classification

**B3.11 PASS — FORGED AUTHORIZATION REJECTED; PRODUCTION TRUST BOUNDARY ENFORCED**

The B3.10 forged institutional object no longer establishes acceptance. The acceptance API accepts only an untrusted envelope, and the envelope is verified internally against a fixed, independently provisioned Ed25519 trust anchor. Test-only keys, verifiers, trust anchors and environment flags cannot establish production acceptance. Because no genuine trust anchor exists, production authorization remains unavailable and physical validation remains blocked.

No commit or push was performed.
