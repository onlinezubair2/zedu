# Factory, Locked-Holdout and Historical Stress Differences

These datasets are not comparable as one accuracy figure.

| Dataset | Sources/images | Bubbles | C4 result |
|---|---|---:|---|
| Factory | 16 sources / 48 images | 6,600 | 0 FF / 75 FE / 2 review |
| Fresh locked holdout | 4 sources / 12 images | 1,950 | 0 FF / 0 FE / 21 review |
| Historical stress | 320 evaluations / 281 unique fixtures | 47,000 | 0 FF / 0 FE / 0 review |

## What is different
- The historical corpus contains only eight stress sheet definitions repeated across 40 independently seeded batches; `SHEET-0051` is the same blank source 40 times.
- The historical corpus has 37,800 expected-empty and 9,200 expected-filled bubbles. Its background/ring statistics are produced by the same synthetic renderer family and are relatively clean outside the mark regions.
- The factory deliberately adds source-level mark variants and severe combined effects, including erased/faint marks. Its 75 false-empty outcomes are concentrated in the erased mark family; C4's local cut becomes conservative when the mark/background contrast is small.
- The locked holdout includes 21 review outcomes but no false-filled/false-empty, indicating borderline local contrast on some severe variants.
- The historical dataset does not test real paper texture, print borders, camera blur, JPEG artifacts or physical shadows. Its 100% result therefore does not demonstrate physical robustness.

## Leakage conclusion
The difference is consistent with dataset composition and difficulty, not with a demonstrated ground-truth leak. The independence tests show C4 outputs unchanged when GT is removed/permuted/mutated. The remaining explanation is synthetic image/feature distribution, not evaluation leakage.

## Untested classes
- Physical paper textures/creases/print-density variation.
- Real camera defocus/motion blur/JPEG/recompression.
- Marks crossing the bubble boundary under real print.
- Other sheet templates outside the historical stress definitions.
