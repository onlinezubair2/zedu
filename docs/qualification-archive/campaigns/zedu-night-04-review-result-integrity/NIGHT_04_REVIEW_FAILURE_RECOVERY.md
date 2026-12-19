# Night 04 Review Failure and Recovery

## Tested

- Invalid correction without answer: rejected before mutation; source result unchanged.
- Locked exam: single/bulk store updates rejected; persisted result unchanged.
- Review save failure path: view updates local result only after successful `saveReviewedResult`; errors show toast and return without replacing displayed result.
- Review history and result are one record and one results-store transaction.

## Not tested

- Injected IndexedDB failure during results-store write.
- Failure between rank computation and bulk persistence.
- Browser crash between review event creation and result write.
- Image/crop retrieval failure UI beyond the honest missing-evidence fallback.
- Multi-store transaction between results and images (they are independent; no atomicity claim).

## Guarantees

- A committed review writes corrected result and its history atomically in the results store.
- A failed save does not silently present an unpersisted corrected result as saved.
- Rollback of rank updates is not transactional across stores; all rank/result updates share the results store transaction.

## Classification

`PARTIAL`: validation/lock/atomic single-store writes are demonstrated; crash and injected DB failure recovery remain untested.