# P0.21 Regression Comparison

The P0.21 datasets are new. The P0.20 population is used only as a historical regression reference, not as locked-holdout evidence.

| Measure | P0.20 | P0.21 |
|---|---:|---:|
| Sheets | 90 | 96 |
| Expected-clean sheets | 72 | 48 |
| Review-clean expected-clean | 72/72 | 48/48 |
| Ambiguous sheets | 6 | 12 |
| Ambiguous questions | 18 | 111 |
| Ambiguous auto-marked | 18 | 0 |
| Ambiguous auto-empty | 0 | 0 |
| Ambiguous reviewed | 0 | 111 |
| Clear review count | 0 | 0 |
| False-filled | 0 | 0 |
| False-empty | 0 | 0 |
| Identity exact | 84/84 | 93/93 decodable |
| Identity reviews | 0 | 0 |
| Raw marker spurious | 9 | 12 |
| Raw marker duplicates | 3 | 3 |
| Required marker sets | 90/90 | 93/93 valid + 3/3 missing rejected |
| Incorrect marker acceptance | 0 | 0 |

## Interpretation

- Ambiguity safety changed from total failure (18/18 auto-marked) to 111/111 reviewed.
- Label-separation results are preserved: zero clear reviews and zero false acceptance on expected-clean sheets.
- Raw marker detection did not improve; it produced more extras because P0.21 added explicit invalid/duplicate/missing tests.
- Arbitration kept every required set and rejected every invalid/missing case.
- No E2, C4, adapter, geometry or label change was used to achieve these results.
