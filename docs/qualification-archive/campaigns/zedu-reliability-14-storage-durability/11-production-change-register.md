# 11 — Production Change Register

## Change 1 — locked-result reconcile

- File: `src/app.js`
- Change: `store.updateResult(result, { allowLocked })` instead of dropping the option.
- Reason: startup `reconcileResultAttachments` passes `allowLocked: true`; the store still rejected pending-attachment updates for locked exams, aborting reconciliation.
- Reproduced by: storage lab with a locked exam whose result had `attachment: pending`.
- Regression: `tests/storage-lab.mjs` cross-database reconcile test passes after the change.
- Scope: one call-site option forwarding; no schema, scoring, PDF, OMR or storage architecture change.

## Added campaign files

- `tests/storage-lab.mjs`
- Campaign reports and evidence.

## Not changed

No database schema, migration, backup format, PDF, scoring, review semantics, OMR, dependency or Git state change.
