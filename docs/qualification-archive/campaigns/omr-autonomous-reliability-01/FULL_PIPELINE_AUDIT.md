# Full OMR Pipeline Audit

**Scope:** production source read-only; test evidence from `npm test` (95 suites) and targeted source inspection. No production change.

| Stage | Result | Evidence | Main limitation |
|---|---|---|---|
| E1 image ingestion | PARTIAL | Existing invalid-input/robustness suites pass; `scan-decoder` fails closed on unreadable QR. | No exhaustive MIME/truncation/zero-byte matrix was run in this pass. |
| E2 orientation / normalization | PARTIAL | `sheet-intake.js` and marker detection prepare grayscale; existing tests cover basic paths. | No exhaustive EXIF/mirror/landscape matrix; orientation handling is not independently verified on physical captures. |
| E3 marker detection / registration | PARTIAL | `adm-reader-scale-selftest` 71, `adm-reader-selftest` 32; historical stress runs had successful registration. | No independent geometry oracle; missing/duplicate marker variants not exhaustively tested here. |
| E4 ADM geometry | **BLOCKED for independence** | `buildAdmGeometry` is shared by renderer/reader; `docs/omr-maps` is exported from it. | No authoritative independent coordinate specification found. Internal consistency is not geometric correctness. |
| E5 bubble segmentation | **PARTIAL / known failure** | Historical and new experimental evidence: fixed absolute fill bands misclassify degraded empty bubbles; C1 fixed t208 produced 1,570 false-filled in the 48-image factory. | Production segmentation is unchanged; no production fix authorized. |
| E6 question aggregation | PARTIAL | `mark-confidence-selftest` 60; historical 527 ambiguous-margin reviews. | Multiple/ambiguous answers remain review-bound; no exhaustive question-count matrix in this pass. |
| E7 scoring | PARTIAL | Existing scoring/answer-key/grade-scan suites pass in the 95-suite run. | No new scoring edge-case matrix was run; production semantics unchanged. |
| E8 persistence | PARTIAL | `idb-selftest` 14, `schema-drift-heal-selftest` 7, backup/import suites pass. | No destructive real-browser IndexedDB interruption test in this pass. |
| E9 review interface | PARTIAL | `scan-review-selftest` 13, `review-export-selftest` 70; review items and reasons are surfaced. | No examiner usability study; correction propagation not re-measured end-to-end here. |
| E10 export | PARTIAL | `report-export-selftest` 53, `reports-selftest` 23, `review-export-selftest` 70. | No fresh cross-export version-consistency test in this pass. |

## Verdict
- **PASS:** none of the disputed stages is fully independent/complete.
- **PARTIAL:** ingestion, orientation, marker/registration, question aggregation, scoring, persistence, review, export.
- **FAIL/BLOCKED:** ADM geometry independence; the geometry oracle remains unavailable.
- **Known recognition weakness:** fixed absolute fill bands on degraded sheets; experimental C4 improves the synthetic balance but is not production-validated.
- **Test baseline:** `npm test` **95 suites, all PASS** (12/16/26, Windows) — this is regression health, not physical validation.
