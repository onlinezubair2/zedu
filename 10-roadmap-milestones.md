# 10. Implementation Roadmap and Milestones

[← Back to index](../README.md)

## 10.1 Sprint Plan

Eighteen sprints: sixteen working sprints plus two deliberate buffers (S11B before the v1.0 gate, S17 after v1.2). One sprint is 1-2 weeks of focused solo development; S2, S6, S10 and S11 are two-week sprints because they were overloaded (D-035). Every sprint ends with the full verification gate (Section 10.3) - no sprint ships a partially broken pipeline. Phase-level estimates align with the predecessor research; the buffer sprint absorbs slippage instead of compressing quality.

**Table 40: Sprint-by-sprint plan with exit criteria**

| Sprint | Items | Exit criteria |
| --- | --- | --- |
| S1 | P0.1 scaffold + gates; P0.2 storage + migrations; P0.3 i18n scaffold; P0.8 real-device spike (three days, throwaway) | Build, check, lint green; storage unit tests + v0-to-v1 migration test pass; `t()` smoke test green; spike exit criteria met and D-019 / D-020 recorded |
| S2 (two weeks) | P0.4 shell, router, settings; P0.5 register; P0.6 service worker; P0.7 test infrastructure | Shell renders and routes lazily; register seed validated and idempotent; installability checks (D-031) pass; offline reload passes all routes; self-test runner green |
| S3 | P1.1 question types, exam model, keys, parseCSV; P1.2 results model + backup | Answer-key CSV round-trip (multi-set) green; parseCSV unit tests (BOM, CRLF, quoted, optional/required) green; backup round-trip green |
| S4 | P1.3 scoring engine; P1.4 ranking and grades | Scoring self-test: all 7 rules, negative marking, partial credit, precision; ranking self-test incl. both grade regression cases |
| S5 | P1.5 analysis + item analytics; P1.6 reports and exports | Item analytics matches ground-truth fixture; wrong-key flag fires only on the flipped item; exports self-test green (CSV, Excel, PDF ZIP, JSON) |
| S6 (two weeks) | P2.1 geometry + presets (with set-code and digit grids); P2.2 renderer with QR + ArUco; P2.3 fixture factory | Preset audit green over all presets; printed-fixture marker round-trip verified; factory regenerates deterministically; check-sheet-print green |
| S7 | P2.4 registration + occlusion recovery + legacy fallback; P2.5 thresholding v1 | ArUco self-test: reprojection at or below 2 px at 300 dpi across rotation, perspective, one-corner-occlusion warps; legacy-corner fixture decodes; degenerate-threshold guard tested |
| S8 | P2.6 mark reading + confidence; P2.7 review queue UI | Synthetic fills 0.05 / 0.10 / 0.12 / 0.20 route empty / review / review / marked-auto; equal-high options route to review; OMR test set 10/10 with 100 percent per-mark accuracy on the clean set; export gating works |
| S9 | P2.8 camera capture + batch + worker; P2.9 quick scan + key library; P2.10 real-sheet corpus (complete) | Batch self-test: grouping by QR, summary counts, named failures; quick-scan session self-test green; corpus manifest validates (40 core + 20 degradation) |
| S10 (two weeks) | P3.1 adaptive + Sauvola; P3.2 CCIMBGI; P3.3 hybrid fill metric | Shadow/gradient variants classify non-uniform and decode at or above the Otsu baseline; three CCIMBGI failure signatures distinct; stroke/residue/smudge fixtures separated; clean routing unchanged |
| S11 (two weeks) | P3.4 capture gates + viewfinder; P3.5 harness + calibration (synthetic, then corpus) | Six gates unit-tested; 3-frame auto-capture debounce works; synthetic harness numbers recorded at or above 99.5 percent clean / 98 percent degraded per-mark; corpus numbers recorded; release checklist drafted |
| S11B | Buffer (no scheduled features) | Real-sheet gate met (silent error rate at or below 0.5 percent of auto-accepted marks; per-mark at or above 98 percent); synthetic targets met; release checklist signed -> **v1.0 (M3)** |
| S12 | P4.1 PDF batch first-class; P4.2 pre-filled packs | Bulk self-test with multi-page PDFs; envelope rejections actionable; pre-filled pack decode round-trip green |
| S13 | P4.3 delivery; P4.4 SIS export; P4.5 records integration + promote | Institutional end-to-end demo: save key -> print pack -> batch PDF -> review -> deliver manifest -> promote -> SIS export; all green -> **v1.1 (M4)** |
| S14 | P5.1 i18n full pass; P5.2 300+ multi-page sheets | Key-coverage audit green in en + hi; EVB-M300/M400/M500 preset audit green; multi-page fixture decodes end-to-end |
| S15 | P5.3 barcode IDs; P5.4 review-crop CNN | Barcode self-test; held-out top-1 at or above 95 percent; auto-resolve only at or above 0.92; kill switch works; lazy-load verified |
| S16 | P5.5 write-in ICR; P5.6 view test sweep | ICR fixtures always present for confirmation (no unconfirmed-scoring path exists, statically checked); coverage report shows every view with a render test -> **v1.2 (M5)** |
| S17 | Programme buffer | Full regression re-run and re-recorded; guide pages complete; deferred triggers evaluated against recorded numbers; release checklists signed |

