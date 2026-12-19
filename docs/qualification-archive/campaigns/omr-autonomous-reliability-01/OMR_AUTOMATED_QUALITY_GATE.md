# OMR Automated Quality Gate

Executable: `quality-gates/tests/check-programme-evidence.mjs`  
Latest result: `quality-gates/tests/quality-gate-result.json` — **PASS**.

Checks:
- Forensic ledger row count = 4,816.
- Ledger SHA-256 matches the locked baseline.
- Campaign checkpoint SHA-256 matches the locked baseline.
- Source-level partition separation: no source appears in two partitions.
- Main factory image count = 48.
- Candidate C4 selection is frozen.

The production `npm test` baseline also passed: **95 suites** on 16/12/26. That is regression health, not physical validation.

## Gaps
- No physical corpus gate.
- No locked independent geometry oracle.
- No continuous integration job for this external research workspace.
- The historical campaign did not persist stress per-bubble records; this gate reconstructs them from preserved fixtures.
