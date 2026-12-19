# Next Decision

## Current status
**A. STRONG SYNTHETIC GENERALISATION PASS** for frozen E2, with 0 false-filled / 2 false-empty / 154 review on 17,100 new-source bubbles. Historical stress remains 47,000 correct with 0/0/0.

## What this does not establish
- Physical device, printer, paper or lighting performance.
- Production safety or a production threshold.
- That the 2 ambiguous false-empty cases are acceptable in an operational exam.
- That the same renderer-family result generalises to independent real-world mark making.

## Required next milestone
A formal E2 validation cycle with:
1. New source-separated synthetic sets generated independently of this renderer family where possible.
2. Real physical captures on multiple devices/lighting/paper conditions with owner ground truth.
3. A frozen E2 source/configuration hash.
4. Separate reporting for genuine, contamination and ambiguous classes.
5. Human review of the remaining ambiguous cases.

## Prohibited
Do not promote E2, change production thresholds/algorithms, or claim physical/commercial readiness. Do not tune against the locked holdout.
