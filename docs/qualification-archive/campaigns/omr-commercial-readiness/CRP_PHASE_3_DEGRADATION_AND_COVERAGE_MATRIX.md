# ZEDU-OMR-CRP-01 — Phase 3 Degradation and Coverage Matrix

**Status:** design specification; no fixtures generated and no ranges adopted.  
**No duration metric is included.**  
**Parameter ranges marked `UNRESOLVED` require an experimental or owner decision; no numbers are invented.**

## 1. Individual degradation categories

| Category | Conditions to cover | Parameter record | Expected failure mode | Ground truth | Evidence class | Status |
|---|---|---|---|---|---|---|
| Illumination | uniform, uneven, directional shadow, low/high illumination | direction, gradient, shadow extent | interior fill inflation; false-filled | independent labels | synthetic + physical | design |
| Geometry | perspective, rotation, skew, scaling | homography/angle/scale parameters | coordinate offset; false-filled/empty | independent coordinates + labels | synthetic + physical | design |
| Focus/motion | defocus, motion blur | kernel/severity | edge/fill instability | labels | synthetic + physical | UNRESOLVED ranges |
| Compression | JPEG/WebP-like artifacts, blocking | quality/resampling | quantization dark regions | labels | synthetic + physical | UNRESOLVED formats |
| Resampling | down/up-sampling, DPI mismatch | scale/interpolation | outline/interior contamination | labels | synthetic + physical | UNRESOLVED |
| Paper/background | texture, discoloration, uneven background | texture/gradient | background contamination | labels | synthetic + physical | design |
| Printing | normal/faint/heavy, print scale variation | darkness/scale | outline/faint mark confusion | labels | synthetic + physical | design |
| Mark style | clear, light, partial, thick, irregular, off-centre | style/severity | false-empty/false-filled | labels | synthetic + physical | design |
| Erasure | erased, residual, crossed-out | erasure profile | false-empty/false-filled | labels | synthetic + physical | design |
| Multiple marks | double, multiple, overlapping | count/spacing | selection/ambiguity | labels + policy | synthetic + physical | owner decision |

## 2. Combined degradation matrix

| ID | Combination | Rationale | Required controls | Expected failure | GT/evidence |
|---|---|---|---|---|---|
| C01 | partial mark + shadow + brightness variation + noise | historical dominant failure | same sheet unshadowed/unbrightened; empty controls | false-filled | synthetic diagnostic/validation |
| C02 | double mark + contrast + quantization + noise | historical second failure | single-mark and empty controls | false-filled/ambiguity | synthetic diagnostic/validation |
| C03 | erasure + blur + gamma variation | threshold-200 boundary miss | clean/light/erased controls | false-empty | synthetic diagnostic/validation |
| C04 | perspective + uneven illumination | registration + illumination interaction | flat/even control | coordinate/fill errors | synthetic + physical |
| C05 | faint printing + paper texture + compression | production-like faintness | normal print/texture controls | false-empty | synthetic + physical |
| C06 | light mark + shadow + background variation | faint positive under shadow | clear mark/shadow control | false-empty/false-filled | synthetic + physical |
| C07 | outline variation + resampling + low contrast | outline/interior interaction | outline-only/empty controls | false-filled | synthetic diagnostic |
| C08 | double mark + shadow + blur | combined ambiguity | single/clear controls | review/selection errors | synthetic + physical |

## 3. Severity design
For every condition, record the parameter and severity. Severity levels are `UNRESOLVED` until an experimental calibration establishes meaningful ranges. Do not use arbitrary numeric ranges as if validated. Use paired controls: same base sheet with and without the degradation, plus empty/filled controls.

## 4. Matrix requirements
For every cell record:
- `conditionId`, category, individual/combined;
- `baseSheetId` and derivative lineage;
- transformation profile and exact parameters/order;
- expected failure modes;
- ground-truth version and independent labels;
- evidence class;
- partition eligibility;
- inclusion rationale.

## 5. Coverage priorities
1. C01, C02 reproduction with independent base identities.
2. C03 erasure/light boundary.
3. C04, C06 acquisition/illumination interactions.
4. C05, C07 printing/resampling interactions.
5. C08 multiple-mark policy once owner/academic semantics are fixed.

## 6. Unresolved choices
- Numeric severity ranges for shadow, brightness, noise, blur, compression, perspective and scaling.
- Whether physical capture can be authorized and how it is sourced.
- Double-mark/crossed-out scoring semantics.
- Which combinations are representative enough to justify inclusion.
- Minimum base-sheet count per cell.

These are recorded in `CRP_PHASE_3_OPEN_DECISIONS_REGISTER.md`.
