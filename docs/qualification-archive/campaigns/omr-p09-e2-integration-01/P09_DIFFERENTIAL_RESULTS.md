# P0.9 Differential Results

The isolated prototype ran three preserved 2481x3508 synthetic fixtures (450 bubbles): one genuine severe, one contamination severe and one ambiguous erased severe.

| Candidate | Correct | False-filled | False-empty | Review |
|---|---:|---:|---:|---:|
| Production path | 100 | 350 | 0 | 0 |
| Frozen C4 | 406 | 0 | 40 | 4 |
| Frozen E2 | **446** | **0** | **0** | **4** |

The production figures reflect those deliberately severe fixtures, not overall production accuracy.

Bubble-level records: `P09_DIFFERENTIAL_RESULTS.csv`.

## Important
The prototype calls the production `sampleQuestionsFromImage`/`readSheet` path for comparison on template-resolution fixtures. It does **not** establish that E2 can consume arbitrary production scans without an adapter.
