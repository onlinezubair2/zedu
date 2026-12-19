# ZEDU-OMR-CRP-01 — Phase 5.5 Causal Experiment Register

**No duration metric is used.**

| Experiment | Base identity | Template | Mark | Transform | Candidate | False-filled | False-empty |
|---|---|---|---:|---|---|---:|---:|
| E-01 | P54-BASE-08 | S200 | 150 | perspective 0.03 | original localbg | 0 | 192 |
| E-02 | P54-BASE-08 | S200 | 150 | perspective 0.03 | masked margin 10 | 4 | 0 |
| E-03 | P54-BASE-08 | S200 | 150 | perspective 0.03 | masked margin 25 | 0 | 0 |
| E-04 | P54-BASE-12 | S200 | 170 | rotation 3°, global noise 6 | original localbg | 0 | 192 |
| E-05 | P54-BASE-12 | S200 | 170 | rotation 3°, global noise 6 | masked margin 10 | 10 | 0 |
| E-06 | P54-BASE-12 | S200 | 170 | rotation 3°, global noise 6 | masked margin 25 | 0 | 0 |

## Controls
- Clean S50/S100/S150/S200 and prior shadow/light/rotation cases were rerun with masked margin 25.
- All 16 regression runs (12 P54 configurations + 4 new S200 identities) had 0 false-filled and 0 false-empty.
- No review outcome and no upstream stage failure occurred in this matrix.

## Attribution
The causal chain supported by the measurements:
1. Neighboring filled bubbles contaminate the annulus.
2. Background mean drops and variance rises.
3. Threshold falls below light-mark intensity.
4. Light marks become empty.
5. Masking the annulus removes contamination but needs a larger margin to avoid shadowed empty interiors crossing the threshold.
