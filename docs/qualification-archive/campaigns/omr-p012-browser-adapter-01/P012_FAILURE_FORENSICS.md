# P0.12 Failure Forensics

## Resolved
- Browser import of the Node-specific P0.10 adapter is resolved by browser-native static imports.
- Wrong source dimensions with identity H are rejected by corner validation.
- Wrong coordinate ordering is rejected by corner validation.
- Singular/non-finite H and out-of-bounds regions fail closed.
- Canonical 200-bubble equivalence with frozen E2 is 0 differences.

## Remaining defects
1. **Pure rotation is not validated.** The adapter requires source-image corners to map to template corners; a rotated full-sheet capture is not represented by the tested cases.
2. **No independent ADM template oracle.** The geometry oracle tests coordinate math, not authoritative ADM coordinates.
3. **Confidence remains unavailable.** Review states/reasons are explicit, but no calibrated confidence exists.
4. **Performance/memory browser tests remain unmeasured.**
5. **Low-contrast/blank matrix remains incomplete.**

The adapter cannot be accepted as integration-ready while rotation support is unproven.
