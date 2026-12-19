# ZEDU-OMR-CRP-01 — Phase 2 Candidate Development Specification

**Status:** implementation-ready specification only; **not implemented** and **not authorized for production**.  
**No duration metric is part of candidate selection or acceptance.**

## 1. Problem statement
The measured failure is interior fill inflation under combined degradation, amplified by a global pixel threshold. The experimental campaign bypasses production QR/ADM/registration and cannot establish production reliability. Candidate work must improve the measured signal without creating false-empty or silent errors and must be evaluated on independent base sheets.

## 2. Relevant existing production functions and constants

| File | Function/constant | Relevance |
|---|---|---|
| `src/services/omr-reader.js` | `innerFillRatio` (line 50), `sampleQuestionsFromImage` (line 80), `readSheet` (line 141) | fill measurement and orchestration |
| `src/services/mark-confidence.js` | `EMPTY_MAX=0.09`, `MARKED_MIN=0.14`, `BAND_WIDTH=0.05`, `MARGIN_MIN=0.05`, `routeQuestion` | fixed decision bands and routing |
| `src/services/adm-reader.js` | `DEFAULT_THRESHOLD=128`, map-driven sampling | production path |
| `src/services/scan-decoder.js` | `decodeSheet` QR/M00 dispatch | production path |
| `src/services/thresholding.js` | Otsu, degenerate guard, local methods | possible adaptive threshold |
| `src/services/sheet-geometry.js` | `BUBBLE_DIAMETER_PX`, layout | canonical geometry |
| `src/services/metadata-geometry.js` | answer-grid top | canonical layout |
| `spikes/omr-overnight-campaign/campaign-runner.mjs` | experimental candidate thresholds | must not be treated as production |

## 3. Confirmed defects / design constraints

1. Pixel threshold changes fill nonlinearly; threshold 216 marks shadowed empty interiors, 200 misses an erased/light genuine mark.
2. Fixed fill bands alone cannot separate shadowed empty from genuine erased/light marks across the observed range.
3. The sample path lacks local background/illumination normalization and annulus contrast.
4. The campaign path is not production QR/ADM; a candidate proven only in the campaign is insufficient.
5. `innerGreyRatio`/paper-baseline faint check is inactive in the campaign because the sampler does not supply it.
6. Double-mark truth and single-select semantics are not aligned; must be clarified before scoring.
7. Base identities repeat across batches; hashes/seeds are not independent evidence.

## 4. Proposed candidate approaches (research only)

Evaluate one principal variable at a time against the same frozen inputs:

- **A. Local background normalization:** estimate local paper/background around each bubble; measure ink relative to local background rather than global intensity.
- **B. Interior-to-annulus contrast:** calibrated annulus and interior statistics; require evidence that the annulus does not overlap the interior and that it improves separation.
- **C. Adaptive threshold (Otsu/Sauvola):** compare against fixed thresholds using the production path; do not assume adaptive is safer.
- **D. Multi-feature decision:** interior mean, fill, ring mean, variance/edge; use a fixed, explainable rule or calibrated confidence, not an opaque model.
- **E. Confidence/review routing:** explicit review band and safety-first fallback; measure review burden and silent errors.
- **F. Production-path candidate:** implement in an isolated copy of the QR→ADM path, not just the canonical sampler.

A candidate fails if it reduces false-filled by increasing false-empty or silent errors elsewhere.

## 5. Mandatory diagnostic instrumentation
Per bubble event record:
- campaign/base/derivative IDs, fixture hash, base identity;
- ground truth, predicted state, candidate/config hash;
- sampling coordinates, radius, border exclusion;
- pixel threshold, local background/paper baseline;
- interior fill, interior mean/min/max histogram, annulus mean/contrast, background mean;
- processing parameters and degradation combination;
- automatic vs review decision and confidence;
- downstream selected answer and sheet result.

Persist raw per-bubble records for every failure and a sample of non-failures.

## 6. Isolation and comparison
- Use a disposable candidate workspace; production source remains unchanged.
- Use identical development, validation and frozen holdout partitions by base identity.
- Freeze candidate source/config hash before holdout.
- Compare against the current production approximation and the campaign baseline.
- Record commands, source hashes, dataset hashes, seeds and outputs.
- No holdout use for selection; if used, retire that holdout and create a new independent one.

## 7. Required regression
- Full existing unit/integration/browser suites unaffected.
- Clean/light/erased/partial/double/stray/shadow/glare/noise/quantize/blur combinations.
- Per-base worst case and false-filled/false-empty/review breakdown.
- No production threshold/constant change without separate approval.
- No evidence deletion or historical report rewrite.

## 8. Acceptance
Use the existing commercial-readiness acceptance criteria unchanged. A candidate must:
- not increase silent errors;
- report false-filled, false-empty, review and silent-error rates with explicit denominators;
- satisfy the existing review/false-decision requirements on independent base sheets;
- pass a frozen global holdout once;
- remain within existing performance/reliability requirements (not duration-ranked).

## 9. Rollback and preservation
- Candidate is isolated; production files remain byte-unchanged.
- Preserve all candidate runs, failed candidates and raw logs.
- If a production proposal is later authorized, prepare exact files/functions, behavior delta, regression impact, rollback and owner approval before implementation.

## 10. Explicit owner approvals required
- Any production recognition, threshold, geometry, dependency or configuration change.
- Any candidate implementation in production source.
- Any frozen holdout execution after candidate freeze.
- Any new formal campaign.
- Any commit, push, deploy, tag or release.
