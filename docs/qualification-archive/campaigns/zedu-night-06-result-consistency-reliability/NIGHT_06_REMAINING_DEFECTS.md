# Night 06 Remaining Defects

| ID | Severity | Area | Defect | Next action |
|---|---|---|---|---|
| N06-01 | P1 | PDF visual | No graphical PDF renderer; clipping/overlap/page-break visuals untested; large multi-page table not produced | Install/use approved renderer; render every page |
| N06-02 | P1 | Browser scoring | Grade boundary, repeated corrections, multiple questions, weights and full-score/zero UI not browser-tested | Extend browser matrix |
| N06-03 | P1 | Interruption | Tab close/process kill/power loss/quota failure untested | Crash-safe test harness |
| N06-04 | P1 | Image | No production crop generation/persistence caller; camera lifecycle untested | Implement crop creation and real capture test |
| N06-05 | P2 | Consumers | Result cards, analytics item details, PDF visual values not every-field reconciled | Shared canonical fixture for all consumers |
| N06-06 | P2 | Export | Locked status not exported; review history export contract undecided | Define export contract |
| N06-07 | P2 | PDF table | Header repetition code added but not exercised by a large table | Generate 60+ result PDF and inspect |
| N06-08 | P2 | History | Night 01/Night 03 modified evidence remains unrecoverable | Preserve current bytes; document |
| N06-09 | BLOCKED | OMR | Physical validation absent | Future physical milestone |