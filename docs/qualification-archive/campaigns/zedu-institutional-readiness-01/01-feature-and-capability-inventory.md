# 01 — Feature and Capability Inventory

| Feature | Implemented | Tested | UI available | Known limitation |
|---|---|---|---|---|
| Institution identity | Yes (`institutions`) | Partial | Teacher profile can add/list institution | No institution switch or tenant boundary |
| Academic years/terms | Exam academic context fields | Partial | Exam/assignment fields | No dedicated year/term lifecycle |
| Departments/programmes | No dedicated model | No | No | Missing |
| Classes/sections | Yes | Yes (prior + this campaign) | Yes | Class labels depend on user discipline |
| Subjects/courses | Yes (`subjects`, catalogues) | Yes | Yes | No department grouping |
| Teachers/associations | Teacher profile, assignments | Partial | Teacher profile | No staff administration/roles UI |
| Students/enrolments | Yes | Yes | Yes | Class-scoped import |
| Exam creation/config | Yes | Yes | Yes | — |
| Question bank/answer keys | Yes | Yes | Exams/key/review | Advanced item authoring varies |
| Marks/negative/partial | Yes | Yes (prior) | Yes | — |
| Result generation/correction | Yes | Yes | Yes | — |
| Exam locking | Yes | Yes | Yes | — |
| Individual/class results | Yes | Yes | Yes | — |
| Subject-wise performance | Yes in analysis | Yes (prior) | Yes | Not a leadership comparison workspace |
| Grade distribution | Yes in JSON/PDF/analysis | Yes | Partial | No dedicated leadership distribution UI |
| Rankings/ties | Yes | Yes | Yes | — |
| Item analysis | Yes | Yes (prior) | Analysis | — |
| Pending-review handling | Yes | Yes | Yes | — |
| CSV/JSON/XLSX/PDF exports | Yes | Yes | Yes | Multilingual scope restrictions documented |
| Backup/restore | Yes | Partial | Settings/backup services | Reliability gate partially passed |
| Data import | Students, answer keys, questions | Partial | Yes | No dry-run staffing/leadership import |
| Offline operation | Local-first/PWA | Partial (prior) | Yes | No broad offline cold-start re-run |
| Search/navigation | Academic autocomplete/routes | Partial | Yes | No institution-wide search |
| Error handling | Toasts/validation | Partial | Yes | Not exhaustively audited |
| Printing | Sheet/PDF generation | Yes | Yes | Physical print unverified |
| Scanning/OMR | Image import/synthetic OMR | Synthetic only | Yes | No physical camera/OMR qualification |
| Audit/recovery | Links/reconcile/history | Partial | Limited | No leadership audit view |
| HOD/principal dashboard | No | No | No | Missing |
| Consolidated institution reports | No | No | No | Missing |
| Institution switching/separation | No | No | No | Missing UX/architecture |
