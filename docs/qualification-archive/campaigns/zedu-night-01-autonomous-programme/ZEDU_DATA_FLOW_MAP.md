# Zedu Data Flow Map

## Application flow

1. `src/main.js` builds the SPA shell and top navigation.
2. `createApp()` opens `EvalBeeClone` and `EvalBeeRecords`, seeds defaults, and injects database accessors into views.
3. Views call app methods; views do not write directly to IndexedDB.
4. Pure services perform scoring, ranking, validation, report modelling, and export formatting.
5. Persisted records are stored in two IndexedDB databases.

## EvalBeeClone

- `settings` — application settings blob.
- `exams` — exam metadata and snapshots.
- `keySets` — answer keys and question definitions.
- `results` — graded results, review items, scores, rankings, audit metadata.
- `sheetImages` — scan images.
- `reviewCrops` — review crop evidence.
- `examTypes`, `questions`, `generations`, `generatedArtifacts` — additive feature stores.

## EvalBeeRecords

- `teacher`, `users`, `institutions`, `institutionMemberships` — identity/authorization context.
- `classes`, `students`, `enrolments` — register and candidate population.
- `subjects`, `syllabi`, `syllabusVersions` — academic structure.
- `teachingAssignments` — teacher/institution/course scope.
- `templates` — frozen sheet geometry definitions.
- `sessions`, `links` — legacy/support stores.

## Result path

`scan.reads` → `scoreResult` → `buildResultFromScan` (`totalScore`, `maxMarks`, `percentage`, `questionScores`) → `EvalBeeClone.results` → result views/reports.

Two result shapes exist historically:

- stored/scan: `totalScore`, `percentage`, `questionScores`
- report/card: `total`, `totalPercent`, `stats`

`report-model.js`, `reports.js`, and `delivery-html.toCardResult` normalize these at the reporting boundary. The card adapter was repaired to read `outcome` rows as well as legacy `state` rows.

## Backup path

`exportBackup()` dumps both databases → JSON. `importBackup()` validates tables, duplicate keys, and references, then restores into each database with a pre-restore snapshot for rollback. Restore now replaces a store’s contents rather than merging with stale rows.

## OMR path

Production scan uses the existing production reader path. Experimental ADM-X50-v3 / P0.21 modules are isolated and are not referenced by production scan routes.
