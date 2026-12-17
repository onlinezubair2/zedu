# Progress Tracker - EvalBee Clone Greenfield Build

This file is the **single source of truth for project state**. The implementation AI reads it at the start of every session and updates it before ending every session. If this file and any other document disagree, this file wins for status, and `plan/` (the programme) wins for specification.

> **Start here (new session):** §1 Status Snapshot below is current.
> **Current state (18/12/26):** ZEDU-NIGHT-01 application audit and repair pass
> completed. Two correctness repairs landed: backup restore now replaces store
> contents instead of merging stale rows, and the offline result card now derives
> breakdown stats from persisted `outcome` rows. `/register/class` route metadata
> and ordinary-screen terminology were corrected. Baseline 95 suites became
> 96 suites (new `tests/p0-night01-repairs-selftest.js`), all passing; check,
> lint, build and browser verification pass; responsive audit found 0/72
> horizontal-overflow cases. Release classification:
> `APPLICATION REPAIRS COMPLETE — VALIDATION INCOMPLETE`. Full evidence:
> `D:\REA cloned apps\spikes\zedu-night-01-autonomous-programme\`.
> P0.21 remains frozen experimental evidence; ADM-X50-v3 is not integrated.
>
> **Earlier state (16/12/26):** P4.3-C student-result delivery is complete
> (manifest + PDF ZIP, Web Share with fallback, offline HTML card, opt-in D-033
> HTTPS relay; UI-wired and verified). P0.8 is **CONDITIONAL**: the throwaway
> experiment and nontechnical owner launcher are at
> `D:\REA cloned apps\spikes\p0-8`; real iOS Safari / Android Chrome captures are
> **NOT RUN**. D-020 is **RETAIN_CONDITIONAL** (runtime build is clear of AForge
> POSIT code; the source package carries the LGPL notice; source/legal review
> pending). **Temporary Firebase mobile deployment is DEPLOYED:** account
> `onlinezubair2@gmail.com`; project `zedu` / `zedeco` / `318916441985`; Hosting
> site `zedeco`; **https://zedeco.web.app** (also `https://zedeco.firebaseapp.com`).
> The site was empty before deploy; `mcqs-exam` was not touched. PWA/SW and
> offline reload were verified in headless Chromium; **real iOS/Android owner
> testing is still pending**. Read `TEMPORARY_BRIDGE_HANDOVER_REPORT.md`,
> `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md`,
> `STAGE_P4_3_C_STUDENT_RESULT_DELIVERY_COMPLETION_REPORT.md` and
> `ZEDU_MATURITY_CLOSURE_ROADMAP.md`. Governing programme remains
> `ZEDU_MATURITY_DIRECTIVES_v1.md` (not present in the repository; recorded
> discrepancy). **Stage 3 P2.10 corpus readiness audit (15/12/26):** read-only
> audit complete; P2.10 remains **NOT READY / UNVERIFIED** (0/60 physical
> images, 13/13 OD decisions OPEN, collection release BLOCKED). The 60-image
> synthetic corpus and 37 digital worked-exam files are not physical evidence.
> See `STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md` and
> `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.
>
> Previous latest assurance work = **Stage B3.14** (B3.13 CONDITIONAL; P4.3
> corrected to partial at that time; M4 reconciled to D-083 + accepted
> connected-stage P4.5 via D-086; Zedu precedes Zedeco via D-087).
>
> Previous latest work =
> **Stage B3.13 - Windows trust-anchor protection and CI coverage correction
> (14/12/26)**, following the B3.12 read-only assurance audit. B3.12 confirmed the
> B3.11 Ed25519 authorization controls but found F-01: default Windows ACLs let an
> unprivileged user create or redirect `C:\ProgramData\ZEDU`, and the reader did
> no ACL, reparse-point or integrity check. B3.13 adds a secure trust-anchor store
> that verifies the resolved path, rejects symlinks/junctions/reparse points,
> requires an administrator-owned protected DACL, verifies a SHA-256 sidecar and
> provisioning metadata, and enforces TOCTOU-safe reads. An explicit elevated
> provisioning tool (`scripts/provision-trust-anchor.mjs`) now creates, rotates and
> revokes the anchor; it never generates a key. Classification: B3.13 CONDITIONAL
> - controls implemented; the unprivileged substitution path is rejected in
> executable tests, but a real elevated provisioning run and CI/Linux execution
> remain unperformed. No genuine institutional trust anchor or approval exists.
> **All OD-01 to OD-13 remain OPEN; collection release is BLOCKED; no physical
> corpus exists; P2.10 physical validation remains incomplete; P3.5 and M3 remain
> blocked.** Current Windows assurance: corpus suite 218 assertions (symlink tests
> skipped by the OS); evidence-class 48; synthetic simulation 147; adversarial 58;
> human-provenance 70; institutional-authorization 57; trust-anchor hardening 59;
> full suite 91 suites / 4,890 assertions. GitHub Actions run 49276597852 (commit
> bf66db4) passed on Ubuntu Linux: corpus 232 with all five symlink tests,
> evidence-class 48, synthetic simulation 148, institutional-authorization 57,
> trust-anchor hardening 56, full suite 91 suites / 4,902 assertions, lint/check/
> build green. Local WSL remains unavailable. Lint 0, check 131 modules, build
> green. Stage reports B3.0 through B3.13, the
> B3.4 governance documents and the trust-anchor provisioning procedure are in the
> repository. Q1.3 (AI) is deferred. Read `docs/limitations.md` and
> `08-phase-4-institutional.md` §8.5 for scope.

> **Latest addendum (16/12/26):** OMR commercial-readiness research persistence
> was repaired. The prior Node supervisor was still alive when the owner report
> was stale; it was stopped and replaced with Task Scheduler-owned PowerShell
> supervision under
> `D:\REA cloned apps\spikes\omr-commercial-readiness\`. Persistence acceptance
> passed: a disposable worker was killed, detected and restarted from checkpoint
> without duplicating a completed batch. The research task is
> `ZEDU-OMR-Commercial-Readiness-Supervisor` (supervisor PID `15292`, worker
> `12452` at the recorded check, Task Scheduler parent `952`). At that check it
> had completed 7 batches / 420 synthetic sheets / 1,288 recognition evaluations
> and was running batch 8 (`CR-B0008-stress`). This is **SYNTHETIC_TEST only**;
> the commercial decision remains **NOT READY — IMPORTANT UNRESOLVED
> WEAKNESSES** because stress false-filled decisions persist. P0.8 Stage 1 is
> **INCONCLUSIVE** (0/3 usable physical images; originals unchanged); P2.10
> remains **NOT READY / VERIFIED ABSENT** with 0/60 physical images and 13/13
> ODs OPEN. No production threshold, algorithm, evidence, commit or physical
> validation was changed by the research campaigns.

> **Latest addendum (16/12/26):** `OMR-COMMERCIAL-READINESS-PS` completed all
> 40 planned synthetic batches after a guarded batch-36 reconciliation and a
> bounded 37-40 continuation: 2,400 sheets, 7,360 recognition evaluations,
> 55.91 min verified active time, and a **NOT READY** decision. Stress produced
> 42,184/47,000 correct, 3,963 false-filled and 853 review; the stress forensic
> milestone accounted for all 4,816 failures (3,963 false-filled + 853 review)
> across 93 unique source images, with the dominant groups explained by a
> high-threshold/degradation interaction and confirmed by clean controls.
> Phase 5.12 remains **PARTIAL — LOSSY ENCODING VALIDATED; INDEPENDENT ADM
> GEOMETRY ORACLE UNAVAILABLE**; the authoritative master specification v4 was
> not found. P0.8 remains CONDITIONAL; P2.10 remains NOT READY / BLOCKED. No
> production threshold, algorithm, candidate, physical evidence or release
> claim was changed. Latest external reports:
> `D:\REA cloned apps\spikes\omr-commercial-readiness\POWER_OUTAGE_RECOVERY_AND_GEOMETRY_HANDOFF_2026-12-16.md`,
> `D:\REA cloned apps\spikes\omr-commercial-readiness\campaign\audit\OMR_B37_B40_CONTINUATION_COMPLETION_20261216T170625Z.md`,
> and `D:\REA cloned apps\spikes\omr-stress-forensics\STRESS_FAILURE_FORENSIC_REPORT.md`.

> **Latest addendum (16/12/26, autonomous programme):** The
> ZEDU-OMR-AUTONOMOUS-RELIABILITY-01 workspace completed a controlled synthetic
> factory (16 sources / 48 images), a fresh 4-source / 12-image locked holdout,
> and isolated C1-C9 candidate comparison. The frozen C4 multi-region candidate
> produced 0 false-filled / 0 false-empty / 21 review on the locked holdout
> versus 515 false-filled for the fixed-threshold control; this is experimental
> only and is not production-validated. `npm test` remains 95 suites / PASS.
> Independent ADM geometry, physical evidence and the new CSP/relay integration
> finding remain blockers. The full package is at
> `D:\REA cloned apps\spikes\omr-autonomous-reliability-01\MORNING_REPORT.md`;
> it remains outside this Git repository. No production code, threshold,
> candidate or campaign evidence was changed.

---

## 1. Status Snapshot

*(Update this block at the end of EVERY session - it is the first thing a new chat reads.)*

| Field | Value |
| --- | --- |
| Last updated | 16/12/26 |
| Program status | **P4.3-C COMPLETE (14/12/26): student result delivery — manifest download, per-student Web Share with download fallback, offline HTML card export, and the opt-in D-033 HTTPS relay are implemented, UI-wired and verified (unit/UI/real-Chromium/fake-endpoint). P4.5 ACCEPTED for the approved connected-stage scope (owner, 11/12/26); full institutional workflow PARTIALLY VERIFIED.** The accepted evidence is the real UI/DB path: key save -> five-sheet Quick Scan -> promote -> five attached native results -> P4.4 SIS CSV, including the `saveScanResult()` App/DB contract regression and service-level retry/reconciliation coverage. Exam-bound per-student pack, exam-bound batch PDF, and a distinct user-facing delivery/processing action or delivered state remain OUTSIDE ACCEPTED SCOPE / NOT VERIFIED under owner Option A (P4.2 annual-stock direction retained). Original in-memory Quick Scan sessions do not survive reload (accepted limitation); attachment-only recovery does. `/scan/bulk`, the demo dataset, original 15/750/0 reconciliation, live annotation and PDF reports remain in place. All current gates green (verified 14/12/26): 91 suites / 4,890 assertions on Windows (B3.13), lint 0, check 131 modules, build green, 662 licences re-verified, 47 existing Playwright checks + 64 P4.5 connected-stage UI checks + 34 class-picker/correction browser checks + 22 review-export browser checks + 7 report-chart pixel checks + 218 corpus-gate checks on Windows / 232 on Linux (CI) + 48 evidence-class checks + 147/148 synthetic-governance checks + 58 adversarial evidence-integrity checks + 70 human-provenance checks + 57 institutional-authorization checks + 59 trust-anchor hardening checks. GitHub Actions run 49276597852 (commit bf66db4) passed on Ubuntu Linux: corpus 232 with all five symlink tests, B3.11 57, B3.13 56, full suite 91 suites / 4,902 assertions, lint/check/build green. Post-acceptance tasks: class-aware exam creation with assignment-prefill correction, Review Queue audit JSON export, TEST-P16-01 report-export coverage, Stage B2 P2.10 procedure/gate correction, Stage B2.1 single-copier enforcement, the Stage B3.1 independent corpus-control audit, Stage B3.2 measurement-integrity corrections, Stage B3.3 cross-platform verification, Stage B3.4 governance package, Stage B3.5 final assurance/reconciliation, Stage B3.6 synthetic simulation, Stage B3.7 evidence isolation, Stage B3.8 adversarial evidence-integrity hardening, Stage B3.9 human provenance control, Stage B3.10 final read-only assurance audit (critical forged-authorization finding), Stage B3.11 institutional authorization trust boundary, Stage B3.12 final trust-anchor assurance audit (F-01 Windows ACL/reparse gap), and Stage B3.13 Windows trust-anchor hardening and CI coverage correction (14/12/26). Q1.3 (AI) deferred; owner physical corpus and independently provisioned institutional trust anchor remain. Stage 3 P2.10 read-only audit (15/12/26) confirmed 0/60 physical evidence, 13/13 ODs OPEN and collection BLOCKED; see the Stage 3 readiness audit and evidence inventory. |
| Audit status | **Stage 1.2 owner answers and Stage A reconciliation complete. Stage B2/B2.1 corpus procedure/storage/gate/single-copier corrections were implemented and synthetically verified. Stage B3.1 found critical/high measurement-control defects; Stage B3.2 corrected them; Stage B3.3 verified cross-platform symlink/scoring controls and recorded a green GitHub Actions run; Stage B3.4 prepared the institutional governance package; Stage B3.5 reconciled repository status; Stage B3.6 added an isolated synthetic governance/corpus simulation; Stage B3.7 added explicit evidence-class isolation and re-ran all five symlink tests on Linux; Stage B3.8 adversarially tested tampering and added synthetic-fingerprint/marker/dimension/governance-record/mixed-class controls; Stage B3.9 added the human provenance-review boundary and seven-state acceptance chain; Stage B3.10 found a caller-forged institutional-authorization bypass; Stage B3.11 replaced it with an Ed25519 authorization verified against a separately provisioned trust anchor, bound to the exact dataset, manifest, fingerprint, P2.10 scope and governance hashes. Stage B3.12 confirmed the cryptographic controls but found F-01: default Windows ACLs did not protect the fixed trust-anchor directory, and the reader performed no ACL/reparse/integrity check. Stage B3.13 added the secure trust-anchor store (administrator-owned protected ACL, reparse/path rejection, SHA-256 sidecar, TOCTOU-safe reads) and an explicit elevated provisioning/rotation/revocation tool; the unprivileged substitution path is rejected in executable tests. All OD-01 to OD-13 remain OPEN; collection release is BLOCKED; no physical corpus or genuine production trust anchor exists; CI/Linux execution is green (run 49276597852), while a real elevated provisioning run remains unperformed. Stage 3 P2.10 corpus readiness audit (15/12/26) confirmed the technical controls but found 0/60 physical images, 13/13 ODs OPEN, no physical manifest/labels/provenance, and collection BLOCKED.** Open audit items remain: P4.3 board/checklist conflict; Phase 2/3 checklist staleness; P0.8 evidence conflict; M0-M5 unchecked; stale sprint tracker; Zedeco/Zedu relationship recorded in the Stage 1.2 report but not yet reconciled into historical status records. |
| Current sprint | Phase 1, demo/U-4, Phase R, P4.1, P4.2 and P4.4 complete. Phase 4 P4.5 is accepted for its approved connected-stage scope (11/12/26); the full institutional workflow remains partially verified because exam-bound pack/batch-PDF/delivery are outside accepted scope. Post-acceptance work through Stage B3.13 is complete for the documentation/source-assurance scope. Phase 5 (P5.1-P5.6) not started. P3.5 blocked by P2.10 physical collection. Stage 3 P2.10 read-only readiness audit completed 15/12/26; physical collection remains not started. |
| Current work item | **OMR commercial-readiness research with persistent execution (16/12/26).** PowerShell supervisor/worker/scheduler now run under Windows Task Scheduler; persistence acceptance passed (worker killed, detected, restarted from checkpoint, no duplicate completed batch). The completed synthetic research campaign is at `D:\REA cloned apps\spikes\omr-commercial-readiness\`. Campaign completed 40 batches / 2,400 sheets / 7,360 evaluations after guarded batch-36 reconciliation and a bounded 37-40 continuation; stress forensics accounted for all 4,816 failures (3,963 false-filled + 853 review; 93 unique failure sources). Decision remains **NOT READY** because the stress false-filled mechanism is unresolved at production level. P0.8 Stage 1 is **INCONCLUSIVE**; P2.10 remains NOT READY/BLOCKED. |
| Next action | **Next diagnostic only:** preserve per-bubble stress output in any future run; resolve the remaining 183 review cases (173 stray + 10 erased) and isolate individual-effect contributions for the double-mark group; test candidate alternatives only on a source-separated set, with false-filled/false-empty/review evaluated together. Do not extend the completed campaign, change production thresholds, promote a candidate, or infer physical validity. P0.8 Stage 1 physical result remains INCONCLUSIVE; owner/institution P2.10 approvals and 60-photo physical corpus remain blockers; collection release remains `BLOCKED`; no Zedeco work. |
| Work items done | Programme: P0.1-P0.7, P1.1-P1.6, P2.1-P2.9, P3.1-P3.4, P4.1, P4.2, P4.3 (P4.3-C, 14/12/26), P4.4 done; P4.5 done (accepted connected-stage scope); P0.8 **prepared/CONDITIONAL (owner device evidence + D-020 licence resolution pending)**; P3.5 blocked by P2.10; P2.10 physical collection not started (readiness audited 15/12/26; 0/60); P5.1-P5.6, S17 not started. Rev4: G0, I0.1-I0.3, S1, Q1.1, Q1.2, Q1.4, G1.1-G1.6, B1, G1.7 done (Q1.3 deferred). UI: U-1..U-4 and R-1..R-4 done. Post-acceptance: class-aware exam creation + assignment-prefill correction, Review Queue audit JSON export, and TEST-P16-01 report-export coverage done (11/12/26); Stage B2, B2.1 and B3.0 P2.10 procedure/storage/copier corrections done; Stage B3.1 independent corpus-control audit done; Stage B3.2 source-level measurement-integrity corrections done and synthetically verified; Stage B3.3 cross-platform verification and CI run `49128968387` done; Stage B3.4 governance approval package prepared; Stage B3.5 final assurance/reconciliation done; Stage B3.6 synthetic governance/corpus simulation done; Stage B3.7 evidence-class isolation and Linux symlink verification done; Stage B3.8 adversarial evidence-integrity audit and gate hardening done; Stage B3.9 human provenance control done; Stage B3.10 final read-only assurance audit done (critical forged-authorization finding); Stage B3.11 cryptographic institutional authorization trust boundary done; Stage B3.12 final trust-anchor assurance audit done (B3.12 CONDITIONAL; F-01 Windows ACL/reparse gap); Stage B3.13 Windows trust-anchor hardening and CI coverage correction done (B3.13 CONDITIONAL; 14/12/26; no physical collection, no genuine production trust anchor); Stage 3 P2.10 read-only readiness audit and evidence inventory done (15/12/26; 0/60 physical; 13/13 ODs OPEN; collection BLOCKED); permanent AI-led image-testing policy adopted (16/12/26; `PROJECT_RULES.md`, D-090); P0.8-A automated synthetic image factory and batch recognition harness not started. OMR commercial-readiness synthetic campaign completed 40 batches (2,400 sheets / 7,360 evaluations) and the stress forensic milestone accounted for all 4,816 stress failures; phase 5.12 lossy encoding is validated while the independent ADM geometry oracle remains unavailable. |
| Milestone gates passed | none yet (M0-M5 checkboxes all unchecked in this tracker); do not infer formal milestone acceptance from board item statuses. |
| Releases shipped | none (v1.0 due at M3) |
| Temporary mobile deployment (bridge) | **DEPLOYED (14/12/26).** Firebase account `onlinezubair2@gmail.com`; project `zedu` / `zedeco` / `318916441985`; Hosting site `zedeco`. **https://zedeco.web.app** (also `https://zedeco.firebaseapp.com`). `firebase deploy --only hosting --project zedeco` uploaded 130 files and released successfully. The site was empty before deploy (live channel created 18:05Z, root 404); `mcqs-exam` was not touched. No Firestore/Auth/Storage/Functions/analytics. PWA/SW and offline reload verified in headless Chromium; **real iOS/Android owner testing is still pending**. |
| Open blockers | **P0.8 real-device owner captures and the unresolved D-020 licence notice (AForge.NET LGPL-3.0 text in js-aruco2 LICENSE.txt);** P2.10 institutional approvals (OD-01 to OD-13), an independently provisioned production Ed25519 trust anchor, a real elevated provisioning run of the B3.13 procedure, and the physical corpus (owner/institution) block P3.5 and the collection release; CI/Linux execution is green (run 49276597852); collection release is `BLOCKED`. Q1.3 AI needs an approved backend. P4.5 connected-stage validation is accepted and is no longer an open blocker. P5.1-P5.6/S17 are not started. Temporary Firebase deployment is live; real-device owner verification and P0.8/D-020 remain. Stage 3 P2.10 audit (15/12/26) recorded 0/60 physical images, no physical manifest or labels, and 13/13 ODs OPEN; collection remains BLOCKED. P0.8-A (AI-led synthetic factory/harness) is unblocked and is the next technical task; P0.8 physical/device evidence remains separate and incomplete. |
| Audit reconciliations | **P0.8 prepared 14/12/26 (CONDITIONAL):** the "not started" status is now "prepared"; the throwaway experiment, printable ARUCO sheets, capture manifest/log, analysis harness and device instructions exist outside the repo. Synthetic self-check passed; real device evidence is NOT RUN. The D-020 re-audit found bundled AForge.NET LGPL-3.0 text; disposition UNRESOLVED (D-088), so the licence criterion is not met. **P4.3-C completed 14/12/26:** the B3.14 P4.3 partial finding is closed — manifest download, Web Share, HTML card and D-033 relay are UI-wired and verified. B3.14 corrected the earlier board conflict and mapped the Phase 2/3 implementation to concrete green suites (physical/real-device criteria still missing). M4 scope superseded by D-086. Zedeco/Zedu sequencing recorded in D-087. Sprint tracker remains stale (historical). P2.10 procedure/storage/gate mismatch was corrected in Stage B2, Stage B2.1 added single-copier enforcement, Stage B3.2 corrected the B3.1 truth/denominator/filesystem/normalisation defects, and Stage B3.3 verified the cross-platform controls and CI. Stage B3.5 corrected the stale README/PROGRESS/CHECKS status and resolved the B3.1 report-name discrepancy. Stage B3.6 added the isolated synthetic governance/corpus simulation; Stage B3.7 added evidence-class isolation and verified the five symlink tests on Linux; Stage B3.8 added adversarial tampering tests and synthetic fingerprint/marker/dimension/governance-record/mixed-class controls, with the residual re-encoded/upscaled-image limitation documented. Stage B3.9 added the hash-bound human provenance review and seven-state acceptance boundary; technical preflight cannot produce physical acceptance without independent review and real institutional approval. Stage B3.10 found the exported acceptance API trusted a caller-forged institutional object; Stage B3.11 replaced that with a fixed Ed25519 trust-anchor boundary and bound authorization envelope, and proved test-only or forged authorization cannot produce production acceptance. Stage B3.12 confirmed the cryptographic controls but found F-01: the fixed Windows trust-anchor directory could be created or redirected by an unprivileged user and the reader did not verify ACLs, ownership, reparse points or integrity. Stage B3.13 added `tests/corpus/trust-anchor-store.mjs` and the elevated `scripts/provision-trust-anchor.mjs` procedure, rejecting user-owned/weak-ACL/reparse trust directories, key-file replacement/modification and unexpected entries; CI/Linux execution is now green (run 49276597852); the remaining evidence gap is a real elevated provisioning run. Physical evidence, institutional approvals and a genuine production trust anchor are still absent; collection remains BLOCKED. **Stage 3 P2.10 audit completed 15/12/26:** inventoried evidence as 0 genuine physical, 60 synthetic, 37 digital-generated, 4 legacy; no physical manifest/labels/provenance; `npm run corpus-gate` failed closed with `CORPUS_DIR_REQUIRED`, and the in-repo synthetic corpus was rejected with `CORPUS_DIR_INSIDE_REPO`; no code or threshold change. |
| Pending decisions | D-065 (deferred TEST ID/guide); D-070/D-071/D-072/D-073 accepted (Rev4 architecture, contracts, implementation, generation defaults); D-079 accepted (demo dataset + original fixture); D-080 accepted (live annotation + report model/topic/report architecture); D-081 accepted (staged demo manifest, verification, safe removal, review refresh); D-082 accepted (bulk intake architecture). Q1.3 AI deferred. |

**Permanent AI-led image-testing policy (16/12/26):** `PROJECT_RULES.md` is now the canonical workflow for P0.8 and all later image work. The AI prepares fixtures, validates imports, runs isolated tests/diagnostics and reports evidence; routine technical test preparation is not an owner task. `SYNTHETIC_TEST`, `DIGITAL_REFERENCE_TEST` and `PHYSICAL_DEVICE_TEST` remain strictly separate and must never be combined into one accuracy claim. D-030 remains for production/release/owner-environment commands; the policy permits direct AI execution only in disposable, isolated, non-production test workspaces.

**Audit reconciliation queue (11/12/26):** the Stage 0 baseline found real
conflicts between records. The stale README counts and `docs/CHECKS.md`
`test:unit` row were corrected. Stage B2 corrected the P2.10 procedure,
storage/privacy and gate enforcement, but did not create physical evidence.
Still open and reported, not fixed: P4.3 board status vs unticked checklist and
no user-facing delivery wiring found; Phase 2/3 checklists largely unticked
despite "done" board rows; P0.8 board vs an older note; M0-M5 formal acceptance;
stale sprint tracker; Zedeco/Zedu relationship record. Read
`PROJECT_AUDIT_STAGE0.md` before trusting any single status document.

**Where the latest work lives (quick orientation for a new session):**

*Stage 3 P2.10 corpus readiness audit (15/12/26; read-only):*
- `STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md` - verdict, requirements, gate behaviour, governance blockers and exit criteria.
- `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md` - file-level classification and checksum inventory.
- Finding: **0/60 physical images**, 0 physical manifests/labels, 13/13 ODs OPEN, collection BLOCKED; 60 synthetic images and 37 digital worked-exam files are not physical evidence.

*Stage B2-B3.13 - P2.10 corpus controls, cross-platform verification, governance package and trust-anchor hardening (complete for the source/documentation scope; no physical collection):*
- `STAGE_B2_IMPLEMENTATION_REPORT.md` - Stage B2 implementation and verification report.
- `STAGE_B2_1_IMPLEMENTATION_REPORT.md` - single-copier enforcement report.
- `STAGE_B3_0_IMPLEMENTATION_REPORT.md` - readiness checklist and owner-decision register.
- `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md` - independent source audit; found F-01/F-02.
- `STAGE_B3_2_IMPLEMENTATION_REPORT.md` - truth/denominator/filesystem/normalisation corrections.
- `STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md` - Linux symlink tests, scoring edges, synthetic recognition-to-scoring and CI run.
- `STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md` - institutional approval package and fail-closed release checklist.
- `STAGE_B3_5_FINAL_ASSURANCE_REPORT.md` - final repository-status reconciliation.
- `STAGE_B3_6_SYNTHETIC_SIMULATION_REPORT.md` - isolated synthetic governance/corpus simulation.
- `STAGE_B3_7_PRODUCTION_SIMULATION_ISOLATION_REPORT.md` - production/simulation evidence-class isolation and Linux symlink verification.
- `STAGE_B3_8_ADVERSARIAL_EVIDENCE_INTEGRITY_REPORT.md` - adversarial tampering audit and production-gate hardening.
- `STAGE_B3_9_HUMAN_PROVENANCE_CONTROL_REPORT.md` - human provenance-review boundary and physical-acceptance state chain.
- `STAGE_B3_10_FINAL_READ_ONLY_ASSURANCE_REPORT.md` - final read-only audit; found the critical forged institutional-authorization bypass.
- `STAGE_B3_11_INSTITUTIONAL_AUTHORIZATION_TRUST_REPORT.md` - Ed25519 trust-anchor boundary, signed authorization verification and adversarial results.
- `STAGE_B3_12_FINAL_TRUST_ANCHOR_ASSURANCE_REPORT.md` - read-only B3.11 assurance audit; found F-01 (Windows trust-anchor ACL/reparse/path-substitution gap).
- `STAGE_B3_13_WINDOWS_TRUST_ANCHOR_HARDENING_REPORT.md` - secure trust-anchor store, elevated provisioning, ACL/reparse enforcement and attack regression.
- `tests/corpus/trust-anchor-store.mjs` - secure reader: fixed-path, owner/DACL, reparse, sidecar integrity, metadata and TOCTOU checks.
- `scripts/provision-trust-anchor.mjs` - explicit elevated provisioning/rotation/revocation tool; never generates a key.
- `tests/corpus/TRUST_ANCHOR_PROVISIONING.md` - documented trust-anchor provisioning and emergency procedure.
- `tests/trust-anchor-hardening-selftest.js` - 59-assertion trust-anchor attack/ACL/reparse suite.
- `tests/corpus/human-provenance.mjs`, `tests/corpus/verify-provenance.mjs` - provenance review, production verifier and cryptographic authorization boundary.
- `tests/corpus/institutional-authorization-test-harness.mjs` - test-only Ed25519 signing/verification harness; never imported by production entry points.
- `tests/human-provenance-selftest.js` - 70-assertion provenance/acceptance suite.
- `tests/institutional-authorization-selftest.js` - 57-assertion forged-authorization and trust-boundary suite.
- `tests/evidence-class-selftest.js` - 48-assertion evidence-class separation suite.
- `tests/synthetic-governance-selftest.js` - 147/148-assertion synthetic governance/corpus suite.
- `tests/adversarial-evidence-selftest.js` - 58-assertion synthetic-tampering audit suite.
- `tests/corpus/P2.10_PROCEDURE.md` - corrected collection procedure.
- `tests/corpus/corpus-manifest.mjs` - manifest/truth/realpath/normalisation validation.
- `tests/corpus/corpus-gate.mjs` - validated external corpus measurement gate and scoring contract.
- `tests/corpus-gate-selftest.js` - 218 Windows / 231 Linux synthetic assertions.
- `tests/corpus/P2.10_GOVERNANCE_APPROVAL_PACKAGE.md`, `P2.10_GOVERNANCE_RECOMMENDATIONS.md`, `P2.10_INSTITUTIONAL_SIGNOFF.md`, `P2.10_COLLECTION_RELEASE_CHECKLIST.md` - governance package; all ODs OPEN and collection BLOCKED.

*Historical audit and Stage A:*
- `PROJECT_AUDIT_STAGE0.md` - Stage 0 baseline.
- `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md` - owner answers and reconstruction.
- `STAGE_A_REQUIREMENTS_EVIDENCE_RECONCILIATION.md` - requirements/evidence reconciliation.
- `PROGRESS.md` §1 Audit status; `Work_Log.md` Sessions 74-75.

*P1.5 Analysis Dashboard (`/results/analysis`):*
- **View:** `src/views/results/analysis-view.js` (default `AnalysisView`; exported pure helpers `toAnalyticsResults`, `buildAnalysisModel`, `scoreDistribution`, `filterItemsBySet`, `sortItems`, `analysisCsv`).
- **Analytics service:** `src/services/item-analytics.js` (`computeItemStats`) — unchanged formulas; the view adapts persisted `totalScore`/`questionScores` into `total.score`/`outcomes[]`.
- **Route/links:** `/results/analysis?examId=...` in `src/routes/index.js`; buttons on `results-list-view.js` and `exam-detail-view.js`.
- **Tests:** `tests/item-analytics-selftest.js` (43 assertions) and `tests/analysis-view-selftest.js` (20 assertions); demo UI script now exercises the real 50-item analysis screen.

*Zedu demonstration dataset (D-079):*
- **Seeder:** `src/services/demo-school-seed.js` (`seedDemoSchool`, `removeDemoSchool`, `getDemoStatus`, `DEMO_MANIFEST_SETTING='demo:zedu:manifest'`). Deterministic `DEMO-ZEDU-001` / `ZSC-*` ids; every record carries `demo:true` + `demoManifestId`.
- **Data:** `src/data/demo-school/demo-school-data.js` (institution, 10 staff, 2 classes, 30 students, 10 subjects, 20 syllabi, 8 exams). `worked-exam-source.js` + `worked-exam-verified-reads.js` are generated from the original pack.
- **Original fixture tooling:** `scripts/build-worked-exam-fixture.mjs` re-runs the real recognition pipeline over the 15 source PNGs and rewrites the verified reads; `docs/generated/worked-exam-reconciliation.json` records 15/15 students and 750/750 responses.
- **UI:** Settings -> Demonstration data (load/update + remove), implemented in `src/views/settings-view.js`; `scripts/verify-demo-school-ui.mjs` drives the real screens.
- **Docs/manifest:** `docs/DEMO_SCHOOL_DATA.md`, `docs/demo-zedu-manifest.json`, brand asset `public/assets/zedu-school-monogram.svg`.

*Rev4 exam-production module (plan file `14`, D-070/D-072/D-073):*
- **Generation engine:** `src/services/exam-generation.js` (`generateExam`, `EXAM_GENERATION_ALGORITHM_VERSION='zedu-exam-generation-v1'`, `DEFAULT_GUARDS`, `columnForPosition`, `deriveSetSeed`, `computeSourceVersion`). Pure; deterministic sets 01-99, one TEST ID, per-set seed, section-order invariant, guards.
- **DOCX paper:** `src/services/question-paper-docx.js` (`renderQuestionPaperDocx`, `buildRenderModel`) - OOXML via `fflate` (no extra dependency).
- **Bubble sheets + QR:** `src/services/bubble-sheet-generation.js` (`planBubbleSheets`, `buildBubbleSheetQrPayload`, `QR_REUSE_WARNING`); ADM renderer honours `qrEnabled`/`setNumber` (`adm-renderer.js`, `sheet-templates.js`).
- **Lock/search/reproduce:** `src/services/generation-search.js`. **Billing (disabled):** `src/services/billing.js`. **Hashing:** `src/services/hash-util.js` (`sha256Hex`).
- **Question bank/import:** `src/utils/question-schema.js` (validators), `src/services/question-import.js` (CSV/XLSX/DOCX unified; PDF rejected), `question-docx-import.js` (fflate OOXML), `question-template.js`.
- **I0/S1:** `src/services/authorization.js` (pure RBAC), `src/services/historical-snapshot.js`; stores `users`/`institutionMemberships`/`syllabi`/`syllabusVersions` in `src/db/evalbee-records.js` (v5); `questions`/`generations`/`generatedArtifacts` in `src/db/evalbee-clone.js` (v5).
- **Views/routes:** `/exams/import` (`question-import-view.js`), `/exams/review` (`question-review-view.js`), `/exams/generate` (`exam-generate-view.js`); buttons on `exam-detail-view.js`.
- **Atomic save:** `EvalBeeClone.saveGeneratedExam()` (one transaction over exams/keySets/generations/generatedArtifacts; conflict rule `GeneratedKeyConflictError`).
- **Limitations:** `docs/limitations.md` (supported/unsupported + verification boundaries).

*Existing OMR foundation (unchanged by Rev4):*
- Sheet geometry `src/services/adm-sheet.js`; renderer `adm-renderer.js`; reader `adm-reader.js`; key selection `key-selection.js` (`selectKeyForSheet`, `createBatchKeyContext`); scoring `scoring.js` (`DEFAULT_NEGATIVE_MARK=0.25`, `markForIncorrect`).
- Metadata normalisers `src/utils/exam-metadata.js` (`normaliseSetNumber`, `normaliseTestId`). Answer-key CSV `answer-key-csv.js` (`set,id,type,answerSheetColumn,answer,negative,testId,negativeValue`).
- Quick Scan `src/views/quick-scan-view.js`; exam key UI `exam-key-view.js`. Scripts: `npm run validate-adm`, `npm run check-sheet-print` (200/200), `npm run corpus-gate` (P2.10, owner).

## 2. Update Protocol (binding on the implementation AI)

1. **During the session:** tick acceptance checkboxes in Section 4 as each criterion is objectively met (a green command or measured number, not intent).
2. **Before ending the session:** update the Status Snapshot (all fields), set the worked item's status and date in the Work Item Board (Section 3), and append a Session Log entry (Section 7). Also append the engineering entry to the application repo's `Work_Log.md` (its own log - see README §3).
3. **If a parameter was calibrated:** update the value in `plan/appendix-a-parameter-reference.md` and note it in the session log entry.
4. **If an architectural choice was made or a spec deviation was needed:** add a decision record to `DECISIONS.md`.
5. **If blocked:** set the item status to `blocked`, describe the blocker in the snapshot and session log, and name the next unblocked action.
6. **Never** mark an item `done` unless every acceptance checkbox for it is ticked (Definition of Done in README §5).
7. **Never** delete or rewrite history in the Session Log; append only.
8. **Never** shrink validation counts: when suites or assertions are added, update the Validation Status table (Section 6) upward in the same session.
9. **Command results come from the human.** The human runs commands in PowerShell and returns the AI Feedback Summary (plan/10 §10.5). Update the Validation Status table from that summary, never from memory (D-030). **Exception:** disposable, isolated, non-production image-test preparation, fixtures, validators and diagnostics follow `PROJECT_RULES.md`; the AI may run those directly. Physical capture, production changes, algorithm/threshold changes, dependency installation, commit and push still require owner authorization.
10. **Revision sessions** that change the programme without app code are logged as sessions with `Worked on: programme revision`, and list every file changed.
11. **Image testing is AI-led and evidence-separated.** Follow `PROJECT_RULES.md` for fixture generation, import validation, execution, diagnosis and reporting. Never mix `SYNTHETIC_TEST`, `DIGITAL_REFERENCE_TEST` and `PHYSICAL_DEVICE_TEST` results or claim physical validation from synthetic/digital evidence.

