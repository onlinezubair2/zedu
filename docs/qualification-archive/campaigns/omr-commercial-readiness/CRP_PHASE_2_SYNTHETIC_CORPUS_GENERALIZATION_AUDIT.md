# ZEDU-OMR-CRP-01 — Phase 2 Synthetic Corpus Generalization Audit

**Evidence class:** source inspection + historical synthetic batch metadata  
**No fixture or historical result was modified.**

## 1. Fixture generation

`campaign-runner.mjs` (lines ~293–333) builds each batch with:

- tuning 20, validation 12, holdout 12, stress 8, regression 8 sheets (60 total).
- Seed: `1000 + CAMPAIGN_SEED_OFFSET + index*37`.
- Per-batch worker override: `CAMPAIGN_SEED_OFFSET = batchIndex * 100000`.
- IDs: `SHEET-0001` … `SHEET-0060`, fixed by index; `SHEET-0045`…`SHEET-0052` are stress.
- Condition dimensions: preset, option count, pattern, mark style, outline, bubble scale, effects.
- Effects are selected by index; stress applies three effects (for example shadow + brightness + noise, or contrast + quantize + noise).
- The renderer and sampler share `getOmrBubbleLayout`; no independent geometry source is used.

## 2. Base-sheet lineage

A **base identity** is the fixed sheet configuration (ID + preset + layout + pattern + mark style + outline + bubbleScale + effect combination). A seed/hash is a **derivative**, not a new base sheet.

| Base identity | Condition | Batches | Derivative hashes | False-filled positions |
|---|---|---:|---:|---:|
| `SHEET-0046` | EVB-S50, 5 options, alternating, partial, normal outline, scale 0.85, shadow+brightness+noise | 36 | 36 | 200 |
| `SHEET-0050` | EVB-S25, 4 options, all-A, double, normal outline, scale 0.85, contrast+quantize+noise | 36 | 36 | 50 |
| `SHEET-0048` | EVB-S25, sparse, erased, light outline, scale 0.85, blur+gamma+noise | 36 | 36 | 0; one false-empty at threshold 200 |
| `SHEET-0045/0047/0049/0051/0052` | other stress combinations | 36 each | 36 each | 0 |

The 47 false-filled fixture hashes are derivatives of two base identities. Different seeds and hashes do **not** constitute independent base-sheet diversity.

## 3. Transformation combinations

- `SHEET-0046` combines partial marks with shadow, brightness and noise; the partial mark is a genuine-mark style, while the shadow is applied to the full sheet.
- `SHEET-0050` combines double marks with contrast, quantization and noise.
- Transformations are applied in sequence; order is seed/config dependent but not separately varied.
- The campaign tests one combination per stress index per batch; the same index/combination recurs in every batch with a different seed.
- This is repeated sampling of a small condition matrix, not a broad combination matrix.

## 4. Independence assessment

| Question | Finding |
|---|---|
| Do different hashes imply independent sheets? | No; same base identity regenerated. |
| Do different seeds imply independent sheets? | No; answer content/random noise changes, but layout/condition is fixed. |
| Are stress and validation from different base IDs? | Yes within a batch: tuning 1–20, validation 21–32, holdout 33–44, stress 45–52. |
| Are partitions independent across batches? | No; the same 60 base IDs are regenerated in every batch. |
| Is there image duplication across partitions? | No duplicate hashes identified; IDs/seeds differ. |
| Is there base-identity leakage across partitions? | Within a batch, no same ID across partitions; across batches, each partition repeats its own base IDs. |
| Is the holdout frozen? | No; holdout is selected per batch and repeated with new derivatives. |

## 5. Partition and selection limitations

- Candidate selection uses validation and tuning from each batch; the stress set is not used for selection.
- The global 100% validation/tuning result aggregates derivatives of a small base-identity set; it is not evidence of independent-sheet generalization.
- The holdout is directional and regenerated; candidates are selected per batch. A frozen global holdout has not been run.
- The campaign’s `stress-best` selects a per-batch candidate; the 3,204/3,454 totals mix threshold-216 and threshold-208 candidate outcomes. They are event totals, not a controlled candidate comparison across one frozen candidate.
- No evidence of ground-truth leakage from recognition, but the generator defines truth and uses the same layout as the sampler; truth is synthetic and not independently human-verified.

## 6. Proposed future partition strategy

1. Define base identities explicitly: for synthetic data, the fixed config/layout/condition; for real data, the original physical source sheet.
2. Assign every derivative (seed, mark variation, degradation, image hash) to the same partition as its base identity.
3. Create:
   - development/training,
   - tuning/validation,
   - frozen global holdout.
4. Keep all combined-degradation severity variants of a base identity in one partition.
5. Freeze the holdout manifest (base IDs, hashes, transformation parameters, ground truth) before candidate development.
6. Do not use holdout outcomes for threshold, feature, normalization or rule selection. If used, retire that holdout and create a new independent one.
7. Report event counts and unique base identities separately; never present thousands of bubble events as thousands of independent sheets.
8. Include independent truth verification, especially for partial/erased/double cases.
9. Keep synthetic, digital-reference and physical evidence separate.

## 7. Conclusion
The historical corpus supports diagnosis but not generalization. Its apparent scale (36 batches, many hashes) collapses to repeated derivatives of a few base identities, with a recurring condition matrix and no frozen global holdout.
