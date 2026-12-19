# Night 06 Interruption and Persistence Recovery

## Browser evidence

`tests/interruption.mjs` used a persistent Chromium profile and disposable IndexedDB.

| Scenario | Result |
|---|---|
| Reload before review decision | state `open`, total 0, history 0 |
| Commit review, reload | state `resolved`, total 5, history 1 |
| Close browser/profile, reopen | state `resolved`, total 5, history 1 |

Evidence: `test-results/interruption.json`.

## Existing DB/restore evidence

- Failed bulk result write rejects and leaves both results unchanged.
- Lock rejects later writes.
- Two-database restore rolls back on injected second-database failure.
- Rollback failure is surfaced.

## Not tested

- Tab close during an in-flight write.
- Browser process kill at a precise transaction boundary.
- OS shutdown/power loss.
- Quota/unavailable-storage failure.
- Backup generation interruption.
- Restore interruption at arbitrary points beyond injected restore failure.

## Classification

Reload and browser-restart persistence: **PASS**. Precise crash/power-loss behavior: **NOT TESTED / UNQUALIFIED**.