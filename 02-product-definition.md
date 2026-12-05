# 2. Product Definition

[← Back to index](../README.md)

## 2.1 The User and The Workflow

The user is a teacher (or a small institution) evaluating physical OMR answer sheets, photographing or scanning them, and grading them locally. The canonical workflow the product must support end-to-end is:

**Register students -> Create exams -> Print OMR sheets -> Scan (camera or PDF) -> Auto-grade -> Reports / Ranking.**

Every feature below exists to serve that line. The local-first, no-account, no-cloud posture is a product requirement, not an implementation detail: data never leaves the browser, and the only permitted off-device feature is an explicitly opt-in, disabled-by-default institutional email hook.

## 2.2 Feature Inventory - Parity Set (Carried Forward from the Predecessor)

These features are the baseline: the product is not releasable without all of them.

| Area | Features |
| --- | --- |
| Question types | 10: `MCQ_3`-`MCQ_10`, `TRUE_FALSE`, `NUMERICAL`, `DECIMAL`, `SUBJECTIVE` |
| Exams | Exam create/edit/detail; subjects and sections; build types `CONTINUOUS` and `SUBJECT_IN_COLUMN`; layout selection |
| Answer keys | Multi-set keys (A/B/C/D) per exam; set-labelled results; answer-key CSV import and export |
| Scoring | 7 outcomes specified in `plan/05` §5.3, PROVISIONAL per D-032 (unattempted, correct, incorrect with negative marking, partial-correct with subset logic, numeric match, invalid, subjective); per-section, per-subject, and total aggregation; fixed-precision `roundMarks` (x 1e6); optional counting modes `DEFAULT` (first N), `MAX_MARKS`, `MIN_MARKS` |
| Ranking | Percentile (`DEFAULT`) and dense (`CONTINUOUS`) methods; batch recomputation; grade bands A+ (90-100) through F (0-39) |
| Analysis | Score distributions, per-student comparison charts, ranking tables, item analytics with difficulty / discrimination / flags |
| Reports | Combined PDF with annotated sheets and topper highlighting; per-student result cards (identity, KPIs, answer breakdown, You/Top/Mean comparison, annotated sheet, Zone B answer key) packaged as ZIP; CSV with full column set (roll, name, correct, wrong, unanswered, total, percent, grade, rank, percentile); JSON backup export |
| Register | `EvalBeeRecords` student register: 53 seeded Pharm.D. subjects across 8 semesters, academic sessions (July-June), classes, enrolments, student profiles; idempotent seeding |
| Capture | Camera capture; multi-sheet batch scanning; single-sheet intake; PDF import |
| Quick scan | Standalone scan-and-grade workflow with persistent answer-key library, records integration, promote-to-exam |
| PWA | Installable offline web app with service worker and manifest |

## 2.3 Feature Inventory - Upgraded Architecture (Designed In From Day One)

These are the differences from the predecessor, all specified in the phase chapters:

| Capability | Design |
| --- | --- |
| Registration | ArUco fiducial markers (IDs 0-3) with 3-of-4 occlusion recovery; corner-square search retained only as a legacy fallback for third-party sheets |
| Thresholding | Input-aware: Otsu for flatbed scans, adaptive mean-C and Sauvola for phone photos, chosen by a 16-block illumination classifier |
| Mark decision | Hybrid metric (inner fill ratio + ring contrast + ink-stroke score + smudge rejection) confirmed by a CCIMBGI dual binary-grayscale cross-check |
| Confidence | Fill-ratio confidence bands (0.09 / 0.14) with routing tiers 0.92 / 0.70 and a human-review queue; no ambiguous mark is ever silently resolved; routing refinements and audit sampling (D-022) |
| Capture gates | Six quality gates with viewfinder auto-capture (3 stable frames); marker-spacing dpi and still capture (D-021) |
| Delivery | Manifest CSV paired with per-student PDF ZIP, Web Share API, offline single-file HTML result cards, opt-in SMTP hook |
| SIS export | One-way SIS gradebook CSV (six columns) |
| ML assist (v1.2) | 3-class CNN (marked / empty / crossed-out) on review crops only, ONNX at or below 3 MB, kill switch; write-in numeric ICR always verify-first |
| Reach (v1.2) | i18n layer (English + Hindi), EVB-M300/M400/M500 multi-page sheet presets, 1D barcode IDs |
| Real-sheet validation | A real-sheet corpus of phone captures and degradations, with a release gate alongside the synthetic harness (P2.10, D-028) |

