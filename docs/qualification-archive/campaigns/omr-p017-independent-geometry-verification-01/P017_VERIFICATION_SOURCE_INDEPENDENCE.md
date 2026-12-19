# P0.17 Verification Source Independence

The verifier (`tests/independent-verifier.mjs`) was written from the P0.16 written specification and parameter table. It does not import:
- `reference-generator.mjs`
- `buildAdmGeometry`
- `adm-sheet.js` / `adm-renderer.js`
- `docs/omr-maps`
- E2/C4 or adapters

It computes expected page, marker, answer-grid and identity-grid coordinates independently, then compares them with `P016_REFERENCE_GEOMETRY.json` for verification. The reference JSON is a comparison target, not a source of expected formulas.

The adversarial checker also uses independently coded structural/boundary/collision rules. P0.16 marker/QR geometry is not used as the oracle.

## Limitation
The verifier shares the same written specification; it is independent of the P0.16 generator implementation, not independent of the design intent.
