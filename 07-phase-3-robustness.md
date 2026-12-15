# 7. Phase 3 - Robustness Hardening (Sprints 10-11)

[← Back to index](../README.md)

Phase 3 hardens the working pipeline against the real operating environment: phone photos with uneven illumination, shadows, photocopies, smudges, and moving cameras. The four recognition-hardening items (adaptive and Sauvola thresholding, the CCIMBGI dual cross-check, the hybrid fill metric) slot into the module seams Phase 2 created; the capture gates stop bad photos at the viewfinder; and the phase ends with the robustness harness, the calibration loop, and the v1.0 release gate. This is where the accuracy targets are actually won, first on the synthetic harness and then confirmed on the real-sheet corpus (D-028).

## 7.1 P3.1 - Adaptive Mean-C and Sauvola Thresholding

Objective: stop losing phone photos to a single global threshold. Local adaptive methods (Sauvola, Niblack, Wolf) outperform global Otsu on non-uniform backgrounds and degraded images; Sauvola is the preferred default for text and degraded backgrounds. No mature pure-JS Sauvola library exists, so this is hand-rolled over an integral image - roughly forty lines.

**Table 24: P3.1 specification**

| Concern | Specification |
| --- | --- |
| Dispatch | Input condition decides: flatbed / uniform -> Otsu (unchanged); mildly uneven -> adaptive mean-C (hand-rolled over the same integral image); shadows, glare, photocopies, phone photos -> Sauvola |
| Fallback chain | Otsu flags a degenerate threshold -> Sauvola retried on the same tile -> review with reason `degenerate-threshold`. There is no silent loop and no fallback that repeats the failing method; this gives the P2.5 guard a real alternative (D-022) |
| Classifier | 16-block luminance spread: above 40 (calibrate) routes the adaptive path; above 60 rejects at capture (P3.4 shares the classifier) |
| Sauvola | Standard published form T(x, y) = m(x, y) x (1 + k x (s(x, y) / R - 1)); k = 0.34 (standard default, published usage 0.2-0.5), R = 128 (8-bit range), window w = 15-25 px at 300 dpi (smaller than a bubble, larger than a pen stroke; exact value fixture-calibrated, recorded in Appendix A) |
| Performance | Integral images are built over rectified bubble-field tiles, not over the full 8.7 MP page (300 dpi A4). The Sauvola pass evaluates only bubble windows, about 900 sites for a 200-question sheet. Budget: under 150 ms for that bubble-field pass on a mid-range phone, measured, not assumed; capture-to-decision p95 under 1.5 s (D-027) |
| Verification | Thresholding self-test extended: synthetic gradient and shadow overlays classify non-uniform and decode at or above the Otsu baseline; flatbed fixtures stay on Otsu; clean fixture set stays 10/10 |

## 7.2 P3.2 - CCIMBGI Dual Binary-Grayscale Cross-Check

Objective: confirm that a mark is real ink, not threshold noise - the cross-comparison step central to the 99.95 percent benchmark.

**Table 25: P3.2 specification**

| Concern | Specification |
| --- | --- |
| Rule | Every banded-marked bubble is also tested in the greyscale image: mean grey of the inner region at or below 0.75 x the sheet's paper baseline grey (baseline from the sheet's own empty bubbles and margins) |
| Routing | Binary-pass but greyscale-fail is never silently rejected: routes to the review queue with reason `diffuse-or-smudge` |
| Calibration | 0.75 is the initial value; calibrate on the fixture set and synthetic shadow variants; record the calibrated value in Appendix A |
| Empty-side use | The same greyscale reference is applied to auto-accepted empties as the faint-empty check (`plan/06` §6.6), calibrated on the real-sheet corpus rather than on synthetic shadows alone (D-022, D-028) |
| Verification | Self-test with three failure signatures: a filled bubble passes both; a grey smudge fails the greyscale reference; a threshold artefact fails the binary reference - three distinct outcomes asserted |

## 7.3 P3.3 - Hybrid Fill Metric

