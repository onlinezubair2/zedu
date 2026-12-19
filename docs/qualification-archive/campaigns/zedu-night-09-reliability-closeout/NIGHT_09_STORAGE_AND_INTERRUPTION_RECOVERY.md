# Night 09 Storage and Interruption Recovery

## Tested

- Review commit then reload: resolved, score/history retained.
- Browser restart after commit: resolved, score/history retained.
- Reload before commit: unchanged/open.
- Bulk result write with invalid record: rejected; existing results unchanged.
- Lock: single/bulk writes rejected; value unchanged.
- Second-database restore failure: rollback of both; rollback failure surfaced.
- Backup structural regression passes.

## New robustness repair

`expandReads` now passes through already-expanded reads instead of dropping them, so expanded/legacy result fixtures and review correction do not lose other answers. This fixed an evidence-fixture data-loss path and is regression-covered by the full suite.

## Not tested

- Tab closure during in-flight write.
- Browser/process kill at transaction boundary.
- Storage quota exhaustion/unavailable storage.
- Backup generation interruption.
- Restore interruption at arbitrary points.
- Power loss/OS shutdown.

## Classification

`PARTIAL`: reload/restart and in-process failures tested; process-kill/quota/power-loss remain unqualified.