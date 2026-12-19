# Night 05 Baseline and Evidence Reconciliation

## State

- Branch `main`, HEAD `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`.
- Night 04 changes remained uncommitted locally.
- No Git mutation in Night 05.
- Current suite: **101 self-test suites, 0 failed**.
- Browser: Chromium via Playwright 1.65; 1100×800/1366×900 desktop, 360/375/390 mobile evidence reused where valid.

## Night 04 reconciliation

Independently reproduced:
- review correction recalculation;
- durable history event;
- rank recomputation;
- original scan + crop display;
- lock enforcement/post-lock rejection;
- 100-suite baseline (now 101 with Night 05 DB failure test).

## Night 05 source changes

- `src/services/reports.js` — PDF table cells now shrink text to fit before ellipsis. Prior class table truncated six-digit rolls and names (`000…`, `Muhammad A…`); corrected export has no ellipsis (`pdfEllipsis=0`) and includes all nine complete rolls/names.
- `tests/p0-night05-db-failure-selftest.js` — bulk-write failure and lock tests.
- Night 05 runner/export parser/browser matrix are isolated in the Night 05 workspace.

## Historical caveat

Night 01 and Night 03 manifests have known modified entries from earlier work. Night 05 recorded them; it did not write into those directories.