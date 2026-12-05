# 12. Success Metrics

[← Back to index](../README.md)

## 12.1 Metrics by Milestone

Every metric below is measured by an asset this programme builds (the fixture set, the harness, the self-tests) - none is asserted without a command that produces it. Baselines are the empty-repo state; targets are anchored to the published benchmarks restated in Chapter 2.6, each with its evidence grade (D-029) and are revised through the calibration loop (Chapter 10.4) as real usage accumulates.

**Table 43: Success metrics - baseline, target, measured by**

| Metric | Baseline (empty repo) | Target | Measured by |
| --- | --- | --- | --- |
| Self-test suites / assertions | 0 | Growing every sprint; never shrinking | `npm test` per-suite counts |
| Import graph | n/a | 100 percent of modules resolving, every sprint | `npm run check` |
| Fixture regression | n/a | 10/10 students, every recognition change | OMR fixture set + ground truth CSV |
| Per-mark accuracy, clean set | n/a | At or above 99.5 percent (v1.0 gate), trending to the 99.95 percent published classical benchmark | Robustness harness |
| Per-mark accuracy, degraded set | n/a | At or above 98 percent (v1.0 gate) | Robustness harness (warps, shadows, occlusion) |
| Real-sheet per-mark accuracy (P2.10) | n/a | At or above 98 percent (initial, calibrate) | Real-sheet corpus report (P3.5 gate) |
| Silent error rate, auto-accepted marks | n/a | At or below 0.5 percent | Audit sample and adjudicated truth (P3.5 gate) |
| Auto-accept correction rate | n/a | At or below 1 percent | Audit tab (P2.7) |
| Review-route rate | n/a | 1-2 percent clean; 5-10 percent degraded, after calibration; reported on the real-sheet corpus as well | Confidence layer counters; real-sheet report |
| Ambiguous marks silently resolved | n/a (architecture forbids it) | Zero - every ambiguous mark routed or confirmed | Review-queue audit log |
| Occluded-corner decode | n/a | 100 percent of one-of-four-occluded synthetic warps | ArUco registration self-test |
| Installability | Not installable | Installability checks per D-031 pass in a headless run; offline reload on every route | Headless run (Playwright); offline reload log |
| Item analytics | Not built | Difficulty, discrimination, and flags live with wrong-key detection | Analysis dashboard + self-test |
| Institutional export | Not built | SIS gradebook CSV importable by a common SIS | Export round-trip |
| Review-queue automation (v1.2) | Not built | Held-out top-1 at or above 95 percent; auto-resolve only at or above 0.92 | ml-classifier self-test |
| ICR safety (v1.2) | Not built | Zero paths that score an unconfirmed read | Static check + icr self-test |
| View render coverage | Not built | Every view has at least a render smoke test | Coverage report (P5.6) |
| Bundle budget | n/a | Shell in low single-digit MB; model at or below 3 MB, lazy, never precached | Precache manifest audit; network panel |
| Licence policy | n/a | Zero components outside MIT, Apache-2.0 and BSD in the transitive tree | `npm run check-licenses` |

## 12.2 Expected Benefits

Delivered in full, the programme yields a product with the predecessor's complete feature set and none of its structural fragilities: an installable, offline, local-first OMR grading app whose every recognition decision is measurable (confidence, fill ratio, decision reason), whose regressions are caught by a deterministic fixture-and-harness pair, whose ambiguous marks are routed to a teacher instead of silently guessed, and whose later capabilities - machine learning included - have quantified triggers instead of opinions. Analytics depth reaches competitor parity at pure-computation cost; recognition targets are set against the published scanned-sheet benchmark and confirmed on phone captures from the real-sheet corpus; and the institutional path (PDF batch, pre-filled packs, delivery manifest, SIS export, records integration) makes the app viable for a school's real grading logistics rather than a single teacher's desk.