Objective: the production-grade mark decision - four signals instead of one fill ratio, the pattern of the strongest surveyed classical pipeline.

**Table 26: P3.3 specification**

| Concern | Specification |
| --- | --- |
| Signals | (1) inner fill ratio - primary, feeds the confidence bands; (2) ring contrast - 75th-percentile greyscale of the annulus around the bubble minus inner-region greyscale (a filled bubble is darker than its surround; a shadow is not); (3) ink-stroke score - connected-component analysis on the binarised ROI (elongated, high-density component = deliberate stroke); (4) smudge rejection - darkness-dominance filter (diffuse low-contrast dark area with no stroke-like component) |
| Decision rule | Confirmed marked only when fill clears the band AND at least one of ring contrast or ink-stroke passes AND the smudge filter does not fire; anything else that reached the band routes to review with its reason attached |
| Scope | Connected-component pass is a small flood-fill over the bubble ROI only - tens of pixels; latency stays within the bubble-field budget of P3.1 (D-027) |
| Verification | Fixture separation: stroke, residue, and smudge fixtures each resolve correctly; clean-scan review-band routing unchanged; sheet latency measured within budget |

## 7.4 P3.4 - Capture Gates and Viewfinder Auto-Capture

Objective: stop bad photos before they enter the pipeline, and make good ones effortless.

**Table 27: P3.4 specification**

| Concern | Specification |
| --- | --- |
| Gate 1 - sheet in frame | The convex hull of the detected markers lies inside the frame, with a margin of at least 2 percent of the frame edge. Marker count is not part of this gate (it belongs to Gate 5), so the two gates no longer overlap |
| Gate 2 - resolution | Effective dpi from marker spacing, not from the sheet's shorter edge (the shortest-edge formula underestimated dpi by about 29 percent). Compute the centre-to-centre pixel distance of the two top markers, divide by their centre-to-centre distance in mm from the frozen layout, and multiply by 25.4; average with the left-pair vertical spacing. Preview measurements are scaled to full-resolution pixel units before the division. Reject below 200, warn below 250. Re-measured on the still before decode (D-021) |
| Gate 3 - not blurred | Variance of the Laplacian on a native-resolution crop (512 x 512 px) of the sheet's name line or first answer block, taken from the full-resolution frame. A downscaled preview hides blur, so the preview cannot serve this gate. The threshold is calibrated on the real-sheet corpus (P2.10), not on synthetic blur (D-028) |
| Gate 4 - uniformly lit | 16-block luminance spread (the P3.1 classifier): reject above 60; above 40 routes thresholding to the adaptive path |
| Gate 5 - markers visible | ArUco detector returns at least 3 IDs with the reserved corner regions unoccluded. This gate owns the marker count |
| Gate 6 - single sheet (preset-aware) | On 1-up presets: the largest detected quad covers more than 60 percent of the frame and no second comparable quad exists. On 2-up presets: exactly two comparable quads are permitted, one inside each half; a third quad, or two quads in one half, fails. Two-up pages carry two quads by design (D-026) |
| Evaluation budget | Gates run on the live preview (at most 960 px long edge) at most five times per second, with at most 60 ms per evaluation, in the worker (D-027). Gate 3 reads its own native-resolution crop |
| UI | `scan-view.js`: four corner viewfinder boxes tracking expected marker positions; live pass/fail chips per gate; auto-capture when all gates hold for 3 consecutive frames (debounce prevents mid-motion capture); audible/haptic confirmation |
| Still capture | Auto-capture triggers a still (ImageCapture or the input-capture fallback, D-021); every gate re-measures the still before decode |
| PDF path | Gates run in the PDF batch path too (Gates 1 and 6 are trivially true for one-page sheets; the effective-dpi gate is the useful one). Pages render at 200 effective dpi or better and are measured the same way |
| Verification | Gate unit tests with synthetic inputs per gate; the marker-spacing dpi formula tested against a known layout; blur threshold calibration recorded from the corpus; two-up Gate 6 tests; auto-capture debounce test; live dry-run protocol on both target phones recorded in Work_Log |

