# Night 01 Implementation Log

1. Created programme workspace with baseline, audit, test-results, integration-readiness, release-assessment, evidence and logs.
2. Inventoried repository, routes, databases, test tooling and OMR dependencies.
3. Recorded baseline: 95 self-test suites pass, check pass, lint pass, build pass, browser verify pass.
4. Verified P0.21 integrity manifest and reconciled its decision and hashes.
5. Audited result-schema flow; found the offline card adapter ignored persisted `outcome` question rows.
6. Repaired `toCardResult` to normalize outcome rows and preserve existing stats.
7. Audited backup/restore; found restore merged rows into existing stores instead of replacing.
8. Added replace semantics to `Database.restore`; import and rollback now replace safely.
9. Added route title metadata for `/register/class`.
10. Replaced several user-facing internal terms in `src/i18n/en.js`.
11. Added `tests/p0-night01-repairs-selftest.js` with 8 assertions.
12. Ran full tests: 96 suites pass.
13. Ran responsive audit: 72 route/viewport combinations, zero horizontal overflow.
14. Ran build/browser verification after repairs: all render and interaction checks pass.
15. Wrote audit and release evidence; did not modify production OMR or P0.21 evidence.
