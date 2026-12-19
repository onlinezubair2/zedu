# STAGE 2 — FINDINGS REPORT

- **Date:** 2026-12-15
- **Repository:** `onlinezubair2/zedu`
- **Baseline:** `d7a5ebff1bd004b2481164375dcff4b3953c75d9`
- **Owner intent:** strict local v1.0/M3 first; institutional v1.1/M4 subsequent; hosted `https://zedeco.web.app` is a preview bridge, not a release
- **Mode:** read-only; no code, config, test, Firebase or Git change
- **Governing source:** `D:\REA cloned apps\Zedu Additional steps\ZEDU_MATURITY_DIRECTIVES_v1.md` (authoritative; outside the repository)
- **Register:** `STAGE_2_COMPLETE_MODULE_MATURITY_REGISTER.md`

## 1. Overall finding

The shipped app is broadly implemented and has strong **synthetic and
browser/integration** evidence (recorded 95 suites / 5,058 assertions; deployed
routes/SW/offline checks). It does **not** have the physical-sheet evidence
required for the core OMR claim, and the strict v1.0/M3 release is therefore not
acceptable. Most capabilities are **IMPLEMENTED — NOT FULLY VERIFIED**; the
physical recognition modules are **EVIDENCE-BLOCKED**; P4.5 is **LIMITED
ACCEPTANCE**; Phase 5/Q1.3 are **DEFERRED**; generation is
**DOCUMENT-CONFLICT**. No module is **VERIFIED** for the core physical/release
claim.

## 2. Highest-risk gaps

| Rank | Gap | Why it matters | Evidence | Class |
|---|---|---|---|---|
| 1 | **No P2.10 physical-sheet corpus** | The product's central claim is recognition accuracy on printed, filled, photographed sheets. Synthetic fixtures and digital PDFs cannot establish it. Blocks P3.5/M3/v1.0. | 13 ODs `OPEN`; release checklist `BLOCKED`; no `ZEDU_CORPUS_DIR`/manifest; `tests/corpus/images` empty | **EVIDENCE-BLOCKED** |
| 2 | **No P0.8 real-device evidence** | Phone-camera marker detection, residual, effective dpi, EXIF and bubble reading on actual iOS/Android devices are unmeasured. Dictionary not frozen. | `PROGRESS.md:189`; external `originals/` empty; P0.8 C1–C3 NOT RUN | **EVIDENCE-BLOCKED** |
| 3 | **P3.5 calibration/release gate not run** | The accuracy/review-route thresholds and release checklist remain untested on real sheets; M3 cannot be declared. | P3.5 in progress; no corpus calibration; `07` §7.5 | **EVIDENCE-BLOCKED** |
| 4 | **D-020 licence source notice unresolved** | Runtime build is clear of AForge POSIT code, but the source package carries the LGPL-3.0 notice. A pre-v1.0 licence decision is required. | `licence-audit.json`: RETAIN_CONDITIONAL; D-089 | **IMPLEMENTED — NOT FULLY VERIFIED** |
| 5 | **Generation UI/service mismatch** | G1.1–G1.7 are marked done, but `/exams/generate` shows “Soon available” and the action is disabled. The service layer is tested; the shipped user workflow is not available. | `exam-generate-view.js`; `docs/limitations.md`; board G1 rows | **DOCUMENT-CONFLICT** |
| 6 | **Current suite not re-run on Linux CI after P4.3-C/D1** | Last Linux run is 91 suites / 4,902 assertions (pre-P4.3-C); current 95/5,058 is local-only. This is an evidence freshness gap, not a detected failure. | `docs/CHECKS.md`; CI run `49276597852` | **UNKNOWN** |
| 7 | **Real mobile PWA/install not tested** | The hosted preview is desktop-Chromium/mobile-viewport verified; actual iOS Safari/Android Chrome install and offline behavior remain owner actions. | bridge report; Stage 2 register S2-02 | **IMPLEMENTED — NOT FULLY VERIFIED** |
| 8 | **P4.3/P4.5 institutional evidence is partial** | P4.3 is implemented by record but not owner-accepted and has no real mobile/institution endpoint; P4.5 is accepted only for connected stages. Neither is in the strict v1.0/M3 scope. | P4.3-C report; D-086; `PROGRESS.md:216` | **LIMITED ACCEPTANCE** |
| 9 | **Documentary inconsistencies** | `docs/CHECKS.md` build row says 64 SW/3,045 KB vs current 66/3,066 KB; historical `PROJECT_AUDIT_STAGE0`/`STAGE_1_2`/`STAGE_A` are stale. | files/lines in register | **DOCUMENT-CONFLICT** |
| 10 | **No secure multi-institution isolation** | Local roles are service/UI rules, not a security boundary. This is explicit D-070 scope, not an accidental omission; it matters for the future M4/Zedeco path. | D-070; `authorization.js`; `docs/limitations.md` | **NOT IMPLEMENTED** |

## 3. What is in relatively good shape

- Core grading, scoring, ranking, analytics, reports/exports, register and exam
  key workflows have broad synthetic/self-test coverage and recorded browser
  checks.
- P4.3-C delivery is implemented, UI-wired and browser/fake-endpoint verified
  (real mobile/endpoint gaps remain).
- P4.5 connected-stage promotion has the owner’s accepted scope and recorded E2E
  evidence.
- Storage/migrations/backup and cross-database attachment reconciliation are
  implemented with recovery paths.
- Static Firebase Hosting is live and offline reload works in Chromium; no cloud
  data service was introduced.

## 4. Single recommended next activity

**Execute the P0.8 real-device spike using the prepared owner workflow at
`D:\REA cloned apps\spikes\p0-8` (print, verify the 100 mm ruler, capture 12
stills per phone, import, and run the local analysis).**

Reasons:

- It is the first unresolved gate on the strict v1.0/M3 critical path.
- It unblocks the P2.2 dictionary freeze and provides the device evidence that
  P2.10/P3.5 depend on.
- The workflow and analysis harness are already prepared; the owner does not
  need a terminal or manual JSON/CSV editing.
- It changes no production code, thresholds, Firebase configuration or release
  status.

P2.10 institutional approval and the D-020 legal route remain parallel/next
prerequisites; they are not replaced by P0.8.

## 5. Explicit non-claims

- No release, tag, milestone completion or maturity declaration.
- No physical, device, institutional or legal evidence was created.
- No P2.10 corpus, P0.8 capture or P3.5 calibration is implied by automated
  tests.
- The hosted site remains a testing/access bridge, not a dependable product
  release.