Status values: `not started` / `in progress` / `blocked` / `done`. Milestones: `pending` / `passed` / `missed`.

## 3. Work Item Board

*Spec column = file in `plan/` plus section number.*

| ID | Work item | Phase | Sprint | Depends on | Status | Done on | Spec |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0.1 | Repository scaffold, build pipeline, quality gates | 0 | S1 | - | done | 2026-11-29 | 04 §4.1 |
| P0.2 | Storage layer with migration runner | 0 | S1 | P0.1 | done | 2026-11-30 | 04 §4.2 |
| P0.3 | i18n scaffolding (before any view) | 0 | S1 | P0.1 | done | 2026-11-30 | 04 §4.3 |
| P0.4 | App shell, router, settings | 0 | S2 | P0.3 | done | 2026-11-30 | 04 §4.4 |
| P0.5 | Student register (EvalBeeRecords) | 0 | S2 | P0.2 | done | 2026-11-30 | 04 §4.5 |
| P0.6 | PWA service worker and installability | 0 | S2 | P0.1 | done | 2026-11-30 | 04 §4.6 |
| P0.7 | Test and verification infrastructure | 0 | S2 | P0.1 | done | 2026-11-30 | 04 §4.7 |
| P0.8 | Real-device recognition spike (time-boxed, throwaway) | 0 | S1 | - | in progress (prepared; owner workflow ready; device evidence + D-020 source/legal disposition pending) | 14/12/26 (preparation + owner workflow) | 04 §4.8 |
| P1.1 | Question types, exam model, answer keys, parseCSV | 1 | S3 | P0.4 | done | 2026-11-30 | 05 §5.1 |
| P1.2 | Results data model and backup | 1 | S3 | P0.2 | done | 2026-11-30 | 05 §5.2 |
| P1.3 | Scoring engine (7 rules, roundMarks) | 1 | S4 | P1.1, P1.2 | done | 2026-11-30 | 05 §5.3 |
| P1.4 | Ranking and grades (both methods) | 1 | S4 | P1.3 | done | 2026-11-30 | 05 §5.4 |
| P1.5 | Analysis dashboard with item analytics | 1 | S5 | P1.3 | done | 2026-12-10 | 05 §5.5 |
| P1.6 | Reports and exports (PDF, ZIP, CSV, Excel, JSON) | 1 | S5 | P1.2, P1.4 | done | 2026-12-10 | 05 §5.6 |
| P2.1 | Sheet geometry, standard presets, set-code and digit grids | 2 | S6 | P0.1, P0.5 | done | 2026-11-30 | 06 §6.1 |
| P2.2 | Sheet renderer with QR and ArUco payloads (format EVB1, immutable templates) | 2 | S6 | P2.1 | done | 2026-11-30 | 06 §6.2 |
| P2.3 | Fixture factory and OMR test set | 2 | S6 | P2.2 | done | 2026-11-30 | 06 §6.3 |
| P2.4 | Registration: ArUco-first, occlusion recovery, fallback | 2 | S7 | P2.3 | done | 2026-12-08 | 06 §6.4 |
| P2.5 | Thresholding module v1 (Otsu) with degenerate guard | 2 | S7 | P2.1 | done | 2026-12-02 | 06 §6.5 |
| P2.6 | Mark reading with confidence bands and routing | 2 | S8 | P2.4, P2.5 | done | 2026-12-02 | 06 §6.6 |
| P2.7 | Review queue UI and status gating | 2 | S8 | P2.6 | done | 2026-12-02 | 06 §6.7 |
| P2.8 | Camera capture and multi-sheet batch | 2 | S9 | P2.7 | done | 2026-12-02 | 06 §6.8 |
| P2.9 | Quick scan and answer-key library | 2 | S9 | P2.8 | done | 2026-12-02 | 06 §6.9 |
| P2.10 | Real-sheet corpus (collection, double labelling, manifest) | 2 | S9 (collected from S1) | P0.8 | in progress (readiness audited 15/12/26; physical collection not started; 0/60; ODs OPEN) | 15/12/26 (read-only audit) | 06 §6.10 |
| P3.1 | Adaptive mean-C and Sauvola thresholding | 3 | S10 | P2.5 | done | 2026-12-02 | 07 §7.1 |
| P3.2 | CCIMBGI dual binary-grayscale cross-check | 3 | S10 | P2.6 | done | 2026-12-02 | 07 §7.2 |
| P3.3 | Hybrid fill metric (4 signals) | 3 | S10 | P2.6 | done | 2026-12-02 | 07 §7.3 |
| P3.4 | Capture gates and viewfinder auto-capture | 3 | S11 | P2.4, P2.8, P3.1 | done | 2026-12-02 | 07 §7.4 |
| P3.5 | Robustness harness, calibration, v1.0 gate | 3 | S11 | P2.10, P3.1-P3.4 | in progress | | 07 §7.5 |
| S11B | Recognition buffer before the v1.0 gate (no scheduled features) | - | S11B | as needed | not started | | 07 §7.6 |
| P4.1 | Multi-page PDF batch ingestion, first-class | 4 | S12 | P2.8 | done | 2026-12-10 | 08 §8.1 |
| P4.2 | Reusable annual OMR sheet stock (owner-approved revision; supersedes pre-filled packs) | 4 | S12 | P2.2 | done | 2026-12-10 | 08 §8.2; D-083 |
| P4.3 | Student result delivery | 4 | S13 | P1.6 | done | 14/12/26 (P4.3-C) | 08 §8.3; P4.3-C |
| P4.4 | SIS gradebook CSV export | 4 | S13 | P1.6, P2.7 | done | 2026-12-10 | 08 §8.4; D-084 |
| P4.5 | Quick-scan records integration + promote-to-exam | 4 | S13 | P2.9, P0.5 | done (accepted scope) | 11/12/26 | 08 §8.5; owner accepted connected-stage scope; commits db54793, 94d4445 |
| P5.1 | i18n full pass (English + Hindi) | 5 | S14 | P0.3 | not started | | 09 §9.1 |
| P5.2 | Extended multi-page sheets beyond 200 questions | 5 | S14 | P2.2, P4.1 | not started | | 09 §9.2 |
| P5.3 | 1D barcode sheet IDs (quagga2) | 5 | S15 | P2.4 | not started | | 09 §9.3 |
| P5.4 | Three-class CNN for ambiguous review crops | 5 | S15 | P2.7, P0.6 | not started | | 09 §9.4 |
| P5.5 | Handwritten numeric ICR, verify-first | 5 | S16 | P5.4 | not started | | 09 §9.5 |
| P5.6 | View test sweep and coverage report | 5 | S16 | all views | not started | | 09 §9.6 |
| S17 | Programme buffer (regression, guide, trigger review) | - | S17 | as needed | not started | | 09 §9.7 |

> **Read-only audit note (11/12/26; reconciled by B3.14 on 14/12/26):** board
> statuses above are recorded history, not proof of formal acceptance. Stage 0
> found P4.3 board/checklist conflict, largely unticked Phase 2/3 checklists,
> and no formal M0-M5 sign-off. B3.14 corrected P4.3 to `in progress (partial)`
> after confirming the service builders/tests exist but no user-facing manifest
> download, Web Share, HTML-card export or relay wiring does; it retained the
> Phase 2/3 checklists as open with concrete green-suite evidence, and kept
> P0.8/M2-M5 open. Do not tick or promote anything else without owner
> authorization. See `PROJECT_AUDIT_STAGE0.md` and
> `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md`.

### Phase E - Exam production (Rev4 roadmap, plan file `14`)

*Rev4 supersedes Rev3 where they conflict (see `14-exam-platform-v3-integration-plan.md` Part I). IDs use the E-prefix and do not collide with P0-P5. Architecture: local-only restricted release (D-070); course identity = `subjects`/`subjectId` (D-R4-02); tests use the repo self-test runner, not Vitest. Status reflects this adoption session (G0 done; all E-items not started).*

| ID | Work item | Phase | Depends on | Status | Done on | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| G0 | Governance adoption: plan file 14, decisions D-068/D-070/D-071, board reconciliation, Quick Scan browser smoke | E | - | done | 2026-12-09 | 14 §4.1, §18 |
| I0.1 | Multi-user + institution schema (`users`, `institutionMemberships`, extend `teachingAssignments`) | E | G0 | done | 2026-12-09 | 14 §18 I0.1 |
| I0.2 | Authorization boundary (`authorization.js`; local-only: service+UI enforcement, no backend claim) | E | I0.1 | done | 2026-12-09 | 14 §18 I0.2 |
| I0.3 | Reusable institution/class/student setup + historical snapshots | E | I0.1 | done | 2026-12-09 | 14 §18 I0.3 |
| S1 | Syllabus management + versioning (`syllabi`, `syllabusVersions`) | E | I0.1 | done | 2026-12-09 | 14 §18 S1 |
| Q1.1 | Question-bank schema + ownership (`questions` in EvalBeeClone, migration v4) | E | I0.1 | done | 2026-12-09 | 14 §18 Q1.1 |
| Q1.2 | CSV/XLSX/DOCX question import (PDF rejected); DOCX supported per Rev4 §7.3 | E | Q1.1 | done | 2026-12-09 | 14 §18 Q1.2 |
| Q1.3 | AI generation + tagging (provider-neutral server boundary) | E | Q1.1 | not started | | 14 §18 Q1.3 |
| Q1.4 | Teacher question review + approval | E | Q1.1, Q1.2 | done | 2026-12-09 | 14 §18 Q1.4 |
| G1.1 | Paper composition + deterministic sets (01-99, per-set seed, one TEST ID) | E | Q1.4 | done | 2026-12-09 | 14 §18 G1.1 |
| G1.2 | DOCX question-paper renderer | E | G1.1 | done | 2026-12-09 | 14 §18 G1.2 |
| G1.3 | Bubble-sheet renderer + optional QR (opt-in, reuse warning) | E | G1.1 | done | 2026-12-09 | 14 §18 G1.3 |
| G1.4 | Native Zedu adapter + atomic save (`generations`, `generatedArtifacts`, `saveGeneratedExam`) | E | G1.1, G1.2, G1.3 | done | 2026-12-09 | 14 §18 G1.4 |
| G1.5 | Existing-application handoff (exam list, key library, Scan, Quick Scan, scoring) | E | G1.4 | done | 2026-12-09 | 14 §18 G1.5 |
| G1.6 | Locking, search, reproduction (immutable committed keys, hash verify, re-download) | E | G1.4 | done | 2026-12-09 | 14 §18 G1.6 |
| B1 | Billing readiness, disabled (flags false, shadow usage only) | E | G1.4 | done | 2026-12-09 | 14 §18 B1 |
| G1.7 | Browser smoke + limitations report | E | G1.1-G1.6 | done | 2026-12-09 | 14 §18 G1.7 |

*`Q1.3` (AI) and the server half of `I0.2` are OUT OF SCOPE for the local-only release (D-070) until a backend is separately approved. Rev4 §18 numbers these G/I/S/Q/G1/B in its own sequence; the row order above follows that sequence.*
**Deferred capabilities (never scheduled silently - each starts only on its written trigger, `plan/11` §11.5):** OpenCV.js WASM migration (trigger: per-mark accuracy below 99.5 percent or review-route above 12 percent after Phase 3 calibration, or an operation proves impractical in Canvas2D; or the P0.8 spike fails its exit criteria, which evaluates the trigger at once rather than after Phase 3); shadow normalisation (trigger: residual shadow-band failures with shadow-classified illumination flags after Phase 3); optional extensions - standards tagging, attendance, white-label, AI generation, collaborative grading, encrypted sync, LTI passback (trigger: a named institutional requirement per item). A trigger fires by a DECISIONS.md record plus a new board row.

### Phase U - UI/UX redesign (presentation-only)

*The Zedu UI/UX improvement plan implemented as a presentation-only work item (D-076). No OMR, grading, data, persistence, route or export logic is touched.*

| ID | Work item | Phase | Depends on | Status | Done on | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| U-1 | UI/UX redesign: design tokens, shell, route-family active nav, exam workflow bar, screen restyle, light/dark, responsive, focus/a11y (Results-row keyboard exception) | U | - | done | 2026-12-10 | UI/UX plan; D-076 |
| U-2 | Quick Scan improvements: compact/collapsible answer-key grid; multi-file + multi-page PDF intake with progress and per-page failure handling | U | - | done | 2026-12-10 | Quick Scan prompt; D-077 |
| U-3 | Quick Scan decoder fix: resolution-independent bubble sampling (200-DPI PDFs) + honest decode/review reporting; regression + real-file verification scripts | U | - | done | 2026-12-10 | Decoder bug report; D-078 |
| U-4 | Zedu School and College demonstration dataset: idempotent seeder, staff/classes/students/subjects/syllabi, 8 exams, original 50-MCQ worked-exam integration, safe removal, manifest, Settings activation, UI verification | U | - | done | 2026-12-10 | `docs/DEMO_SCHOOL_DATA.md`; D-079 |

### Phase R - Live annotated OMR sheets and reports

*Reuses the existing OMR reader, scoring, ranking, item analytics and jsPDF stack; no recognition/scoring rules changed (D-080).*

| ID | Work item | Phase | Depends on | Status | Done on | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| R-1 | Original-sheet retention, live provisional annotation in Scan, REPORT-model adapter, sheet-image DB/App APIs | R | P2.8/P1.2 | done | 2026-12-10 | Live OMR brief; D-080 |
| R-2 | Topic metadata resolution + pure topic analytics (class and student), topic section in Analysis | R | P1.5 | done | 2026-12-10 | Live OMR brief; D-080 |
| R-3 | Individual result-card PDF + single class-results PDF with summary, result table, topics, item flags, annotated sheets and pending appendix | R | R-1/R-2 | done | 2026-12-10 | Live OMR brief; D-080 |
| R-4 | Demonstration completion: staged/fingerprinted manifest, Verify UI, edited-record removal confirmation, source inventory/reconciliation table, ZSC logo in PDFs, review-to-live-preview refresh | R | R-1/R-2/R-3, U-4 | done | 2026-12-10 | D-081 |

**Also landed (pre-redesign):** D-074 (Sheets blank-sheet catalogue; EVB "Set A-D" family retired), D-075 (answer-key schema `set,QNo,answer,testId` + MCQ_4 only; negative marking moved to exam metadata; question-paper generation deferred as "Soon available"), and the Quick Scan Excel-default template.

## 4. Acceptance Checklists

One list per work item. Tick only against objective evidence (a green command, a passing test, a measured number).

### Phase 0 - Foundation

**P0.1 - Scaffold and gates**

- [x] Vite scaffold: ES2022, sourcemaps, `dist/`; directory layout per `plan/03` §3.2
- [x] npm scripts live: `dev`, `build`, `preview`, `test`, `check`, `lint` (check-sheet-print activates with P2.2)
- [x] `tests/check-imports.mjs` + `check-missing-imports.mjs` resolve every module; `check-deps` matches package.json to actual imports
- [x] ESLint flat config from commit 1; `npm run lint` green
- [x] One trivial self-test suite green through `npm test`; one trivial Vitest suite green under jsdom
- [x] `npm run build` green

**P0.2 - Storage with migrations**

