# P0.11 Failure Forensics

## Critical blocker
The P0.10 adapter is Node-specific (`node:url`, `pathToFileURL`, absolute file imports). A browser harness failed to load it with a CORS/module error. Browser readiness is therefore **BLOCKED**.

## Geometry findings
- Scaling/aspect bridge works on tested cases.
- Rotations and perspective are accepted but produce many recognition differences; no independent geometry oracle exists.
- A wrong source size with an identity H is accepted and produces empty-like answers.
- A wrong coordinate ordering is accepted with 200/200 mismatches.
- Singular/non-finite H and out-of-bounds regions are safely rejected.

## Safety conclusion
The adapter is not ready for controlled integration. It can accept semantically wrong geometry, and its current packaging cannot execute in the browser. These are material blockers, not merely accuracy limitations.
