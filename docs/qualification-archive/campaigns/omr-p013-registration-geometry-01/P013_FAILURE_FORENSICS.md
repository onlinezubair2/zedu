# P0.13 Failure Forensics

## Registration
- Upright, 2°, 5°, unequal scale and crop pass with <2 px residual.
- 10°/15° lose edge markers and fail closed.
- Perspective, wrong marker identities, orientation ambiguity and degenerate registration are not fully tested.

## Geometry authority
- Master specification v4 absent.
- `buildAdmGeometry` and `docs/omr-maps` are circular.
- No independent coordinate residual is available.

## Browser
- P0.12 adapter loads in Chromium 159.
- Full performance/memory/low-contrast/corrupt/mobile matrix is unmeasured.

## Safety implication
A successful marker detection is not proof of correct template geometry. E2 must not receive geometrically unverified bubble coordinates.
