# P0.12 Source Partition Audit

Source dataset: `omr-e2-generalization-01/dataset/manifest.json`
- 36 unique sources / 108 images / 17,100 bubbles.
- 12 development, 12 validation, 12 locked holdout.
- Each partition contains genuine, contamination and ambiguous sources.
- No source appears in more than one partition.
- P0.12 used `E2G-D-03` from development for geometry/equivalence and a canonical fixture for browser execution.
- No locked-holdout source was used for tuning.
- Frozen E2/C4 and P0.10 adapter were not modified.
