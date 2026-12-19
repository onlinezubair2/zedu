# ZEDU-NIGHT-02 Starting State

## Repository

- Local root: `D:\REA cloned apps\evalBee v2`
- Branch: `main`
- Local HEAD: `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`
- GitHub `origin/main`: `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`
- Parent: `77964dbf8a601b28725116894ccbdacf27a507d1`
- Local source matches committed Night 01 HEAD at start.

## Pre-existing untracked files

Untracked historical evidence documents and `Worked exam files/` were present before Night 02 and were left untouched. They are not part of the Night 02 source change.

## Night 01 hash verification

The Night 01 integrity manifest was checked against the committed source. Five of six source hashes match exactly. `src/i18n/en.js` differs only because Git's stored line endings are LF while the manifest was computed from the CRLF worktree; the worktree content hash matches the manifest. No Night 01 source content mismatch was found.

## Night 02 uncommitted changes introduced after this starting point

- `src/db/backup.js` — envelope validation, legacy-aware restore behavior, rollback-error surfacing.
- `src/db/migration-runner.js` — `preserveMissing` restore option.
- `tests/backup-import-reject-selftest.js` — versioned fixture metadata.
- `tests/p0-night01-repairs-selftest.js` — versioned fixture metadata.
- `tests/p0-night02-backup-qualification-selftest.js` — legacy/current/envelope/two-database qualification.

No commit, push, branch change, live IndexedDB access, user-data deletion, OMR threshold change, or experimental promotion was performed.