## 10.2 Milestone Acceptance Gates

Six milestones divide the programme into reviewable stages. Each gate re-runs the complete verification protocol (Section 10.3); a milestone that misses its gate blocks the release rather than degrading it - items are re-sequenced inside the next sprint, never shipped half-finished.

| Milestone | End of | Gate criteria | Release |
| --- | --- | --- | --- |
| M0 - Foundation | S2 | Scaffold, storage with migration runner, i18n scaffold, shell, register, installable offline shell, test infrastructure - all green | - |
| M1 - Grading core | S5 | Keys -> scores -> ranking -> analytics -> exports all green on typed results and fixtures | - |
| M2 - Recognition | S9 | Print -> scan -> grade -> review -> export on the fixture set: 10/10, per-mark 100 percent clean, ArUco at or below 2 px, bands routing; real-sheet corpus complete (40 core, 20 degradation) and manifested | - |
| M3 - v1.0 release | S11B | Synthetic targets met and recorded (at or above 99.5 percent clean / 98 percent degraded; review-route 5-10 percent degraded / 1-2 percent clean); real-sheet gate met (silent error rate at or below 0.5 percent of auto-accepted marks; per-mark at or above 98 percent); installability checks (D-031), offline reload and licence audit green | v1.0 |
| M4 - Institutional | S13 | PDF batch, pre-filled packs, delivery, SIS export, records integration + promote - institutional end-to-end demo green | v1.1 |
| M5 - Reach | S16 (+ S17 buffer) | i18n (en + hi), multi-page presets, barcode, CNN behind 0.92 with kill switch, ICR verify-first, view coverage report | v1.2 |

## 10.3 Verification Protocol

Every sprint runs the baseline gate; recognition-touching sprints add the fixture and harness gates. The commands grow with the codebase - current counts are recorded in `PROGRESS.md` after every session and never silently shrink.

**Table 41: Verification protocol - commands, fixtures, and what each proves**

