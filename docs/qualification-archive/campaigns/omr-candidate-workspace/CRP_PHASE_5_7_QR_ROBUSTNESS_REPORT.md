# ZEDU-OMR-CRP-01 — Phase 5.7 QR Robustness Report

**No duration metric is used.**

## Findings
- QR occlusion at 25%, 35% and 45% all produced genuine QR failure (3/3).
- QR low contrast, blur and noise were decoded successfully in the tested cases (3/3).
- A QR failure prevents ADM resolution and recognition evaluation; it is recorded as an upstream processing failure, not an answer error.

## Boundary
The tested matrix places the failure boundary below 25% center occlusion in this generator. Exact area/position sensitivity, compression and resampling remain uncharacterized.

## Evidence
`runs/p57-qr-01..06/result.json`; no production bypass or injected payload.
