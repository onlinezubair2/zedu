# ZEDU-OMR-CRP-01 — Phase 5.8 Production-Path Execution Report

**No duration metric is used.**

## 1. P58 runs
20 production-path runs:
- 4 new independent answer-area bases;
- 8 QR probes;
- 8 marker probes.

## 2. Stage results
| Stage | Result |
|---|---:|
| QR found | 20/20 |
| M00 decoded | 20/20 |
| ADM resolved | 20/20 |
| Four markers | 19/20 |
| Registration | 19/20 |
| Recognition-evaluable | 19/20 |

Failure: P58-MK-07 (`noise80`) detected only one marker; registration failed.

## 3. Recognition (evaluable)
- 19 bases; 9,400 bubbles.
- Baseline: 8,900 correct; 0 false-filled; 500 false-empty; 0 review.
- Immutable v3 snapshot: 9,400 correct; 0 false-filled; 0 false-empty; 0 review.

## 4. Accounting
P58-MK-07 is retained as an upstream processing failure and is not counted as a recognition result. No review/unreadable outcomes occurred in evaluable records.
