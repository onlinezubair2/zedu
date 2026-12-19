# Night 03 Baseline and Evidence Reconciliation

## Starting state

- Local branch `main`, HEAD `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`.
- Remote `origin/main` at the same commit.
- Night 02 source/test changes were present locally before Night 03.
- Pre-existing untracked evidence files preserved.
- Browser: Chromium via Playwright 1.65.
- Base workflow viewport: 1366x900; mobile: 360x640, 375x667, 390x844.
- Dataset: 2 classes, 20 students, 1 exam, 10 seeded result records, 20 questions.

## Night 02 reconciliation

- Night 02 integrity manifest verified.
- Reported 97 suites matched the current inventory before Night 03 changes.
- Current full suite after Night 03: **98 suites, 0 failed**.

## Night 03 source changes

- `src/views/register/import-view.js` — fixed `_knownClassIds` name collision that made all student imports fail with `this._knownClassIds is not a function`.
- `src/views/scan/scan-review-view.js` — `/scan/review?resultId=` now loads the persisted result.
- `src/db/evalbee-clone.js` — added `lockExam`.
- `src/app.js` — added lock guard around result updates and exam edits.
- `src/views/exams/exam-detail-view.js` — lock action and locked notice.
- `src/i18n/en.js` — lock/review strings.

No commit, push, branch change, live IndexedDB access, OMR threshold change, or experimental promotion was performed.