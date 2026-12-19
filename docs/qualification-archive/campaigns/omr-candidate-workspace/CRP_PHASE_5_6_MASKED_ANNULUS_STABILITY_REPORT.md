# ZEDU-OMR-CRP-01 — Phase 5.6 Masked Annulus Stability Report

**No duration metric is used.**

## 1. What was checked
- Neighbor-filled-bubble exclusion at `1.05r`.
- Annulus `1.30r–1.75r`.
- Interior `0.70r`.
- Threshold `bgMean - max(25, bgStd)`.
- S50/S100/S150/S200 and light marks under rotation/perspective/noise.

## 2. Findings
- The mask prevents the original contamination where neighboring fills pulled background mean down to ~190–212 and raised std to ~65–76.
- On corrected runs, the effective background is stable and the candidate produces 0 false-filled / 0 false-empty across the 16 Phase 5.5 regression runs and the 8 Phase 5.6 evaluable bases.
- No sparse-annulus collapse was observed in the tested layouts.
- The mask excludes other bubble regions but not all non-bubble dark content (e.g., unrelated page marks); that remains a potential contamination source.

## 3. Limitations
- No calibrated annulus quality metric or minimum sample rule was established.
- Sparse/occluded annulus behavior is not fully characterized.
- Review routing was not triggered.
