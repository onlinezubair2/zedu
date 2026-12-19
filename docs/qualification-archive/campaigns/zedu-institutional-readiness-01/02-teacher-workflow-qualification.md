# 02 — Teacher Workflow Qualification

## Observed workflow

Classes → students/enrolments → exam → answer key → supported result entry/scan → review → results → analysis → export/PDF → lock.

Automated UI fixture and existing qualified evidence show:

- Classes, students and Arabic names render.
- Exam detail and result detail render.
- Review correction persists history and recalculates status.
- Locked exams protect result edits.
- Results and analysis render class-scoped data.
- CSV/JSON/XLSX and class/individual PDF generation work for supported fixtures.
- Reload/restart preserve results, review history and lock state (closeout evidence).

## Usability observations

- Next actions are generally discoverable through the workflow bar and list actions.
- Pending vs complete status is surfaced.
- Locking is explicit; error messages are plain text.
- Import is class-scoped and rejects unknown classes/invalid rolls in its service logic.
- No human usability evaluation was performed.

## Gaps

- Institution/leadership handoff is absent.
- No guided “complete this exam” checklist beyond status/queue.
- Long-list and mobile ergonomics were not independently evaluated.
- Advanced offline cold-start was not re-run.

**Teacher conclusion: PARTIALLY QUALIFIED** — core lifecycle functional and previously qualified; full human usability and mobile qualification remain pending.

Evidence: `test-results/institutional-ui.json`, `screenshots/`.
