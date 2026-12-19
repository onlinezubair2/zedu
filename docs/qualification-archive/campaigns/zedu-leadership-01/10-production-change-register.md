# 10 — Production Change Register

## Added

- `src/services/leadership-dashboard.js` — pure aggregation/export contracts.
- `src/views/results/leadership-view.js` — single-institution dashboard.
- `/leadership` route and “Leadership” navigation entry.
- `t()` keys for dashboard labels and messages.
- `tests/leadership-dashboard-selftest.js`.

## Not changed

- Scoring, review, locking, result persistence, imports, OMR, PDF engine, reliability/storage, schemas, dependencies, authentication or institution isolation.
- No multi-institution or role-security claim.

## Risk

Dashboard is read-only and derives only from persisted records. Risk is limited to display/aggregation/export interpretation.
