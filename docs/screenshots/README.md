# Screens

Actual PNG screenshots were not captured in this environment — the Playwright
smoke runner (`tests/verify-app.mjs`) timed out on the 6th route, so no browser
capture is available. The table below lists every main screen (mirrors
`src/routes/index.js`) to capture once a dev server is running.

To capture, start `npm run dev` and open each route at http://localhost:5173/.
Save any screenshots as `docs/screenshots/<name>.png`.

## Main screens (capture order)

| Screen | Route | Component | Notes for capture |
| --- | --- | --- | --- |
| Home / dashboard | `/` | home-view.js | Landing page; shows the two databases are ready |
| Classes | `/register/classes` | classes-view.js | Register shell — list of classes |
| Subjects | `/register/subjects` | subjects-view.js | Subject catalogue |
| Exams list | `/exams` | exams-list-view.js | Exam registry |
| Create exam | `/exams/create` | exam-form-view.js | Exam form + answer-key input |
| Exam key | `/exams/key` | exam-key-view.js | Answer-key view |
| Sheets | `/sheets` | sheets-view.js | OMR sheet presets / templates (ADM S50/S100/S150/S200) |
| Scan | `/scan` | scan-view.js | OMR scan + recognition (ArUco, capture gates) |
| Scan review | `/scan/review` | scan-review-view.js | Review queue (ambiguous reads) |
| Quick scan | `/quick-scan` | quick-scan-view.js | Fast single-sheet scan |
| Results list | `/results` | results-list-view.js | Scores + rankings (large bundle ~942 kB) |
| Result detail | `/results/detail` | result-detail-view.js | Per-student detail |
| Settings | `/settings` | settings-view.js | Local settings incl. opt-in SMTP hook (P4.3) |
| Teacher profile | `/teacher/profile` | teacher-profile-view.js | Teacher profile + academic context |

### Register (identified by query params `classId` / `roll`)
| Screen | Route | Component |
| --- | --- | --- |
| Dashboard | `/register` | dashboard-view.js |
| Class detail | `/register/class?classId=` | class-detail-view.js |
| Register grid | `/register/register?classId=` | register-view.js |
| Student profile | `/register/profile?classId=&roll=` | profile-view.js |