| Check | Runs | Proves |
| --- | --- | --- |
| `npm test` (self-test suites) | Every sprint | Pipeline and domain invariants: scoring, ranking, geometry, decode, metadata, packaging; per-suite assertion counts |
| `npm run check` (import graph) | Every sprint | Every module resolves; no missing imports after refactors |
| `npm run lint` | Every sprint | Conventions hold (textual discipline, no `innerHTML`, relative paths) |
| `npm run check-sheet-print` | Sheet-touching sprints | Corner markers preserved, one page per sheet, no trailing blank |
| Vitest unit + view tests | Every sprint | Helpers, parseCSV corner cases, views under jsdom |
| OMR fixture set regression | Any recognition change | 10/10 students decode and grade against ground truth |
| Robustness harness | Phase 3 onward; every release gate | Per-mark accuracy and review-route rates on clean and degraded sets - the numbers that gate releases and feed deferred triggers |
| Key-coverage audit | Phase 5 sprints | Every `t()` key resolves in every shipped language |
| Installability checks (D-031) + offline reload | S2 onward, every release | Manifest and installability criteria in a headless run; service worker active; offline reload of every route; manifest within budget. Lighthouse category scores may be recorded for performance and accessibility; the PWA category was removed in v12 |
| Licence audit (`npm run check-licenses`) | Every session that changes dependencies; every release | Only MIT, Apache-2.0 and BSD components in the transitive tree (D-016) |
| Real-sheet corpus gate | P2.10 onward; M2; every release from S11 | Silent error rate, per-mark accuracy and review-route rate on the physical-sheet corpus (D-028) |

## 10.4 Calibration Loop

Parameters marked *calibrate* in Appendix A are initial values anchored to cited sources (with their evidence grades, D-029), not guesses to defend. The loop runs in three passes: first on the synthetic harness (P3.5), then on the real-sheet corpus (P2.10), and then on real usage once roughly 1,000 marks have crossed the 0.92 tier. The earlier single-direction rule ("below 2 percent raise thresholds, above 20 percent lower them") did not say which parameter moves or in which direction, so it is replaced by the table below (D-022).

**Table 41a: Calibration direction table**

| Measured quantity | Target | Action when outside target | Parameter that moves |
| --- | --- | --- | --- |
| Review-correction rate: the share of review items where the human changed the machine's suggestion | 5-10 percent | Below 2 percent: narrow the review band by one step (fewer items routed; the reads inside the band are reliable). Above 20 percent: widen the review band by one step, then examine threshold placement on the corpus | Band edges: empty 0.09 and marked 0.14 |
| Auto-accept correction rate: the corrected share of the audit sample of auto-accepted marks | at or below 1 percent | Above 1 percent: raise the auto-accept tier from 0.92 toward 0.95 and widen the band by one step, then re-measure | Tier 0.92; band edges |
| Silent error rate: auto-accepted marks found wrong against audit or adjudicated truth, over all auto-accepted marks | at or below 0.5 percent | Above 0.5 percent: apply the row above; the M3 gate stays closed until the corpus passes | Tier; faint-empty ratio (0.93) |
| Unattempted-rate outlier and near-blank flags | under 2 percent of sheets | Above 2 percent: investigate the faint-empty check and the unattempted floor on the corpus. No automatic parameter change | None automatically |

Steps: band edges move in 0.01 steps, the tier in 0.01 steps, and the faint-empty ratio in 0.01 steps. Each step is a DECISIONS record and an Appendix A update. The fixture set is 10 sheets, so the harness numbers are directional gates; the real-sheet corpus and the audit sample are the standard that release decisions rest on. Calibrated values are written back into Appendix A (the parameter card is the document of record) and noted in the session log.
## 10.5 Execution Adapter (D-030)

The programme's working model is Me -> AI -> PowerShell -> AI -> Me. The commands in this plan are npm commands, and they are unchanged. The division of work is:

- **The AI** designs, reviews and maintains the documents, writes the specifications, and returns changed files in full. PROGRESS.md is returned in full at the end of each session.
- **The human** runs every command from PowerShell (`pwsh`) in the project folder. The human does not copy full terminal logs.
- **After every run**, the human returns an **AI Feedback Summary**: the command, its exit code, per-suite counts, failing test names, any measured number (accuracy, review-route rate, dpi, residual) and any blocker. It is short plain text, in the same order each time.
- **If a diagnosis needs more output**, the AI asks for the smallest excerpt that answers the question, one question at a time.
- **The AI updates** PROGRESS.md (snapshot, board, checklists, session log) and the application repo's Work_Log entry from the summary.

No scripts are deliverables of this programme (D-030).
