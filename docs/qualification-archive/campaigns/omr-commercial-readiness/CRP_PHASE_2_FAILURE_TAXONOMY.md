# ZEDU-OMR-CRP-01 — Phase 2 Failure Taxonomy

**Evidence classes:** historical synthetic, source inspection, disposable diagnostics.  
**No production or historical file was changed.**

| Class | Diagnostic question | Evidence | Affected fixtures | Confidence | Status / next experiment |
|---|---|---|---|---|---|
| Geometry error | Is sampling outside the bubble? | Centers and fills measured inside expected bubbles; no coordinate failure shown | 0046, 0050 | High that this is not the primary cause in these cases | Verify with warped/registered production path |
| Scale error | Does resizing alter bubble radius? | Synthetic renders at fixed 2481×3508 with fixed radius; campaign does not vary scale | None proven | Unverified | Scale/resample sweep with production path |
| Perspective error | Does correction leave residual distortion? | Campaign bypasses registration; synthetic sheets are canonical | None proven | Unverified | Registered warp/perspective tests |
| Outline contamination | Are printed outlines counted as ink? | Border excluded by 30%; false-filled annulus 0.252–0.287, similar to genuine filled; interior fill varies | 0046, 0050 | Outline not primary; exact leak unverified | Calibrated annulus with true empty/filled controls |
| Background contamination | Does paper/background inflate fill? | No local background subtraction; paper is 245 but shadow/noise lower it | 0046 | Plausible contributor | Local background/illumination experiment |
| Shadow contamination | Are shadows classified as marks? | False-filled empty interiors 0.16–0.53 under shadow+brightness+noise; at threshold 208/200 fill drops sharply | 0046 | Established dominant mechanism | Shadow-only and severity sweep |
| Noise sensitivity | Do isolated pixels change classification? | Stress adds noise 14; fill changes with threshold; exact pixel contribution not isolated | 0046, 0050 | Plausible | Paired noise-on/off fixtures |
| Partial-mark sensitivity | Are incomplete genuine marks misread? | Genuine partial marks mean fill 0.57; empty shadows mean 0.23; failure is empty inflation, not missed partial marks | 0046 | Established for this case | Partial-mark severity sweep |
| Erasure sensitivity | Are erased responses still detected? | Threshold 200 produced one false-empty on erased/light/blur/gamma Q21A fill 0.08675; at higher threshold it is detected | 0048 | Established boundary case | Erasure/light sweep and review routing |
| Double-mark handling | Are multiple marks routed correctly? | Expected double marks fill 1.00; empty neighbors fill 0.38; campaign measures bubbles, not production selection | 0050 | Failure is empty inflation; multiple-mark routing unverified | Production single/multi routing test |
| Threshold sensitivity | Does a small boundary change alter answers? | Same fixtures: 216 → 250 false-filled; 208 → 10; 200 → 0 false-filled/1 false-empty | 0046, 0048, 0050 | Established | Controlled threshold/feature comparison |
| Sampling instability | Does minor variation change fill? | Repeated seeds/hashes show recurring condition; exact per-pixel stability not measured | All stress | Plausible | Repeated same-base perturbation study |
| Ground-truth defect | Is expected answer wrong/ambiguous? | Synthetic truth is generator-defined; no human-independent verification; double-mark truth conflicts with single-select semantics | 0050 (uncertain) | Unknown | Independent truth audit; clarify single/multi ground truth |
| Downstream interpretation | Is a correct fill converted to wrong answer? | Campaign scores bubble states, not QR/ADM/selection/scoring | All | Unverified | Production end-to-end path test |
| Combined degradation | Do interactions create new failures? | 0046/0050 failures only occur under three-effect combinations; single-effect validation is 100% | 0046, 0050 | Established | Combined matrix with severity and controls |

## Cross-cutting conclusions
- The strongest established class is **threshold sensitivity under combined shadow/brightness/noise and contrast/quantize/noise**, expressed as interior fill inflation.
- Geometry is not indicated as the primary cause in these canonical fixtures, but production registration is untested.
- Outline contamination is not supported as the primary cause; the annulus is similar for false-filled and genuine-filled cases, and the fill region excludes the border.
- Ground-truth and downstream interpretation need independent verification, especially for double marks.
- No single threshold is safe: 216 is unsafe; 208 leaves false-filled; 200 creates a false-empty.

## Required future experiments
1. Production-path reproduction with QR/ADM/registration.
2. Shadow and illumination severity ladder with true empty/filled controls.
3. Pixel-threshold versus local-normalization factorial test.
4. Partial, erased, pencil, stray, double and combined-degradation matrix.
5. Independent truth audit and single/multi selection semantics.
6. Frozen holdout with base-identity partitioning.
