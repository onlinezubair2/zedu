# ZEDU-OMR-CRP-01 — Phase 5.2 Candidate Reproducibility Register

**No duration metric is recorded.**

## 1. Identities

| Item | Value |
|---|---|
| Candidate | `localbg-t128` |
| Candidate source | `harness/candidate-runner.mjs` |
| Candidate source SHA-256 | `DC3F226E0EE7C49889174D778B2D99A7D983788FA0A1A7B877625A6A9FDCA3FE` |
| Candidate manifest SHA-256 | `0794229068C7BF1208E7D2E375987BA1CABDBA7687DD19009C47541ECEEFC45B` |
| Production reference | `e586b7d6d2ecee6b8442969e3d53fab9b21212f` |
| Production source | read-only; hashes unchanged |
| Evidence class | `synthetic_diagnostic` |

## 2. Candidate configuration
- Local background annulus `1.30r–1.75r`, interior `0.70r`.
- Threshold `backgroundMean - max(10, standardDeviation)`.
- Existing `mark-confidence` bands used read-only.
- P52 base configurations `P52-BASE-01..08`; no double/crossed-out cases.

## 3. Commands
Baseline P52:
```text
CAMPAIGN_PHASE52=1 CAMPAIGN_EXCLUDE_DOUBLE=1 CAMPAIGN_FORCE_STRESS=baseline-t128
CAMPAIGN_OUT=<workspace>/runs/p52-baseline
node <workspace>/harness/candidate-runner.mjs
```
Candidate P52:
```text
CAMPAIGN_PHASE52=1 CAMPAIGN_EXCLUDE_DOUBLE=1 CAMPAIGN_FORCE_STRESS=localbg-t128
CAMPAIGN_OUT=<workspace>/runs/p52-localbg
node <workspace>/harness/candidate-runner.mjs
```
Earlier seed blocks used the same code before the P52 configuration addition; their hashes are preserved in the first-candidate report and run folders.

## 4. Evidence hashes
- P52 baseline per-bubble: `65DED5F3CE3B6F8DA9AA8D1B8730D81E45124236D5793B4A5364900A8404A97F`
- P52 localbg per-bubble: `9C4D2515C8DF69259A70B054DFFF58B6DEF47174EE55EC202DE41C3E4F1ACD96`
- P52 ground-truth records: `runs/p52-localbg/ground-truth/P52-BASE-*.json`; hashes recorded in the lineage register.
- P52 fixture images: `runs/p52-localbg/fixtures/P52-BASE-*.png`.

## 5. Reproducibility notes
- Candidate code changed from the first result (P52 mode was added); the first result remains valid for the earlier code hash and is preserved.
- The P52 base set is new within the same synthetic generator family.
- No production path, holdout, physical data or campaign was used.
