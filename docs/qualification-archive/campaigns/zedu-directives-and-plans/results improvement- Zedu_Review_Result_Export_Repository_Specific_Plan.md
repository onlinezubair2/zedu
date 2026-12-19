# Zedu — Review, Result Locking, Analytics and Export
## Repository-specific implementation plan for a less-capable local implementation AI

**Repository:** `onlinezubair2/zedu`  | **Branch:** default branch (`main`, unless local checkout differs)  | **Plan date:** 6 December 2026

**Purpose:** implement the review → lock → analytics → export workflow in the existing browser app. This is an execution manual, not permission to redesign Zedu.

---

## 0. How to use this plan

The implementation AI must complete **one numbered task only**, stop, return every changed file in full, and wait for the teacher to run the checks before starting the next task. Never give a less-capable model multiple tasks together.

Working cycle:
1. Paste Section 1 and one task from Section 12 into OpenCode.
2. The AI reads the named files and only directly related dependencies.
3. It makes the smallest complete change for that task.
4. It returns complete contents of all changed files.
5. The teacher runs Section 2 and returns the green summary.
6. The AI fixes only failures from that task, then stops.

Evidence labels: **[Repo]** confirmed in repository; **[Plan]** retained from the supplied plan; **[Decision]** proposed choice; **[Verify]** test before implementation; **[Risk]** fragile point with a fallback.

## 1. Global rules — paste before every task

```text
You are the implementation AI for the existing Zedu repository.
Work on ONE task only: the task whose complete text follows these rules.
Do not begin later tasks. Do not redesign the app or make unrelated changes.

Before editing:
1. Read README.md sections 1, 3, 4 and 5.
2. Read PROGRESS.md Status Snapshot and Update Protocol.
3. Read relevant entries in DECISIONS.md.
4. Read every file named in this task.
5. Confirm the actual code matches the task assumptions. If not, stop and
   report the mismatch; do not invent a field, method, file or API.

Architecture rules:
- Preserve local-first, browser-only, offline operation. No server, account,
  cloud, telemetry, network calls or online AI calls from Zedu.
- Use plain JavaScript ES modules and the existing Vite application.
- Pure calculation/transform logic belongs in src/services/.
- Views extend the existing View class and never access IndexedDB directly.
- Persistence goes through methods on src/app.js and the DB layer.
- Keep route-level dynamic imports.
- Every UI string goes in src/i18n/en.js and is displayed through t().
- Use textContent / existing safe element helpers; do not add unsafe HTML.
- Do not add runtime dependencies.
- Preserve existing public exports and signatures unless the task explicitly
  adds a new function. Keep existing tests working.
- Do not change OMR thresholds, roll canonicalisation, sheet geometry or
  scoring except in a task that explicitly names that change.
- Preserve six-digit right-justified rolls, canonicalRoll(), roundMarks(),
  and the existing CSV helper conventions.
- Schema changes are additive and use the migration runner. Never delete or
  recreate a database to make a test pass.
- Never silently decide an ambiguous mark. Persist and audit each human action.
- Use one central export gate; do not add separate eligibility logic in views.
- Do not commit, push or modify GitHub. The teacher runs the checks.
- Return complete contents of every changed file.
- Report exact tests/commands and any browser test still required. Never claim
  an unrun test passed.

If an essential file/API is missing, stop with:
BLOCKED — missing file/API — what was inspected — smallest safe next step.
```

### 1.1 In-app specifications that take precedence

| Concern | Exact reference | Rule |
|---|---|---|
| Ground rules / done | `README.md` §§1, 3, 4, 5 | Binding project conventions |
| Project state | `PROGRESS.md` §§1–3 and Update Protocol | Current status; do not trust stale suite counts |
| Decisions | `DECISIONS.md` | Check before changing behaviour |
| UI strings | `src/i18n/en.js`, `src/utils/i18n.js` | Use `t()` |
| App mutation boundary | `src/app.js` | Views call app methods, not DB |
| Clone DB/migrations | `src/db/evalbee-clone.js`, `src/db/migration-runner.js` | Additive migration only |
| Student records | `src/db/evalbee-records.js` | Separate IndexedDB database |
| Roll format | `src/db/roll.js` | Use `canonicalRoll()` |
| Scoring | `src/services/scoring.js` | `scoreResult()` remains the only scorer |
| Grades | `src/utils/types.js` | Preserve `DEFAULT_GRADE_BANDS` |
| Ranking | `src/services/ranking.js` | Reuse formulas via tested projections |
| OMR confidence | `src/services/mark-confidence.js` | Preserve constants/reasons |
| CSV | `src/utils/helpers.js`, `src/services/answer-key-csv.js` | Preserve BOM/CRLF/quoting/formula protection |
| Reports | `src/services/reports.js` | Preserve public function names and tests |
| Backup | `src/db/backup.js` | New stores must be in backup/restore |
| Test runner | `tests/run-tests.mjs` | New `*-selftest.js` files go directly in `tests/` |
| Commands | `package.json` | Use only scripts actually present |

### 1.2 Repository facts verified for this plan — important corrections

