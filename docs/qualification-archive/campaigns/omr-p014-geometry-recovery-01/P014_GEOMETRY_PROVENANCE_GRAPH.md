# P0.14 Geometry Provenance Graph

```text
[Referenced master specification v4]  -- MISSING -->
        |
        +--> ADM template definitions (adm-sheet.js) --+
                                                      |
                                                      +--> printable sheets / OMR maps
                                                      |
                                                      +--> production recognition input

Independent authority: NONE FOUND
Test-only marker geometry (p0-8): separate, not ADM answer-grid authority
```

## Classification
- **Authoritative geometry:** none recovered.
- **Independently corroborated geometry:** none for ADM answer grids.
- **Production-derived geometry:** `adm-sheet.js`, `adm-renderer.js`, `docs/omr-maps`.
- **Unverified assumptions:** page/marker/QR/answer-grid coordinates in production are internally consistent but not independently verified.

## Break point
The chain breaks at the missing master specification. `docs/omr-maps` is generated from the same implementation and cannot be promoted to authority.
