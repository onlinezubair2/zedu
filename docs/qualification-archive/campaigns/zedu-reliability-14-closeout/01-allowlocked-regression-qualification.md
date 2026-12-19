# 01 — `allowLocked` Regression Qualification

## Implementation

`App.updateResult(result, { allowLocked = false })`:
- checks exam lock unless `allowLocked`;
- forwards `{ allowLocked }` to `store.updateResult`;
- store still enforces lock by default.

Reconcile adapters pass `allowLocked: true`; ordinary result/review updates do not.

## Browser evidence

`tests/allowlocked-focused.mjs` — status **pass**.

| Case | Result |
|---|---|
| Ordinary locked result update without authorisation | Rejected: “Results for this examination are locked.” |
| Authorised update with `allowLocked: true` | Persisted `attachment: done` |
| Review correction on locked result | Rejected by lock guard |
| Link write failure | Reconcile threw; attachment stayed pending |
| Retry reconcile | Completed 1 pending, repaired 1 link |
| Second reconcile | 0 completed/0 repaired; no duplicate link |
| Reload | attachment done, history 1, link count 1 |
| Browser restart | attachment done, history 1, link count 1 |

Persisted result retained review history and score data throughout. No lock weakening was observed.
