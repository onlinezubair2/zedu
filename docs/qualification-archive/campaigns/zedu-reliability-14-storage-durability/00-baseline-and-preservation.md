# 00 — Baseline and Preservation

- Repository: `D:\REA cloned apps\evalBee v2`
- Branch: `main`
- HEAD: `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`
- Working tree: pre-existing 47-line status plus the narrow Night 14 repair and campaign files; no Git operation performed.
- Existing suite: **104 suites, 5,193 assertions**, 0 failures before the repair (Night 13 evidence).
- Check/lint/build/verify baseline: pass.
- Database schema: `EvalBeeClone` v5 and `EvalBeeRecords` v6 (per current store definitions).
- Campaign workspace: `D:\REA cloned apps\spikes\zedu-reliability-14-storage-durability`

## Protected evidence

- Night 13: 45 artifacts, **0 mismatches**.
- Arabic extraction follow-up: 52 artifacts, **0 mismatches**.
- Neither workspace was written. Night 08 remains historically unrecoverable.

## Relevant modules

`src/db/evalbee-clone.js`, `evalbee-records.js`, `migration-runner.js`, `idb.js`, `backup.js`, `src/app.js`, `src/services/result-attachments.js`.

## Existing tests

Backup validation/import-reject; Night 02 backup qualification; Night 05 DB failure; migration/student schema; IDB; sheet-image DB; storage-lab is new in this campaign.

## Baseline note

One production defect was found and narrowly repaired (locked-result reconcile). The pre-repair `app.js` baseline hash cannot be re-derived without Git access; the exact one-line change is recorded in `11-production-change-register.md`.
