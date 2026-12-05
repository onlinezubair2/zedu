# 13. Review Remediation Register

[← Back to index](../README.md)

## 13.1 Purpose

Revision 0 of this package was reviewed externally. This chapter records every finding, the change it caused and where that change lives, so that a future session (which has no memory of the review) can see why a rule exists. Findings are numbered in the order of the review. Items marked *open* in §13.4 stay outside this revision because they depend on material or decisions the package cannot supply.

## 13.2 Finding Register

**Table 48: Finding, resolution and location**

| # | Finding | Resolution | Where | Decision |
| --- | --- | --- | --- | --- |
| 1 | The riskiest bet (phone ArUco detection and bubble reading) is tested last | Time-boxed real-device spike P0.8 in Sprint 1; dictionary frozen only at spike exit; a failed criterion evaluates the OpenCV.js trigger at once | 04 §4.8; 06 §6.2; 10 Table 40; 11 §11.5 | D-019 |
| 2 | Release gates measure self-consistency | Real-sheet corpus P2.10 (40 core and 20 degradation photographs); real-sheet gate at M3; degradation set extended with blur, JPEG, noise, lens distortion and curl | 06 §6.10; 07 §7.5; 12 Table 43 | D-028 |
| 3 | Gate 2 used the shorter edge (about 29 percent low); a 1080 x 1920 stream gives about 164 dpi | Marker-spacing dpi; still capture (ImageCapture or input-capture fallback); decode never runs on video frames | 07 §7.4; 06 §6.8 | D-021 |
| 4a | Blank questions flood review through the margin rule | Unattempted floor: the margin rule is evaluated only when the best option is at or above 0.09 | 06 §6.6 | D-022 |
| 4b | Multi-select questions always routed to review | `selectionMode` per question; multi-select decided per option with no margin rule | 05 §5.1; 06 §6.6 | D-022 |
| 4c | Faint pencil marks auto-accepted as empty; no sheet-level checks | Greyscale faint-empty check; sheet anomaly flags (unattempted outlier, near-blank sheet) | 06 §6.6 | D-022 |
| 4d | Silent errors unmeasured; calibration direction unstated | Random audit sample of auto-accepted marks with its own correction rate; direction table with parameters and steps | 06 §6.6, §6.7; 10 §10.4 | D-022 |
| 5a | Seven scoring rules not enumerated | Seven outcomes specified, PROVISIONAL until checked against the predecessor | 05 §5.3 | D-032 |
| 5b | Ranking formulas and getGrade fixes absent | Standard rank and percentile formulas; grade lookup algorithm; regression cases kept; PROVISIONAL | 05 §5.4 | D-032 |
| 5c | Answer-key CSV columns absent | Fixed column schema, PROVISIONAL | 05 §5.1 | D-032 |
| 5d | 53-subject JSON absent | Expected structure, load-time validation, copy-in step, catalogue import | 04 §4.5 | D-032, D-034 |
| 5e | Multi-set keys with no set-code capture mechanism | Student-bubbled set-code zone (A-D), read like options | 06 §6.1a; 06 §6.6 | D-026 |
| 5f | NUMERICAL and DECIMAL answers with no digit geometry | Digit columns, sign and decimal-place columns, reading rules | 06 §6.1a; 06 §6.6 | D-026 |
| 5g | Two-up scanning undefined; Gate 6 contradicts two-up | Cut-then-scan default; uncut two-up pages split by template half; preset-aware Gate 6 | 06 §6.1, §6.4, §6.8; 07 §7.4 | D-026 |
| 6 | js-aruco2 LGPL caveat contradicts the licence policy | Provisional acceptance with a spike check; named fallbacks; licence audit of the transitive tree | 11 Table 42; 04 §4.7, §4.8 | D-020, D-016 |
| 7a | The only buffer comes after v1.0 | S11B before the v1.0 gate; M3 moves to the end of S11B | 07 §7.6; 10 Table 40, §10.2 | D-035 |
| 7b | Sprints S2, S6, S10 and S11 overloaded | Declared two-week sprints | 10 Table 40; PROGRESS §5 | D-035 |
| 7c | Missing dependencies (P2.1, P3.4, P4.4) | Added to the board; P3.5 also depends on P2.10 | PROGRESS §3 | D-035 |
| 7d | P2.3 cannot be Done in S6 under the Definition of Done | Clean-set decode acceptance moved to P2.6 | 06 §6.3, §6.6; PROGRESS §4 | D-035 |
| 8a | Data loss through eviction or a missed backup | Backup banner, reminders, optional autosave, quota display | 04 §4.2; 11 §11.7 | D-023, D-025 |
| 8b | Writes to two databases have no atomicity | Authoritative write, idempotent link, reconcile on open | 03 §3.3; 04 §4.2; 08 §8.5 | D-023 |
| 8c | reads[] and images strain quotas | Compact per-question encoding; image retention rules; storage warning | 03 §3.3; 04 §4.2 | D-025 |
| 9a | The model is never cached, so first offline use fails | Explicit download setting and first-online caching; manual-review fallback | 04 §4.6; 09 §9.4 | D-024 |
| 9b | Lighthouse PWA category removed in v12 | Installability checks in a headless run; Lighthouse kept for other categories | 04 §4.6; 07 §7.5; 12 | D-031 |
| 10a | 150 ms whole-page target and about 100 MB of integral images | Bubble-field tiles; budget restated and measured | 07 §7.1; 11 §11.2 | D-027 |
| 10b | No worker or OffscreenCanvas plan | Module worker with a chunked fallback | 06 §6.8 | D-027 |
| 10c | No live frame budget | Five evaluations per second, 60 ms each, preview at most 960 px | 07 §7.4 | D-027 |
| 10d | EXIF orientation, lens distortion and curled sheets unhandled | EXIF orientation at intake (spike-tested); non-planar residual routes to review; distortion and curl in the harness | 04 §4.8; 06 §6.4, §6.8; 07 §7.5 | D-028 |
| 10e | Occlusion test is in-sample | Held-out acceptance near the occluded corner; reconstructed corners as low-weight priors | 06 §6.4; Appendix A | specification |
| 10f | QR payload unversioned; a "frozen" layout can drift | EVB1 payload with version token; immutable template IDs | 06 §6.2 | D-026 |
| 11 | The SMTP hook is an unspecified HTTP endpoint carrying student data | HTTPS relay with confirmation per batch and a stated token risk | 08 §8.3 | D-033 |
| 12 | HTML result cards have no escaping spec | `escapeHtml()`; JSON-safe embedding; hostile-name tests | 03 §3.4; 08 §8.3 | specification |
| 13 | Byte-identical PNGs are fragile; node canvas missing from Appendix B | Geometry hashes exact; pixel tolerance across environments; node canvas as a dev dependency | 06 §6.3; Appendix B | D-028 |
| 14 | "Verified" benchmark claims drawn from blogs and vendor pages | Evidence grades A, B and C; statements corrected; the corpus governs phone targets | 02 §2.6; Appendix A; 12 | D-029 |
| 15 | Gates 1 and 5 overlap | Gate 1 is frame containment; Gate 5 owns the marker count | 07 §7.4 | specification |
| 16 | The P2.5 Otsu fallback is a no-op | Phase 2 flags for review; the P3.1 fallback chain gives the guard an alternative | 06 §6.5; 07 §7.1 | specification |
| 17 | The Pharm.D. seed is a hard v1.0 blocker | Pluggable catalogue; the gate tests the import path | 04 §4.5 | D-034 |
| 18 | Six-digit rolls conflict with arbitrary-length barcodes | Canonical six-digit key; `externalId` mapping; `roll-format-mismatch` review reason | 04 §4.5; 08 §8.5; 09 §9.3 | D-034 |
| 19 | State spread across four files while the README says only PROGRESS is edited | README update rules and PROGRESS §2 rewritten to match | README §6; PROGRESS §2 | process |
| 20 | Workflow assumed the AI runs npm and edits PROGRESS | Execution adapter: the human runs commands in PowerShell; the AI Feedback Summary | README §4 rule 9; 10 §10.5 | D-030 |
| 21 | Stateless sessions cannot recover missing knowledge | Specifications written inline; this register records why each rule exists | 04-09; 13 | specification |

