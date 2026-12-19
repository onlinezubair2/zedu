# P0.9 Next Decision

## Decision
**INTEGRATION BLOCKED.**

E2 is promising on rectified 2481x3508 synthetic fixtures, but it cannot be inserted into the production path as-is.

## Blockers
1. Hardcoded 2481x3508 canvas vs arbitrary scan dimensions.
2. Template-space geometry vs production homography-mapped coordinates.
3. No confidence value or production review reasons.
4. No QR/marker/orientation/registration.
5. Fixed fallback threshold 208 vs production threshold.
6. Missing/invalid regions can yield empty-like results instead of fail-closed review/error.

## Allowed next engineering step
Create an explicitly isolated adapter/refactor that:
- accepts `{data,width,height}` and mapped bubble centres/radii;
- rejects out-of-bounds/missing regions;
- returns state plus confidence/review reason;
- preserves production threshold and review semantics;
- is tested against the real `readAdmSheet` structures.

Do not modify production, E2 or C4 during this decision. Do not promote either candidate.
