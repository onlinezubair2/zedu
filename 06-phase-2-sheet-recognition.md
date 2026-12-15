# 6. Phase 2 - Sheet System and Base Recognition (Sprints 6-9)

[← Back to index](../README.md)

Phase 2 builds the sheet system and the recognition pipeline to its first production form: geometry and presets, the renderer with QR and ArUco payloads, the fixture factory, registration with occlusion recovery, the thresholding module (Otsu first), mark reading with the confidence bands and review queue, camera capture and batch scanning, and quick scan. By the end of the phase the end-to-end line works: print -> scan -> grade -> review -> export, measured against a deterministic fixture set and, from S9, the real-sheet corpus (P2.10). The hardening of that pipeline (adaptive thresholding, dual cross-check, hybrid metric, capture gates) is Phase 3, layered deliberately: base first, degrade the inputs second.

## 6.1 P2.1 - Sheet Geometry and Standard Presets

Objective: the millimetre-accurate geometry layer and the standard sheet preset library.

**Table 15: P2.1 specification**

| Concern | Specification |
| --- | --- |
| Geometry | `src/services/sheet-geometry.js`: millimetre-to-pixel transforms at 300 dpi; A4 210 x 297 mm sheets; 4 mm bubbles, 2 px gaps; layout v1 of this app (the improved layout: ArUco fiducial corners, QR header zone, set-code zone, ID grid, question zones, numeric digit grids) |
| Presets | `standard-sheets.js`: EVB-S25 through EVB-S200 (25 to 200 questions, single A4); 1-up and 2-up print layouts. A two-up page carries two complete sheets, each with its own four markers and QR; the cut line runs between the halves and clears every marker reserve (D-026) |
| Audit | `sheet-preset-audit.js`: every preset fits A4, no overlap, scannable at 300 dpi; cut-line clearance on two-up presets; numeric-block capacity reported per preset; wired into `npm run check-sheet-print` |
| Templates | Frozen template definitions stored in the register `templates` table (single source of truth), reused by rendering, decoding and the fixture factory. Each layout has an immutable template ID; any layout change creates a new ID, and old IDs remain decodable (D-026) |
| Dependencies | P0.1 (scaffold); P0.5 (the `templates` table exists in the register) |
| Verification | Geometry self-test (mm-to-px round-trip, bubble grid placement, digit-grid placement); preset audit green over all presets |

### 6.1a Set-Code Zone and Numeric Digit Grids (revision 1, D-026)

The parity features need capture geometry that the original renderer spec did not contain. Both are fixed here, so that the renderer, the reader and the audit share one definition.

| Element | Specification |
| --- | --- |
| Set-code zone | Four bubbles labelled A, B, C and D in the header zone, with the same bubble size and gap as option bubbles. The student (or invigilator) fills the set printed on the paper. Hidden on single-set exams. Read exactly like an option: exactly one mark selects the set; none, or two or more, routes the sheet to review (`set-unknown`). The set is bubbled, not encoded in the QR, so a sheet cannot carry a wrong pre-printed set |
| Digit cell | One column of ten bubbles labelled 0 to 9, top to bottom. Column pitch equals the bubble diameter plus the 2 px gap (about 4.2 mm at 300 dpi) |
| NUMERICAL block | `digits` columns (default 5, right-justified like the roll grid), plus one sign column with two bubbles, `+` and `-`, shown only when negative answers are allowed for the question |
| DECIMAL block | As NUMERICAL, plus one decimal-place column with bubbles 0 to 4 meaning how many digits follow the decimal point (0 = integer) |
| Block height and capacity | A block is about 42 mm tall plus its label. The preset audit reports how many numeric blocks each preset fits; key save rejects a key whose numeric questions exceed a preset's capacity |
| Reading rules | Each column is decided with the same bands as an option (§6.6). Zero marks or two or more marks in a digit column route to review (`digit-ambiguous`). Leading blank columns are ignored. A blank column between two filled columns routes to review (`digit-gap`). An all-blank block is UNATTEMPTED |

## 6.2 P2.2 - Sheet Renderer with QR and ArUco Payloads

Objective: the renderer that prints sheets carrying both identification (QR) and registration (ArUco) payloads - the improved layout is the only layout this app prints.

**Table 16: P2.2 specification**

