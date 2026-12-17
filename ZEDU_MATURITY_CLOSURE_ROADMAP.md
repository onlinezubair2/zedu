# ZEDU Maturity Closure Roadmap

- **Date:** 2026-12-16
- **Basis:** `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md`; Stage 3 P2.10 readiness audit (`STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md`, `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`); `PROJECT_RULES.md` permanent AI-led image-testing policy
- **Controlling status:** `PROGRESS.md`
- **Programme specification:** `04`–`13`, `appendix-a`, `14` (Rev4)
- **Purpose:** finish Zedu's approved programme before Zedeco escalation. No new programme, no architecture redesign, no speculative work items.

## 0. Rules that govern this roadmap

1. Work one bounded task at a time; inspect before editing.
2. Never fabricate physical, device, institutional, signature, key or approval evidence.
3. Do not release v1.0.0, mark M3/M4/M5, or start Zedeco implementation while a required gate is incomplete.
4. Do not weaken D-003 (local-first), D-004 (classical-first), D-033 (relay), or any security/release gate.
5. Every calibration change needs a `DECISIONS.md` record and an `appendix-a` update.
6. `npm run corpus-gate` runs only against a properly authorized external physical corpus.
7. Image testing follows `PROJECT_RULES.md`: the AI prepares fixtures, validates inputs, runs isolated synthetic/digital tests and diagnoses failures; the owner is asked only for genuine physical/device/environment work or explicit decisions. Keep `SYNTHETIC_TEST`, `DIGITAL_REFERENCE_TEST` and `PHYSICAL_DEVICE_TEST` evidence separate; no physical PASS claim from synthetic or digital results.

## 1. Dependency graph

```text
D1 P0.8 device spike (owner)
        |
        v
D2 Institution Ed25519 key + authorization + elevated provisioning (institution/owner)
        |
        v
D3 P2.10 governance + 60-photo physical corpus (institution/owner)
        |
        v
D4 P3.5 robustness harness calibration + S11B + M3 / v1.0 (implementation AI + owner)
        |
        v
D5 P4.3 delivery completion + M4 reconciliation (implementation AI + owner)
        |
        v
D6 P5.1-P5.6 + S17 + M5 / v1.2 (implementation AI)
        |
        v
D7 Zedu -> Zedeco handoff package (implementation AI)
```

D1 and D2 are independent of each other and can proceed in parallel, but D3 depends on D2's trust boundary being real before physical acceptance is possible. D4 cannot start until D3 passes. P4.3 (D5) can be implemented in parallel with D1–D3 because it is pure code + tests, but M4 cannot be declared until D3 exists for the full institutional evidence.

## 2. Work-item ledger

The columns are exactly those required by B3.14 §10. Responsible party: **AI** = implementation AI; **Owner** = repository owner; **Institution** = authorized institutional body/people.

### D1 — P0.8 Real-Device Recognition Spike

| Field | Detail |
|---|---|
| Work item | P0.8 (existing; do not duplicate) |
| Spec | `04-phase-0-foundation.md` §4.8; D-019; D-020; D-021 |
| Dependencies | none (S1 exit gate) |
| Existing implementation status | **Prepared / CONDITIONAL (14/12/26).** Throwaway experiment at `D:\REA cloned apps\spikes\p0-8`: printable ARUCO marker/bubble sheets, capture log/manifest, analysis harness, device instructions, licence audit, and a nontechnical owner launcher/UI (`START-P0-8.cmd`). Synthetic self-check and the 25/25 workflow validation pass; real device NOT RUN. D-020 is **RETAIN_CONDITIONAL** (runtime build clear of AForge POSIT code; source package bundles the LGPL notice). See `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md`. |
| Missing evidence | Real iOS Safari / Android Chrome captures (2 printers × 2 lighting × 3 = 12/phone); printer/paper/settings; capture path and EXIF behaviour; original hashes/dimensions; D-020 licence resolution. |
| Responsible party | **Owner** (physical devices, printer, captures); **AI** (specification, log format, analysis); **Owner/legal** (licence decision) |
| Acceptance criteria | ≥11/12 captures per phone detect all four markers with correct IDs; residual ≤2 px at 300 dpi on passing captures; ≥95% bubble decisions correct; D-019 dictionary recorded; D-020 licence resolved; failure evaluates the OpenCV.js trigger immediately. |
| Verification | External `results.md` / `measurements.csv`; owner capture log; D-088 and the D-020 decision. |
| Blocking effect | Blocks P2.2 dictionary freeze, P2.4 licence exit, P2.10 start, M2. |
| Next executable task | Owner prints at 100%, captures 12 stills per phone, writes `originals/`, runs `node analysis/ingest-captures.mjs` and `node analysis/analyze-captures.mjs`; resolve the D-020 licence finding. AI must not simulate this. |

