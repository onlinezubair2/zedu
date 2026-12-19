# Night 04 Remaining Defects

| ID | Severity | Area | Defect | Next action |
|---|---|---|---|---|
| N04-01 | P1 | Export | PDF textual values/page breaks not independently verified; no desktop reopen | Extract PDF text; compare all fields/pages |
| N04-02 | P1 | Failure recovery | No injected DB failure/crash during review persistence or rank update | Add fault injection and recovery tests |
| N04-03 | P1 | Review evidence | Real camera scan/crop lifecycle untested; only synthetic evidence | Physical/camera fixture pass |
| N04-04 | P2 | Browser matrix | Negative marking, partial credit and multiple corrections not corrected through UI | Populated browser matrix |
| N04-05 | P2 | Consumers | Result detail/analytics/PDF not fully reconciled after correction | Cross-consumer fixture comparison |
| N04-06 | P2 | History | No tamper-evident audit chain; history is local editable record | Document product boundary or add integrity chain |
| N04-07 | P2 | Lock | No exam lock/unlock audit event or role authorization | Add lock audit and policy |
| N04-08 | P2 | Evidence process | Night 03 manifest partially invalidated by in-place rerun | Adopt copy-on-run evidence workflow |
| N04-09 | BLOCKED | OMR | Physical validation absent | Future physical milestone |