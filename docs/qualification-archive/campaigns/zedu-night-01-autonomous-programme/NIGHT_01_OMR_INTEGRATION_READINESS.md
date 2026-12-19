# Night 01 OMR Integration Readiness

## P0.21 preservation

- Decision preserved: `1. AMBIGUITY SAFETY AND MARKER INTEGRITY PASS — SYNTHETIC HOLDOUT`.
- ADM-X50-v3 reference hash: `5ADFEA08B38DB65E9B8149DDE283B94DCD6C67132F639148B9FD182C5CACBA42`.
- E2: `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5`.
- C4: `918C869AAEEE589D1C040372B61131E994C19CFBF35E43B480DD2DEFE7DD6371`.
- P0.12 adapter: `73B09A386B61681095A044105752ED96D6B4082FDC97F37DCB7815762D0FE71C`.

## Status

- Synthetic holdout: 48/48 clean, 111/111 ambiguous reviewed, 0 false filled/empty, 93/93 valid marker sets, 3/3 missing rejected.
- Raw detector noise preserved: 12 spurious and 3 duplicate candidates across 96 sheets; none accepted.
- No production integration, no threshold change, no geometry promotion.

## Compatibility

ADM-X50-v3 is **not** compatible with the production sheet by assumption. It needs version-aware dispatch and physical qualification. See `integration-readiness/ADM_X50_V3_COMPATIBILITY_ASSESSMENT.md`.

## Physical validation

Not performed. Plan: `integration-readiness/PHYSICAL_VALIDATION_PLAN.md`.

## Verdict

Experimental OMR package is documented and preserved; production integration remains **BLOCKED BY PHYSICAL VALIDATION**.
