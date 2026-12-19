# ZEDU-OMR-CRP-01 — Phase 5.11 Resampling and Answer Degradation Report

**No duration metric is used.**

## New independent P61 answer-area bases
These are **not resampled**; they test the candidate on new configuration identities.

| Base | Template | Condition | Bubbles | Baseline correct/FE | Snapshot correct/FE |
|---|---|---|---:|---|---|
| P61-BASE-01 | S50 | light 160 | 200 | 150/50 | 200/0 |
| P61-BASE-02 | S100 | light 165 + shadow .95 | 400 | 300/100 | 400/0 |
| P61-BASE-03 | S150 | light 160 | 600 | 450/150 | 600/0 |
| P61-BASE-04 | S200 | light 165 + shadow .95 | 800 | 600/200 | 800/0 |

Candidate v3 removes 500 baseline false-empty with no false-filled in this set.

## Boundary
Combined resampling + light/shadow was not fully isolated in this phase; P59/P60 combined cases failed upstream and never reached recognition. The clean separation of resampling and answer effects remains incomplete.
