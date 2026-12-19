# ZEDU-OMR-CRP-01 — Phase 2 OMR Failure Mechanism Report

**Status:** COMPLETE — PARTIAL ROOT CAUSE; REMAINING MECHANISMS UNVERIFIED  
**Evidence classes:** historical synthetic results, source inspection, disposable synthetic diagnostics  
**Actual campaign root:** `D:\REA cloned apps\spikes\omr-commercial-readiness` (the directive path omitted `spikes`; reports are placed at the actual root)

## 1. Executive findings

1. The 3,204/3,454 false-filled totals are **repeated evaluations of regenerated fixtures**, not 3,204 independent failure mechanisms. They reduce to 250 positions in two base identities: `SHEET-0046` and `SHEET-0050`.
2. The dominant failure is not a wrong bubble coordinate and not a uniform outline leak. It is **pixel-binarization sensitivity under combined shadow/brightness/noise and contrast/quantize/noise**.
3. The experimental campaign path is **not the production recognition path**. It calls `sampleQuestionsFromImage` with canonical geometry and candidate pixel thresholds. Production `decodeSheet`/`readAdmSheet` uses the QR/ADM map-driven path with a default threshold and registration. Historical campaign results therefore cannot establish production reliability.
4. At pixel threshold 216, shadowed empty interiors cross the fixed fill bands (`EMPTY_MAX=0.09`, `MARKED_MIN=0.14`) and are auto-marked. At 208 the same interiors mostly fall to empty/review; at 200 they fall to empty but an erased/light genuine mark becomes false-empty.
5. The 100% validation/tuning result is not a generalization result: partitions contain single-effect variants and repeated base identities; combined degradation and the frozen global holdout were not used for selection.
6. Geometry/registration was not validated by this campaign: renderer and sampler share the same canonical layout, so coordinate agreement is tautological. Production ADM registration is untested here.

## 2. Recognition pipeline map

### Production path (source-inspected)
- `src/services/scan-decoder.js`: `decodeSheet` decodes QR; M00 routes to `readAdmSheet`; unknown/unsupported templates fail closed.
- `src/services/adm-reader.js`: `DEFAULT_THRESHOLD=128`; map-driven bubble geometry; `sample()` calls `innerFillRatio()`.
- `src/services/omr-reader.js`: `innerFillRatio` (line 50), `sampleQuestionsFromImage` (line 80), `readSheet` (line 141).
- `src/services/mark-confidence.js`: fixed bands `EMPTY_MAX=0.09`, `MARKED_MIN=0.14`, `BAND_WIDTH=0.05`, `MARGIN_MIN=0.05`; `routeQuestion` resolves single/multi selections and review.
- `src/services/thresholding.js`: Otsu + degenerate guard; sampling threshold is separate from the fill-band decision.

### Experimental path (source-inspected)
- `spikes/omr-overnight-campaign/campaign-runner.mjs`: generates synthetic sheets from `sheetGeometry`, calls `sampleQuestionsFromImage` with candidate threshold, then `readSheet`; writes `stress-best.json`.
- `spikes/omr-commercial-readiness/forensics/forensics-runner.mjs`: clone of the runner with per-bubble fill and annulus diagnostics; forced stress candidate.
- The campaign **does not** exercise QR decode, marker registration/homography, ADM map-driven sampling, or the browser import path.

## 3. Pixel-level measurement

`innerFillRatio(gray, cx, cy, radius, threshold)`:

- Samples a circle of radius `radius * (1 - BORDER_EXCLUSION)`, `BORDER_EXCLUSION=0.3`.
- Counts a pixel as ink when `gray <= threshold` (default 128; campaign candidates 200/208/216).
- `fill = dark / total` inside the inset circle.
- No local background subtraction, illumination correction, annulus normalization, anti-alias handling, or per-bubble calibration.
- Grayscale conversion is fixed luma; no color-channel decision.
- The printed outline is excluded by the 30% inset, but shadow/paper pixels below the threshold remain inside the sampled area.

This explains why the candidate threshold changes both the measured fill and the automatic decision. The fixed fill bands are not the primary variable; the **pixel threshold** is.

## 4. Reconstruction of SHEET-0046

Fixture condition: EVB-S50, 5 options, alternating pattern, `partial` mark, normal outline, bubbleScale 0.85, effects shadow + brightness 0.92 + noise 14.

Measurements from disposable `forensics/run-004` (threshold 216, seed 9,000,000):

