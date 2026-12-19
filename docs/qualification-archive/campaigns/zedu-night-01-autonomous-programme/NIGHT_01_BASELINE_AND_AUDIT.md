# Night 01 Baseline and Audit

## Baseline

- Repo `D:\REA cloned apps\evalBee v2`, branch `main`, HEAD `77964db`.
- 95 self-test suites pass; check/lint/build/browser verify pass.
- Pre-existing untracked audit/evidence files preserved.
- See `baseline/` for inventory, test results, file manifest, and pre-existing changes.

## Audit scope

- 133 source modules and 20 routes inspected.
- Both IndexedDB databases, stores, migrations, relationships and backup path inspected.
- All major feature areas classified in `audit/ZEDU_COMPLETE_FEATURE_INVENTORY.md`.
- Defects tracked in `audit/ZEDU_DEFECT_REGISTER.csv`.

## Findings

1. Result-card stats bug: persisted `outcome` rows were ignored; repaired.
2. Backup restore merge bug: stale rows survived restore; repaired with replace semantics and regression test.
3. `/register/class` lacked route title metadata; repaired.
4. User-facing copy exposed several internal OMR/key-set terms; cleaned up.
5. Bundle size and populated-state validation gaps remain as documented risks.
6. Experimental ADM-X50-v3 remains isolated; no production OMR changes.

## Verification

Final tests: 96 suites pass; check/lint/build/browser verify pass; 72 responsive checks no overflow.
