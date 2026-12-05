# Appendix A - Parameter Reference Card

[← Back to index](../README.md)

Every constant this programme introduces, with its target value, module, and source. Values marked *calibrate* are initial values anchored to the cited source; their final values are set during the named sprint's calibration against the fixture set and robustness harness, and the calibrated value is written back into this table (the parameter card is the document of record). Values marked *standard* are published algorithm or psychometric defaults used in their standard form.

Evidence grades (D-029): **A** is checked against the publication in revision 1; **B** is official or vendor documentation; **C** is a practitioner or blog reference, used as a heuristic and calibrated before reliance. Rows marked *programme design* are initial values set by this plan.

**Table 44: Consolidated parameter card**

| Parameter | Target value | Module | Source |
| --- | --- | --- | --- |
| Empty threshold | fill at or below 0.09 (calibrate); auto-accept as empty only at or below 0.052 (tier 0.92), and with the faint-empty check | `mark-confidence.js` | docsapi three-outcome rule (grade C) |
| Marked threshold | fill at or above 0.14 (calibrate) | `mark-confidence.js` | docsapi |
| Review band | 0.09 - 0.14 routes to review | `mark-confidence.js` | docsapi |
| Confidence formula | 0.70 + 0.29 x min(d, 1), d = band-widths from threshold | `mark-confidence.js` | Programme design (P2.6) |
| Auto-accept tier | confidence at or above 0.92 (calibrate; step 0.01 per plan/10 §10.4) | `mark-confidence.js` | dev.to routing tiers (grade C) |
| Review tier | confidence 0.70 - 0.92 | `mark-confidence.js` | dev.to |
| Multiple-mark margin | best-minus-second below 0.05 routes to review; single-select only; best option at or above 0.09 (calibrate) | `mark-confidence.js` | Predictor Solutions pattern (grade C); unattempted floor from D-022 |
| Discrimination flag | below 0.20 | `item-analytics.js` | ZipGrade published target |
| Difficulty anomaly band | outside 0.05 - 0.95 | `item-analytics.js` | Programme design (P1.5) |
| Wrong-key heuristic | correct-rate below 0.15 AND discrimination at or below 0 | `item-analytics.js` | Verificare pattern |
| Sauvola k / R | 0.34 / 128 (standard) | `thresholding.js` | Sauvola standard |
| Sauvola window w | 21 px shipped (LOCAL_WINDOW); 15 - 25 px at 300 dpi (calibrate on corpus) | `thresholding.js` | Standard + programme design |
| Illumination classifier | 16-block spread; non-uniform above 40; capture-reject above 60 (calibrate) | `thresholding.js` / `capture-gates.js` | Programme design (P2.5, P3.1) |
| Degenerate threshold guard | more than 95 percent foreground flags for review (Phase 2); the P3.1 fallback chain applies from Phase 3 | `thresholding.js` | Programme design (P2.5, revised) |
| CCIMBGI grey reference | mean grey at or below 0.75 x paper baseline (calibrate); the same reference is used for the faint-empty check | `mark-confidence.js` | Method: Hernandez-Mier 2025 (grade A). The 0.75 value is the programme initial value, to be checked against the paper before use |
| Hybrid metric rule | band + (ring contrast OR ink-stroke) AND no smudge; else review with reason | `mark-confidence.js` | duhanguler/omr pattern |
| Effective dpi gate | minimum 200, warn below 250; write-in sheets 150 minimum; measured from marker spacing (D-021) | `capture-gates.js` | Addmen floor (grade C) and the programme formula |
| ArUco marker set | 4 markers, IDs 0-3, 12 x 12 mm, 20 x 20 mm reserves, at least 4 mm quiet zone; dictionary per D-019 (expected js-aruco2 `ARUCO`, 7 x 7 cells) | `sheet-renderer.js` | duhanguler/omr pattern (reference, grade C) + programme design; spike P0.8 |
| ArUco reprojection budget | at or below 2 px at 300 dpi | `aruco-registration-selftest.js` | Programme design (P2.4) |
| Corner-search fraction (legacy fallback only) | 0.3, guarded below 0.5 | `omr-reader.js` | Predecessor constraint |
| ML auto-resolve tier | top-1 at or above 0.92 | `capture-cnn.js` | dev.to tier |
| ML model budget | at or below 3 MB (ONNX, quantised) | `capture-cnn.js` | OMRNet, Mondal 2023 (grade A for the design; 3 MB as stated in the project repository) |
| ML held-out gate | top-1 at or above 95 percent before auto-resolve enables | `ml-classifier-selftest.js` | Programme gate; OMRNet reports a 95.96 percent average (not re-verified, D-029) |
| PDF upload envelope | up to 100 MB, 75-300 PPI | `scan-bulk-view.js` | ZipGrade envelope (grade C, competitor reference) |
| Precache budget | application shell in low single-digit MB; model never precached | `scripts/build-sw.mjs` | Programme design (P0.6) |
| Thresholding latency | under 150 ms per A4 sheet at 300 dpi | `thresholding.js` | Programme design (P3.1) |
| Sheet geometry | A4 210 x 297 mm, 4 mm bubbles, 2 px gaps (unchanged) | `sheet-geometry.js` | Predecessor |
| Score precision | roundMarks x 1e6 (never parseFloat/toFixed) | `scoring.js` | Predecessor convention |
| Calibration loop | direction table (plan/10 §10.4); 5-10 percent review-correction sweet spot; about 1,000 marks before the field loop | Process (P3.5 onward) | dev.to guidance (grade C), replaced by the direction table under D-022 |
| Per-mark accuracy targets | at or above 99.5 percent clean / 98 percent degraded (synthetic, v1.0 gate); real-sheet gate at or above 98 percent (initial) | Robustness harness; real-sheet corpus | Method: Hernandez-Mier 2025 (grade A, scanned sheets); phone targets from the corpus (D-028) |
| Faint-empty greyscale ratio | inner mean grey at or above 0.93 x paper baseline for auto-accepted empties (calibrate) | `mark-confidence.js` | Programme design (D-022) |
| Audit sample rate | 2 percent of auto-accepted marks, seeded random (calibrate) | `audit-sample.js` | Programme design (D-022) |
| Near-blank floor | answer-zone ink below 0.5 percent of pixels (calibrate) | `mark-confidence.js` | Programme design (D-022) |
| Unattempted outlier rule | more than 3 MAD above the batch median; minimum 10 sheets | `mark-confidence.js` | Programme design (D-022) |
| Occluded-corner held-out error | at or below 3 px at 300 dpi (calibrate) | `aruco-registration-selftest.js` | Programme design (P2.4) |
| Reconstructed-corner weight | 0.1 (calibrate) | `homography.js` | Programme design (P2.4) |
| Non-planar residual threshold | held-out residual above 4 px at 300 dpi routes to review (calibrate) | `homography.js` / `omr-reader.js` | Programme design (P2.4) |
| Blur gate threshold | Laplacian variance threshold; provisional 100 shipped (BLUR_MIN_VARIANCE); MUST be calibrated on the real-sheet corpus before release | `capture-gates.js` | Calibration on P2.10 (D-028) |
| Ring contrast / stroke / smudge (P3.3) | ring >= 20, stroke fraction >= 0.25, smudge contrast < 15 (initial; calibrate) | `hybrid-metric.js` | Programme design (P3.3) |
| Bubble-field budget | under 150 ms per bubble-field pass (about 900 sites) on a mid-range phone | `thresholding.js` | D-027 (measured) |
| Live gate budget | at most 5 evaluations per second, 60 ms each; preview at most 960 px long edge | `capture-gates.js` | D-027 |
| Backup reminder | 7 days or 25 results since the last backup (calibrate) | settings / backup | D-023 |
| Storage warning | 80 percent of quota | settings | D-025 |
| Silent error gate | at or below 0.5 percent of auto-accepted marks | corpus gate | D-028 |
| Real-sheet accuracy gate | at or above 98 percent per mark (initial, calibrate) | corpus gate | D-028 |
| Roll key | 6 digits, right-justified, canonical | `helpers.js` | D-034 |
| Digit columns | default 5 per numeric block | `sheet-geometry.js` | D-026 |
| QR payload | `EVB1` with short keys; 64 characters maximum | `qr-decode.js` / `sheet-renderer.js` | D-026 |
| Relay transport | HTTPS only; confirmation per batch | `delivery.js` | D-033 |
| Two-week sprints | S2, S6, S10, S11 | programme | D-035 |
| ADM answer bubble | 47 px diameter / 23.5 px radius; 49 px pitch; 3 px stroke | `adm-sheet.js` | ADM family design |
| ADM ID bubble | 41 px diameter / 20.5 px radius; 53 px pitch; 3 px stroke | `adm-sheet.js` | ADM family design |
| ADM option letter in bubble | `OPTION_LETTER_PX = 20`, `OPTION_LETTER_ALPHA = 0.7` (worst-letter fill ~0.069 < EMPTY_MAX 0.09; revert to 12/0.2) | `adm-renderer.js` | Session 39 calibration |
| ADM question number | 42 px bold | `adm-renderer.js` | Session 39 |
| ADM SET block | 2 digit columns (tens, units), numeric 01-99; "00" invalid -> review | `adm-sheet.js` / `adm-reader.js` / `exam-metadata.js` (`normaliseSetNumber`) | Session 39 (owner: numeric sets only, not A-J) |
| ADM Test ID | 3 digit columns, 000-999, on every template (incl. S200); `normaliseTestId` | `adm-sheet.js` / `exam-metadata.js` | Session 39 |
| Batch TEST-ID strategy | expected Test ID = majority of readable TEST IDs in the batch; keys scoped to it; mis-written ID graded by SET and flagged (not blocked) | `key-selection.js` (`createBatchKeyContext`) | D-067 / Session 39 |
| Negative marking (wrong answer) | `DEFAULT_NEGATIVE_MARK = 0.25` per wrong when the set flag is on; override per-question `negative` or per-set `negativeValue`; 0 when off | `scoring.js` (`markForIncorrect`) | D-067 (spec 05 §64 + classroom default) |
| Answer-key CSV columns | `set,id,type,answerSheetColumn,answer,negative,testId,negativeValue` | `answer-key-csv.js` | Session 39 |

