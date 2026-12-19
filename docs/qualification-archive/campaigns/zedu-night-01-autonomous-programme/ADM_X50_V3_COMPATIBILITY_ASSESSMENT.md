# ADM-X50-v3 Compatibility Assessment

## Status

**Not production compatible. Not integrated. Compatibility with current production sheets unverified.**

## Evidence

- ADM-X50-v3 uses experimental template id `tpl-ADM-X50-v3`, QR payload `ZEDU|tpl-ADM-X50-v3|V03|Q50|ABCD|M00`, and 3.0.0 geometry namespace.
- P0.20/P0.21 label layout and sampling-exclusion rules are not part of production sheet geometry.
- P0.21 synthetic results are strong but not physical evidence.
- Production sheets and production OMR thresholds were not changed.

## Compatibility conclusion

A production deployment cannot accept ADM-X50-v3 merely because QR/markers decode. It requires:

- explicit template registration and version dispatch,
- production provenance and audit records,
- physical print/camera qualification,
- a deliberate promotion decision.

## Decision

Keep ADM-X50-v3 isolated. Use it only in an experimental harness until physical qualification is complete.
