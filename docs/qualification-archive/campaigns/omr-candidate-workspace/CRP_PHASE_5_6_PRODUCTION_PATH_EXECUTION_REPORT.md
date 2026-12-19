# ZEDU-OMR-CRP-01 — Phase 5.6 Production-Path Execution Report

**No duration metric is used.**

## 1. Path
Actual `decodeSheetQr` → `resolveAdmTemplate` → actual `detectMarkers` → actual `fitAdmHomography`/`homographyScale` → production centers → baseline/candidate routing.

No marker injection, no production change.

## 2. Stage results
| Stage | Result |
|---|---:|
| QR found | 9/10 |
| M00 decoded | 9/10 |
| ADM resolved | 9/10 |
| Four markers | 9/10 |
| Registration | 8/10 |
| Baseline evaluable | 8/10 |
| Candidate evaluable | 8/10 |

Failures:
- P56-BASE-05: QR not found.
- P56-BASE-06: 0 markers / registration failed.

## 3. Bubble results (evaluable only)
| Candidate | Bubbles | Correct | False-filled | False-empty | Review |
|---|---:|---:|---:|---:|---:|
| baseline | 4,600 | 3,850 | 0 | 750 | 0 |
| `localbg-masked-v3` | 4,600 | 4,600 | 0 | 0 | 0 |

## 4. Accounting
Upstream failures are preserved as `not evaluable`; they are not counted as recognition successes or bubble errors. No failure was removed from the report.
