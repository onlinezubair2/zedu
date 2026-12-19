# Failure Causal Chain

Source: `D:\REA cloned apps\spikes\omr-stress-forensics\stress-failure-ledger.jsonl`  
Historical campaign: `OMR-COMMERCIAL-READINESS-PS` (immutable)

## Coverage
- 320 stress evaluations, 47,000 bubbles.
- 4,816 failure rows: **3,963 false-filled + 853 review + 0 false-empty**.
- Reconstruction matched stored metrics with 0 mismatches.
- 281 unique fixture hashes; 93 unique source images contain failures.
- One repeated source (`SHEET-0051`, 40 byte-identical blank evaluations) has zero failures.

## Actual failure concentration
| Sheet | Configuration | False-filled | Review | Total |
|---|---|---:|---:|---:|
| `SHEET-0046` | partial + shadow/brightness/noise | 3,213 | 143 | 3,356 |
| `SHEET-0050` | double + contrast/quantize/noise | 750 | 527 | 1,277 |
| `SHEET-0049` | stray + brightness/noise/quantize | 0 | 173 | 173 |
| `SHEET-0048` | erased + blur/gamma/noise | 0 | 10 | 10 |

No failures occurred on `SHEET-0045`, `SHEET-0047`, `SHEET-0051`, `SHEET-0052`.

## First failing stage
- **3,963 false-filled:** first evidence is inner-fill sampling (`fill >= 0.14`) plus the fixed marked band. The upstream QR/marker/registration stage succeeded; these are not registration failures.
- **326 review:** bubble band-review (`0.09 < fill < 0.14`).
- **527 review:** question-level ambiguous-margin routing.

## Controlled interaction evidence
The interaction study (`forensic/interaction-study.mjs`, `interaction-study-results.json`) re-rendered the original configurations and matched the source pixel data before testing subsets.

### SHEET-0046 at t216
- no effects: 0 false-filled
- shadow only: 0
- brightness only: 0
- noise only: 0
- shadow+brightness: 3
- shadow+noise: 0
- **brightness+noise: 200**
- shadow+brightness+noise: 200
- t200: 0 for all variants

**Conclusion:** brightness+noise is sufficient to create the fixed-band failure at t216; shadow is not necessary. This is a proven threshold/degradation interaction, not a pure mark-shape problem.

### SHEET-0050 at t216
- no effects: 0
- contrast+quantize: 0
- quantize+noise: 0
- **contrast+noise: 50**
- contrast+quantize+noise: 50
- t200: 0 for all variants

**Conclusion:** contrast+noise is sufficient; quantize is not necessary. The double-mark style is not sufficient by itself.

## Causal categories retained separately
- `false-filled` / `review` / `false-empty` remain the original outcome.
- forensic categories: partial-mark ambiguity, double-mark ambiguity, stray interference, erased ambiguity, band-review, question-margin review.
- No registration, geometry, QR or marker failure was found in the historical stress set; geometry remains unverified independently, but it is not the first failing stage in these rows.
