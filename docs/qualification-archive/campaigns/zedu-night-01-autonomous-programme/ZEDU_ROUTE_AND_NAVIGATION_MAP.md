# Zedu Route and Navigation Map

Router: history-based exact-path matching in `src/utils/router.js`; query parameters carry record ids. Top navigation is built in `src/main.js`.

## Top navigation

`/` Home, `/register` Dashboard, `/exams` Exams, `/sheets` Sheets, `/scan` Scan, `/results` Results, `/teacher/profile` Teacher Profile, `/settings` Settings.

## Registered routes

| Route | View | Required context |
|---|---|---|
| `/` | home | none |
| `/exams` | exams list | none |
| `/exams/create` | exam form | none |
| `/exams/edit` | exam form | `examId` |
| `/exams/detail` | exam detail | `examId` |
| `/exams/key` | exam key view | `examId` |
| `/exams/import` | question import | `examId` |
| `/exams/review` | question review | `examId` |
| `/exams/generate` | exam generation | `examId` |
| `/sheets` | sheet catalogue/generator | optional `examId` |
| `/scan` | scan landing | optional `examId` |
| `/scan/bulk` | bulk intake | optional `examId` |
| `/scan/review` | review queue | optional `resultId` |
| `/scan/diagnostics` | diagnostics | optional context |
| `/quick-scan` | quick scan | none |
| `/results` | results list | optional `examId` |
| `/results/detail` | result detail | `resultId` |
| `/results/analysis` | analysis | `examId` |
| `/settings` | settings | none |
| `/teacher/profile` | teacher profile | none |
| `/register` | dashboard | none |
| `/register/classes` | classes | none |
| `/register/class` | class detail | `classId` |
| `/register/import` | student import | `classId` |
| `/register/register` | register grid | `classId` |
| `/register/profile` | student profile | `roll` |
| `/register/subjects` | subjects | none |

## Repairs

- Added route title metadata for `/register/class`.
- Browser verification confirms all top-level routes render without page, console, or network errors.

## Risks

- Exact-path matching means new nested screens must be registered deliberately.
- Query context is not strongly typed; missing ids are handled by view-level redirects/empty states.
