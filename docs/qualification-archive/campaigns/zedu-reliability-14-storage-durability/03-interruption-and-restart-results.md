# 03 — Interruption and Restart Results

| Test | Observation | Classification |
|---|---|---|
| Seed fixture | 3 added results, 3 students, 3 enrolments | Pass |
| Restore empty/target | Import completed | Pass |
| Post-restore integrity | Counts/relationships/review history/lock/image/pending status matched backup | Pass |
| Malformed backup | Rejected before mutation; result count unchanged | Pass |
| Cross-database restore failure | Threw; both DBs restored to snapshots; 0 rollback errors | Pass |
| Reconcile link failure | Pending attachment remained; retry completed 3 links and attachment=done | Pass |
| Tab close immediately after starting result write | Write committed; final state fully committed (4 results) | Observed committed, not partial |
| Browser restart | Results, classes, students and lock survived | Pass |

## Not tested

- Hard browser process kill during a transaction.
- Power loss.
- Multi-tab write contention.
- Quota failure during a write.
- Repeated restore under interruption.

A tab close committing a write is a valid committed outcome; it does not prove absence of partial commits under process termination.