1. `EvalBeeClone` is currently **version 3** in `src/db/evalbee-clone.js`; `EvalBeeRecords` is a separate version-3 database. New history/version stores belong in `EvalBeeClone`. Do not bump the records DB without a separate reason.
2. Existing Clone stores include `settings`, `classes`, `exams`, `keySets`, `results`, `sheetImages`, `reviewCrops`, `examTypes`. `results` has a unique compound index on `[rollNumber, examId]`.
3. `createResult()` compacts `reads`; `getResult()` expands them; `getAllResults()` currently returns compact reads. An adapter must accept both formats or the DB read path must be changed in a separately tested task.
4. `buildResultFromScan()` in `src/services/grade-scan.js` creates `totalScore`, `maxMarks`, `percentage`, `grade`, `rank`, `percentile`, `sectionScores`, `subjectScores`, `questionScores`, `reads`, `reviewItems`, `status`. It currently copies roll into `studentId`.
5. `src/services/ranking.js` expects numeric `total` and returns `totalPercent`, `rank`, `percentile`, `grade`.
6. `src/services/item-analytics.js` expects `outcomes`, `total.score` and key data through `exam.keySet`. That differs from the stored result shape. Do not force ranking and item analytics through one ambiguous projection.
7. `src/services/reports.js` exports `gateResults`, `buildCSV`, `buildExcel`, `buildJSON`, `buildCombinedPDF`, `buildPerStudentPDFs`, `computeAnalyticsSummary`, `annotationQuestions`, `dominantPick`. Preserve these names. Current builders read legacy fields such as `total`, `totalPercent`, `stats`, `outcomes`.
8. `buildPerStudentPDFs()` already creates a ZIP of PDFs and uses `drawAnswerSheetAnnotation()` from `report_charts.js`. That is a generic annotation, not proof of faithful reconstruction of a printed OMR template.
9. `src/routes/index.js` currently registers `/scan/review`, not `/results/review`. `scan-review-view.js` expects navigation state / `setResult()`, changes data in memory, and `_export()` only shows a toast.
10. `src/app.js` has `createResult()`, `saveScanResult()`, `getResult()`, `getAllResults()`, but no general `updateResult()` wrapper. Add persistence through app/DB; never let the view write directly.
11. Current answer-key CSV columns are `set,id,type,answerSheetColumn,answer,negative,testId,negativeValue`. `negative` and `negativeValue` are set-level fields. `scoring.js` supports per-question `question.negative`, but the CSV does not currently round-trip it. Do not overload `negative`.
12. `scoring.js` default negative deduction is `0.25` under D-067; wrong answers score zero when negative marking is off (D-066).
13. `mark-confidence.js` constants: `EMPTY_MAX=.09`, `MARKED_MIN=.14`, `MARGIN_MIN=.05`, `TIER_AUTO=.92`, `TIER_REVIEW=.70`, `AUTO_ACCEPT_FILL_MAX=.052`, `FAINT_GREY_RATIO=.93`, `CCIMBGI_GREY_RATIO=.75`. These are distinct from the scoring reader's `.5` selection threshold.
14. Zedu grade defaults are A+ 90, A 80, B 70, C 60, D 50, E 40, F 0; only F has `pass:false`. Do not substitute another grade scale.
15. `initSettings()` in `evalbee-clone.js` currently defaults `keepScans` to **true**. Preserve existing teacher settings and this default unless a separately approved decision changes it.
16. `package.json` already includes `jspdf` 4.2.1, `exceljs` 4.4.0, `fflate` 0.8.3, and development `canvas` 2.11.2. Do not install replacements.
17. `tests/run-tests.mjs` scans only immediate files in `tests/` for `*-selftest.js`; nested test folders are not automatically discovered.
18. Available package scripts include `lint`, `check`, `test`, `build`, `check-licenses`, `check-sheet-print`, `fixture`, `fixture:full`, `harness`, `corpus-gate`, `verify`. No `typecheck` script was present in the inspected `package.json`.

If the local checkout differs, Task 00 records the difference and this plan is corrected before coding.

---

## 2. PowerShell check script

On first use, enter the actual local project folder. Then replace the `Read-Host` line with that exact path so it is not asked again.

```powershell
$ProjectDir = Read-Host 'Enter the full local path of the zedu repository'
if (-not (Test-Path -LiteralPath $ProjectDir -PathType Container)) { throw "Project folder not found: $ProjectDir" }
Set-Location -LiteralPath $ProjectDir

if (-not (Test-Path '.\node_modules')) {
    if (Test-Path '.\package-lock.json') { npm ci } else { npm install }
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
}

$checks = @(
    @{ Name='lint';  Args=@('run','lint') },
    @{ Name='check'; Args=@('run','check') },
    @{ Name='test';  Args=@('test') },
    @{ Name='build'; Args=@('run','build') }
)
$rows = foreach ($check in $checks) {
    $cmdArgs = $check.Args
    $output = & npm @cmdArgs 2>&1
    $exitCode = $LASTEXITCODE
    $tail = (($output | ForEach-Object { "$_" } | Where-Object { $_.Trim() } | Select-Object -Last 3) -join ' | ')
    [pscustomobject]@{ Step=$check.Name; Exit=$exitCode; Tail=$tail }
}
$rows | Format-Table Step, Exit -AutoSize
$bad = @($rows | Where-Object { $_.Exit -ne 0 })
foreach ($item in $bad) { Write-Host ("FAILED {0}: {1}" -f $item.Step,$item.Tail) -ForegroundColor Red }
Write-Host '--- AI FEEDBACK SUMMARY ---' -ForegroundColor Green
$status = if ($bad.Count -eq 0) { 'OK' } else { 'FAILED' }
$summary = ($rows | ForEach-Object { '{0}={1}' -f $_.Step,$_.Exit }) -join ' '
Write-Host ("status: {0} | {1}" -f $status,$summary) -ForegroundColor Green
```

For sheet-print/geometry changes also run `npm run check-sheet-print`. For recognition changes run the relevant fixture/corpus checks. If a dependency changes, run `npm run check-licenses` (no dependency change is expected here).

`npm test` uses `tests/run-tests.mjs`; each discovered suite must print an assertion count such as `12 assertions passed` or the runner treats it as a failure.

---

## 3. Product goal and vocabulary

Teacher workflow: create exam → upload/enter keys → scan → check flagged answers → correct and audit → lock results → export CSV/Excel/class PDF/student PDFs → backup locally.

### 3.1 Do not confuse these identifiers

| Term | Meaning | Existing/new field |
|---|---|---|
| Exam | Teacher-created examination | `exam.id` |
| TEST ID | Printed identifier for the exam sitting | existing `testId` |
| SET | Printed scrambled paper/key set, commonly 01–99 | existing `keySet.set` / result `setId` |
| Question ID | Existing question/scoring identifier | `question.id` |
| Master question | Optional stable question identity shared across SETs | new `question.master` |
| Key revision | Saved answer-key revision | new `exam.keyVersion` |
| Result version | Immutable locked result snapshot | new `resultVersions.version` |