## 2.4 Non-Goals

Explicitly out of scope, each behind a documented trigger (Chapter 11.5): cloud sync or accounts (only opt-in end-to-end-encrypted backup would ever be considered), LTI grade passback, standards/competency tagging, attendance capture, white-label branding, AI question generation, collaborative multi-marker grading, and the OpenCV.js WASM migration (adopted only if the hand-rolled pipeline misses its accuracy targets after calibration).

## 2.5 The Canonical Pipeline

Across every OMR system surveyed, the same nine stages appear: capture, bitonal conversion, form identification, registration, geometric correction, bubble localisation, mark classification, confidence and routing, scoring. The table maps each stage to this build's design. Reliability is dominated by registration, thresholding, and the confidence layer - the three stages where this programme concentrates its effort; identification (QR) and scoring are already parity strengths.

**Table 1: Canonical OMR pipeline mapped to this build**

| Stage | This build's design | Built in |
| --- | --- | --- |
| Capture / import | Camera capture with 6 quality gates and viewfinder auto-capture; PDF import through the same gated path | P2.8, P3.4, P4.1 |
| Bitonal / threshold | Input-aware: Otsu (flatbed), adaptive mean-C (mildly uneven), Sauvola (shadows, glare, phone photos) | P2.5, P3.1 |
| Form identification | QR decode of sheet template + exam identity (+ page index and roll extensions later); barcode fallback ID | P2.4, P5.2, P5.3 |
| Registration | ArUco markers (IDs 0-3), 3-of-4 occlusion recovery via 12-point least-squares fit; corner-square legacy fallback | P2.4 |
| Geometric correction | Projective homography (unchanged solver design, 4+ points, least-squares) | P2.4 |
| Bubble localisation | Template-positioned bubble coordinates from millimetre geometry | P2.1, P2.6 |
| Mark classification | Hybrid metric (fill + ring + stroke + smudge) with CCIMBGI dual check | P2.6, P3.2, P3.3 |
| Confidence / routing | Fill-ratio bands, tiers 0.92 / 0.70, review queue, review-crop CNN assist in v1.2 | P2.6, P2.7, P5.4 |
| Scoring / output | 7 scoring rules, ranking, analytics, gated exports | P1.3-P1.6 |

## 2.6 Benchmark Anchors and Evidence Grades

Every accuracy target in this plan traces to a published anchor (predecessor research, Table 2), and each anchor carries an evidence grade (D-029). **Grade A** means the source was checked against the publication in revision 1. **Grade B** means official or vendor documentation. **Grade C** means a practitioner or blog reference, used only as a heuristic and calibrated before it is relied on.

Checked in revision 1:

- Hernandez-Mier et al. 2025 (Journal of Imaging 11(9):308), grade A: 99.95 percent of 564,040 four-option answers classified correctly, from 6,029 exams applied in 2024, with 96.15 percent of exams graded without error. These are scanned printed sheets. The paper is the anchor for the classical method, not a target for phone captures.
- Mondal et al. 2023 (OMRNet, Multimedia Tools and Applications), grade A for the design: a MobileNetV2 classifier with three classes (marked, empty, crossed-out) and a quantised model of 3 MB. The reported 95.96 percent average was not re-verified and stays unconfirmed until read from the paper's tables.

Not located or not verified in revision 1:

- The Circle Hough Transform figure of 31.28 percent on marked circles is attributed to the same 2025 study. It was not found in the sources checked and stays unverified until the paper's comparison section is read.
- The fill-ratio figures from docsapi (100 percent clean-input accuracy with 1.0-1.9 percent routed to review; 98.6 percent on rough photocopies with 11.9 percent routed), the routing tiers from dev.to, the ZipGrade envelope and the Predictor Solutions margin pattern are practitioner references: grade C, heuristics only.

These numbers define the acceptance thresholds and the review-queue sizing throughout Chapters 10 and 12, subject to the evidence grades above.

Consequence: the phone-capture targets in Chapter 12 are set against the real-sheet corpus (P2.10, gate in P3.5), not against the scanned-sheet benchmark. The programme does not claim that the 99.95 percent result transfers to phone photographs.
