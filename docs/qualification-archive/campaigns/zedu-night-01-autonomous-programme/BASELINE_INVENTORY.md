# Zedu Night 01 Baseline Inventory

## Repository

- Root: `D:\REA cloned apps\evalBee v2`
- Branch: `main`
- HEAD: `77964db docs: record autonomous OMR reliability research`
- Package: `evalbee-clone` 0.0.0
- Application: local-first browser SPA; Vite, vanilla modules, IndexedDB, service worker.

## Entry points

- `index.html`
- `src/main.js`
- `src/app.js`
- `src/routes/index.js`
- `src/utils/router.js`

## Route registry

20 routes: home, exams list/create/edit/detail/key/import/review/generate, sheets, scan, scan/bulk, scan/review, scan/diagnostics, quick-scan, results list/detail/analysis, settings, teacher profile, register dashboard/classes/class/import/register/profile/subjects.

## Databases

### EvalBeeClone, version 5

Stores: settings, classes, exams, keySets, results, sheetImages, reviewCrops, examTypes, questions, generations, generatedArtifacts.

Migrations: initial, exam-metadata-m01, exam-question-bank, exam-generations.

### EvalBeeRecords, version 6

Stores: teacher, sessions, subjects, templates, classes, students, enrolments, links, institutions, teachingAssignments, users, institutionMemberships, syllabi, syllabusVersions.

Migrations: initial, add-templates-store, add-teacher-academic-stores, multi-user-institution-schema, syllabus-management, student-optional-fields.

## Test and build tooling

- `node tests/run-tests.mjs` (self-test suites)
- Vitest configuration is present.
- Playwright is installed and used by existing UI verification scripts.
- `npm run check` validates imports, missing imports, and dependency declarations.
- ESLint runs over `src`.
- `npm run verify` builds and runs browser route/interaction checks.

## OMR path

Production OMR remains the EVB/ADM production reader path under `src/services/` (`omr-reader`, `adm-reader`, `homography`, `registration`, `mark-confidence` and `thresholding`). Experimental ADM-X50-v3, P0.21 E2 and P0.21 safeguards are outside production and are not wired into production scanning.

## Pre-existing state

The working tree already contained untracked audit/evidence documents before this programme. They are recorded in `PRE_EXISTING_CHANGES.md` and were not deleted.