**SET number is not keyVersion or resultVersion.**

---

## 4. Question metadata tags for answer keys

### 4.1 Purpose

The teacher can supply **0–10 structured tags per question**. Tags support syllabus mapping, question-bank organisation, source traceability and later item analysis. Tags never change OMR recognition, scoring, rank or grade.

### 4.2 Recommended ten tag categories

These are practical fields commonly used in assessment/question-bank workflows; this exact list is a Zedu design choice, not a claim that one global standard mandates it.

| Tag type | Example / meaning |
|---|---|
| `topic` | Main topic, e.g. Microbial growth |
| `subtopic` | Specific concept, e.g. Bacterial growth curve |
| `chapter` | Chapter/unit number or title |
| `syllabus` | Authority/board, curriculum title and year/version |
| `learningOutcome` | Learning outcome/competency statement |
| `bloom` | Revised Bloom level: Remember, Understand, Apply, Analyze, Evaluate, Create |
| `difficulty` | Teacher-estimated Easy, Moderate or Difficult; not observed item difficulty |
| `source` | Structured book title, author, edition and page |
| `pastPaper` | Board, year, session, paper code and question number |
| `competency` | Skill or capability assessed, e.g. data interpretation |

Existing fields `type`, `section`, `subject`, `marks`, `answer`, `negative`, `invalid`, `answerSheetColumn` remain separate; do not duplicate them as tags.

### 4.3 Data shape and validation

```js
{
  id: 12,
  type: 'MCQ_4',
  answerSheetColumn: 12,
  answer: 'B',
  tags: [
    { type: 'topic', value: 'Microbial growth' },
    { type: 'bloom', value: 'apply' },
    { type: 'source', value: {
      book: 'Prescott’s Microbiology',
      author: 'Willey, Sherwood and Woolverton',
      edition: '11th', page: '142'
    }}
  ]
}
```

Rules: tags may be missing/empty; max 10; one entry per type in v1; each type/value required; Bloom and difficulty use the enumerated values above; `source` and `pastPaper` are structured objects with optional subfields; unknown types or malformed JSON cause a readable error, never silent data loss. Do not invent book pages, authors, editions, syllabus years, learning outcomes or board-paper citations. Unverified data stays blank or is labelled for teacher verification.

### 4.4 CSV compatibility

Extend current columns additively with optional:
- `master`
- `alsoAccept` (JSON array of complete alternative answer strings)
- `questionNegative` (per-question deduction; maps to the existing internal `question.negative` property)
- `tags` (JSON array)

Keep `negative` and `negativeValue` as existing set-level values. Old CSVs without new columns must import. Export → import → export must preserve all fields. Use existing `buildCsv`/parser conventions and keep BOM, CRLF and quoting. Do not add a protective apostrophe to both the beginning and end of a value.

### 4.5 AI-generated answer-key prompt

Inspect the current prompt builder in `src/views/exams/exam-key-view.js` before changing it. Ask the external AI tool for the existing required columns plus optional metadata columns. Require it to leave unknown provenance blank and identify uncertain metadata for teacher verification. This is a copy/paste workflow; Zedu must not call an online AI service or transmit exam data.

---

## 5. Existing code to reuse

| Need | Existing code | Rule |
|---|---|---|
| Scoring | `src/services/scoring.js` — `scoreResult()` | One scoring path |
| Scan → result | `src/services/grade-scan.js` — `buildResultFromScan()` | Preserve its stored shape |
| Completeness | `src/services/results.js` — `resultStatus()`, `resultIsComplete()` | One status rule |
| Ranking/grade | `src/services/ranking.js` — `rankDefault()`, `percentile()`, `getGrade()`, `computeBatch()` | Reuse via projection |
| OMR review | `src/services/mark-confidence.js` | Reuse constants/reasons |
| Batch/TEST ID | `src/services/batch-scan.js`, `src/services/key-selection.js` | Reuse |
| Item analysis | `src/services/item-analytics.js` — `computeItemStats()` | Retain point-biserial internally |
| Answer-key CSV | `src/services/answer-key-csv.js` | Extend compatibly |
| Exports/charts | `src/services/reports.js`, `src/services/report_charts.js` | Preserve public names |
| Backup | `src/db/backup.js` | Extend via DB store definitions |
| Roll | `src/db/roll.js` | Use canonical helper |
| Libraries | `package.json` | Use installed jsPDF/ExcelJS/fflate; no replacements |

---

## 6. Data model and storage

### 6.1 EvalBeeClone v4

**[Repo]** EvalBeeClone is v3; EvalBeeRecords is a separate v3 DB. **[Decision]** Bump only EvalBeeClone to v4 for this feature set.

Files: `src/db/evalbee-clone.js`, `src/db/migration-runner.js`, `src/db/backup.js`.

The runner creates stores listed in `STORES` during the upgrade before migration callbacks. Add store definitions, set Clone version to 4 and add migration `to: 4`. Do not perform async work in `onupgradeneeded`. Do not alter old rows unnecessarily.

### 6.2 Stores and fields

Existing stores to extend additively:
- `exams`: `absentStudentIds[]`, `keyVersion` (default 1), `lockedVersion` (null initially), `commentTemplates[]`, optional `topics[]`; preserve `classId` and all legacy fields.
- `keySets`: question fields `master`, `alsoAccept[]`, `tags[]`; preserve the scorer's existing per-question `question.negative` field. In CSV, `questionNegative` maps to/from `question.negative` so it cannot collide with the set-level `negative` column. Preserve `set`, `testId`, set-level `negative`, `negativeValue`, `questions`.
- `results`: `corrections`, `audit[]`, `comment`, `scanQuality`, `stampPos`, `reviewState`, `keyVersionUsed`, `sheetImageId`, `reviewedAt`, `lateSitting`.
- `sheetImages`: original image blob and metadata for retained scans; never store generated PDFs here.
- `reviewCrops`: crops associated with open review items; remove only when safe to do so.
- `settings`: school-wide `commentPhrases`; preserve current `keepScans` value/default.

