# STAGE B3.14 — Final Zedu Maturity Reconciliation, Closure Sequencing and Zedeco Handoff Readiness

- **Date:** 2026-12-14
- **Repository:** `onlinezubair2/zedu`
- **Local root:** `D:\REA cloned apps\evalBee v2`
- **Branch:** `main`
- **HEAD at audit:** `90a299265bbcdbc1aef26aaba1ebc1d96fa34e61`
- **`origin/main` at audit:** `90a299265bbcdbc1aef26aaba1ebc1d96fa34e61` (0 ahead / 0 behind)
- **B3.13 implementation commit:** `bf66db4a50baa9eb307e6bcbf74a22e6feff228d`
- **B3.13 CI run:** `49276597852` (workflow run #4)
- **Mode:** independent assurance, documentary reconciliation and maturity-closure planning
- **Final classification:** **B3.14 CONDITIONAL — RECONCILIATION COMPLETE; OWNER OR INSTITUTIONAL EVIDENCE REMAINS BLOCKING**

---

## 0. Evidence-class legend (used throughout, never combined)

| Class | Meaning in this report |
|---|---|
| **Implemented** | Source code exists and is reachable from the application/runtime path. |
| **Tested synthetically** | A repository self-test or harness proves behaviour with generated/isolated inputs. |
| **Verified on Linux CI** | The committed workflow ran green on `ubuntu-latest` (GitHub Actions). |
| **Verified on real devices** | Two real phones captured real printed sheets. **Not available anywhere in this repository.** |
| **Verified on physical sheets** | A real print→photo corpus exists and was measured. **Not available.** |
| **Accepted by owner** | A dated owner decision. Scope-limited where stated. |
| **Approved by institution** | A signed institutional record. **None exists.** |
| **Deferred** | Explicitly postponed behind a documented trigger. |
| **Blocked** | Cannot proceed until an external dependency is satisfied. |

A passing test, a green CI run, a fixed path or an authorization reference does **not** establish device evidence, physical evidence, owner acceptance or institutional approval.

---

## 1. Repository synchronization and preservation

| Item | Result |
|---|---|
| Branch | `main` |
| `git rev-parse HEAD` | `90a299265bbcdbc1aef26aaba1ebc1d96fa34e61` |
| `git rev-parse origin/main` | `90a299265bbcdbc1aef26aaba1ebc1d96fa34e61` |
| Ahead / behind | `0 / 0` — local checkout equals the recorded GitHub HEAD |
| Staged changes | none |
| Modified tracked files | none |
| Untracked files preserved | `SESSION-2026-12-08.md`, `Worked exam files/`, `zedeco-review-bundle.md`, `zedeco-review-part1.md`, `zedeco-review-part2.md`, `zedeco-review-part3.md` |
| Destructive operations | none (no reset, clean, checkout or force operation) |
| Commit / push | none |

The working tree was dirty only with pre-existing untracked material. It was preserved untouched. There was no need for a fast-forward.

---

## 2. Stage A — Independent B3.13 final assurance

### 2.1 CI verification

The public GitHub Actions page for run `49276597852` (run **#4**) was inspected:

| Field | Observed |
|---|---|
| Workflow | `P2.10 Corpus Safety` / `p2-10-corpus-safety.yml` |
| Trigger | push to `main` by `onlinezubair2`, 2026-12-14 11:32 |
| Commit | `bf66db4` |
| Status | **Success** |
| Duration | 2m 19s (job `Corpus safety and regression`: 2m 14s) |
| Logs | GitHub requires sign-in to view per-step logs from this session |

Because the step logs are authentication-gated, the step-level assertions were verified against the **committed workflow file at HEAD** plus the repository-recorded outputs:

- `ZEDU_REQUIRE_SYMLINK_TESTS=1` is set for the job.
- `node tests/corpus-gate-selftest.js` is run and the step **requires exactly five `SYMLINK PASS:` lines**.
- `node tests/institutional-authorization-selftest.js` is run and must print `assertions passed` (57 on both platforms).
- `node tests/trust-anchor-hardening-selftest.js` is run and the step **requires at least three `TRUST-ANCHOR REPARSE PASS:` lines** on Linux.
- `npm test`, `npm run lint`, `npm run check` and `npm run build` all run on `ubuntu-latest`.

**Conclusion:** the Linux/CI component is genuinely complete. CI is **not** pending. The report must not repeat the older B3.13 wording that CI was unperformed.

### 2.2 Source-level security audit

Files audited in full: `tests/corpus/trust-anchor-store.mjs`, `scripts/provision-trust-anchor.mjs`, `tests/corpus/human-provenance.mjs`, `tests/trust-anchor-hardening-selftest.js`, `tests/corpus/TRUST_ANCHOR_PROVISIONING.md`.

| # | Required control | Evidence | Verdict |
|---|---|---|---|
| 1 | Fixed production path enforcement | `defaultTrustRoot()`/`defaultTrustDir()`/`defaultRegistryPath()`; `readSecureTrustAnchorRegistry({requireProductionPath:true})` rejects any other path with `INSTITUTIONAL_TRUST_ANCHOR_PATH_MISMATCH`; `readProductionTrustAnchors()` passes the fixed path. | **Enforced** |
| 2 | All path components + reparse handling | `assertNoReparsePath()` walks every component from the trusted root, `lstat`s each, rejects `isSymbolicLink`, and requires `realpath(candidate) === candidate`; runs before and after the read. | **Enforced** (exotic non-resolving tags not separately attribute-checked — see §2.3) |
| 3 | Windows owner + protected DACL | `evaluateWindowsSddl()` requires owner in `SY`/`BA`/`S-1-5-18`/`S-1-5-32-544`; DACL must be protected (`P`) and non-empty. | **Enforced** |
| 4 | Inherited ACEs, Creator Owner, Owner Rights, write/delete/create/DAC/owner-change | Rejects `ID` (inherited) ACEs; rejects `CO`/`OW` dynamic trustees; rejects any non-admin ACE whose mask intersects `WRITE_MASK` (generic all/write, write-data/append, write-EA, delete-child, write-attributes, delete, write-DAC, write-owner). Read-only ACEs for `BUILTIN\Users` remain allowed. | **Enforced** |
| 5 | Registry and sidecar integrity | Sibling `<registry>.sha256`; lowercase 64-hex required; registry bytes hashed and compared. | **Enforced** |
| 6 | File-handle identity / TOCTOU | `open` → `fstat` vs `lstat` at open, re-`fstat` and re-`lstat` after read; size/inode/device mismatch → `INSTITUTIONAL_TRUST_ANCHOR_TOCTOU`. Parsing uses the in-memory bytes. | **Enforced** (no user-space check eliminates an admin-level race — see §2.3) |
| 7 | Unexpected directory entries | `readdirSync`; only the registry and sidecar are permitted, otherwise `INSTITUTIONAL_TRUST_ANCHOR_UNEXPECTED_FILE`. | **Enforced** |
| 8 | Key fingerprint, issuer metadata, validity, revocation, replacement | Secure store validates `provisionedAt`, `provisioningAuthority`, `provisioningReference`, per-issuer `installedAt`, SPKI SHA-256 `keyFingerprint`, Ed25519. `normaliseTrustAnchors()` rejects revoked key IDs, checks fingerprint match, validity dates, P2.10 scope, test-only/non-production/revoked issuers. `verifyInstitutionalAuthorization()` checks approval validity, issuer match, anchor validity, revocation, scope. Provisioning supports `--replace-key`, `--revoke-authorization`, `--revoke-key` with `rotationHistory`. | **Enforced** |
| 9 | Test/production separation | `requireProductionPath`; `testOnly`/`environment`; `allowTestAnchors` false on the production path; `TEST_MODE_ENV_KEYS` rejected; provisioning rejects TEST/SYNTHETIC/SIMULATION/MOCK identities in production and requires an explicit non-production `--root` for test. | **Enforced** |
| 10 | Elevated provisioning + `--authorize-install` | `isElevated()` requires high-integrity/root; `main()` refuses without `--authorize-install`; `provisionTrustAnchor()` returns `NOT_ELEVATED` before writing. | **Enforced in code; real elevated `setowner` run not executed** |
| 11 | Production-path substitution / failure behavior | Fail-closed codes `PATH_MISMATCH`, `REPARSE_POINT`, `INSECURE_OWNER`, `INSECURE_ACL`, `INTEGRITY`, `TOCTOU`, `UNEXPECTED_FILE`, `ACL_UNAVAILABLE`. `evaluatePhysicalValidation()` maps any failure to `INSTITUTIONAL_APPROVAL_PENDING` with `authorizationStatus` `insecure`/`unavailable`/`invalid`; it cannot return `PHYSICAL_VALIDATION_ACCEPTED`. | **Enforced** |
| 12 | Public function / test option bypassing the trust boundary | `evaluatePhysicalValidation()` accepts only an untrusted authorization envelope; it does not accept a caller-supplied anchor, verifier or gate. `readProductionTrustAnchors()` always uses the fixed path and `requireProductionPath: true`. Low-level `readSecureTrustAnchorRegistry({requireProductionPath:false})` and injectable `aclInspector` are test seams only and do not produce physical acceptance. | **No production bypass found** |

### 2.3 Documented limitations — independent assessment

| Limitation | Assessment | Residual risk |
|---|---|---|
| Real `setowner BUILTIN\Administrators` elevated provisioning step not executed | Confirmed. The `icacls` sequence was executed on an isolated temporary directory; the owner-change step requires elevation and is the one unexecuted deployment step. | **Real elevated provisioning evidence is the outstanding B3.13 condition.** |
| Exotic reparse tags not separately attribute-checked | Confirmed. Symlinks, junctions and any tag that resolves elsewhere are caught by `lstat`/`realpath`. Other tags that neither present as symlinks nor resolve elsewhere are not attribute-inspected. | Low–moderate; the protected DACL and path checks remain the primary boundary. |
| Institutional source/authenticity of the public key is external | Confirmed. No software check can prove that a key came from the institution. The authorization reference is a declaration, not proof. | **Institutional, not software-provable.** |
| PowerShell dependency for Windows ACLs | Confirmed. `pwsh` with `powershell.exe` fallback; fails closed if neither is available. | Operational. |
| TOCTOU residual | Confirmed. Open-handle identity and post-read restatement detect replacement, but an administrator-level writer can still race. | Accepted residual. |

### 2.4 B3.13 outcome

**B3.13 CONDITIONAL — CODE AND CI VERIFIED; REAL ELEVATED PROVISIONING EVIDENCE PENDING**

Rationale: the B3.12 F-01 security boundary is closed in code and proven by executable adversarial tests; the Linux/CI component is green. A successful source audit and a CI run do not substitute for the real elevated provisioning run (`setowner Administrators` with the protected DACL) against a genuine institution-supplied Ed25519 public key. No genuine anchor, authorization or approval exists.

---

## 3. Stage B — Outstanding maturity-record conflicts

### 3.1 P4.3 — Student Result Delivery

Controlling specification: `08-phase-4-institutional.md` §8.3, Table 31. `D-033` governs the relay.

**What exists (source + synthetic tests):**

| Requirement | Source | Evidence | Class |
|---|---|---|---|
| Manifest CSV builder (roll, name, roster email, card filename, exam, date) | `src/services/delivery.js:73` | `tests/delivery-selftest.js` — 21 assertions green | Implemented / tested synthetically |
| Manifest paired with per-student PDF ZIP in the **user flow** | ZIP exists via `results-list-view.js:230` (`buildPerStudentPDFs`); manifest builder is **not imported by any view** | no UI wiring | **Missing** |
| Per-student PDF card | `result-detail-view.js:95` (`buildResultCardPDF`); `results-list-view.js:230` (ZIP) | `reports-selftest`, `report-export-selftest` green | Implemented / tested synthetically |
| Per-student Web Share (`navigator.share`) | **no `navigator.share` / `navigator.canShare` anywhere in `src/`** | none | **Missing** |
| Single-file offline HTML result card builder | `src/services/delivery-html.js:22` (`buildResultHTMLCard`), `toCardResult` | `tests/delivery-html-selftest.js` 48 + `tests/delivery-html-wire-selftest.js` 29 green | Implemented / tested synthetically |
| HTML card **export UI / offline `file://` render** | builder is **not imported by any view** | no UI or browser `file://` test | **Missing** |
| `escapeHtml()` (5 characters) + safe JSON `<` → `\u003c` | `src/services/escape-html.js:9,24` | hostile-name suites green | Implemented / tested synthetically |
| Institutional HTTPS relay (D-033) | **no relay module, no settings, no endpoint/token, no confirmation UI** | none | **Missing** |
| Disabled by default / explicit opt-in / recipient-count + host confirmation / HTTP rejection / fake-endpoint test / no send without confirmation | **none exist** | none | **Missing** |

**Verdict:** P4.3 is **partially implemented at the service layer only**. The board's `done` status is not supported. The service builders and their unit tests are real and green, but the user-facing workflow specified by §8.3 — manifest download paired with the ZIP, Web Share, offline HTML card export, and the opt-in HTTPS relay with confirmation and fake-endpoint verification — does not exist in the application. The relay remains correctly absent/disabled; that is the safe state, not a completed feature.

A narrowly scoped completion task is defined in the closure roadmap (P4.3-C). It must not weaken D-003 or D-033 and must never transmit real student data to an external endpoint during testing.

### 3.2 Phase 2 and Phase 3 acceptance checklists

The board marks P2.1–P2.9 and P3.1–P3.4 `done`, while most acceptance checkboxes remain unticked. Source and dedicated self-test suites exist for the implementation, so the unticked state is **stale documentation, not absence of code**. However, it is not formal acceptance, and some criteria require physical/real-device evidence that does not exist.

| Work item | Implementation + green suite | Class | Still missing |
|---|---|---|---|
| P2.1 Geometry/presets | `sheet-geometry-selftest` 116; `sheet-renderer-selftest` 119; `check-sheet-print` 200/200 | Implemented / synthetic | formal sign-off |
| P2.2 Renderer/QR/ArUco | `sheet-renderer` 119; `standard-sheets` 189; `check-sheet-print` | Implemented / synthetic | dictionary freeze by P0.8 (D-019); printed-fixture interoperability |
| P2.3 Fixture factory | fixture factory 264; `scan-decoder` 19 | Implemented / synthetic | stable report format sign-off |
| P2.4 Registration | `aruco-fiducials.js`; `adm-reader` 32 + scale 71; `validate-adm` PASS | Implemented / synthetic | P0.8 spike; recorded LICENSE/D-020 exit; physical captures |
| P2.5 Thresholding v1 | `thresholding-selftest` 47 | Implemented / synthetic | — |
| P2.6 Mark reading/confidence | `mark-confidence` 60; `omr-reader` 29; `scan-decoder` 19 | Implemented / synthetic | real-sheet calibration |
| P2.7 Review queue | `scan-review` 13; `review-export` 70 | Implemented / synthetic | audit-sample rate on real data |
| P2.8 Camera/batch | `batch-scan` 52; `scan-chooser` 23; `scan-live-annotation` 16 | Implemented / synthetic | real-device capture/dry-run |
| P2.9 Quick scan/key library | `quick-scan-workflow` 140; `quick-scan-promotion` 151; `answer-key-library` 38 | Implemented / synthetic | — |
| P2.10 Real-sheet corpus | none | **Blocked** | 60 physical photographs, two labellers, adjudication, manifest, institutional approvals |
| P3.1 Adaptive + Sauvola | `thresholding` 47 | Implemented / synthetic | corpus-calibrated window/k |
| P3.2 CCIMBGI | `ccimbgi` 21 | Implemented / synthetic | corpus calibration |
| P3.3 Hybrid metric | `hybrid-metric` 21 | Implemented / synthetic | corpus calibration |
| P3.4 Capture gates | `capture-gates` 44 | Implemented / synthetic | live dry-run on both target phones |
| P3.5 Harness/calibration/v1.0 gate | `robustness-harness` 50 | Implemented / synthetic (partial) | real-sheet gate, calibration record, release checklist, v1.0.0 tag |

**Verdict:** the implementation is present and synthetically tested. The checklists must not be bulk-ticked: P0.8-dependent dictionary/licence criteria, P2.10, P3.4 live dry-run and P3.5 release criteria lack the required evidence class. Formal acceptance remains open.

### 3.3 P0.8 — Real-Device Recognition Spike

Controlling specification: `04-phase-0-foundation.md` §4.8.

| Check | Finding |
|---|---|
| Board status | `not started` |
| `spikes/p0-8/` folder | **absent** (`Test-Path spikes` = False) |
| Capture log / device measurements | **none** |
| D-019 dictionary freeze | still provisional; `ARUCO` is the expectation, not a spike result |
| D-020 licence disposition | Work_Log records an `npm run check-licenses` result (js-aruco2 MIT, 658→662 components), but the §4.8 exit-criterion record (LICENSE read from the NPM tarball + full package LGPL/GPL/AGPL scan + disposition) is not closed by a spike |
| Two phones / two lighting / 12 captures each | **none** |
| Reprojection residual / effective dpi / EXIF / bubble decisions | **none** |

**Verdict:** P0.8 remains **not started / blocked on owner device evidence**. The older note claiming completion is unsupported. Synthetic browser tests are not a substitute. The required owner deliverable is the two-phone, two-lighting capture log with the §4.8 measurements and the D-019/D-020 exit records.

### 3.4 Formal milestone reconciliation (M0–M5)

| Milestone | Gate criteria (10 §10.2) | Evidence | Verified status | Missing / release implication |
|---|---|---|---|---|
| **M0 Foundation** | scaffold, storage+migration, i18n, shell, register, installable offline shell, test infra — all green | P0.1–P0.7 ticked; `npm test`, check, lint, build, installability green | **Evidence complete; formal sign-off not recorded** | No formal milestone acceptance. No release attached. |
| **M1 Grading core** | keys → scores → ranking → analytics → exports green | P1.1–P1.6 ticked; scoring/ranking/analytics/report suites green | **Evidence complete; formal sign-off not recorded** | No formal acceptance. |
| **M2 Recognition** | fixture print→scan→grade→review→export 10/10, per-mark 100% clean, ArUco ≤2 px, bands routing; **real-sheet corpus complete (40+20) and manifested** | P2.1–P2.9 green synthetically; P2.10 absent; P0.8 absent | **Not acceptable** | P2.10 physical corpus and P0.8 evidence. Blocks v1.0 path. |
| **M3 v1.0 release** | synthetic targets (≥99.5% clean / ≥98% degraded; review 5–10%/1–2%); real-sheet gate (silent ≤0.5%, per-mark ≥98%); installability, offline reload, licence audit; v1.0.0 tag | P3.1–P3.4 green synthetically; P3.5 blocked; P2.10 absent; release checklist unsigned | **Not acceptable** | P2.10 → P3.5 calibration → S11B → tag. **v1.0.0 must not be issued.** |
| **M4 Institutional** | PDF batch, pre-filled packs, delivery, SIS export, records integration + promote; institutional end-to-end demo | P4.1, P4.2 (D-083), P4.4 done; P4.5 accepted connected-stage scope; P4.3 partial | **Partially implemented; gate table superseded; not passed** | Old "pre-filled packs" wording superseded by D-083; effective scope recorded in D-086. P4.3 completion still required. |
| **M5 Reach** | i18n en+hi, multi-page presets, barcode, CNN 0.92 + kill switch, ICR verify-first, view coverage | none; Phase 5 not started | **Not started** | All P5.1–P5.6 + S17. |

**Verdict:** board row status is not milestone acceptance. M0 and M1 may be formally accepted if the owner records the sign-off; M2/M3 are blocked; M4 is partial and must be assessed against the revised scope; M5 is not started.

---

## 4. Stage C — Approved M4 scope reconciliation

Approved historical changes that must be preserved:

- **D-083** revised P4.2 to reusable annual OMR sheet stock (supersedes pre-filled, exam-bound packs).
- The owner **accepted P4.5 for the connected-stage scope on 11/12/26**.
- Exam-bound per-student packs, exam-bound batch PDF and a distinct user-facing delivery/processing action remain **outside the accepted P4.5 scope**.
- Original in-memory Quick Scan sessions do not survive reload; attachment-only recovery is accepted.

The old M4 gate table in `10-roadmap-milestones.md` §10.2 still names "pre-filled packs" and a general "delivery" stage. That conflicts with D-083 and the owner's Option A acceptance. The exact supersession is now recorded append-only as **D-086** in `DECISIONS.md`:

- P4.2 is **reusable annual stock**, not pre-filled packs.
- P4.5 is accepted only for the **connected-stage** scope.
- M4's effective requirements are P4.1, P4.2 (annual stock), P4.3 (student result delivery, still incomplete), P4.4 and the accepted P4.5 scope.
- Exam-bound pack, exam-bound batch PDF and a distinct delivery/processing action are **out of the approved M4 scope** and must not be reported as a full institutional pass.
- M4 cannot pass until P4.3 is completed and its checklist is evidenced.

No approval was manufactured and no decision history was rewritten.

---

## 5. Evidence ledger — what is and is not established

| Claim | Established? | Evidence class |
|---|---|---|
| The application builds, tests and lints on Windows | **Yes** | 91 suites / 4,890 assertions; check 131 modules; lint 0 — local re-run 2026-12-14 |
| The corpus safety and security suites pass on Linux | **Yes** | CI run `49276597852` success; committed workflow requires 5 symlink, 57 authorization, ≥3 reparse, full suite, lint/check/build |
| B3.13 trust-anchor controls close F-01 in code | **Yes** | Source audit + 59-assertion adversarial suite |
| A real elevated trust anchor was provisioned | **No** | `setowner Administrators` not executed; no genuine key |
| Physical P2.10 corpus exists and was measured | **No** | no corpus, no manifest, all OD `OPEN` |
| P3.5 calibration and the v1.0 gate ran | **No** | blocked by P2.10 |
| P4.3 delivery is user-facing and complete | **No** | service builders + tests only; no UI, share or relay |
| P0.8 device spike completed | **No** | no spike folder, no captures |
| M0–M5 formally accepted | **No** | no sign-off recorded; board rows are not acceptance |
| M4 approved scope = D-083 + accepted P4.5 | **Yes** | owner record 11/12/26; D-083; now D-086 |

---

## 6. Final classification

**B3.14 CONDITIONAL — RECONCILIATION COMPLETE; OWNER OR INSTITUTIONAL EVIDENCE REMAINS BLOCKING**

The documentary conflicts are now reconciled to the evidence: B3.13 is correctly CONDITIONAL (code + CI verified, elevated provisioning pending); P4.3 is correctly partial rather than done; Phase 2/3 implementation is present but not formally accepted; P0.8 is not started; M0/M1 are evidence-complete without sign-off; M2/M3 are blocked; M4 is partial under the revised scope; M5 is not started. A complete, evidence-based closure roadmap has been produced. Zedu cannot be called fully mature, v1.0 cannot be released, and Zedeco escalation cannot begin until the owner/institution evidence in the roadmap is supplied.

---

## 7. Deliverables produced by B3.14

| Deliverable | Path |
|---|---|
| This report | `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md` |
| Closure roadmap | `ZEDU_MATURITY_CLOSURE_ROADMAP.md` |
| Status correction | `PROGRESS.md` (snapshot, P4.3 board, audit notes, validation, session log) |
| Check log | `docs/CHECKS.md` (B3.14 re-verification note) |
| README clarity | `README.md` (B3.14 report reference; P4.3 surface gap) |
| Engineering log | `Work_Log.md` (append-only Session 88) |
| Decision records | `DECISIONS.md` (append-only D-086 M4 scope; D-087 Zedu→Zedeco sequencing) |

No application source, parameter, security control or release gate was weakened or changed by B3.14.

---

## 8. Immediate next action

1. Do **not** release v1.0.0 or declare M3/M4/M5.
2. Execute the roadmap in dependency order: D1 P0.8 owner spike → D2 institution trust anchor + elevated provisioning → D3 P2.10 governance/physical corpus → D4 P3.5 calibration and M3 → D5 P4.3 completion and M4 → D6 P5/S17/M5 → D7 Zedeco handoff package.
3. The first executable owner action is the P0.8 two-phone capture spike and the accompanying D-019/D-020 records.
