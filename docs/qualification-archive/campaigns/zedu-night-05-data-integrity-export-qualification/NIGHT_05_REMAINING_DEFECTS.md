# Night 05 Remaining Defects

| ID | Severity | Area | Defect | Next action |
|---|---|---|---|---|
| N05-01 | P1 | PDF | Visual page breaks/clipping and desktop reopen not verified | Render pages to images; desktop reopen |
| N05-02 | P1 | DB recovery | No crash/tab-close/process-termination/power-loss tests | Browser crash/restart fixtures |
| N05-03 | P1 | Browser scoring | Grade boundary, repeated corrections, multiple questions and weights not browser-tested | Extend browser matrix |
| N05-04 | P1 | Images | Review crop generation/persistence has no production caller; camera lifecycle untested | Implement crop creation and real capture test |
| N05-05 | P2 | Cross-consumer | Analytics/result-detail/PDF values not fully reconciled after correction | Shared expected fixture across consumers |
| N05-06 | P2 | Backup | Truncated archive/invalid JSON file path and large backup not tested | Add file-level parser/scale tests |
| N05-07 | P2 | History/export | Review history not included in exports | Decide export contract |
| N05-08 | P2 | Evidence | Night 01/03 historical manifests have modified entries | Preserve current bytes; do not reconstruct originals |
| N05-09 | BLOCKED | OMR | Physical validation absent | Future physical milestone |