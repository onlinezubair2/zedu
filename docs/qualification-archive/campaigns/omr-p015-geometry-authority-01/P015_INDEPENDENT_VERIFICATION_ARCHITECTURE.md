# P0.15 Independent Verification Architecture

## Required non-circular arrangement
```text
Owner/designer-authored specification (independent file)
        |
        +--> independent reference generator (separate code)
                |
                +--> reference coordinates, hashes, version
                        |
                        +--> compare production geometry
                                |
                                +--> residual report (no automatic mutation)
```

## Independence rules
- Specification is authored/approved outside `buildAdmGeometry`.
- Reference generator does not import production geometry or adapter transformation code.
- Test points are independently defined (page corners, marker centres, bubble centres, grid edges).
- Production and reference artifacts are hashed and versioned.
- A discrepancy is reported; neither side is silently changed.
- A copied production algorithm is not an oracle.

## Residual report
For each template/version:
- page dimensions;
- marker centre residual;
- QR box residual;
- answer-grid origin/pitch residual;
- bubble centre residual and boundary containment;
- identity-grid residual;
- coordinate ordering/orientation checks;
- missing/extra/overlapping regions.

## Current state
No independent specification exists. No reference generator is authorized. P0.15 is design only.
