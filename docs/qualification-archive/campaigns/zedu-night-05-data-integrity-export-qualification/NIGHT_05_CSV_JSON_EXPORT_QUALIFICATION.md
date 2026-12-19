# Night 05 CSV and JSON Export Qualification

## Expected dataset

`test-results/expected-results.json` contains 10 seeded results; the corrected result is complete and one remains pending-review. Exports deliberately gate pending results unless explicitly included.

## Results

- CSV: 9 complete rows plus header; independent quote-aware parser PASS.
- JSON: 9 results; independent JSON parse PASS.
- Every complete expected roll appears exactly once.
- Marks, percentages, grades, ranks match expected for all 9.
- Leading-zero rolls preserved.
- Unicode names preserved.
- CSV header and escaping valid for commas/quotes in the tested data.
- Result order matches JSON.
- The tenth result is explicitly pending-review and excluded by documented export gating, not silently lost.

## Not qualified

- Formula-injection strings beyond existing test coverage.
- Embedded newlines/quotes in this exact export.
- Review history inclusion (current export contract does not include history).
- Large CSV/JSON performance.

## Classification

CSV/JSON content and independent parse: **PASS**. Exclusion policy explained: **PASS**.