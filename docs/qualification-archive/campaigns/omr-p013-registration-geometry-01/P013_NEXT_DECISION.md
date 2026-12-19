# P0.13 Next Decision

## Decision
**ADAPTER BLOCKED.**

Registration has useful but incomplete coverage; authoritative ADM geometry is absent; browser reliability is only partially measured. The end-to-end chain was not run because geometry authority is missing.

## Required next action
1. Recover or author an independent ADM coordinate authority.
2. Complete registration tests for perspective, wrong marker IDs, orientation ambiguity and degenerate cases.
3. Complete browser performance/memory/low-contrast/corrupt/mobile tests.
4. Re-run the isolated end-to-end simulation only after those pass.

No production, E2/C4, threshold, candidate-promotion or Git changes were made.