## 7.5 P3.5 - Robustness Harness, Calibration, and the v1.0 Release Gate

Objective: measure the hardened pipeline, calibrate its parameters, and gate the first release on the numbers.

**Table 28: P3.5 specification**

| Concern | Specification |
| --- | --- |
| Harness | `tests/fixture-factory/` robustness harness: synthetic degradations over the fixture set - rotation, perspective warp, shadow overlay, one-corner occlusion, brightness and contrast variants and, in revision 1, Gaussian blur in sigma steps, JPEG re-encoding in quality steps, sensor noise, radial lens distortion, and cylindrical paper curl. Each is decoded with per-mark accuracy and review-route rates recorded. Distortion and curl are expected to raise `non-planar-suspect`; they are measured as flagged-or-correct, never as silent errors |
| Degraded set | The harness's degraded outputs form the standing degraded fixture set; results recorded in Work_Log with their numbers (they feed the Phase 5 and deferred-item triggers) |
| Real-sheet gate (D-028) | On the P2.10 corpus, measured over every corpus mark against adjudicated truth: silent error rate at or below 0.5 percent of auto-accepted marks; per-mark accuracy at or above 98 percent (initial, calibrate); review-route rate reported. The synthetic numbers are necessary but not sufficient |
| Calibration loop | Run on the synthetic harness first, then on the corpus, following the direction table in `plan/10` §10.4 (which replaces the earlier single-direction wording). Every change to a band edge, tier, ratio or sample rate is a DECISIONS record and an Appendix A update |
| v1.0 targets | Per-mark accuracy at or above 99.5 percent on the clean set; at or above 98 percent on the degraded set; review-route rate 5-10 percent degraded and 1-2 percent clean; occluded-corner decode 100 percent of one-of-four-occluded synthetic warps; the real-sheet gate as above |
| Release checklist | Installability checks per D-031 (manifest and installability criteria in a headless run; service worker active; offline reload of every route); manifest within budget; `check-licenses` green; all suites green; harness and corpus numbers recorded in Work_Log; version tagged v1.0.0. Lighthouse category scores may be recorded, but the PWA category no longer exists and is not a gate |
| Verification | Harness runs are reproducible; targets met and recorded; release checklist signed in Work_Log in S11B. This item's completion, together with the S11B buffer, **is** the v1.0 milestone gate (M3) |
### 7.5a Permanent AI-led robustness experiments (16/12/26)

This subsection supplements the P3.5 harness specification and does not change its acceptance criteria.

- The implementation AI generates, validates, scans, diagnoses and reports synthetic degraded-image experiments automatically.
- The harness must preserve per-case measurements and experiment configuration, including the exact code/configuration version and seed.
- Experimental preprocessing, localization, measurement and parameter candidates stay isolated from production defaults until regression-tested and owner-approved.
- Tuning and holdout sets must remain separate; accuracy claims must not be tuned against the reporting set.
- Synthetic degradation results are not physical evidence. The real-sheet corpus gate (D-028) remains required for physical/camera/printer/paper/lighting claims.
- The owner is asked only for genuine physical-device validation, essential decisions and acceptance.

## 7.6 S11B - Recognition Buffer Sprint (Before the v1.0 Gate)

Objective: absorb slippage in Phase 3 before the v1.0 release gate, so that M3 is never reached by compressing the calibration. The original plan placed its only buffer after v1.0, where it could not protect that gate (D-035).

**Table 28a: S11B specification**

| Concern | Specification |
| --- | --- |
| Length | Two weeks, with no scheduled features |
| Permitted use | Finish any P3.x item that slipped; rerun the synthetic harness and the real-sheet gate after any calibration change; complete the release checklist |
| Not permitted | New features; pulling P4 work forward; changing a parameter without a DECISIONS record |
| Exit | Real-sheet gate met and recorded; synthetic targets met; release checklist signed -> v1.0 (M3) |
| If unused | The remaining time re-runs the full verification protocol and re-records the numbers. The milestone date does not move earlier |
