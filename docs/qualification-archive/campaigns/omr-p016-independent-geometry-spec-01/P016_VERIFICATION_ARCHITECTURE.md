# P0.16 Verification Architecture

```text
P016 specification (authoritative design proposal)
   -> independent reference generator (no production imports)
   -> P016_REFERENCE_GEOMETRY.json (hashed)
   -> compare production geometry (read-only)
   -> residual/report only; never auto-mutate either side
```

## Comparison fields
- page dimensions and units
- marker centres/sizes/order
- QR box and payload
- answer-grid origin/pitch, every bubble centre
- identity-grid origin/pitch, every bubble centre
- missing/extra/duplicate/out-of-bounds regions
- version/template identity mismatch

## Independence rule
The reference generator contains explicit formulas and constants from the P016 spec. It does not call `buildAdmGeometry` or any adapter transformation code. A production copy or generated map cannot serve as this oracle.

## Current status
Reference generation and structural tests pass. Production comparison has not established compatibility; the new format is not recognized by production.
