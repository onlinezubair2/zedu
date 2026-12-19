# C4 Independent Generalization Addendum

## Purpose
After the historical replay and GT-free remediation, a new source-separated synthetic set was generated to test the packaged C4 without tuning. This is not a new candidate.

## Set
- 6 new sources, 18 images (clean, moderate, severe).
- Mark styles: erased, double, stray, partial, pencil, uneven.
- No source reused from the historical/factory/locked-holdout sets.
- Generated under `generalization-c4/`; no historical files modified.

## Results
| Candidate | Bubbles | Correct | False-filled | False-empty | Review |
|---|---:|---:|---:|---:|---:|
| C1 fixed t208 | 2,775 | 1,960 | 765 | 50 | 0 |
| C4 multi-region | 2,775 | 2,627 | **0** | **146** | 2 |

C4 eliminated false-filled outcomes on this new set but produced 146 false-empty outcomes, all in the erased-mark family. This is a real trade-off, not a failure of the historical replay.

## Interpretation
- C4's local-background cut generalizes against the false-filled groups in this synthetic set.
- Erased/faint marks can fall below C4's local cut, producing false-empty; this confirms the erased-mark weakness seen in the factory (75 false-empty), while historical SHEET-0048 happened to score correctly.
- No production recommendation or promotion is made.

## Evidence
- `generalization-c4/manifest.json`
- `remediation/generalization-eval.mjs`
- `remediation/generalization-c4-results.json`
- `remediation/frozen-c4.mjs`
