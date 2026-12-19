# P0.15 Geometry Versioning and Compatibility

## Proposed policy
- New specification: `ADM-GEOMETRY-v1` (not historical v4).
- Each template gets an immutable version and SHA-256 manifest.
- Printed artifacts record template version and coordinate-spec hash.
- Existing printed sheets are grandfathered; they are not silently redefined.
- A compatibility check maps old template identity to the new specification only after explicit owner approval.
- Any coordinate change requires a new version; no in-place edits.
- Production must reject unknown/mismatched template versions rather than guess.

## Compatibility evidence required
- Side-by-side sheet overlay;
- marker/bubble/identity coordinate residuals;
- print-scale verification;
- old-vs-new recognition comparison on preserved fixtures;
- owner/institutional approval of the transition.

No version transition is authorized in P0.15.
