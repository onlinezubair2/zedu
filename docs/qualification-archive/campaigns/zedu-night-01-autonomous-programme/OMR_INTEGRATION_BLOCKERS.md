# OMR Integration Blockers

## Blocking

1. **Physical validation not performed.** No printed ADM-X50-v3 sheet has been tested with a real camera.
2. **Template incompatibility.** ADM-X50-v3 is a new experimental format, not the production sheet.
3. **No production dispatch.** The application has no authorized version-aware path for promoting ADM-X50-v3.
4. **Raw detector noise.** P0.21 arbitration handled 12 spurious and 3 duplicate candidates, but raw detector hardening is not production-integrated.
5. **Guard boundary.** P0.21 photometric guard thresholds were derived from synthetic images and are not physically calibrated.

## Non-blocking for app work

- Application audit, backup repair, result-card repair, navigation metadata and language cleanup are independent of OMR promotion.
- P0.21 evidence is preserved and need not be reopened.

## Required next milestone

A physical print/camera qualification with a pre-registered hardware, lighting and paper matrix. Until then, ADM-X50-v3 remains experimental.