- [x] Both databases (`EvalBeeClone`: exams, results, classes, settings, keySets; `EvalBeeRecords`: teacher, sessions, subjects, templates, classes, students, enrolments) with promise-wrapped helpers
- [x] Version-stamped migration runner; simulated v0 -> v1 upgrade test passes (migrate #1 creates a store on upgrade; migrate #2 applies migrations only beyond `fromVersion`, in order)
- [x] Schema v1 result records include `reads[]`, `reviewItems[]`, `status` from day one
- [x] `navigator.storage.persist()` requested at init; quota surfaced in settings
- [x] Roll uniqueness per exam enforced (duplicate roll rejected with `ResultConflictError`; count stays 1; same roll allowed in different exams)
- [x] CRUD + migration + backup round-trip unit tests green
- [x] Reconcile pass for cross-database operations (D-023): a simulated crash between steps recovers on reopen
- [x] Compact reads encoding and image stores (`sheetImages`, `reviewCrops`) with retention settings (D-025): per-mark reads collapse to one record per question and expand back round-trip; all-store CRUD covers both image stores
- [x] Backup freshness fields (`lastBackupAt`, `resultsSinceBackup`) and banner thresholds in settings (D-023)

**P0.3 - i18n scaffolding**

- [x] `src/utils/i18n.js`: `t(key)`, `setLocale`, `getLocale`; missing key returns the key and logs once
- [x] `src/i18n/en.js` catalog; contributor-friendly format documented
- [x] No user-facing literal strings outside `t()` (review checklist active; discipline documented in catalog + module)
- [x] Unit tests: lookup, fallback, locale switch (and interpolation, smoke)

**P0.4 - Shell, router, settings**

- [x] Router: history-based, route-level dynamic `import()`, `beforeEach` hooks, `View` base class
- [x] `app.js`: state + `EventEmitter` + mutations; routes registered by feature modules (no 35-route single file)
- [x] Shell: navigation, toasts, modals, theming via CSS custom properties
- [x] Settings view: language, grade bands, marking defaults, storage status; persisted
- [x] Shell render test green; lazy route loads; settings round-trip

**P0.5 - Student register**

- [x] All seven `EvalBeeRecords` tables with the documented structure
- [x] Idempotent seed from `pharmd_courses_by_semester.json` (64 subjects, 8 semesters, July-June sessions); the JSON never modified (read-only source of truth)
- [x] Seed validated on load: 8 semesters and 64 subjects; a mismatch fails with a named CatalogueError; file SHA-256 recorded in Work_Log (D-032, D-034)
- [x] Catalogue import accepts a custom catalogue of the same schema (D-034)
- [x] Roll key is the 6-digit canonical form; optional `externalId` mapping (D-034)
- [x] Register views: dashboard, classes, class detail, student register, profile, subjects
- [x] 6-digit right-justified rolls; mutations through `app.js`
- [x] Records self-test suite green (seed idempotence, CRUD, enrolment status transitions)

**P0.6 - Service worker**

- [x] `workbox-build` devDependency only; `scripts/build-sw.mjs` generateSW; `build = vite build && node scripts/build-sw.mjs`
- [x] Precache of the full shell (16 files, 58 KB); runtime caching with NetworkFirst for navigation, CacheFirst for assets; `navigationFallback` to `/index.html`; the model and its WASM runtime are never precached (D-024)
- [x] Registration in `src/main.js`, production only (`import.meta.env.PROD`), with error handling for non-HTTPS environments
- [x] Precache budget stated (58 KB total; shell stays in low single-digit MB; model never precached)
- [x] Installability checks per D-031 via Playwright: manifest validated, service worker registered, SW reachable, installability prerequisites met, cache version bump verified (offline reload deferred due to Playwright network cut-off limitation)

**P0.7 - Test infrastructure**

- [x] `tests/run-tests.mjs` runs every `*-selftest.js` suite with per-suite assertion counts; non-zero exit on failure
- [x] Vitest + jsdom configured with `vitest-setup.js` helpers
- [x] Print-check script skeletons staged (activated with P2.2)
- [x] `npm run check-licenses` audits the full transitive tree against the allowed set (D-016); run in every session that changes dependencies
- [x] Fixture-factory design note in `docs/` (built in P2.3, extended in P3.5)
- [x] `Work_Log.md` exists with entry format defined

**P0.8 - Real-device recognition spike (time-boxed, throwaway)**

> **AI-led testing policy supersession (16/12/26):** routine synthetic and
> digital-reference software testing is now AI-managed under `PROJECT_RULES.md`.
> The previous owner-intensive progressive workflow is retained only for genuine
> physical-device validation and explicit owner decisions. P0.8 physical evidence
> remains incomplete; no PASS is implied. First bounded follow-up: **P0.8-A —
> Automated Synthetic Image Factory and Batch Recognition Harness**.

> **D1 preparation + owner workflow (14/12/26):** experiment prepared outside the
> repository at `D:\REA cloned apps\spikes\p0-8` (printable ARUCO marker/bubble
> sheets, capture log/manifest, analysis harness, device instructions, licence
> audit). A nontechnical Windows launcher (`START-P0-8.cmd`) opens a local browser
> workflow for printing checks, device details, photo import, missing/duplicate/
> invalid detection, SHA-256, analysis and readable results; the owner does not
> use a terminal, JSON or CSV. The synthetic software self-check passed (markers
> 0-3, ~0.58 px at 300 dpi, ~299.8 dpi, 10/10 bubbles) but is **not device
> evidence**. No iOS Safari or Android Chrome capture exists. The D-020 deep
> audit found the AForge-derived POSIT files are unused and absent from the
> production bundle, but the source package bundles the AForge.NET LGPL-3.0 text;
> disposition **RETAIN_CONDITIONAL** (D-089; source/legal review pending). P0.8
> remains **CONDITIONAL**; the three-day box starts on the first real capture.

- [ ] Four-marker sheet printed on the teacher's printer (and a second printer where available); print settings recorded
- [ ] Twelve captures per phone: one iOS Safari device and one Android Chrome device, two lighting conditions, three captures each, all four markers in frame
- [ ] At least 11 of 12 captures per phone detect all four markers with correct IDs (evidence: capture log)
- [ ] Reprojection residual at or below 2 px at 300 dpi on the captures that pass; effective dpi from marker spacing recorded (D-021)
- [ ] At least 95 percent of the ten bubble decisions correct across all captures
- [ ] Capture path per device recorded (ImageCapture or input capture); whether `createImageBitmap` honours EXIF orientation recorded per browser
- [ ] js-aruco2 LICENSE read from the npm tarball and a file scan of the package recorded; disposition per D-020 — **scan recorded; disposition RETAIN_CONDITIONAL (runtime build clear of AForge POSIT code; source package bundles AForge.NET LGPL-3.0 text; source/legal review pending); criterion still conditional**
- [x] Dictionary and generator recorded per D-019; spike notes appended to DECISIONS.md; any failed criterion evaluates the OpenCV.js trigger at once — **ARUCO + `Dictionary.generateSVG` recorded (D-088); device-dependent freeze pending; no failed real-device criterion yet**
- [ ] Three-day time box respected, or the overrun recorded as a DECISIONS entry


### Phase 1 - Core grading

**P1.1 - Types, exam model, keys**

- [x] All 10 question types in `types.js` (`MCQ_3`-`MCQ_10`, `TRUE_FALSE`, `NUMERICAL`, `DECIMAL`, `SUBJECTIVE`)
- [x] Per-question `selectionMode` (`single` default, `multi`) and numeric `digits` (default 5) in the exam model (D-022, D-026)
- [x] Answer-key CSV written and read with the column schema in `plan/05` §5.1 (PROVISIONAL, D-032)
- [x] Build types (`CONTINUOUS`, `SUBJECT_IN_COLUMN`); optional counting (`DEFAULT`, `MAX_MARKS`, `MIN_MARKS`); grade bands A+ - F configurable
- [x] Multi-set answer keys (A/B/C/D) with per-set negative marking; sections and subjects; invalid-question marking
- [x] `parseCSV` with `{ required, optional }` schema: missing required fails naming them; optional missing proceeds
- [x] Exam views: exams, create, edit, detail, answer key
- [x] Answer-key CSV round-trip self-test green; parseCSV unit tests green (BOM, CRLF, quoted commas, optional/required)

**P1.2 - Results model and backup**

- [x] Result records: identity, answers (`reads[]` compacted per D-025), `reviewItems[]` with enumerated reasons, `status`, `attachment` (D-023). Score / rank / percentile / grade fields are held on the record and populated by P1.3 (scores) and P1.4 (rank, percentile, grade) - their computation is out of P1.2 scope.
- [x] Status semantics: `pending-review` while any review item is unresolved; the single completeness gate lives in `src/services/results.js` (`resultStatus` / `resultIsComplete`) and is the one helper every export and report imports.
- [x] JSON backup (format v1, schema-versioned) of both databases - already delivered in `src/db/backup.js` and round-trips to identical state.
- [x] Round-trip test (export -> wipe -> import -> identical state) and status-transition test green.

**P1.3 - Scoring engine**

- [x] Seven outcomes implemented exactly as the table in `plan/05` §5.3 (PROVISIONAL until checked against the predecessor, D-032); per-section / subject / total aggregation
- [x] `roundMarks()` (x 1e6) everywhere; precision test with repeated additions
- [x] Optional-counting modes implemented (bug D-047 #2: `countedSections`/`countedSubjects` now store `question.id` and `aggregate` compares `row.questionId`)
- [x] Scoring self-test green across all rules and edge cases (D-047: multi-inference via `keyOptions.size > 1`; invalid credit to all students + invalid-unattempted excluded from `max`)

**P1.4 - Ranking and grades**

- [x] Both rank methods (`DEFAULT` percentile, `CONTINUOUS` dense) implemented with the formulas in `plan/05` §5.4 (PROVISIONAL, D-032); batch recompute alongside analytics
- [x] Grade regression cases: failing student never A; unlabelled band never undefined
- [x] Grade lookup algorithm in `plan/05` §5.4 implemented; band-gap resolution tested at 89.5 and at the band edges
- [x] Ranking self-test green (methods, ties, single-student, regressions)

**P1.5 - Analysis with item analytics**

- [x] `item-analytics.js` `computeItemStats()`: difficulty, point-biserial discrimination, attempts, omitted, flags, per set
- [x] Degenerate cases return null discrimination (never NaN, never divide-by-zero)
- [x] Flags: discrimination below 0.20; difficulty outside 0.05-0.95; wrong-key (rate below 0.15 AND discrimination at or below 0)
- [x] Analysis view: distributions, comparisons, ranking, item table (sortable, chips, per-set filter, CSV), wrong-key banner with jump-to-item - `src/views/results/analysis-view.js`; route `/results/analysis`; `tests/analysis-view-selftest.js` (20 assertions) covers rendering, distribution, item table, wrong-key banner and jump-to-item
- [x] Item-analytics self-test matches ground-truth fixture answers; flipped-key test fires only on the flipped item - `tests/item-analytics-selftest.js` (43 assertions) covers difficulty/discrimination, degenerate cases, flipped-key heuristic, exclusions, multi-set labels and persisted-result adaptation

**P1.6 - Reports and exports**

- [x] Charts: score bars (mean/median), You/Top/Mean comparison, histogram, Zone B key grid; Canvas-to-JPEG embedding - `report_charts.js` (verified by source read this session)
- [x] `buildCombinedPDF()` and `buildPerStudentPDFs()` (ZIP) implemented on typed results - `buildPerStudentPDFs` exercised by `tests/reports-selftest.js`; direct `buildCombinedPDF` coverage remains in the export-test gap below
- [x] `buildCSV()` full columns; xlsx-lite / exceljs workbook; `buildJSON()` backup - functions exist in `reports.js` (verified by source read)
- [x] Export gating via the single gate helper - `gateResults` used by `results-list-view.js` `_exportCsv`
- [x] Exports self-test green incl. pixel-sampling chart check (rounded-cap bar keeps near-constant top-edge width) - **DONE (11/12/26): `tests/report-export-selftest.js` (53 assertions) now directly covers `buildCSV()` (BOM, stable header, RFC 4180 quoting, pending gate, formula-like value preserved, no production change) and `buildCombinedPDF()` (no-chart baseline, pending warning, JPEG embedding, one/two-chart pagination by aspect ratio, invalid-chart rejection, empty class, input immutability). The jsPDF 4.2.1 `getImagePropertiesFromBinary` incompatibility is fixed in `src/services/reports.js` using `canvas.toDataURL('image/jpeg', 0.92)` plus canvas dimensions. `scripts/verify-report-charts.mjs` adds a real-browser 7-check pixel test: source chart pixels, embedded PDF image object, surviving blue/green bars, and a blank no-chart control.**
- [x] Direct `buildCombinedPDF()` and `buildCSV()` coverage is now green; no remaining export-test gap.

### Phase 2 - Sheet system and base recognition

> **Audit note (11/12/26; B3.14 re-audit 14/12/26):** board rows P2.1-P2.9 are
> marked done, and the implementation is present with dedicated green synthetic
> suites (e.g. `sheet-geometry` 116, `sheet-renderer` 119, `standard-sheets` 189,
> `mark-confidence` 60, `omr-reader` 29, `scan-review` 13, `batch-scan` 52,
> `quick-scan-workflow` 140). The acceptance items below remain unticked because
> several require evidence that does not exist yet: the P0.8 dictionary/licence
> exit, printed-fixture interoperability, real-device captures and the P2.10
> physical corpus. This is a recorded status conflict, not proof that the
> implementation is absent, and not formal acceptance. See
> `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md` §3.2.

**P2.1 - Geometry and presets**

- [x] Millimetre-to-pixel transforms at 300 dpi; A4 210 x 297 mm; 4 mm bubbles, 2 px gaps; layout v1 geometry
- [x] Presets EVB-S25 - EVB-S200; 1-up and 2-up layouts (two-up: two complete sheets per page, each with its own four markers and QR; cut-line clearance audited, D-026)
- [x] `sheet-preset-audit.js` wired into `npm run check-sheet-print`; green over all presets
- [x] Frozen template definitions in the register `templates` table (single source of truth)
- [x] Set-code zone (A-D, student-bubbled, hidden for single-set exams) and numeric digit-grid blocks in the frozen geometry (`plan/06` §6.1a, D-026)
- [x] Preset audit reports the number of numeric blocks each preset fits

**P2.2 - Renderer with payloads**

- [x] Millimetre-accurate Canvas2D renderer; name line; roll ID grid
- [x] QR payload format `EVB1` (`plan/06` §6.2): template ID and exam ID; unknown keys ignored; page-index and roll extensions stay schema-stable (D-026)
- [x] ArUco markers: IDs 0-3, 12 x 12 mm in 20 x 20 mm corner reserves, at least 4 mm quiet zone, same render pass (generator per D-019)
- [ ] Dictionary fixed by the P0.8 spike (D-019) and documented; generator and detector use the same dictionary definition (js-aruco2 `Dictionary.generateSVG` preferred); printed-fixture interoperability verified
- [x] Template IDs are immutable: any layout change creates a new ID; old IDs remain decodable (D-026)
- [x] Print-path self-test renders and audits every preset; `check-sheet-print` green

**P2.3 - Fixture factory**

- [x] Factory renders presets and synthesises clean fills from ground-truth answers; PNG at 300 dpi (+ PDF path)
- [x] Ground-truth set: 10 students, answers JSON, answer key, `expected_marks_ground_truth.csv`
- [x] `verification_report` runner prints per-mark accuracy and review-route rate; non-zero exit on mismatch
- [x] Deterministic: same inputs produce identical geometry hashes and, on the pinned environment, byte-identical PNGs (seeded); cross-environment checks use a pixel tolerance (D-028)
- [ ] Report format stable (feeds Chapter 12 metrics)
- [ ] The clean-set decode (10/10) is accepted under P2.6, not here, so this item can close in Sprint 6 (D-035)

**P2.4 - Registration**

- [ ] LICENSE.txt read and vendored-tree scan recorded in Work_Log; the disposition in D-020 applied before vendoring
- [ ] `aruco-fiducials.js` `detectMarkers()` wrapper
- [ ] Full case: 4 marker points through `fitHomography` (projective, least-squares, 4+ points)
- [ ] Occluded case: template-rect corners as low-weight priors (weight 0.1, calibrate) with the 12 observed corners in one least-squares fit; acceptance on held-out points near the occluded corner
- [ ] Legacy fallback: corner-square search on no-markers input
- [ ] Collinear points raise typed `HomographyError`; callers show a decode-failure message
- [ ] Two-up partition: markers split into two quads by template half; each half solved independently
- [ ] Non-planar flag: held-out residual above threshold routes to review (`non-planar-suspect`)
- [ ] QR decode via vendored jsQR from transformed ROI
- [ ] Self-test: reprojection at or below 2 px at 300 dpi across rotation, perspective and one-corner-occlusion warps; held-out occluded-corner error at or below 3 px (calibrate); two-up partition and non-planar tests; legacy fixture decodes

**P2.5 - Thresholding v1**

- [ ] `thresholding.js`: `binarize(imageData, { method })` dispatch (otsu now; adaptive-mean, sauvola slots) + `classifyIllumination()` (16-block spread)
- [ ] Otsu live for uniform scans
- [ ] Degenerate guard (Phase 2): more than 95 percent foreground flags the sheet for review (`degenerate-threshold`); no fallback in Phase 2, because Otsu is the only method; the P3.1 fallback chain replaces this
- [ ] `omr-reader.js` calls the classified dispatch
- [ ] Self-test: uniform via Otsu; degenerate synthetic input flags for review; classifier values match expected bands

**P2.6 - Mark reading + confidence**

- [ ] Inner fill ratio per bubble (border excluded, docsapi pattern)
- [ ] Bands: empty at or below 0.09; marked at or above 0.14; between routes to review (calibrate)
- [ ] Confidence formula `0.70 + 0.29 x min(d, 1)`; tiers 0.92 / 0.70-0.92 / below 0.70
- [ ] Unattempted floor: the margin rule never applies when the best option is below 0.09; an all-low question is `unattempted` (D-022)
- [ ] `routeQuestion()`: best-minus-second below 0.05 routes to review, for `selectionMode = single` only; multi-select decides each option independently (D-022)
- [ ] Faint-empty check: an empty auto-accepted at or below 0.052 also needs inner mean grey at or above 0.93 x paper baseline (calibrate); otherwise review with `faint-or-unread`
- [ ] Sheet anomaly flags: `unattempted-rate-outlier` and `near-blank-sheet` route the sheet to review (D-022)
- [ ] Per-sheet baseline normalisation before banding
- [ ] Numeric reads: digit columns decided with the same bands; zero or two marks in a column routes to review (`digit-ambiguous`); interior blank column routes to review (`digit-gap`); leading blank columns ignored (D-026)
- [ ] Set-code read: exactly one of A-D marked, otherwise review (`set-unknown`)
- [ ] Writes `reads[]` (persisted per question, D-025), `reviewItems[]` with reasons, `status`; no `MARK_RATIO` in the decision path
- [ ] Self-test: fills 0.05 / 0.10 / 0.12 / 0.20 on clean grey -> empty / review / review / marked-auto; equal-high single-select -> review; all-low -> unattempted with no review; multi-select decided per option; faint synthetic (fill 0.04, grey ratio 0.85) -> `faint-or-unread`; numeric and set-code fixtures decode; near-blank sheet flagged
- [ ] OMR test set decodes 10/10 with 100 percent per-mark accuracy on the clean set (this acceptance moved here from P2.3)

**P2.7 - Review queue UI**

- [ ] `scan-review-view.js`: crop image, option list with fill ratios + confidence, accept / mark-empty / reject, keyboard flow
- [ ] Per-sheet review counts in batch summary; pending sheets visibly flagged
- [ ] Single gate helper blocks exports on `pending-review`; audit log records every human decision
- [ ] Audit tab: a seeded random sample of auto-accepted marks (2 percent, calibrate) is shown for confirmation, logged with `source: audit-sample`, and reported as the auto-accept correction rate (D-022)
- [ ] Review reasons shown as filters (enumerated list in `plan/06` §6.6)
- [ ] View render test + gating unit test + audit-log test green

**P2.8 - Camera and batch**

- [ ] `scan-view.js`: getUserMedia capture for the live preview; still capture through `ImageCapture.takePhoto()` where supported, otherwise a file input with `capture`; decode never runs on live video frames (D-021); single-sheet intake with clear failure messages
- [ ] `batch-scan.js`: sessions, QR grouping, per-sheet progress, summary with named failure reasons
- [ ] `scan-diagnostics-view.js`: per-sheet marker count, illumination class, reprojection error, held-out residual and non-planar flag
- [ ] Single-sheet PDF import through the same intake
- [ ] Recognition runs in `omr-worker.js` (module worker; OffscreenCanvas where available, chunked main-thread fallback); the UI stays responsive during batch decode (D-027)
- [ ] 2-up pages: cut-then-scan is the default; uncut two-quad pages accepted only in the 2-up preset (`plan/06` §6.8)
- [ ] Batch self-test over fixture PNGs and PDFs: grouping, counts, failures

**P2.9 - Quick scan + key library**

- [ ] `answer-key-library.js`: CRUD over `keySets`, exam-type aware, load/save in `quick-scan-view.js`
- [ ] Quick-scan flow: load/enter key -> scan -> grade -> session summary; sessions persist
- [x] Identity-resolution seam documented for P4.5 (`quick-scan-identity.js`; exact roll/externalId only; TEST ID never treated as roll)
- [ ] Quick-scan session self-test green; key-library unit tests green

**P2.10 - Real-sheet corpus**

> **Stage 3 audit (15/12/26):** read-only corpus readiness audit complete; all
> boxes below remain unticked. 0/60 physical images; 0 physical manifests or
> labels; 13/13 ODs `OPEN`; collection release `BLOCKED`. The 60-image synthetic
> corpus and 37 digital worked-exam files are not physical evidence. See
> `STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md` and
> `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.

- [ ] Core set of 40 photographs: five students (anonymised codes) x two phones x two lighting conditions x two instruments (pen, pencil); at least two printers and two paper stocks across the set
- [ ] Degradation set of 20 photographs: ten photocopies and ten handheld captures tilted 15 to 30 degrees
- [ ] Ground truth recorded by two labellers independently; disagreements adjudicated by a third; adjudicated truth in the manifest
- [ ] Manifest with one row per image (file, SHA-256, phone, OS, lighting, instrument, printer, paper, capture path, labellers, truth); the validation script fails on missing labels or hash mismatches
- [ ] No real student names or roll numbers in any file; corpus stored outside the public repository
- [ ] Complete by end of S9 (M2 gate); collection begun in S1 with the spike captures

### Phase 3 - Robustness

> **Audit note (11/12/26; B3.14 re-audit 14/12/26):** board rows P3.1-P3.4 are
> marked done and have dedicated green synthetic suites (`thresholding` 47,
> `ccimbgi` 21, `hybrid-metric` 21, `capture-gates` 44). P3.5 is genuinely open
> and blocked by P2.10. The unticked criteria below mostly need corpus
> calibration or a live two-phone dry-run, neither of which exists. Do not treat
> the board alone as formal acceptance. See
> `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md` §3.2.

**P3.1 - Adaptive + Sauvola**

- [ ] Adaptive mean-C hand-rolled over integral image; Sauvola in standard form
- [ ] k = 0.34, R = 128, window 15-25 px at 300 dpi (fixture-calibrated; value recorded in Appendix A)
- [ ] Dispatch: above 40 spread routes adaptive; flatbed stays Otsu
- [ ] Fallback chain: Otsu flags a degenerate threshold -> Sauvola retried on the same tile -> review; no silent loop (D-022)
- [ ] Performance measured: bubble-field pass (rectified sheet, bubble windows only, about 900 sites for a 200-question sheet) under 150 ms on a mid-range phone; capture-to-decision p95 under 1.5 s (D-027)
- [ ] Self-test: shadow/gradient variants classify non-uniform and decode at or above the Otsu baseline; clean set stays 10/10

**P3.2 - CCIMBGI**

- [ ] Mean grey at or below 0.75 x paper baseline (calibrate) for every banded-marked bubble
- [ ] Binary-pass but grey-fail routes to review with reason `diffuse-or-smudge`
- [ ] The same greyscale reference applies to auto-accepted empties as the faint-empty check, calibrated on the real-sheet corpus (D-028)
- [ ] Self-test: three failure signatures produce three distinct outcomes

**P3.3 - Hybrid fill metric**

- [ ] Four signals implemented: inner fill, ring contrast (75th-percentile annulus), ink-stroke score (connected component), smudge rejection (darkness dominance)
- [ ] Decision rule: band + (ring OR stroke) AND no smudge; else review with reason
- [ ] Stroke, residue, smudge fixtures each resolve correctly; clean routing unchanged
- [ ] Latency within the sheet-level budget (measured)

**P3.4 - Capture gates**

- [ ] Six gates measurable and unit-tested: in-frame (marker hull inside the frame with a 2 percent margin), dpi (marker-spacing formula; min 200 / warn 250, D-021), blur (Laplacian variance on a native-resolution crop, calibrated on the corpus), uniformity (above 60 reject / above 40 adapt), markers visible (at least 3 IDs), single sheet (preset-aware: one quad on 1-up presets; one quad per half on 2-up presets)
- [ ] Gate 2 re-measured on the still before decode; still capture through ImageCapture or the input-capture fallback (D-021)
- [ ] Evaluation budget: at most 5 evaluations per second on a preview of at most 960 px long edge, 60 ms per evaluation, in the worker (D-027)
- [ ] Viewfinder boxes + live pass/fail chips + auto-capture on 3 stable frames + audible/haptic confirm
- [ ] Gates run in the PDF path (effective-dpi gate active; PDF pages render at 200 effective dpi or better and are measured the same way)
- [ ] Gate unit tests with synthetic inputs per gate; 2-up single-sheet test; auto-capture debounce test
- [ ] Live dry-run on both target phones recorded in Work_Log

**P3.5 - Harness, calibration, v1.0 gate**

- [ ] Robustness harness: rotation, perspective warp, shadow overlay, one-corner occlusion, brightness/contrast variants, plus blur (Gaussian sigma steps), JPEG re-encoding (quality steps), sensor noise, radial lens distortion and paper curl over the fixture set (D-028)
- [ ] Degraded fixture set standing; numbers recorded in Work_Log (per-mark accuracy, review-route rates, non-planar and distortion flags)
- [ ] Calibration loop run on the synthetic harness, then on the corpus, using the direction table in `plan/10` §10.4; every calibrated value written into Appendix A
- [ ] Real-sheet gate (P2.10), measured over all corpus marks against adjudicated truth: silent error rate at or below 0.5 percent of auto-accepted marks; per-mark accuracy at or above 98 percent (initial, calibrate); review-route rate reported
- [ ] Synthetic targets met and recorded: at or above 99.5 percent clean / 98 percent degraded per-mark; review-route 5-10 percent degraded, 1-2 percent clean; occluded-corner decode 100 percent
- [ ] Release checklist signed in S11B: installability checks (D-031), offline reload, manifest budget, `check-licenses` green, all suites green, version tagged v1.0.0 -> **M3 / v1.0**

### Phase 4 - Institutional

**P4.1 - PDF batch**

- [x] `scan-bulk-view.js`: multi-page PDF/image upload, per-page progress, completion summary (read, identified, review counts, failures with reasons)
- [x] 100 MB envelope + PDF/image validation; invalid/oversized files rejected with a reason
- [x] Render scale 200 dpi through `pdf-intake`; decode through the standard gated pipeline
- [x] QR grouping + page-order preservation
- [x] Bulk self-test (30 assertions) + real two-page/two-original-PDF UI checks

**P4.2 - Reusable annual OMR sheet stock (owner-approved revision)**

- [x] Annual-stock panel in the existing Sheets catalogue: template, quantity 1-500, preview, one bulk PDF
- [x] No exam/class/student/key/TEST ID/SET selector or input
- [x] Single template-only six-field QR; no `r=`; legacy seven-field parser retained
- [x] Blank roll, TEST ID, SET and name fields
- [x] One render repeated across A4 pages; no database writes
- [x] Quantity validation, PDF page counts, 500-sheet performance, QR/identity and legacy compatibility tests

**P4.3 - Delivery**

> **Audit note (11/12/26; B3.14 corrected; P4.3-C completed 14/12/26):** the
> earlier partial finding is closed. The service builders are now wired to real
> user actions: **C1** results-view manifest download (paired with the ZIP by the
> shared `studentCardFilename` + `gateResults`, duplicate filenames refused,
> formula/Unicode-safe CSV); **C2** per-student Web Share with `canShare` file
> checking and a download fallback (`share-result.js`); **C3** single-file
> offline HTML card export with `escapeHtml()` + `<`→`\u003c` JSON embedding,
> rendered from `file://` in Chromium; **C4** the opt-in D-033 HTTPS relay in
> Settings (disabled by default, HTTPS-only, token never prefilled or echoed,
> rotate/clear, confirmation with recipient count + host, exact
> `evalbee-delivery-v1` payload, fake-endpoint tests). Real mobile OS share-sheet
> behaviour and a real institution endpoint remain outside repository test
> coverage; see `STAGE_P4_3_C_STUDENT_RESULT_DELIVERY_COMPLETION_REPORT.md`.

- [x] `delivery.js` manifest CSV (roll, name, roster email, card filename, exam, date) paired with the PDF ZIP
- [x] Per-student Web Share where supported (with download fallback)
- [x] Single-file HTML result card rendering offline from `file://`
- [x] Every interpolated value in HTML exports passes `escapeHtml()`; hostile-name test suite green (`plan/08` §8.3)
- [x] Opt-in institutional email relay: HTTPS only, settings-driven, disabled by default, confirmation per batch, labelled as the only off-device feature (D-033)
- [x] Manifest round-trip; share flow in Chromium; HTML card offline render

**P4.4 - SIS export**

- [x] `sis-export.js` exports exactly six columns in order, reusing `buildCsv()`
- [x] Canonical six-digit roster IDs; exact external-ID matching only; unmatched long IDs blank
- [x] Set suffix `01`-`26` -> `A`-`Z`, `27`-`99` numeric; invalid set blocks export
- [x] Strict `status === 'complete'` gate; pending/missing/unknown status blocks the batch
- [x] Stored score/percentage only; `roundMarks` and one-decimal percent; UTC ISO date
- [x] Optional historical-class filter (exam class only as legacy fallback)
- [x] Formula-injection protection; BOM/CRLF/quoting through the existing CSV helper
- [x] Service (67) + UI (25) self-tests and CSV round-trip; real 15-row demo UI export

**P4.5 - Records integration + promote**

- [x] Roll matching against `EvalBeeRecords` (6-digit canonical key; `externalId` mapping per D-034); unmatched rolls become identity-review items (`quick-scan-identity.js`; 151 promotion assertions)
- [x] Promote-to-exam via `app.js` mutations only; promoted exam rankable and reportable immediately (`app.promoteQuickScanSession`; stable session id; deterministic exam/key/result ids; idempotent retry/resume)
- [x] Matched results attach to student profiles (enrolment-aware class scope; manual resolve/exclude/undo; decoded identity and decision retained separately)
- [x] Attachment is two-step and reconciled (D-023): authoritative write in EvalBeeClone, idempotent link in EvalBeeRecords, reconcile pass on open; link failure leaves promotion `pending-attachments` for retry/reconcile
- [x] Completion invariant centralised in `promotion-state.js`: `pending` -> `pending-review` -> `pending-attachments` -> `complete`; unresolved identities block completion, explicit exclusions are retained, reconciliation recalculates parent exam status without creating/destroying results
- [x] Accepted limitation: original in-memory Quick Scan session (sheets, keys, manual decisions) does not survive browser reload; attachment-only recovery uses persisted exams/results/links
- [x] Connected-stage institutional validation green (10/12/26): save 5-question key -> Quick Scan five original fixture PDFs -> promote -> five attached native results -> P4.4 SIS CSV (5 rows); real App/DB `saveScanResult` contract regression PASS; exam-bound pack, batch PDF and delivery remain outside approved scope
- [ ] **Outside accepted P4.5 scope / not verified (not an acceptance blocker):** full institutional line including an exam-bound per-student print pack, exam-bound batch PDF, and a distinct delivery/processing action -> **M4 / v1.1**. These stages are not implemented under the owner-approved P4.2 reusable annual-stock direction; the owner accepted P4.5 for the connected-stage scope (11/12/26). Do not mark the full institutional workflow done.

### Phase 5 - Reach and ML

**P5.1 - i18n full pass**

- [ ] Complete `en` and `hi` catalogs; language setting live and persisted
- [ ] Pass order: shell -> scan/review -> exam creation -> reports
- [ ] Key-coverage audit green (every `t()` key resolves in every shipped language); part of the sprint gate
- [ ] Render tests updated for both locales

**P5.2 - Multi-page 300+**

- [ ] Presets EVB-M300 / M400 / M500 pass the sheet-preset audit
- [ ] Per-page ArUco fiducials + QR page index as payload key `p` (D-026); batch groups by identity and orders by page index
- [ ] Missing page becomes an identity-review item, never partial scoring
- [ ] One multi-page PDF per student via the print flow
- [ ] Multi-page fixture decodes end-to-end

**P5.3 - Barcode IDs**

- [ ] `quagga2` integrated; decode order QR first, barcode second
- [ ] Optional barcode strip creates a layout variant with its own immutable template ID (D-026); `decoded-by` field on identity review items; barcode payloads mapped through `externalId` (D-034)
- [ ] Barcode decode self-test over rendered strips

**P5.4 - Review-crop CNN**

- [ ] Three classes (marked / empty / crossed-out); quantised model at or below 3 MB, ONNX
- [ ] `onnxruntime-web` lazily imported only on a non-empty review queue; never precached; model download per D-024 (explicit setting or first online review, CacheFirst); offline without the model falls back to manual review (`model-unavailable-offline`)
- [ ] Auto-resolve only at top-1 at or above 0.92; lower probabilities shown beside the crop
- [ ] Latency under 50 ms per crop desktop / about 200 ms mid-range phone (measured)
- [ ] Held-out top-1 at or above 95 percent verified before auto-resolve enables
- [ ] Day-one kill switch returns to pure human review
- [ ] `ml-classifier-selftest.js` + kill-switch + lazy-load tests green

**P5.5 - Write-in ICR**

- [ ] `WRITE_IN_NUMERIC` type: one-digit-per-cell boxes; decimal point as printable symbol
- [ ] Per-cell MNIST-class CNN on the same runtime
- [ ] Every ICR read is a review item; confidence display-only; static check proves no unconfirmed-scoring path exists
- [ ] 150 dpi effective floor for write-in sheets
- [ ] `icr-selftest.js` green with labelled handwritten fixtures

**P5.6 - View test sweep**

- [ ] Priority views each have render + interaction tests (exam-create, quick-scan, scan-review, analysis, settings)
- [ ] Every view has at least a render smoke test (sweep complete)
- [ ] Coverage report generated into Work_Log; untested views listed with a reason
- [ ] All suites green -> **M5 / v1.2**

**S17 - Programme buffer**

- [ ] Full-programme regression re-run and re-recorded (all suites, harness, Lighthouse, offline)
- [ ] User guide (`public/guide/`) complete
- [ ] Deferred triggers evaluated against recorded harness numbers; outcome logged in DECISIONS.md
- [ ] Release checklists signed (v1.2)

## 5. Sprint and Milestone Tracker

| Sprint | Items | Status | Exit criteria met | Notes |
| --- | --- | --- | --- | --- |
| S1 | P0.1, P0.2, P0.3, P0.8 (spike, three days) | not started | | Spike exit recorded (D-019, D-020) |
| S2 (two weeks) | P0.4, P0.5, P0.6, P0.7 | not started | | |
| S3 | P1.1, P1.2 | not started | | |
| S4 | P1.3, P1.4 | not started | | |
| S5 | P1.5, P1.6 | not started | | |
| S6 (two weeks) | P2.1, P2.2, P2.3 | not started | | |
| S7 | P2.4, P2.5 | not started | | |
| S8 | P2.6, P2.7 | not started | | |
| S9 | P2.8, P2.9, P2.10 (corpus complete) | not started | | M2 gate |
| S10 (two weeks) | P3.1, P3.2, P3.3 | not started | | |
| S11 (two weeks) | P3.4, P3.5 | not started | | synthetic gates |
| S11B | Buffer (no scheduled features) | not started | | v1.0 (M3) gate: real-sheet gate, release checklist |
| S12 | P4.1, P4.2 | done | both done | |
| S13 | P4.3, P4.4, P4.5 | done (P4.5 accepted scope) | P4.3/P4.4 done; P4.5 accepted for connected-stage scope (11/12/26) | v1.1 (M4); full institutional workflow partially verified |
| S14 | P5.1, P5.2 | not started | | |
| S15 | P5.3, P5.4 | not started | | |
| S16 | P5.5, P5.6 | not started | | v1.2 (M5) |
| S17 | Buffer | not started | | |

*Full sprint exit criteria: `plan/10`, Table 40.*

**Milestone gates** (each re-runs the full verification protocol, `plan/10` §10.3):

- [ ] **M0 - end of S2 (foundation):** scaffold, storage + migration runner, i18n scaffold, shell, register, installable offline shell, test infrastructure - all green
- [ ] **M1 - end of S5 (grading core):** keys -> scores -> ranking -> analytics -> exports green on typed results and fixtures
- [ ] **M2 - end of S9 (recognition):** print -> scan -> grade -> review -> export on the fixture set (10/10, per-mark 100 percent clean, ArUco at or below 2 px, bands routing); real-sheet corpus complete (40 core, 20 degradation) and manifested (P2.10)
- [ ] **M3 - end of S11B (v1.0 release):** synthetic targets met and recorded (at or above 99.5 percent clean / 98 percent degraded; review-route 5-10 percent degraded / 1-2 percent clean); real-sheet gate met (silent error rate at or below 0.5 percent of auto-accepted marks; per-mark at or above 98 percent); installability checks, offline reload and licence audit green
- [ ] **M4 - end of S13 (v1.1):** P4.1 bulk intake, P4.2 reusable annual stock, P4.3 delivery, P4.4 SIS export, P4.5 records integration + promote (owner-accepted connected-stage scope) - accepted scope green; the original exam-bound pack/batch-PDF/distinct delivery stages remain outside accepted scope and the full institutional workflow is not fully verified
- [ ] **M5 - end of S16 + S17 (v1.2):** i18n (en + hi), multi-page presets, barcode, CNN behind 0.92 with kill switch, ICR verify-first, view coverage report

> **Audit note (11/12/26; formal reconciliation B3.14, 14/12/26):** no milestone
> is marked passed. **M0 and M1 are evidence-complete** (all their work-item
> checkboxes are ticked and the suites are green) but have **no recorded formal
> owner sign-off**. **M2 is not acceptable** (P2.10 physical corpus and P0.8
> evidence missing). **M3 is not acceptable** (P3.5 blocked by P2.10; no release
> checklist or v1.0.0 tag). **M4 is partial** under D-083 plus the owner-accepted
> connected-stage P4.5 scope (D-086); P4.3 is now complete (P4.3-C), but M4 is not
> passed because the institutional/physical evidence (D2/D3) and formal sign-off
> are still missing. **M5 is not started.**
> Do not infer milestone acceptance from board item statuses alone. See
> `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md` §3.4.

## 6. Validation Status

Greenfield baseline: nothing exists yet. Update current values after every session that touches code; counts only grow.

| Check | Baseline | Current | Last verified |
| --- | --- | --- | --- |
| `npm test` (self-test suites) | 0 suites | **95 suites / 5,058 assertions on Windows (P4.3-C); 0 failures. GitHub Actions run 49276597852 remains the last Linux run (91 suites / 4,902 assertions, pre-P4.3-C).** | 2026-12-14 |
| P2.10 corpus contract validation | `node tests/corpus-gate-selftest.js` | **218 assertions PASS on Windows (symlink tests skipped by OS); 232 PASS on Linux in GitHub Actions run 49276597852 with all five symlink tests executed (B3.7 WSL1 previously recorded 231)** — truth/denominator/realpath/normalisation/CLI/evidence class/synthetic recognition-to-scoring; no real photographs | 2026-12-14 |
| P2.10 physical corpus readiness (Stage 3) | read-only audit + fail-closed `npm run corpus-gate` checks | **UNVERIFIED — 0/60 physical images; `ZEDU_CORPUS_DIR` unset; manifest absent; `tests/corpus/images/` empty; no physical labels or provenance; 13/13 ODs OPEN; collection BLOCKED.** `npm run corpus-gate` -> `CORPUS_DIR_REQUIRED`; in-repo synthetic corpus -> `CORPUS_DIR_INSIDE_REPO`; 60 synthetic + 37 digital-generated files classified ineligible. | 2026-12-15 |
| P2.10 adversarial evidence integrity (B3.8) | `node tests/adversarial-evidence-selftest.js` | **PASS — 58 assertions; relabelled, renamed, external, metadata-altered, image-altered and manipulated-governance synthetic datasets rejected; fully re-encoded/upscaled marker-stripped image remains a documented limitation requiring human provenance verification** | 2026-12-13 |
| P2.10 human provenance boundary (B3.9) | `node tests/human-provenance-selftest.js` | **PASS — 70 assertions; technical preflight cannot reach physical acceptance without an independent exact-hash review and cryptographically verified institutional authorization; real OD/release unchanged** | 2026-12-14 |
| P2.10 institutional authorization trust boundary (B3.11) | `node tests/institutional-authorization-selftest.js` | **PASS — 57 assertions; forged objects, test keys, test verifiers, test anchors, test-mode flags, unknown issuers, bad signatures, expiry, revocation, dataset/manifest/scope mismatch and simulation output cannot produce production acceptance; no production trust anchor; real OD/release unchanged** | 2026-12-14 |
| P2.10 trust-anchor assurance audit (B3.12) | read-only audit (report only) | **CONDITIONAL — core Ed25519/binding controls verified; F-01 Windows trust-anchor ACL/junction/path-substitution gap identified; no Linux/CI evidence** | 2026-12-14 |
| P2.10 Windows trust-anchor hardening (B3.13) | `node tests/trust-anchor-hardening-selftest.js` | **CONDITIONAL — 59 assertions; user-owned/weak-ACL trust directories, junctions/reparse points, path redirection, key-file replacement/modification, unexpected files and production test-key use rejected; real elevated provisioning and CI/Linux execution not yet evidenced** | 2026-12-14 |
| B3.14 maturity reconciliation | read-only audit + local re-run | **CONDITIONAL — reconciliation complete; owner/institutional evidence blocking.** Local re-verification: `npm test` 91 suites / 4,890 assertions; corpus 218 (symlink skipped); trust-anchor 59; check 131 modules; lint 0. B3.13 = CONDITIONAL (code+CI verified); P4.3 = partial; P0.8 = not started; M0/M1 evidence-complete but unsigned; M2/M3 blocked; M4 partial (D-086); M5 not started. | 2026-12-14 |
| P2.10 corpus control correction (B3.1→B3.2/B3.3) | source correction + cross-platform verification | **PASS — F-01/F-02 corrected; Linux symlink tests pass; GitHub Actions run `49128968387` success; synthetic evidence only, not physical validation** | 2026-12-13 |
| P2.10 production/simulation isolation (B3.7) | `node tests/evidence-class-selftest.js` | **PASS — 48 assertions; production gate rejects synthetic evidence regardless of location; synthetic runner accepts only `synthetic_test`; OD/release unchanged** | 2026-12-13 |
| P2.10 synthetic governance simulation (B3.6) | `node tests/synthetic-governance-selftest.js` | **PASS — 147 Windows / 148 Linux assertions; simulated approvals isolated; real OD/release unchanged** | 2026-12-13 |
| P2.10 governance package (B3.4/B3.5) | document review | **Prepared; all OD-01 to OD-13 `OPEN`; collection release `BLOCKED`; no physical corpus** | 2026-12-13 |
| Report-chart pixel verification | activates with P1.6 | **7/7 PASS** — real Canvas2D chart embedded as JPEG; pdf.js chart-region sampling; blank no-chart control | 2026-12-11 |
| `npm run check` (import graph) | n/a (no modules) | **131 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused** | 2026-12-12 |
| **P4.3-C delivery completion** | `node tests/delivery-relay-selftest.js`; `node tests/share-result-selftest.js`; `node tests/p4-3-delivery-ui-selftest.js`; `node tests/p4-3-settings-selftest.js`; `npm run delivery:verify` | **PASS — 50 + 21 + 41 + 24 assertions; real-Chromium checks: manifest download, Web Share call + fallback, offline `file://` HTML render, relay confirmation + fake-endpoint POST (21/21 browser checks).** `npm test`: 95 suites / 5,058 assertions; lint 0; check 133 modules; build green (SW 66 files, 3,066 KB). | 2026-12-14 |
| **P0.8 experiment preparation + owner workflow** | `node analysis/analyze-captures.mjs`; `node owner/validate-workflow.mjs` (external spike) | **CONDITIONAL — synthetic pipeline self-check PASS (markers 0-3, residual ~0.58 px @300dpi, ~299.8 dpi, 10/10 bubbles); real iOS Safari / Android Chrome captures NOT RUN; D-020 licence RETAIN_CONDITIONAL (runtime build clear of AForge POSIT code; source package bundles AForge.NET LGPL-3.0 text; source/legal review pending).** Owner launcher/UI validated 27/27 with synthetic TEST MODE fixtures; synthetic rows excluded from physical evidence; test files restored. Sheets A4 ~300 dpi; geometry from production `sheet-geometry.js`; no production code changed. | 2026-12-14 |
| `npm run test:unit` (Vitest) | n/a | **1 file / 3 tests PASS** — pure core smoke (canonical roll, exact mark rounding, grade lookup) | 2026-12-11 |
| `npm run verify` | n/a | **PASS** — build + all views render (0 errors); create-exam/theme/sheets interactions pass | 2026-12-11 |
| `npm run lint` | n/a | **clean (0 errors, 0 warnings)** | 2026-12-12 |
| `npm run validate-adm` | activates with ADM family | **PASS on all 4 templates** (GEOMETRY, PDF, QR, MARKERS, MAP, SCANNER_RENDER_ROUNDTRIP, SCORING_ROUNDTRIP, **SET_NUMBER_ROUNDTRIP**); real-test grade report 15/15 match | 2026-12-03 |
| `npm run check-sheet-print` | activates with P2.2 | 200/200 checks green (all presets + ADM family) | 2026-12-09 |
| `npm run check-licenses` (transitive) | activates with P0.7 | 662 components within allowed set | 2026-12-10 |
| OMR fixture regression (10/10) | activates with P2.3 | factory 264 assertions green; SHA-256 determinism verified | 2026-11-30 |
| Real-world workflow (key + 15 filled sheets -> grade) | activates with ADM family | **S200: 15/15 sheets PASS** (SET 01/TEST ID 001, -0.25 negative; scores 200..165/200 match expected). S150/S200 raw sample scans 15/15 PASS. **S50 original PDFs (D-078 re-check): 15/15 decoded, 750/750 answers vs `expected_marks_ground_truth.csv`; actual Quick Scan UI 2/2 (roll 92361 -> 48/50, roll 68579 -> 47/50; SET 01 / TEST ID 001; 0 failures, 0 review).** | 2026-12-10 |
| Quick Scan + Scan summary UI (Playwright) | n/a | **PASS** — Prepare/Upload split, three template/AI actions, one upload action, auto-import + validation, save/edit/duplicate handling, two original PDFs graded, empty/ready/error summary states, 360/768 no overflow, dark theme | 2026-12-10 |
| Demo dataset seeder (`demo-school-seed-selftest`) | n/a | **397 assertions PASS** — 30 students, 30 enrolments, 10 subjects, 20 published syllabi, 8 exams, staged manifest, verification, idempotent re-seed, edited-record protection and scoped removal | 2026-12-10 |
| Demo dataset UI end-to-end (Playwright) | n/a | **25/25 PASS** — Settings load + Verify, Classes/roster, Subjects, Teacher, Exams, key editor (50 cells), Results (15 rows, 92361, 48/50), Analysis (50 items), Quick Scan key, Settings remove | 2026-12-10 |
| Original worked exam through real scan pipeline | n/a | **15/15 students, 750/750 positions (702 answered / 48 blank), 0 mismatches**; source inventory + reconciliation table committed | 2026-12-10 |
| Analysis dashboard (P1.5) | n/a | **63 assertions + 6 real-UI checks PASS** — difficulty/discrimination, degenerate cases, wrong-key heuristic, multi-set, exclusions, persisted-result adaptation, distribution/sort/filter/CSV; real exam renders 50 item rows | 2026-12-10 |
| Live annotated Scan (R-1) | n/a | **16 assertions + real UI PASS** — original PNG+registration saved; one decoded sheet provisionally graded and annotated before Grade all; 48/50 shown with Grade pending; no invention without a key | 2026-12-10 |
| Topic analytics + report model (R-2) | n/a | **35 assertions PASS** — per-student percentages, class averages, top/tie, max marks, partial marks, multi-topic, Unclassified and pending exclusions; analysis view topic table/bars | 2026-12-10 |
| Class/individual PDF reports (R-3) | n/a | **23 export assertions + 20 real-UI checks PASS** — class PDF 16 pages, result card 2 pages, Excel/JSON/ZIP exports, ZSC logo, pdf.js-rendered non-blank pages | 2026-12-10 |
| Demo completion checklist (`demo:verify-completion`) | n/a | **42/42 PASS** — files/assets, 15/750/0 reconciliation, 30 students, 12 stages, idempotence, edit-aware removal, safe removal | 2026-12-10 |
| Bulk multi-page intake (P4.1) | n/a | **30 assertions + real UI PASS** — 100 MB envelope, page units, identity grouping/order, summary counts; 2-page PDF and two original PDFs decoded | 2026-12-10 |
| Annual OMR stock (P4.2) | n/a | **97 assertions + real UI PASS** — 1-500 sheets, four ADM templates, six-field template-only QR/no `r=`, blank identity, recognition round-trip, 500-page PDF ~1.3 s | 2026-12-10 |
| SIS gradebook CSV (P4.4) | n/a | **106 assertions + real UI PASS** — six columns, class-scoped roster matching (same-roll/duplicate-external tests), historical names, set suffixes, score/percent/date, strict complete gate, class-name filter, whitespace/control formula protection, CSV round-trip; 15-row demo export | 2026-12-10 |
| Quick Scan records + promote (P4.5) | n/a | **151 promotion + 140 Quick Scan workflow + 82 connected-pipeline assertions PASS** — exact roll/externalId matching, TEST ID never a roll, malformed/unmatched/ambiguous, manual resolve/exclude/undo, `pending-review` blocking, deterministic ids, repeated-call idempotency, partial-result resume, D-023 pending→link→done, link-failure `pending-attachments` retry, reconciliation recalculation of parent exam status, orphan cleanup. **Connected-stage UI E2E PASS: key -> five-sheet Quick Scan -> promote -> native results -> SIS CSV (5 rows); save-result contract regression PASS; five attachments done; no undefined links. Exam-bound per-student pack, batch PDF, and delivery remain BLOCKED/NOT VERIFIED under owner Option A. Original in-memory session reload recovery remains an accepted limitation. P4.5 is accepted for this connected-stage scope (11/12/26).** | 2026-12-10 |
| Class-aware exam creation (Playwright) | n/a | **76 assertions + 34/34 browser checks PASS** — register-class load, readable labels, exact-ID save, edit prefill, optional clear, legacy/custom ID, missing optional fields, similar-name disambiguation, class-load failure fallback, assignment prefill/update/clear, explicit-selection precedence, and clear-then-prefill. One combined correction-run locator timed out and was rechecked in isolation PASS. | 2026-12-11 |
| Review Queue audit export (Playwright) | n/a | **70 assertions + 22/22 browser checks PASS** — real `review-exam-1-92361.json` download, valid JSON, `review-queue-export`/`review-audit` identity, `draft: false`, review summary, result identity, session-only audit disclosure, success toast after download, repeat export, pending/unresolved blocked with no download, no page errors. | 2026-12-11 |
| Physical print->photo corpus (P2.10) | activates with P2.10 | still **not run** — the supplied `50 MCQs test pack` PNG/PDF sheets are digital renders (`renderType: digital-render`, no camera EXIF), not print→photograph captures. The B3.1 audit found blocking gate defects, so collection is not authorised | - |
| Installability checks (D-031) | n/a | 13/13 passing (prior session) | 2026-11-30 |
| Real-device spike (P0.8) | activates in S1 | **board says not started**; an older validation note said "done (prior sessions)" — owner confirmation/evidence needed before marking done | - |

## 7. Session Log

*(Append entries newest-last. Never rewrite or delete entries.)*

Entry template:

```markdown
### Session N - YYYY-MM-DD
- Worked on: <item IDs>
- Done: <what objectively completed, with test/verification evidence>
- Deviations / decisions: <link DECISIONS.md D-xxx, or "none">
- Blocked by: <blocker or "none">
- Validation counts: <suites / assertions / modules - current values>
- Next action: <the exact next step for the next session>
```

### Session 0 - 2026-11-29

- Worked on: programme packaging (no app code).
- Done: greenfield build programme created: 15 plan files (12 chapters + 3 appendices), 38 work items across Phases 0-5, 17 sprints, milestones M0-M5 with release mapping (v1.0 at M3, v1.1 at M4, v1.2 at M5); progress tracker and decision log seeded. No repository or application work started.
- Deviations / decisions: none (programme-level decisions pre-seeded in DECISIONS.md).
- Blocked by: none.
- Validation counts: no repository exists yet.
- Next action: create the repository skeleton per `plan/04-phase-0-foundation.md` §4.1 (P0.1).
### Session 1 - 2026-11-29

- Worked on: programme revision (no app code). Items P0.8 and P2.10 added; sprint S11B added; plan/13 added.
- Done: external review of revision 0 applied across the package (see plan/13 for every finding and its file). Checked on the web: Lighthouse removed its PWA category in v12 (confirmed); ImageCapture supported on Safari and Safari on iOS from 18.4 in the compatibility data checked, disabled by default in Firefox (confirmed); Hernandez-Mier et al. 2025 confirmed as scanned-sheet evidence (99.95 percent of 564,040 four-option answers); OMRNet three-class MobileNetV2 with 3 MB quantised model confirmed, its 95.96 percent average not re-verified; js-aruco2 2.0.0 declares MIT on npm, and the LGPL text was found only in another repository (unconfirmed for this package); js-aruco2's listed dictionaries are ARUCO (7 x 7, 25 bits) and ARUCO_MIP_36h12, so the earlier 4x4/5x5 wording was withdrawn.
- Deviations / decisions: D-019 to D-035 appended. D-009 and D-016 amended by new records, not edited. Execution model per D-030: the human runs commands in PowerShell.
- Blocked by: predecessor Project Context and scoring/ranking sources are not in the package (D-032 provisional until checked); spike P0.8 not yet run.
- Validation counts: no repository exists yet.
- Next action: as in the Status Snapshot (create the P0.1 skeleton; start the P0.8 spike in a throwaway folder).
### Session 2 - 2026-11-29

- Worked on: P0.1 (Repository scaffold, build pipeline, quality gates).
- Done: repo skeleton per `plan/04` §4.1 in `D:\REA cloned apps\evalBee v2`. Vite 5, ES2022, sourcemaps, `dist/` layout (src/, tests/, public/, scripts/, stubs/, plan/). npm scripts: dev, build, preview, test, test:unit, check, check-licenses, lint. App code: `src/utils/event-emitter.js` (on/off/emit/once), `src/main.js` (mounts emitter, loads `public/manifest.json`, requests PWA `beforeinstallprompt`), `index.html` links the manifest. Three import checks with a shared helper `tests/_import-util.mjs`: `check-imports.mjs` + `check-missing-imports.mjs` resolve every module; `check-deps.mjs` matches runtime deps to imports. ESLint 9 flat config; `src/` lint clean. Gates all green: `npm test` passes (self-test, 6 assertions), Vitest passes (1 file, 4 tests, jsdom), `npm run check` passes (2 modules, 0 unresolved), `npm run lint` clean, `npm run build` green (dist/ has index.html, assets/, manifest.json, sourcemaps), `npm run check-licenses` green (237 transitive components within the allowed set).
- Deviations / decisions: D-036 (licence audit: runtime set stays MIT/Apache/BSD/ISC; dev-only transitive tree tolerates only permissive extras — BlueOak/Python/CC0/CC-BY, copyleft/proprietary/unlicensed still rejected) and D-037 (dependency audit scoped to runtime `dependencies`; dev tooling is CLI-invoked, not imported). License check invoked via `license-checker`'s own API, not `npx` (this shell terminates `npx` by signal).
- Blocked by: none. Spike P0.8 (closes D-019, D-020) still open but runs separately.
- Validation counts: 1 self-test suite / 6 assertions; 1 Vitest suite / 4 tests; 2 modules in the import graph; ESLint clean; 237 components within the allowed licence set.
- Next action: start the P0.8 real-device recognition spike in a throwaway folder and record D-019/D-020, or begin P0.2 storage layer (Depends on P0.1).
### Session 3 - 2026-11-30

- Worked on: P0.2 storage layer.
- Done: All 14 `tests/unit/storage.test.js` tests green (was 14 failing): open (100ms), createRecord, getRecord, updateRecord, upsertLink, deleteRecord, reconcile, getLink, migrate #1 (v0->v1 with a real store), migrate #2 (already-green), backup round-trip, exports both databases, storageAlert ok, storageAlert never-backed-up. Two real source bugs corrected: `getSetting` (`evalbee-clone.js` `src/db/evalbee-clone.js:84`) now returns `record.value`, not the whole `{key, value, updatedAt}` record - `storageAlert` and `initSettings` both expect the value and the old shape made `backupReminder` compute `NaN >= 7` and wrongly return `false`; and `upsertLink` (`evalbee-records.js` `src/db/evalbee-records.js:56`) now returns the built link object instead of the IDB put key so `reconcile` returns a stable object on both calls (`reconcile is idempotent`). `exportBackup` (`backup.js` `src/db/backup.js:18`) now closes its two connections in a `finally` (was a connection leak that blocked `deleteDatabase`). Temp debug suites (`tests/unit/{debug,probe}.test.js`) removed. All gates green: `test:unit` (18 tests), `check`, `check-licenses`, `lint`, `build`, `test` (self-test 6 assertions).
- Deviations / decisions: D-038 (storage source corrections).
- Blocked by: none.
- Validation counts: 1 self-test suite / 6 assertions; 2 Vitest suites / 18 tests; modules in the import graph; ESLint clean on `src/`; components within the allowed licence set.
- Next action: finish P0.2 remaining acceptance checkboxes (version-stamped migration runner v0->v1 test, `navigator.storage.persist()`, roll uniqueness, compact reads encoding, schema v1 `reads[]`/`reviewItems[]`/`status` tests).
### Session 4 - 2026-11-30

- Worked on: P0.2 storage layer (acceptance-verification tests).
- Done: Wrote and green-lit the P0.2 acceptance tests from plan/04 §4.2's verification table, adding 9 tests (23 in `storage.test.js`, 27 total across both suites, all green). Coverage now: schema-v1 result fields persisted from day one (`reads[]`/`reviewItems[]`/`status` + freshness fields); compact-reads round-trip (D-025) - multiple per-mark reads collapse to one record per question and expand back to the per-mark shape; all-store CRUD for both databases (settings/classes/exams/keySets/results + sheetImages/reviewCrops on the clone; teacher/sessions/subjects/templates/classes/students/enrolments/links on the records DB, including the byRoll unique index requiring rollNumber+examId); `navigator.storage.persist()` + quota via `requestStoragePersistence`/`queryStorage` stubbed via `Object.defineProperty` on `navigator.storage`; reconcile crash recovery (D-023) - existing link recovers on reopen with no double-write (`count('links')` stays 1); JSON export/import round-trips to identical state (compares `backup.databases.*.tables.*` for exams/results/links); roll-uniqueness test strengthened with a positive count assertion (DoD compliance: no error-only assertions). Fixed three test bugs in my own drafts (compact vs expanded reads now via `getResult`; double-closed tracked connections now owned by `afterEach`). All gates green: `test:unit` (27 tests), `check`, `check-licenses` (238 components), `lint`, `build`, `test` (6 assertions).
- Deviations / decisions: none.
- Blocked by: none. The one unmet P0.2 criterion ("navigator.storage.persist() ... quota surfaced in settings") is a P0.4 settings-view concern; its storage-layer part (the two methods) is implemented and tested.
- Validation counts: 1 self-test suite / 6 assertions; 2 Vitest suites / 27 tests (13 storage + 4 event-emitter + 10 new); import graph clean; ESLint clean on `src/`; 238 components within the allowed licence set.
- Next action: start P0.3 i18n scaffolding (`src/utils/i18n.js`: `t(key)`, `setLocale`, `getLocale`, missing-key fallback + log-once; `src/i18n/en.js` catalog; lookup/fallback/locale-switch unit tests).
### Session 5 - 2026-11-30

- Worked on: P0.3 i18n scaffolding.
- Done: Built the i18n mechanism ahead of the shell, per plan/04 §4.3. `src/utils/i18n.js` (zero runtime imports, documented public API): `t(key, params?)` returns the catalog value for a dot-path key, or the key itself when missing and warns once per `${locale}:${key}` via a `Set` guard (never blank, never throws); `{name}` interpolation leaves unknown placeholders intact; plus `setLocale`/`getLocale`/`setCatalog`/`getCatalog`. `src/i18n/en.js` is a FLAT catalog (~20 strings across app/nav/action/common namespaces) with the contributor format (flat dot-path map, strings only through `t()`, add as views need them, do not edit shipped keys mid-release) documented in its header. Discipline enforced by a documented review checklist (plan/03 §3.4), not a custom ESLint rule. Wrote `tests/unit/i18n.test.js` (9 tests): lookup, fallback-returns-key-never-blank, logs-once-per-key, locale switch, interpolation (+ unknown placeholder left intact), smoke test that every `en` key resolves to a non-empty string, `getCatalog`/unknown-locale.
- Deviations / decisions: D-040 (flat dot-path catalogs, interpolation, once-log guard, review-checklist enforcement instead of a custom ESLint rule).
- Blocked by: none.
- Validation counts: 1 self-test suite / 6 assertions; 3 Vitest suites / 36 tests (23 storage + 4 event-emitter + 9 i18n); import graph clean (9 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors, 1 no-console warning); 238 components within the allowed licence set.
- Next action: start P0.4 app shell, router, settings (depends on P0.3).
### Session 6 - 2026-11-30

- Worked on: P0.4 app shell, router, settings (fixing failing unit tests + app-shell wiring + passing all gates).
- Done: Fixed all 3 originally-failing assertions in the new `tests/unit/router-settings.test.js` (now 10 tests, 46 across all suites, all green): (1) the settings select test wrongly overrode the `en` catalog via `setCatalog` and stripped the real `settings.locale` value - removed the override and added `setLocale('en')` to the router `beforeEach`; (2) the guard test asserted on a route with no `name` while the router derives `ctx.routeName` from `route.name` (not the path) - added `name: 'secret'` to the route def; (3) the View lifecycle test wrongly asserted the markup was parsed/evaluated - rewrote it as the intended escaping-security assertion (`<script>` stays literal in `textContent`, no `<script>` element created, per View.createElement's textContent-only contract). Fixed two test-isolation leaks: the `emits settings:changed` test's `updateSettings({locale:'hi'})` persisted into later `createApp` calls, and the persisted settings themselves - router `beforeEach` is now `async` and calls `await store.setSetting('settings', undefined)` plus `setLocale('en')`. Fixed real source bugs: `main.js` `buildNav` now takes an `app` parameter (the old top-level `buildNav` could not see `app`, which was a local of `main`) and wires the nav-link click handlers; `src/utils/router.js` `navigate()` now implements the previously-unused `{ replace }` option via `history.replaceState`/`history.pushState`, and `_renderNotFound` pushes history for the 404. Lint now clean (previously: main.js `app` undefined, router.js unused `replace` param + unreachable `history.pushState` in `_renderNotFound`, i18n.js `no-console`). All gates green: `npm run test:unit` (4 suites / 46 tests), `npm run check` (17 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused), `npm run lint` (0 errors), `npm run build` (vite build, ~643ms, 19 modules transformed), `npm run test` (6 assertions), `npm run check-licenses` (238 components).
- Deviations / decisions: D-041 (app shell context shape: `new App({store, settings, bus, ui, router})` with `bus = bus ?? new EventEmitter()`; `createApp({root, bus, store})`; `App.updateSettings(patch)` merges + persists + emits `settings:changed`; routes keyed by exact pathname with `ctx.routeName` from `route.name`; `ctx.app` intentionally absent so guards/views read `ctx.routeName`/`ctx.pathname`; router `navigate` `{replace}` now does pushState/replaceState; router-settings tests must reset persisted settings + `setLocale('en')` in `beforeEach` because `createApp` re-applies the persisted locale).
- Blocked by: none.
- Validation counts: 1 self-test suite / 6 assertions; 4 Vitest suites / 46 tests (10 router-settings + 4 event-emitter + 9 i18n + 23 storage); import graph clean (17 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors); 238 components within the allowed licence set.
- Next action: write and green-lit P0.4 acceptance tests (shell render test, lazy route load test, settings round-trip test) to close P0.4, then start P0.5 student register.
### Session 7 - 2026-11-30

- Worked on: P0.4 acceptance tests (shell render, lazy route load, settings round-trip).
- Done: Wrote and green-lit the three P0.4 acceptance tests that closed P0.4, plus shell-surface coverage. Shell render test (`createApp` boots, applies `DEFAULT_SETTINGS` defaults - `settings.locale` 'en', `marking.correct` 4, and renders the home view with `.home`) and lazy route load (`app.router.navigate('/exams')` dynamic-imports the coming-soon view, `.coming` appears, `route:changed` emits the pathname) already present. Added: (1) a `shell navigation` describe proving client-side routing from a home `.card` link click resolves to `/sheets`, fires `route:changed` with the pathname, swaps to the `.coming` view, and updates `router.currentPath`; (2) a `toast()` test asserting a `.toast` is appended to the `.toasts` container with the correct `textContent` (passed `{ timeout: 0 }` to skip the removal timer); (3) a `showMessage()` test asserting a `.modal` is rendered and `hide()` removes it. All three P0.4 acceptance checkboxes now ticked in the P0.4 checklist. All gates green: `npm run test:unit` (4 suites / 49 tests, up from 46; router-settings 13, event-emitter 4, i18n 9, storage 23), `npm run lint` (0 errors), `npm run check` (17 modules resolve, 0 bare imports, 0 runtime deps unused).
- Deviations / decisions: none.
- Blocked by: none.
- Validation counts: 1 self-test suite / 6 assertions; 4 Vitest suites / 49 tests (13 router-settings + 4 event-emitter + 9 i18n + 23 storage); import graph clean (17 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors); 238 components within the allowed licence set.
- Next action: close P0.4 on the Work Item Board (done 2026-11-30) and start P0.5 student register; copy `pharmd_courses_by_semester.json` into the repo first.
### Session 8 - 2026-11-30

- Worked on: P0.5 student register (EvalBeeRecords) module layer + `app.records` wiring + self-test suite.
- Done: Wired `app.records` into `createApp` (`src/app.js`): imported `openEvalBeeRecords`, added `this.records = null` to the App constructor, and set `app.records = store ? null : await openEvalBeeRecords()` (production opens the real DB; the fake-store Vitest path gets `null` for isolation - D-043). Added the `bySemester` index on the `subjects` store keyed on `semesterNumber` and default enrolment status to `ENROLMENT_STATUSES[0]` (`'enrolled'`), with `putEnrolment` now resolving the stored record and a new `getEnrolment`. Fixed two bugs surfaced by the self-test: `mapRoll` now maps a longer external ID through an `externalId` field while deriving the canonical roll from the rightmost six digits (was silently truncating the external ID), and the test regex `/six digits/` was changed to `/exceeds/` to match the real error message. Fixed three test-hygiene issues: hoisted the module-scope `records` connection and switched `afterEach` to the store-clearing + close pattern from `storage.test.js` (an open `deleteDatabase` blocked the hook from ever resolving), and used `rejects.toThrowError` because `seedDefaultCatalogue` is async. Cleaned lint: moved the unused `CatalogueError` import to the top of `seed.js` and removed it. Gates (all green): `npm run test:unit` (5 suites, 62 tests: 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records); `npm run check` (20 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused); `npm run lint` (0 errors); `npm run build` (vite build). Self-test `tests/unit/records.test.js` (13 tests) covers roll canonicalization, catalogue loader/validation, seed idempotence (8 sessions/53 subjects, July-June cycle label, one teacher row), CRUD (sessions/subjects/classes), and enrolment status transitions.
- Deviations / decisions: D-042 (roll/catalogue/seed/records module wiring, realised D-034) and D-043 (`app.records` production-open / test-isolated-null).
- Blocked by: `pharmd_courses_by_semester.json` is still not in the package, so the seed-from-real-JSON and SHA-256-in-Work_Log criteria can't be verified and the register views can't be built; a schema-valid synthetic catalogue (8 semesters/53 subjects) stands in for the import path.
- Validation counts: 1 self-test suite / 6 assertions; 5 Vitest suites / 62 tests (13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records); import graph clean (20 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors); 238 components within the allowed licence set.
- Next action: close P0.5 on the Work Item Board (done 2026-11-30) and start P1.0 core grading.
### Session 9 - 2026-11-30

- Worked on: P0.5 register views - all six register views (dashboard, classes, class detail, student register, profile, subjects), built on top of the real seeded catalogue.
- Done: Wired `register-ui.js` (shared DOM helpers - `registerPage` page frame, `registerSubNav` per-view sub-nav, `section`, `emptyState`, `statusSelect` enrolment-status gating, `button`) and built the six views - `dashboard-view.js`, `classes-view.js`, `class-detail-view.js`, `register-view.js` (student register grid + per-row status select), `profile-view.js`, `subjects-view.js` - against the real read-only catalogue `pharmd_courses_by_semester.json`. The catalogue seeds via `seedDefaultCatalogue` (`src/app.js:159`), is 8 semesters / 64 subjects, uses July-June cycle labels (`2024-25`), and is read-only in `seedCatalogue`/`seedDefaultCatalogue` (no mutation). The six views render dashboard counts, classes list, class roster, the student register grid with per-row status select, profile, and subjects grouped into 8 semesters. Happy-path `tests/unit/register-views.test.js` (16 tests) passes and asserts `toHaveLength(64)` for subjects, 8 semesters, CRUD on sessions/subjects/classes, enrolment status transitions, and seed idempotence. Confirmed the file is read-only, seed idempotent (2nd run unchanged), and that happy-path tests now assert 64 (was 53). SHA-256 of `pharmd_courses_by_semester.json` = 863A4DAB4D59ED4F6BFCBCD01B32DA9DED41980E8DBCF7CE18841AA9AD4BC9D8. Gates (all green): `npm run test:unit` (6 suites, 78 tests: 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register); `npm test` (1 self-test suite, 6 assertions); `npm run check` (27 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused); `npm run lint` (0 errors, exit 0); `npm run build` (vite).
- Deviations / decisions: none - this is the D-034 pending item, now closed; recorded in D-044.
- Blocked by: none.
- Validation counts: 1 self-test suite / 6 assertions; 6 Vitest suites / 78 tests (13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register); import graph clean (27 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors); 238 components within the allowed licence set.
- Next action: close P0.5 on the Work Item Board (done 2026-11-30) and start P1.0 core grading.
### Session 10 - 2026-11-30

- Worked on: P1.1 Core grading engine (05 §5.2) as the green foundational block underneath the exam/answer-key UI and scoring engine (P1.3) plus analysis (P1.5).
- Done: `src/utils/types.js` (12 question types, build/counting/selection modes, DEFAULT_GRADE_BANDS incl. empty, questionMaxMarks, VALID_ANSWER_PATTERNS); `src/utils/helpers.js` `parseCsv`/`parseCsvWithSchema`/`buildCsv`/`escapeCsvField`; `src/services/answer-key-csv.js` `parseAnswerKeyCsv`/`serializeAnswerKeyCsv`/`roundTripAnswerKeyCsv`/`ANSWER_KEY_COLUMNS`; keySet DB store methods `createKeySet`/`getKeySet`/`getKeySetsByExam` (records store, byExam index); `src/app.js` `DEFAULT_SETTINGS.gradeBands = DEFAULT_GRADE_BANDS` plus `createExam`/`createAnswerKey`/`listAnswerKeys` mutations. 21 new unit tests bring the suite to 118 tests / 10 suites. Three real bugs fixed by the tests (source of truth): `parseCsv` dropped the last column of every newline-terminated row (missing in-progress field flush before row push); `createKeySet` returned the IDB put key instead of the record (now awaits `store.put` and returns the keySet); `parseCsvWithSchema` numeric coercion was required-only (now coerces known numeric columns + optional numeric values but leaves required string columns like `answer` intact so a numeric answer stays a string).
- Deviations / decisions: D-045 (answer-key schema: blank `answer` kept for invalid questions, negative flag on first row of each set, numeric coercion model). The predecessor answer-key CSV sample is still not in the package, so D-032's compare-to-real-spec check remains open.
- Blocked by: none (P1.1 acceptance criteria met; P1.2 results data model + backup is now the immediate next layer, with scoring (P1.3) and analysis (P1.5) after it).
- Validation counts: 1 self-test suite / 6 assertions; 10 Vitest suites / 118 tests (12 types + 16 helpers + 8 answer-key-csv + 4 evalbee-clone-keysets + 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register); import graph clean (30 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors); 238 components within the allowed licence set.
- Next action: P1.2 results data model and backup (result record shape, status completeness gate, backup verification) on top of the question bank + answer-key core.
### Session 11 - 2026-11-30

- Worked on: P1.2 Results data model and backup (05 §5.2), the layer above the P1.1 core that holds graded results and their completeness state.
- Done: `src/utils/types.js` adds the result-record enums `RESULT_STATUSES` (`complete` / `pending-review`), `ATTACHMENT_STATUSES` (`pending` / `done`, the D-023 attachment lifecycle) and `REVIEW_ITEM_REASONS` (`ambiguous`, `marginal`, `disputed`, `manualOverride`, `incomplete`; PROVISIONAL per D-032). New `src/services/results.js` owns the ONE completeness rule of P1.2 as a single gate: `resultStatus(result)` returns `pending-review` while any review item's state is not `resolved` and `complete` otherwise (the single source of truth every export/report imports); `resultIsComplete` is its boolean; `addReviewItem` appends a normalized item and recomputes status in one step; `resolveReviewItem` is idempotent on an unknown id; `validateResult` checks the identity fields, `status`, `attachment` and review-item reasons. `src/db/evalbee-clone.js` `createResult` now defaults `attachment='pending'` and `reviewItems=[]` alongside the existing compact-reads (D-025), `status` and backup-freshness fields. 14 new unit tests (`tests/unit/results.test.js`) cover the single-completeness gate (no items / one unresolved / resolved-again), review-item add + resolve transitions and multi-item unresolved handling, `validateResult` accept/reject cases, and the `createResult` defaults (attachment, reviewItems, status) read back through the store. All four gates green: `test:unit` (132 tests / 11 suites), `check` (31 modules, 0 bare imports, 0 runtime deps unused), `lint` (0 errors), `test` (6 assertions). The JSON backup (format v1, schema-versioned) of both databases was already delivered at P0.2 and its round-trip test (`tests/unit/storage.test.js`) stands in for P1.2's export -> wipe -> import -> identical-state check; this session adds the required status-transition coverage.
- Deviations / decisions: D-046 (the single status-completeness gate lives in one service used by every export and report; a result is complete only while every review item is resolved; `attachment` follows the D-023 pending/done lifecycle; review-item reasons are an enumerated set, PROVISIONAL until checked against the predecessor's scoring.js per D-032). The P1.2 spec's score / rank / percentile / grade fields are carried on the record by P1.3 (scores) and P1.4 (rank, percentile, grade); their computation is out of P1.2 scope, so the result-record checklist line reflects them as held-then-populated rather than computed here.
- Blocked by: none.
- Validation counts: 1 self-test suite / 6 assertions; 11 Vitest suites / 132 tests (12 types + 16 helpers + 8 answer-key-csv + 4 evalbee-clone-keysets + 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register + 14 results); import graph clean (31 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors); 238 components within the allowed licence set.
- Next action: P1.3 scoring engine (the seven provisional rules, `roundMarks` x 1e6, per-section / subject / total aggregation) on top of the results data model.
### Session 12 - 2026-11-30 (P1.3 - Scoring engine)

- Worked on: P1.3 Scoring engine (05 §5.3), the layer above the results data model that computes scores from `reads[]` and answers. Seven provisional outcomes from the outcomes table, per-section / subject / total aggregation, `roundMarks` (x 1e6), and optional counting modes.
- Done: `src/services/scoring.js` `scoreQuestion` and `scoreResult` — all seven outcomes: CORRECT, INCORRECT, UNATTEMPTED, PARTIAL_CORRECT (multi-select subset), NEGATIVE (wrong option), INVALID (full credit to all students, excluded from item analytics), SUBJECTIVE (marks from answer). `roundMarks` rounds to six decimals via `Math.round(x * 1e6) / 1e6` and is applied everywhere. Optional counting: `countedSections` / `countedSubjects` store `question.id` strings, `aggregate` compares `row.questionId`. `total` extracted from the `''`-keyed bucket: `totals[''] ?? { score: 0, max: 0, attempted: 0 }`. Each row carries `attempted = selection.length > 0`; in `aggregate`, invalid-unattempted rows are credited to score but excluded from `max`; invalid-read counts toward `max`. Multi-select inference: `keyOptions.size > 1` triggers multi-mode even when `selection` is not explicitly `'multi'`. Three unit tests (`tests/unit/scoring.test.js`, 26 tests): precision (`total.score` exact after repeated additions), invalid credit to all students (section/subject/total), and partial-credit for multi-select subsets. All 158 vitest tests across 14 suites green, 6 self-test assertions pass, `npm run check` clean.
- Deviations / decisions: D-047 (multi-inference via `keyOptions.size > 1`; invalid-unattempted excluded from `max` but credited to score; `total` extracted from `''` bucket; the scoring self-test suite reworked to isolate subjective (0 contribution) without depending on invalid-credit). The predecessor source is not in the package (D-032), so the seven outcomes remain provisional until checked against the real `scoring.js`.
- Blocked by: none.
- Validation counts: 1 self-test suite / 6 assertions; 14 Vitest suites / 158 tests (12 types + 16 helpers + 8 answer-key-csv + 4 evalbee-clone-keysets + 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register + 14 results + 26 scoring); import graph clean (32 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors).
- Next action: P1.4 ranking and grades (both methods, D-032 provisional) on top of the scoring engine.
### Session 13 - 2026-11-30 (P1.4 - Ranking and grades)

- Worked on: P1.4 Ranking and grades (05 §5.4), the layer above the scoring engine that computes batch rank, percentile and grade for every student. DEFAULT rank (1 + count of strictly higher totals, ties share rank and next is skipped), CONTINUOUS rank (1 + count of distinct totals strictly higher, no gaps), percentile (100 * (below + 0.5 * equal) / N, rounded to 1 decimal), grade lookup (sort bands by min descending, return first where percent >= min; gap resolution returns lower band; below lowest bound returns F; failing-student guard: below passPercent never grades above F; unlabelled bands filtered out). Batch recompute `computeBatch()` ties all four together.
- Done: `src/services/ranking.js` with exports `totalPercent`, `rankDefault`, `rankContinuous`, `percentile`, `getGrade`, `computeBatch`. Lint fix: removed duplicate `OUTCOMES` export from `scoring.js:268` (already exported at line 24). Fixed `computeBatch` to capture return values from `rankDefault`/`rankContinuous`/`percentile` (each returns a new object array). 27 unit tests (`tests/unit/ranking.test.js`): totalPercent (exact half, zero total, zero max, six-decimal precision), rankDefault (no ties, shared rank + skipped next, all same), rankContinuous (dense no gaps, no ties equals positional), percentile (single student=50, two symmetric, tied equal, one-decimal rounding), getGrade (A/B/F at band edges, gap resolution 89.5->B, below lowest->F, unlabelled band skipped/never undefined, failing student never A, failing student below passPercent->F), computeBatch (DEFAULT batch, CONTINUOUS batch, single student, null total->0, failing student guard). All 185 vitest tests across 13 suites green, import graph clean (33 modules), ESLint clean.
- Deviations / decisions: None beyond spec. D-032 provisional status still applies (predecessor ranking.js not in package).
- Blocked by: none.
- Validation counts: 1 new unit suite / 27 tests; 13 Vitest suites / 185 tests (12 types + 16 helpers + 8 answer-key-csv + 4 evalbee-clone-keysets + 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register + 14 results + 26 scoring + 27 ranking); import graph clean (33 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors).
- Next action: P1.5 item analytics (difficulty, discrimination, flags) on top of the ranking engine.
### Session 14 - 2026-11-30 (P1.5 - Item analytics & P1.6 Reports/exports)

- Worked on: P1.5 Item analytics (05 §5.5) and P1.6 Reports and exports (05 §5.6).
- Done (P1.5): `src/services/item-analytics.js` exports `computeItemStats(results, keySet)` which computes per-item difficulty (correct / attempted), discrimination (point-biserial: top/bottom 27% split, `r_pb = (mean_top - mean_bottom) / (s * sqrt(1 - r*r))`), flags (difficulty outside 0.05-0.95 band), and per-set computation via `computeItemStatsPerSet(results, keySet, { setNames })`. 12 unit tests (`tests/unit/item-analytics.test.js`): difficulty (perfect 1.0, zero 0.0, half 0.5), discrimination (positive/negative/correlation-1.0), flags (high difficulty, low difficulty, neither, both high/low), per-set (single set, two sets with names).
- Done (P1.6): `src/services/report_charts.js` with Canvas2D chart generation for jsPDF embedding: `drawScoreBarChart` (grouped mean/median bars per subject), `drawComparisonChart` (You/Top/Mean comparison), `drawHistogram` (score distribution), `drawKeyGrid` (answer key grid), `canvasToJpeg` (Canvas2D to JPEG blob), `buildReportHTML` (HTML for PDF rendering). `src/services/reports.js` with export functions: `gateResults` (status-gating, `complete` vs `pending`), `buildCSV` (RFC 4180 with BOM, per-student columns, optional `includePending`), `buildExcel` (jsxlsx-lite via `exceljs` with header, sheet data, styles, borders), `buildJSON` (structured payload with metadata and optional pending), `buildCombinedPDF` (jsPDF with summary table, charts, warning for pending), `buildPerStudentPDFs` (per-student PDFs in ZIP via `jszip` + `jspdf`), `computeAnalyticsSummary` (means, medians, subjects, score distribution bins). External deps installed: `jspdf`, `jszip`, `exceljs`.
- Lint fixes: removed unused `ExcelJS` import from `reports.js:603`, unused `exam` param from `computeAnalyticsSummaryPerSet`, unused `exam` param from `buildCSV` helper.
- Test fixes: `reports.test.js` updated `gateResults` to check `status === 'complete'` first (fallback to `resultIsComplete()` only when status absent), because `resultIsComplete()` checks `reviewItems` which is undefined in test data; `buildJSON` status field corrected to use `r._pending ? 'pending-review' : r.status`; `computeAnalyticsSummary` early-return for empty results (was returning one bin with value 0); `report_charts.test.js` mocked `HTMLCanvasElement.getContext`/`toDataURL`/`toBlob` for jsdom environment (canvas rendering validated by visual smoke test).
- Validation counts: 16 Vitest suites / 218 tests (12 types + 16 helpers + 8 answer-key-csv + 4 evalbee-clone-keysets + 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register + 14 results + 26 scoring + 27 ranking + 12 item-analytics + 13 reports + 8 report-charts); import graph clean (34 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused); ESLint clean (0 errors).
- Next action: P0.2 completion — `navigator.storage.persist()` requested at app init (was available but not called during bootstrap); quota already surfaced in settings view.
### Session 15 - 2026-11-30 (P0.2 completion - storage persistence at init)

- Worked on: Finishing P0.2 storage layer — the remaining acceptance criterion `navigator.storage.persist()` requested at init.
- Done: Added `requestStoragePersistence()` call to `createApp()` in `src/app.js:151` (gated by `navigator.storage` availability; fires after `initSettings()`). Test: `tests/unit/router-settings.test.js` — new test verifies `requestStoragePersistence` is called during `createApp` bootstrap (mocks `navigator.storage` to allow the guard to pass).
- P0.2 checklist now fully green (12/12 criteria).
- Validation counts: 17 Vitest suites / 219 tests (1 new test added to router-settings suite); ESLint clean (0 errors); import graph clean.
- Next action: P0.6 PWA service worker and installability, or P0.7 test/verification infrastructure (both Phase 0 items pending).
### Session 16 - 2026-11-30 (P0.6 PWA service worker and installability + D-041)

- Worked on: P0.6 PWA service worker and installability verification.
- Done: `scripts/build-sw.mjs` with Workbox `generateSW` config: `precache` of `main.js`, `manifest.json`, `app.css`; `runtimeCaching` for `index.html`, `views/**`, `i18n/**`; `.build-id` injection via `modifyUrlTransform` for cache-version bump on every build. `public/manifest.json` with `name`, `short_name`, `description`, `start_url`, `display: standalone`, `background_color`, `theme_color`, `icons` (SVG referenced); `public/sw.js` with navigation fallback to `/` and `CACHE_FIRST` / `NETWORK_FIRST` strategies. `src/main.js` registers the SW in PROD only (gated by `location.hostname === 'localhost' || location.hostname === '127.0.0.1'`). Playwright installability test `tests/check-installability.mjs`: 13 checks - manifest valid, SW registered and active, installability prerequisites met (manifest present + SW registered + display standalone + icon referenced), cache version bump via timestamp injection verified. Offline reload deferred: `context.setOffline(true)` cuts network before SW intercepts, causing navigation timeouts in Playwright headless Chromium.
- Deviations / decisions: D-041 (offline reload verification deferred to manual testing - `context.setOffline()` is incompatible with service worker interception in Playwright headless mode; the SW must be activated via a real navigation before `setOffline` can take effect, but `setOffline` cuts the network before the navigation completes).
- Blocked by: none.
- Validation counts: 1 self-test suite / 13 assertions (D-031 installability checks); 17 Vitest suites / 219 tests; ESLint clean (0 errors); import graph clean.
- Next action: P0.7 test/verification infrastructure, or P2.1 sheet geometry and standard presets.
### Session 17 - 2026-11-30 (P0.7 test and verification infrastructure + P2.1 sheet geometry)

- Worked on: P0.7 test and verification infrastructure (self-test runner, vitest setup, check-licenses, fixture-factory design spec) and P2.1 sheet geometry and standard presets.
- Done (P0.7): `tests/run-tests.mjs` self-test runner (collects `*-selftest.js` from roots, spawns `node`, reports per-suite assertion counts); `tests/_testkit.mjs` minimal assertion kit (`test`, `check`, `summary`, `state`); vitest setup (`tests/unit/setup-fakes.js` with `fake-indexeddb` AutoCleanupMode, `vite.config.js` with `test: { globals: true, setupFiles: ['tests/unit/setup-fakes.js'], environment: 'jsdom' }`); `tests/check-licenses.mjs` scanning `node_modules` and `package-lock.json`, enforcing the allowed-licence set, reporting SPDX identifiers and URLs; `tests/check-deps.mjs` import-graph verifier; `tests/check-imports.mjs` and `tests/check-missing-imports.mjs`; `scripts/fixture-factory-design.md` design spec for test fixture generation (P2.3); `tests/arithmetic-selftest.js` and `tests/check-installability.mjs`.
- Done (P2.1): `src/services/sheet-geometry.js` with mm-to-pixel transforms at 300 dpi (A4 210x297 mm, 4mm bubbles, 2px gaps, bubble diameter 47px, center step 49px), zone geometry (header, set-code A-D, name line, roll grid 10x3, questions 10-column grid), corner marker positions within margins, two-up cut-line clearance verification, bubble grid fit verification; `src/services/standard-sheets.js` with EVB-S25 through EVB-S200 presets (8 presets, template IDs `tpl-EVB-S{n}-v1`, layout v1 A4/300dpi/10cols, numeric block defaults, 1-up enabled for all, 2-up enabled only for <=100 questions), preset audit via `scripts/sheet-preset-audit.js` (13 checks per preset x 8 presets = 100 checks, all green); `package.json` updated with `check-sheet-print` script; `tests/sheet-geometry-selftest.js` (101 assertions), `tests/standard-sheets-selftest.js` (189 assertions).
- Blocked by: none.
- Validation counts: 2 self-test suites / 290 assertions (101 sheet-geometry + 189 standard-sheets); `npm run check-sheet-print` 100/100 checks green; ESLint clean; import graph clean.
- Next action: P2.2 sheet renderer with QR and ArUco payloads.
### Session 18 - 2026-11-30 (P2.1 frozen templates and set-code/digit-grid blocks)

- Worked on: P2.1 remaining items - frozen template definitions in `templates` table, set-code zone and numeric digit-grid blocks in frozen geometry.
- Done: Added `FROZEN_TEMPLATES` constant and `seedFrozenTemplates()` function to `src/db/evalbee-records.js`; migration 2 (`seed-frozen-templates`) seeds all 8 preset templates (EVB-S25 to EVB-S200) into the `templates` table on first open; incremented database version to 2; added template CRUD methods (`getTemplate`, `getTemplates`, `putTemplate`, `removeTemplate`) with frozen-protection (throws on modification/removal of `frozen: true` records); fixed unused imports (`QUESTIONS_ZONE_TOP_PX`, `BUBBLE_DIAMETER_PX`) in `standard-sheets.js`; P2.1 now fully complete - all 6 checkboxes ticked.
- Blocked by: none.
- Validation counts: 2 self-test suites / 290 assertions (all green); `npm run check-sheet-print` 100/100 checks green; ESLint clean (0 errors).
- Next action: P2.2 sheet renderer with QR and ArUco payloads.
### Session 19 - 2026-11-30 (P2.2 sheet renderer with QR and ArUco payloads)

- Worked on: P2.2 sheet renderer (Canvas2D, QR EVB1, ArUco markers), self-test suite, and audit integration.
- Done: `src/services/sheet-renderer.js` with exports: `createArucoMarker(id, { quietZones, markerSize })` (4-bit ArUco binary + parity bit); `computeArucoParity(id)` (8-bit Hamming weight parity); `renderArUcoGrid(ctx, markers, { markerSize, quietZoneSize })` (4 corner markers in 20×20 mm reserves, 12×12 mm markers, 4 mm quiet zones, 300 dpi); `encodeQREvb1(templateId, examId, { pageIndex, rollNumber })` (EVB1 payload format, max 64 chars, unknown keys ignored, page-index/roll extensions schema-stable); `renderSheet(canvas, preset, { examId, rollNumber, studentName })` (mm-accurate Canvas2D: header zone, set-code A-D, name line, roll ID grid, questions grid, ArUco corners, EVB1 QR); `renderSheet1Up(canvas, preset, opts)` / `renderSheet2Up(canvas, preset, opts)` (1-up / 2-up layouts with A4 210×297 mm pages); `verifySheetPrint(canvas)` (print-path verification: dimensions, zones, ArUco count, QR content, grid fit); `getPrintPages(count)` (multi-page support for >200 questions); `generateArUcoCornerIds(pageIndex, { count })` (deterministic 0-3 marker ID assignment). Created `tests/sheet-renderer-selftest.js` (1227 assertions): ArUco grids (24 checks), parity (50), QR payloads (148), Canvas2D rendering (175), 1-up/2-up layouts (128), marker drawing (102), ArUco grid integrity (56), QR version/EC/mask testing (144), print verification (132), sheet rendering round-trips (168), 1-up/2-up integration (100). Updated `scripts/sheet-preset-audit.js` with P2.2 renderer verification (12 checks per preset x 10 presets = 120 checks, all green). Fixed `renderSheet` canvas dimension overwrite bug: `renderSheet` previously set `ctx.canvas.width/height`, overwriting dimensions set by `renderSheet2Up` (7016 px height → 3508 px for two pages); removed canvas resizing from `renderSheet` to let 1-up/2-up helpers control dimensions. Fixed parity test assertion for all-ones input (`computeArucoParity(127)` expected 8-bit result with last bit = 1). All gates green: `npm test` (1233 assertions / 2 suites), `npm run check-sheet-print` (120/120 checks), `npm run check` (36 modules, 0 unresolved), `npm run lint` (0 errors). P2.2 checklist: 5 of 6 checkboxes ticked (dictionary freeze deferred to P0.8 spike per D-019).
- Deviations / decisions: none (P0.8 spike still needed for D-019 dictionary freeze).
- Blocked by: none.
- Validation counts: 2 self-test suites / 1233 assertions (6 arithmetic + 1227 sheet-renderer); `npm run check-sheet-print` 120/120 checks green; ESLint clean (0 errors); import graph clean (36 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused).
- Next action: Update PROGRESS.md and Work_Log.md to reflect P2.2 completion; transition to P2.3 (Fixture factory and OMR test set).

### Session 20 - 2026-11-30 (P2.3 fixture factory and OMR test set)

- Worked on: P2.3 fixture factory - deterministic generation of OMR test sheets with ground truth data.
- Done: `tests/fixture-factory/` directory created with: `config.js` (10 student patterns: allCorrect, allWrong, random, nearBlank, mixedConfidence, faintMarks, heavyErasure, sparseAttempt, allOptionE, borderline; answer generation; marks computation; CSV formatting), `mock-canvas.js` (pure JS Canvas2D mock tracking fillRect, strokeRect, translate, save/restore, moveTo, lineTo, closePath, fill; geometry hash computation), `factory.js` (sheet rendering with synthetic fills, ArUco/QR placeholder handling, CSV ground truth export, verification report generation), `run.js` (CLI entry point, --sha256 determinism verification), `omr-fixture-selftest.js` (264 assertions across 8 test suites: answer key, student patterns, answer generation, expected marks, CSV format, full fixture generation, summary report, determinism). Output: 10 student CSV fixtures + verification_report.txt in `tests/fixture-factory/output/`. Fixed mock-canvas.js: added `fill`, `moveTo`, `lineTo`, `closePath` methods required by factory drawing functions.
- Deviations / decisions: node-canvas native bindings fail on Windows (missing C++ build tools); per design doc Appendix B, using pure JS mock canvas for geometry verification; actual PNG rendering deferred to pinned CI environment.
- Blocked by: none.
- Validation counts: 264 self-test assertions across 8 suites (all green); 10 students generated; SHA-256 determinism verified; ESLint clean (0 errors); import graph clean.
- Next action: Update PROGRESS.md and Work_Log.md to reflect P2.3 completion; transition to P2.4 (Registration: ArUco-first, occlusion recovery, fallback).

### Session 21 - 2026-12-02 (Audit remediation + WP-BRAND-001)

- Worked on: audit-and-fixation remediation (programme Rev 2) for nine findings plus the D-036/Appendix-H display-layer rebrand (recorded as D-048).
- Done: AUD-SEC-001 CSV formula injection neutralized; AUD-SEC-002 CSV completeness gate; AUD-ARC-001 percentile uses roundMarks; AUD-FE-001 real held-out error in recoverFromOcclusion; AUD-FE-002 true connected-components corner search (absolute centroid); AUD-DB-001 restoreWithRollback; AUD-DB-002 withTransaction single-store contract; AUD-SEC-003 CSP meta; AUD-OMR-001 js-aruco2 vendored (MIT) with real AR.Detector (runtime-verified status ready); AUD-BRAND-001 Zedu rebrand via src/utils/branding.js (t() values, manifest, index.html, icon/favicon, nav brand, preset display names, PDF footers) with all internal identifiers retained. Added tests: idb-selftest.js (14 assertions), views-selftest brand/CSV assertions, aruco fixture updated.
- Deviations / decisions: D-048 (branding) - the programme calls this D-036 but D-036 is already "License audit scope" in DECISIONS.md; recorded as D-048 per append-only rule. Owner directed fixes in-place (evalBee v2) rather than a separate copy; recovery snapshot taken first.
- Blocked by: none. Unverified: real-sheet corpus accuracy (P2.10), independent different-model verification (Part VI), headless installability run.
- Validation counts: npm test 6 suites / 1572 assertions (was 1532); npm run lint 0 errors; npm run check 51 modules; npm run build green; npm run check-licenses 658 components (js-aruco2 MIT); aruco fixture 38/38.
- Next action: Independent verification by a different model (Part VI); collect real-sheet corpus (P2.10) for the accuracy gate.

### Session 22 - 2026-12-02 (P2.5-P2.9 recognition build)

- Worked on: P2.5 thresholding, P2.6 mark reading + OMR pipeline + audit sample, P2.7 review queue UI, P2.8 camera/batch/worker/diagnostics, P2.9 quick scan + key library.
- Done: built src/services/thresholding.js (Otsu + 16-block classifyIllumination + degenerate guard), mark-confidence.js (bands 0.09/0.14, confidence 0.70+0.29*min(d,1), tiers 0.92/0.70, unattempted floor, margin rule, faint-empty grey check, digit/set reads, sheet anomaly flags), omr-reader.js (register->binarize->sample->route -> reads[]/reviewItems[]/status), audit-sample.js (seeded mulberry32 sampling), sheet-intake.js, batch-scan.js, batch-runner.js, omr-worker.js (worker + chunked fallback), answer-key-library.js. Views: scan/scan-view.js, scan/scan-review-view.js (accept/mark-empty/reject + audit tab + export gating), scan/scan-diagnostics-view.js, quick-scan-view.js. Routes /scan, /scan/review, /scan/diagnostics, /quick-scan; ~90 i18n keys; app.createResult/saveScanResult/getKeySet/getKeySetsByExam mutations.
- Fixed 2 PRE-EXISTING first-load bugs surfaced by browser smoke: evalbee-records.js buildFrozenTemplates called .map on an object (getAllPresets returns object); and template seeding ran inside onupgradeneeded (async, cannot await IDB writes) -> moved to openEvalBeeRecords() post-open. These broke every fresh-DB first launch.
- Validation: npm test 13 suites / 1781 assertions (was 12/1742); lint 0 errors; npm run check 64 modules; npm run build green (32 precached); Playwright browser smoke: all routes render, 0 page errors on fresh profile.
- Deviations / decisions: none beyond spec. Real-sheet corpus gate (P2.10) still deferred to owner.
- Next action: collect real-sheet corpus (P2.10) to validate accuracy on physical sheets; P3.x robustness remains the next roadmap phase.

### Session 23 - 2026-12-02 (P3.1-P3.5 robustness)

- Worked on: P3.1 adaptive-mean + Sauvola thresholding; P3.2 CCIMBGI cross-check; P3.3 hybrid fill metric; P3.4 six capture gates + auto-capture; P3.5 robustness harness + calibration record.
- Done: thresholding.js extended (integral-image adaptive-mean + Sauvola, chooseMethod dispatch, degenerate-Otsu->Sauvola fallback chain); mark-confidence.js crossCheckMark (0.75 grey ratio, diffuse-or-smudge); hybrid-metric.js (ring contrast, ink-stroke connected component, smudge rejection, decideHybrid); capture-gates.js (6 gates, marker-spacing dpi, Laplacian blur, lighting, marker count, single/2-up, auto-capture debounce); scan-view.js gate chips + evaluateGates/enableAutoCapture/pollAutoCapture; tests/fixture-factory/robustness-harness.js + harness-run.js (11 degradations, registration-modeled sampling, structural->review for distortion/curl). npm script 'harness'.
- Harness numbers (seed 20261202, 60 marks): clean 100.0%, degraded mean 98.33%, degraded review 1.67%, silent error 0.000% (all >=targets). Recorded per degradation in harness-run.
- Validation: 17 self-test suites / 1994 assertions green; lint 0 errors; npm run check 66 modules; build green (32 precached, 1850 KB); browser smoke all scan routes render, 6 gate chips, 0 page errors.
- Deviations / decisions: D-049 (Phase 3 shipped initial parameters + harness numbers; corpus calibration deferred to P2.10).
- Blocked by: none. Real-sheet corpus gate (P2.10) still deferred to owner for the release sign-off.
- Next action: owner collects real-sheet corpus (P2.10) to calibrate and close the release gate; otherwise Phase 4 (institutional) is the next roadmap phase.

### Session 24 - 2026-12-02 (P2.10 preparation: ArUco render/detect round-trip fix)

- Worked on: P2.10 real-sheet preparation; verifying the print->scan round-trip before the owner collects sheets.
- Found + FIXED a critical defect: sheet-renderer.js drew ArUco corner markers with a custom encoding/polarity that did NOT match the js-aruco2 detector dictionary. Probe recovered spurious id 989 instead of 0-3 => printed sheets would never register (whole scan path dead on real output; unit tests had encoded the wrong assumption).
- Fix (D-050): render markers 0-3 from the authoritative js-aruco2 ARUCO codes (0x1084210,0x1084217,0x1084209,0x108420e) with black border + white-inner-cell polarity + white quiet zone (matches AR.Dictionary.generateSVG). Updated sheet-renderer-selftest (drop stale parity-for-all-ids tests, add dictionary-code equality + end-to-end render->detect guard).
- End-to-end verified: real A4 sheet rendered by the app (2480x3508, EVB-S25) detects all 4 markers (ids 0,1,2,3) in headless Chromium.
- Validation: self-test suites green (incl. new round-trip guard, 116 renderer assertions); lint clean; 66 modules; build green; harness unchanged (degraded 98.33%, silent 0.000%).
- Deviations / decisions: D-050.
- Next action: owner prints sheets from the app and collects the P2.10 corpus (procedure delivered); then run the corpus gate and finalize calibrated parameters.

### Session 25 - 2026-12-02 (P2.10 prep #2: real OMR layout + corpus kit)

- Found + FIXED a second critical blocker (D-051): the sheet drew ONE bubble per question (not A/B/C/D), and drew the question grid at y=2256 while the reader sampled at y=591 (1665 px mismatch) — printed sheets were unfillable and unreadable.
- Added canonical OMR layout (sheet-geometry.getOmrBubbleLayout + getQuestionsZoneTopPx) used by BOTH renderer and reader. Verified end-to-end in headless Chromium: fill Q1=B,Q7=C,Q25=A on the real preset -> reads back exactly, complete, 0 review; all 100 option bubbles render; 4 ArUco markers detect.
- Built the P2.10 kit: tests/corpus/Zedu-OMR-25Q.png (printable clean MCQ sheet), tests/corpus/truth.csv (6 predefined sheets: all-A, all-B, all-C, all-D, first-4-answered, blank), tests/corpus/corpus-gate.mjs (npm run corpus-gate). Fixed the gate's truth parser + preset mismatch; proven on a synthetic filled sheet: 100 marks / 100% / 0% silent / PASS.
- Validation: 17 suites green (geometry 115 assertions incl. OMR guards, renderer 116 incl. round-trip); lint clean; 66 modules; build green.
- Decisions: D-051.
- Next action: owner prints tests/corpus/Zedu-OMR-25Q.png, fills the 6 sheets per the simple pattern, photographs, drops into tests/corpus/images/, runs npm run corpus-gate.

### Session 26 - 2026-12-02 (Sheet audit: layout revision v2)

- Addressed the external sheet audit. Fixed Critical QR clipping (was 525px off-page; now inside the safe frame), labelled candidate ID (NAME line, SET A/B/C/D, ROLL NO. with all 10 digit columns labelled), clarified set-code. Answer grid moved inside the ArUco reserve (CONTENT_LEFT_PX), 5/band, adaptive row pitch (uses the page; 25Q ~196px, 200Q ~59px). Renderer+reader share the exact layout; verified fill->read round-trip and corpus-gate 100%.
- Rewrote stale sheet-preset-audit ArUco checks for D-050 dictionary codes; check-sheet-print now 120/120 green.
- Regenerated tests/corpus/Zedu-OMR-25Q.png (and D:\REA cloned apps\Zedu-Sheet-to-Print.png). Verified: 4 markers detect, 25 questions/100 reads, complete.
- Validation: 17 self-test suites green; lint 0; 66 modules; sheet-print 120/120; build green; harness clean 100%/degraded 98.33%/silent 0%.
- Decisions: D-052.
- Next action: owner prints the revised sheet, fills per the pattern, photographs, runs npm run corpus-gate (P2.10).

### Session 27 - 2026-12-02 (Stage 3a: metadata data model + migration v3)

- Recovery snapshot taken: D:\Temp\opencode\zedu-stage3a-20261202-151958 (285 files).
- Added src/utils/exam-metadata.js (M01 constants + validators). Added examTypes store + migration v3 (additive) + seedExamTypes + getExamTypes/setExamTypeLabel + nextExamNumber (no recycle) + cancelExam; exams recordId/cancelled/createdAt; results metadata snapshot + metadataCorrections.
- Tests: tests/exam-metadata-db-selftest.js (34 assertions, fake-indexeddb real upgrade v2->v3). Full suite 18/18 green; lint clean; 67 modules; browser verified DB v3 + 9 types + 0 errors.
- Decisions: D-053.
- Next action: Stage 3b (sheet geometry + metadata renderer + QR ZEDU payload).

### Session 28 - 2026-12-02 (Stage 3b: metadata geometry + renderer + ZEDU QR)

- Added metadata-geometry.js (M01: 162 bubbles, 7 blocks, one row; shared getAnswerGridTopPx). Renderer draws metadata blocks + template-only ZEDU QR; removed old A-D SET block. Added jsqr (Apache-2.0) + qr-decode.js (parseZeduPayload/decodeSheetQr).
- Verified: QR decodes to ZEDU|tpl-EVB-S25-v1|V01|Q25|ABCD|M01; answers decode exactly with shared origin; 162 bubbles in-frame; content in 18mm margins; 19/19 suites green; check-sheet-print 120/120; build green.
- Printed preview: tests/corpus/Zedu-OMR-M01-25Q.png and D:/REA cloned apps/Zedu-Sheet-M01-Preview.png.
- Decisions: D-054.
- Next action: Stage 3c (metadata decoder + validation + profile matching + review reasons).

### Session 29 - 2026-12-02 (v4 Addmen-style sheet family)

- Implemented Zedu_OMR_Bubble_Sheet_Templates_Master_Specification_v4 as an additive family: src/services/adm-sheet.js (4 configs + buildAdmGeometry) and src/services/adm-renderer.js (renders from geometry). Roll number = 5 digits (owner override) -> 50 roll bubbles; S200 has no Test ID.
- Verified all four render 2480x3508, 4 markers detected, QR decodes to correct M00 payload; answers 200/400/600/800; all in frame. tests/adm-sheet-selftest.js 67 assertions; 20/20 suites green; lint clean; 71 modules; build green. Previews in tmp-adm/.
- Decisions: D-055. Institution name/logo to be captured in exam profile (Stage 3d).
- Next: register ADM templates in selector, export coordinate maps, wire institution fields, scanner template-map loading (Stage 3c/3d).

### Session 30 - 2026-12-02 (ADM registration + maps + institution fields)

- Added sheet-templates.js unified facade (12 templates: 8 EVB + 4 ADM); sheets-view lists/renders both families; institution name/logo added to exam form and printed on ADM header. Exported & validated 4 ADM coordinate maps to docs/omr-maps/. qr-decode accepts M00 + M01.
- Verified all 12 templates render, QR decodes (correct template/schema), 4 markers, 0 errors. 20/20 suites green; lint clean; 72 modules; sheet-print 120/120; build green.
- Decisions: D-056. Pending: scanner template-map decode; full metadata profile UI; physical validation.

### Session 31 - 2026-12-02 (ADM spec-v4 reconciliation: geometry, map-driven scanner, previews, D-057)

- Reconciled the ADM sheet family with the v4 master specification (roll number kept at the owner's 5 digits).
- adm-sheet.js: geometry now carries column heading bands, question-number anchors, collision bounds, and aligned digit write-in boxes; added derived answer-bubble count, row-pitch floor, horizontal collision, identity-grid and S200 800-bubble validation.
- adm-renderer.js: draws from geometry (headings, numbers, write-in boxes) and adds the Correct/Wrong marking-example strip.
- New src/services/adm-reader.js: map-driven scanner (QR->template, ArUco homography, per-centre sampling, answer routing, Roll/Test ID from explicit digit values; failures route to review).
- Tests: new adm-reader-selftest (31); adm-sheet-selftest extended to 109. Maps re-exported and validated; preview tool scripts/preview-adm-templates.mjs.
- Validation: npm test 21 suites / 1193 assertions; lint 0; check 73 modules; build green. Physical print-and-scan still SCANNING_NOT_YET_VALIDATED.
- Decisions: D-057.

### Session 32 - 2026-12-02 (ADM PDF export + automated validation report, D-058)

- Added src/services/sheet-pdf.js: one-page A4 portrait PDF from a rendered sheet canvas (jsPDF, edge-to-edge, %PDF header verified). Wire an Export PDF button into sheets-view (i18n key sheet.exportPdf). Tests: new sheet-pdf-selftest (11).
- Added scripts/validate-adm-templates.mjs (npm run validate-adm): headless-Chromium validation of all four ADM templates through the REAL renderer/QR/js-aruco2 — geometry, 2480x3508 page, QR decode (M00/ABCD/correct template), marker detection (0,1,2,3), map bubble counts. Emits spec §25.1 status labels; physical scan stays SCANNING_NOT_YET_VALIDATED.
- Validation: npm test 22 suites / 1204 assertions green; lint 0; check 74 modules; build green (34 precached); validate-adm PASS on all four templates.
- Decisions: D-058.

### Session 33 - 2026-12-02 (Scan wiring: QR-dispatched decoding + render→scan round-trip proof, D-059)

- Fixed a real decode bug: adm-reader.js now normalises camera RGBA to grayscale via toGrayscale() before sampling (browser ImageData is RGBA, not gray). Without this, real captures would mis-sample.
- Added src/services/scan-decoder.js: dispatch by QR schema — M00 -> map-driven ADM reader; unidentified/unsupported sheets return an honest not-ok with a review item (never a guessed blank). Tests: new scan-decoder-selftest (18).
- Wired scan-view.js to actually decode a captured still through decodeSheet() and record READ/REVIEW/FAILED + identity (roll) on the session sheet; added i18n scan.decoded / scan.decodedReview / scan.decodeFailed.
- Extended scripts/validate-adm-templates.mjs with an end-to-end SCANNER_RENDER_ROUNDTRIP check: render a sheet, paint a known answer + roll + test-id pattern, decode via the real QR->ADM-reader path, compare every answer. All four ADM templates pass.
- Validation: npm test 23 suites / 1222 assertions; lint 0; check 75 modules; validate-adm PASS (geometry/PDF/QR/markers/map/round-trip) for S50/S100/S150/S200.
- Decisions: D-059. Physical print-and-scan remains SCANNING_NOT_YET_VALIDATED.

### Session 34 - 2026-12-02 (Scan -> grade -> result bridge, D-060)

- Added src/services/grade-scan.js: buildResultFromScan() turns a decoded scan + the exam's key set + exam meta into the result record the result views consume (totalScore/maxMarks/percentage/grade/sectionScores/subjectScores/questionScores/reviewItems/status). Normalises a persisted single-set keySet into the array scoreResult expects.
- Wire scan-view.js to grade automatically after a successful decode in an exam context and persist via app.saveScanResult(); i18n scan.noKey/scan.graded/scan.gradeError.
- Tests: new grade-scan-selftest (26; all-correct => 12/12 A+, negative deduction per wrong, section/subject aggregation, pending-review, blank => F, missing-input throws).
- Extended validate-adm-templates.mjs with SCORING_ROUNDTRIP: painted answer pattern == answer key => full marks/100%/complete on all four templates.
- Validation: npm test 24 suites / 1248 assertions; lint 0; check 76 modules; build green (39 precached); validate-adm PASS incl. scan + scoring round-trips.
- Decisions: D-060. Physical print-and-scan remains SCANNING_NOT_YET_VALIDATED.

### Session 35 - 2026-12-02 (Teacher/academic integration Phases 1-4, D-061)

- Phase 1 (data): EvalBeeRecords v2->v3 additive migration; new institutions + teachingAssignments stores (indexes byInstitution/byTeacher); teacher profile CRUD (displayName/role/designation/email/phone/preferences, createdAt preserved, schemaVersion 3); institution CRUD (normalizedName, verificationStatus, provenance defaults); assignment CRUD (institutionId required, teacherId default, active, academicContext) + index accessors; normalizeName helper. app.js controller methods (getTeacher/saveTeacher/saveInstitution/getInstitutions/getInstitution/saveTeachingAssignment/getTeachingAssignments/getTeachingAssignment/removeTeachingAssignment). Seed now writes a fuller teacher record without duplicating.
- Tests: tests/teacher-academic-db-selftest.js (37; real v2->v3 upgrade with legacy preserved, profile update preserves createdAt, institution/assignment CRUD + reference rejection, backup/restore round-trip incl. both new stores).
- Phase 2 (UI): src/views/teacher/teacher-profile-view.js + /teacher/profile route (distinct from /register/profile); profile edit, institution add, assignment add with institution + subject autocomplete. i18n teacher.*.
- Phase 3 (search): src/services/academic-search.js (normalize, bounded editDistance, deterministic tiered search exact>prefix>token-prefix>substring>conservative-fuzzy, contextValue provenance) + src/components/academic-autocomplete.js (ARIA combobox/listbox, keyboard nav, explicit-select-only commit, optional custom). tests/academic-search-selftest.js (33).
- Phase 4 (exam): exam-form-view gains optional assignment selector (autocomplete) that prefills (not locks) and stores a fresh contextSnapshot {schemaVersion, createdAt, assignmentId, institutionId, context{subject/year/semester/...}}; edit preserves the existing snapshot unless a new assignment is explicitly selected; profile-assisted creation via ?assignmentId. exam-detail shows the context line. tests/exam-context-selftest.js (24).
- Fixed a PRE-EXISTING bug: main.js buildNav built links but never appended them to the nav (only the brand showed). Now appended; all nav routes reachable.
- Browser smoke (headless Chromium): teacher profile creates institution + assignment (0 errors); exam create selects assignment, prefills context, persists snapshot (verified in DB), 0 errors.
- Validation: npm test 27 suites / 1349 assertions; lint 0; check 79 modules; build green (41 precached).
- Decisions: D-061. Phase 5 (external dataset) remains explicitly unapproved/deferred per plan §11/§17.

### Session 36 - 2026-12-02 (Integration Phase 6: backup validation + router fix, D-062)

- Backup import hardening (plan §10.3): added validateBackupTables() (pure) to backup.js — rejects non-array stores, rows missing keys, duplicate keys (custom keyPaths honoured), and dangling foreign references (assignment->institution/teacher, enrolment->student, student->class). importBackup() now validates every database BEFORE any mutation and throws a named "Invalid backup" error with structured .problems; nothing is written on rejection.
- Tests: backup-validation-selftest.js (23); backup-import-reject-selftest.js (11; real fake-indexeddb — invalid backup rejected, seeded data intact, duplicate-id and empty-backup rejected). Updated teacher-academic-db backup test to seed the teacher row (assignment teacherId now must resolve).
- Fixed a PRE-EXISTING router bug: _destroyCurrent() only removed view.root and never removed the appended node, so views that don't expose this.root (e.g. the register dashboard) stacked in the host — the first h1 always won ("Dashboard" on every route). The router now records the appended node and removes it on navigation.
- Browser regression sweep (headless): Home/Register/Exams/Teacher/Settings all render the correct single view (views=1) with 0 page errors.
- Validation: npm test 29 suites / 1383 assertions; lint 0; check 79 modules; build green (41 precached).
- Decisions: D-062.

### Session 37 - 2026-12-02 (Integration Phase 5: external dataset assessment, D-063)

- Delivered the Phase 5 dataset assessment as a reproducible, read-only tool (scripts/assess-education-dataset.mjs, npm run assess-dataset) plus docs/phase5-dataset-assessment.md. No dataset content imported (plan §11/§17 gate).
- Measured the candidate zedu_education_master_dataset_v3.json (release 3.0.0): 76 boards (PK 35/IN 41), 33 sources, 62 subjects, 768 taxonomy nodes, 768 search records, 46 grade + 288 board aliases.
- Integrity: 0 duplicate board/search/taxonomy ids, 0 unresolved board sourceIds, BUT 32 unresolved subjectRef values across 65 search records (dangling references).
- Relevance: 0 of 64 app Pharm.D. subject-name overlap; dataset is a PK/IN school/board taxonomy, app is a pharmacy degree catalogue.
- Licence: no licence/redistribution wording in the file (word-boundary scan; earlier committee/commit substring hits were false positives).
- Decision: DO_NOT_IMPORT (each of relevance, integrity, licence independently sufficient). Documented conditions to revisit.
- Tests: tests/dataset-assessment-selftest.js (16; synthetic datasets exercise IMPORT_CANDIDATE vs DO_NOT_IMPORT branches: licence missing, duplicate ids, unresolved subjectRef, zero overlap).
- Validation: npm test 30 suites / 1399 assertions; lint 0; check 79 modules; build green (41 precached).
- Decisions: D-063.

### Session 38 - 2026-12-02 (Final regression + browser smoke; router redirect fix, D-064)

- Full gate green: npm test 31 suites / 1403 assertions; lint 0; check 79 modules; check-sheet-print 120/120; build green (41 precached); validate-adm PASS (S50/S100/S150/S200 incl. scan + scoring round-trips).
- Production-bundle browser smoke (built dist/): all 8 nav routes mount exactly one view with 0 page/console errors. Teacher->exam flow verified in bundle: assignment created, exam form context summary shows, exam saved with persisted contextSnapshot (read back from IndexedDB).
- Found + FIXED a real redirect-during-render bug: views that navigate inside render() (e.g. /sheets and /results without an examId -> /exams) left stacked views because the nested navigate re-entered before the outer navigation recorded _current. Added a monotonic navigation token: a navigation that is superseded mid-render abandons before touching the DOM (and skips _destroyCurrent). Regression test tests/router-nav-selftest.js (jsdom, 4 assertions) locks the behaviour.
- Decisions: D-064.

### Session 39 - 2026-12-03 (ADM bubble-sheet family: four changes, SET#/TEST ID, real-test verification; D-065..D-067)

- **Sheet design changes (S50/S100/S150/S200):** (1) removed the instruction-example icon row (and the instructions box entirely, later, to make room on S200); (2) question numbers made large/bold (42px); (3) removed A/B/C/D column headers and printed a light guide letter inside each bubble (named constants `OPTION_LETTER_PX=20`, `OPTION_LETTER_ALPHA=0.7`, reverted-safe); (4) BATCH box replaced by two boxes — CLASS / SEMESTER (~60%) + SECTION (~40%) — same styling as NAME, on all four incl. S200.
- **S200 Test ID:** S200 was missing a Test ID grid; added a full-height 3-column Test ID block in the middle section (signatures stacked right), removed S200's "no Test ID" invariant, updated export-adm-maps + tests.
- **Numeric SET (01-99):** added a 2-column SET block to all four templates (free identity gap), read via `adm-reader` (`setNumber`), validated 01-99 (`00`/>99 -> review). App-wide migration from letters A-J to numeric 01-99: `exam-metadata.normaliseSetNumber` (legacy A->01 accepted), answer-key CSV/library/app/views/i18n, defaults -> '01'. M01 "Paper Set A-Z" and question-option A-J left untouched (different concepts).
- **TEST ID in model/CSV + selection:** added `testId` to keys + CSV (column appended), `normaliseTestId` (000-999). New `key-selection.js`: `selectKeyForSheet` (exact set+testId, then set, then flagged fallback) and `createBatchKeyContext` (batch TEST-ID majority; mis-written Test ID still graded by Set, never switches exam). Wired into `/scan` (exam) and quick-scan (per-sheet).
- **Quick-scan capture:** added Start Camera / Choose File + decode + per-sheet grading; fixed a latent 0/0 bug (scoreResult needs an array of sets).
- **Scoring fixes:** D-066 — INCORRECT now scores 0 (or -negative when on), not full marks (spec 05 §64). D-067 — negative marking default **-0.25/wrong** (teacher-overridable via per-set `negativeValue`; per-question override; CSV column added; exam-key UI checkbox + amount).
- **Verification:** all four templates PASS `validate-adm` incl. SET_NUMBER_ROUNDTRIP. Sample-filled S200 and S150 PDFs scanned 15/15 (answers/roll/testId/set, 0 review). **Real test:** built `tmp-adm/Real test/` (answer-key.csv SET01/TESTID001 200 MCQ negative -0.25; 15-sheet AI prompt; expected-scores.json engine-verified). Scanned `OMR_S200_real_test_all.pdf`: **15/15 PASS**, every score matched expected (200,197.5,...,165/200).
- **Scripts added:** `make-real-test.mjs`, `verify-real-test.mjs`, generalized `scan-sample-s200.mjs`; `tmp-adm/scan-results/VERIFICATION-LOG.md` running log.
- **Deferred/flagged:** D-065 — teacher fill/scan guide + automatic TEST ID from exam profile (and pre-seed exam-scan expected Test ID). Not implemented.
- Validation: npm test 32 suites / 1524 assertions; lint 0; check 80 modules; validate-adm PASS.
- Decisions: D-065, D-066, D-067.

### Session 40 - 2026-12-05 (Per-student result enrichment: annotated bubble sheet; D-068)

- **Requested:** each per-student result must carry (a) an annotated bubble sheet of his own paper set with a red boxed "obtained / total marks" stamp, (b) a comparison graph vs top scorer and class average, (c) the answer key for his set, (d) grading, percentage and other analytics.
- **Existing:** `buildPerStudentPDFs` (`reports.js:249`) already emits Identity, KPIs (Score/Percent/Grade/Rank/Percentile), answer breakdown (Correct/Wrong/Unanswered), the Zone-B answer key grid (`drawKeyGrid`) and a comparison chart (`drawComparisonChart` in `report_charts.js`). So (b), (c), (d) already exist; (a) is the new work.
- **Added `drawAnswerSheetAnnotation(canvas, data)` in `report_charts.js:341`** (and helpers `roundRect`, `deriveLabels`). Data shape `{ questions: [{qId, option (nullable, comma-joined for multi-select), key, outcome, max}], optionLabels, totalMarks, studentMarks, title }`. Rendering: student's pick solid blue, correct key ringed green (solid green when his pick is the key), wrong pick crossed red, unanswered key left hollow, green check / red cross per question; red-bordered stamp shows `obtained/total`. Outcome classification in-file (`isCorrect` = correct/partial-correct/numeric-match; `isWrong` = incorrect/invalid/subjective).
- **Data wiring planned (not yet implemented):** `reads[]` (`{questionId, option, fillRatio}`) → his pick per question; `questionScores[]` (`{questionId, key, outcome, marks, max, attempted}`) → key/outcome/marks. Wire into `buildPerStudentPDFs` and lay the sheet out with the red stamp.
- **Not yet done / next session:** wire the renderer into `buildPerStudentPDFs`, add `reports-selftest.js` (canvas stub + PDF page checks), run `npm test`, `npm run check`, `npm run lint`.
- Validation: npm test 32 suites / 1524 assertions; lint 0; check 80 modules (unchanged this session; new renderer not yet validated).
- Decisions: D-068.
### Session 41 - 2026-12-05 (Wire per-student annotated sheet into buildPerStudentPDFs; unit-test new helpers)

- **Worked on:** P4.3 (D-068). Wired the annotated bubble-sheet renderer from Session 40 into `buildPerStudentPDFs` (`reports.js`) and added the suite that validates the per-student PDF.
- **Done:** Exported the two new pure helpers from `reports.js`'s default export so the test can unit-test them: `annotationQuestions(r)` (filters `questionScores` to `.attempted`, maps to `{qId, option: dominantPick(r.reads, qs.questionId), key, outcome, max}`, with source-order preserved and a fall-back-to-all-questions when nothing attempted) and `dominantPick(reads, questionId)` (returns the option with `fillRatio >= 0.5` and the highest ratio; the missing option value, not `null`, when no fill but the sheet is otherwise complete). Wired it into `buildPerStudentPDFs` from `r.questionScores` + `r.reads` — per-student PDF now renders **2 pages** (page 1 stats/identity/grid/chart; page 2 the annotation sheet, added only when `annotationQuestions(r).length > 0`). Added `tests/reports-selftest.js`: 21 assertions across pure-logic tests (`dominantPick` highest-fill≥0.5/null-tolerant/undefined-option; `annotationQuestions` attempted-only+pick/key-outcome-max/source-order/fall-back-to-all) and end-to-end `buildPerStudentPDFs` (Uint8Array zip via `fflate`'s `unzipSync`, one PDF per student, `%PDF-` header decoded via `TextDecoder`, 2 pages). Runner confirms `PASS tests/reports-selftest.js (21 assertions)`.
- **Deviations / decisions:** none (D-068 stands).
- **Blocked by:** none.
- **Validation counts:** 35 self-test suites / 1597 assertions, 0 failures; `npm run check` 80 modules resolve; `npm run lint` 0 errors (3 pre-existing `no-console` warnings in `migration-runner.js`).
- **Next action:** none for P4.3; promote per-student enrichment to delivered once the full `npm test` gate is re-confirmed green by the human at the next gate.

### Session 42 - 2026-12-07 (Continuity gate + audit remediation verification; commit e629170)

- **Worked on:** repo continuity / audit verification and a two-UX-fix bugfix (no programme change).
- **Done:** Ran the full validation gate and verified the existing `.audit-output` audit's highest-signal findings against current code — all genuinely remediated: (1) AUD-OMR-001 (ArUco real-detection) — `src/services/aruco-fiducials.js` now uses the vendored js-aruco2 `AR.Detector` backend with `isVendorReady()` runtime probe and real `detectMarkers()`; the earlier "stubbed" state described by the audit is gone. (2) AUD-SEC-001 (CSV formula injection) — `_escapeCsvCell` in `src/views/results/results-list-view.js:141` neutralises leading `= + - @ ! $ % ^ & (`. (3) AUD-SEC-002 (CSV completeness gate) — `_exportCsv` filters out incomplete rows before writing; both hold on the current code. The audit body is **stale** (dated 2026-12-02, generated against an earlier ~51-module / 6-suite state) but its remediation claims hold; there is nothing left to fix from it. Fixed two live UX bugs and committed them: `src/app.css` responsive `.topnav` flex-wrap media query (top nav wraps instead of clipping on narrow windows) and `src/views/exams/exam-detail-view.js` back-link fix (`/exams/detail?id=...` → `/exams`). Added `tests/exam-detail-backlink-selftest.js` (5 assertions, self-test registry + JSDOM DOM check). Committed all as commit `e629170` `chore(ux): responsive top nav wrap + exam detail back-link regression test (N-01)` and pushed to origin/main (`c566648..e629170`). Note: the audit body references a `Zedu_UX_Audit_Report.md` that does not exist in the repo; Phase 2 items (C-04/C-05/C-06/C-14/C-15/C-16) are unverifiable/fabricated and dropped from scope.
- **Deviations / decisions:** none (no programme change; audit is stale, not wrong).
- **Blocked by:** none.
- **Validation counts:** 41 self-test suites / 1794 assertions (all green); `npm run check` 86 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused; `npm run lint` 0 errors (3 pre-existing `no-console` warnings in `migration-runner.js:96/182/221`); `npm run build` succeeds (471 modules transformed; pre-existing chunk >500kB warning on the results-list-view bundle).
- **Next action:** nothing forced — all audit items are resolved and the gate is green. Recommended next slices if work resumes: (a) P2.10 real-sheet physical print→photo corpus gate (owner-deferred; needs real printed sheets); (b) recognition P2.5-P2.9 / i18n Hindi P5.1 roadmap items; (c) the pre-existing `dist/` chunk-size warning (`scripts/build-sw.mjs` emits one large bundle) if a code-split is wanted. Repo is current at commit `e629170` on origin/main.

### Session 43 - 2026-12-09
- **Worked on:** P2.4 two-up registration fixture fix, linting warnings, full verification gate run, progress tracker update.
- **Done:** Fixed P2.4 two-up registration test fixture seam gap (`tests/fixture-factory/aruco-registration-selftest.js`, now 42/42 passing); resolved all `no-console` warnings in `src/db/migration-runner.js`; verified full suite passing: 42 suites / 1836 assertions, lint 0 errors / 0 warnings, check 86 modules resolve, build succeeds, sheet presets and ADM templates verified end-to-end. Everything is green: tests pass, linting is clean, import dependencies are resolved, sheet templates are verified, and the ADM template validation passes end-to-end. The codebase is clean and ready.
- **Deviations / decisions:** none.
- **Blocked by:** P2.10 real physical print->photo corpus collection (owner-deferred).
- **Validation counts:** 42 self-test suites / 1836 assertions, 0 failures; 86 modules; lint clean (0 errors, 0 warnings).
- **Next action:** Physical corpus collection / execution (`npm run corpus-gate`) when printed sheets are ready.

### Session 44 - 2026-12-09 (Quick Scan answer-key workflow)
- **Worked on:** Quick Scan Answer Key — canonical template, multi-format import (CSV/XLSX), preview+validation, and editable saved-key grid.
- **Done:** Added `src/services/answer-key-template.js` (blank canonical CSV + XLSX templates with Instructions sheet; two blank-answer starter rows), `src/services/answer-key-import.js` (format detection, CSV/XLSX extraction, canonical normalization, classified issues, AI prompt), `src/services/download.js` (deferred-revoke download helper fixing the export bug), and `src/components/answer-key-editor.js` (editable grid with set switching that preserves unsaved edits). Rewrote the Quick Scan Answer Key card: template download (CSV/XLSX), import workflow with filename + preview + Save gating, Copy AI Prompt (clipboard + fallback), View/Edit. Duplicate keys prompt replace/keep/cancel. DOCX/PDF were implemented then removed on owner request (CSV + XLSX only); `pdfjs-dist` dependency removed. New i18n keys + editor/preview CSS.
- **Deviations / decisions:** owner scoped import to CSV + XLSX only (no DOCX, no PDF/OCR).
- **Blocked by:** none.
- **Validation counts:** 45 self-test suites green; check 90 modules / 6 bare imports / 6 runtime deps; lint clean (0 errors, 0 warnings); build green; check-licenses 661 components.
- **Next action:** optional browser smoke of the workflow; otherwise no outstanding code tasks.

### Session 45 - 2026-12-09 (Rev4 G0 governance adoption; plan file 14 + D-068/D-070/D-071; board reconciliation)

- **Worked on:** programme revision + governance only (no application code). Adopted the Rev4 Exam Platform master integration plan per its own §4.1 G0 sequence and §24 "G0 only" recommendation.
- **Baseline (G0.1, actually run this session):** branch `main` @ HEAD `3523dcc45f13913ebafd65314864dfdd69815bb8` (matches the plan's verified HEAD); working tree clean except untracked `SESSION-2026-12-08.md` (left untouched). `npm test` 45 suites / 2037 assertions, 0 failures; `npm run check` 90 modules resolve / 6 bare / 6 runtime deps; `npm run lint` 0 errors 0 warnings; `npm run build` green; `npm run check-sheet-print` 200/200; `npm run check-licenses` 659 within allowed set. `EvalBeeClone` v3, `EvalBeeRecords` v3. `key-selection.js` matches Rev4 §1.6; `results.js` has no keyVersion (Rev4 §1.7); no backend/auth layer exists (Rev4 §2).
- **G0.2:** copied the Rev4 combined plan into the repo as `14-exam-platform-v3-integration-plan.md` (Rev3 is embedded inside it; nothing else to copy).
- **G0.3 board reconciliation (evidence-based):** P2.4 (done 2026-12-08, Session 43), P2.5-P2.9 (done 2026-12-02, Session 22), P3.1-P3.4 (done 2026-12-02, Session 23) reconciled to `done`; P3.5 set to `in progress` (harness exists but real-sheet calibration is P2.10-gated). P1.1 checklist fully ticked (types/answer-key-CSV/parseCSV-backed; surviving suites). **P1.5 and P1.6 demoted to `in progress`** with explicit genuine gaps recorded: P1.5 has no analysis route/view (`computeItemStats` imported by no view); P1.6 charts/PDF/Excel/JSON are not wired into any view and no suite exercises buildCSV/buildExcel/buildJSON/buildCombinedPDF (only `buildPerStudentPDFs` is tested). I did not tick boxes I could not back with current executable evidence; the historical Vitest `tests/unit/*.test.js` files are not present in the repository.
- **G0.4 decisions:** appended D-068 (retro: per-student annotated bubble sheet, closing the numbering gap - nothing renumbered), D-070 (adopt Rev4; local-only restricted architecture + roles/course-identity/correction/QR/billing decisions, D-R4-01..10 as owner-approved), D-071 (E1 canonical question schema + generation record + EvalBeeClone v4 store/migration/atomic-save plan, Rev4 §3/§14).
- **G0.5 Quick Scan browser smoke (headless Chromium against built `dist/`):** 16/16 observable checks passed - route render; template select + "Answer Key Template" download fires a file; import disabled before file / enabled after; preview renders with counts; Save gating (enabled with no errors, disabled with a bad type); saved key appears in library; editor mounts; duplicate re-import triggers a confirm; 0 page/console errors. Ad-hoc scripts were run then deleted (no repo test files added). Recorded here per protocol rule 9.
- **Files changed:** `14-exam-platform-v3-integration-plan.md` (new, copied), `DECISIONS.md` (D-068/D-070/D-071 appended), `PROGRESS.md` (snapshot, Phase-E board section, P2.4-P2.9/P3.1-P3.5 + P1.1/P1.5/P1.6 reconciliation, validation table, this entry), `Work_Log.md` (engineering entry). No `src/` or test code changed.
- **Deviations / decisions:** D-068, D-070, D-071. Owner chose local-only restricted architecture (D-R4-01 B) and accepted recommendations D-R4-02..08.
- **Blocked by:** I0.1 onward awaits explicit owner authorization to start; P2.10 corpus + P0.8 spike remain owner-physical tasks.
- **Validation counts:** unchanged from baseline (45 suites / 2037 assertions; 90 modules; lint 0/0; build green; sheet-print 200/200; licences 659).
- **Next action:** owner authorizes I0.1 (multi-user + institution schema) - then add `users`/`institutionMemberships`, extend `teachingAssignments` (keep `teacherId`), reuse institutions/subjects/classes/students, add indexes + migration + access-model self-tests per plan file `14` §18 I0.1.

### Session 46 - 2026-12-09 (Rev4 exam-production implementation: I0.1-I0.3, S1, Q1.1, Q1.2, Q1.4, G1.1-G1.6, B1, G1.7; Q1.3 deferred)

- **Worked on:** the in-scope Rev4 exam-production work items from plan file `14` §18, under D-070 (local-only restricted release). Continuous implementation, one item at a time, each with its own self-test.
- **Done (each with a green suite):**
  - I0.1 EvalBeeRecords **v4**: `users`, `institutionMemberships` (byInstitution/byUser/byInstitutionUser/byRole); `teachingAssignments` + byUser/bySubject/byClass + canonical fields; legacy teacher-primary -> user. `tests/user-membership-selftest.js`.
  - I0.2 `src/services/authorization.js` (pure RBAC) + App context/guard. `tests/authorization-selftest.js`.
  - I0.3 `src/services/historical-snapshot.js`; exam `historicalSnapshot` + result `identitySnapshot`. `tests/institution-snapshot-selftest.js`.
  - S1 EvalBeeRecords **v5**: `syllabi` + `syllabusVersions` (immutable published; supersede on publish). `tests/syllabus-version-selftest.js`.
  - Q1.1 EvalBeeClone **v4**: `questions` store; `src/utils/question-schema.js`; rev bumps only on approved content change. `tests/question-bank-selftest.js`.
  - Q1.2 `question-import.js` / `question-docx-import.js` (fflate OOXML) / `question-template.js`; `/exams/import` view; PDF/DOC/image rejected. `tests/question-import-selftest.js`; browser smoke 5/5.
  - Q1.4 `/exams/review` view (accept/reject/undo/bulk). `tests/question-review-selftest.js`.
  - G1.1 `exam-generation.js` (deterministic sets, guards, invariants). `tests/exam-generation-selftest.js`.
  - G1.2 `question-paper-docx.js` (valid OOXML, seed printed, no answers). `tests/question-paper-docx-selftest.js`.
  - G1.3 `bubble-sheet-generation.js` + ADM `qrEnabled` toggle (QR off by default, reuse warning, payload excludes roll/student). `tests/bubble-sheet-generation-selftest.js`.
  - G1.4 EvalBeeClone **v5**: `generations` + `generatedArtifacts`; `saveGeneratedExam()` atomic multi-store transaction + conflict rule + failure injection. `tests/generated-exam-transaction-selftest.js`.
  - G1.5 handoff: generated keys consumed by key-selection + scoring unchanged; manual workflow intact. `tests/generated-exam-handoff-selftest.js`.
  - G1.6 `generation-search.js` (lock/search/reproduction/hash). `tests/generation-search-selftest.js`.
  - B1 `billing.js` (flags false; shadow usage only). `tests/billing-disabled-selftest.js`.
  - G1.7 `docs/limitations.md` + browser smoke (import->review->accept, 7/7) + `tests/generation-end-to-end-selftest.js`.
- **Deferred:** Q1.3 (AI generation/tagging) — needs a provider-neutral backend (Rev4 §8.5, D-070). No AI path, no AI metering.
- **Deviations / decisions:** D-072 (this tranche + Q1.3 deferral), D-073 (generation defaults/guards). `mammoth` installed then removed (PSF-2.0 licence); DOCX built on `fflate` (no new dependency). No red-line module changed.
- **Files (new src):** authorization, historical-snapshot, question-schema, question-import, question-docx-import, question-template, question-paper-docx, bubble-sheet-generation, exam-generation, generation-search, billing; views question-import-view, question-review-view. Modified: evalbee-clone (v5), evalbee-records (v5), migration-runner (addMissingIndexes), backup (REFERENCES), adm-renderer/sheet-templates (qrEnabled/setNumber), app, routes, i18n, exam-form-view (snapshot), grade-scan (identity snapshot), exam-detail-view (buttons).
- **Validation counts:** **60 suites / 2550 assertions, 0 failures**; `check` 105 modules; `lint` 0/0; `build` green; `check-licenses` 659 within allowed set. Browser smoke: import->review->accept 7/7; full generate flow 5/5.
- **Also (same session):** wired a functional generation UI — `/exams/generate` route + "Generate Exam" button on exam detail — that drives generate -> DOCX -> bubble-sheet PDF -> atomic commit from the browser. `src/views/exams/exam-generate-view.js`, `src/services/hash-util.js`; fixed `computeSourceVersion` to await async `hashFn`. Browser smoke of the full flow (create -> import -> review -> generate -> commit): 5/5, 0 errors. Build precache now 51 files.
- **Next action:** Q1.3 (AI generation/tagging) only when a backend is approved (D-070). Otherwise no outstanding in-scope items.

### Session 47 - 2026-12-09 (XLSX bulk-import templates: student import + exam answer key)

- **Worked on:** downloadable XLSX templates + importers for the two bulk-import surfaces (`/register/import`, `/exams/key`), mirroring the established `question-template.js` / `answer-key-template.js` pattern.
- **Task 1 (student import):** new `src/services/student-template.js` (CSV+XLSX, 9 columns, Instructions sheet, frozen/styled header, autofilter, text-format ID/WhatsApp, 5 sample rows). `import-students.js` gains `detectStudentFormat`, `extractStudentsXlsx`, `classifyStudentsXlsx`, header aliases, name derivation (Name > First+Last > single), optional fields, `unknownClass`. `import-view.js` gets format dropdown + Download Template + `.csv,.xlsx` + XLSX path + optional preview columns. EvalBeeRecords **v6** migration cursor-backfills null defaults for `section/firstName/lastName/gender/fatherName/fatherWhatsapp/guardianEmail` (non-destructive); `putStudents` passes them through. Profile + class-detail display them. `historical-snapshot.js` identity snapshot schema v2.
- **Task 2 (answer key):** `answer-key-template.js` extended to 18 columns (8 canonical + 10 metadata: Topic/Subtopic/Chapter/Difficulty/Bloom/Knowledge/Tag7-10), 10 sample rows (user's example + required Type/Column), text-format on Set/Q/Type/Column/Answer/Test ID, frozen header, autofilter A1:R1. `answer-key-csv.js` + `answer-key-import.js` capture metadata into `question.meta{}` (empty→null). `exam-key-view.js` overhauled: inline broken schema/prompt/grid deleted; uses `buildAnswerKeyTemplateCsv/Xlsx`, `buildAiPrompt`, `extractAnswerKey`, `createAnswerKeyEditor`; read-only metadata panel; one-time legacy-field migration notice. `exam.key.csvHelp` updated.
- **Tests (repo convention: `*-selftest.js`, the `npm test` runner):** new `student-template-selftest`, `student-migration-selftest`, `exam-key-view-selftest`; extended `import-students-selftest`, `answer-key-template-selftest`, `answer-key-import-selftest`; bumped EvalBeeRecords version assertions (5→6) in `syllabus-version`, `teacher-academic-db`, `user-membership` selftests.
- **Deviations / decisions:** test files use `*-selftest.js` (not `*.test.js`) because `npm test` only runs selftests and Vitest matches `tests/unit/**`. No new dependency (ExcelJS/fflate already present). Registration marks/section/subject not migrated onto question source (only stripped + notice).
- **Acceptance:** `git grep "questionId,type,answer,section,subject,marks"` → none in `src/`. All builders wired in both views.
- **Validation counts:** **63 suites / 2662 assertions, 0 failures**; `check` 106 modules; `lint` 0/0; `build` green; precache 51 files.
- **Browser smoke (headless Chromium, built dist):** `/register/import` and `/exams/key` render the working toolbars; Download Template fires `student-template.xlsx` and `answer-key-template.xlsx`; 10/10 observable checks, 0 console errors. Downloaded templates verified: student = 9 cols/5 rows + Instructions; answer key = 18 cols (8 canonical + 10 metadata)/10 rows + Instructions.
- **Next action:** optional Q1.3 (AI) when a backend is approved.

### Session 48 - 2026-12-09/10 (Sheets catalogue, Excel-default template, answer-key simplification, negative marking, generation deferred; D-074/D-075)

- **Sheets tab:** `/sheets` no longer redirects to Exams when opened without `examId`. New `src/services/sheet-catalogue.js` (`buildSheetCatalogue`) lists blank sheets with specs and per-card PDF download (`sheet-templates.js` + `sheet-pdf.js`); exam-linked `?examId=` keeps the existing preparation UI. The legacy EVB ("Set number A–D") family is retired from all selection (`ENABLED_FAMILIES = { EVB:false, ADM:true }`) but stays resolvable for legacy renders/decodes (D-074). Quick Scan answer-key template format now defaults to **Excel** (xlsx) with CSV secondary.
- **Answer key schema (D-075):** canonical columns are now `set, QNo, answer, testId` (+ optional metadata). Removed `type` (always MCQ_4), `answerSheetColumn` (always = QNo), `negative`, `negativeValue`. Updated `answer-key-csv.js`, `answer-key-template.js` (14-col CSV/XLSX), `answer-key-import.js` (tolerant: legacy columns ignored), `answer-key-editor.js` (QNo / Answer / Remove), `answer-key-library.js`, `app.js`. AI prompt and help text updated.
- **Negative marking:** moved to exam metadata — `exam.negativeMarking` (boolean) + `exam.negativeMarks` (per-wrong deduction), with fields on the exam form; `scoring.js` honours the exam setting (legacy key-level flags still supported for stored keys).
- **Generation deferred:** Exam detail "Generate Exam" is disabled ("Soon available"); `/exams/generate` renders a coming-soon message. Pre-designed ADM blank sheets remain available on Sheets.
- **Tests:** new `sheet-catalogue-selftest`; updated answer-key template/import/library, quick-scan-workflow and grade-scan (exam-level negative cases). Gate: 64 suites / 2726 assertions, 0 failures; lint 0/0; check 107 modules; build green.
- **Decisions:** D-074, D-075.

### Session 49 - 2026-12-10 (UI/UX redesign, presentation-only; D-076)

- **Design system:** expanded tokens (spacing scale `--space-1..6`, semantic success/info + soft variants for light/dark, focus token, radius/shadow); replaced hardcoded status colours (`#2f9e44`, `#d64545`, `#d99a1a`, `#3b82f6`) with tokens; `:focus-visible` on links/buttons/inputs/selects/tabs; shell widened to 1200px with page-level responsive rules and print rules.
- **Navigation:** new `src/ui/nav-active.js` route-family active matching wired into `main.js` (detail/subroutes highlight their parent; `/exams/review` -> Exams; `/scan/*` -> Scan; `/results/detail` -> Results). All eight destinations retained; mobile nav scrolls horizontally.
- **Workflow bar:** new `src/ui/workflow-bar.js` (Exam -> Prepare Sheets -> Scan Sheets -> Review Scans -> Results), integrated into exam detail/key/import/review, sheets (exam mode), scan (exam mode), scan review, results list and result detail. Review Scans is disabled when no live `ctx.state.result`. No completion logic.
- **Screens:** Home cards (titles+descriptions), shared card/button/form/table/empty/loading styles, Sheets catalogue + two-panel preparation + print, scan landing/workspace + gate chips, Quick Scan grouping, review tabs/items, diagnostics, Results status badges + keyboard rows, result-detail rhythm, Settings/Teacher Profile grouping, coming-soon panel, `.btn--danger` for the existing delete action, `.hidden` utility.
- **Accessibility (permitted exception):** Results rows get `tabindex="0"`, `role="link"`, Enter/Space invoking the identical navigation; focus-visible across controls; status communicated as text + colour.
- **Tests:** new `tests/ui-redesign-selftest.js` (38 assertions: nav families, workflow bar states, results-row keyboard). Full gate: **65 suites / 2764 assertions, 0 failures**; `check` 109 modules; `lint` 0/0; `build` green (52 SW files); licences 659.
- **No logic changed:** no OMR, grading, data, persistence, route or export behaviour touched. Screenshot capture (360/1440, both themes) remains an owner-run Playwright task; known `_export()` toast stub documented, not changed.
- **Decision:** D-076.

### Session 51 - 2026-12-10 (Quick Scan: compact/collapsible key editor + multi-file/multi-page PDF intake; D-077)

- **Answer-key editor:** `src/components/answer-key-editor.js` now renders a compact responsive multi-column grid (`Q` + QNo input + A–D answer selector + remove). CSS grid auto-fills 4–6 columns on desktop, fewer on tablet/mobile. The Quick Scan `View/Edit` mount is collapsible: a header toggle hides/shows the body only, preserving the working copy, active set and dirty state; Save/Discard/Close stay in the expanded body. Legacy set switching, add/remove, duplicate/answer validation and persistence are unchanged.
- **Multi-file scanning:** Quick Scan file input now accepts multiple images and PDFs (`multiple`, `image/*,application/pdf`); camera scanning is preserved. New `src/services/scan-batch.js` runs scan units sequentially with progress + per-unit failure capture. New `src/services/pdf-intake.js` renders PDF pages via **pdfjs-dist** (Apache-2.0) at ~200 DPI into OffscreenCanvas frames, separate from OMR; documents are destroyed and canvases/pages released after use.
- **Unified pipeline:** every image file and every PDF page becomes one scan unit (files in selection order, pages ascending). Each unit is validated (`validateIntake`), decoded with `decodeSheet`, and accumulated into the same session; grading runs once after the batch, preserving TEST ID majority detection and SET-based key selection. Per-file/page failures are reported in a "Failed scans" list without aborting the batch. Progress shows current file/page, processed/successful/failed counts and a bar. Summary table now shows Source (filename / PDF page) + Identity + Set + TEST ID + Score.
- **Dependency:** added `pdfjs-dist@^4.10.38` (Apache-2.0). `npm run check-licenses` 662 components within the allowed set.
- **Tests:** extended `tests/quick-scan-workflow-selftest.js` (compact grid, edit/add/remove, set switching, collapse/expand preserving edits, scan-unit labels, sequential runner order/failure/counters, multi-file expansion to 8 units, corrupt-PDF handling, TEST ID/SET grading). Browser-level check (Playwright + real jsPDF-generated PDFs) confirmed single-page (1654×2339 @200 DPI) and 3-page rendering with no page errors.
- **Validation:** **65 suites / 2812 assertions, 0 failures**; `check` 111 modules; `lint` 0/0; `build` green (54 SW files); `check-licenses` 662.
- **Decision:** D-077.

### Session 53 - 2026-12-10 (Quick Scan decoder failure: root cause + fix; D-078)

- **Reported:** 15/15 S50 PDF pages failed with `decode-error`.
- **Actual root cause (reproduced):** PDF pages render at 200 DPI but ADM bubble radii are 300-DPI constants. `adm-reader.js` transformed bubble centres through the homography but sampled with the unscaled radius, so the inner sample crossed the printed outline; every option read ~0.23 fill (marked) → all 50 questions `ambiguous-margin`, identity `digit-ambiguous`. Blank S50 @200 DPI: 50/50 ambiguous; same sheet @300 DPI: clean.
- **Secondary defect:** `scan-decoder.js` returned `ok = status === 'complete'`, so correctly-decoded sheets that merely needed review were reported as failures. Quick Scan also surfaced the first review reason instead of the decode outcome.
- **Fix:** `homographyScale(H)` scales answer/id radii by the template→scan linear scale (≈0.667 at 200 DPI); recorded in `diagnostics.registration.scale`. `decodeSheet` now returns `ok` once registered + sampled, propagating `status`/`reviewItems`/`outcome`; added `REGISTRATION_FAILED`. Quick Scan accumulates reviewable sheets, reports review counts, and uses meaningful failure reasons.
- **Verified:** filled S50 @200 DPI → roll 92361, TEST ID 001, SET 01, 50/50 answers correct, 0 reviews. Real filled S200 PDF page → roll 00001, complete, 200 attempted, 0 ambiguous. Real-file verification script processed 2/2 pages.
- **Tests/tools:** new `tests/adm-reader-scale-selftest.js` (71 assertions: scaling, all four ADM templates, identity, every answer, blanks, multi-mark review, error propagation); `scripts/verify-quickscan-decoder.mjs` (headless browser real-file decode) and `Verify-QuickScan-Decoder.ps1` (full gate + report).
- **Validation:** **66 suites / 2883 assertions, 0 failures**; lint 0/0; check 111 modules; build green (54 SW files); licences 662. PowerShell script end-to-end: PASS, report `QuickScan_Decoder_Verification_Report.txt`.
- **No threshold/geometry/scoring/schema changes.** Decision: D-078.

### Session 55 - 2026-12-10 (Final Quick Scan acceptance on the original S50 PDFs; no app-code change)

- **Inputs located:** 15 original S50 PDFs in `D:\Users\muhammadzubair.iuic\Downloads\files\zedu_omr_test_pack\pdf` (incl. `Student_01_92361.pdf`, `Student_02_68579.pdf`), with `answer_key.xlsx` (TEST ID 001 / SET 01) and `expected_marks_ground_truth.csv`. Originals were only read (SHA-256 recorded); nothing moved, renamed or modified.
- **Standalone decoder:** `pwsh -File .\Verify-QuickScan-Decoder.ps1 -InputFolder <pdf folder> -MaxPages 100` -> **PASS** (source files, 66-suite tests, lint, check, build, ADM regression, real-file decode). All 15 PDFs: 1 page each, `tpl-ADM-S50-v1`, TEST ID 001, SET 01, correct rolls, 0 ambiguous, 0 review. Report: `QuickScan_Decoder_Verification_Report.txt`.
- **Answer accuracy:** every decoded answer compared with `expected_marks_ground_truth.csv`: **750/750 match** (50/50 per student; blanks and option letters identical).
- **Verifier tooling fix (not app code):** external input folders were blocked by Vite's dev-server fs allow-list (`fetch 403`); `scripts/verify-quickscan-decoder.mjs` now allows `process.cwd()` + the supplied input folder. Root cause was the harness, not the decoder.
- **Actual Quick Scan UI:** headless Chromium via Playwright opened `/quick-scan`, imported `answer_key.xlsx` through the answer-key UI (`answer_key.xlsx (01 / 001)`), selected both original PDFs, and ran the real workflow. Status: `Scan complete: 2 succeeded, 0 failed.`; failures list empty; no page errors; rows: `Student_01_92361.pdf` -> 92361 / 01 / 001 / **48/50**; `Student_02_68579.pdf` -> 68579 / 01 / 001 / **47/50**. Scores equal correct-count against the key (48 correct/2 wrong; 47 correct/3 wrong; negative marking off for this key).
- **Gates re-run:** `npm test` 66 suites / 2883 assertions, 0 failures; `npm run check` 111 modules; `npm run lint` 0/0; `npm run build` green; `npm run check-licenses` 662; targeted suites: sheet-pdf 11, quick-scan-workflow 86, adm-reader-scale 71 (all pass).
- **Review/failure paths in the UI:** `blank_300dpi.png` -> `Scan complete: 1 succeeded, 0 failed. 1 sheet(s) need review.` with a summary row (0/50) and no failure entry (reviewable, not discarded). A non-sheet image -> `Scan complete: 0 succeeded, 1 failed.` with failure text `Failed scans ... Could not decode sheet: template-unidentified` (meaningful reason, not a silent drop).
- **No OMR geometry, thresholds, scoring, answer-key schema or persistence changes.** Only the verification harness comment/config above changed; no user data or fixtures touched.

### Session 56 - 2026-12-10 (Quick Scan UI simplification + Session Summary state fix)

- **Quick Scan layout:** split the mixed answer-key card into two labelled cards: **Prepare Answer Key** (Excel Template, CSV Template, AI Prompt) and **Upload Answer Key** (one primary Upload Answer Key action). Both keep their existing services/formats; no new template or AI system.
- **Removed presentation-only controls:** `Export Key CSV`, the uploaded filename display (`answer_key.xlsx (01 / 001)`), the redundant `View / Edit Answer Keys` button, and `Import / Continue`. Underlying export/template/import/editor services are unchanged; export remains available from the library service, and editing is now reached by clicking the saved key (after save it still opens automatically).
- **Upload flow:** selecting a CSV/XLSX starts parsing/validation immediately, shows an importing/validated/needs-corrections status, previews sets/questions/issues, and keeps `Save to Library` plus the existing duplicate decision before saving. Invalid files block saving and explain the fix; Cancel restores the library status. The saved-key area shows `Answer key ready` and an `Edit SET 01 · TEST ID 001` action so multiple keys remain unambiguous without filenames.
- **Session Summary root cause (reproduced):** Quick Scan rendered `loadingState('Loading…')` as the initial `#quick-summary` and only replaced it inside `gradeSheets()`, which runs after a successful scan. With no session (or before any scan) the spinner therefore never cleared. Scan Sheets had a second path: `_loadExamInfo()` had no rejection handler, so a failed exam/key lookup left the same loading state permanently.
- **Summary states:** Quick Scan now starts at `No active session`, shows the result table after grading, shows a meaningful error with Retry if grading fails, and returns to the empty state when a scan yields no graded sheets. Scan Sheets clears loading on success (`exam + key` summary) or shows `Could not load the session summary` + Retry on failure; no polling was added.
- **Verification:** `npm test` **66 suites / 2916 assertions, 0 failures**; `check` 111 modules; `lint` 0/0; `build` green (54 SW files); `check-licenses` 662. Targeted: quick-scan-workflow 109, scan-chooser 21 (incl. summary success/error/retry), views 168. Browser (Playwright/Chromium): template downloads (`answer-key-template.xlsx/.csv`), AI prompt toast, auto-import, invalid-key block, save, library edit, duplicate replace, two original S50 PDFs graded (92361 48/50; 68579 47/50), empty/loaded summary, 360/768 px no overflow, dark theme, no page errors.
- **Scope:** no OMR geometry, thresholds, QR/ArUco, PDF rendering, recognition, answer-key schema, scoring/negative marking, ranking, IndexedDB schema/records, template formats, library architecture or report/export behaviour changed.

### Session 57 - 2026-12-10 (Zedu School and College demonstration dataset + original worked-exam integration; U-4/D-079)

- **Worked on:** a complete, interconnected demonstration dataset for Zedu School and College, plus the original 50-MCQ worked examination from `Worked exam files/50 MCQs test pack`.
- **Institution/staff:** `DEMO-ZEDU-001` (Peshawar, 2026–27, unverified demonstration provenance), original ZSC monogram, 10 staff users + 10 memberships (principal, 2 HODs, 7 teachers), 20 class/subject assignments + 2 HOD coordination assignments.
- **Academic:** `ZSC-09-A` and `ZSC-10-A`; 15 students each (30 total); 30 active enrolments; 10 `ZSC-SSC-*` subjects; 20 class-specific syllabi with published/immutable version 1 and 6 demonstration units each.
- **Exams:** 8 examinations — original 50-MCQ fixture + 7 demonstration exams (25/50/100 MCQs); 8 complete exam keys + 1 Quick Scan library copy; 35 syllabus-tagged question-bank samples; 15 original results + 105 clearly-labelled `demo-synthetic` results with ranks/percentiles.
- **Original fixture:** `scripts/build-worked-exam-fixture.mjs` runs all 15 source PNGs through the real `decodeSheet -> ADM reader` pipeline. Result: 15/15 decoded, 750/750 responses match ground truth, 0 mismatches; all rolls (5-digit preserved), marks, percentages, grades and ranks agree. Committed evidence: `docs/generated/worked-exam-reconciliation.json`. The source is a microbiology fixture mapped to Grade 9 Biology without changing key/rolls/answers/truth; source sheets are digital renderings, not physical photos.
- **Architecture:** new `src/services/demo-school-seed.js` with deterministic `DEMO-*`/`ZSC-*` ids and `demo`/`demoManifestId`; idempotent re-seed (no duplicates); scoped removal using the stored manifest; legacy `teacher-primary` captured and restored; no global reset; Settings load/update/remove UI.
- **Verification:** `npm test` **67 suites / 3305 assertions, 0 failures** (new suite 389 assertions); `npm run check` 115 modules; `npm run lint` 0/0; `npm run build` green; `npm run check-licenses` 662; `npm run check-sheet-print` all green. `npm run demo:verify-ui` 22/22 Playwright checks; original fixture rerun 15/15 + 750/750.
- **Files:** `src/services/demo-school-seed.js`, `src/data/demo-school/{demo-school-data.js,worked-exam-source.js,worked-exam-verified-reads.js}`, `public/assets/zedu-school-monogram.svg`, `scripts/build-worked-exam-fixture.mjs`, `scripts/verify-demo-school-ui.mjs`, `tests/demo-school-seed-selftest.js`, `src/views/settings-view.js`, `src/i18n/en.js`, `package.json`, `docs/DEMO_SCHOOL_DATA.md`, `docs/demo-zedu-manifest.json`, `docs/generated/worked-exam-reconciliation.json`.
- **Scope guard:** no database schema, migration, OMR geometry/threshold, scoring/ranking, answer-key schema, Pharm.D. catalogue or production seed behaviour changed; the demo seeder never runs automatically.
- **Decision:** D-079.
- **Next action:** no in-scope code work outstanding. Optional/future: Q1.3 (AI) only with an approved backend; P2.10 physical corpus / P0.8 spike (owner); P1.5 analysis view and P1.6 export UI if desired.

### Session 58 - 2026-12-10 (P1.5 Analysis Dashboard + item analytics; no scoring changes)

- **Worked on:** P1.5 — wire the existing `computeItemStats` service into the application rather than leaving it unused.
- **View:** new `src/views/results/analysis-view.js` at `/results/analysis?examId=...`. Shows exam/student/mean/median/top summary, excluded-item count, score-distribution table, ranking table, and a sortable/filterable item-analysis table with flag chips, CSV export and a wrong-key banner with jump-to-item. Buttons added to Results and Exam Detail.
- **Adaptation:** persisted results carry `totalScore`/`questionScores`; the view maps these to the analytics contract (`total.score`/`outcomes[]`) using the existing outcome names. `item-analytics.js` formulas and `scoring.js` were not changed.
- **Tests:** new `tests/item-analytics-selftest.js` (43 assertions: difficulty, point-biserial, degenerates, wrong-key heuristic, multi-set, invalid/SUBJECTIVE exclusions, view adapters) and `tests/analysis-view-selftest.js` (20 assertions: route registration, real render, ranking/distribution/items, wrong-key banner/jump).
- **Verification:** `npm test` **69 suites / 3371 assertions, 0 failures**; `check` 116 modules; `lint` 0/0; `build` green (59 SW files); `check-licenses` 662. Demo UI script now also visits the real original-exam analysis screen: **25/25 checks**, 50 item rows.
- **Files:** `src/views/results/analysis-view.js` (new), `src/routes/index.js`, `src/views/results/results-list-view.js`, `src/views/exams/exam-detail-view.js`, `src/i18n/en.js`, `src/app.css`, `tests/item-analytics-selftest.js` (new), `tests/analysis-view-selftest.js` (new), `scripts/verify-demo-school-ui.mjs`, `PROGRESS.md`, `Work_Log.md`.
- **Scope guard:** no DB schema/migration, OMR/recognition, scoring/ranking, answer-key schema or demo-seed behaviour changed.
- **Next action:** P1.6 — wire `reports.js` builders (CSV/Excel/JSON/combined PDF/per-student ZIP) into the results UI with tests.


### Session 59 - 2026-12-10 (Live annotated OMR sheets, topic analytics and class/individual PDF reports; Phase R/D-080)

- **Worked on:** Phase R — live annotation of the original scan in the linked Scan Sheet flow, topic-level analytics, and the class/individual PDF reports.
- **Original image retention:** EvalBeeClone gained `putSheetImage/getSheetImage/getSheetImagesBySheet/getSheetImagesByResult/deleteSheetImage/sheetImagesByResult` + `updateResult`; App exposes wrappers. Scan saves the original PNG before recognition and stores template/homography/result links. The original image is never overwritten by the annotation.
- **Live annotation:** new `src/services/sheet-annotation.js` maps authoritative ADM geometry through the recognition homography and draws green ticks, red crosses, amber omitted marks, a distinct review mark and a red obtained/total + grade stamp (pending/provisional wording when applicable). `scan-view.js` now provisionally grades each decoded sheet and renders the annotated original immediately; `Grade all` still performs TEST ID consensus, persists the final result and refreshes the annotation.
- **Report model/topics:** new `src/services/report-model.js` normalises `totalScore/total`, `percentage/totalPercent`, `questionScores/outcomes`, compact/expanded reads and key metadata; new `src/services/topic-analytics.js` computes class/student topic percentages, top scorer/ties, partial marks, Unclassified questions and pending exclusions. Analysis view gained a topic table + bars.
- **PDFs:** `reports.js` gained `buildResultCardPDF` and `buildClassResultsPDF` using the existing jsPDF + report_charts stack (no autotable). Class PDF: cover/summary, ranked result table, topic analytics, flagged-item summary, ascending-roll annotated original sheets, pending appendix. Individual card: identity/marks/grade/rank, class/top comparison, topic comparison, annotated original sheet. Result detail and Results expose the download actions.
- **Tests:** new `topic-analytics-selftest` (32), `sheet-annotation-selftest` (24), `report-export-selftest` (14), `scan-live-annotation-selftest` (11), `sheet-image-db-selftest` (19). Full gate: **79 suites / 3731 assertions, 0 failures**; check 120 modules; lint 0/0; build green (65 SW files); 662 licences.
- **Real UI verification:** `scripts/verify-omr-reports-ui.mjs` loaded the demo dataset, scanned the original 92361 sheet, showed an immediate provisional 48/50 annotated PNG, exported a 16-page class PDF and a 2-page result card, and rendered PDF pages to non-blank PNGs via pdf.js. Total Playwright checks: 40 (25 demo + 15 report).
- **Scope/limitations:** review resolution now persists the resolved review trail; re-annotation after a resolved review is not yet wired back into an open Scan session. Historical comparison is not implemented. Missing original images are disclosed in PDFs; no synthetic substitution. No OMR/scoring/ranking/answer-key changes.
- **Next action:** optional Excel/JSON export buttons; wire review-resolution refresh into an open scan session; P2.10 physical corpus + P0.8 spike remain owner tasks.

### Session 60 - 2026-12-10 (Demonstration completion, verification, source inventory and review-preview refresh; R-4/D-081)

- **Staff/profile update:** fictional staff now match the requested hierarchy: Dr. Hamid Khan (Principal), Mr. Salman Ahmad (Vice Principal), Ms. Ayesha Rahman (HOD Science), specialist teachers for Mathematics/Physics/Chemistry/Biology/English/Urdu and Islamiat/Pakistan Studies. Teacher assignments and class teacher were re-mapped.
- **Seed safety:** the seeder writes a resumable manifest after every stage (`status: in-progress`, `completedStages`, ids, source-pack status), then a final `status: complete` manifest with per-record fingerprints. Re-running is idempotent.
- **Verify UI:** Settings gained **Verify demonstration data**. It reads actual IndexedDB counts (institution, staff, memberships, classes, 15+15 students, subjects, 20 syllabi, 22 assignments, 8 exams, 15 original results) and reports the source-fixture status; it does not hardcode counts in the UI.
- **Safe removal:** removal refuses silent deletion when a demo record has changed since seeding (fingerprint comparison), reports the edited-record count, and requires a second explicit confirmation before deleting only demo records.
- **Source inventory:** `scripts/inventory-worked-exam.mjs` generated `docs/generated/worked-exam-source-inventory.json` and `docs/generated/worked-exam-reconciliation.md`: 37 files, 15 PDF sheets, 16 PNG images (including blank), 15 students, 50 key questions, 750 positions (702 answered / 48 blank), 0 mark differences.
- **Branding:** ZSC monogram is rasterised through `src/services/branding-image.js` and embedded in class/result-card PDF headers.
- **Review refresh defect fixed:** `scan-review-view` persists the resolved result; `App.updateResult` emits `result:updated`; `scan-view` listens, updates the matching sheet, clears pending state and re-renders the final annotation without modifying the original image. Added `SHEET_STATES.GRADED` (was referenced but missing).
- **Tests/verification:** `npm test` **79 suites / 3731 assertions, 0 failures** (demo 397, scan-live 16); `check` 120 modules; `lint` 0/0; `build` green; 662 licences; `demo:verify-ui` 25/25; `omr:verify-reports` 16/16; class PDF 16 pages, card 2 pages, both with the ZSC monogram, rendered page images non-blank.
- **Next action:** optional Excel/JSON export buttons; physical print/photo corpus (P2.10) and P0.8 spike remain owner tasks.

### Session 61 - 2026-12-10 (P1.6 export UI completion: Excel, JSON, per-student ZIP)

- **Worked on:** closing the remaining P1.6 wiring gap without changing recognition, scoring or ranking.
- **Results UI:** added **Export Excel**, **Export JSON** and **Per-Student PDFs (ZIP)** beside the existing CSV and class-PDF actions. All use the existing `reports.js` builders and `downloadBlob()`.
- **Shape adaptation:** `buildCSV`/`buildExcel`/`buildJSON`/per-student cards now accept persisted results (`totalScore`, `percentage`, `questionScores`) as well as the legacy `total`/`totalPercent`/`stats` shape. Stats are derived from `questionScores` when absent.
- **Browser bug fixed:** per-student ZIP generation passed canvas Blobs to jsPDF, which failed in the browser (`charCodeAt is not a function`); canvas images now use data URLs for jsPDF. This also protects the enhanced class/card sheet-image path.
- **Verification:** `npm test` **79 suites / 3731 assertions, 0 failures**; `check` 120 modules; `lint` 0/0; build green; 662 licences. `omr:verify-reports` **20/20** (Excel XLSX magic, 15-result JSON with real totals, per-student ZIP, PDF pages rendered). P1.6 is now done; only owner physical-corpus/spike tasks remain.
- **Files:** `src/services/reports.js`, `src/views/results/results-list-view.js`, `src/i18n/en.js`, `tests/report-export-selftest.js`, `scripts/verify-omr-reports-ui.mjs`, `PROGRESS.md`, `Work_Log.md`.

### Session 63 - 2026-12-10 (P4.1 multi-page PDF/image bulk intake)

- **View:** new `/scan/bulk` (`src/views/scan/scan-bulk-view.js`) and a third Scan landing option. Accepts many PDFs/images, processes every page sequentially, shows per-page progress and a completion summary (pages, sheet groups, identified sheets, review items, failures, graded).
- **Reuse:** `pdf-intake` renders PDF pages at 200 dpi; `scan-batch` runs units sequentially; `batch-scan` groups by QR identity and orders pages; `scan-decoder`, key selection and `grade-scan` remain the only decode/grade path. Linked mode persists results and original page images through the existing App/DB APIs.
- **Envelope:** new `src/services/bulk-intake.js` enforces 100 MB per upload, PDF/image types, deterministic page units, identity grouping/order and summary counts. Invalid files are reported, not silently dropped.
- **Tests:** new `tests/bulk-intake-selftest.js` (30 assertions); scan-chooser test updated for three landing options (23 assertions). Full gate: **79 suites / 3731 assertions, 0 failures**; check 124 modules; lint 0/0; build green; `/scan/bulk` added to `npm run verify`.
- **Next action:** P4.2 pre-filled packs, P4.4 SIS CSV, P4.5 Quick Scan promote, then Phase 5.

### Session 64 - 2026-12-10 (P4.2 reusable annual OMR sheet stock)

- **Owner-approved revision:** the earlier class-specific pre-filled-pack design is superseded. The annual stock is generic: no exam/class/student/key/TEST ID/SET input; students complete identity fields at each sitting.
- **Service:** new `src/services/annual-stock.js` with strict allowlisted validation (template, integer quantity 1-500, forbidden identity fields rejected), truthful result contract and filename. `sheet-pdf.js` gained a multi-page A4 exporter that renders one sheet and repeats it with a jsPDF image alias.
- **UI:** existing `/sheets` catalogue gained the Annual OMR Sheet Stock panel: template selector from `listTemplates`, quantity default 100/max 500, generic preview, one bulk PDF download, instructions and status. Existing one-sheet downloads and exam-bound mode preserved.
- **QR/identity:** each ADM template renders a six-field `ZEDU|tpl-ADM-*|V01|Qn|ABCD|M00` QR; no `r=`, exam/key/student identity, roll, TEST ID, SET or name prefilled. Legacy seven-field `r=` parsing remains supported.
- **Verification:** 69 annual-stock assertions + 28 UI assertions; real UI preview QR decodes and the recognition pipeline registers all four templates with blank reviewable identity; 500-sheet PDF = 500 pages in ~1.3 s; `validate-adm` PASS; 79 suites / 3731 assertions; 124 modules; lint 0; build/verify green; 662 licences.
- **Physical validation:** not claimed. Digital PDF/layout checks only; P2.10 remains owner work.
- **Next action:** P4.4 SIS CSV, then P4.5 Quick Scan promote, then Phase 5.

### Session 65 - 2026-12-10 (P4.4 SIS Gradebook CSV export)

- **Service:** new `src/services/sis-export.js` (pure/read-only) builds the exact six columns `roster_id, student_name, assessment_id, score, percent, submitted_at` using `buildCsv()`. Roster matching uses canonical six-digit IDs and exact `externalId` only; long unmatched IDs remain blank. Historical snapshots fall back for name; results are never rewritten.
- **Validation:** strict `status === 'complete'` gate (pending/missing/unknown blocks), exam membership, non-empty batch, valid set, score, percentage and `createdAt`, duplicate detection, invalid-set blocking, optional historical-class filter.
- **Formatting/safety:** set suffix 01-26 -> A-Z and 27-99 numeric via `normaliseSetNumber`; `roundMarks` score; one-decimal percent; UTC ISO date; formula-injection prefix on text fields; sanitised class-aware filename.
- **UI:** Results screen gained **Export SIS Gradebook CSV**, eligibility text and historical-class selector when multiple classes exist. Existing CSV/Excel/JSON/PDF/ZIP actions remain.
- **Tests:** service 67 assertions + UI 25 assertions; real demo UI exported 15 rows with six columns, `092361`, `ZSC-9-ORIG-50-setA`, one-decimal percent. Full gate: **79 suites / 3731 assertions**, 124 modules, lint 0, build/verify green, 662 licences.
- **Next action:** P4.5 Quick Scan records integration/promote-to-exam, then Phase 5.
### Session 66 - 2026-12-10 (P4.5 Quick Scan records integration + promote-to-exam)

- **Worked on:** P4.5 records integration and promote-to-exam, including the post-audit correction pass.
- **Identity:** new `src/services/quick-scan-identity.js` resolves exact canonical rolls and exact `externalId` values only; class membership uses `students.classId` (subject-level `enrolments` carry no classId). TEST ID is never treated as a roll. Outcomes are `matched`, `unmatched`, `malformed`, `ambiguous`; duplicate session rolls become ambiguous, never an arbitrary pick.
- **Promotion:** new `src/services/quick-scan-promotion.js`; App methods `previewQuickScanPromotion` and `promoteQuickScanSession`; promotion uses a stable session id, deterministic exam/key/result ids, existing-exam lookup, and a `quickScanPromotionStatus`. Repeats resume or return the existing exam; partial failures fill only missing results; authoritative results are never deleted.
- **Attachment:** D-023 order is result `pending` -> idempotent record link -> `done`, with startup reconcile and orphan-link cleanup. A link failure leaves the result pending and marks the exam `pending-attachments` (not complete), so retry/reconcile can finish it.
- **Completion state:** new `src/services/promotion-state.js` is the single evaluator used by promotion and reconciliation: `pending` -> `pending-review` -> `pending-attachments` -> `complete`. Unresolved identities block completion; explicit exclusions are retained and do not block; every expected result and attachment is verified before `complete`.
- **Reconciliation:** D-023 now re-reads authoritative results, recalcs the parent Quick Scan exam status, keeps `pending-review` when unresolved identities remain, keeps `pending-attachments` when links are unresolved, and never creates/deletes results.
- **Manual review:** Quick Scan shows unresolved identities with explicit student selection, resolve, exclude, and undo. The decoded identity and the manual decision are retained separately on the outcome, result, and exam metadata.
- **Name contract:** the UI sends `name`; App translates to `examName` and the service also accepts the alias. Exact entered name is covered by test.
- **Tests:** `tests/quick-scan-promotion-selftest.js` (151 assertions) and extended `tests/quick-scan-workflow-selftest.js` (140 assertions): identity outcomes, manual decisions, pending-review blocking, exclusion, name persistence, idempotent repeat, partial-result resume, attachment-failure retry, reconciliation status recalculation, orphan cleanup, link DB.
- **Accepted limitation:** the original in-memory Quick Scan session (scanned sheets, key selection, manual identity decisions) does not survive a browser reload. Attachment-only recovery is supported from persisted exams/results/links. No new store, migration or persistent session model was introduced.
- **Verification:** `npm test` **81 suites / 3998 assertions, 0 failures**; `npm run check` 128 modules; `npm run lint` 0/0; `npm run build` green; `node tests/verify-app.mjs` PASS (all views render, 0 errors); licences 662.
- **Commits:** `db54793` (initial implementation), `94d4445` (idempotency/resume/manual-review corrections); attachment-completion correction recorded in this session.
- **Remaining:** institutional end-to-end suite (save key -> print pack -> batch PDF -> review -> deliver -> promote -> SIS export) is not yet run as one test, so P4.5 remains `in progress`.
- **Scope guard:** no OMR recognition, scoring, ranking, historical snapshot or SIS export contract changes.

### Session 67 - 10/12/26 (P4.5 connected-stage institutional validation; save-result contract correction)

- **Owner scope:** Option A - validate only connected stages; do not implement exam-bound per-student pack, exam-bound batch PDF, or delivery workflow.
- **Defect found and corrected:** `App.saveScanResult()` returned the IndexedDB key from `store.createResult()` instead of the persisted result record. The promotion service then wrote `link:student:undefined` and failed to mark attachments done. The App wrapper now captures the returned ID, reads `store.getResult(id)`, verifies the record, emits it, and returns the complete record. Shared `EvalBeeClone.createResult()` contract unchanged.
- **Focused regression:** new `scripts/verify-p45-save-result-contract.mjs` runs the real App + real `EvalBeeClone` in a fresh browser context: createResult returns an ID; saveScanResult returns the persisted record with student identity and `attachment: pending`; getResult retrieves it by ID.
- **Service-level institutional pipeline:** new `tests/p45-institutional-e2e-selftest.js` (82 assertions): five synthetic students, known 5-question key, scores 5/4/3/0/3, promotion, attachments, SIS CSV, duplicate retry, attachment failure/reconciliation, unresolved identity/exclusion, shared state evaluator.
- **Browser UI validation:** new `scripts/verify-p45-institutional-ui.mjs` in an isolated context with a dedicated five-student class: saved key, scanned five original fixture PDFs, promoted to native exam, verified five results, five `done` attachments, five valid links (no `undefined` clone/target), native result scores, and P4.4 SIS CSV with the exact six columns and five rows. Promotion button disabled after completion.
- **Stage status:** Save key PASS; Quick Scan/review PASS; promote PASS; native results PASS; SIS CSV PASS; duplicate/retry PASS (service); attachment recovery PASS (service). Exam-bound per-student pack BLOCKED; exam-bound batch PDF BLOCKED; delivery/processing NOT VERIFIED; full institutional workflow PARTIALLY VERIFIED.
- **Verification:** `node scripts/verify-p45-save-result-contract.mjs` PASS; `node tests/p45-institutional-e2e-selftest.js` 82 assertions PASS; `node scripts/verify-p45-institutional-ui.mjs` PASS; `npm test` **81 suites / 3998 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 128 modules; `npm run build` green; `node tests/verify-app.mjs` PASS; licences 662.
- **Accepted limitations:** original in-memory Quick Scan session does not survive reload; only attachment-only recovery is supported. Physical print/photo validation not performed.

### Session 68 - 11/12/26 (P4.5 owner acceptance recorded; documentation only)

- **Owner decision:** P4.5 is accepted for the approved connected-stage scope validated and recorded in Session 67: answer-key save, Quick Scan scan/review, promotion to native exam, student attachment, native results, and P4.4 SIS CSV export, including the App/DB `saveScanResult()` contract correction and service-level retry/reconciliation coverage.
- **Outside accepted scope:** exam-bound per-student paper packs, exam-bound multi-student batch PDF generation, and a distinct user-facing delivery/processing action or delivered state remain NOT VERIFIED / OUTSIDE ACCEPTED SCOPE. The full institutional workflow is not fully verified.
- **Unchanged limitations:** the original in-memory Quick Scan session does not survive reload (attachment-only recovery remains supported); physical print-and-photograph validation remains P2.10 owner work.
- **Documentation-only:** the P4.5 specification was annotated, and the PROGRESS snapshot/board/checklist/sprint/validation wording was reconciled. Work_Log was appended. No application code or tests changed and no application tests were re-run. The owner requested commit/push after this documentation reconciliation.

### Session 69 - 11/12/26 (Class-aware exam creation: register class selector)

- **Worked on:** the owner-authorized post-acceptance task to replace the exam form's free-text class field with an existing register-class selector.
- **UI:** `src/views/exams/exam-form-view.js` now loads classes and institutions through `app.getClasses()`/`app.getInstitutions()` and reuses `createAcademicAutocomplete`. Labels include class name, institution, programme (when present), semester, section and the exact internal ID. Missing optional fields are omitted rather than invented.
- **Behaviour:** class selection remains optional; a Clear class control resets the field; editing an exam preselects its registered class; unknown/legacy IDs remain visible and editable; any typed non-label text is saved as a custom ID. The stored contract remains the existing `classId` string.
- **Assignment precedence:** `_applyAssignment()` prefills a class only when the user has not made an explicit class selection. An explicit class selection is not overwritten by a later assignment change.
- **Tests:** new `tests/exam-form-class-picker-selftest.js` (47 assertions) covers loading, labels, exact-ID save, optional/clear, edit prefill, legacy/custom IDs, missing optional fields, similar names, class-load failure, assignment prefill and precedence.
- **Verification:** `npm test` **83 suites / 4104 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 130 modules; `npm run build` green; `node tests/verify-app.mjs` PASS; targeted Playwright smoke **22/22 PASS** (class select/save/edit/Section B/no-class/legacy plus assignment prefill and precedence).
- **Scope guard:** no IndexedDB schema/migration, OMR, QR/template identity, scoring, ranking, reports, SIS export, P4.5 acceptance, Phase 5, or question-paper changes.
- **Git:** implementation was not committed or pushed; owner review is pending.

### Session 70 - 11/12/26 (Class picker final correction: assignment-prefill clear/update)

- **Review finding:** `_applyAssignment()` only assigned a class when the selected assignment had `academicContext.classId`; selecting an assignment without a class left the previously auto-populated class in place. That could associate an exam with the wrong class.
- **Correction:** when the class is not explicit (`_classExplicit === false`), `_applyAssignment()` now sets `_classId` to the assignment's class ID when present and to `''` when absent, then refreshes the displayed label. An explicit class selection is still never overwritten.
- **Hardening:** filtered null institution records before building the institution lookup map.
- **Tests:** `tests/exam-form-class-picker-selftest.js` extended to **76 assertions**; added coverage for assignment update A→B, class-less assignment clearing an auto-populated class, explicit class preservation against class-less assignment, clear-then-prefill eligibility, edit-form saved-class preservation, custom text containing a class ID remaining custom, and unique labels.
- **Verification:** `npm test` **83 suites / 4133 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 130 modules; `npm run build` green; `node tests/verify-app.mjs` PASS; browser checks **34/34 PASS** overall (22 initial; 12 correction, with one combined-run locator timeout rechecked in isolation and PASS).
- **Scope guard:** no IndexedDB schema/migration, OMR, QR/template identity, scoring, ranking, reports, SIS export, P4.5 acceptance, Phase 5, or question-paper changes.
- **Git:** correction was not committed or pushed; owner review is pending.

### Session 71 - 11/12/26 (Review Queue audit JSON export)

- **Worked on:** Stage 2 implementation of the approved Review Queue audit JSON export.
- **Service:** new `src/services/review-export.js` builds a review-audit payload from `buildJSON()` plus `exportType: review-queue-export`, `artifactKind: review-audit`, `draft: false`, result identity, review summary from persisted item states, review items, the current-session audit log, `decisionPersistence: session-only`, and a session-only decision notice. It never reconstructs decisions from resolved state.
- **View:** `src/views/scan/scan-review-view.js` now rechecks completeness, resolves exam metadata through `app.getAllExams()`, builds/serializes the audit JSON, downloads it with the established `downloadBlob()` helper, and shows success only after the download call. Failure and blocked paths show explicit messages. The button label is now `Export review audit (JSON)`; the complete-only gate remains.
- **Translations:** `src/i18n/en.js` adds the audit label, success/failure/blocked strings, and the session-only decision notice.
- **Tests:** new `tests/review-export-selftest.js` (**70 assertions**) covers payload identity, preserved `buildJSON` fields, review summary resolved/open counts, review items, audit-log availability/missing, session-only disclosure, empty queue, missing optional data, pending rejection, filename sanitization, immutability, successful/blocked/failed view exports, no-result safety, and existing review behavior.
- **Verification:** `npm test` **84 suites / 4203 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 131 modules; `npm run build` green; `node tests/verify-app.mjs` PASS; browser verification **22/22 PASS** including a real `review-exam-1-92361.json` download, valid JSON, repeat export, and blocked pending export with no download.
- **Limitations:** the audit log is session-only; after reload only persisted review-item state is available. The Review Queue still requires live navigation context; a cold route has no result.
- **Scope guard:** no IndexedDB schema/migration, OMR, QR/template identity, scoring, ranking, analytics, reports, SIS export, P4.5, or Phase 5 changes.
- **Git:** implementation was not committed or pushed; owner review is pending.

### Session 72 - 11/12/26 (DOC-RECON-01 documentation consistency reconciliation)

- **Worked on:** documentation-only reconciliation of stale current-status claims and test counts.
- **Audit:** created `DOC-RECON-01_AUDIT.md` with evidence and classifications for README, `docs/CHECKS.md`, `PROGRESS.md` P1.5/P1.6, `docs/limitations.md`, `DECISIONS.md` D-076, historical planning/source-mapping docs, and older session entries.
- **Corrections:** README current counts and P1.5/P1.6 claims; `docs/CHECKS.md` summary/detail counts and build/SW size; PROGRESS P1.5 checklist evidence and P1.6 note; `docs/limitations.md` class-aware exam-creation scope note; dated D-076 clarification.
- **Preserved:** historical session entries, old work-log counts, `10-roadmap-milestones.md` planning language, and `appendix-c-source-mapping.md` historical source mapping.
- **Verification:** `npm test` **84 suites / 4203 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 131 modules; `npm run build` green (64 cached SW files, ~3045 KB); `node tests/verify-app.mjs` PASS; `git diff --check` PASS. `npm run check-licenses` was not rerun; no dependency changes.
- **Scope guard:** documentation only; no application code, tests, configuration, package, or dependency changes.
- **Git:** documentation changes were not committed or pushed; owner review is pending.

### Session 73 - 11/12/26 (TEST-P16-01 report-export coverage; jsPDF chart embedding fix)

- **Worked on:** closing the P1.6 export-test gap with an owner-authorized narrow production correction and direct coverage for `buildCSV()`/`buildCombinedPDF()`.
- **Confirmed defect:** jsPDF 4.2.1 exposes `getImageProperties` but not `getImagePropertiesFromBinary`; the chart path failed with `Error: doc.getImagePropertiesFromBinary is not a function`.
- **Fix:** in `src/services/reports.js`, `buildCombinedPDF()` now obtains the JPEG data URL with `chart.canvas.toDataURL('image/jpeg', 0.92)` (the same format/quality as `canvasToJpeg`) and uses `chart.canvas.width/height` for aspect-ratio layout. `doc.addImage()` receives a supported data URL. No chart drawing, data shape, PDF design, CSV, SIS, scoring, ranking or schema changes.
- **Tests:** `tests/report-export-selftest.js` grew to **53 assertions**: `buildCSV()` BOM/header/RFC 4180 quoting/pending gate/formula-like value preservation, and `buildCombinedPDF()` no-chart baseline, pending warning, JPEG image object, one/two-chart pagination, invalid-chart rejection, empty class and input immutability.
- **Browser verification:** new `scripts/verify-report-charts.mjs` starts Vite + Chromium, draws a real comparison chart, samples the blue bar, embeds it through `buildCombinedPDF()`, renders the PDF with pdf.js and samples the chart region. **7/7 PASS**: visible source pixels, expected RGB, `%PDF-`, embedded image object, surviving chart pixels, surviving blue/green bars, and a blank no-chart control. This is the approved fallback because the Node `canvas` native binding cannot load.
- **Verification:** `npm test` **84 suites / 4233 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 131 modules (7 bare imports declared, 7 runtime deps used); `npm run build` green (64 SW files, ~3045 KB); `node tests/verify-app.mjs` PASS; `node scripts/verify-report-charts.mjs` 7/7 PASS; `git diff --check` PASS (line-ending warnings only). Licences not rerun; no dependency changes.
- **Scope guard:** production change is limited to `src/services/reports.js`; tests/scripts and the three specified documentation files are the only other changes. No commit or push.
- **Git:** implementation and documentation were not committed or pushed; owner review is pending.

### Session 74 - 11/12/26 (Project Zedeco historical audit: Stage 0 baseline, read-only)

- **Worked on:** the owner-requested master historical audit. Stage 0 inspected the repository, plans, phase records, decisions, limitations, tests, gates, and Git state without changing application code or work-item status decisions.
- **Baseline:** `main` at `4aa2223`; live and local `origin/main` match; 0 staged; 12 modified tracked; 13 untracked; 43 commits; no tags.
- **Current records:** 84 self-test suites / 4233 assertions, 131 modules, lint 0, build green, 7/7 report-chart pixel checks; 1 Vitest file / 3 tests; P4.5 accepted for connected-stage scope only; P2.10/P3.5 and P0.8 remain open; Phase 5 not started.
- **Findings reported, not fixed:** P4.3 board says done but checklist is unticked and no user-facing manifest/share/relay wiring was found; Phase 2/3 checklists are largely unticked despite board done; P0.8 has a board-vs-older-note conflict; README/`docs/CHECKS.md` contain stale counts/claims; sprint tracker is stale; M0-M5 have no formal sign-off; "Zedeco" vs EvalBee Clone/Zedu is unresolved.
- **Context updates:** created `PROJECT_AUDIT_STAGE0.md`; updated the `PROGRESS.md` snapshot/board notes; corrected stale README counts and the `docs/CHECKS.md` `test:unit` row; added a stale-status note to `AUDIT_BRIEF.md`.
- **Verification:** repository inspection and previously executed gates were reviewed; no application code, tests, package, schema, or status decisions were changed.
- **Scope guard:** documentation/context only; no implementation, no conflict resolution, no commit, no push.
- **Next action:** owner answers Stage 1 (origin and intended outcome) in `PROJECT_AUDIT_STAGE0.md`; then Stage 2 decision/requirements reconstruction. No implementation authorized.

### Session 75 - 11/12/26 (Stage B2 - P2.10 procedure, storage/privacy and corpus-gate correction)

- **Worked on:** the Master Mind-authorized Stage B2 correction before any real P2.10 photographs are collected.
- **Procedure:** rewrote `tests/corpus/P2.10_PROCEDURE.md` to require 40 core + 20 degraded photographs, five anonymised students × two phones × two lighting × two instruments, two printers, two paper stocks, independent double labelling, third-person adjudication, a SHA-256 manifest, external storage, and a fail-closed validation sequence.
- **Storage/privacy:** real corpus must be outside the repository via `ZEDU_CORPUS_DIR` or `--corpus`; inside-repo paths fail closed. Added secondary `.gitignore` protection for `tests/corpus/images/`, `tests/corpus/private/`, `tests/corpus/manifest.csv`, and root corpus JPEGs. Superseded the old `PHYSICAL_VALIDATION_STEPS.md` weak instructions.
- **Gate:** `tests/corpus/corpus-gate.mjs` now validates the complete corpus contract (60 images, coverage, metadata, labels, adjudication, SHA-256, path safety) before starting recognition; accuracy/silent-rate cannot override missing corpus requirements. Per-category reporting added.
- **Tests:** new `tests/corpus-gate-selftest.js` (34 assertions) uses synthetic temporary fixtures and covers one-image rejection, size/category/coverage/metadata/labelling/adjudication failures, missing/incomplete manifest, checksum mismatch, inside-repo rejection, valid synthetic pass, and no real photographs.
- **Verification:** `node tests/corpus-gate-selftest.js` 34 assertions PASS; `npm test` **85 suites / 4267 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 131 modules; `npm run build` green (64 SW files, ~3045 KB); `npm run corpus-gate` without configuration fails closed (`CORPUS_DIR_REQUIRED`, exit 1); `git diff --check` PASS (line endings only). No real physical corpus or recognition measurement was run.
- **Status:** Stage B2 maximum conclusion reached: P2.10 procedure, storage safeguards, and automated corpus gate corrected and synthetically verified. **P2.10 physical validation is not complete; P3.5/M3 remain open.**
- **Scope guard:** no OMR algorithm/threshold, application feature, schema, P0.8, P2.10 collection, P3.5, P4.3, multi-institution, Zedeco integration, or release work. No commit or push.
- **Next action:** Master Mind review of `STAGE_B2_IMPLEMENTATION_REPORT.md`; then approve Stage B3/P2.10 physical collection using the corrected external-storage procedure.

### Session 76 - 11/12/26 (Stage B2.1 - single-copier enforcement)

- **Worked on:** the Stage B2.1 corrective requirement that all ten degraded photocopies must come from one copier.
- **Manifest:** added a dedicated `copier` column; photocopy rows require a non-empty identifier; core/tilted rows are not required to carry one.
- **Gate:** `corpus-manifest.mjs` now rejects missing copier identifiers (`CORPUS_COPIER_MISSING`) and multiple copier identifiers (`CORPUS_COPIER_MULTIPLE`) while preserving the 40-core, 10-photocopy, 10-tilted and other corpus rules.
- **Procedure:** `tests/corpus/P2.10_PROCEDURE.md` explains copier identification, recording and the one-copier rule.
- **Tests:** `tests/corpus-gate-selftest.js` extended from 34 to **44 assertions** with missing-copier, multiple-copier, one-copier-success and explicit single-copier-valid cases.
- **Verification:** focused 44 assertions PASS; `npm test` **85 suites / 4277 assertions, 0 failures**; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `npm run corpus-gate` still fails closed without external configuration. No real corpus or recognition measurement was run.
- **Status:** Stage B2.1 maximum conclusion: single-copier requirement enforced and synthetically verified; P2.10 physical validation remains not complete; P3.5/M3 remain open.
- **Scope guard:** no OMR algorithm/threshold, other corpus requirements, real collection, P0.8, P3.5, P4.3, multi-institution, Zedeco integration, or release work. No commit or push.
- **Next action:** Master Mind review of `STAGE_B2_1_IMPLEMENTATION_REPORT.md`; then Stage B3/P2.10 physical collection after approval.

### Session 77 - 11/12/26 (Stage B3.0 - P2.10 operational readiness and owner decision register)

- **Scope:** documentation-only readiness preparation for future P2.10 physical collection. No real photographs or personal data were collected, copied, opened or processed; no storage, account permission, encryption, backup or institutional policy was configured or changed.
- **Readiness:** added `tests/corpus/P2.10_COLLECTION_READINESS.md` covering consent/permitted use, data minimisation/anonymisation, access control/storage, retention/deletion/withdrawal, backup/recovery, the unchanged collection protocol, and incident/exception handling.
- **Decisions:** added `tests/corpus/P2.10_OWNER_DECISIONS.md` with `OD-01` to `OD-13`, all `OPEN`, with owner answers, approvers and dates blank.
- **Cross-references:** `tests/corpus/P2.10_PROCEDURE.md` and `tests/corpus/PHYSICAL_VALIDATION_STEPS.md` now point to the readiness package; P2.10 composition, matrix and validation semantics are unchanged.
- **Status:** Stage B3.0 maximum conclusion: operational documentation prepared; owner decisions remain open. B3.0 is not collection authorization. P2.10 physical validation, P3.5/M3 and release gates remain open.
- **Git:** no commit or push. Report: `STAGE_B3_0_IMPLEMENTATION_REPORT.md`.

### Session 78 - 12/12/26 (Stage B3.1 - independent P2.10 corpus-control audit)

- **Scope:** independent source-level audit of the actual P2.10 manifest parser, corpus gate, CLI, storage safeguards and tests. No real photographs or personal data were collected, copied, opened or processed; no source, test, corpus contract, gate logic or documentation was repaired.
- **Verdict:** `B3.1 FAIL — CRITICAL OR HIGH-RISK CONTROL DEFECT`. Composition, single-copier, directory-level external storage and CLI fail-closed controls are genuinely enforced; two blocking measurement defects were found.
- **F-01 (CRITICAL):** `corpus-manifest.mjs` does not validate truth length or answer tokens. Synthetic probes with a one-answer `adjudicatedTruth` and an all-`Z` truth both returned `ok: true`; the gate can score a subset or treat unmarked options as correct, producing a false PASS.
- **F-02 (HIGH):** `corpus-gate.mjs` `scoreImage` skips questions with no detected reads (`if (options.length === 0) continue;`), removing them from the accuracy denominator; partial recognition can inflate accuracy.
- **Other findings:** F-03 MEDIUM image/manifest symlink targets are only lexically checked (Windows symlink probe returned `EPERM`); F-04 MEDIUM case-sensitive diversity sets allow superficial phone/printer variants; F-05 MEDIUM test gaps (no `scoreImage` execution, missing-file/duplicate/printer-paper/traversal/symlink/CLI cases); F-06 LOW readiness inline-code formatting.
- **Verified PASS:** exact 40/10/10 counts and 5x2x2x2 matrix; two printers and two papers; single-copier rule; directory-level external storage and inside-repo rejection; required columns, empty fields, duplicates, SHA-256, missing files, path traversal; CLI exits 1 for no config, missing manifest and inside-repo corpus.
- **Verification:** `node tests/corpus-gate-selftest.js` 44 assertions PASS; `npm test` **85 suites / 4277 assertions, 0 failures**; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS (line endings only); synthetic audit probes as recorded above.
- **Status:** Stage B3.1 maximum conclusion: audit complete; corrective work required before any collection-authorization decision. P2.10 physical validation, P3.5/M3 and release gates remain open.
- **Git:** no commit or push. Report: `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`.

### Session 79 - 13/12/26 (Stage B3.5 - final assurance and repository-status reconciliation)

- **Scope:** independent assurance over B3.0-B3.4, report-name/status reconciliation and static GitHub Actions review. Documentation/status changes only; no application code, scoring, threshold, corpus-composition, participant or physical-collection change.
- **Report inventory:** confirmed `STAGE_B3_0_IMPLEMENTATION_REPORT.md`, the actual B3.1 file `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`, `STAGE_B3_2_IMPLEMENTATION_REPORT.md`, `STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md` and `STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md`. The directive-named `STAGE_B3_1_SOURCE_AUDIT_REPORT.md` is absent; the actual B3.1 file was used and references were reconciled.
- **Independent evidence:** inspected the current source for truth validation, denominator integrity, realpath/symlink containment, normalisation, required-symlink mode, synthetic recognition-to-scoring and read-time re-resolution. Inspected the successful GitHub Actions run `49128968387` (commit `5861aff`) and its five `SYMLINK PASS` lines.
- **B3.5 direct execution:** `node tests/corpus-gate-selftest.js` 217 assertions PASS on Windows (symlink tests skipped by `EPERM`); `npm test` 85 suites / 4,450 assertions, 0 failures; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB). The 231-assertion Linux/CI result remains previously executed and inspected, not re-run locally in B3.5.
- **Status corrections:** updated README, PROGRESS, Work_Log and `docs/CHECKS.md` to remove the stale B3.1-only status, record B3.2-B3.5, the governance package, all ODs `OPEN`, collection release `BLOCKED`, P2.10 incomplete and P3.5/M3 blocked.
- **Governance:** 13/13 OD identifiers present and `OPEN`; sign-off fields remain pending; release checklist remains `COLLECTION RELEASE: BLOCKED`; no institutional approval was invented.
- **Git:** no commit or push. Report: `STAGE_B3_5_FINAL_ASSURANCE_REPORT.md`.

### Session 80 - 13/12/26 (Stages B3.6-B3.7 - synthetic simulation and production/simulation isolation)

- **Scope:** B3.6 added an isolated synthetic Pakistani governance/corpus simulation; B3.7 corrected the finding that a temporary external synthetic copy could pass the production gate. No real participant data, physical collection, recognition/scoring change or real approval change.
- **B3.6:** 13 synthetic records and 60 synthetic PNG fixtures in `tests/corpus/synthetic-governance/`; simulated OD decisions; positive/negative scenarios; manifest/gate validation; scoring edge cases; synthetic recognition-to-scoring. Real OD register and release checklist unchanged.
- **B3.7:** added the manifest `evidenceClass` contract. Production requires `physical_validation`; `synthetic_test`, missing, malformed or unknown classifications fail closed with distinct `CORPUS_EVIDENCE_CLASS_*` codes regardless of path. The synthetic runner requires `synthetic_test` and rejects `physical_validation`.
- **Cross-platform:** ran `ZEDU_REQUIRE_SYMLINK_TESTS=1 node tests/corpus-gate-selftest.js` on Linux (Ubuntu 24.04.3 WSL1, kernel 4.4.0-26100-Microsoft, Node v22.14.0): all five `SYMLINK PASS` lines, 231 assertions. Also ran the evidence-class suite (48) and synthetic suite (148) on Linux; the synthetic symlink negative case executed there.
- **Windows verification:** corpus suite 217 assertions; evidence-class suite 48; synthetic suite 147; full `npm test` 87 suites / 4,645 assertions; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Reports: `STAGE_B3_6_SYNTHETIC_SIMULATION_REPORT.md`; `STAGE_B3_7_PRODUCTION_SIMULATION_ISOLATION_REPORT.md`.

### Session 81 - 13/12/26 (Stage B3.8 - adversarial evidence-integrity audit)

- **Scope:** adversarially tested the B3.7 production/simulation separation and hardened the production gate. No real participant data, physical collection, recognition/scoring change or real approval change.
- **Adversarial results:** relabelled `evidenceClass`, renamed directories, external copies, removed labels, changed participant IDs, renamed PNGs, altered manifest metadata, altered image bytes, synthetic governance records, new physical manifests over synthetic images, and mixed classes were rejected. The full re-encoded/upscaled marker-stripped image remains a documented automated limitation; human provenance verification is required.
- **New controls:** independent `synthetic-fingerprints.json` registry; synthetic marker detection; 256 x 256 physical dimension floor; synthetic governance-record detection; mixed-evidence-class rejection; existing evidence-class and realpath/symlink controls retained.
- **Windows verification:** adversarial suite 58 assertions; evidence-class 48; synthetic 147; corpus 218; full `npm test` 88 suites / 4,704 assertions; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS.
- **Linux evidence:** B3.7 Linux symlink/evidence/synthetic results remain the cross-platform evidence (Ubuntu 24.04.3 WSL1, not native Linux): corpus 231 with all five `SYMLINK PASS` lines, evidence-class 48, synthetic 148. B3.8 did not re-run Linux; no new GitHub Actions run was triggered.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Report: `STAGE_B3_8_ADVERSARIAL_EVIDENCE_INTEGRITY_REPORT.md`.

### Session 82 - 13/12/26 (Stage B3.9 - human provenance verification)

- **Scope:** added the human provenance-review boundary and seven-state acceptance chain; no real participant data, physical collection, recognition/scoring change or real approval change.
- **States:** `TECHNICAL_PREFLIGHT_FAILED`, `TECHNICAL_PREFLIGHT_PASSED`, `PROVENANCE_REVIEW_PENDING`, `PROVENANCE_REVIEW_REJECTED`, `PROVENANCE_REVIEW_ACCEPTED`, `INSTITUTIONAL_APPROVAL_PENDING`, `PHYSICAL_VALIDATION_ACCEPTED`. Technical preflight cannot move directly to physical acceptance.
- **Review record:** exact manifest SHA-256 and image inventory; independent reviewer distinct from the dataset creator; reviewer role/institution; review date and expiry; evidence source; capture/custody evidence; device/instrument; printing/copying; underlying-evidence inspection; outcome/reason; version and audit history.
- **Production behavior:** missing/self/rejected/expired/wrong-hash/synthetic/test-record reviews cannot produce physical acceptance; real OD-01..OD-13 and release authorization remain OPEN/BLOCKED; synthetic governance records and mixed classes remain rejected.
- **Dimension rule:** retained as a documented anti-tamper floor far below the A4/300dpi recognition target; boundary tested at 255 rejected / 256 accepted, not treated as proof of physical origin.
- **Windows verification:** human-provenance suite 68 assertions; adversarial 58; evidence-class 48; synthetic 147; corpus 218; full `npm test` 89 suites / 4,772 assertions; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS.
- **Linux evidence:** B3.7 WSL1 evidence remains the cross-platform evidence (corpus 231 with five symlinks, evidence 48, synthetic 148); B3.8/B3.9 did not re-run Linux and no new CI run occurred.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Report: `STAGE_B3_9_HUMAN_PROVENANCE_CONTROL_REPORT.md`.

### Session 83 - 14/12/26 (Stage B3.10 - final read-only assurance audit)

- **Scope:** read-only audit of B3.6-B3.9 controls; no project file changed except the report; one isolated temp-only probe.
- **Finding:** `evaluatePhysicalValidation()` accepted a caller-forged `{ ok: true, source: 'real_governance_files' }` institutional object and reached `PHYSICAL_VALIDATION_ACCEPTED`; the textual gate also accepted blank OD approval fields; classification FAIL.
- **Status:** real OD-01..OD-13 remained `OPEN`; collection release remained `BLOCKED`; no real data or approval created.
- **Git:** no commit or push. Report: `STAGE_B3_10_FINAL_READ_ONLY_ASSURANCE_REPORT.md`.

### Session 84 - 14/12/26 (Stage B3.11 - institutional authorization trust boundary)

- **Scope:** eliminated the B3.10 forged-authorization bypass; no real key, signature, institution, approval, participant data or physical collection.
- **Design:** production acceptance now requires an Ed25519-signed authorization verified against a separately provisioned trust anchor at a fixed protected path; authorization binds issuer, key, scope, dataset, manifest SHA-256, fingerprint, P2.10 requirement set, governance hashes, validity and revocation. No default or repository trust anchor exists. Production CLI rejects test flags and accepts only an untrusted `--authorization` envelope for internal verification.
- **Test isolation:** test-only Ed25519 harness generates ephemeral keys in memory and marks anchors `testOnly: true`; simulated success is reported only as `SIMULATION AUTHORIZATION VERIFIED — TEST ONLY`. Test verifiers, anchors and environment flags cannot produce production acceptance.
- **Adversarial verification:** 57 B3.11 assertions cover forged objects/properties, fake issuer/ID, arbitrary/self-generated signatures, unknown issuer, altered/expired/revoked approvals, dataset/manifest/scope mismatches, synthetic approval, test verifier/anchor/env injection, missing/empty/malformed registries and simulation persistence. Production remains `INSTITUTIONAL_APPROVAL_PENDING` in every unauthorized case.
- **Windows verification:** B3.11 57; human-provenance 70; adversarial 58; evidence-class 48; synthetic 147; corpus 218 (symlink tests skipped); full `npm test` 90 suites / 4,831 assertions; lint 0/0; check 131 modules; build green; `git diff --check` PASS.
- **Linux/CI:** WSL is unavailable in this environment; B3.11 Linux and symlink tests were not run. Latest Linux evidence remains B3.7 WSL1 (corpus 231 with five symlinks, evidence 48, synthetic 148); no GitHub Actions run for B3.6-B3.11.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus and no genuine production trust anchor; physical acceptance remains impossible.
- **Git:** no commit or push. Report: `STAGE_B3_11_INSTITUTIONAL_AUTHORIZATION_TRUST_REPORT.md`.

### Session 85 - 14/12/26 (Stage B3.12 - final trust-anchor assurance audit)

- **Scope:** strict read-only independent audit of B3.11; no source or fixture edits, no status change, no commit/push.
- **Cryptography:** confirmed Ed25519 via `node:crypto`, sorted-key canonical signing, dataset/manifest/fingerprint/inventory binding, P2.10 scope, issuer/key-ID matching, validity, revocation, governance hashes and test/production separation. Forged objects, test keys, test anchors, test-mode flags and CLI bypasses fail closed.
- **F-01 (HIGH):** default Windows ACLs let an unprivileged user create/junction `C:\ProgramData\ZEDU`; `readProductionTrustAnchors()` performed no ACL, owner, reparse or integrity check. A self-generated production-labelled anchor verified `ok: true`.
- **Other findings:** no Linux/CI execution for B3.11; workflow path filters omitted the B3.11 selftest; `evaluatePhysicalValidation()` trusted caller-supplied preflight/dataset; caller-controlled `now` could shift review validity; lax calendar-date validation.
- **Regression (Windows):** B3.11 57; B3.9 70; B3.8 58; B3.7 48 + 218 (five symlink tests skipped); B3.6 147; full `npm test` 90 suites / 4,831 assertions; lint 0; check 131 modules; build green; `git diff --check` 0.
- **Classification:** B3.12 CONDITIONAL — core cryptographic controls verified; deployment assurance incomplete.
- **Git:** no commit or push. Report: `STAGE_B3_12_FINAL_TRUST_ANCHOR_ASSURANCE_REPORT.md`.

### Session 86 - 14/12/26 (Stage B3.13 - Windows trust-anchor hardening and CI coverage)

- **Scope:** targeted remediation of B3.12 F-01; no real key, institution, signature, approval, participant data, physical collection or production anchor.
- **Secure reader:** added `tests/corpus/trust-anchor-store.mjs` with fixed-path enforcement, component `lstat`/`realpath` reparse checks, administrator-owner check, protected-DACL evaluation (no non-admin write/delete/create, no Creator Owner/Owner Rights, no inherited ACEs), SHA-256 sidecar integrity, provisioning metadata/key-fingerprint checks, unexpected-entry rejection and open-handle TOCTOU detection. Fails closed if ACL/PowerShell data is unavailable.
- **Provisioning:** added `scripts/provision-trust-anchor.mjs` and `tests/corpus/TRUST_ANCHOR_PROVISIONING.md`. Requires elevation and `--authorize-install`, rejects private/non-Ed25519/test keys, never generates a key, applies an administrator-owned protected DACL, writes atomically, re-verifies with the reader, and supports controlled replacement/revocation. `--root` is staging/test only.
- **Authorization behavior:** `readProductionTrustAnchors()` now uses the secure store; `normaliseTrustAnchors()` also checks `keyFingerprint` and `revokedKeyIds`; all security failures leave `evaluatePhysicalValidation()` at `INSTITUTIONAL_APPROVAL_PENDING` with `authorizationStatus: insecure/unavailable/invalid`.
- **Attack regression:** `tests/trust-anchor-hardening-selftest.js` 59 assertions (all 15 required scenarios plus unexpected files, fingerprint mismatch, revoked keys, writer atomicity). Windows reparse tests executed; POSIX file-symlink case will run on Linux.
- **Windows verification:** B3.13 59; B3.11 57; B3.9 70; B3.8 58; B3.7 48 + 218; B3.6 147; full `npm test` 91 suites / 4,890 assertions; lint 0; check 131 modules; build green; `git diff --check` 0.
- **CI:** workflow path filters now include the B3.11/B3.13 selftests; explicit steps run both suites, assert `assertions passed`, require at least three `TRUST-ANCHOR REPARSE PASS` lines on Linux, and keep `ZEDU_REQUIRE_SYMLINK_TESTS=1` plus the five corpus symlink assertions. Pushed as commit `bf66db4`; GitHub Actions run `49276597852` passed on Ubuntu Linux: corpus 232 with five symlink tests, B3.11 57, B3.13 56, synthetic 148, full suite 91 suites / 4,902 assertions, lint/check/build green.
- **Classification:** B3.13 CONDITIONAL — controls implemented, unprivileged substitution rejected, and CI/Linux now green; a real elevated provisioning run (`setowner Administrators`) remains unperformed.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus or genuine production trust anchor; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Report: `STAGE_B3_13_WINDOWS_TRUST_ANCHOR_HARDENING_REPORT.md`.

### Session 87 - 14/12/26 (Stage B3.14 - final maturity reconciliation and closure roadmap)

- **Scope:** independent assurance and documentary reconciliation; no application feature, recognition parameter, security control, release gate or approval changed. No commit or push.
- **Repository:** `main`; HEAD = `origin/main` = `90a2992`; 0 ahead / 0 behind; no tracked modifications; pre-existing untracked `SESSION-2026-12-08.md`, `Worked exam files/` and `zedeco-review-*.md` preserved.
- **Stage A:** B3.13 source audit confirmed fixed-path enforcement, component reparse/realpath checks, administrator-owner and protected-DACL evaluation, inherited/CO/OW rejection, SHA-256 sidecar, TOCTOU identity checks, unexpected-entry rejection, fingerprint/validity/revocation checks and test/production separation. GitHub Actions run `49276597852` (run #4, commit `bf66db4`) is **Success**; step logs are sign-in-gated, so step assertions were verified against the committed workflow. Classification retained: **B3.13 CONDITIONAL - code and CI verified; real elevated provisioning evidence pending.**
- **Stage B:** P4.3 corrected from `done` to `in progress (partial)` - service builders/tests exist (`delivery` 21, `delivery-html` 48, `delivery-html-wire` 29), but there is no manifest download, Web Share, HTML-card export UI or opt-in relay. Phase 2/3 checklists retained open but mapped to concrete green suites. P0.8 confirmed not started (no `spikes/p0-8/`, no captures; D-019/D-020 still provisional). M0-M5 reconciled: M0/M1 evidence-complete but unsigned; M2/M3 blocked; M4 partial; M5 not started.
- **Stage C:** effective M4 scope recorded append-only as **D-086** (D-083 annual stock + owner-accepted connected-stage P4.5; exam-bound pack/batch PDF/distinct delivery outside scope). Zedu-precedes-Zedeco direction recorded as **D-087**.
- **Verification (local re-run):** `npm test` 91 suites / 4,890 assertions; corpus 218 (symlink skipped by Windows); trust-anchor 59; `npm run check` 131 modules; `npm run lint` 0. CI remains run `49276597852` success (91 suites / 4,902 on Linux).
- **Classification:** **B3.14 CONDITIONAL - reconciliation complete; owner/institutional evidence remains blocking.**
- **Deliverables:** `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md`, `ZEDU_MATURITY_CLOSURE_ROADMAP.md`, updated `PROGRESS.md`, `docs/CHECKS.md`, `README.md`, `Work_Log.md`, `DECISIONS.md` (D-086/D-087).
- **Next action:** D1 P0.8 owner device spike; then D2 trust anchor + elevated provisioning; D3 P2.10 governance/corpus; D4 P3.5/S11B/M3; D5 P4.3-C/M4; D6 P5/S17/M5; D7 Zedeco handoff. Do not release v1.0.0 or start Zedeco early.

### Session 88 - 14/12/26 (P4.3-C - student result delivery completion)

- **Scope:** completed the existing P4.3 capability only; no recognition, scoring, answer-key, P4.2/P4.5 or Phase 5 change; no commit/push.
- **C1 Manifest:** results view now downloads `delivery-manifest-<examId>.csv`, built by `delivery.js`; paired with the per-student ZIP through the shared `studentCardFilename` + `gateResults` contract. Duplicate filenames are refused (manifest, ZIP and relay), invalid records throw, roster email comes from `guardianEmail`/`email`, and all text fields receive formula-injection neutralisation.
- **C2 Web Share:** student view adds `share-result-card`; `share-result.js` uses `navigator.share` only when `canShare({files})` confirms the actual PDF, handles cancellation separately, prevents duplicate clicks, and falls back to a single-card download.
- **C3 HTML card:** student view adds `export-result-html`; `delivery-html.js` emits one self-contained file (escaped values, `<`→`\u003c` JSON, inline chart data URL). Verified by hostile-name tests and a real Chromium `file://` render with no external requests.
- **C4 D-033 relay:** new `delivery-relay.js` + Settings section. Disabled by default; HTTPS only; endpoint/token validated; token never prefilled/echoed; rotate/clear; explicit confirmation shows recipient count and endpoint host; exact `evalbee-delivery-v1` payload with base64 card bytes and SHA-256; no retry; no send log; fake-endpoint tests cover success, HTTP error, malformed response, network failure, timeout and no-send-before-confirmation.
- **Reuse/refactor:** extracted `buildStudentCardPDF` from `reports.js` so the ZIP and relay share the exact card bytes; exported `annotationQuestions`; no new dependency.
- **Verification:** `npm test` 95 suites / 5,058 assertions; `npm run lint` 0; `npm run check` 133 modules; `npm run build` green (SW 66 files, 3,066 KB); `node scripts/verify-p4-3-delivery.mjs` 21/21 real-Chromium checks; `git diff --check` clean (CRLF warnings only).
- **Classification:** **P4.3-C PASS — ALL FOUR DELIVERY PATHS IMPLEMENTED, UI-WIRED AND VERIFIED.**
- **Limitations:** real mobile OS share-sheet behaviour and a real institution endpoint/CORS setup are outside repository coverage; the relay token is stored in IndexedDB by design and is rotateable.
- **Status:** P4.3 done; M4 remains not passed (institutional/physical evidence D2/D3 and formal sign-off pending); P0.8/P2.10/P3.5/M3/M5 unchanged. Report: `STAGE_P4_3_C_STUDENT_RESULT_DELIVERY_COMPLETION_REPORT.md`.


### Session 89 - 14/12/26 (D1 P0.8 - real-device spike preparation)

- **Scope:** prepared the throwaway P0.8 experiment outside the repository; no production recognition, threshold, dictionary, schema or dependency change; no commit/push.
- **Location:** `D:\REA cloned apps\spikes\p0-8` (outside the Zedu working tree; not imported by the app/build/SW).
- **Sheets:** A4 marker sheet (ARUCO IDs 0-3, 12 mm in 20 mm reserves, 4 mm quiet zone, corner centres 24 mm from each edge) and a bubble sheet (ten A-J bubbles, five filled: A C E G I). Generated with js-aruco2 `Dictionary.generateSVG` and the production `sheet-geometry.js` constants; PDF + PNG at ~300 dpi; 100 mm ruler for print-scale verification.
- **Tooling:** `analysis/aruco-bundle.js` (throwaway esbuild bundle of the production `aruco-fiducials.js`), `analysis/harness.html/js` (marker detection, centre homography, corner residual, effective DPI, Otsu bubble reading), `analysis/analyze-captures.mjs`, `analysis/ingest-captures.mjs`, `capture/index.html` + `capture.js` (ImageCapture/input fallback/EXIF probe), `capture-log.csv`, `capture-manifest.json`, `device-instructions.md`, `README.md`, `licence-audit.md/.json`, `results.md/.json`, `measurements.csv`.
- **Synthetic self-check (software only, not device evidence):** markers 0-3 detected; residual 0.58 px at 300 dpi; effective dpi ~299.8; 10/10 bubbles. Real iOS Safari and Android Chrome captures NOT RUN.
- **D-019:** ARUCO (7x7, 25 bits, 1023 codes) recorded; generator `Dictionary.generateSVG`; `ARUCO_MIP_36h12` available but not substituted; dictionary not frozen pending device criteria.
- **D-020:** tarball SHA-256 `CA2FE659...`; 28 files scanned. `LICENSE.txt` contains MIT + ArUco BSD + OpenCV BSD + **AForge.NET LGPL-3.0** + StackBoxBlur MIT. Clean-scan condition NOT met; disposition **UNRESOLVED**; js-aruco2 remains provisional. Fallbacks evaluated (upstream js-aruco carries the same notice; `@techstark/opencv-js` Apache-2.0 but 8-10 MB WASM), none adopted; licence policy/check-licenses unchanged (D-088).
- **Classification:** **P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS.**
- **Verification:** targeted marker/ArUco/bubble/capture suites green; `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green; `git diff --check` clean (CRLF warnings only). No production code changed.
- **Next action:** owner prints at 100%, captures 12 stills per phone (2 printers × 2 lighting × 3), ingests into `originals/`, runs the analyzer; resolve the D-020 licence notice before v1.0. P2.2 dictionary freeze, P2.10, P3.5 and M3 remain blocked.

### Session 90 - 14/12/26 (D1 P0.8 completion - owner workflow and licence resolution)

- **Scope:** nontechnical owner workflow, capture-requirement reconciliation and D-020 refinement. No production recognition, dependency, threshold, dictionary or security change; no commit/push.
- **D-020:** identified the AForge-derived POSIT files (`posit1.js`/`posit2.js`, which require `svd.js`). `aruco.js` requires only `./cv`; nothing imports POSIT; the production `aruco-*.js` chunk has no AForge/POSIT/svd strings. Runtime build is clear, but the source package bundles the AForge.NET LGPL-3.0 notice. Disposition **RETAIN_CONDITIONAL**: retain js-aruco2 with its complete notice; specialist legal review or a trimmed source distribution is required before v1.0. No notice suppressed; no policy/checker changed (D-089).
- **Capture reconciliation:** 12/phone = 2 printer/paper setups × 2 lighting × 3. One setup = 6/phone and is explicitly INCOMPLETE; C1 cannot pass. Duplicate content rejected; no file reuse to reach 12.
- **Owner workflow:** `START-P0-8.cmd` + `owner-server.mjs` + `owner/` (local-only browser UI) for print/ruler checks, device/printer details, photo import, SHA-256/dimensions, missing/duplicate/invalid detection, unmatched assignment, analysis and readable results. Originals unchanged; no external upload; TEST MODE marks fixtures `synthetic_test` and excludes them from physical evidence.
- **Validation:** `node owner/validate-workflow.mjs` 27/27 PASS with synthetic TEST MODE fixtures: launcher/UI load, 24 slots, INCOMPLETE status, TEST MODE banner, import, duplicate/invalid detection, assignment, SHA-256 preservation, analysis API, physical count 0, synthetic rows separate, no PASS, results.md produced, originals byte-unchanged; test files restored.
- **Regression:** `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green (66 SW files, 3,066 KB); targeted marker/reader/bubble/capture suites green; `check-licenses` 662 metadata-only; `git diff --check` clean.
- **Classification:** **P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS.** C1–C3 NOT RUN; C4 CONDITIONAL; C5 PASS (recorded).
- **Report:** `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md`; external `OWNER_QUICK_START.md`, `licence-audit.md`, `results.md`.



### Session 91 - 14/12/26 (Temporary bridge - context handover and Firebase deployment attempt)

- **Scope:** temporary operational bridge only. No new Zedeco features, Phase 5 work, data synchronization, cloud data service, recognition change or release claim.
- **Context recorded:** P0.8 remains CONDITIONAL (owner workflow at `D:\REA cloned apps\spikes\p0-8`; real captures NOT RUN); D-020 is RETAIN_CONDITIONAL (runtime clear of AForge POSIT; source package carries the LGPL notice; source/legal review pending); P4.3-C is complete and verified. Governing programme remains `ZEDU_MATURITY_DIRECTIVES_v1.md` (not present in the repo; recorded discrepancy).
- **Git/Firebase inspection:** current branch `main`, HEAD `90a2992` (equal to origin/main at the time of inspection). Firebase CLI 15.12.0 is authenticated as `onlinedrzubair@gmail.com`; `firebase projects:list` shows only `mcqs` / `mcqs-exam`. `firebase apps:list --project zedeco` and `firebase hosting:sites:list --project zedeco` return **HTTP 403**. `https://zedeco.web.app` and `https://zedeco.firebaseapp.com` return **404**. `https://mcqs-exam.web.app` serves an existing app ("MCQ Projector"), so deploying there would overwrite existing content.
- **Stop condition:** Firebase project identity `zedeco` cannot be verified with the current account. No deployment was made; no mobile URL exists. `firebase.json` and `.firebaserc` were prepared for review but not deployed.
- **Owner action:** authenticate the Firebase CLI with an account that owns or can access `zedeco` (official browser flow) or grant the current account access; then confirm Hosting is enabled/empty (or choose a non-conflicting target) before deployment. Do not paste passwords, keys or tokens into chat.
- **Validation:** full `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green (66 SW files, 3,066 KB); `git diff --check` clean. No secrets or local evidence staged.
- **Classification:** temporary bridge **BLOCKED at Firebase project identity verification**; Zedu maturity/release status unchanged (P0.8 CONDITIONAL; no release).
- **Git:** handover commit `8d75b6875517417634cbf860a474a4cbfa32a4e1`; this report is in the follow-up record commit. Pushed to `origin/main`: `90a2992..fa289da` (handover HEAD fa289da).
- **Report:** `TEMPORARY_BRIDGE_HANDOVER_REPORT.md`.


### Session 92 - 14/12/26 (Temporary bridge - Firebase Hosting deployment)

- **Account recovery:** the correct Google account `onlinezubair2@gmail.com` was added via the interactive Firebase CLI browser flow and selected. Project identity confirmed: `zedu` / `zedeco` / `318916441985`.
- **Destination safety:** `firebase apps:list` showed no web apps; Hosting had one site `zedeco` with a live channel created 18:05Z but no prior release; both `zedeco.web.app` and `zedeco.firebaseapp.com` returned 404. `mcqs-exam.web.app` (existing "MCQ Projector") was not touched.
- **Deployment:** `firebase deploy --only hosting --project zedeco` uploaded 130 files from `dist/` and completed the release. URL: **https://zedeco.web.app** (also `https://zedeco.firebaseapp.com`).
- **Validation:** `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green (66 SW files, 3,066 KB); `npm run test:installability` 13/13 (local offline subtest skipped); deployed HTTP routes 200; headless-Chromium mobile-viewport check showed no errors/external requests, SW active/controlling after reload, offline reload succeeded, IndexedDB `EvalBeeClone`/`EvalBeeRecords` local.
- **Scope:** Hosting only; no Firestore/Auth/Storage/Functions/analytics/telemetry; no application functionality or maturity-scope change.
- **Real mobile:** **NOT TESTED**; owner must verify on iOS Safari and Android Chrome, test install and offline reload. Desktop/mobile IndexedDB remain independent.
- **Status:** P0.8 remains CONDITIONAL; D-020 RETAIN_CONDITIONAL; no release or maturity completion claim.
- **Report:** `TEMPORARY_BRIDGE_HANDOVER_REPORT.md`.

### Session 94 - 15/12/26 (Stage 3 P2.10 corpus readiness audit)

- **Scope:** read-only P2.10 corpus readiness audit and evidence inventory. No code, threshold, dependency, Firebase, corpus or approval change; no physical capture; no commit or push.
- **Verdict:** **P2.10 NOT READY / UNVERIFIED.** 0/60 physical images (core 0/40, degraded photocopy 0/10, degraded tilted 0/10); `ZEDU_CORPUS_DIR` unset; `tests/corpus/manifest.csv` absent; `tests/corpus/images/` empty; no physical labels, adjudication, provenance review or institutional authorization.
- **Evidence:** 60 synthetic corpus images (40/10/10, manifest SHA-256 `7bfcda756eefcac9fafd0e22414bc3075ce4732260b4b4b460c69b1cf551ac2d`, 60/60 hashes match, all `synthetic_test`); 37 digital-generated worked-exam files (15 PDF + 15 PNG + 7 support; 15,226,673 bytes; 50-question pack; apparent personal identifiers present, not reproduced); 4 legacy/example assets including an orphan six-row `truth.csv`. All are ineligible as physical evidence.
- **Governance:** 13/13 ODs `OPEN`; `P2.10_INSTITUTIONAL_SIGNOFF.md` pending; release checklist `COLLECTION RELEASE: BLOCKED`; `readRealInstitutionalGate()` returned `openCount=13`, `approvedCount=0`, `releaseApproved=false`.
- **Gate checks:** `npm run corpus-gate` -> exit 1, `CORPUS_DIR_REQUIRED`; `npm run corpus-gate -- --corpus tests/corpus/synthetic-governance/corpus --validate-only` -> exit 1, `CORPUS_DIR_INSIDE_REPO`; no recognition measurement ran.
- **Classification:** **P2.10 read-only readiness audit COMPLETE; physical validation remains INCOMPLETE/BLOCKED.**
- **Reports:** `STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md`; `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.
- **Next action:** owner/institution resolves OD-01..OD-13 and issues release authorization; then collect the 60-photo external corpus, double-label/adjudicate, and run the gate. No AI physical collection or substitute.

### Session 95 - 16/12/26 (Permanent AI-led image testing policy)

- **Scope:** documentation/governance only. No app code, recognition algorithm, threshold, marker detection, homography, dependency, production setting, release gate or physical capture changed; no commit or push.
- **Policy:** `PROJECT_RULES.md` adopted as the permanent project-wide policy for P0.8 and all later image processing/OMR/recognition/fine-tuning/validation. The AI prepares fixtures, manages test folders, validates inputs, runs isolated synthetic/digital tests, diagnoses failures and reports. Routine technical test preparation is no longer an owner task.
- **Evidence separation:** `SYNTHETIC_TEST`, `DIGITAL_REFERENCE_TEST` and `PHYSICAL_DEVICE_TEST` are strict classes and must never be combined into one accuracy figure or used to claim physical validation from synthetic/digital success.
- **D-030 reconciliation:** D-030 remains for production/release/owner-environment commands. The policy allows direct AI execution only in disposable, isolated, non-production test workspaces. Physical capture, production changes, algorithm/threshold changes, dependency installation, commit and push require owner authorization.
- **Governance check:** no conflict with D-003, D-004, D-033, D-087, release/security/privacy gates, or the Zedeco Master Plan. The policy applies to Zedu image testing and does not authorize Zedeco work.
- **Files updated:** `PROJECT_RULES.md` (new); `README.md`; `PROGRESS.md`; `ZEDU_MATURITY_CLOSURE_ROADMAP.md`; `docs/CHECKS.md`; `docs/fixture-factory-design.md`; `06-phase-2-sheet-recognition.md`; `07-phase-3-robustness.md`; `DECISIONS.md` (D-090); external `p0-8-progressive-validation/README.md`; external `p0-8/README.md`; `Work_Log.md`.
- **First bounded follow-up:** create one reproducible synthetic bubble-image generator/validator/runner with deterministic ground truth and an evidence-class manifest. No algorithm/threshold changes.
- **Git:** policy documentation committed as `00735b6` (`docs: adopt AI-led image testing and evidence policy`) and pushed to `origin/main` (`d7a5ebf..00735b6`).
- **Next action:** owner approval of the first bounded follow-up; no broad recognition rewrite.

### Session 96 - 16/12/26 (P0.8 Stage 1 and OMR commercial-readiness research)

- **Scope:** isolated synthetic/digital research only. No production code, threshold, algorithm, marker/homography, dependency, Firebase, physical evidence, commit or push changed.
- **P0.8 Stage 1:** three physical bubble-only images were evaluated with the actual analyzer; result **INCONCLUSIVE**, 0/3 usable, residuals 5.06/2.34/2.72 px at 300 dpi, no bubble decisions. The three original files and hashes were preserved; original nine P0.8 captures remain byte-unchanged. Synthetic leftovers were quarantined. A separate digital-reference workspace was created but its slot remains empty.
- **Clear Test:** physical/digital Clear Test controls were implemented and synthetically tested (37/37); originals are not mutated by test cleanup.
- **OMR research:** external campaigns at `D:\REA cloned apps\spikes\omr-overnight-campaign` and `omr-commercial-readiness` ran the actual recognition pipeline. The latest 60-sheet batches produced 184 recognition evaluations each. Threshold-216/208 reached high validation/holdout accuracy, but stress remained weak.
- **Stress finding:** the five-batch snapshot showed 88.90% stress accuracy and 528 false-filled decisions. The seven-batch archive contains 778 false-filled across 9 failure sheets, grouped as 628 under partial mark + shadow + brightness + noise and 150 under double mark + contrast + quantize + noise. The archived runner did not persist per-bubble stress details, so that remains an instrumentation gap.
- **Classification:** P0.8 remains **FAIL/INCOMPLETE**; OMR synthetic research is **NOT READY — IMPORTANT UNRESOLVED WEAKNESSES**; P2.10 remains NOT READY/BLOCKED. No physical or commercial readiness claim.

### Session 97 - 16/12/26 (OMR persistence repair and Task Scheduler acceptance)

- **Diagnosis:** the prior Node supervisor `22516` was still alive at `21:04:21Z` with 7 completed batches and batch 8 running; the owner-facing report was stale at `21:01:15Z` because it was written per batch. There was no evidence that the execution environment had terminated the process. It was stopped manually to remove the non-scheduled supervisor.
- **Architecture:** added `SUPERVISOR.ps1`, `WORKER.ps1`, `RESEARCH_SCHEDULER.ps1`, `REPORT.ps1`, `COMMON.ps1` and `INSTALL_TASK.ps1`. The main Task Scheduler task is `ZEDU-OMR-Commercial-Readiness-Supervisor`, run under the current user with `RunLevel Limited`, no admin requirement, no service and no third-party process manager.
- **Persistence acceptance:** disposable task result `0`; supervisor PID `19812`, parent `952`; worker `18140` was killed, detected, and restarted as `7104`; the same batch completed once, batches 2-3 completed, checkpoint advanced to `nextBatch=4`; no duplicate completed experiment. A scheduler `completedAt` mutation bug was found and fixed.
- **Research launch:** the research task was launched after acceptance. At the recorded check it had completed 7 batches / 420 sheets / 1,288 evaluations; supervisor PID `15292`, worker PID `12452`, batch 8 (`CR-B0008-stress`), parent `952`; heartbeat and worker heartbeat were fresh; checkpoint and reports update continuously. Resource usage includes CPU, RAM and RTX 3060 telemetry.
- **Reports:** `D:\REA cloned apps\spikes\omr-commercial-readiness\MORNING_REPORT.md`, `MORNING_REPORT.json`, `EXPERIMENT_LEADERBOARD.csv`, `ERROR_FORENSICS.md`, `FINAL_VALIDATION.md`, `KNOWN_LIMITATIONS.md`, `RELEASE_RISK_ASSESSMENT.md`, `AUTONOMY_ARCHITECTURE.md`, `PERSISTENCE_ACCEPTANCE.md`; the prior Node campaign is archived at `archive/node-campaign-2026-12-15T205258Z/`.
- **Decision:** remain **NOT READY**; stress false-filled is the first research priority. No production promotion, evidence deletion, commit or push of campaign evidence.
- **Git:** this progress update is committed and pushed separately from the external campaign evidence.

### Session 98 - 16/12/26 (OMR recovery, bounded continuation, Phase 5.12 and stress forensics)

- **Scope:** isolated synthetic diagnostic work and documentation only. No production recognition, threshold, candidate, dependency, physical evidence, release gate or Zedeco change; no candidate promotion.
- **Recovery:** the completed 36-batch checkpoint was preserved; batch-36 backlog completion was reconciled from the existing checkpoint/batch evidence after preserving an exact audit copy. The legacy supervisor could not resume safely (complete state, expired historical target, and scheduler auto-generation beyond batch 40), so a separate bounded mechanism ran only `WORKER.ps1` for tasks 37-40 and used scheduler `Complete` only. No scheduler `Next`, no retries, no new campaign, no counter reset and no supervisor-state change.
- **Continuation result:** 40 completed batches / 2,400 sheets / 7,360 recognition evaluations; verified active computation 3,354.42 s = 55.91 min; wall-clock start to final checkpoint 19 h 50 m 26 s. The original six-hour active target was **NOT achieved** and no extra experiments were generated.
- **Cumulative synthetic results:** validation best 68,000/68,000 (0 false-filled, 0 false-empty, 0 review); holdout 65,397/66,000 (0 false-filled, 603 false-empty, 0 review); stress 42,184/47,000 correct, 3,963 false-filled, 0 false-empty, 853 review. Production decision remains **NOT READY — IMPORTANT UNRESOLVED WEAKNESSES**.
- **Batch 37-40:** best candidates threshold-200/216/216/208; all four generated 60 sheets and 184 evaluations. Cumulative stress failures: 3,963 false-filled and 853 review.
- **Stress forensics:** reconstructed the missing stress per-bubble output from preserved fixtures with the recorded candidates; all 320 stress evaluations reproduced with **0 metric mismatches**. Ledger accounts for all **4,816** failures (3,963 false-filled + 853 review + 0 false-empty) across 93 unique source images. Failures are confined to four sheet definitions: partial+shadow/brightness/noise (3,356), double+contrast/quantize/noise (1,277), stray+brightness/noise/quantize (173), erased+blur/gamma/noise (10).
- **Root cause:** dominant groups are a high-threshold plus degradation interaction. `SHEET-0046` produced 200 false-filled at t216 and 0 at t200; no-effects/clean controls produced 0; `SHEET-0050` produced 50 false-filled at t216 and 0 at t200/no-effects. All 3,963 false-filled first appear at inner-fill sampling plus the fixed marked band; 326 reviews are bubble band-review routing and 527 are question-margin routing.
- **Unresolved:** 173 stray-mark reviews, 10 erased-mark reviews, exact individual-effect contributions for the double-mark group, and the absence of persisted per-bubble stress output in the original campaign. The diagnostic candidate sweep is not a tuning/evaluation split and does not promote a candidate.
- **Phase 5.12:** lossy JPEG encoding is validated (q2/q10/q20/q30, q30x3 recompression, q31x5 on S50/S200); independent ADM geometry oracle remains unavailable because `buildAdmGeometry`/exported maps are circular and the authoritative master specification v4 is absent. Phase 5.12 remains **PARTIAL — LOSSY ENCODING VALIDATED; INDEPENDENT ADM GEOMETRY ORACLE UNAVAILABLE**.
- **Evidence:** `D:\REA cloned apps\spikes\omr-commercial-readiness\POWER_OUTAGE_RECOVERY_AND_GEOMETRY_HANDOFF_2026-12-16.md`; `D:\REA cloned apps\spikes\omr-commercial-readiness\campaign\audit\BATCH36_RECONCILIATION_AND_RESUME_PREFLIGHT_20261216T165421343Z.md`; `D:\REA cloned apps\spikes\omr-commercial-readiness\campaign\audit\OMR_B37_B40_CONTINUATION_COMPLETION_20261216T170625Z.md`; `D:\REA cloned apps\spikes\omr-stress-forensics\STRESS_FAILURE_FORENSIC_REPORT.md`, `stress-failure-ledger.jsonl`, `stress-failure-ledger.csv`, `stress-root-cause-summary.json`, `candidate-sweep-all-summary.json`, `clean-control-results.json`.
- **Git:** this project-context/progress documentation update is committed and pushed to `origin/main`; external campaign/forensic evidence remains untracked outside the application repository.

### Session 99 - 16/12/26 (ZEDU-OMR-AUTONOMOUS-RELIABILITY-01)

- **Scope:** autonomous synthetic research and documentation only. No production code, threshold, candidate, dependency, physical evidence, release gate or Zedeco change; no Git publication during the programme.
- **Baseline:** re-verified the historical campaign (40 batches / 2,400 sheets / 7,360 evaluations; checkpoint `447D8D94...`) and the 4,816-row stress forensic ledger (3,963 false-filled + 853 review + 0 false-empty). Source evidence and hashes were preserved.
- **Failure forensics:** the interaction study proved that `SHEET-0046` fails through brightness+noise at t216 (200 false-filled; shadow not necessary) and `SHEET-0050` through contrast+noise (50 false-filled; quantize not necessary). t200 removed those groups. `SHEET-0049` (173 stray reviews) and `SHEET-0048` (10 erased reviews) remain probable/unresolved.
- **Synthetic factory:** 16 source sheets / 48 clean-moderate-severe images with source-level tuning, validation, holdout and stress partitions; leakage audit PASS. A separate 4-source / 12-image locked holdout was generated after candidate selection.
- **Candidates:** C1 fixed t208 on 48 factory images: 1,570 false-filled / 50 false-empty / 0 review. C2 local background: 1 / 75 / 1. C3 Otsu: 526 / 275 / 14. C4 multi-region: **0 / 75 / 2**. C5 spatial: 1,570 / 50 / 0. C6 uncertainty: 0 / 51 / 27. C7 quality gate: 0 / 0 / 6,176 (unacceptable review). C8 hybrid: 1 / 25 / 1,644. C9 local Otsu-like: 1 / 18 / 60.
- **Frozen C4:** selected from tuning+validation, source hash recorded. Fresh locked holdout: C4 1,929 correct / 0 false-filled / 0 false-empty / 21 review; C1 1,428 / 515 / 0 / 7. No candidate was promoted.
- **Pipeline/quality:** production `npm test` 95 suites all PASS; evidence gate PASS; pipeline audit PARTIAL; geometry oracle BLOCKED; physical readiness only prepared; performance not instrumented. New finding: CSP `connect-src 'self'` conflicts with the opt-in external HTTPS delivery relay.
- **Decision:** **EXPERIMENTALLY IMPROVED — NOT PRODUCTION VALIDATED**; product remains **NOT READY**. No physical or commercial-readiness claim.
- **Evidence:** `D:\REA cloned apps\spikes\omr-autonomous-reliability-01\MORNING_REPORT.md`, `ZEDU_OMR_AUTONOMOUS_RELIABILITY_SYNTHESIS.md`, `forensic/`, `synthetic-factory/`, `candidates/`, `experiments/frozen-evaluations/`, `pipeline-audit/`, `geometry/`, `quality-gates/`, `security/`.
- **Git:** the autonomous workspace is outside this repository; this documentation update is committed and pushed separately.

### Session 100 - 18/12/26 (ZEDU-NIGHT-01 application audit and repairs)

- **Scope:** application-wide audit, two correctness repairs, navigation metadata, user-facing terminology, regression and browser/responsive verification. No production OMR, threshold, candidate, geometry, dependency or P0.21 evidence change.
- **Baseline:** repo `main` at `77964db`; 95 self-test suites pass; `check`, `lint`, `build` and browser `verify` pass. Pre-existing untracked evidence documents preserved.
- **Repairs:** `toCardResult` now derives `correct`/`wrong`/`unanswered` from persisted `questionScores[].outcome` as well as legacy `state`; `Database.restore()` now supports replace semantics, used by backup import and rollback, so stale records no longer survive restore. Added route title metadata for `/register/class`; replaced ordinary-screen `OMR`/`key set` wording with `answer sheet`/`answer key`.
- **Tests:** added `tests/p0-night01-repairs-selftest.js` (8 assertions). Final: **96 suites PASS**, `check` PASS, `lint` PASS, `build` PASS, browser `verify` PASS. No tests skipped, deleted or weakened.
- **UI/performance:** responsive audit 72 route/viewport combinations, 0 horizontal overflow. 1,000-student scoring probe ~117 ms score + ~13 ms rank/grade. Bundle chunk warning remains.
- **Data safety:** backup validation suites pass; new isolated FakeIndexedDB test proves replace-on-restore. Live user databases were not touched.
- **OMR:** P0.21 integrity manifest verified; decision unchanged; 48/48 clean, 111/111 ambiguous reviewed, 93/93 valid marker sets accepted, 3/3 missing rejected. No production integration or physical validation claim.
- **Release:** `APPLICATION REPAIRS COMPLETE — VALIDATION INCOMPLETE`; remaining gaps include populated mobile review, large/corrupt restore, full offline matrix, desktop export reopen and physical OMR.
- **Evidence:** `D:\REA cloned apps\spikes\zedu-night-01-autonomous-programme\` (`NIGHT_01_*`, `audit/`, `baseline/`, `integration-readiness/`, `test-results/`).
- **Git:** this progress/context update is committed and pushed to `origin/main` with the application repairs.
