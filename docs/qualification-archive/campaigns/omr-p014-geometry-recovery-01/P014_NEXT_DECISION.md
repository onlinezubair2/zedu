# P0.14 Next Decision

## Geometry authority
**GEOMETRY AUTHORITY UNRESOLVED — BLOCKED.**

The authoritative ADM master specification v4 and any equivalent independent coordinate authority were not found. `buildAdmGeometry` and `docs/omr-maps` remain production-derived/circular. No independent ADM residuals can be computed.

## Registration readiness
**PARTIAL.**

Supported in the isolated marker-sheet test:
- upright, 1°–7° rotation, moderate perspective, unequal scale/translation, 100 px crop, half-resolution.
Rejected:
- 10°–15° rotation (edge markers lost)
- 180° orientation (duplicate marker ID)
- marker occlusion
- missing marker

The residual evidence is against P0.8 marker geometry, not an authoritative ADM answer-grid oracle.

## Next action
Recover/author the authoritative ADM specification or an owner-approved independent coordinate table. Then complete ADM-specific registration validation and browser reliability. Do not run end-to-end ADM recognition without that authority.

No production, E2/C4, threshold, candidate-promotion or Git changes were made.
