# Night 07 Persistence and Storage Recovery

## Tested

- Review reload before commit: `open`, total 0, history 0.
- Commit then reload: `resolved`, total 5, history 1.
- Close persistent browser profile, reopen: `resolved`, total 5, history 1.
- Bulk result write with invalid record: transaction rejected; both existing results unchanged.
- Lock: post-lock single/bulk result writes rejected; persisted value unchanged.
- Two-database restore failure: both databases roll back; rollback failure surfaced.
- Backup/restore regression suites: pass.

Evidence: `test-results/interruption.json`, Night 05 DB failure suite, Night 02 backup qualification.

## Not tested

- Tab close during an in-flight write.
- Browser process kill at a controlled transaction point.
- Storage quota exhaustion.
- Unavailable storage simulation.
- Backup generation interruption.
- Restore interruption beyond injected restore failure.
- OS shutdown/power loss.

## Guarantees

- Completed review writes result/history together; rank writes share one results-store transaction.
- Failed bulk write does not partially update results.
- No claim of cross-database or power-loss atomicity.

## Classification

Reload/browser-restart and in-process failure: **PASS**. Process-kill/quota/power-loss: **NOT TESTED**.