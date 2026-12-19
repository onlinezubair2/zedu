# Night 03 Next Master Plan

## P0 — trustworthy corrections

1. Implement review correction semantics: select/override answer, update questionScores, recalculate total/percentage/grade/rank, persist audit entry.
2. Render original scan image and review crop in review UI; preserve evidence.
3. Add end-to-end tests proving one student's correction cannot affect another and locked results reject changes.

## P1 — release evidence

4. Extract and compare PDF text/page breaks independently; reopen XLSX/CSV/JSON with independent readers.
5. Add backup file parser tests for truncated/invalid JSON and simulated crash; document guarantees.
6. Test offline create → reload → offline read; test service-worker update.
7. Add duplicate/class-edit/student-edit/enrolment negative UI cases.

## P2 — scale/model

8. Benchmark 3,000 students, memory, long tasks and export preparation.
9. Decide canonical result model only with field-by-field consumer tests.

## OMR

10. Physical ADM-X50-v3 qualification remains deferred; no production promotion.