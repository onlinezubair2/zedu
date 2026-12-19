# ZEDU-OMR-CRP-01 — Phase 5.7 Candidate Comparison Report

**No duration metric is used.**

## 1. Snapshot equivalence
On P56-BASE-01..04, legacy v3 and the immutable snapshot produced identical candidate metrics: 200/400/600/800 correct, 0 false-filled, 0 false-empty.

## 2. New independent P57 bases
Four new configurations across S50/S100/S150/S200:
- Baseline: 1,500 correct; 0 false-filled; 500 false-empty.
- Snapshot v3: 2,000 correct; 0 false-filled; 0 false-empty.

## 3. Upstream
- QR occlusion 25/35/45%: all failed QR.
- One or two occluded markers: registration failed.
- QR low contrast/blur/noise and marker blur/low contrast/noise passed upstream in the tested cases.
- Candidate metrics are unavailable on upstream failures; they are not counted as recognition successes.

## 4. Conclusion
The snapshot is metric-equivalent to v3 on matched fixtures and generalizes across four new independent P57 bases. Upstream QR/marker occlusion remains a real limitation. Candidate remains unfrozen.