New `keyHistory` store: key path `id`; index `byExam` on `examId`; optionally `[examId,keyVersion]`; fields `id, examId, keyVersion, savedAt, reasonType, reason, snapshot`. Append-only.

New `resultVersions` store: key path `id`; index `byExam` on `examId`; optionally `[examId,version]`; fields `id, examId, version, lockedAt, keyVersion, note, rows[], analytics, rosterSnapshot`. Immutable after insertion.

Check the actual index declaration syntax in `evalbee-clone.js`; do not guess it.

### 6.3 Status and result fields

Do not create competing definitions of complete:
- `status` remains `complete` / `pending-review` through `resultStatus()`.
- `reviewState` is a separate sheet/identity classification: `accepted`, `needs-review`, `possible-absent`, `unknown-student`, `spoilt`.
- `scanQuality`: `clean`, `skewed`, `torn`, `smudged`, `creased`, `rescan`.
- `lateSitting` is boolean.
- `corrections` sit beside original reads; do not overwrite the scan.
- `audit[]` records field/question, detected value, edited value, timestamp and actor/source.
- spoilt sheets are excluded from ranks/statistics; late sitters are included and marked `L`.

Current `studentId` is set to roll in `buildResultFromScan()`. Verify the actual register student key and lookup API before changing this. Never bulk-rewrite old student IDs without a migration/backfill test.

### 6.4 Roster snapshot

At lock, freeze the class roster, absent students, students with results, missing sheets, spoilt sheets and late sitters. Include an explicit row for every on-roster student, including absent. A later register edit must not change a locked version. Reconcile counts so no student is counted twice.

---

## 7. Authoritative scoring, ranking and OMR rules

### 7.1 Scoring

`scoreResult()` in `scoring.js` remains the only scorer. A pure `applyCorrections(reads, corrections)` may create a new reads array before calling it; it must not mutate stored original reads.
- Correct = question marks.
- Wrong = 0 unless negative marking is enabled.
- D-067 default deduction = 0.25; priority: question override → set `negativeValue` → default.
- Blank = 0.
- Existing `invalid` behaviour is retained: everyone receives the marks; exclude from item analytics.
- `alsoAccept` means complete alternative answer strings. `answer:'A'`, `alsoAccept:['C']` accepts A or C. For multi-select, an entry such as `B;D` is a complete alternative set. Preserve current `A;C` meaning: both A and C are required as the answer set.
- Preserve existing partial-credit behaviour.

### 7.2 Key and result versions

`SET` is printed paper set; `keyVersion` increments when a material answer-key revision is saved; `resultVersions.version` increments only when results are locked. A key change records an immutable `keyHistory` snapshot and reason. Changing a key after lock requires reopen → rescore → lock new version. Version N remains downloadable until N+1 is successfully locked.

Reason types: `dropped-question`, `key-fix`, `also-accepted-answer`, `paper-set-mapping`, `other`. Require a short teacher note too.

### 7.3 Ranking and grades

Use `ranking.js` after projecting records to its expected shape:
- rank by total marks; preserve ties `1,2,2,4`;
- preserve mid-rank percentile `100 × (below + 0.5 × equal) / N`;
- N includes students who sat, including late sitters; excludes absent and spoilt;
- use Zedu grade bands (or exam bands already supported);
- retain calculation precision; round for display;
- before lock label rank/percentile provisional; freeze final values at lock.

### 7.4 OMR parameters — do not change

From `src/services/mark-confidence.js`: `EMPTY_MAX=.09`, `MARKED_MIN=.14`, `MARGIN_MIN=.05`, `TIER_AUTO=.92`, `TIER_REVIEW=.70`, `AUTO_ACCEPT_FILL_MAX=.052`, `FAINT_GREY_RATIO=.93`, `CCIMBGI_GREY_RATIO=.75`.

These are not to be duplicated in the UI. A sheet with quality other than `clean` is never auto-accepted. Bulk accept, if built, is only for eligible faint marks, requires count + confirmation and logs every affected question. Never bulk accept double marks or unreadable rolls.

### 7.5 Analytics flags

Key? only if all are true: one wrong option is chosen by >50% of valid responses; its share exceeds the key's share by >20 percentage points; at least 5 students answered. Hard = <40% correct. Easy = 100% correct. Both Hard and Key? may appear together. Keep existing point-biserial available internally; add top/bottom 27% discrimination without deleting `computeItemStats()`.

Top/bottom groups each contain 27% and at least 2 students. For N<6 show `—` and a footnote; below 30 label “indicative”. Exclude invalid/dropped questions. Teacher-estimated difficulty tags are not observed item difficulty.

---

## 8. Review workflow

### 8.1 Routes and entry points

Current route is `/scan/review`; retain it as a compatibility route. Add `/results/review?examId=...` for queue and `/results/review?examId=...&id=...` for one result after checking router query behaviour.

Entry points: after scan; from each Needs checking Results row; from exam detail review count. Back returns to the same exam Results list and preserves `examId`.

### 8.2 Screen behaviour

Desktop: answers/identity on left; marked sheet on right; current marks, provisional class position, comment and phrase shortcuts.

Phone under 700 px: Answers/Sheet tabs; marks and stamp visible on both; approve/next reachable at 360×640; controls at least 44 px; no hover-only interaction.

Question actions: choose answer(s), blank, view original scanner reading, enter correction, mark checked, undo up to 50 edits before lock.

Sheet actions: reassign to roster student without a result; mark absent; mark spoilt with required note; mark late sitting; request rescan; set SET when unreadable.

