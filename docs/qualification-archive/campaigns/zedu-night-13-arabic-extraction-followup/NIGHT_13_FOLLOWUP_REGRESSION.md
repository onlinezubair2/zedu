# Night 13 Follow-up — Regression Report

## Regression after revert

- Full suite: **104/104 suites pass**.
- `npm run check`: pass.
- `npm run lint`: pass.
- `npm run build`: pass.
- `npm run verify`: all checks pass.
- Production print view restored to Night 13 baseline; no candidate bidi change retained.

## PDF checks

- Baseline multilingual class PDF re-opened: 3 pages.
- 4 embedded fonts; no replacement characters.
- PyMuPDF and pdf.js extraction recorded independently.
- English and Chinese visual paths unaffected.
- Night 13 45-file manifest verified before testing; Night 13 workspace untouched.

## Not re-run

No new scoring, crop, storage or camera qualification was performed; these subsystems were not modified.
