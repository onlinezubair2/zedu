# ZEDU-OMR-CRP-01 — Phase 5.5 Candidate Correction Design

**Status:** isolated synthetic diagnostic correction implemented in the generator; not production.  
**No duration metric is used.**

## 1. Candidate version
`localbg-masked-v3`:
- masked background annulus `1.30r–1.75r` excluding pixels within `1.05r` of any other answer-bubble center;
- background threshold `bgMean - max(25, bgStd)`;
- interior radius `0.70r`;
- production `mark-confidence` bands used read-only.

The original `localbg-t128` and all its results remain preserved.

## 2. Why this design
- The failure forensics show neighboring filled bubbles contaminated the original annulus, lowering the threshold.
- Masking removes the neighboring-bubble contribution.
- A margin of 25 separates light marks (150/170) from shadowed empty paper (~229) in the tested S200 fixtures.
- The margin was selected from measured separation, not from an arbitrary acceptance threshold.

## 3. Safety
- No false-filled was introduced in the 16-run regression.
- No false-empty remained.
- No review routing was triggered; that does not prove safe behavior on real ambiguity.
- The correction is synthetic-only and uncalibrated for physical data.
- The candidate remains unfrozen.

## 4. Not authorized
No production threshold, band, geometry or dependency change. No production integration. No physical or commercial-readiness claim.
