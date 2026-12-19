# P0.11 Next Decision

## Decision
**ADAPTER BLOCKED.**

The P0.10 adapter is useful but not ready for controlled browser integration:
1. Browser module loading fails because the adapter uses Node-specific imports and absolute file URLs.
2. Wrong source dimensions with an identity homography can be accepted.
3. Wrong coordinate ordering can be accepted.
4. Rotated/perspective inputs are accepted but not recognition-stable.
5. No independent ADM geometry oracle validates transformed coordinates.

## Required before retry
- Browser-compatible packaging of frozen E2/C4 and the adapter.
- Explicit template identity/geometry validation in the adapter.
- Independent geometry test oracle.
- Full blank/low-contrast/browser matrix.
- Re-run differential tests only after those fixes.

No production, E2/C4, threshold, candidate-promotion or Git changes were made.
