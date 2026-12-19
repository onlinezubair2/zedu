# ZEDU-OMR-CRP-01 — Phase 2 Recognition Pipeline Audit

**Evidence class:** source inspection + historical synthetic results  
**No production file was modified.**

## 1. Production data flow

| Stage | Implementation | Behavior |
|---|---|---|
| Image intake | `src/services/scan-decoder.js` | `decodeSheet` decodes the sheet QR; only schema `M00` is dispatched to `readAdmSheet`; other schemas fail closed |
| Registration/ADM | `src/services/adm-reader.js` | map-driven geometry; `DEFAULT_THRESHOLD=128`; samples each mapped bubble through `innerFillRatio` |
| Bubble measurement | `src/services/omr-reader.js` | `innerFillRatio` counts pixels `<= threshold` in an inset circle; `fill=dark/total` |
| Diagnostic threshold | `src/services/thresholding.js` | `binarize` computes Otsu and illumination diagnostics; it is **not** automatically passed into the campaign sampler |
| Classification/routing | `src/services/mark-confidence.js` | fixed bands: `EMPTY_MAX=0.09`, `MARKED_MIN=0.14`, `BAND_WIDTH=0.05`; single/multi routing, margin `0.05`, review referral |
| Downstream | `readSheet` returns `reads`, `reviewItems`, diagnostics | Campaign measures bubble states; production scoring/export is not exercised by the campaign |

`sampleQuestionsFromImage` is not called by the production `scan-decoder`/`adm-reader` path. In the experimental runner it is called directly with canonical geometry and a candidate pixel threshold. This is a material fidelity gap.

## 2. Sampling behavior

`innerFillRatio` (omr-reader.js:50–67):
- Input is grayscale; conversion uses luma when RGBA.
- `r = radius * (1 - BORDER_EXCLUSION)`, `BORDER_EXCLUSION=0.3`.
- Counts `gray.data[y*width+x] <= threshold`.
- Returns `dark/total`; invalid/clipped regions are clipped by `x0/x1/y0/y1`; no explicit failure.
- No local background, illumination normalization, annulus, edge, or anti-alias term.

`sampleQuestionsFromImage` (omr-reader.js:80–111):
- Uses `sheetGeometry.getOmrBubbleLayout` with `CONTENT_LEFT_PX` and `metadataGeometry.getAnswerGridTopPx(preset)`.
- `radius = BUBBLE_DIAMETER_PX / 2`; `threshold = opts.threshold ?? 128`.
- Returns per-question options with `fill` only; no `innerGreyRatio`.

`BUBBLE_DIAMETER_PX` is defined in `src/services/sheet-geometry.js` (line 19), not in `standard-sheets.js`; the phase directive’s reference to `standard-sheets.js` is a path/description discrepancy.

## 3. Geometry behavior

- `sheetGeometry.getOmrBubbleLayout` computes canonical EVB answer positions from preset, question count, options and band settings.
- The synthetic renderer and the experimental sampler call the **same** layout function. Coordinate agreement is therefore tautological in the campaign; it does not validate registration, scale, perspective or real ADM geometry.
- Production ADM geometry is map-driven (`adm-reader`); it is not exercised by the campaign.
- No synthetic fixtures were registered/warped through the production homography path in this campaign.

## 4. Classification and ambiguity

`mark-confidence.js`:
- `bandBubble`: empty `<=0.09`; marked `>=0.14`; between is `review`.
- Single-select: chooses best fill; if a second contender is within `MARGIN_MIN=0.05`, review; best in review band -> review.
- Multi-select: each option independent; any review -> question review.
- Unattempted floor: best `<=EMPTY_MAX` -> unattempted.
- Faint/unread check requires `innerGreyRatio` and `paperBaseline`; the campaign sampler does not provide `innerGreyRatio`, so that check is inactive in the campaign.
- `routeQuestion` determines the selected answer; `readSheet` exposes per-option decisions. The campaign scores per-option states, not the final selected answer alone.

Multiple-mark behavior:
- The synthetic `double` style expects two filled options in a single-select question. Bubble sampling detects both, but single-select routing is designed to select one (or refer to review). The campaign’s bubble-level scoring is not a test of production multiple-mark interpretation.
- `SHEET-0050` failures are empty-bubble false-fills; they do not prove a double-mark handling defect.

## 5. Downstream interpretation

- The campaign compares bubble states directly; it does not run QR identification, ADM mapping, answer selection, scoring, review UI, or exports.
- A bubble-level false-filled/false-empty result may be converted differently by production answer selection. That conversion is **unverified** for these fixtures.
- Production `readSheet` returns `reviewItems`; the campaign records review counts but not a complete downstream review workflow.

## 6. Defects and uncertainties

### Established
1. Pixel threshold is a direct input to fill and is not the same as the fixed fill-decision bands.
2. The experimental path bypasses production QR/ADM/registration.
3. No `innerGreyRatio`/paper-baseline faint check in the campaign.
4. No local background/illumination normalization in either measured sampler.
5. Outline is excluded from the fill region; the annulus is diagnostic only.

### Unverified
- Production ADM/QR behavior on degraded sheets.
- Real-scale/perspective/registration effects.
- Production multi-mark routing and scoring.
- Whether production sheet presets share the synthetic canonical layout.
- Whether any production caller supplies an Otsu-derived threshold rather than the default 128.

## 7. Audit conclusion
The campaign is a **synthetic canonical-geometry threshold study**, not an end-to-end production recognition test. Its failure measurements are useful for diagnosis, but its 100% validation/tuning result cannot support commercial readiness.