### D2 — Institutional trust anchor + elevated provisioning

| Field | Detail |
|---|---|
| Work item | B3.13 deployment evidence (supports P2.10) |
| Spec | `tests/corpus/TRUST_ANCHOR_PROVISIONING.md`; `STAGE_B3_13_..._REPORT.md`; D-086 context |
| Dependencies | D1 does not block it; needs a genuine institution key + authorization |
| Existing implementation status | **Code + CI verified** (B3.13 CONDITIONAL). Secure reader, provisioning tool and 59-assertion adversarial suite exist; Linux/CI green. |
| Missing evidence | A genuine institution-generated Ed25519 SPKI public key; an independent institutional authorization reference/metadata; an **elevated** Windows PowerShell run of `scripts/provision-trust-anchor.mjs` that executes `setowner BUILTIN\Administrators` and leaves an administrator-owned protected DACL at `C:\ProgramData\ZEDU`. |
| Responsible party | **Institution** (key, authorization); **Owner** (elevated host/run); **AI** (procedure verification only) |
| Acceptance criteria | `readSecureTrustAnchorRegistry()` returns `secure` at the fixed production path; owner is an administrative SID; DACL is protected, no inherited ACEs, no non-admin write/delete/create/DAC/owner rights; registry matches the SHA-256 sidecar; only the two expected files exist; `keyFingerprint` matches; production reader accepts. No private key is exposed. |
| Verification | Elevated provisioning transcript (redacted), `Get-Acl` summary, reader output, recorded in `Work_Log.md`. Never create a fake key or authorization. |
| Blocking effect | Blocks production `PHYSICAL_VALIDATION_ACCEPTED`; therefore blocks P2.10 acceptance and M3. |
| Next executable task | Institution generates/retains the key and issues the authorization; owner runs the documented elevated command. |

### D3 — P2.10 governance + physical corpus

| Field | Detail |
|---|---|
| Work item | P2.10 (existing) |
| Spec | `06-phase-2-sheet-recognition.md` §6.10; `tests/corpus/P2.10_PROCEDURE.md`; `P2.10_COLLECTION_READINESS.md`; `P2.10_OWNER_DECISIONS.md`; `P2.10_COLLECTION_RELEASE_CHECKLIST.md`; D-028 |
| Dependencies | D2 (real trust boundary + production authorization); D1 captures feed the corpus |
| Existing implementation status | **Technical controls implemented and synthetically verified** (corpus gate 218 Windows / 232 Linux; adversarial 58; provenance 70; authorization 57). Stage 3 read-only audit (15/12/26): **0/60 physical images; no physical manifest/labels/provenance; 13/13 ODs OPEN; collection BLOCKED.** The 60-image synthetic corpus and 37 digital worked-exam files are ineligible. |
| Missing evidence | All OD-01..OD-13 `APPROVED`/`NOT APPLICABLE` with answer/approver/date; release checklist signed by authorized approver + Data Custodian; independent human provenance review tied to exact manifest/image hashes; genuine Ed25519 authorization; 60 photographs (40 core + 10 photocopy from one copier + 10 tilted 15–30°); two independent labellers + third-person adjudication; manifest with `evidenceClass: physical_validation`; corpus outside the repository. |
| Responsible party | **Institution** (governance, consent, custody, labellers, approval); **Owner** (collection); **AI** (gate verification only) |
| Acceptance criteria | Release status changes from `COLLECTION RELEASE: BLOCKED` only through the signed institutional decision; `npm run corpus-gate` (or `--corpus`) passes; manifest hash recorded; per-mark accuracy ≥98%; silent-error ≤0.5% of auto-accepted marks; review-route rate reported separately. |
| Verification | `ZEDU_CORPUS_DIR=<external> npm run corpus-gate`; signed `P2.10_INSTITUTIONAL_SIGNOFF.md`; provenance review; authorization verifier exits `PHYSICAL_VALIDATION_ACCEPTED`. Stage 3 reports: `STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md`, `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`. |
| Blocking effect | Blocks P3.5, S11B, M3 / v1.0, M4 institutional end-to-end. |
| Next executable task | Resolve OD-01..OD-13; then collect the 40+10+10 corpus per the procedure. Do not collect before OD-12. |

### D4 — P3.5 robustness harness, calibration, M3