Every change must go through an app mutation, persist, preserve original reads, append audit, recalculate marks/class values and refresh annotation. Current `scan-review-view.js` mutates only in memory; `_resolve()` is not a persistence implementation.

### 8.3 Duplicate rolls / unknown students

The results store has a unique `[rollNumber,examId]` index. Never try to store duplicate exact pairs or remove the index. Dialog choices: Replace (confirmation), Keep first, Correct roll, Reassign to a roster student without a result, Hold for checking.

**[Verify]** Test whether provisional roll IDs can coexist with `canonicalRoll()` and the unique index. If not, use a separate held-sheet store/queue or keep the decoded sheet in a pending batch until assigned. Also prevent one real student from silently receiving two active results in one exam.

---

## 9. Marked-sheet drawing and original scans

### 9.1 Feasibility spike first

Inspect `src/services/sheet-renderer.js`, `src/services/adm-renderer.js`, sheet geometry and `drawAnswerSheetAnnotation()` in `report_charts.js`. Test one supported preset and one fixture result: can filled bubbles be placed at the true printed positions? Existing generic annotation is not proof.

Fallback if exact redraw fails: use the existing generic annotated answer summary and label it honestly; do not call it a faithful copy of the original sheet.

### 9.2 Target annotator

Only after the spike succeeds, implement a pure module such as `src/services/sheet-annotator.js`. A proposed interface is:

```js
annotateSheet(ctx, { layout, reads, outcomes, corrections, comment,
  stampPos, showKey, photo }) => ({ stampPos, commentPos, symbolBoxes })
```

Adjust the signature to actual geometry contracts. Draw distinct shapes for correct, wrong, unattempted and double-marked. Use shapes plus colour for monochrome printing. Place symbols in the gutter of the relevant column; stamp/comment avoid bubbles/gutters; store stamp position for deterministic redraw. Flatten marks before JPEG compression. Never modify the original photo.

### 9.3 Retention

`sheetImages` exists. `keepScans` currently defaults true; preserve that setting. Proposed rule: always retain original captures for flagged, edited, spoilt, reassigned or disputed sheets even if routine retention is later disabled. Inspect where the scan image exists, measure size, check storage quota and use existing warnings. If original capture cannot be retained, show that it is unavailable; never label a redraw as the original scan.

---

## 10. Analytics service

Create one pure `src/services/class-analytics.js`; both review screen and locked report use it. Do not create private calculations in a view.

Metrics: mean, median, mode, sample SD, high/low, pass rate using grade-band `pass`; difficulty per master question; top/bottom 27% discrimination; distractor distribution A–J plus blank/double; topic strength; student × master-question response matrix; SET fairness (only if every compared SET has ≥10 students; flag mean deviation >1 pooled SD); KR-20 only at N≥10; data quality (manual corrections, double marks, unresolved reviews, spoilt, late).

Exclude absent/spoilt from score statistics; include late sitters; do not silently treat unresolved reviews as final; exclude invalid questions from item difficulty/discrimination. Live review may show only class mean and Key? warnings but must call the same service.

---

## 11. Export rules

### 11.1 One central gate

All export modes call one gate in `src/services/reports.js` or a pure service it imports. Views must not implement eligibility rules.
- **DRAFT:** current unlocked data; every page says DRAFT; ranks say provisional; open reviews/missing sheets listed; filename ends `_DRAFT`; no result version number.
- **FINAL:** reads only an immutable `resultVersions` snapshot, never live mutable results.
- Block final if no locked version or a used SET has no valid key/mapping.
- Warn on open reviews, missing roster sheets and rescan requests; require explicit acknowledgement and print the acknowledgement on cover.
- Never silently omit unresolved rows.

### 11.2 No-repeats rule

Avoid duplicate information within a document unless needed for navigation. Do not repeat chosen answers if the marked sheet already shows them; put `/ total` in the heading once; do not repeat chart values in prose; do not repeat full keys per student; avoid repeating cover details in footers. Student page 1 ends: “Your marked sheet is on page 2.” Failing grades use red plus `†` for monochrome.

Make the rule testable: PDF drawing layer records text labels per page; self-test checks selected repeated labels. Do not add a PDF text-extraction dependency just for this.

### 11.3 CSV and Excel

Use existing `buildCSV()` and `buildExcel()` public exports. Columns: Roll, Name, SET, Q1…Qn answers in master order, Marks, %, Grade, Rank, Percentile, Status. Numeric roll sort uses canonical helper. Preserve BOM/CRLF/quoting, formula-injection protection and Urdu names. Excel numeric cells remain numeric. Final reads locked snapshot; DRAFT is visibly marked.

### 11.4 Class PDF

Keep `buildCombinedPDF()` compatible; it may delegate to new `src/services/export-class-pdf.js`.
1. Results cover/table, roster counts, SETs, result version and gate acknowledgement.
2. Analytics: summary, one grade chart, response matrix, item analysis, topic and data quality.
3. Marked sheets in numeric roll order.
4. Answer keys per SET: position, answer, master and useful tags.

Failing grade red + `†`; charts use patterns/labels as well as colour. jsPDF 4.2.1 bookmarks/links are **[Verify]**; fallback is a contents page with page numbers.

### 11.5 Student PDF

Keep `buildPerStudentPDFs()` compatible; it may delegate to `src/services/export-student-pdf.js`.
- Page 1: student/exam/SET/result version, marks, %, grade, rank (unless hidden), percentile, comparison chart, topic summary, comment.
- End page 1 with “Your marked sheet is on page 2.”
- Page 2: annotated sheet; key hints allowed with caption.
- Never show top scorer's name. Hide class average/median/top score when N<5. Provide hide-rank option. Preview must use the exact same builder/settings as final export.

Urdu/Arabic shaping in jsPDF built-in fonts is **[Verify]**. First fallback: render name to canvas image. If still poor, use roll-only filename but preserve name in data/CSV. Do not bundle a font without licence review.

### 11.6 ZIP, memory and downloads

