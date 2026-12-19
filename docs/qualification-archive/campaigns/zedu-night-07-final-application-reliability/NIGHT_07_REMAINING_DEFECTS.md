# Night 07 Remaining Defects

| ID | Severity | Area | Defect | Next action |
|---|---|---|---|---|
| N07-01 | P1 | PDF visual | Rendered images generated but human/desktop visual inspection unavailable | Human/vision review + desktop reader |
| N07-02 | P1 | Browser scoring | Grade boundary, repeated/multiple corrections, weights, zero/full UI untested | Complete 20-scenario browser matrix |
| N07-03 | P1 | Persistence | Tab close/process kill/quota/power loss untested | Crash-safe harness; no false claims |
| N07-04 | P1 | Image lifecycle | Production crop generation/persistence missing; camera untested | Implement crop caller + real capture test |
| N07-05 | P2 | Consumers | Analytics every-field/result card/locked export not fully reconciled | Shared expected fixture for all |
| N07-06 | P2 | Performance | No long-task/memory instrumentation | Profiling |
| N07-07 | P2 | History | Night 01/03 missing evidence remains unrecoverable | Preserve, do not reconstruct |
| N07-08 | BLOCKED | OMR | Physical validation absent | Future physical milestone |