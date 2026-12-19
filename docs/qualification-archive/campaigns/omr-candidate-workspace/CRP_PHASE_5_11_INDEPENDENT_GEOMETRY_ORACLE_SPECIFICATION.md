# ZEDU-OMR-CRP-01 — Phase 5.11 Independent Geometry Oracle Specification

**Status:** **NOT ESTABLISHED**  
**No duration metric is used.**

## Requirement
An independent oracle must derive expected ADM marker and bubble coordinates without using:
- `getOmrBubbleLayout`;
- the renderer's coordinate calculations;
- the sampler's coordinate calculations;
- a shared helper that makes the comparison circular.

## Finding
The current candidate workspace has no independent ADM coordinate source. `buildAdmGeometry` is the production geometry source used by the renderer and reader; reusing it would be circular. No external, separately specified coordinate table with provenance is available.

## Consequence
The independent geometry-validation deliverable is incomplete. No residual or geometric-fidelity claim is made. A future phase must create a separately authored coordinate oracle from an approved ADM specification, then compare actual production registration against it.