| Concern | Specification |
| --- | --- |
| Renderer | `sheet-renderer.js`: millimetre-accurate Canvas2D printing, 1-up / 2-up, name line, roll-number ID grid, set-code zone and numeric digit grids as specified in §6.1a |
| QR payload, format EVB1 | A semicolon-separated string that begins with its version token: `EVB1;t=<templateId>;x=<examId>`. Keys are short, fixed and documented. Every decoder ignores unknown keys, so later extensions (`p=` page index in P5.2, `r=` roll number in P4.2, and any barcode reference) stay schema-stable. A decoder rejects any payload whose first token is not `EVB1`, or that exceeds 64 characters. `qrcode-generator` renders it (D-026) |
| ArUco markers | Four markers, IDs 0-3, top-left / top-right / bottom-right / bottom-left; 12 x 12 mm inside 20 x 20 mm corner reserves, at least 4 mm white quiet zone; rendered in the same pass as the layout. One cell of a 7 x 7 marker is 1.7 mm, about 20 px at 300 dpi |
| Dictionary and generator | Fixed by the P0.8 spike (D-019). The expected dictionary is js-aruco2 `ARUCO` (7 x 7 marker, 25 information bits), generated with js-aruco2's `Dictionary.generateSVG`, so that generator and detector share one implementation. The earlier "4x4 or 5x5, 50-marker class" wording is withdrawn. `bhollis/aruco-marker` is used only if the spike shows identical output |
| Immutable templates | A template ID never changes meaning. A layout change, including P5.3's barcode strip, creates a new template ID; old IDs stay decodable forever. Printed sheets cannot be recalled, so this rule is the only protection against layout drift |
| Two-up pages | Each half is a complete sheet with four markers and its own QR. Markers are not shared across halves; IDs repeat by design, and detection partitions them (§6.4) |
| Print checks | `check-sheet-print`: corner markers preserved, one page per sheet, no trailing blank, cut-line clearance on two-up presets |
| Verification | Print-path self-test renders every preset and audits it; rendered-marker/detector round-trip succeeds on a printed fixture at 300 dpi (also covered by the P0.8 spike); QR payload tests for EVB1: parse, unknown-key tolerance, version rejection and the length limit |

## 6.3 P2.3 - Fixture Factory and OMR Test Set

Objective: the deterministic verification assets - a fixture factory that renders and fills sheets from ground-truth answers, and the OMR test set it produces. This is the yardstick every recognition claim is measured against. It is complemented from S9 by the real-sheet corpus (P2.10).

**Table 17: P2.3 specification**

| Concern | Specification |
| --- | --- |
| Factory | `tests/fixture-factory/`: renders a sheet preset, synthesises filled marks from ground-truth answers (clean mode: well-formed fills, distinct ink), and emits PNG at 300 dpi (+ PDF via the print path). Headless Canvas2D through node canvas (dev-only, Appendix B) |
| Ground truth | Per-student answers JSON + answer key + `expected_marks_ground_truth.csv` (mirrors the predecessor fixture format: 10 students, known key, expected marks per student) |
| Report | `verification_report` runner: decodes the set, compares against ground truth, prints per-mark accuracy and review-route rate; exit code non-zero on any mismatch |
| Determinism | Same inputs produce identical sheet-geometry hashes and, on the pinned environment, byte-identical PNGs (seeded pseudo-random fills). Cross-environment comparison uses a pixel tolerance, because byte equality across platforms is fragile (revision 1) |
| Verification | Factory output regenerates identically (geometry hash exact; PNG exact on the pinned environment; pixel tolerance elsewhere); report format stable for the Chapter 12 metrics. The clean-set decode (10/10) is accepted under P2.6, not here, so this item can close in Sprint 6 (D-035) |

### 6.3a Permanent AI-led synthetic recognition validation (16/12/26)

This subsection supplements the P2.3 fixture-factory specification and does not change its acceptance criteria.

- The implementation AI owns generation, placement, validation, scanning, diagnosis and reporting of synthetic recognition fixtures.
- The owner is not asked to generate, print, photograph, rename, copy, move or upload synthetic fixtures for ordinary software testing.
- The fixture generator must cover controlled sheet/bubble, mark and image variations as defined in `docs/fixture-factory-design.md` and `PROJECT_RULES.md`.
- Every fixture must have a unique ID, known ground truth, generation parameters, reproducible seed where applicable, and `synthetic_test` classification.
- The actual recognition pipeline must run automatically against the fixtures; results must include per-bubble/per-image accuracy, false-positive/false-negative rates and review decisions.
- Synthetic results are software evidence only. They do not replace P2.10 physical-sheet evidence or prove camera/printer/paper/lighting performance.
- Experimental recognition changes remain isolated from production defaults until diagnosed, regression-tested and owner-approved.

## 6.4 P2.4 - Registration: ArUco-First, Occlusion Recovery, Legacy Fallback

Objective: registration that survives skew, rotation, and a thumb over a corner - the predecessor's single point of failure, designed out.

