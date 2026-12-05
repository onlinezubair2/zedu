# 1. Programme Overview

[← Back to index](../README.md)

## 1.1 What This Programme Builds

This plan builds **EvalBee Clone** as a greenfield application: a browser-based, local-first OMR exam evaluation system for paper-based multiple-choice exams. Teachers register students, create exams, print OMR answer sheets, scan them with a phone camera or PDF, auto-grade, and produce reports and rankings - with no server, no account, and no data ever leaving the browser.

The programme is a full product build, not a patch series: it reproduces the complete feature set of the predecessor analysis (v1.0.0 baseline - ten question types, multi-set answer keys, negative marking, partial credit, per-section scoring, percentile and dense ranking, analysis dashboard, PDF/CSV/Excel exports, student register, batch scanning, quick scan) **and** builds in, from day one, the target architecture that the predecessor's improvement plan defined: a fill-ratio confidence layer with a human-review queue, ArUco fiducial registration with occlusion recovery, input-aware adaptive and Sauvola thresholding, a dual binary-grayscale cross-check, capture-quality gates, and a hybrid fill metric.

## 1.2 Why From Scratch Instead of Retrofit

Two reasons make a clean build cheaper than upgrading the predecessor:

1. **The fragile parts are structural.** The predecessor's weaknesses (a corner-search registration that is a single point of failure, a single global threshold, no confidence layer, no IndexedDB migration layer, untranslatable UI strings, no service worker) are all foundation decisions. Building them correctly from the first commit costs less than excavating and replacing them inside a working pipeline.
2. **The data model changes.** The confidence architecture requires per-mark reads, review items, and a review status on every result record. In a retrofit these are backfilled migrations; in a greenfield they are simply fields in schema version 1, and no backfill code ever exists.

Everything else is carried forward deliberately: the vanilla ES-module architecture, the Canvas2D pipeline, the two-database storage split, the controller/router/view conventions, and the 6-digit right-justified roll conventions are all reproduced exactly, because the predecessor's project context documents them as sound.

## 1.3 Strategy

The strategy is the one the verified research supports: **classical first, machine learning last, and only on flagged crops.** A well-engineered classical OMR pipeline reaches 99.95 percent per-mark accuracy on 564,040 marks (Hernandez-Mier et al. 2025, measured on scanned sheets rather than phone captures) - no neural network involved - so the programme's accuracy targets are won with fiducials, thresholding, dual cross-checks, and confidence routing. Machine learning enters only in the final phase, as a 3 MB classifier that runs on the few hundred crops the confidence layer has already routed to a human, never on full sheets. Circle Hough Transform is excluded entirely (31.28 percent on marked circles in the same study - an anti-pattern).

Accuracy targets are anchored to published benchmarks, each with a stated evidence grade (D-029), restated in Chapter 12: at or above 99.5 percent per-mark accuracy on clean input, at or above 98 percent on degraded input, with a review-route rate of 5-10 percent on degraded and 1-2 percent on clean input.

## 1.4 Release Strategy

The first usable release (v1.0) is declared **after the classical engine is production-accurate** - that is, after the confidence layer, ArUco registration, input-aware thresholding, cross-check, hybrid fill metric, and capture gates are all live and measured against the robustness harness (Milestone M3, end of Sprint 11B, after the real-sheet corpus gate). Institutional delivery features (v1.1, Milestone M4) and reach features - machine learning assistance, i18n, 300-question sheets, barcode IDs (v1.2, Milestone M5) - follow as minor releases. Nothing ships half-finished: each milestone gate re-runs the full verification protocol, and a gate that misses blocks the release rather than degrading it.

## 1.5 Programme Shape

| Property | Value |
| --- | --- |
| Phases | 6 (Phase 0 Foundation through Phase 5 Reach and ML) |
| Work items | 40, each a self-contained spec with parameters, files, and acceptance criteria (the original 38 plus P0.8 and P2.10) |
| Sprints | 16 working sprints plus two buffer sprints (S11B before the v1.0 gate, S17 after v1.2); 1 sprint = 1-2 weeks of focused solo development; S2, S6, S10 and S11 are two-week sprints (D-035) |
| Milestones | M0 foundation, M1 grading core, M2 recognition, M3 v1.0 release, M4 institutional v1.1, M5 reach v1.2 |
| Verification | Test-with-build: every work item ships its own Vitest suite; the OMR fixture set and robustness harness are first-class build assets, not afterthoughts |
| Tracking | `PROGRESS.md` (work-item board, acceptance checklists, sprint and milestone gates, session log) updated every session |

## 1.6 How to Execute This Plan

The package is designed for execution by an implementation AI across many chat sessions. Start every session from `README.md` (bootstrap protocol and ground rules), read `PROGRESS.md` (current state and next action), and open only the spec file for the current work item. Update `PROGRESS.md` before ending the session. Chapter 10 is the authoritative schedule; this overview is orientation.
## 1.7 Revision History

- Revision 0 (2026-11-29): planning package created.
- Revision 1 (2026-11-29): external review applied. Each finding, its resolution, the files it touches and the decision records D-019 to D-035 are listed in `plan/13-review-remediation.md`.
