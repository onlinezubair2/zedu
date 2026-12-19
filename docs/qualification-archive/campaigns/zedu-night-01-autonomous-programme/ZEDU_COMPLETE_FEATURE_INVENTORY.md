# Zedu Complete Feature Inventory

Status is evidence-based. "Tested" means an existing self-test and/or the browser verification exercised the module; it does not imply physical OMR qualification.

| Feature | Entry route | Service | Data store | Tests | Status | Defect |
|---|---|---|---|---|---|---|
| Home workspace | `/` | app/router | settings | views, verify-app | Working and tested | None found |
| Register dashboard | `/register` | records services | EvalBeeRecords | register, demo seed, verify-app | Working and tested | None found |
| Classes list/create | `/register/classes` | records | classes | register, views | Working and tested | None found |
| Class detail | `/register/class?classId=` | records | classes, students | exam-form/class-picker, views | Working but insufficiently tested | Dynamic class route had no route title; repaired |
| Student register/grid | `/register/register?classId=` | records | students, enrolments | register, import-students | Working and tested | None found |
| Student profile | `/register/profile?roll=` | records | students, enrolments | register | Working but insufficiently tested | None found |
| Bulk student import | `/register/import?classId=` | import-students | students | import-students | Working and tested | None found |
| Subjects | `/register/subjects` | records | subjects | views | Working and tested | None found |
| Teacher profile | `/teacher/profile` | records/authorization | teacher, users | teacher-academic-db | Working and tested | None found |
| Exams list | `/exams` | app/store | exams | views, verify-app | Working and tested | None found |
| Exam create/edit | `/exams/create`, `/exams/edit` | app/exam-metadata | exams | exam-form, exam-metadata | Working and tested | None found |
| Exam detail | `/exams/detail?examId=` | app/store | exams, keySets, results | exam-detail-backlink, verify-app | Working and tested | None found |
| Answer key editor/import | `/exams/key`, `/exams/import` | answer-key-* | keySets, questions | answer-key suites | Working and tested | None found |
| Question review | `/exams/review` | question-review | questions | question-review | Working and tested | None found |
| Exam generation | `/exams/generate` | exam-generation | generations, generatedArtifacts | generation suites | Working and tested | None found |
| Sheet catalogue | `/sheets` | sheet-templates, sheet-pdf | templates | sheet suites | Working and tested | None found |
| Scan landing | `/scan` | scan decoder, omr-reader | sheetImages, results | scan suites | Working but insufficiently tested | No physical camera validation |
| Bulk intake | `/scan/bulk` | bulk-intake, pdf-intake | sheetImages | bulk suites | Working and tested | None found |
| Review queue | `/scan/review` | results/review services | results, reviewCrops | scan-review, review-export | Working but insufficiently tested | No physical review-image evidence |
| Quick scan | `/quick-scan` | quick-scan-* | keySets, results | quick-scan suites | Working and tested | None found |
| Results list | `/results` | results, ranking | results | views, verify-app | Working and tested | None found |
| Result detail | `/results/detail?resultId=` | report-model, reports | results, sheetImages | report-export | Working but insufficiently tested | Result card stats adapter repaired |
| Analysis | `/results/analysis?examId=` | item-analytics | results | analysis-view | Working and tested | None found |
| Reports/PDF/Excel/CSV/JSON | `/results` actions | reports, report_charts | results | report-export | Working and tested | Large export libraries increase bundle |
| Offline HTML result card | result share | delivery-html | results | delivery suites | Working and tested | Outcome-row stats repaired |
| Backup export/import | settings | backup, migration-runner | both DBs | backup suites | Working but insufficiently tested | Restore now replaces stale stores |
| Settings/theme | `/settings` | app/store | settings | p4-3-settings, verify-app | Working and tested | None found |
| Service worker | app boot | build-sw | Cache API | build/verify | Working but insufficiently tested | No full offline matrix |
| Experimental ADM-X50-v3 | none | P0.21 only | none | P0.21 synthetic | Isolated experimental | Not production-integrated; no physical validation |
