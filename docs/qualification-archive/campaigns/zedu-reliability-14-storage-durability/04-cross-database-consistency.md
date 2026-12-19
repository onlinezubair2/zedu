# 04 — Cross-Database Consistency

## Verified

- A result with `attachment: pending` and a matching student is completed by `reconcileResultAttachments`.
- Injected link failure leaves the result pending with no link; the application does not report success.
- Retrying reconcile after the link failure completes the attachment and creates links.
- Forced failure during the second database's restore rolled back the already-restored clone database; result count returned to its pre-test value and no rollback error was reported.

## Defect found and repaired

With a locked exam containing a pending attachment, reconcile passed `allowLocked: true` to `App.updateResult`, but `App.updateResult` dropped the option when calling the store. The store rejected the locked update, so startup reconcile failed.

**Repair:** `src/app.js` now forwards `{ allowLocked }` to `store.updateResult`.

## Actual guarantee

- No atomic transaction spans EvalBeeClone and EvalBeeRecords.
- Cross-database consistency is eventual through pending states, deterministic links and reconcile-on-open.
- Restore rollback is best-effort and only covers thrown failures; a process kill can leave partial state.

## Residual risks

- Locked pending results now recover, but a process kill between the two writes is still not atomic.
- Orphaned links are removed by reconcile; orphaned results without a student remain pending unless the identity is resolved or removed.
