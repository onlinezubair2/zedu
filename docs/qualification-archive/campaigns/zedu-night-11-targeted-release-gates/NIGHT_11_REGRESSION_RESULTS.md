# Night 11 Regression Results

## Application regression

- Full suite: **104 suites, 0 failed** (`test-results/full-test.log`).
- `npm run check`: 135 modules resolve; 7 bare imports declared; 7 runtime deps used.
- `npm run lint`: pass.
- `npm run build`: pass.
- `npm run verify`: all checks passed.
- Preflight safety: default pass; Night 10 path aborts non-zero.

## Targeted tests

- Crop descriptors: 13 assertions.
- Export contract: 38 assertions.
- Crop browser lifecycle: generation, persistence, retrieval, reload, browser restart — pass.
- Tab close after Accept: consistent pre-commit state.
- Scoring/grade-boundary evidence: 18/18 and 18/18 (Night 09/10 preserved).
- Consumer evidence: 17/17 tested fields.
- PDF: 63 pages; first/middle/final extraction; rendered pages; Unicode defect found.
- XLSX/CSV/JSON: 9 complete results previously independently matched; JSON regression now covers section/subject/outcome fallback and summaries.

## Performance

No new 3,000-row benchmark was run. Night 07 reference: median **1,591 ms**, maximum **1,639 ms**. No performance regression is claimed.

## Limits

- Human PDF visual inspection pending.
- Camera absent.
- Quota/power-loss not tested.
- Random browser download path was not re-run end-to-end in Night 11; export services were independently tested.
