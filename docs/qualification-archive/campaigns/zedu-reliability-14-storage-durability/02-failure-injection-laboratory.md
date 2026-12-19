# 02 — Failure-Injection Laboratory

- Isolated Chromium persistent profile under `test-results/profile-storage`.
- Fresh origin `http://localhost:5197`; no live profile or real data.
- Deterministic fixture IDs (`c1/c2`, `s1-s3`, `exam14`, `r14a-r14c`).
- Seed includes classes, students, enrolments, complete/pending/locked results, review history, image blob and multilingual names.
- Fixture is additive over the app's seeded demo institution; expected counts are captured from the actual backup, not assumed.
- Harness: `tests/storage-lab.mjs`.
- Raw result: `test-results/storage-lab.json`.

## Injections

- Malformed backup row key.
- Injected second-database restore failure with rollback.
- Injected link write failure then retry reconcile.
- Tab close immediately after starting a result write.
- Browser context close/relaunch.
- Storage estimate observation.

## Cleanup

The profile is deleted after the run. The lab does not touch the user's live profile. No destructive fixture cleanup is run against any user database.
