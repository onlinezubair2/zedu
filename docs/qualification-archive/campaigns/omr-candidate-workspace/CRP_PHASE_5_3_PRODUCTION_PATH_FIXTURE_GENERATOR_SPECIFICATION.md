# ZEDU-OMR-CRP-01 — Phase 5.3 Production-Path Fixture Generator Specification

**Status:** implemented in the isolated candidate workspace; production unchanged.  
**No duration metric is used.**

## 1. Purpose
Generate disposable synthetic ADM sheets that exercise the real production sequence:

`decodeSheet` → QR M00 → `readAdmSheet` → actual ArUco detection → homography → production bubble sampling/routing.

## 2. Generator
- Source: `harness/production-generator.mjs`
- SHA-256: `3072B5036976D75382637D25D21F67DCB026C1DAB3D44102678FE11B031D7364`
- Workspace: `D:\REA cloned apps\spikes\omr-candidate-workspace`
- Production imports are read-only; no production source is modified.

## 3. Generated identities
Eight new P53 base identities are distinct from historical `SHEET-*` and Phase 5.2 `P52-BASE-*` identities. Each is generated with the `tpl-ADM-S50-v1` ADM template and synthetic content.

| ID | Pattern | Mark value | Shadow | Noise | Purpose |
|---|---|---:|---:|---:|---|
| P53-BASE-01 | allA | 0 | 1.00 | 0 | clean control |
| P53-BASE-02 | allB | 0 | 1.00 | 0 | clean control |
| P53-BASE-03 | alternating | 150 | 1.00 | 0 | light marks; baseline false-empty probe |
| P53-BASE-04 | allD | 150 | 0.90 | 4 | light marks + mild degradation |
| P53-BASE-05 | allA | 0 | 0.45 | 0 | severe answer-area shadow; false-filled probe |
| P53-BASE-06 | alternating | 0 | 0.55 | 0 | moderate shadow |
| P53-BASE-07 | random | 0 | 1.00 | 12 | noise |
| P53-BASE-08 | random | 170 | 0.90 | 2 | very light marks + mild degradation |

Markers and QR are rendered cleanly outside the answer-effect region so the production detector/registration is exercised independently of answer degradation.

## 4. Ground truth
Truth is the single selected option per question, generated before recognition and stored in `truth.json`. It is independent of recognition output. Double-mark/crossed-out cases are excluded.

## 5. Evidence
Each run contains `result.json`, `truth.json`, `sheet.ppm` and production-stage observations. Results are `synthetic_diagnostic` only.
