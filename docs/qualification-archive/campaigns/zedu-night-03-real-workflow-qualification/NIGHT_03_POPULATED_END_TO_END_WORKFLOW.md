# Night 03 Populated End-to-End Workflow

## Evidence

Script: `tests/populated-workflow.mjs`
Result: `test-results/populated-workflow.json`
Screenshots: `evidence/01-exams-list.png` … `evidence/06-results-after-reload.png`

## Dataset

- 2 classes created through the real Classes UI.
- 20 students imported through the real class-scoped import UI, 10 per class.
- Leading-zero rolls (`000101` … `000210`), accented and punctuation-bearing names.
- 1 examination created through the real Exam form.
- 20-question answer key and 10 result records seeded deterministically into isolated IndexedDB. These are clearly **seeded results**, not camera-recognized sheets.
- 2 seeded review items; 1 correction; 1 remaining post-lock attempt.

## Results

| Step | Result | Evidence |
|---|---|---|
| Create 2 classes via UI | PASS | class cards appeared |
| Import 20 students via UI | PASS after repair | import-page shadowing bug fixed |
| Roster counts 10 + 10 | PASS | class detail tables |
| Create exam via UI | PASS | exam list; result workflow found exam |
| Load results UI with 10 rows | PASS | screenshot 02; `resultRows=10` |
| Open review by resultId | PASS after repair | route previously showed no result |
| Accept review item | PASS | persisted state `resolved` |
| Lock examination via UI | PASS | exam `locked=true` |
| Attempt review change after lock | PASS rejection | state remained `open`; no post-lock write |
| Reload and reopen results | PASS | locked state and 9 complete results persisted |
| PDF export | PARTIAL | 11-page PDF generated; text/value rendering not independently extracted |
| XLSX export | PASS (structure) | 9 data rows; roll/name/score fields present |
| CSV export | PASS | 9 complete rows; matches JSON by roll/score/grade |
| JSON export | PASS (structure) | 9 complete results, leading zeros and Unicode preserved |

## Important limitation

The review UI resolves the review state and persists it, but it does **not recalculate question scores or totals from the review decision**. The seeded result already carried the score. Therefore “review decision recalculates marks” is **NOT QUALIFIED**. The current review model is an audit/resolution gate, not a rescoring editor.

Original scan-image and crop display is also **NOT TESTED**; the review view does not render image evidence in this build. The human decision audit log is session-only and is not persisted as result history.

## Classification

Populated class/student/exam/results/review/lock/export flow: **PARTIAL PASS**. The main UI journey works after two repairs; rescoring and image evidence remain gaps.