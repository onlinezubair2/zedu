# P0.17 Next Decision

## Decision
**SPECIFICATION DEFECTS FOUND — REVISION REQUIRED.**

The independent verifier confirmed the expected coordinate math, counts and artifacts, but found a critical nominal collision: bottom-left marker ID 3 overlaps identity column 0 at digits 8, 9 and 0. A 1 mm answer-bubble edge gap and undefined marker/QR quiet zones/tolerances are also unresolved.

## Required revision (proposed, not applied)
1. Move identity-grid origin from x=28 mm to **x=40 mm** (preferred), or move the grid up to y=218 mm with a fresh clearance check.
2. Define bubble position tolerance and verify worst-case ±0.5 mm spacing.
3. Define marker black size vs quiet/reserved zone.
4. Define QR version, error correction, quiet zone and module size.
5. Add printed identity-field labels/group separators.
6. Clarify leading-zero, empty and multiple-mark identity semantics.
7. Re-run P0.17 after P0.16 revision.

No P0.16 file was modified. No production, E2/C4, adapter, threshold, candidate-promotion or Git changes were made.

## Readiness
Independent implementation prototype: **NOT READY** until the specification revision and re-verification pass.
