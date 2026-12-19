# OMR Performance Baseline

## Available evidence
- Historical campaign per-sheet average recognition time: approximately 194-221 ms in the recorded batch reports (synthetic EVB sheets).
- That is production-path timing from the historical campaign, not the new C4 experimental candidate and not a physical-device measurement.

## Not measured in this pass
- Per-stage decode, orientation, marker detection, homography, sampling, classification, persistence and export timings.
- Median / p95 / maximum and memory consumption for C4.
- Browser-level scan timing.

## Finding
Performance is a P2 workstream and was not used to justify any candidate. No optimization was applied and no accuracy trade-off was made.

## Recommended next measurement
Instrument the isolated C4 path on the factory images: decode, marker/homography (where applicable), feature extraction, classification, and Question aggregation separately; report median/p95/max and memory. Do not change production code.
