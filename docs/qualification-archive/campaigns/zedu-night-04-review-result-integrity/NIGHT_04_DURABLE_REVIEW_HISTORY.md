# Night 04 Durable Review History

## Design

History is embedded in the authoritative result record as `reviewHistory[]`. Each event contains:

- id, resultId, examId, questionId
- previousAnswer, newAnswer
- previousReviewState, decision
- note, reviewer, timestamp
- locked flag (false at write time)
- scoring impact (previous/new marks, previous/new total)

The result also retains `originalReads` and `originalQuestionScores` from the first review, so the original recognition output is not overwritten.

## Persistence

- History and corrected result are in the same result record and same `results` store transaction.
- `tests/p0-night04-lock-selftest.js` verifies a review-history event survives a DB round-trip.
- Browser workflow recorded one history event after correction.
- Multiple corrections append events in unit tests; prior events are not deleted.

## Failure behaviour

The review view computes the next result first. It updates the local view only after `saveReviewedResult` succeeds. On save error, the local result is not replaced; no partial in-memory state is shown as saved.

## Limits

- History is application-level, local, editable by anyone with browser-profile access. It is not tamper-proof.
- Existing results created before this change may have no `originalReads` until first review.
- Browser workflow did not explicitly reopen the history display after reload; persistence was verified at the DB/service layer.
- No cryptographic chaining or signatures.