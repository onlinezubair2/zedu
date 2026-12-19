# 02 — Post-Recovery UI Qualification

`tests/ui-recovery.mjs` — status **pass**. Seven screenshots retained in `screenshots/`.

## Verified through the actual UI

- Classes route rendered the created class.
- Class detail rendered both students, including Arabic.
- Exam detail rendered the examination.
- Results list and result detail rendered identities and scores.
- Review queue correction persisted review history and resolved the item.
- Locked exam pending attachment reconciled to done.
- Reload restored review history, lock state and reconciled attachment.
- Browser restart restored the results UI; second result remained complete and locked result attachment stayed done.

## Exports

- JSON: 2 rows for the target exam; complete identity present.
- XLSX: 3 rows (header + 2).
- CSV: contains the known roll.
- Class print PDF: 33,197 bytes.
- Individual print PDF: 27,584 bytes.

Arabic extraction limitation and multilingual ZIP/share/relay restrictions remain unchanged; no PDF behavior was changed in this closeout.

## Limits

Automated UI checks, not human visual approval. Screenshots are evidence of state, not a substitute for human review.
