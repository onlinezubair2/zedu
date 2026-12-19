# P0.11 Source Partition Audit

Source dataset: `omr-e2-generalization-01/dataset/manifest.json`
- 36 unique sources / 108 images / 17,100 bubbles
- 12 development, 12 validation, 12 locked holdout
- Every partition mixes genuine, contamination and ambiguous sources
- No source appears in more than one partition
- P0.11 used `E2G-D-03` from the development partition; no locked-holdout source was used for tuning
- No E2/C4/adapter modification occurred after the fixture was selected

The locked-holdout sources remain untouched and are not an independent physical holdout.
