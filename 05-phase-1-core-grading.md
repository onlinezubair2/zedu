# 5. Phase 1 - Core Grading Engine (Sprints 3-5)

[← Back to index](../README.md)

Phase 1 builds the grading core: question types and answer keys, the results data model, the scoring engine, ranking, the analysis dashboard with item analytics, and the reports and exports. All of it is developed and verified against typed results and fixtures - no scanning exists yet, and none is needed: the grading core consumes answer data, and the recognition pipeline (Phase 2) merely produces that data later. The item analytics and wrong-key detection that the predecessor deferred as quick wins are built in here from day one, because in a greenfield they cost almost nothing.

## 5.1 P1.1 - Question Types, Exam Model, and Answer Keys

Objective: the exam data model with all ten question types, multi-set answer keys, and the exam-creation views.

**Table 9: P1.1 specification**

| Concern | Specification |
| --- | --- |
| Question types | `src/utils/types.js`: `MCQ_3`-`MCQ_10`, `TRUE_FALSE`, `NUMERICAL`, `DECIMAL`, `SUBJECTIVE` (write-in types extended with `WRITE_IN_NUMERIC` in Phase 5) |
| Build / counting | Build types `CONTINUOUS`, `SUBJECT_IN_COLUMN`; optional-counting modes `DEFAULT` (first N), `MAX_MARKS`, `MIN_MARKS` |
| Selection and digits | Per question: `selectionMode` = `single` (default) or `multi` (D-022); numeric questions carry `digits` (default 5); DECIMAL carries a decimal-place column; NUMERICAL allows a sign (D-026) |
| Keys | Multi-set answer keys (A/B/C/D) per exam; per-set negative marking flags; sections and subjects; invalid-question marking |
| Grade bands | A+ (90-100) through F (0-39), configurable via settings; band gaps resolve downward (89.5 -> A) as deliberate monotonic behaviour |
| parseCSV | `src/utils/helpers.js` parseCSV with `{ required: [...], optional: [...] }` header schema - missing required columns fail naming them; optional columns proceed (predecessor's fail-closed flat list designed out) |
| Views | exams, exam-create, exam-edit, exam-detail, answer-key views |
| Verification | Answer-key CSV self-test (import/export round-trip incl. multi-set); unit tests: BOM, CRLF, quoted commas, missing optional column, missing required column |

**Answer-key CSV schema (revision 1, PROVISIONAL per D-032).** The predecessor's column list was not in the package, so this build defines a fixed schema. The file is UTF-8 with a BOM, CRLF line endings, comma-only delimiters and RFC 4180 quoting.

| Column | Required | Meaning |
| --- | --- | --- |
| `set` | yes | Answer-key set label: A, B, C or D (one set for single-set exams) |
| `question_no` | yes | Question number within the set, from 1 |
| `type` | yes | One of the ten question types (`MCQ_3` to `MCQ_10`, `TRUE_FALSE`, `NUMERICAL`, `DECIMAL`, `SUBJECTIVE`) |
| `correct` | yes | MCQ: option letters, multi-select as `A;C`; TRUE_FALSE: `T` or `F`; NUMERICAL and DECIMAL: the answer digits as written (for example `-12.5`); SUBJECTIVE: empty |
| `marks` | yes | Full marks for the question (decimal) |
| `section` | yes | Section name, as configured in the exam |
| `selection` | no | `single` (default) or `multi` |
| `negative` | no | Marks deducted for an incorrect answer; default 0 |
| `partial` | no | Partial-credit ceiling for PARTIAL_CORRECT; default 0 |
| `invalid` | no | `true` or `false` (default `false`); an invalid question is credited to all students |
| `subject` | no | Subject name when the exam uses subjects |

Missing required columns fail with the names listed; optional columns take the defaults shown. The export always writes the optional columns, so the round-trip test compares complete files. Import of a predecessor file is a separate verification item, run when a sample is supplied (D-032).


## 5.2 P1.2 - Results Data Model and Backup

Objective: the result record shape that recognition will later fill - designed complete on day one.

**Table 10: P1.2 specification**

| Concern | Specification |
| --- | --- |
| Result record | Answers, per-section / subject / total scores, rank, percentile, grade, identity metadata; `reads[]` (per-mark questionId, option, fillRatio, confidence, state, plus reason and auditSample; persisted compactly, D-025); `reviewItems[]` with enumerated reasons; `status` (`complete` / `pending-review`); `attachment` (`pending` / `done`, D-023) |
| Status semantics | `pending-review` while any review item is unresolved; exports and reports gate on `complete` (the gate lives in one helper, used everywhere) |
| Backup | JSON export/import of both databases (backup format v1); export includes schema version |
| Verification | Round-trip unit test (export -> wipe -> import -> identical state); status-transition unit test |

## 5.3 P1.3 - Scoring Engine

Objective: the normative scoring engine. The seven outcomes below are PROVISIONAL (D-032). The package does not contain the predecessor's rule list, so the outcomes are specified here from the rule families the predecessor documents and will be checked against the predecessor's `scoring.js` before S4 closes. Any change is a superseding decision record, not a silent edit.

**Table 11: P1.3 specification**

| Concern | Specification |
| --- | --- |
| Outcomes | (1) UNATTEMPTED: no option selected; 0 marks. (2) CORRECT: the selection equals the key (single or multi); full marks. (3) INCORRECT: any other non-empty selection that is not partial credit; minus `negative` when the set's negative-marking flag is on, otherwise 0. (4) PARTIAL_CORRECT: multi-select only, a non-empty proper subset of the key with no wrong option; `marks x k / n`, where k is the number of correct options selected and n the number in the key, capped at `partial` when that is set. (5) NUMERIC_MATCH: NUMERICAL and DECIMAL; the digits match the key after sign handling, and DECIMAL compares at the key's decimal places; a mismatch is outcome 3. (6) INVALID: a question flagged invalid in the key; full marks credited to every student, excluded from item analytics. (7) SUBJECTIVE: not auto-scored; contributes to totals only after marks are entered |
| Aggregation | Per-section, per-subject and total aggregation; section totals use the same outcomes |
| Precision | `roundMarks()` (x 1e6) for all score arithmetic - never `parseFloat` / `toFixed` |
| Optional counting | `DEFAULT` (first N), `MAX_MARKS`, `MIN_MARKS` modes per section |
| Verification | Scoring self-test: every outcome, negative-marking combinations, partial-credit subset edge cases, optional-counting modes, precision (repeated 0.1-style additions stay exact); a numeric-match case per digit-column configuration |

## 5.4 P1.4 - Ranking and Grades

Objective: batch rank, percentile and grade computation with both methods. The formulas below are PROVISIONAL (D-032) and are checked against the predecessor's `ranking.js` and `getGrade` before S4 closes.

**Table 12: P1.4 specification**

| Concern | Specification |
| --- | --- |
| Methods | `DEFAULT` (percentile-based) and `CONTINUOUS` (dense-continuation) rank methods |
| Formulas (provisional) | Total percent = `roundMarks(total / maxTotal x 100)`. `DEFAULT` rank = 1 + the count of students with a strictly higher total; tied students share a rank and the next rank is skipped. `DEFAULT` percentile = 100 x (count strictly below + 0.5 x count equal) / N, rounded to one decimal. `CONTINUOUS` rank = 1 + the count of distinct totals strictly higher, so there are no gaps after ties. Percentile is computed the same way under both methods |
| Grade lookup (provisional) | Bands are validated at settings save: every band has a label and a lower bound, and bounds are unique. Lookup sorts the bands by lower bound, descending, and returns the first band whose lower bound is at or below the percent. A percent that falls in a gap between bands resolves to the lower band (89.5 resolves to A when A+ starts at 90). A percent below the lowest bound returns the lowest labelled band (F). An unlabelled band is a settings error caught at save, never returned. A failing student (percent below the pass mark, when the exam sets one) is never assigned a grade above F |
| Recompute | Batch recompute after result changes, alongside analytics, so both stay consistent |
| Regression | The predecessor's two historical `getGrade` bugs become named regression cases: a failing student must never grade A; an unlabelled band must never return undefined. Both are asserted against the lookup above |
| Verification | Ranking self-test: both methods; ties (shared and skipped ranks); single-student class; the two grade regression cases; the 89.5 gap case and the band edges |

## 5.5 P1.5 - Analysis Dashboard with Item Analytics

Objective: the analysis dashboard, including the item analytics the predecessor lacked - difficulty, discrimination, and wrong-key flags are day-one features here.

**Table 13: P1.5 specification**

| Concern | Specification |
| --- | --- |
| Module | `src/services/item-analytics.js`: `computeItemStats(results, exam)` returns per-item `{ questionId, set, attempts, correct, difficulty, discrimination, flags }` |
| Difficulty | correct / scored (0-1), with attempts and omitted counts |
| Discrimination | Point-biserial correlation between item correctness and total score; standard formula r = (M1 - M0) / s x sqrt(p x q); degenerate cases (all correct, all incorrect, s = 0) return null - never NaN, never divide-by-zero |
| Flags | Discrimination below 0.20; difficulty outside 0.05-0.95; wrong-key heuristic: correct-rate below 0.15 AND discrimination at or below 0 (both must hold) |
| Multi-set | Computed per answer-key set, labelled by set |
| Exclusions | Invalid questions (`invalid = true`) and SUBJECTIVE questions are excluded from difficulty and discrimination; the count of excluded items is shown in the analysis header |
| View | `analysis-view.js`: score distributions, per-student comparison, ranking tables, item-analysis table (sortable, flag chips, per-set filter, CSV export), wrong-key summary banner with jump-to-item |
| Verification | Item-analytics self-test against ground-truth fixture answers; degenerate-case unit tests; wrong-key unit test on a flipped-key synthetic class (flag fires only on the flipped item) |

## 5.6 P1.6 - Reports and Exports

Objective: the complete report pipeline - combined PDF, per-student cards, CSV, Excel, JSON.

**Table 14: P1.6 specification**

| Concern | Specification |
| --- | --- |
| Charts | `report_charts.js`: score bar chart (mean/median lines), You/Top/Mean comparison bars (rounded tops), score distribution histogram, Zone B answer-key grid; Canvas-to-JPEG embedding for jsPDF |
| Combined PDF | `buildCombinedPDF()`: summary table + charts + annotated sheets + topper highlighting (once sheets exist; works without them until Phase 2) |
| Per-student cards | `buildPerStudentPDFs()`: identity, KPIs, answer breakdown, You/Top/Mean comparison, annotated sheet, Zone B key - packaged as ZIP |
| CSV / Excel / JSON | `buildCSV()` full columns (roll, name, correct, wrong, unanswered, total, percent, grade, rank, percentile); `xlsx-lite` / exceljs workbook; `buildJSON()` full-payload backup |
| Gate | All exports gate on `status = complete` per result (or are labelled as including pending-review otherwise - the gate helper decides once) |
| Verification | Exports self-test on typed fixture results: CSV header/row parity, Excel opens, PDF ZIP contains one card per student, JSON round-trips; chart correctness verified by pixel sampling (rounded-cap bar keeps near-constant top-edge width - predecessor fixture technique) |