- 200 of 250 bubbles false-filled; all 200 are expected-empty positions.
- Expected-empty measured fill: min 0.162, mean 0.229, max 0.535.
- Expected-filled measured fill: mean 0.57.
- Annulus darkness for false-filled bubbles: 0.252–0.287, mean 0.258; expected-filled annulus is also ~0.26.
- 101 false-filled bubbles have fill 0.15–0.20; 60 have 0.20–0.25.

Interpretation: the empty bubbles are not being missed geometrically. Their interior becomes sufficiently dark under shadow/brightness/noise that a high pixel threshold counts shadow as ink. The annulus is not the discriminator and does not explain the variation; the failure is inside the sampled interior. The partial-mark style affects the genuine marks (mean 0.57), not the empty-bubble false-fill.

## 5. Reconstruction of SHEET-0050

Fixture condition: EVB-S25, 4 options, all-A pattern, `double` mark, normal outline, bubbleScale 0.85, effects contrast 0.82 + quantize 10 + noise 14.

Measurements from `forensics/run-004` (threshold 216):

- 50 of 100 bubbles false-filled; all false-filled are expected-empty.
- Expected-empty fill: min 0.349, mean 0.378, max 0.415.
- Expected-filled fill: mean 1.00.
- Annulus darkness: empty ~0.259–0.263; filled ~0.32.

Interpretation: the double-mark pattern itself is valid; expected double marks are detected. The failure is that empty bubbles acquire fill 0.35–0.42 under contrast/quantization/noise, crossing the fixed marked band. This is another pixel-threshold/combined-degradation failure, not “double marks mistaken for single marks.”

## 6. Threshold comparison

Same disposable fixture/seed, forced stress candidate:

| Pixel threshold | False-filled | False-empty | Review | Stress accuracy |
|---|---:|---:|---:|---:|
| 216 | 250 | 0 | 9 | 77.96% |
| 208 | 10 | 0 | 30 | 96.60% |
| 200 | 0 | 1 | 1 | 99.83% |

- 216 is unsafe under shadow/partial and contrast/quantize.
- 208 reduces 0046 false-filled to 10 and moves much of 0050 to review; it still has automatic false-filled.
- 200’s single false-empty is `SHEET-0048`, erased/light outline, blur+gamma+noise, Q21A fill 0.08675 at threshold 200. It sits just below `EMPTY_MAX=0.09`; at higher thresholds the genuine mark is counted. This is a boundary miss caused by the fixture’s erased/light composition, not evidence that 200 is safe.
- No candidate is production-safe from this comparison.

## 7. Established, plausible, unverified

### Established
- False-filled events are concentrated in two base identities and two combined conditions.
- Sampling coordinates are inside expected bubbles; no coordinate failure is demonstrated.
- The dominant mechanism is interior fill inflation from thresholding combined degradations.
- The campaign’s sampling path is not the production QR/ADM path.
- The 100% validation/tuning result does not include the combined stress conditions and is not a frozen global holdout.
- Threshold 200 creates a false-empty on an erased/light genuine mark.

### Plausible but not fully proven
- Shadow direction/brightness interaction is the direct cause of the 0046 empty fill; the measured fill supports it but raw per-pixel intensity histograms were not persisted in the main campaign.
- Quantization creates dark empty regions for 0050; fill measurements support it.
- Outline contamination contributes a baseline but does not explain the false-filled variation.
- Noise makes the boundary less stable; exact contribution is not isolated.

### Unverified
- Production ADM/QR recognition behavior on these conditions.
- Geometry/scale/perspective under warped or photographed sheets.
- Erasure and pencil behavior outside the one false-empty case.
- Multi-mark handling in the production path.
- Any physical printer/paper/camera behavior.

## 8. Evidence references and hashes

- Production source: `omr-reader.js` `E2FCDB75...`, `mark-confidence.js` `CE423AD3...`, `thresholding.js` `DC28FD12...`, `sheet-geometry.js` `C9CD2C99...`, `metadata-geometry.js` `090DD48D...`, `scan-decoder.js` `36DDF13B...`, `adm-reader.js` `38F13D7B...`, `standard-sheets.js` `CA7A24F8...`
- Campaign runner: `5C1538B07C5F4012...`
- Diagnostic runner: `03ED439A642ACE69...`
- Diagnostic result: `forensics/run-004/results/stress-forensics.json` `D4F36CE437E7CF38...`
- Historical reports: see Phase 0 baseline register.

## 9. Conclusion

**PARTIAL ROOT CAUSE ESTABLISHED.** The false-filled mechanism is a measurable pixel-threshold/combined-degradation effect inside the bubble interior, concentrated in two regenerated base identities. The historical campaign is not a production-path validation. Candidate development must use the production recognition path, independent base-sheet partitioning, a frozen holdout, and explicit false-filled/false-empty/review accounting.