Use installed `fflate`. Generate one student PDF at a time; update progress and yield between students. Cancel must stop between students/pages, not just hide the panel. Estimate size before generation; offer 150/120 dpi if supported and batches of 30. Warn on large phone exports. If memory fails: retry at 120 dpi, then smaller batches. Phone limits are [Verify], not universal constants.

Use existing download helper if one exists. Test Chrome/Edge and Firefox where available. Offer native share sheet only if browser supports it; otherwise normal download.

---

# 12. Micro-task implementation sequence

Each task below is a separate OpenCode instruction. The AI must stop after the task and return the report in Section 15.

## Phase A — Baseline and answer-key metadata

### Task 00 — Read-only baseline; no code changes
**Read:** `README.md`, `PROGRESS.md`, `DECISIONS.md`, `package.json`, `src/db/evalbee-clone.js`, `src/db/evalbee-records.js`, `src/routes/index.js`, `src/app.js`, `src/services/grade-scan.js`, `src/services/scoring.js`, `src/services/ranking.js`, `src/services/reports.js`, `src/services/answer-key-csv.js`, `src/views/scan/scan-review-view.js`.
**Do:** report actual DB versions/migrations, test counts from current human output, test discovery rule, review route/load behaviour, key fields/CSV columns, keepScans default and report signatures. List differences from §1.2.
**Pass:** no source changes; concise baseline report; stop.

### Task 01 — Adapter contract test only
**Read:** `grade-scan.js`, `ranking.js`, `item-analytics.js`, `reports.js`, `tests/grade-scan-selftest.js`, `tests/reports-selftest.js`.
Create a fixture from real scan-result fields and test the shape expected by each consumer. Do not create adapter yet.
**Pass:** root-level `tests/result-view-model-selftest.js` proves the mismatch and documents projection needs; old tests pass.

### Task 02 — Result projections
Create `src/services/result-view-model.js` with separate `toRankingRow()`, `toItemAnalyticsRow(result,keySet)`, `toReportRow()` and compact/expanded read normalisation. Do not use one shape for numeric `total` and object `total.score` simultaneously. Do not invent unavailable stats.
**Pass:** tests cover stored, compact-read and expanded-read results; hand-calculated projections match; public APIs unchanged.

### Task 03 — Pure question-tag validator
**Read:** `answer-key-csv.js`, `answer-key-library.js`, `types.js`, `exam-key-view.js`.
Create `src/services/question-tags.js`: 10 types, 0–10 count, unique type, Bloom/difficulty enums, structured source/pastPaper validation, no mutation.
**Pass:** `tests/question-tags-selftest.js` tests valid/empty/10/11/duplicate/unknown/malformed cases. No UI or DB change.

### Task 04 — CSV metadata round trip
Extend `answer-key-csv.js` with optional `master`, `alsoAccept`, `questionNegative`, `tags`. Keep `negative` and `negativeValue` set-level. `alsoAccept` is JSON of complete alternative answer strings. Old CSV remains valid; bad JSON gives row/question error.
**Pass:** old fixtures import; new CSV round-trips; per-question and set negative fields never collide; no scoring change.

### Task 05 — Key editor tags and AI prompt
**Read:** `exam-key-view.js`, `answer-key-library.js`, `answer-key-csv.js`, `i18n/en.js`.
Add a small “Question details” expander, tag editor, structured source/past-paper fields, `0/10` count and validation. Update existing copy/paste AI prompt to request tags and prohibit invented citations. No online AI call.
**Pass:** save/reload/edit/export tagged question; old untagged key works; all strings via `t()`.

### Task 06 — Master mapping validation
**Read:** `key-selection.js`, `answer-key-csv.js`, `answer-key-library.js`, `item-analytics.js`.
Keep `question.id` as scoring/sheet ID; `master` is separate analytics ID. Default missing master to ID only where unambiguous. Validate each SET maps same master collection exactly once; give plain error for duplicate/missing mapping.
**Pass:** tests cover matching SETs, duplicate/missing master and legacy keys; SET is never confused with keyVersion.

## Phase B — Storage and durable operations

### Task 07 — EvalBeeClone v4 migration
**Read:** `evalbee-clone.js`, `migration-runner.js`, `backup.js`, DB migration tests.
Add `keyHistory` and `resultVersions` to Clone `STORES`, `byExam` indexes, DB version 4 and migration `to:4`. Do not change EvalBeeRecords. No async work in upgrade.
**Pass:** v3 fixture upgrades preserving every old row; second open is idempotent; new stores exist; add root-level `tests/evalbee-v4-migration-selftest.js`.

### Task 08 — DB persistence methods
Add DB methods to update a result, add/list key history, add/list result versions and get latest locked version. Preserve compact-read storage and use existing transactions. No view changes.
**Pass:** create/read/update/read; versions never overwrite; key history append-only through public API.

### Task 09 — App controller wrappers
**Read:** `app.js`, DB methods and app tests. Add thin app methods for Task 08; emit events only after successful persistence. Keep injected test-store support. Views never import DB classes.
**Pass:** app tests verify calls/events and no direct view DB writes.

### Task 10 — Atomic answer-key replacement
Current `App.updateAnswerKeysForExam()` deletes old keys then creates new ones. Replace with a single transaction on `keySets`: validate first, delete old exam keys and insert replacements in the same transaction. Do not change key semantics.
**Pass:** injected mid-save failure preserves old keys; success leaves complete replacement only.

### Task 11 — Durable review edit service
**Read:** `scan-review-view.js`, `results.js`, `app.js`, `evalbee-clone.js`.
Add app/DB operations to update result, correct a question, resolve a review item with explicit decision, append audit and recompute status via `resultStatus()`. No UI redesign.
**Pass:** correction survives reload; original reads unchanged; audit present; failed save does not show success.

## Phase C — Roster, scoring and locking

