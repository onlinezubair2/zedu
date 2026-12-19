# Next Decision

## Decision
C4 merits the next formal validation stage, but **not production promotion**.

## Why
- Complete historical synthetic stress replay: 320 evaluations, 47,000 bubbles, 0 C4 false-filled, 0 false-empty, 0 review.
- All 4,816 original failures transitioned to correct automatic classification.
- Baseline reproduction: 0 metric mismatches.
- Candidate remained frozen; no tuning.

## Remaining risks
- 100% replay performance may depend on synthetic background/ring behavior; physical paper, print borders, blur, JPEG and camera shading are untested.
- No independent ADM geometry oracle or residuals.
- No physical device/printer/paper evidence.
- C4 has no calibrated confidence output.
- C4 is not integrated into production; the CSP/relay conflict and review-workflow behavior still need owner decisions.
- 93 failure source images and 281 fixture hashes are not statistical sufficiency.

## Exact evidence still needed
1. New source-separated synthetic validation with a fresh locked holdout (not the historical corpus).
2. Physical captures from multiple devices/lighting/paper conditions with owner ground truth.
3. Independent ADM coordinate specification.
4. Human-review workload study on a candidate that exposes confidence/review reasons.
5. Production integration design that preserves current fail-closed behavior.

## Do not
- Do not promote C4.
- Do not change production thresholds/algorithms.
- Do not claim physical or commercial readiness.
