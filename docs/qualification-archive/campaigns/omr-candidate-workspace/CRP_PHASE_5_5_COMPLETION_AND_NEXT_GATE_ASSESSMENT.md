# ZEDU-OMR-CRP-01 — Phase 5.5 Completion and Next-Gate Assessment

**Status:** `PHASE 5.5 COMPLETE — S200 FAILURE MECHANISM UNDERSTOOD AND CANDIDATE CORRECTION REGRESSED`  
**No duration metric is used.**

## 1. Mechanism established
- S200 false-empty came from annulus contamination by neighboring filled bubbles.
- Contamination lowered background mean and raised variance, collapsing the local threshold below light-mark intensity.
- Masking neighboring bubble regions fixed false-empty but, at margin 10, caused false-filled on shadowed empty paper.
- Margin 25 separated light marks (150/170) from shadowed empty paper (~229) and removed both failure classes.

## 2. Corrected candidate
`localbg-masked-v3`:
- masked annulus excluding pixels within `1.05r` of other answer bubbles;
- threshold `bgMean - max(25, bgStd)`.

Regressed across 16 production-path synthetic runs (four templates, 9,200 bubbles):
- baseline: 6,900 correct; 1,050 false-filled; 1,250 false-empty.
- corrected candidate: 9,200 correct; 0 false-filled; 0 false-empty; 0 review.
- QR/ADM/markers/registration: 16/16.

## 3. Limitations
- Synthetic diagnostic only; no physical/holdout evidence.
- One margin value; severity not calibrated; 16 base identities not sufficient.
- No review routing occurred; safe real-world ambiguity behavior is unproven.
- Candidate remains unfrozen.
- Existing production thresholds unchanged; no production integration.

## 4. Next gate
Expand independent synthetic base identities and calibrated severity coverage; test candidate v3 under stronger/combined marker/QR degradation; keep the actual production path. Do not freeze the candidate or create/use a frozen holdout, physical corpus or production change without separate authorization.

## 5. Gate
`PHASE 5.5 COMPLETE — S200 FAILURE MECHANISM UNDERSTOOD AND CANDIDATE CORRECTION REGRESSED`.

No physical validity, commercial readiness, production acceptance or release readiness is claimed.