| Field | Detail |
|---|---|
| Work item | P3.5 + S11B (existing) |
| Spec | `07-phase-3-robustness.md` §7.5, §7.6; `10-roadmap-milestones.md` §10.2–10.4; `appendix-a` |
| Dependencies | D3 (real corpus); P3.1–P3.4 (done synthetically) |
| Existing implementation status | **In progress / blocked.** `robustness-harness-selftest` 50 assertions green; capture/CCIMBGI/hybrid suites green. No corpus calibration or release run. |
| Missing evidence | Harness runs over rotation, perspective, shadow, one-corner occlusion, brightness/contrast, Gaussian blur σ-steps, JPEG quality steps, sensor noise, radial distortion, cylindrical curl; per-mark accuracy and review-route rates; clean ≥99.5%, degraded ≥98%; occluded-corner decode 100%; physical per-mark ≥98%; silent-error ≤0.5%; review route reported; calibration records in Appendix A; S11B release checklist; v1.0.0 tag. |
| Responsible party | **AI** (harness/calibration); **Owner** (run commands, sign release checklist) |
| Acceptance criteria | All M3 criteria in §10.2 met and recorded; every parameter change has a DECISIONS entry + Appendix A update; `npm test`, `npm run lint`, `npm run build`, installability, offline reload, `check-licenses` green; tag `v1.0.0`. |
| Verification | `npm run harness`; corpus-gate on the D3 corpus; release checklist in `Work_Log.md`; git tag `v1.0.0`. |
| Blocking effect | Blocks M3 and every later release. |
| Next executable task | After D3, run the harness, record numbers, and apply only evidence-backed calibration. Do not issue v1.0.0 early. |

### D5 — P4.3 delivery completion + M4

| Field | Detail |
|---|---|
| Work item | **P4.3-C** (new, narrowly scoped completion of existing P4.3; not a new feature programme) |
| Spec | `08-phase-4-institutional.md` §8.3; D-033; D-003 |
| Dependencies | P1.6 (done); can start before D3 |
| Existing implementation status | **COMPLETE (14/12/26).** Manifest download, per-student Web Share with fallback, offline HTML card, and the opt-in HTTPS relay are implemented, UI-wired and verified (unit/UI/real-Chromium/fake-endpoint). See `STAGE_P4_3_C_STUDENT_RESULT_DELIVERY_COMPLETION_REPORT.md`. |
| Missing evidence | Closed by P4.3-C: manifest download paired with the ZIP; per-student `share`/`canShare` + fallback; single-file HTML card export and offline `file://` render; opt-in HTTPS relay (settings, token, explicit enable, recipient-count/endpoint-host confirmation, `http://` rejection, fake-endpoint test, no-send-without-confirmation); Chromium share-flow test. |
| Responsible party | **AI** (implementation + tests); **Owner** (browser verification) |
| Acceptance criteria | Every P4.3 checklist line has source + test evidence; relay disabled by default; no transmission without confirmation; hostile-name suite remains green; D-003/D-033 unchanged. |
| Verification | New/updated Playwright/browser checks; existing `npm test`; no real student data to an external endpoint. |
| Blocking effect | Blocks M4; does not block M3. |
| Next executable task | **Done 14/12/26.** No further P4.3-C code; M4 still waits on D2/D3 institutional/physical evidence and formal sign-off. |

**M4 effective scope (D-086):** P4.1, P4.2 (reusable annual stock per D-083), P4.3 (completed), P4.4, and the accepted connected-stage P4.5. Exam-bound packs, exam-bound batch PDF and a distinct delivery/processing action are outside the approved scope and must not be reported as a full institutional pass.

### D6 — P5 reach and ML + S17 (M5 / v1.2)

| Field | Detail |
|---|---|
| Work item | P5.1–P5.6, S17 (existing) |
| Spec | `09-phase-5-reach-ml.md` §9.1–9.7; D-024; D-026; D-034 |
| Dependencies | M3 (v1.0) stable; P5.4/P5.5 need a review queue from the classical pipeline |
| Existing implementation status | **Not started.** |
| Missing evidence | Complete en+hi catalogs + key-coverage audit; EVB-M300/400/500 presets + page identity + missing-page review; quagga2 barcode + variant template; 3-class quantised CNN ≤3 MB, lazy, 0.92 auto-resolve, kill switch, held-out ≥95%; verify-first numeric ICR with no unconfirmed-scoring path; view render sweep + coverage report; S17 regression/guide/trigger review; v1.2 tag. |
| Responsible party | **AI**; **Owner** (release sign-off) |
| Acceptance criteria | All M5 criteria in §10.2; binding constraints preserved (D-003, D-004, ML review-only, no silent ML path, 0.92 + kill switch, ICR verify-first, i18n `t()`, licence policy, no cloud). Q1.3 remains deferred. |
| Verification | P5 suite-specific tests; key-coverage audit; coverage report; S17 checklist; `v1.2` tag. |
| Blocking effect | Blocks M5 and the Zedeco handoff's "mature Zedu" premise. |
| Next executable task | P5.1 i18n full pass (en + hi) with key-coverage gate. |

