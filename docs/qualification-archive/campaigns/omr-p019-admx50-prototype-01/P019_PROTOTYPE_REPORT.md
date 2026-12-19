# P0.19 ADM-X50-v2 Isolated Prototype Report

## Status

`END-TO-END DECODE PASS / REVIEW-CLEAN FAIL`

The isolated prototype decodes all 30 synthetic sheets correctly, but the frozen E2 adapter flags a large fraction of empty answer bubbles as `review`. The sheet is not ready for physical-validation planning in this form.

## Scope and boundaries

- Prototype only; no production integration.
- No changes to E2, C4, P0.10/P0.12 adapter, thresholds, or candidate logic.
- No Git operations.
- No physical print/camera claims.
- Fixtures are synthetic, upright, clean renderings at 2480x3508.

## Authoritative inputs

- P0.18 `ADM-X50-v2`, version `2.0.0`.
- P0.18 reference SHA-256:
  `6C29F701324BCF705409AB59B1FD8A56DF203BDABFC21DFF293830F63B038FE6`.
- P0.18 reference coordinates are in 2480x3508 page pixels.
- P0.12 adapter maps source 2480x3508 into its 2481x3508 canonical canvas.

## Fixtures and partition

- 30 fixtures: 6 pattern families x 5 repetitions.
- Patterns: `allA`, `alternating`, `random`, `boundary`, `sparse`, `mixed`.
- Ground truth includes 1,500 answer decisions: 1,215 marked answers and 285 intentional blanks.
- Identity ground truth: 10 digits per sheet, 300 digits total.
- Partition:
  - development: S01-S06
  - validation: S07-S12
  - locked holdout: S13-S30
- The locked partition was not used to tune fixture generation or the adapter. One evaluation-only column-index defect was corrected during evaluation; it did not alter images, sheet geometry, or adapter behavior.

## Results

| Partition | Sheets | Decode pass | Clean pass | Answer correct | Correct blank | Identity exact |
|---|---:|---:|---:|---:|---:|---:|
| development | 6 | 6 | 0 | 243 | 57 | 6 |
| validation | 6 | 6 | 0 | 243 | 57 | 6 |
| locked holdout | 18 | 18 | 0 | 729 | 171 | 18 |
| **Total** | **30** | **30** | **0** | **1,215** | **285** | **30** |

### Registration and QR

- QR payload exact: 30/30.
- All four ArUco markers detected: 30/30.
- Observed marker enumeration order: `[0,1,3,2]`.
- Marker-derived homography residual:
  - mean 0.501 px
  - max 0.945 px
- Adapter execution: 30/30 `ok`.
- Marked-bubble counts exactly match ground truth: 30/30.
- Total marked bubbles: 1,800 = 1,500 answers + 300 identity digits.
- No `out-of-bounds`, `processing-failure`, or `missing-region` results.

### Answer recognition

- 1,215/1,215 marked answers correct.
- 285/285 intentional blanks remained blank.
- No wrong, missed, multi-marked, or unexpected-mark decisions.
- Answer review total: 2,295 bubbles across 30 sheets.
- Per-sheet empty-answer review range: 50 to 98 of 150 empty answer bubbles.

### Identity recognition

- Identity strings exact: 30/30.
- Identity review total: 474 bubbles; 15 to 16 per sheet.
- Identity decoding uses the single `marked` digit per column and is unaffected by empty-column reviews.

## Root-cause diagnosis

The P0.18 printable SVG places the option letter `A-D` inside every answer bubble. Empty answer bubbles therefore contain a small black glyph inside the adapter's sampling area.

Observed on S01:

- Empty answer-bubble local fill: approximately 0.06 to 0.10.
- Empty answer-bubble contrast: approximately 5 to 13.
- With the ideal page-scale mapping, S01 has zero answer reviews.
- With the marker-derived mapping, which is offset by about 0.58 px, S01 has 98 answer reviews.

The classification boundary is therefore extremely sensitive to subpixel registration. The QR, marker registration, and marked-answer recognition all work; the defect is the interaction between in-bubble option labels and the frozen E2 review threshold.

Identity bubbles also contain printed digits and produce 15-16 reviews per sheet, but identity decoding remains exact because reviews are not treated as marked.

## Decision

Do not proceed to physical-validation planning on this exact ADM-X50-v2 printable design.

The prototype proves:

- QR and marker discovery work.
- Marker-to-template registration is accurate.
- The frozen E2 adapter can identify every intentionally marked answer and every filled identity digit.
- The 50Q layout and 10-column identity field decode correctly.

It does not prove:

- Operational review cleanliness.
- Tolerance to print/camera variation.
- Browser or mobile performance.
- Physical validity.

## Recommended next step

Create a new geometry revision that removes option glyphs from inside the answer-bubble sampling region, or explicitly moves them outside the bubbles. Re-run this same 30-sheet evaluation with a fresh locked holdout. Only after review-clean results should rotation, perspective, print noise, and camera-capture trials begin.

## Artifacts

- `fixtures/` - 30 SVG/PNG/JSON fixtures plus manifest.
- `tests/build-fixtures.mjs` - deterministic fixture generator.
- `tests/evaluate.mjs` - registration, adapter, answer, identity, and review evaluation.
- `tests/probe.mjs` - single-sheet diagnostic probe.
- `P019_EVALUATION_RESULTS.json` - per-fixture and partition results.
- `P019_INTEGRITY_MANIFEST.json` - hashes for this report and inputs.

### Artifact hashes

- Fixture manifest SHA-256:
  `6FB55D6DF8F67573F8622A5B2C1A807DA59702A1AFAF12AD894793F409707DD6`
- Evaluation results SHA-256:
  `D5E182B69C6D0C5DC70579147BCBA3CE38E26A55250874596ECD8C65B4DC2165`
- Fixture generator SHA-256:
  `44E8C5BD690110D127E66D6FAFADBE349A5462D10BB3007FE3D8A07C7336049E`
- Evaluator SHA-256:
  `21E7B22AC266E9D74FA4F398D9006DD9C34DE63C80FE705A259AA600F5DF6DBA`
- Probe SHA-256:
  `D2C747292B5CEFE70D4D54133CA725F2C11677F8AF05A905D4B674C509267610`
