# P0.21 Input Integrity Audit

## P0.20 manifest

`P020_INTEGRITY_MANIFEST.json` verified: all 24 artifact hashes match. No mismatches.

## Independently recalculated P0.20 counts

| Measure | Report | Recalculated |
|---|---:|---:|
| Source sheets | 90 | 90 |
| Expected-clean sheets | 72 | 72 |
| Review-clean expected-clean sheets | 72 | 72 |
| Ambiguous sheets | 6 | 6 |
| Ambiguous questions | 18 | 18 |
| Ambiguous cases handled safely | 0 | 0 |
| Valid identities exact | 84/84 | 84/84 |
| False-filled | 0 | 0 |
| False-empty | 0 | 0 |
| Answer reviews | 0 | 0 |
| Identity reviews | 0 | 0 |

CSV reconciliation: each of the three P0.20 partition CSVs has 30 rows, 24 expected-clean sheets and 24 review-clean expected-clean sheets.

The 18 P0.20 ambiguous cases are 6 sheets x 3 ambiguous questions per sheet. They are distinguished from the 72 expected-clean sheets.

## Frozen hashes used by P0.20 and retained

| Item | SHA-256 |
|---|---|
| P020 reference file | `8B9B9A9A53EC4B63B29A94051346EAE728FFE93079C4E6CB9FCE44C35A21E8C9` |
| P020 reference object | `5adfea08b38db65e9b8149dde283b94dcd6c67132f639148b9fd182c5cacba42` |
| P020 SVG | `5EAB8BEFAD620F62DB4832A3767DC077F6145DA199B614362C07B3F5A974BEA5` |
| P020 fixture manifest | `580AF8CF3B05149DC33657F33A167C48D8FF4815FA296D7D134B2AACF9EEA31F` |
| E2 | `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5` |
| C4 | `918C869AAEEE589D1C040372B61131E994C19CFBF35E43B480DD2DEFE7DD6371` |
| P0.12 adapter | `73B09A386B61681095A044105752ED96D6B4082FDC97F37DCB7815762D0FE71C` |

Full details: `diagnostics/P021_INPUT_AUDIT.json`.

## Geometry

- Format: `ADM-X50-v3`, version `3.0.0`.
- Base: `ADM-X50-v2`, compatibility `UNVERIFIED`.
- No geometry, label, bubble, sampling or identity change was made in P0.21.
