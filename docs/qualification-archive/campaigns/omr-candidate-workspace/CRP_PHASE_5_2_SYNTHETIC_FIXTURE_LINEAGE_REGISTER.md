# ZEDU-OMR-CRP-01 — Phase 5.2 Synthetic Fixture Lineage Register

**Evidence class:** `synthetic_diagnostic`  
**No duration metric is used.**

## 1. Lineage rule
`baseSheetId` is the independent synthetic base configuration. There are no parent derivatives for the new P52 identities; each row is a new base configuration inside the same generator family. Seeds/hashes are attributes of that base, not new base sheets.

## 2. New base identities

| BaseSheetId | Seed | Preset | Options | Pattern | Mark | Outline | Scale | Effects | Image SHA-256 | Parent |
|---|---:|---|---:|---|---|---|---:|---|---|---|
| P52-BASE-01 | 500000 | EVB-S25 | 4 | sparse | light | normal | 1.0 | shadow+brightness+noise | `12748ef21f93731fe4a2b9a403216ffe931bbd680c2a68e3bb1a59e5d9d59c26` | none |
| P52-BASE-02 | 507919 | EVB-S50 | 5 | random | partial | thin | 0.85 | shadow+noise | `f453545f08c221776a4dfe6fd20bc52fcc2300b10571eb728ca88adcbf15b825` | none |
| P52-BASE-03 | 515838 | EVB-S25 | 4 | alternating | erased | light | 0.90 | blur+gamma+noise | `6c926cea02672cb3ab213a8905efcc0b046e0916a2f0aa92976c6d1aa99fa597` | none |
| P52-BASE-04 | 523757 | EVB-S50 | 5 | allB | pencil | normal | 1.0 | glare+contrast | `dcd11dfdb45807b9eba1403fc30b8b108acc890d477401a1dbfdbf6e2db72c66` | none |
| P52-BASE-05 | 531676 | EVB-S25 | 4 | allA | medium | thick | 1.0 | brightness+noise | `e86a8b568a06317290b0c4f8c31d40452f04ff708958118a9fb37fc5ca67dfd0` | none |
| P52-BASE-06 | 539595 | EVB-S50 | 5 | sparse | partial | light | 0.90 | shadow+brightness+quantize | `8835bd8112eecdb792fbf067da0fb30a8bc05144e6dcc2cb736415ea652e3a69` | none |
| P52-BASE-07 | 547514 | EVB-S25 | 4 | random | light | normal | 0.85 | contrast+quantize | `80896a09540d1f633f43f30609bfa62860c39f8049d449bfda5e6cfb658fc1a2` | none |
| P52-BASE-08 | 555433 | EVB-S25 | 4 | alternating | medium | thin | 1.0 | shadow+glare+noise | `53d111f91875e18ad9d8b8d0a17ecc8ff881905d1493c98817b479fa36fa2d0c` | none |

## 3. Partition
All eight are in the synthetic diagnostic partition. They are not development/validation/holdout partitions for formal acceptance.

## 4. Exclusions
- Double-mark and crossed-out cases are excluded.
- No unresolved single/multiple truth case is included.
- No physical or identifying data is included.

## 5. Independence assessment
- New IDs/configurations are not derivatives of historical `SHEET-*` identities.
- They still share the same synthetic renderer/layout family; this is a generator-family limitation, not independent real-sheet diversity.
- Hash/seed changes alone would not create new bases; these rows are new configurations, not seed copies.
