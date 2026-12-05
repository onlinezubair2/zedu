# Fixture Factory Design

**Status:** P0.7 design artifact
**Builds in:** P2.3
**Extended in:** P3.5

## 1. Purpose

The fixture factory generates deterministic OMR test sheets and fills them from ground-truth answer data. It is the verification asset that measures per-mark accuracy and review-route rates. Every recognition claim is measured against the fixture set.

## 2. Directory Layout

```
tests/fixture-factory/
  factory.js          # Sheet renderer + fill synthesiser
  config.js           # Preset definitions, layout parameters
  run.js              # CLI entry: `node tests/fixture-factory/run.js`
  expected_marks.csv  # Ground truth CSV mirroring predecessor format
  README.md           # Usage instructions
```

## 3. Deterministic Rendering

The factory uses headless Canvas2D (node-canvas, MIT, dev-only per Appendix B) to render sheets at 300 dpi. The same inputs produce byte-identical fixtures on every run. This determinism is what makes the fixture regression CI-able rather than ritual.

### 3.1 Input Model

The factory accepts three inputs:
- **Presets**: Sheet layout definitions (columns, rows, bubble radius, spacing) from the frozen template IDs.
- **Ground truth**: Per-student answers JSON (`{ rollNumber, answers: { [questionId]: option } }`), an answer key, and set-code / digit-grid definitions.
- **Degradations** (robustness harness): Synthetic transforms applied to clean renders - rotation, perspective warp, shadow overlay, one-corner occlusion, brightness/contrast, Gaussian blur, JPEG re-encoding, sensor noise, radial lens distortion, cylindrical paper curl.

### 3.2 Clean Fill Synthesis

Clean mode produces well-formed fills with distinct ink:
- Filled bubbles: grey ratio ~0.15 (dark, distinct ink), fill ratio ~0.92 of bubble area.
- Empty bubbles: grey ratio ~0.85 (light, paper-like), fill ratio ~0.02.
- Set-code digits: rendered as filled rectangles matching preset grid geometry.
- Confidence bands are not rendered on fixtures; they are measured by the downstream reader module.

### 3.3 Output Format

- PNG at 300 dpi, one file per student sheet.
- Optional PDF via the print path (`check-sheet-print`).
- `expected_marks_ground_truth.csv` per the predecessor format: columns for roll, student name, per-question correct/wrong/unanswered, total, percent, grade, rank.

## 4. Fixture Set Composition

### 4.1 Core Set (Sprint 6 / P2.3)

- 10 students, known ground-truth key.
- Each student exercises a different pattern: all-correct, all-wrong, random, set-code edge cases, near-blank (fill ratio < 0.30), and mixed-confidence fills.
- Expected outcome: 10/10 students decode and grade against ground truth with per-mark accuracy 100%.

### 4.2 Degraded Set (Sprint 10 / P3.5)

Built by applying synthetic degradations to the core set. Each degradation step produces a measurable increase in review-route rate or a correct-but-flagged result. Key degradation tiers:

| Degradation | Parameter Range | Expected Impact |
|---|---|---|
| Rotation | 0-5 degrees | Minimal review routing |
| Perspective warp | Up to 8 px corner displacement | Below 2 px reprojection error |
| Shadow overlay | Gradient intensity 0.15-0.40 | Non-uniform classification |
| One-corner occlusion | 15-25% of corner area | Fallback decode, < 3 px error |
| Brightness | -30% to +30% | Near-zero impact at Otsu |
| Contrast | 0.6-0.85 | Gradual review-route increase |
| Gaussian blur | Sigma 0.5-2.0 | Accuracy drop above sigma 1.0 |
| JPEG re-encoding | Quality 60-95 | Near-zero impact at quality 95+ |
| Sensor noise | ISO 400-1600 equivalent | Minimal impact on Otsu path |
| Radial lens distortion | Barrel coefficient 0.01-0.03 | `non-planar-suspect` flag |
| Cylindrical curl | Radius 200-800 px | `non-planar-suspect` flag |

Each degraded fixture is decoded and the results are recorded with per-mark accuracy and review-route rates. Distortion and curl are expected to raise `non-planar-suspect`; they are measured as flagged-or-correct, never as silent errors.

## 5. Robustness Harness

The robustness harness (`tests/fixture-factory/harness.js`) runs the full recognition pipeline on the degraded fixture set and reports:

- **Per-mark accuracy**: fraction of marks decoded correctly vs. ground truth.
- **Review-route rate**: fraction of marks routed to `pending-review` by confidence bands.
- **Flag rate**: fraction flagged as `non-planar-suspect`, `non-uniform`, `faint-or-unread`, or `near-blank`.
- **End-to-end correctness**: do all 10 students decode and grade against ground truth?

### 5.1 Release Gates

Harness numbers form directional gates for release decisions (D-015, Chapter 10.5):

| Gate | Metric | Target |
|---|---|---|
| Clean set | Per-mark accuracy | 100% |
| Clean set | Review-route rate | 0% (no review on perfect fills) |
| Shadow degraded | Non-uniform classification | >= 80% of shadowed sheets |
| Occluded corner | Correct decode rate | >= 90% |
| JPEG quality 90 | Per-mark accuracy | >= 95% |
| Blur sigma 1.5 | Per-mark accuracy | >= 90% |
| All degraded | Silent errors | 0 (flags-or-correct only) |

### 5.2 Calibration Loop

Parameters marked *calibrate* in Appendix A get their final value from the fixture set and harness, written back into the parameter card. The calibration loop:

1. Run the harness on the current parameter configuration.
2. Record numbers in `Work_Log.md`.
3. Adjust parameters in 0.01 steps (band edges, threshold k, faint-empty ratio).
4. Re-run. Repeat until targets are met.
5. Write the calibrated value into Appendix A with its source.

## 6. Verification

The fixture factory is verified by:

1. **Determinism**: `node tests/fixture-factory/run.js --sha256` computes SHA-256 of all output files; re-running produces the same hash.
2. **Self-test regression**: `tests/fixture-factory/omr-fixture-selftest.js` runs the core set through the recognition pipeline, asserts 10/10 decode and per-mark accuracy 100%.
3. **Harness regression**: `tests/fixture-factory/harness-selftest.js` runs the degraded set and asserts flag rates and accuracy targets.
4. **Print path**: `npm run check-sheet-print` renders every preset and audits it (corner markers preserved, one page per sheet, no trailing blank).

## 7. Integration with the Programme

The fixture factory is a first-class build asset:

- **Phase 1**: Verified against typed results (grading core consumes answer data).
- **Phase 2**: Produces the OMR test set; the renderer, detector, and fixture factory share one geometry source.
- **Phase 3**: The harness extends the factory with degradations; numbers gate the v1.0 release.
- **Phase 4-5**: Every sprint runs the baseline gate and the fixture set regression; recognition-touching sprints add the harness gates.

The real-sheet corpus (P2.10, D-028) complements the fixture set: fixtures prove self-consistency of the pipeline; the real-sheet corpus measures on physical sheets and phone photographs. The real-sheet corpus gate (40 core, 20 degradation, 99.5% per-mark accuracy, <= 5% review-route) is the first measurement on physical media and is required before v1.0.

## 8. Dependencies

| Component | License | Role |
|---|---|---|
| node-canvas (`canvas`) | MIT | Headless Canvas2D for fixture rendering (dev-only, Appendix B) |
| jsPDF | MIT | PDF export path (via `check-sheet-print`) |
| fflate | MIT | ZIP packaging for fixture exports |

All are permissive-licensed per D-016 and D-036.
