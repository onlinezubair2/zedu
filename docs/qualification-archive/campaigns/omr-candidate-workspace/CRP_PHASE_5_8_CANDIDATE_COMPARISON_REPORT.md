# ZEDU-OMR-CRP-01 — Phase 5.8 Candidate Comparison Report

**No duration metric is used.**

## 1. Snapshot
The immutable snapshot `candidates/localbg-masked-v3.mjs` remains unchanged at SHA-256 `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B`.

## 2. P58 recognition-evaluable results
- Baseline: 8,900/9,400 correct; 500 false-empty; 0 false-filled; 0 review.
- Snapshot: 9,400/9,400 correct; 0 false-empty; 0 false-filled; 0 review.

New independent P58 answer-area bases (2,000 bubbles):
- Baseline: 1,500 correct + 500 false-empty.
- Snapshot: 2,000 correct.

QR/marker probes that passed registration had 0 recognition errors on evaluable bubbles.

## 3. Upstream
- QR edge/contrast/blur/noise/rotation probes passed in P58; center occlusion failures remain from P57.
- One/two edge-25% marker occlusion passed; marker noise80 failed registration.
- Upstream failures are not recognition successes and are not included in recognition accuracy.

## 4. Conclusion
The snapshot improvement persists on the new P58 independent bases. Upstream marker/QR limitations remain. No candidate correction was made; candidate remains unfrozen.
