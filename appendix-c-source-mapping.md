# Appendix C - Source Mapping

[← Back to index](../README.md)

Every work item in this programme is grounded in one of three research inputs - the predecessor's Project Context (v1.0.0 inventory and conventions), the OMR Competitive Gap Analysis (product gaps, codes C1/L1-M6), and the OMR Recognition Accuracy Deep-Dive (robustness techniques) - or in the predecessor's own improvement plan, whose architecture targets this programme builds in from day one. This table records where each item comes from so no recommendation is silently dropped and every parameter has a citable origin.

**Table 47: Work-item source mapping**

| Item | Carried forward from predecessor (Project Context) | New from research / improvement plan |
| --- | --- | --- |
| P0.1 Scaffold + gates | §2 stack, §3 architecture, §12 validation commands, §8 conventions | Improvement plan housekeeping: dependency-audit discipline |
| P0.2 Storage + migrations | §5 storage/records, §6 two-DB split, §11 fragile area "no migration layer" | Improvement plan §9.4: additive-only discipline, review fields from day one |
| P0.3 i18n scaffold | - (gap: strings not translatable) | Gap analysis M2; improvement plan dependency rule: i18n before all views |
| P0.4 Shell, router, settings | §3 controller/router/views, §11 fragile area "app.js 35+ routes" | Route-registry split (fragility designed out) |
| P0.5 Student register | §5 records/, §6 EvalBeeRecords tables, seed JSON | - |
| P0.6 Service worker | §15 open question 5 (manifest exists, no SW) | Gap analysis H1; improvement plan P1.4 Workbox spec |
| P0.7 Test infrastructure | §12 self-test pattern (17 suites / 847 assertions), §17 fixture methodology | Test-with-build decision; fixture factory design |
| P0.8 Real-device spike | - | Revision 1 (external review): the riskiest bet is tested first; dictionary and licence decisions (D-019, D-020) |
| P1.1 Types, exam model, keys | §5 types.js, §13 answer-key multi-set COMPLETE | parseCSV required/optional schema (Project Context §10 issue 1, designed out); gap analysis C1 groundwork |
| P1.2 Results model + backup | §6 results, export/import backup v2 | Improvement plan P1.2: reads / reviewItems / status fields |
| P1.3 Scoring engine | §5 scoring.js (7 rules, roundMarks x 1e6), §8 never-rule on precision | - |
| P1.4 Ranking + grades | §5 ranking.js (both methods, grade bands), §10 fixed getGrade bugs | Fixed bugs become named regression cases |
| P1.5 Analysis + item analytics | §13 analysis dashboard COMPLETE | Gap analysis C1 + M6 (item stats, wrong-key detection); improvement plan P1.1/P1.3 parameters |
| P1.6 Reports + exports | §5 report_theme/_charts/_pdf, buildCSV; §14 next step 6 (JSON export) | Export gating on review status (improvement plan P1.2) |
| P2.1 Geometry + presets | §5 sheet-geometry, standard-sheets EVB-S25-S200, sheet-preset-audit | Revision 1: set-code zone, digit grids and two-up cut-line rules close parity gaps (D-026) |
| P2.2 Renderer + payloads | §5 sheet-renderer (mm-accurate, 1-up/2-up, QR) | ArUco fiducial markers (gap analysis H4; improvement plan P2.1 geometry); revision 1: EVB1 payload format and immutable templates (D-026) |
| P2.3 Fixture factory | §17 OMR_Test_Set methodology (10 students, ground truth CSV, verification report) | Determinism + robustness-harness extension (deep-dive verification protocol) |
| P2.4 Registration | §5 homography.js, §11 collinear-point fragility | ArUco IDs 0-3, 3-of-4 recovery (gap analysis H4; deep-dive duhanguler pattern) |
| P2.5 Thresholding v1 | §5 omr-reader Otsu path | Module dispatch + degenerate guard (improvement plan P2.2 structure) |
| P2.6 Mark reading + confidence | §5 ink sampling, MARK_RATIO lesson (median metric's limits) | Deep-dive confidence/HITL layer (Critical, low effort); bands, tiers, formula, margin (improvement plan P1.2 parameters) |
| P2.7 Review queue UI | §5 scan-review-view (existed), §13 Export button PARTIAL | Review-first architecture (deep-dive; docsapi / dev.to tiers) |
| P2.8 Camera + batch | §3 batch-scan.js, sheet-intake, §13 scan workflow COMPLETE | Diagnostics view (invisible-failure fragility designed out) |
| P2.9 Quick scan + key library | §13 quick scan COMPLETE, §14 next steps 1-3 | Improvement plan P2.9 spec (exam-type-aware key sets) |
| P2.10 Real-sheet corpus | - | Revision 1 (external review): real-sheet validation before v1.0 (D-028), giving evidence on phone captures |
| P3.1 Adaptive + Sauvola | - (global Otsu only) | Deep-dive: adaptive/Sauvola (High); k=0.34, R=128, w 15-25 px |
| P3.2 CCIMBGI | - | Deep-dive / Hernandez-Mier 2025: dual binary-grayscale check, 0.75 x baseline |
| P3.3 Hybrid fill metric | - | Deep-dive: fill + ring + stroke + smudge (duhanguler pattern) |
| P3.4 Capture gates | - | Deep-dive capture gates (High) + ZipGrade/Predictor patterns; six-gate parameters |
| P3.5 Harness + v1.0 gate | §17 fixture methodology | Improvement plan verification protocol + robustness harness; release strategy decision |
| P4.1 PDF batch | §3 batch-scan + pdfjs-dist building blocks | Gap analysis PDF batch polish; ZipGrade 100 MB / 75-300 PPI envelope |
| P4.2 Pre-filled packs | §5 sheet-renderer + register | Gap analysis M4; QR roll extension |
| P4.3 Delivery | §5 report_pdf.js (cards exist) | Gap analysis H2; local-first delivery design (manifest / share / HTML / opt-in SMTP) |
| P4.4 SIS export | - | Gap analysis H3 (CSV portion); LTI deferred |
| P4.5 Records integration + promote | §14 next steps 2-3 (high) | Improvement plan P2.9 (identity-review matching, app.js-mutation promote) |
| P5.1 i18n full pass | - | Gap analysis M2; improvement plan P3.3 (English + Hindi, pass order) |
| P5.2 300+ multi-page | §5 standard sheets (EVB-S200 ceiling) | Gap analysis M3; improvement plan P3.4 (EVB-M300/M400/M500, page index) |
| P5.3 Barcode IDs | - | Gap analysis L1; quagga2; QR-first (deep-dive: QR more robust) |
| P5.4 Review-crop CNN | - | Deep-dive ML classifier (Medium); OMRNet 3 MB / 95.96 percent; review-crops-only constraint |
| P5.5 Write-in ICR | - | Gap analysis M1; deep-dive ICR verify-first; Addmen 150 dpi floor |
| P5.6 View test sweep | §12 coverage gap (30 views untested), §14 next step 4 | Improvement plan P3.6 programme; priority-view order |
| S17 Buffer | - | Improvement plan risk discipline (milestones block, never degrade) |
| S11B Buffer before v1.0 | - | Revision 1 (external review): buffer moved ahead of the release gate (D-035) |
