# Night 01 Changed Files

Production source files changed:

| File | Change | Reason | Test |
|---|---|---|---|
| `src/services/delivery-html.js` | `toCardResult` reads `outcome` as well as `state`; aggregates partial/numeric/unattempted | Persisted result rows were producing zero breakdown stats in the offline card | `tests/p0-night01-repairs-selftest.js`; delivery suites |
| `src/db/migration-runner.js` | Added `restore(tables, {replace})`; clears a store when replacing | Restore previously merged with stale records | `tests/p0-night01-repairs-selftest.js`; backup suites |
| `src/db/backup.js` | Import and rollback use `replace:true` | Correct backup semantics and clean rollback | backup suites + regression |
| `src/i18n/en.js` | Replaced several user-facing “OMR”/“key set” strings with “answer sheet”/“answer key” | Reduce internal terminology in ordinary screens | full test suite; verify |
| `src/routes/index.js` | Added title metadata for `/register/class` | Route metadata consistency | route/render verification |
| `tests/p0-night01-repairs-selftest.js` | New regression suite | Prove both repairs | `npm test` |

No production OMR threshold, recognition policy, sheet geometry, backup file deletion, database version, or Git state was changed.

Programme-only material is under the programme workspace and does not affect the production app.
