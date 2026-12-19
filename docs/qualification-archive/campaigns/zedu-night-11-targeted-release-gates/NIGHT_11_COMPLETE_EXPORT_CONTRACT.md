# Night 11 Complete Export Contract

## Gate rules

- CSV, XLSX, JSON and PDF exports include **complete** results only.
- `pending-review` is excluded from normal exports; JSON can include it only when `includePending` is explicitly set, and then marks it `pending-review`.
- Review-audit export requires a complete result; an explicit pending status is rejected.
- Excluded/failed results are not silently turned into complete result rows.
- Historical evidence is not reconstructed from missing Night 08 files.

## Artifact fields

### Results-list CSV

| Field | Source | Rule |
|---|---|---|
| Rank | `result.rank` | Blank if missing |
| Roll Number | `rollNumber` | Text; leading zeros preserved |
| Student Name | `studentName` | Text; quoted when needed |
| Score | `totalScore` | Complete only |
| Max Marks | `maxMarks` | Complete only |
| Percentage | `percentage` | Two decimals |
| Grade | `grade` | Text |
| Status | `status` | Complete only |

### XLSX

Fields: `roll`, `name`, `correct`, `wrong`, `unanswered`, `total`, `maxMarks`, `percent`, `grade`, `rank`, `percentile`, `status`. Complete only. Roll remains text in the workbook.

### JSON

Top level: `formatVersion`, `exportedAt`, `exam {id,name,classId,locked}`, `summary {complete,mean,median,gradeDistribution}`, `results[]`.

Each result: `rollNumber`, `studentId`, `studentName`, `className`, `total`, `maxMarks`, `totalPercent`, `rank`, `percentile`, `grade`, `status`, `stats {correct,wrong,unanswered}`, `outcomes`, `sectionTotals`, `subjectTotals`, `reads`, `reviewItems`, `reviewHistory`, `latestReviewDecision`.

The section/subject/outcome fields now fall back from `sectionTotals`/`subjectTotals`/`outcomes` to the persisted grade-scan shape `sectionScores`/`subjectScores`/`questionScores`. This closes a real omission.

### PDF / result cards

Contain examination and student identity, obtained/maximum marks, percentage, grade, rank/status table, section/subject breakdown, original/final answers, review status, mean/median and topic/item summaries. Pending rows are excluded or explicitly warned. PDF supports long Latin names but **does not correctly render Arabic or Chinese** with the current standard font.

### Review audit

Complete-only JSON with `exam {id,name,locked}`, `result` identity/class, `reviewSummary`, `reviewItems`, persisted `reviewHistory`, `latestReviewDecision`, and session audit log. Decision persistence notice remains explicit.

## Contract scenarios

| Scenario | Expected | Observed |
|---|---|---|
| Zero marks | 0 exported, not blank | Pass |
| Missing marks | Normalized to 0 by legacy export fallback; grade remains empty | Documented limitation |
| Pending review | Excluded by default; review audit rejects | Pass |
| Include pending | Explicit `pending-review` flag | Pass |
| Locked exam | `exam.locked` in JSON/review audit; exports still generate | Pass |
| Reviewed vs never reviewed | History empty vs populated; latest decision | Pass |
| Leading-zero roll | Preserved as text | Pass |
| Unicode name | JSON/CSV/XLSX text preserved; PDF Arabic/CJK garbled | **PDF defect** |
| Empty class | Zero summary, zero rows | Pass |
| Partial class | Missing numeric values do not invent grades | Pass |
| Rank ties | DEFAULT shared rank, next skipped | Pass |
| Grade distribution | JSON counts by grade | Pass |
| Mean/median | JSON summary; PDF summary | Pass |

Independent checks: `tests/export-contract-night11-selftest.js` — 38 assertions.