### Task 12 — Link result to roster student
**Read:** `evalbee-records.js`, `app.js`, `roll.js`, `grade-scan.js`, register views.
Verify actual student ID and lookup method first. Match canonical roll only within exam class. Store real student ID; unknown roll gets null ID and `unknown-student`. Preserve roll separately. Do not rewrite legacy results.
**Pass:** correct class match, unknown roll, same roll in other class; old rows unchanged.

### Task 13 — Roster/absence snapshot helper
Create pure helper for roster, pre-marked absent, result matches, missing sheets and lock snapshot. Include present, absent, spoilt, unknown and late states without double count.
**Pass:** hand-checked fixture reconciles all on-roster students exactly.

### Task 14 — Correction-aware scoring
Create pure `applyCorrections(reads,corrections)` and a rescore helper that calls `scoreResult()` once. Never mutate stored original reads.
**Pass:** corrected score hand-checks; original scan recoverable; D-066/D-067 behaviour unchanged.

### Task 15 — Add `alsoAccept` scoring
**Read:** `scoring.js`, CSV service, grade-scan tests. Accept primary or complete alternative answer sets; preserve `A;C` as a required two-letter set and preserve partial credit.
**Pass:** primary/alternative/wrong/multi-select/partial/negative-mark cases all tested.

### Task 16 — Key history and rescore
On material key save: validate mapping; snapshot old key; atomically save new key; increment keyVersion; rescore affected results; set `keyVersionUsed`; record reason type + note. If stores prevent one transaction, use a tested recoverable staged operation; do not claim cross-store atomicity without proof.
**Pass:** failed save preserves old key; success updates marks and history; old history immutable.

### Task 17 — Lock and reopen
Implement app/DB/service operations to lock, reopen, list versions and get latest version. Lock freezes roster, results, analytics and ranks. Reopen requires confirmation; old version stays immutable; next lock creates N+1.
**Pass:** lock v1 → reopen → change → lock v2; v1 unchanged/retrievable.

### Task 18 — Backup/restore locked versions
Extend existing `exportBackup()` / `importBackup()` by virtue of new store definitions. Test legacy backups without new stores, v4 backups with history/results, validation and image blobs where supported.
**Pass:** all versions/history restored; old backup still imports; invalid backup rejected untouched.

## Phase D — Gate, analytics and review UI

### Task 19 — Pure export gate
Create one structured gate returning `blocked[]`, `warnings[]`, acknowledgement text, mode and eligible rows. FINAL requires locked snapshot; DRAFT uses live data and watermark. Missing SET key/mapping blocks; open reviews/missing sheets/rescan warn. Never silently omit rows.
**Pass:** unit tests cover every block/warning and both modes.

### Task 20 — Core analytics
Create `src/services/class-analytics.js`: summary, pass rate via pass flags, Key? rule, difficulty/distractors, 27% discrimination, sample guards and absent/spoilt/invalid exclusions.
**Pass:** fixtures N<6, N<30, ≥6; hard/key-warning cases; no NaN or hidden denominator.

### Task 21 — Extended analytics
Add topic strength, response matrix, SET fairness (≥10 per SET), KR-20 (N≥10), data-quality summary. Store analytics in locked version. Same service used by live review and reports.
**Pass:** thresholds and no-topic cases tested; serialisable analytics.

### Task 22 — Review route and result loading
**Read:** `routes/index.js`, `router.js`, `scan-review-view.js`, Results list, exam detail, scan view.
Add `/results/review` routes; retain `/scan/review` compatibility; load result by ID through `app.getResult()`; preserve examId; add post-scan, Results-row and exam-detail entry points; correct Back.
**Pass:** URL refresh, three entry points, compatibility route and missing ID all safe.

### Task 23 — Review queue view
Rebuild using persistence/analytics services. Add filters, low-confidence-first order, correction controls, original-vs-corrected display, checked flag, approve/previous/next, comment phrases, audit and provisional class strip. Every action calls app method.
**Pass:** reload preserves correction; audit and score update; phone tabs work; no hover requirement.

### Task 24 — Exceptional sheet actions
Implement duplicate-roll resolution, reassignment, unknown student, absent, spoilt (note required), late sitting, SET correction and rescan request. Work one action at a time within this task; split into sub-tasks if the AI cannot safely handle them together.
**Pass:** no index collision; no silent duplicate student; spoilt excluded; late marked L and included; each action audited; held sheets visible.

### Task 25 — Scan quality and safe auto-accept
Inspect actual capture/registration signals first. Add scanQuality; any non-clean sheet enters review. Teacher sets quality manually if no reliable signal exists. Bulk accept only eligible faint marks with confirmation and per-question audit.
**Pass:** clean sheet follows existing path; skew/torn/smudged/creased never auto-accepted; double/unreadable cannot bulk accept.

## Phase E — Marked sheet and exports

### Task 26 — Marked-sheet feasibility spike
Complete §9.1 for one real template and fixture. No full renderer yet. Teacher inspects output. Record decision. If exact reconstruction fails, choose generic annotation fallback.
**Pass:** evidence and documented path; stop.

### Task 27 — Deterministic annotation
Only if Task 26 supports it. Implement `sheet-annotator.js` or approved existing-module extension. Add visual golden test using installed development `canvas` if it works locally; otherwise geometry assertions and report visual test blocked.
**Pass:** deterministic drawing; numeric placement tests; no overlap; teacher inspects image.

### Task 28 — Retain evidence scans
Inspect scanner path and keepScans setting. Save original image for flagged/edited/spoilt/reassigned/disputed sheets; measure size and respect storage warning. Do not overwrite original with annotation.
**Pass:** correct identity and metadata; backup/restore tested where blobs supported; existing keepScans preference preserved.

### Task 29 — CSV and Excel
Use adapter and central gate; preserve `buildCSV()` and `buildExcel()`. FINAL reads locked snapshot; DRAFT visibly marked. Numeric rolls, master order, formula safety, Urdu names and numeric Excel cells tested.
**Pass:** export opens correctly; old tests pass.

