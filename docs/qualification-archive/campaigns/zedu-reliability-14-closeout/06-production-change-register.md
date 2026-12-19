# 06 — Production Change Register

## Retained change from RELIABILITY-14

- File: `src/app.js`
- `App.updateResult(result, { allowLocked })` forwards `{ allowLocked }` to `store.updateResult`.
- Necessary because startup reconcile supplies `allowLocked: true`; otherwise locked pending attachments aborted reconciliation.
- Validated by `tests/allowlocked-focused.mjs` and `tests/ui-recovery.mjs`.

## New changes in closeout

**None.** No source, schema, migration, PDF, scoring, crop or storage code changed.

## Regression

104 suites, 5,193 assertions, 0 failures; check, lint, build, verify pass.