## 13.3 External Claims Checked in Revision 1

**Table 49: Claims from revision 0 and the result of checking them**

| Claim in revision 0 | What was checked | Result |
| --- | --- | --- |
| js-aruco2 carries a bundled LGPL-3.0 notice (AForge.NET) | npm metadata for js-aruco2 2.0.0; search for the AForge.NET licence text | npm declares MIT. The AForge.NET LGPL text was found in another repository (ghuysmans/aruco-jsoo, a Java binding), not in the npm package. Unconfirmed for this package; the LICENSE is read in the spike (D-020) |
| js-aruco2 supports a 4x4 or 5x5, 50-marker dictionary | js-aruco2 README and package listing | Not listed. The built-in dictionaries are ARUCO (7 x 7 marker, 25 information bits, 1023 codes) and ARUCO_MIP_36h12 (8 x 8, 36 bits, 250 codes). The plan wording is withdrawn (D-019) |
| js-aruco2 can generate markers | js-aruco2 README usage example | Confirmed: `Dictionary.generateSVG` |
| Lighthouse has a PWA category | Lighthouse v12 release notes; Chrome's installability blog post | Removed in v12, following Chrome's updated installability criteria (D-031) |
| ImageCapture is unavailable on iOS Safari | Compatibility data for ImageCapture, takePhoto, track and grabFrame | Supported on Safari and Safari on iOS from 18.4 in the data checked; disabled by default in Firefox. Older iOS needs the fallback (D-021) |
| 99.95 percent per-mark accuracy on 564,040 marks (Hernandez-Mier et al. 2025) | Journal of Imaging abstract and metadata | Confirmed: 99.95 percent of 564,040 four-option answers, from 6,029 exams applied in 2024, on scanned sheets; 96.15 percent of exams graded without error |
| The Circle Hough Transform scores 31.28 percent on marked circles | The same paper's comparison section | Not located in the sources checked; unverified |
| OMRNet: three classes, MobileNetV2, 3 MB quantised, 95.96 percent average | Published citation and project repository | Architecture, classes and the 3 MB model confirmed; the 95.96 percent average not re-verified |
| docsapi, dev.to, ZipGrade and Predictor Solutions figures | Not searched in revision 1 | Treated as grade C references and calibrated before use (D-029) |