### Task 30 — Class PDF
Add `src/services/export-class-pdf.js`; preserve `buildCombinedPDF()` compatibility. Build in sub-steps if needed: (a) cover/table, (b) charts/analytics, (c) marked sheets, (d) answer keys/tags. Bookmarks are [Verify]; fallback contents page. Test no-repeat labels and † failing-grade marker.
**Pass:** cover reconciles roster; FINAL uses locked snapshot only; teacher inspects PDF.

### Task 31 — Student PDF and preview
Add `src/services/export-student-pdf.js`; preserve `buildPerStudentPDFs()`. Two pages: result summary then marked sheet; page 1 signpost. Add hide-rank, N<5 privacy, comment, key hints and preview using same builder/settings.
**Pass:** preview equals export; hidden rank absent; top scorer name never shown; non-Latin fallback tested.

### Task 32 — ZIP progress and cancellation
Use fflate. Generate one PDF at a time; update progress; yield between students; cancellation checked between students/pages; skip absent; handle unresolved reviews explicitly; support 30-student batches and cleanup temporary URLs/blobs.
**Pass:** cancellation really stops work; ZIP contents and counts verified.

### Task 33 — Results export panel
Add panel component consistent with existing View architecture. Choices: Excel, Class PDF, Student PDFs ZIP, CSV, DRAFT when unlocked. Include gate, acknowledgement, estimate, DPI/batch choice, progress, cancel and student preview. Remove Results view's duplicate CSV only after shared exporter is working and tested.
**Pass:** one export entry point; no duplicate gate; no false success message.

## Phase F — Hardening

### Task 34 — Phone/accessibility/wording
Review views and `app.css`; labels, focus outline, keyboard, 44px targets, 360×640 layout, no hover-only controls. Plain teacher wording; explain or avoid internal terms.
**Pass:** laptop and phone review/export usable.

### Task 35 — Performance and output regression
Test fixture sizes 5, 30, 60, 100. Measure generation time, file size, UI responsiveness, cancellation and memory behaviour. Do not promise 100-sheet phone support without a real device test.
**Pass:** 60-sheet laptop does not freeze; 120 dpi/30-sheet fallbacks work; PDF inspected; no-repeat test passes.

### Task 36 — Offline end-to-end acceptance
With network disabled after app load: create exam → import tagged key → reload tags → print/scan physical sheet → review/correct → lock v1 → export all formats → reopen/change/lock v2 → verify v1 unchanged → backup/restore → verify history and versions.
**Pass:** four standard commands green; sheet/corpus checks green when relevant; real physical print/photo/scan tested; second teacher completes workflow without developer assistance.

---

## 13. Decisions and defaults

| Item | Version 1 default | Constraint |
|---|---|---|
| Question tags | 0–10 from §4.2 | Optional, structured |
| AI metadata | Only source-supported; otherwise blank/verify | No fabricated citations |
| Urdu names in PDF | Yes; canvas image first | Font shaping must be tested |
| Full RTL PDF layout | Out of scope | Separate project |
| Multiple class sections in one exam | Out of scope; one exam per section; reuse key | Avoid multi-roster redesign |
| Late sitters | Included in class rank; marked `L` | Explicit make-up policy |
| Draft export | Allowed before lock; every page watermarked | Never looks final |
| Locked versions | Remain downloadable after reopen | Immutable |
| Original scans | Retain flagged/edited/spoilt/reassigned evidence | Storage warning |
| keepScans default | Preserve current `true` and teacher setting | No silent change |
| Multiple teachers | Single-teacher workflow v1 | Do not invent security model |
| Post-lock correction | Reopen whole exam; old version frozen | No separate correction store v1 |
| RTL report layout | Out of scope; Urdu names as images | Separate verification |

Before adding a decision: inspect end of `DECISIONS.md` and `PROGRESS.md` (which references D-068); use the next genuinely unused ID. Do not assume D-068 is free. Record context, decision, consequences and tests.

## 14. Risks and fallbacks

| Risk | Verify in | Fallback |
|---|---|---|
| Exact sheet redraw | Task 26 | Generic annotated answer summary, labelled honestly |
| jsPDF bookmarks/links | Task 30 | Contents page with page numbers |
| Urdu/Arabic shaping | Task 31 | Canvas-rendered name; roll-only filename if needed |
| Phone memory | Task 35 | 120 dpi, then 30-student batches |
| Provisional roll uniqueness | Task 24 | Separate held-sheet store/queue; keep unique index |
| Crease/skew detection | Task 25 | Teacher selects quality manually |
| Canvas golden test | Task 27 | Geometry tests; report visual test blocked |
| Image storage | Task 28 | Retain only evidence sheets; warn; never call redraw original |
| PDF no-repeat audit | Task 30 | Record drawn labels per page and test counts; no PDF parser dependency |

## 15. Required end-of-task report

```text
TASK: [number and title]
STATUS: FIXED AND VERIFIED | ALREADY FIXED | NOT REPRODUCED | BLOCKED | FIXED, RUNTIME CHECK PENDING

FILES READ:
- ...
FILES CHANGED:
- ...
WHAT CHANGED:
- ...
TESTS ADDED/UPDATED:
- ...
COMMANDS RUN BY AI:
- ...
HUMAN CHECK REQUIRED:
- ...
RISKS / UNRESOLVED:
- ...
NEXT TASK:
- [number and title only; do not start it]
```

Do not report `FIXED AND VERIFIED` until the teacher returns a green `AI FEEDBACK SUMMARY` and the task's browser click test passes.

## 16. Start here

Start with **Task 00 only**. Do not start with migration, the new review screen or PDF work. The first session is read-only. Then proceed in order:

`00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17 → 18 → 19 → 20 → 21 → 22 → 23 → 24 → 25 → 26 → 27 → 28 → 29 → 30 → 31 → 32 → 33 → 34 → 35 → 36`

If a task is already implemented, prove it with a focused test/source reference and report `ALREADY FIXED`; do not skip it based on an assumption.
