# Night 08 Storage and Interruption Recovery

## Tested evidence

- Reload before review commit: state open, total 0, history 0.
- Commit then reload: resolved, total 5, history 1.
- Browser restart after commit: resolved, total 5, history 1.
- Bulk result write with bad record: rejected, prior results unchanged.
- Lock rejects later single/bulk writes.
- Two-database restore failure rolls back; rollback failure surfaced.
- Backup structural regression passes.

Evidence: Night 07 `interruption.json`, Night 05 DB failure suite, Night 02 backup suite, Night 08 populated run.

## Not tested

- Tab closure during in-flight write.
- Browser/process kill at transaction boundary.
- Storage quota exhaustion and unavailable storage.
- Backup generation interruption.
- Restore interruption at arbitrary points.
- Power loss/OS shutdown.

## Guarantees

- Corrected result and history are one record in one results-store transaction.
- Rank updates share one results-store transaction.
- No cross-database/power-loss atomicity claim.

## Classification

`PARTIAL`: reload/restart and in-process failures tested; process-kill/quota/power-loss unqualified.