# Night 08 Release Candidate Scope

| Capability | Implemented | Unit-tested | Browser-tested | Independently verified | Limitations |
|---|---|---|---|---|---|
| Class management | Yes | Yes | Yes | Partial | duplicate/edit negative cases limited |
| Student import/enrolment | Yes | Yes | Import yes | Partial | enrolment status full UI not exhaustive |
| Exam creation | Yes | Yes | Yes | Yes | — |
| Answer keys | Yes | Yes | Service/UI tests | Partial | — |
| Result processing | Yes | Yes | Yes | Yes | — |
| Review/correction | Yes | Yes | Yes | Yes | full matrix partial |
| Scoring | Yes | Yes | Partial | Yes | grade-boundary UI untested |
| Ranking | Yes | Yes | Yes | Yes | — |
| Analytics | Yes | Yes | Yes | Partial | item fields not every-field |
| Locking | Yes | Yes | Yes | Yes | no lock audit/role boundary |
| Review history | Yes | Yes | Yes | Yes | not exported; local editable |
| PDF export | Yes | Yes | Yes | Text/automated visual | human/desktop visual untested |
| XLSX export | Yes | Yes | Yes | Yes | desktop reopen untested |
| CSV export | Yes | Yes | Yes | Yes | — |
| JSON export | Yes | Yes | Yes | Yes | — |
| Backup/restore | Yes | Yes | No full UI | Partial | large/crash/file parser gaps |
| Offline shell/read | Yes | Build | Night 03/07 | Partial | writes/update not fully tested |
| Original scan evidence | Yes | Partial | Yes synthetic | Partial | real camera not tested |
| Crop generation/persistence | Partial | Partial | Synthetic display | No | production caller missing |
| Physical OMR | Existing production path | Historical | No | No | explicitly excluded/unqualified |

## Scope statement

Zedu can be presented as a browser-based examination management and result-processing application candidate with the listed limitations. Physical OMR recognition is **outside** this qualified application scope.