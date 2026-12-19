# ZEDU-OMR-CRP-01 — Phase 5.6 Completion and Next-Gate Assessment

**Status:** `PHASE 5.6 PARTIAL — UPSTREAM QR/MARKER LIMITATIONS REMAIN`  
**No duration metric is used.**

## 1. Findings
- `localbg-masked-v3` generalized across eight evaluable independent P56 bases spanning all four ADM templates: 4,600/4,600 correct; 0 false-filled; 0 false-empty; 0 review.
- Baseline had 750 false-empty on light/degraded cases; no false-filled.
- QR occlusion caused a real QR failure (P56-BASE-05).
- Marker occlusion caused zero-marker/registration failure (P56-BASE-06).
- QR/marker blur and low-contrast conditions tested did not defeat the production path.
- Upstream failures are preserved and not misreported as recognition successes.

## 2. Integrity limitation
The v3 algorithm is implemented as a generator mode/configuration, not a standalone immutable v3 source file. Behavior is reproducible by configuration, but exact source-version immutability is a residual limitation.

## 3. Gate
`PHASE 5.6 PARTIAL — UPSTREAM QR/MARKER LIMITATIONS REMAIN`.

No physical validity, commercial readiness, production acceptance or release readiness is claimed.

## 4. Next activity
- Add stronger/partial QR and marker degradation tests, including individual marker loss, to characterize the boundary.
- Snapshot candidate v3 to an immutable standalone file with its own hash.
- Expand independent synthetic bases and calibrated severity coverage.
- Keep actual production path; do not create a frozen holdout or use physical data without separate authorization.
