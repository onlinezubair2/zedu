# P0.21 Evidence Reconciliation

P0.21 integrity manifest verified; all artifact hashes match.

## Decision

`1. AMBIGUITY SAFETY AND MARKER INTEGRITY PASS — SYNTHETIC HOLDOUT`

## Frozen identity and hashes

- Experimental geometry: `ADM-X50-v3`, version `3.0.0`.
- Reference object SHA-256: `5ADFEA08B38DB65E9B8149DDE283B94DCD6C67132F639148B9FD182C5CACBA42`.
- E2 SHA-256: `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5`.
- C4 SHA-256: `918C869AAEEE589D1C040372B61131E994C19CFBF35E43B480DD2DEFE7DD6371`.
- P0.12 adapter SHA-256: `73B09A386B61681095A044105752ED96D6B4082FDC97F37DCB7815762D0FE71C`.

## Synthetic holdout metrics

- 96 sheets: 32 development, 32 validation, 32 locked holdout.
- 48/48 expected-clean sheets review-clean.
- 111/111 ambiguous gray cases reviewed; 0 auto-marked; 0 auto-empty.
- 4,230/4,230 clear marked and 13,878/13,878 clear empty correct.
- 0 false-filled; 0 false-empty.
- 93/93 valid four-marker sets accepted; 3/3 missing sets rejected; 0 incorrect acceptance.
- 96/96 QR exact.
- 93/93 decodable identities exact; 0 identity reviews.

## Remaining raw detector noise

The raw detector produced 12 spurious candidates and 3 duplicate candidates across 96 sheets. Arbitration rejected them; required sets remained correct.

## Physical validation

None. P0.21 is synthetic evidence only and is not production qualification.

## Handling

P0.21 evidence remains frozen. No P0.21 tuning was reopened. ADM-X50-v3 was not promoted, integrated, or substituted into production scanning.
