# P0.15 Browser Qualification Plan

Existing evidence: P0.12 browser adapter loaded in Chromium 159.0.8154.6; canonical execution passed. This is historical evidence, not a full qualification.

## Required before integration
- Module load/execute in at least two engines.
- Image decode for large/small/corrupt/unsupported files.
- Blank, very-low-contrast and uneven illumination.
- Repeated processing and memory-growth checks.
- Large-batch behavior.
- Error cleanup.
- Mobile viewport and device constraints.
- Latency measurements with recorded device/browser.
- No PASS without measured data.

No performance or memory result is claimed.