**Table 18: P2.4 specification**

| Concern | Specification |
| --- | --- |
| Detection | `js-aruco2` vendored to `src/vendor/` only after the P0.8 spike has read its LICENSE and scanned its tree, with the disposition in D-020 applied (keep the notice text if any is found; fallbacks are named in D-020). Wrapper `aruco-fiducials.js` exposing `detectMarkers(imageData)` returning `{ id, corners[4] }`. No other module imports the library, so it stays replaceable |
| Full case | Four markers visible: four marker reference points to `homography.js` `fitHomography` (projective solver, 4+ points, least-squares) |
| Occluded case | Three markers visible: the twelve observed corners (3 markers x 4 corners) are fitted by least squares together with the missing marker's four corners, taken from the template rectangle as weak priors at weight 0.1 (calibrate). The priors are not evidence and do not count toward acceptance. Acceptance is measured on held-out points the fit never used: bubble centres and the header anchors nearest the occluded corner. Held-out error at or below 3 px at 300 dpi (calibrate; Appendix A) |
| Two-up partition | On a two-up page, detected markers are partitioned into two quads by template half before solving. Each half is solved independently; markers are never matched across halves, because their IDs repeat by design |
| Non-planar residual | The held-out residual is compared with a threshold (initial 4 px at 300 dpi, calibrate). A sheet above the threshold routes to review with reason `non-planar-suspect` and is never read silently. This catches paper curl and lens distortion, which a homography cannot model |
| Legacy fallback | No markers found: corner-square search (the predecessor algorithm, `CORNER_SEARCH_FRACTION = 0.3`, guarded below 0.5), retained only for third-party or legacy sheets |
| Collinear guard | `fitHomography()` throws a typed `HomographyError` on 4+ collinear points (the predecessor's unhandled-exception fragility, designed out); callers route to a decode-failure message |
| QR decode | Vendored `jsQR` on the transformed header ROI; the payload is parsed as EVB1 (§6.2) |
| Verification | `aruco-registration-selftest.js`: render fixtures and apply known warps (rotation, perspective, one-corner occlusion); require reprojection error at or below 2 px at 300 dpi for the full case; held-out occluded-corner error at or below 3 px; two-up partition test; non-planar test (a synthetic cylindrical warp routes to review); legacy-corner fallback decodes a corner-square fixture |

## 6.5 P2.5 - Thresholding Module v1 (Otsu) with Degenerate Guard

Objective: the thresholding module with its full API and the Otsu path live; adaptive and Sauvola implementations land in Phase 3 behind the same dispatch.

**Table 19: P2.5 specification**

| Concern | Specification |
| --- | --- |
| Module | `thresholding.js`: `binarize(imageData, { method })` dispatching `otsu \| adaptive-mean \| sauvola`; `classifyIllumination(imageData)` returns `{ uniform, blockSpread }` (16 blocks) - the classifier ships now, the adaptive methods land in P3.1 |
| Otsu | Global Otsu for uniform scans - the standard automatic method, basis of the 99.95 percent benchmark pipeline |
| Degenerate guard | In Phase 2, a threshold producing more than 95 percent foreground (or background) flags the sheet for review with reason `degenerate-threshold`. There is no fallback in Phase 2, because Otsu is the only method, and a guard that falls back to Otsu would be a no-op. The Phase 3 fallback chain (P3.1) gives the guard a real alternative |
| Integration | `omr-reader.js` calls the classified dispatch; batch inherits through the pipeline |
| Verification | Thresholding self-test: uniform fixtures binarize via Otsu; degenerate synthetic inputs flag for review; classifier block-spread values match expected bands on synthetic gradients |

## 6.6 P2.6 - Mark Reading with Confidence Bands and Routing

Objective: the heart of the build - read every bubble with fill ratios, band it, route it. No ambiguous mark is ever silently resolved.

**Table 20: P2.6 specification**

| Concern | Specification |
| --- | --- |
| Ink sampling | Inner fill ratio per bubble: dark-pixel share inside the inner region, excluding a border that contains the printed outline (the docsapi pattern) |
| Bands | Empty at or below 0.09; marked at or above 0.14; 0.09-0.14 routes to review (initial values, calibrate - Appendix A) |
| Confidence | `mark-confidence.js` `computeMarkConfidence()`: for a decided mark, d = band-widths from the nearer threshold (marked: (fill - 0.14) / 0.05; empty: (0.09 - fill) / 0.05); confidence = 0.70 + 0.29 x min(d, 1). Auto-accept as empty therefore requires fill at or below 0.052 |
| Tiers | At or above 0.92 auto-accept; 0.70-0.92 review; below 0.70 manual. Marks inside the band carry no confidence and go straight to the queue |
| Unattempted floor (D-022) | The margin rule is evaluated only when the best option is at or above 0.09. A question whose options are all at or below 0.09 is UNATTEMPTED. Without this floor, every blank question (fills near 0.02 and 0.03, margin below 0.05) would enter review |
| Margin | `routeQuestion()`: for `selectionMode = single`, a best-versus-second-best fill difference below 0.05, with the best option at or above 0.09, routes the question to review (suspected multiple mark or erasure residue). Multi-select questions have no margin rule: each option is decided independently, and the question routes to review only if an option is in the review band or the selection violates the declared selection size (D-022) |
| Faint-empty check (D-022) | An option auto-accepted as empty (fill at or below 0.052) also needs its inner mean grey at or above 0.93 x the paper baseline (calibrate). A faint pencil mark below the binary threshold still darkens the grey image; if the grey check fails, the option routes to review with reason `faint-or-unread` |
| Sheet anomaly flags (D-022) | `unattempted-rate-outlier`: the sheet's unattempted share is more than 3 median absolute deviations above the batch median (minimum 10 sheets in the batch). `near-blank-sheet`: ink in the answer zones below the calibrated floor (initial 0.5 percent of answer-zone pixels dark). Either flag routes the whole sheet to review |
| Baseline | Per-sheet normalisation against the sheet's own empty-bubble and paper baseline before banding (handles dim photocopies) |
| Review reasons | Enumerated and stored on every review item: `ambiguous-margin`, `band-review`, `faint-or-unread`, `diffuse-or-smudge` (P3.2), `degenerate-threshold` (P2.5), `non-planar-suspect` (P2.4), `set-unknown`, `digit-ambiguous`, `digit-gap`, `unattempted-rate-outlier`, `near-blank-sheet`, `roll-format-mismatch` (P4.5, P5.3), `model-unavailable-offline` (P5.4). Each reason is shown with its item in the queue |
| Numeric and set-code reads (D-026) | Digit columns and the set-code zone are decided with the same bands and tiers; the reading rules are in §6.1a |
| Auto-accept audit (D-022) | A seeded random sample of auto-accepted marks is recorded at scan time (`auditSample`), shown in the audit tab (P2.7), and used for the auto-accept correction rate (§10.4). The sample rate is in Appendix A |
| Outputs | Writes `reads[]` (persisted per question, D-025), `reviewItems[]` with reasons, and `status`; no `MARK_RATIO` in the decision path |
| Legacy metric | No `MARK_RATIO` in the decision path from day one - the predecessor's median metric is never ported into decisions (it may appear as a diagnostic column only) |
| Verification | `confidence-selftest.js`: synthetic fills 0.05 / 0.10 / 0.12 / 0.20 on clean grey produce empty / review / review / marked-auto; two equal-high single-select options route to review; an all-low question is UNATTEMPTED with no review; multi-select options are decided independently; a faint synthetic (fill 0.04, grey ratio 0.85) routes to `faint-or-unread`; numeric and set-code fixtures decode; a near-blank sheet is flagged; the OMR test set decodes 10/10 with per-mark accuracy 100 percent on the clean set |

## 6.7 P2.7 - Review Queue UI and Status Gating

Objective: the teacher-facing review queue, where the confidence layer's decisions are confirmed.

**Table 21: P2.7 specification**

| Concern | Specification |
| --- | --- |
| View | `scan-review-view.js`: review-queue tab with a cropped bubble image per item, an option list with fill ratios and confidence, the review reason, and accept / mark-empty / reject actions; keyboard flow for speed |
| Audit tab (D-022) | Auto-accepted marks in the seeded audit sample, shown as crops for confirmation. Each decision is logged with `source: audit-sample`. The correction rate (corrected / sampled) is reported separately from the review-correction rate |
| Batch surface | Per-sheet review counts in the batch summary; sheets with pending items are visibly flagged; review reasons are filters |
| Gating | Exports, reports, and SIS delivery gate on `status = complete` through the single gate helper; the review-queue audit log records every human decision (the metric feed for Chapter 12) |
| Verification | View render test (jsdom) with fixture review items; gating unit test (a pending-review result blocks export); audit log records accept and reject decisions; audit-tab sampling test (seeded and reproducible) |

## 6.8 P2.8 - Camera Capture and Multi-Sheet Batch

Objective: capture and the batch workflow - many sheets, one session, grouped by identity.

**Table 22: P2.8 specification**

| Concern | Specification |
| --- | --- |
| Camera | `scan-view.js`: getUserMedia capture for the live preview, with captured-frame handling; still capture through `ImageCapture.takePhoto()` where supported; otherwise a file input with `capture`, which opens the platform camera and returns a full-resolution still. Decode never runs on live video frames, because a 1080 x 1920 frame gives about 164 dpi on an A4 sheet, below the 200 gate (D-021). Single-sheet intake with clear failure messages (registration failure, QR unreadable) |
| Orientation | Files from the input-capture path are oriented with `createImageBitmap(file, { imageOrientation: 'from-image' })` where supported; otherwise the EXIF orientation tag is applied before drawing. The spike records which path each browser takes |
| Browser support | ImageCapture is supported in Chromium-based browsers and in Safari on iOS 18.4 and later, and is disabled by default in Firefox (compatibility data checked in revision 1). Older iOS and Firefox use the input-capture fallback, which is part of the acceptance test |
| Worker | Recognition runs in `omr-worker.js`, a module worker. Pixel data moves as transferables; OffscreenCanvas is used where available, with a chunked main-thread fallback that yields between sites. The UI stays responsive during batch decode (D-027) |
| Batch | `batch-scan.js`: session model over multiple sheets; QR identity groups pages into sheets; progress per sheet; summary table (sheets read, review counts, failures with named reasons) |
| Two-up | Cut-then-scan is the default: each half is scanned as its own sheet. Uncut two-up pages are accepted only in the 2-up preset and are split by the partition in P2.4 (D-026) |
| Diagnostics | `scan-diagnostics-view.js`: per-sheet decode diagnostics (marker count, illumination class, reprojection error, held-out residual, non-planar flag) - the predecessor's invisible-failure fragility designed out |
| PDF intake | Single-sheet PDF import through the same intake (multi-page batch is P4.1) |
| Verification | Batch self-test over fixture PNGs (and PDFs via `make-pdf-fixture`): grouping correctness, summary counts, named failure reasons; the fallback capture path tested with ImageCapture simulated as missing; worker and main-thread fallback produce identical results on the fixtures |

## 6.9 P2.9 - Quick Scan and Answer-Key Library

Objective: the standalone scan-and-grade workflow with a persistent key library - the predecessor's top-ranked next steps, built in.

**Table 23: P2.9 specification**

| Concern | Specification |
| --- | --- |
| Key library | `answer-key-library.js`: CRUD over the `keySets` store; exam-type aware (question types, sections, negative marking, multi-set variants); load/save actions in `quick-scan-view.js` |
| Quick scan | Enter or load a key -> scan sheets -> grade -> session summary; sessions persist independently of full exams |
| Records hook | Roll-matching against the register and promote-to-exam land in P4.5; this item leaves the designed seams (identity resolution interface) |
| Verification | Quick-scan session self-test: save key, scan fixture sheets, grade, summary matches ground truth; key-library CRUD unit tests |
## 6.10 P2.10 - Real-Sheet Corpus

Objective: measure the pipeline on physical sheets photographed with phones before the first release. The renderer, the fixture factory and the detector share one geometry source, so clean fixtures prove self-consistency and little more (D-028).

**Table 23a: P2.10 specification**

| Concern | Specification |
| --- | --- |
| Core set (40 photographs) | Five students (anonymised codes) x two phones x two lighting conditions (window daylight, indoor tube light) x two instruments (black pen, HB pencil). Sheets printed on the teacher's printer; at least two printers and two paper stocks across the set |
| Degradation set (20 photographs) | Ten photocopies of printed sheets (from one copier) and ten handheld captures tilted 15 to 30 degrees, to exercise perspective and curl |
| Ground truth | Answers recorded independently by two labellers; disagreements adjudicated by a third; the adjudicated truth is stored in the manifest |
| Manifest | One CSV row per image: file name, SHA-256, phone model, OS version, lighting, instrument, printer, paper, capture path (ImageCapture or input capture), labeller A, labeller B, adjudicated truth. A validation script fails on missing labels or hash mismatches |
| Privacy | No real student names or roll numbers in any file; anonymised codes only. The corpus stays outside the public repository, and deleting one student's images is a manifest operation |
| Timing | Collection starts in S1 with the spike captures and is complete by the end of S9, which is part of the M2 gate. The human owner collects; the AI specifies the manifest and its validation |
| Use | Feeds the P3.4 blur calibration (sharpness distribution of real captures), the P3.5 real-sheet gate (D-028), and the cross-check of the synthetic calibration |
| Verification | Manifest validation green; image counts of 40 core and 20 degradation; numbers recorded in Work_Log together with the manifest hash |
