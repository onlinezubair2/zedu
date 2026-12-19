# Baseline Test Results

Recorded before code edits.

| Check | Command | Result |
|---|---|---|
| Self-test suites | `npm test` | PASS, 95 suites, 0 failed |
| Import/dependency check | `npm run check` | PASS: 133 modules, 7 bare imports, 7 runtime deps |
| Lint | `npm run lint` | PASS, no findings |
| Production build | `npm run build` | PASS; Vite 525 modules, service worker cached 66 files |
| Browser route/interaction verification | `npm run verify` | PASS: 13 routes render with 0 console/page/network errors; create-exam, theme persistence and sheets flow PASS |

## Build warning

Vite reports chunks over 500 kB, including ExcelJS (~938 kB), jsPDF (~383 kB), PDF worker (~1.38 MB), demo seed (~332 kB), pdf (~334 kB). This is a performance/bundle-risk observation, not a build failure.

## Browser matrix in baseline verification

- Chromium headless via Playwright
- Routes: `/`, `/register`, `/register/classes`, `/register/subjects`, `/exams`, `/exams/create`, `/scan`, `/scan/bulk`, `/scan/review`, `/quick-scan`, `/results`, `/settings`, `/teacher/profile`
- Interaction: exam creation, dark theme apply/persist, sheets real flow.

## Skipped/failed

None in the baseline commands. No tests were skipped or modified.
