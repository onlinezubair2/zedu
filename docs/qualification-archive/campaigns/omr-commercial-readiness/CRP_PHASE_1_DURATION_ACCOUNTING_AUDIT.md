# ZEDU-OMR-CRP-01 — Phase 1 Duration Accounting Audit

## 1. Exact historical reconciliation

| Measure | Value |
|---|---:|
| Checkpoint campaign start | 2026-12-15 21:15:57.078 |
| First batch start | 2026-12-15 21:11:47 |
| Batch 34 end | 2026-12-15 22:05:35 |
| Batch 34 runner complete/checkpoint | 2026-12-15 22:05:37 |
| Batch 35 start | 2026-12-16 02:12:17 |
| Last batch (36) end | 2026-12-16 02:15:23 |
| Last checkpoint | 2026-12-16 02:15:28.042 |
| Wall, checkpoint start → last checkpoint | 299.516 min |
| Wall, first batch start → last batch end | **303.600 min** |
| Sum of valid active batch durations | **50.120 min** |
| Idle within batch window | **253.480 min** |
| Main interruption gap (batch 34 end → batch 35 start) | **246.700 min (04:06:42)** |
| No-progress interval after batch 36 → recovery | **278.100 min** |
| Wall through recovery check | 605.293 min |
| Recovery invocation duration | ~1 second; it exited `complete` |

## 2. Source of `idleMinutes`

`REPORT.ps1` computes:

```text
activeMinutes = sum(batch report.start .. batch report.end)
wallMinutes   = lastCheckpoint - checkpoint.start
idleMinutes   = max(0, wallMinutes - activeMinutes)
actualMinutes = now - checkpoint.start
```

It does **not** use the first batch start or the last batch end for the wall window.

- Report `idleMinutes`: `299.5161 - 50.12 = 249.3961` → rounded/displayed as **249**.
- Correct batch-window idle: `303.6000 - 50.12 = 253.4800`.
- Exact difference: **4.0839 minutes**.
- Supplied “4.48” is consistent with subtracting the rounded `249` from `253.48`; it is not the unrounded difference.

Cause of the discrepancy:

1. `checkpoint.start` is **21:15:57**, 4.168 minutes later than the first batch start **21:11:47**. The first batch therefore contributes active time before the report wall window begins.
2. `lastCheckpoint` is **02:15:28**, 0.084 minutes later than the last batch end **02:15:23**, slightly offsetting the first boundary.
3. Net start-boundary error: **4.084 minutes**. The last-checkpoint substitution is only a secondary 5-second effect, not the main 4-minute discrepancy.

## 3. What the prior report conflated

- `actualMinutes=605.293` is wall-clock to the reporting time, not active research.
- `idleMinutes=249` is idle inside the checkpoint window, not idle over the whole campaign lifetime.
- The report did not separate the 246.7-minute interruption, normal inter-batch gaps, post-batch no-progress time, recovery time, or unaccounted time.
- The 8-hour target is wall-clock; the 6-hour requirement is active execution. A wall-clock target being reached does not prove active work.

## 4. Required definitions for future campaigns

Use UTC timestamps and explicit boundaries:

1. **Campaign wall time:** first valid batch start → last valid batch end (or final terminal timestamp).
2. **Active batch execution:** sum of runner start → runner end for valid batches with durable outputs.
3. **Worker active time:** sum of worker start → worker terminal state; separate from runner time.
4. **Supervisor runtime:** supervisor process start → supervisor terminal state.
5. **Inter-batch idle:** time between one batch end and the next batch start, excluding known interruptions.
6. **Interruption:** interval with no supervisor progress/heartbeat and no active worker, bounded by last confirmed and first resumed event.
7. **Recovery time:** recovery invocation start → terminal recovery decision.
8. **Unaccounted time:** total wall time minus active, idle, interruption and recovery; report explicitly if non-zero.

Every interval must name its start and end event. A rate must name its denominator. Bubble-level rates must not be presented as independent sheet-level confidence.

## 5. Exit-gate result
Duration defect characterized; the historical report must not be retroactively rewritten. Future reporting must calculate active and idle from batch/worker boundaries, not checkpoint substitution.