## 13.4 Open Items Outside This Revision

- **Predecessor source.** The Project Context (sections 5, 10 and 13), `scoring.js`, `ranking.js`, `getGrade`, the answer-key CSV sample and `pharmd_courses_by_semester.json` are not in the package. D-032 and D-034 stay provisional until these are checked. The check is a blocking task for S4 (P1.3, P1.4) and for P0.5.
- **The P0.8 spike** has not been run. D-019 and D-020 close only with its results.
- **FLAG — The real-sheet corpus** (P2.10) has not been collected. **DEFERRED by owner decision (2026-12-02):** this gate cannot be closed until the owner runs the application and prints/creates real OMR sheets, then collects the corpus (40 core + 20 degradation photographs) and adjudicates ground truth. The real-sheet accuracy gate (silent error rate ≤0.5% of auto-accepted marks; per-mark ≥98%) stays OPEN and blocks the M3/v1.0 release sign-off until the corpus is measured. Do not mark P2.10 or the real-sheet gate resolved before then. The synthetic gates, recognition fixture regression (aruco 38/38), installability (13/13) and licence audit are green independently.
- **Institutional inputs.** The SIS import template (P4.4) and the institution's relay endpoint (P4.3) must be supplied by the institution.
- **Calibrated values** in Appendix A remain initial until the synthetic harness, the corpus and the field loop have run.

## 13.5 Decision Index

**Table 50: Revision 1 decisions and what they amend**

| Decision | Subject | Amends |
| --- | --- | --- |
| D-019 | Spike as the Sprint 1 exit; dictionary freeze | D-009 |
| D-020 | js-aruco2 disposition and named fallbacks | D-016 (this component) |
| D-021 | Marker-spacing dpi; still capture | P3.4 Gate 2 (supersedes the shortest-edge formula) |
| D-022 | Confidence routing refinements, audit sampling, calibration direction | D-011, D-012 |
| D-023 | Cross-database consistency; backup freshness | P0.2, P1.2, P4.5 |
| D-024 | Model delivery and offline policy | D-007; P5.4 |
| D-025 | Compact reads and image retention | D-005 (physical encoding only) |
| D-026 | Set-code zone, digit grids, two-up scanning, EVB1 payload, immutable templates | P2.1, P2.2, P2.4 |
| D-027 | Bubble-field compute, worker, live budget | P3.1 latency |
| D-028 | Real-sheet corpus gate; expanded degradation set | P3.5; D-015 gate wording |
| D-029 | Evidence grades for anchors | Wording of "verified" benchmarks |
| D-030 | Execution adapter | README §4; plan/10 |
| D-031 | Installability checks without the Lighthouse PWA category | P0.6; P3.5 release checklist |
| D-032 | Provisional predecessor-parity specifications | P1.1, P1.3, P1.4 |
| D-033 | Institutional relay with consent | P4.3 (D-003 posture unchanged) |
| D-034 | Roll key and pluggable seed catalogue | P0.5, P4.5 |
| D-035 | Sprint sizing, S11B, board corrections | plan/10; PROGRESS §3, §5 |
