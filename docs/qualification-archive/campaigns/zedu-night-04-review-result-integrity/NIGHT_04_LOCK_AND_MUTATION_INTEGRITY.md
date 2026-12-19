# Night 04 Lock and Mutation Integrity

## Implemented guards

- `EvalBeeClone.lockExam(id)` sets `locked=true`, `lockedAt`.
- `App.updateResult` rejects when the exam is locked.
- `App.saveReviewedResult` rejects when locked.
- Store-level `EvalBeeClone.updateResult` rejects when locked.
- Store-level `EvalBeeClone.updateResults` (bulk rank persistence) rejects when any target exam is locked.
- Exam detail UI shows locked notice and hides the lock action after locking.

## Evidence

`tests/p0-night04-lock-selftest.js` — 6 assertions PASS:

- store-level single-result update rejected after lock
- store-level bulk update rejected
- persisted result unchanged
- lock flag set
- review history round-trip

Populated browser workflow:

- unlocked correction succeeded (+5 total, history 1)
- lock via UI persisted `locked=true`
- review change after lock left review item `open`
- no result mutation after lock

## Limits

- No user/role authorization layer beyond local application checks; local IndexedDB can still be edited by a browser-profile user.
- No lock/unlock audit event in exam history.
- No attempt to bypass lock by direct raw IndexedDB edit; application-level lock is not a security boundary.

## Classification

Application-level lock and mutation guards: **PASS for tested paths**.