### D7 — Zedu → Zedeco handoff package

| Field | Detail |
|---|---|
| Work item | Handoff package (no product code) |
| Spec | B3.14 §9; D-087 |
| Dependencies | M3/M4/M5 evidence complete (or explicitly documented as blocked) |
| Existing implementation status | Not started |
| Missing evidence | The 15-section package listed in B3.14 §9 |
| Responsible party | **AI**; **Owner** (direction/approval) |
| Acceptance criteria | Product/architecture summary; feature inventory; accepted/blocked items; M0–M5 evidence; final CI; physical results; calibration record; data/migration contracts; security/privacy boundaries; local-first constraints; deferred capabilities; known limitations; decision index; release identity; explicit integration boundary (reuse / do-not-change / requires-new-decision). |
| Verification | Document review against B3.14 §9. |
| Blocking effect | Zedeco implementation must not begin as a substitute for Zedu gates. |
| Next executable task | Draft the package only after M3–M5 status is settled. |

## 3. Critical path

```text
P0.8 (owner) ─┐
              ├─> P2.10 governance + corpus ─> P3.5/S11B ─> M3/v1.0 ─> P5/S17 ─> M5/v1.2 ─> handoff
Trust anchor ─┘                                      │
                                                     └─> P4.3-C ─> M4 (parallel, code-only until D3)
```

- **The single longest external dependency is D3 (P2.10).** Everything from v1.0 onward waits on it.
- **P4.3-C is the only code-completeable item that can be finished before D1/D2/D3.** It should be scheduled early because it is pure implementation + tests and closes a real board/checklist conflict.
- **M0/M1 can be formally signed off now** if the owner records the acceptance; their evidence is complete.

## 4. Do-not-start list

Do **not** start any of these before their dependency:

- P3.5 calibration or M3 declaration before D3.
- v1.0.0 tag before the full release checklist.
- P5 feature work before M3 is stable.
- Zedeco implementation or repository rename/merge before the handoff package and a new decision.
- Any physical collection before OD-12.
- Any production trust-anchor install without a genuine institution key + authorization.
- Any weakening of the relay default (it must stay disabled) or of the ML review-only/verify-first rules.

## 5. Status summary after B3.14 and Stage 3 P2.10 audit

| Area | Status |
|---|---|
| Foundation P0.1–P0.7 | Implemented + synthetically tested + CI; M0 evidence complete, formal sign-off pending |
| P0.8 | **Prepared / CONDITIONAL** — owner workflow ready; owner device evidence and D-020 source/legal disposition pending |
| Grading P1.1–P1.6 | Implemented + synthetically tested; M1 evidence complete, formal sign-off pending |
| Recognition P2.1–P2.9 | Implemented + synthetically tested; formal acceptance open |
| P2.10 | **Blocked (governance + physical corpus).** Stage 3 read-only audit (15/12/26) complete: 0/60 physical images, 13/13 ODs OPEN, collection BLOCKED; synthetic/digital evidence ineligible. |
| Robustness P3.1–P3.4 | Implemented + synthetically tested |
| P3.5 / M3 / v1.0 | Blocked |
| P4.1, P4.2, P4.4 | Done |
| P4.3 | **Done (P4.3-C, 14/12/26)** |
| P4.5 | Accepted connected-stage scope (11/12/26) |
| M4 | Partial; effective scope in D-086; P4.3 complete, but D2/D3 institutional evidence and formal sign-off still missing |
| P5.1–P5.6, S17 | Not started |
| M5 / v1.2 | Not started |
| Zedeco handoff | Not started; Zedu maturity precedes it (D-087) |

## 6. Night 01 application readiness snapshot (18/12/26)

A parallel application audit and repair pass (D-091) did not alter the maturity
gates above. It repaired backup restore replacement semantics and offline result
card breakdown statistics, corrected route metadata and ordinary-screen
terminology, and added a regression suite. Final validation: 96 self-test suites,
check, lint, build and browser verify green; responsive audit 72 cases with zero
overflow. Release classification remains `APPLICATION REPAIRS COMPLETE —
VALIDATION INCOMPLETE`; P0.8, P2.10, P3.5/M3, physical validation and the Zedeco
handoff are unchanged. Evidence:
`D:\REA cloned apps\spikes\zedu-night-01-autonomous-programme\`.
