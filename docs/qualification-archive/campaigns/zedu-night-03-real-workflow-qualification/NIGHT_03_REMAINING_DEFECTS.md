# Night 03 Remaining Defects

| ID | Severity | Area | Defect | Evidence | Next action |
|---|---|---|---|---|---|
| N03-01 | P0 | Review | Accepting a review item resolves state but does not recalculate question scores, marks, total or rank | populated workflow | Add explicit correction/rescore operation and tests |
| N03-02 | P0 | Review | Original scan image and review crop are not displayed in review UI | scan-review-view | Load sheetImages/reviewCrops and render evidence |
| N03-03 | P1 | Export | PDF values/page breaks not independently extracted; no desktop reopen | export evidence | Extract PDF text and compare page-by-page |
| N03-04 | P1 | Backup | No browser/file loader for truncated/invalid JSON archives; crash/power-loss not tested | Night 02/03 | Add isolated file-parser tests and crash simulation |
| N03-05 | P1 | Offline | Offline writes and service-worker update transition not tested | offline.json | Test create/reload offline and swap build |
| N03-06 | P1 | Class | Duplicate class/student, edit, reassignment, enrolment-status negative cases not tested | class workflow | Add UI negative cases |
| N03-07 | P2 | Performance | 3,000 students, memory, long tasks, export prep not measured | large-class.json | Scale benchmark and profile |
| N03-08 | P2 | Result model | Distributed normalizers remain; no canonical shared module | canonical assessment | Decide justified refactor with field-by-field tests |
| N03-09 | P0 | Review | Human review decisions are kept in a session audit log, not persisted as result audit history | review export notice; populated workflow | Persist reviewer, timestamp, previous/new value and reason |`n| N03-10 | BLOCKED | OMR | Physical ADM-X50-v3/camera validation absent; no printer | P0.21 | Run physical plan later |