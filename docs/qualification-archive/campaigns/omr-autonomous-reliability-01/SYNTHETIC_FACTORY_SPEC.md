# Synthetic Factory Specification

**Executable:** `generator/factory.mjs`  
**Locked-holdout executable:** `generator/locked-holdout.mjs`  
**Actual output:** 16 source sheets / 48 images for the main factory; 4 source sheets / 12 images for the fresh locked holdout.

## Source-level partition design
- 4 sources in `tuning`
- 4 sources in `validation`
- 4 sources in `holdout`
- 4 sources in `stress`
- Each source has clean, moderate and severe variants, all in the **same partition**.
- Variants never cross partitions.
- The locked holdout was generated later from 4 new sources and new seeds; it was not used to select C4.

## Mark styles exercised
`clean`, `light`, `partial`, `erased`, `stray`, `double`, `uneven`, `medium`, `heavy`, `pencil`.

## Effects and severity
- `clean`: none.
- `mild` (available in code): brightness 0.97 + noise 4.
- `moderate`: shadow + brightness 0.94 + noise 8.
- `severe`: shadow + brightness 0.92 + noise 14 + contrast 0.85 + quantize 10.

## Ground truth
Each image has a JSON ground truth with:
- fixture ID, source-sheet ID, partition, variant;
- evidence class `synthetic_test`;
- generator version;
- seed;
- mark style, pattern, preset, bubble scale, outline;
- effect parameters;
- expected per-question answer vector;
- options and question count;
- dimensions and SHA-256.

## Reproducibility
- Deterministic mulberry32 seed.
- PNG is 8-bit grayscale, 2481x3508.
- Manifest: `manifests/dataset-manifest.json`.
- Source independence is audited by the manifest; no transformed source appears in two partitions.

## Explicit limitations
- Synthetic only; not physical validation.
- Effect severities are engineering choices, not calibrated to a device or printer.
- The factory is not a random real-world distribution; it targets known and hypothesized failure modes.
