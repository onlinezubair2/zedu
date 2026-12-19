# Night 10 Storage Failure Report

## Qualified

- Bulk write aborts surface failure and roll back.
- Restore replaces the live store only after validation; stale legacy stores are removed; restore rollback errors are surfaced.
- Locked-exam review writes are rejected at the store boundary.
- Review history and score/section/subject totals remain consistent across reload.
- Night 09 consumer checks: 17/17 tested fields.

## Gaps

- No reproducible quota-exhaustion test.
- No process-kill/power-loss proof.
- No multi-tab contention test.
- No browser storage-eviction simulation.
- Export contract for review history/locked state remains undecided.

## Decision

Storage/recovery is qualified for tested failures only. It is **not** qualified for quota exhaustion or power-loss durability.
