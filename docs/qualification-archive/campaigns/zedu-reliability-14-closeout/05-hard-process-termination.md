# 05 — Hard Process Termination

## Status: EVIDENCE-BLOCKED

| Scenario | Status |
|---|---|
| Tab close after write started | Previously observed committed; closeout UI restart passed |
| Graceful browser close/restart | VERIFIED in UI closeout |
| Hard browser process kill during write | Not reliably performed |
| OS crash | Not tested |
| Physical power loss | **DEFERRED / EVIDENCE-BLOCKED** |

A process-kill harness was not established at a deterministic transaction boundary. The closeout does not claim that graceful browser restart or tab close proves hard-kill or power-loss resilience.

## Distinction

Tab close, graceful shutdown, process termination, OS crash and physical power interruption are separate failure classes. Only the first two have direct evidence here.
