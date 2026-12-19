# ZEDU-OMR-CRP-01 — Phase 5.4 Production-Path Execution Report

**Evidence class:** `synthetic_diagnostic`  
**No duration metric is used.**

## 1. Path
Actual production sequence exercised for every P54 fixture:
`decodeSheetQr` → `resolveAdmTemplate` → actual `detectMarkers` → actual `fitAdmHomography`/`homographyScale` → production ADM map → baseline `decodeSheet`/`readAdmSheet` and candidate sampling at transformed production centers → `routeQuestion`.

No production source was changed. No marker coordinates were injected.

## 2. Stage results

| Stage | Result |
|---|---:|
| QR found | 12/12 |
| M00 decoded | 12/12 |
| ADM template resolved | 12/12 |
| Four markers detected | 12/12 |
| Registration/homography | 12/12 |
| Baseline production decode | 12/12 |
| Candidate evaluation after upstream stages | 12/12 |

## 3. Bubble totals
- Evaluated bubbles: 6,000 across 12 base identities and four templates.
- Baseline: 4,300 correct; 1,050 false-filled; 650 false-empty; 0 review.
- Candidate: 5,616 correct; 0 false-filled; 384 false-empty; 0 review.
- Question-level baseline: 500/1,500 correct; candidate 1,116/1,500.

## 4. Interpretation
The actual production path is exercised under the tested synthetic variations. The candidate improves most conditions but leaves 192 false-empty cases on each of the two S200 light-mark/perspective/rotation fixtures.

This is not formal validation, frozen-holdout evidence, physical evidence or production acceptance.
