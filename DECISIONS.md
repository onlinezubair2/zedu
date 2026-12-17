# Decision Log - EvalBee Clone Greenfield Build

Append-only log of architectural and parameter decisions. The programme pre-seeds the decisions below (fixed during planning); anything decided during implementation is appended using the template at the bottom. When a decision changes, add a new record that supersedes the old one - never edit or delete history.

---

## Pre-seeded decisions (2026-11-29)

### D-001 - Greenfield build with designed-in target architecture

- **Status:** Accepted
- **Context:** The predecessor's fragilities (corner-search single point of failure, global threshold, no confidence layer, no migration layer, untranslatable strings, no service worker) are foundation decisions; retrofitting them into a working pipeline costs more than building them correctly from the first commit.
- **Decision:** Build from scratch; reproduce the predecessor's full feature inventory and build in the improved architecture from day one. Confidence fields are schema-v1 fields - no backfill code ever exists.
- **Source:** plan/01 §1.2

### D-002 - Vanilla ES modules, no framework

- **Status:** Accepted
- **Context:** Predecessor's documented decision: minimal dependencies, no framework tax, offline teacher tool; the Canvas2D pipeline keeps the app self-contained.
- **Decision:** Vite + ES2022 ES modules; two IndexedDB databases; pure Canvas2D recognition; every spec and parameter maps 1:1 to `src/` module paths.
- **Source:** plan/03 §3.1

### D-003 - Local-first posture is inviolable

- **Status:** Accepted
- **Decision:** No account, no cloud, no telemetry; data never leaves the browser. The only off-device feature permitted is the institutional SMTP hook (P4.3) - disabled by default, settings-driven, labelled as the one feature that sends data off-device. Encrypted sync, if ever, is opt-in E2E backup behind a trigger.
- **Source:** plan/02 §2.1; plan/08 §8.3

### D-004 - Classical pipeline first; ML only on review crops

- **Status:** Accepted
- **Context:** Verified benchmark: 99.95 percent per-mark accuracy on 564,040 marks with a purely classical pipeline; the heaviest ML pipelines buy little except on ambiguous marks.
- **Decision:** All recognition through Phase 3 is classical. Machine learning (P5.4) runs only on crops the confidence layer has already routed to review - never full sheets, never a new silent decision path. CHT excluded (anti-pattern).
- **Source:** plan/01 §1.3; plan/09 §9.4

### D-005 - Schema v1 complete, with a migration runner

- **Status:** Accepted
- **Decision:** Result records include `reads[]`, `reviewItems[]`, `status` from schema version 1. A version-stamped migration runner exists from Sprint 1; all future schema changes are additive with export/re-import round-trip tests. The predecessor's backfill fragility never arises.
- **Source:** plan/03 §3.3; plan/04 §4.2

### D-006 - i18n scaffolding precedes all view work

- **Status:** Accepted
- **Decision:** `t(key)` and the catalog format exist in Sprint 1, before the first view; no user-facing literal strings outside `t()`; a key-coverage audit gates Phase 5 sprints. Hindi ships in P5.1; result-card templates stay English this phase.
- **Source:** plan/04 §4.3; plan/09 §9.1

### D-007 - Service worker from Sprint 2, with a stated budget

- **Status:** Accepted
- **Decision:** Workbox-generated service worker lands in P0.6, before any large asset exists, so caching is designed. Precache budget: application shell in low single-digit MB; the ONNX model is never precached - it loads lazily behind a non-empty review queue.
- **Source:** plan/04 §4.6; plan/11 §11.2

### D-008 - Test-with-build; fixtures are deterministic assets

- **Status:** Accepted
- **Decision:** Every work item ships its own suites; the fixture factory (P2.3) renders and fills sheets deterministically from ground-truth answers (same inputs, byte-identical fixtures), and the robustness harness (P3.5) extends it with degradations. Harness numbers gate releases and feed deferred triggers.
- **Source:** plan/04 §4.7; plan/06 §6.3; plan/07 §7.5

### D-009 - ArUco-first registration with legacy fallback

- **Status:** Accepted
- **Decision:** Sheet layout v1 prints four ArUco markers (IDs 0-3, 12 x 12 mm in 20 mm reserves, at least 4 mm quiet zone). Detection order: ArUco first; corner-square search only when no markers are found (third-party sheets). One occluded marker recovered via 12-point least-squares fit. QR remains the identity carrier; sheet layout stays a single source of truth in the frozen templates table.
- **Source:** plan/06 §6.2, §6.4

### D-010 - Layered pipeline build: base first, harden second

- **Status:** Accepted
- **Decision:** The pipeline is built green on clean fixtures first (Otsu path, fill-ratio bands, review queue - Phase 2), then hardened against degraded input (adaptive/Sauvola, CCIMBGI, hybrid metric, gates - Phase 3). Every sprint keeps a demonstrable, testable state; no big-bang integration.
- **Source:** plan/06 intro; plan/11 §11.5

### D-011 - Confidence bands, formula, and routing tiers

- **Status:** Accepted
- **Decision:** Empty at or below 0.09; marked at or above 0.14; 0.09-0.14 routes to review. Confidence = `0.70 + 0.29 x min(d, 1)` with d in band widths from the nearer threshold; tiers at 0.92 (auto) / 0.70-0.92 (review) / below 0.70 (manual). Best-vs-second margin below 0.05 routes the question to review. Per-sheet baseline normalisation before banding. Values calibrate per the loop in plan/10 §10.4.
- **Source:** plan/06 §6.6; plan/appendix-a

### D-012 - Never silently resolve an ambiguous mark

- **Status:** Accepted
- **Decision:** Ambiguous marks (erasure residue, partial fills, double marks, crossed-out bubbles) always enter the human review queue; exports gate on `status = complete` through a single gate helper; every human decision is audit-logged (the metric feed for the review-route-rate).
- **Source:** plan/06 §6.6-6.7

### D-013 - CCIMBGI dual cross-check and hybrid fill metric

- **Status:** Accepted
- **Decision:** A mark is confirmed only if it passes both the binary fill test and a greyscale test (mean grey at or below 0.75 x paper baseline, calibrate); binary-pass but grey-fail routes to review as `diffuse-or-smudge`. The mark decision uses the four-signal hybrid metric (inner fill + ring contrast + ink-stroke + smudge rejection); the predecessor's `MARK_RATIO` median never enters the decision path in this codebase.
- **Source:** plan/07 §7.2-7.3

### D-014 - Six capture gates with auto-capture

- **Status:** Accepted
- **Decision:** Gates: in frame (3 of 4 markers), effective dpi (min 200 / warn 250), blur (Laplacian variance, calibrated), uniformity (reject above 60 / adapt above 40), markers visible (at least 3 IDs), single sheet (quad above 60 percent). Auto-capture after 3 stable all-gates-pass frames. Gates also run in the PDF path.
- **Source:** plan/07 §7.4

### D-015 - Release strategy: v1.0 at the robustness gate

- **Status:** Accepted
- **Decision:** v1.0 ships at M3 (end of Sprint 11) only after the classical engine is production-accurate: at or above 99.5 percent clean / 98 percent degraded per-mark with review-route 5-10 percent degraded. Institutional (v1.1, M4) and reach/ML (v1.2, M5) follow as minors. Milestones block rather than degrade; Sprint 17 is a deliberate buffer.
- **Source:** plan/01 §1.4; plan/10 §10.2

### D-016 - License policy

- **Status:** Accepted
- **Decision:** Only MIT / Apache-2.0 / BSD components may be vendored or depended on; AGPL, GPL (incl. non-commercial sheet designs), unlicensed, and proprietary are excluded (reference only). `js-aruco2` ships only after a LICENSE.txt read and Work_Log record, and stays replaceable.
- **Source:** plan/11 §11.1 (Table 42)

### D-017 - ICR is verify-first; CNN is constrained and killable

- **Status:** Accepted
- **Decision:** Write-in numeric reads (P5.5) are review items by definition - the teacher confirms every value; confidence is display-only; a static check proves no path scores an unconfirmed read. The review-crop CNN (P5.4): three classes, at or below 3 MB quantised ONNX, onnxruntime-web lazily imported, auto-resolve only at top-1 at or above 0.92, held-out top-1 at or above 95 percent before enabling, day-one kill switch.
- **Source:** plan/09 §9.4-9.5

### D-018 - Structural risks designed out, not patched

- **Status:** Accepted
- **Decision:** `app.js` route registry split by feature module (no 35-route single file); `parseCSV` takes a `{ required, optional }` schema from day one (no fail-closed header list); `fitHomography` raises a typed `HomographyError` on collinear points; decode diagnostics are a first-class view (invisible failures designed out); predecessor's fixed `getGrade` bugs are named regression cases.
- **Source:** plan/03 §3.4; plan/05 §5.1, §5.4; plan/06 §6.4, §6.8

---

## New decisions (append below)

Template:

```markdown
### D-0NN - <short title> (YYYY-MM-DD)

- **Status:** Proposed / Accepted / Superseded by D-0MM
- **Context:** <what forced the choice>
- **Decision:** <what was decided, with exact values/files>
- **Consequences:** <what this changes in the plan or PROGRESS.md>
- **Source:** <work item / session that raised it>
```
---

## Revision 1 decisions (2026-11-29)

These records respond to the external review of revision 0 (see `plan/13-review-remediation.md`). Records D-019 to D-035 are appended; earlier records are not edited.

### D-019 - Real-device spike is the Sprint 1 exit gate; dictionary frozen only after it

- **Status:** Accepted. Amends D-009 (the dictionary freeze moves from P2.2 to the P0.8 exit).
- **Context:** The riskiest bet (phone-camera ArUco detection and bubble reading) was tested last, in S7-S11. A synthetic harness rarely fails, so the OpenCV.js trigger could not fire on synthetic evidence. The earlier dictionary wording ("4x4 or 5x5, 50-marker class") does not match js-aruco2, whose listed dictionaries are ARUCO (7 x 7 marker, 25 information bits, 1023 codes) and ARUCO_MIP_36h12 (8 x 8, 36 bits, 250 codes).
- **Decision:** Spike P0.8 runs in Sprint 1 for three working days, in a throwaway folder, on real hardware (two phones, one printer, optionally a second printer). The dictionary is chosen from those both the generator and js-aruco2 support identically; the default expectation is `ARUCO`, generated with js-aruco2's `Dictionary.generateSVG`. The exit criteria are in `plan/04` §4.8. Any failed criterion evaluates the OpenCV.js trigger at once.
- **Consequences:** P2.2 cannot freeze the template layout until this record exists. The sprint table shows P0.8 in S1.
- **Source:** Review item 1 (critical).

### D-020 - js-aruco2 licence disposition and named fallbacks (amends D-016 for this component)

- **Status:** Accepted, provisional until the spike closes.
- **Context:** Table 42 stated that js-aruco2 carries a transitive LGPL-3.0 notice (AForge.NET). The npm package for js-aruco2 2.0.0 declares MIT. The AForge.NET LGPL text was found in another repository (ghuysmans/aruco-jsoo, a Java binding), not in the js-aruco2 package. The LGPL claim is therefore unconfirmed, not established.
- **Decision:** js-aruco2 is accepted if the spike reads its LICENSE from the npm tarball and scans the package for LGPL, GPL or AGPL code. If the scan is clean, it is vendored in P2.4 with its notice kept. If not, the fallbacks, in order, are: (1) the upstream `jcmellado/js-aruco`, after its licence is verified; (2) `@techstark/opencv-js` (Apache-2.0), which reopens the OpenCV.js trigger and its 8-10 MB budget and therefore needs its own decision record. Detection is reached only through `aruco-fiducials.js`, so the library is replaceable.
- **Consequences:** `npm run check-licenses` audits the full transitive tree and fails on any component outside the allowed set.
- **Source:** Review item 6; licence check during revision 1.

### D-021 - Capture resolution: marker-spacing dpi and still capture (supersedes the P3.4 Gate 2 formula)

- **Status:** Accepted.
- **Context:** The shortest-edge formula divided 210 mm by the wrong edge and underestimated dpi by about 29 percent. A 1080 x 1920 video stream puts the long edge of an A4 sheet at about 164 dpi, below the 200 gate, so live frames would be rejected.
- **Decision:** Effective dpi is measured from marker spacing: centre-to-centre pixel distance of two markers divided by their centre-to-centre distance in mm from the frozen layout, times 25.4. Still capture uses `ImageCapture.takePhoto()` where supported; otherwise a file input with `capture` opens the platform camera and returns a full-resolution still. Decode never runs on video frames. Browser support is confirmed on real devices in the spike.
- **Consequences:** P2.8, P3.4 and the PDF path use the same measurement; the live gate uses a preview, scaled to full-resolution units.
- **Source:** Review item 3.

### D-022 - Confidence routing refinements (refines D-011 and D-012)

- **Status:** Accepted. The original bands, formula and tiers stand; the refinements below apply on top.
- **Context:** Review item 4: blank questions would flood the margin rule; multi-select questions would always route to review; faint pencil marks could be auto-accepted as empty; silent errors were unmeasured; the calibration direction was unstated.
- **Decision:** (a) Unattempted floor: the margin rule applies only when the best option is at or above 0.09; all-low questions are UNATTEMPTED. (b) Selection policy: each question has `selectionMode` (`single` default, or `multi`); the margin rule applies to single-select only, and multi-select decides each option independently. (c) Faint-empty check: an auto-accepted empty (fill at or below 0.052) also needs inner mean grey at or above 0.93 x paper baseline, otherwise review with `faint-or-unread`. (d) Sheet anomaly flags: `unattempted-rate-outlier` (more than 3 MAD above the batch median, minimum 10 sheets) and `near-blank-sheet` (answer-zone ink below the calibrated floor). (e) Audit sampling: a seeded random 2 percent of auto-accepted marks is shown for confirmation and reported as the auto-accept correction rate, separately from review correction. (f) The calibration direction table in `plan/10` §10.4 replaces the single-direction wording.
- **Consequences:** Reason codes are enumerated (`plan/06` §6.6). `auditSample` joins each read.
- **Source:** Review item 4a-4d.

### D-023 - Cross-database consistency and backup freshness

- **Status:** Accepted. Amends the P0.2, P1.2 and P4.5 specifications.
- **Context:** Promote-to-exam and enrolment attachment write to two IndexedDB databases; no transaction spans them. Local-only storage makes a missed backup the main product risk.
- **Decision:** EvalBeeClone is authoritative for results and exams. An attachment is written in two steps: the authoritative record first with `attachment: pending`, then an idempotent link in EvalBeeRecords keyed by a deterministic ID, then `attachment: done`. A reconcile pass on every open completes pending steps and removes orphan links. Backup freshness: `lastBackupAt` and `resultsSinceBackup` in settings, a banner after 7 days or 25 new results (calibrate), reminders, and optional autosave through the File System Access API where supported (Chromium-based browsers, checked in the spike).
- **Consequences:** Crash-between-steps test is added to P0.2 and P4.5.
- **Source:** Review item 8.

### D-024 - Recognition model delivery and offline policy (amends D-007 and P5.4)

- **Status:** Accepted.
- **Context:** The earlier wording ("runtime-cached, never precached") meant the model could never be fetched for offline use on first run.
- **Decision:** The model is delivered by (a) an explicit "download for offline use" setting that shows its size and defaults off, or (b) the first online review with a non-empty queue. Once fetched it is cached with Workbox CacheFirst under versioned names, together with the onnxruntime WASM. It is never in the precache manifest. Offline with no cached model, the queue works in manual mode with reason `model-unavailable-offline`; no feature is blocked.
- **Source:** Review item 9.

### D-025 - Compact encoding of reads and image retention (refines D-005)

- **Status:** Accepted. The logical shape of `reads[]` is unchanged; only its persisted encoding changes.
- **Context:** A 100-question sheet produces about 400 per-mark objects, and full scans add quota pressure.
- **Decision:** `reads` is persisted as one compact record per question (fill and confidence values for each option, state codes, reason). The API exposes the per-mark view. Full sheet scans are kept in `sheetImages` only while a sheet is pending review or when "keep scans" is on. Review crops live in `reviewCrops` and are removed with their items. Settings show storage use against quota and warn at 80 percent.
- **Source:** Review item 8.

### D-026 - Sheet layout extensions: set-code zone, digit grids, two-up scanning, EVB1 payload, immutable templates

- **Status:** Accepted. Specifies `plan/06` §6.1a, §6.2, §6.4 and §6.8.
- **Context:** Parity features (multi-set keys, NUMERICAL and DECIMAL answers) had no capture geometry. The two-up layout had no scanning rule, and Gate 6 treated a second quad as an error. The QR payload was unversioned, and the "frozen" layout could be altered later.
- **Decision:** A student-bubbled set-code zone (A-D) in the header; digit columns of ten bubbles with a sign column (NUMERICAL) and a decimal-place column (DECIMAL). Two-up pages print two complete sheets, scanned cut-then-scan by default; uncut two-up pages are split by template half and accepted only in the 2-up preset. The QR payload is `EVB1;t=<templateId>;x=<examId>`, with unknown keys ignored and a 64-character limit. Template IDs are immutable; a new layout creates a new ID.
- **Source:** Review items 5e-5g and the QR and layout-freeze medium findings.

### D-027 - Compute model: bubble-field thresholding, worker-based recognition, live budget (amends P3.1 latency)

- **Status:** Accepted.
- **Context:** Integral images over the full 300 dpi page (8.7 MP) cost on the order of 100 MB, and a 150 ms whole-page target was not realistic. There was no worker plan and no frame budget.
- **Decision:** Thresholding windows are computed only at bubble sites on the rectified sheet, with integral images over those tiles (about 900 sites for a 200-question sheet). The budget is under 150 ms for the bubble-field pass on a mid-range phone, plus capture-to-decision p95 under 1.5 s, both measured. Recognition runs in `omr-worker.js` with transferable pixel data; OffscreenCanvas where available, with a chunked main-thread fallback. Live gate evaluation is capped at five per second on a preview of at most 960 px, with 60 ms per evaluation.
- **Source:** Review item 10.

### D-028 - Real-sheet corpus is a release gate; degradation set expanded (amends P3.5)

- **Status:** Accepted.
- **Context:** The renderer, fixture factory and detector share one geometry source, so clean synthetic results prove self-consistency and little more. The blur gate cannot be calibrated on synthetic blur.
- **Decision:** P2.10 collects 40 core photographs (five students x two phones x two lighting conditions x two instruments, printed on at least two printers and two paper stocks), 10 photocopies and 10 tilted handheld captures, each labelled by two people. The real-sheet gate at M3 requires a silent error rate at or below 0.5 percent of auto-accepted marks, per-mark accuracy at or above 98 percent (initial), and a reported review-route rate. The harness adds blur, JPEG, noise, lens distortion and curl. Corpus files contain no real names or rolls and stay outside the public repository. Determinism is stated as exact geometry hashes plus pixel tolerance across environments.
- **Source:** Review item 2, with the blur-calibration, fixture-determinism and corpus-privacy findings.

### D-029 - Evidence grades for benchmark anchors

- **Status:** Accepted. Replaces the wording "verified, citable benchmarks".
- **Context:** Revision 1 checked the principal anchors. Hernandez-Mier et al. 2025 is confirmed as evidence for scanned sheets (99.95 percent of 564,040 four-option answers). OMRNet's architecture and 3 MB model are confirmed, and its 95.96 percent average is not re-verified. The CHT figure (31.28 percent) was not located. The docsapi, dev.to, ZipGrade and Predictor Solutions figures are practitioner references.
- **Decision:** Every anchor carries grade A (checked against the publication), B (official or vendor documentation) or C (practitioner or blog reference, a heuristic calibrated before reliance). Phone-capture targets come from the real-sheet corpus, not from the scanned-sheet benchmark.
- **Source:** Review medium finding on citations.

### D-030 - Execution adapter: the human runs commands; the AI receives the feedback summary

- **Status:** Accepted. Amends the README ground rules and adds `plan/10` §10.5.
- **Context:** The plan assumed the AI runs `npm` commands and edits PROGRESS itself. The user's standing workflow is Me -> AI -> PowerShell -> AI -> Me, and the persistent-settings conflict rule requires a recorded decision where plan and workflow differ.
- **Decision:** The npm commands are the project's commands and are unchanged. The human runs them in PowerShell from the project folder and returns the AI Feedback Summary (command, exit code, per-suite counts, failing names, measured numbers, blockers). The AI updates PROGRESS.md and the Work_Log entry from that summary and returns changed files in full. This programme does not generate scripts as deliverables.
- **Source:** Review item (workflow mismatch).

### D-031 - Installability verification without the Lighthouse PWA category (amends P0.6 and the P3.5 release checklist)

- **Status:** Accepted.
- **Context:** Lighthouse 12 removed its PWA category, following Chrome's updated installability criteria. The plan gated releases on "Lighthouse installable".
- **Decision:** Installability is verified by a headless Chromium run (Playwright, dev-only) that checks the manifest and installability criteria, service-worker activity and the install path, plus an offline reload of every route. Lighthouse remains available for performance and accessibility scores recorded in Work_Log, but not as a PWA gate.
- **Source:** Review item 9 (verified in revision 1).

### D-032 - Predecessor-parity specifications: provisional until checked

- **Status:** Accepted as PROVISIONAL. The scoring outcomes, rank formulas, grade lookup and answer-key CSV schema are written in this package; the predecessor source was not provided.
- **Context:** Review item 5: the seven scoring rules were not enumerated (five names appear), the ranking formulas and getGrade fixes were absent, and the answer-key CSV columns and the 53-subject JSON were referenced but not included. A stateless session cannot recover these.
- **Decision:** `plan/05` §5.1, §5.3 and §5.4 carry normative specifications marked PROVISIONAL. Each is checked against the predecessor's Project Context (sections 5, 10 and 13) and its `scoring.js`, `ranking.js` and `getGrade` before S4 closes. Any difference is a superseding record, never a silent edit.
- **Source:** Review item 5.

### D-033 - Institutional relay: HTTPS, consent per batch, stated token risk (amends P4.3)

- **Status:** Accepted. The local-first posture (D-003) is unchanged.
- **Context:** Browsers cannot speak SMTP, so the earlier "SMTP hook" is an HTTP endpoint that receives student personal data, and the plan had no authentication or consent specification.
- **Decision:** The feature is an institutional email relay: an HTTPS POST to an endpoint the institution configures; plain HTTP is refused; a schema `evalbee-delivery-v1` defines the payload; a bearer token is stored in settings with the risk stated (IndexedDB is not a secret store; the token is rotatable); each batch shows the recipient count and endpoint host before sending; no send happens without that confirmation; the app keeps no send log beyond the batch summary.
- **Source:** Review medium finding.

### D-034 - Roll key and pluggable seed catalogue (amends P0.5 and P4.5)

- **Status:** Accepted.
- **Context:** Six-digit rolls conflict with arbitrary-length barcode payloads, and the Pharm.D. seed was a hard v1.0 blocker.
- **Decision:** The canonical roll key is the six-digit right-justified string. Longer institutional IDs map through an `externalId` column. A payload that cannot be mapped becomes an identity-review item (`roll-format-mismatch`). The Pharm.D. catalogue is the default seed; the register accepts any catalogue of the same schema, and the v1.0 gate tests the import path.
- **Source:** Review medium findings.

### D-035 - Schedule revision: two-week sprints, buffer before the v1.0 gate, board corrections

- **Status:** Accepted. Amends `plan/10` and the PROGRESS sprint table and board.
- **Context:** The only buffer (S17) came after v1.0 and could not protect M3. S2, S6, S10 and S11 were overloaded. Three dependencies were missing, and P2.3 could not be Done in S6 under the Definition of Done.
- **Decision:** S2, S6, S10 and S11 are two-week sprints. A new buffer S11B (two weeks, no scheduled features) sits before the v1.0 gate, and M3 moves to its end. S17 remains the buffer after v1.2. Dependencies corrected: P2.1 on P0.5; P3.4 on P2.8; P4.4 on P1.6; P3.5 on P2.10. P2.3's decode acceptance moves to P2.6. New items: P0.8 (S1 spike) and P2.10 (real-sheet corpus, complete by S9). Total: 40 work items.
- **Source:** Review item 7 and the dependency findings.

### D-036 - License audit scope: strict set for runtime components, permissive tolerance for dev-only transitive tooling (amends README §2)

- **Status:** Accepted. The runtime-component rule (MIT / Apache-2.0 / BSD only) is unchanged.
- **Context:** On the P0.1 scaffold `npm run check-licenses` flags five components outside MIT / Apache-2.0 / BSD, all in the transitive tree of the dev-only tool `license-checker`: `argparse@2.0.1` (Python), `graceful-fs@4.2.12` (BlueOak-1.0.0), and the three `spdx-*` packages (CC-BY-3.0 / CC0-1.0). The README licence policy only lists MIT / Apache-2.0 / BSD as allowlisted.
- **Decision:** The runtime-component allowed set stays strictly MIT / Apache-2.0 / BSD / ISC per README §2. For the dev-only transitive tree only *permissive* extra licenses are tolerated (BlueOak-1.0.0, Python-2.0, CC0-1.0, CC-BY-3.0, and AND-compositions of allowed licenses); copyleft (GPL/AGPL), proprietary and unlicensed are still rejected. `check-licenses` is invoked via `license-checker`'s own API (`createRequire`), not `npx`, which this shell terminates by signal. If a stricter reading is later required, swap `license-checker` for a transitive tree whose tree is itself MIT / Apache / BSD.
- **Source:** P0.1 scaffold, licence audit on install.

### D-037 - Dependency audit is scoped to runtime dependencies (amends README §2)

- **Status:** Accepted.
- **Context:** The P0.1 spec says `check-deps` matches package.json to actual imports, but on this app every dependency is a dev-only build tool invoked from the CLI (Vite, ESLint, Vitest), never `import`ed from `src/`. A literal "every dependency is imported from src/" check would fail the scaffold.
- **Decision:** `check-deps.mjs` flags only a runtime `dependencies` entry that is never imported from `src/`. `devDependencies` are excluded because they are CLI tooling, not source imports; they are still covered by the `check-imports` graph check (every import resolves) and the transitive licence audit (D-036). If the app later `import`s a package, that import is caught by `check-missing-imports` and the package must be a runtime `dependencies` entry.
- **Source:** P0.1 scaffold, import-graph check.

### D-038 - Storage source corrections: getSetting returns the value, upsertLink returns the object, exportBackup closes connections (2026-11-30)

- **Status:** Accepted.
- **Context:** The P0.2 storage test suite (`tests/unit/storage.test.js`) failed on three assertions whose root cause was in the source, not the tests (tests are the source of truth): (1) `getSetting(key)` returned the whole `{key, value, updatedAt}` record from `store.get(key)` instead of `record.value`, so `storageAlert` saw an object where it expected `null` for a fresh DB and computed `NaN >= 7`, and `backupReminder` wrongly returned `false`; (2) `upsertLink`/`reconcile` returned the IDB `store.put()` key (the link id string) on the first call instead of the link object, so `first.id` was `undefined` and `reconcile is idempotent` failed; (3) `exportBackup` opened its two connections (`openEvalBeeClone`, `openEvalBeeRecords`) and never closed them, leaking connections and blocking `deleteDatabase()`.
- **Decision:** `getSetting` (`evalbee-clone.js`) awaits `store.get(key)` and returns `record ? record.value : undefined`. `upsertLink` (`evalbee-records.js`) now `await`s the `store.put` write and `return`s the built link object, so `reconcile` returns the object on every call (callers `storageAlert` and `initSettings` only read `.value`; the reconcile test reads `.id`). `exportBackup` (`backup.js`) now wraps the two exports in `try/finally` and `await`s `clone.close()` and `records.close()`.
- **Consequences:** The four P0.2 acceptance checkboxes it backs (both databases present, CRUD/migration/backup round-trip green, D-023 reconcile, backup-freshness banner) now have passing tests. Connection ownership convention confirmed: `Database.close()` exists and is the correct way to release a tracked connection.
- **Source:** Session 3 (P0.2).

### D-039 - P0.2 acceptance verified as 7 of 8; settings surfacing deferred to P0.4 (2026-11-30)
- **Status:** Accepted.
- **Context:** The P0.2 source layer already implements the stores, compact-reads encoding, image stores, version-stamped migration runner, freshness fields, reconcile pass and the navigator.storage helpers, but the P0.2 acceptance checklist had not yet been backed by green tests. The plan/04 §4.2 verification table requires: CRUD on all stores; v0->v1 migration test; navigator.storage.persist() mocked; JSON export/import round-trip to identical state; crash-between-steps reconcile; compact-reads round-trip.
- **Decision:** Added 9 tests to `tests/unit/storage.test.js` (23 storage tests, 27 across both suites). Roll uniqueness gained a positive count('links')/count('results') assertion so it is not an error-only test (README §5 DoD). Connection ownership confirmed again: afterEach owns every close; an imported backup's clone/records are pushed to the tracked list, not manually closed. One checklist item - "navigator.storage.persist() ... quota surfaced in settings" - is 1 of 2 parts: the storage-layer methods (requestStoragePersistence/queryStorage) are implemented and tested, but surfacing the quota in a settings view is a P0.4 shell concern (no shell exists yet), so the checkbox stays unticked until P0.4.
- **Consequences:** P0.2 is 7/8 criteria verified and gates green; it stays marked in progress on the work board until the P0.4 settings view exists, then that checkbox is ticked and P0.2 is set done.
- **Source:** Session 4 (P0.2).

### D-040 - i18n mechanism: flat dot-path catalogs, interpolation, and review-checklist enforcement (2026-11-30)

- **Status:** Accepted.
- **Context:** The plan/04 §4.3 spec calls for `t(key)` with dot-path keys, locale catalogs, `setLocale`/`getLocale`, a missing key that returns the key and logs once, an English catalog with a documented format, and a discipline that no view holds a literal user-facing string outside `t()` (enforced "by lint rule or review checklist from Sprint 2"). The spec's example key `nav.exam` is singular but the natural English for a list view is plural, and the mechanism had to avoid a fragile custom ESLint rule that could break the build.
- **Decision:** The mechanism is a single source module, `src/utils/i18n.js`, with zero runtime imports and a documented public API: `t(key, params?)`, `setLocale`, `getLocale`, `setCatalog`, `getCatalog`. Catalogs are FLAT objects keyed by dot-path strings (e.g. `'nav.exams'`); the leading dot-path segment is the feature namespace. `t(key)` returns `catalog[key]` when it is a string, otherwise returns the key itself and warns once per `${locale}:${key}` via a `Set` guard (never blank, never throws). `t(key, params)` interpolates `{name}` placeholders, leaving unknown placeholders intact so a missing param is never a crash. The English catalog `src/i18n/en.js` starts with ~20 strings across `app`/`nav`/`action`/`common` namespaces, each group prefixed by a comment, with the contributor format (flat dot-path map, strings only through `t()`, add as views need them, do not edit shipped keys mid-release) documented in its header. The `t()` discipline is enforced by a documented review checklist (plan/03 §3.4) plus a unit smoke test that asserts every key in the `en` catalog resolves to a non-empty string - not by a custom ESLint rule, which would be brittle and could fail the build.
- **Consequences:** Every UI string now flows through `t()`, so adding a language (P5.1) is a new catalog with the same keys. The smoke test and the once-log guard make a missing catalog key fail loudly at runtime instead of showing a raw key to users in production. The interpolation support means showing names/scores later does not require a mechanism change. The `console.warn` is an ESLint warning (not an error), so `npm run lint` stays clean.

- **Source:** Session 5 (P0.3).

### D-041 - P0.4 app shell: createApp controller, SPA router context, and settings view (2026-11-30)

- **Status:** Accepted.
- **Context:** The P0.4 work item (plan/04 §4.4) required a local app shell: a controller that opens IndexedDB, initializes settings, builds the UI host and router, boots the SPA, and exposes a bus + `routeTo`. The SPA router must lazy-load views via dynamic `import()`, emit `route:changed` with `{ pathname }`, support a `beforeEach` guard, render a 404 fallback, and stay framework-free. The settings view must render from the persisted settings and expose the language control.
- **Decision:** `src/app.js` holds the `App` class (`{ store, settings, bus, ui, router }`, with `bus = bus ?? new EventEmitter()`), `DEFAULT_SETTINGS` (`{ locale: 'en', theme: 'light', gradeBands: [{min:90,max:100,label:'A'}, {min:80,max:89,label:'B'}, {min:70,max:79,label:'C'}, {min:60,max:69,label:'D'}, {min:0,max:59,label:'F',pass:false} ], marking: {correct:4,wrong:-1,unanswered:0} }`), `updateSettings(patch)` (merge → persist `store.setSetting('settings', settings)` → apply locale/theme → emit `settings:changed`), the storage helpers (`requestStoragePersistence`, `storageAlert`, `toast`), `routeTo`, and `createApp({root,bus,store})` (opens DB, `initSettings`, reads settings, builds `UIHost` + `Router`, `navigate('/')`, `app.bus = bus ?? app.bus`). `src/app.css` carries CSS custom-property theme vars. `src/main.js` boots the shell and builds the top nav from the same route registry, delegating clicks to `router.navigate` and refreshing the active link on `route:changed`. `src/utils/router.js` (existing) is the SPA router; `src/utils/event-emitter.js` (existing) is the bus.
- **Consequences:** The router context (`ctx`) has no `app` field - views receive `this.app` from the constructor (arg 1), and guards read `ctx.routeName` / `ctx.pathname`, not `ctx.app`. Router routes are keyed by exact `pathname` (no partial matching); a guard returning a string redirects there; a string-returning guard is only allowed when a later route resolves. Tests must reset persisted settings in `beforeEach` (the shared store keeps the last `updateSettings` locale) and `setLocale('en')` before `createApp`, because `createApp` re-applies persisted settings. `t('settings.locale')` drives the language select's `aria-label`, so the select is `[aria-label]` in the catalog, not a hardcoded string.
- **Source:** Session 6 (P0.4).

### D-042 - P0.5 module wiring: canonical roll, catalogue schema, idempotent seed, records methods, self-test (2026-11-30)

- **Status:** Accepted. Realises D-034 (roll key and pluggable seed catalogue).
- **Context:** The P0.5 module layer (roll/catalogue/seed/records) had no green tests, and two behaviours had to be pinned.
- **Decision:** Roll key (`src/db/roll.js`) — `canonicalRoll` right-justifies numeric rolls to six digits (`ROLL_KEY_LENGTH=6`), throws `RollError` on non-canonical input with "exceeds 6 digits"; `mapRoll` maps a longer external ID through an `externalId` field (kept, never stripped) while deriving the canonical roll from the rightmost six digits; `isRollFormatMismatch` flags only payloads that cannot be mapped. Catalogue (`src/db/catalogue.js`) — `loadCatalogue` normalizes `{semesters:[{number,label,subjects:[{code,name}]}]}`, rejects structural violations and duplicate codes with `CatalogueError`; `validateDefaultCatalogue` enforces the default requirements. Seed (`src/db/seed.js`) — `ACADEMIC_START_YEAR=2024`, `cycleLabel` derives a July-June label (`2024-25`); `seedCatalogue` is idempotent (a second run changes nothing, exactly one teacher row); `seedDefaultCatalogue` runs the count check before writing; `bootstrapRecords` opens both databases. Records (`src/db/evalbee-records.js`) — added `putSession`/`getSession`/`getSessions`, `putSubject`/`getSubject`/`getSubjects`/`getSubjectsBySemester` (the `subjects` store now carries a `bySemester` index over `semesterNumber`), `putClass`/`getClass`/`getClasses`, and enrolment methods defaulting status to `ENROLMENT_STATUSES[0]` (`'enrolled'`) and returning the stored record plus a new `getEnrolment`; the byRoll unique index keys on `roll` + `studentId`. Self-test (`tests/unit/records.test.js`, 13 tests): roll canonicalization, catalogue loader/validate, seed idempotence (8 sessions/53 subjects, cycle label, one teacher), CRUD (sessions/subjects/classes/enrolment transitions), all green through `npm run test:unit` (5 suites, 62 tests).
- **Consequences:** The D-034 contract (six-digit canonical roll, externalId mapping, mismatch → identity-review item, pluggable catalogue of the same schema) is now implemented and tested. The remaining P0.5 acceptance criteria (seed from the real `pharmd_courses_by_semester.json`, SHA-256 in the Work_Log, register views, app.js mutations) stay open until the JSON is copied in and the views are built.
- **Source:** Session 8 (P0.5).

### D-043 - app.records wiring: open EvalBeeRecords in production, isolated null in tests (2026-11-30)

- **Status:** Accepted.
- **Context:** P0.4's `createApp` opened only `EvalBeeClone`; the register (P0.5) needs `EvalBeeRecords`, but the shared Vitest store persists across test files and a per-file IndexedDB connection would block `deleteDatabase` and leak across the suite.
- **Decision:** `src/app.js` imports `openEvalBeeRecords`, adds `this.records = null` to the `App` constructor, and `createApp` sets `app.records = store ? null : await openEvalBeeRecords()` — production opens the real `EvalBeeRecords` database, while the fake-store path (`store` truthy) gets `null` so the register and P0.4 shell tests stay isolated from a live IndexedDB connection. The `records` object is owned by whoever opens it; `createApp` does not close it (it lives for the app lifetime).
- **Consequences:** `app.records` is available to views via `this.records`; P0.4 shell tests (which pass a fake store) are unaffected, and P0.5's self-test owns its own `records` connection with a store-clearing `afterEach` (matching the proven `storage.test.js` pattern) so no connection blocks `deleteDatabase`.
- **Source:** Session 8 (P0.5).

### D-044 - P0.5 register views: six views seeded from the real catalogue JSON (2026-11-30)

- **Status:** Accepted. Closes D-042's remaining pending note (seed from the real `pharmd_courses_by_semester.json`, record its SHA-256 in the Work_Log, build the register views, verify app.js mutations); supersedes D-042 Consequences line 316 ("stay open until the JSON is copied in and the views are built").
- **Context:** P0.5's module layer (D-042) seeded from a schema-valid synthetic catalogue (8 semesters / 53 subjects) because `pharmd_courses_by_semester.json` was not in the package. The catalogue was then copied into `src/data/` as a read-only default and the six register views were built, so the last P0.5 acceptance criteria can be verified.
- **Decision:** The default catalogue ships read-only at `src/data/pharmd_courses_by_semester.json` (8 semesters / 64 subjects, July-June cycle labels `2024-25`), seeded via `seedDefaultCatalogue` (`src/db/seed.js:30`) -> `validateDefaultCatalogue` (8 semesters, 64 subjects, throws `CatalogueError` on mismatch) -> `seedCatalogue` (idempotent, a second run changes nothing, exactly one teacher row); `loadCatalogue` builds normalized copies so the input JSON is never mutated. The six register views (`src/views/register/`) render dashboard counts, a classes list, a class roster, the student register grid with a per-row status `<select>`, a profile, and subjects grouped into 8 semesters; the shared helpers (`registerPage`, `registerSubNav`, `section`, `emptyState`, `statusSelect`, `button`) live in `register-ui.js`. `tests/unit/register-views.test.js` (16 tests) renders all six views against a real fake-indexeddb store and asserts `toHaveLength(64)` for subjects, 8 semesters, CRUD via controller methods (`addStudent`/`addClass`/`addEnrolment`/`updateEnrolmentStatus`), enrolment status transitions, and seed idempotence.
- **Consequences:** P0.5 is fully complete - the real catalogue is the read-only source of truth and all six register views are green; happy-path tests now assert 64 subjects (was 53). SHA-256 of `pharmd_courses_by_semester.json` = 863A4DAB4D59ED4F6BFCBCD01B32DA9DED41980E8DBCF7CE18841AA9AD4BC9D8 is recorded in `Work_Log.md`, satisfying D-032/D-034. The count "53" in the earlier decisions (D-032 line 240, D-042 line 315) predates the real JSON and is corrected to 64 in this entry; D-034 (roll-key contract, D-042) and D-032 are not edited.
- **Source:** Session 9 (P0.5).

### D-045 - P1.1 answer-key CSV schema: blank answers kept, per-set negative on first row, numeric coercion model (2026-11-30)

- **Status:** Accepted. Closes the P1.1 core-engine acceptance criteria in `05-phase-1-core-grading.md` §5.2 (question bank, answer-key CSV, answer-set export/import) as a green foundational block ahead of the P1.2 Results Data Model and Backup.
- **Context:** `answer-key-csv.js` needs to import a key CSV where invalid questions carry a blank `answer` column, encode multi-set keys (A/B/C/D) plus a `negative` marking flag, and round-trip byte-for-byte; `parseCsvWithSchema` in `helpers.js` had to support blank required cells for exactly this column and coerce numeric values without corrupting answer strings. Three unit-test-found bugs drove the fix (drop-last-column `parseCsv` field-flush, `createKeySet` returning the key instead of the record, and required-only numeric coercion).
- **Decision:** Answer-set CSV columns are `[set, id, type, answerSheetColumn, answer, negative]` (`ANSWER_KEY_COLUMNS`); `serializeAnswerKeyCsv` writes the negative flag only on the first row of each set so later rows stay compact and `parseAnswerKeyCsv` restores it across the set. The `answer` column is intentionally optional (defaults to `''`) so invalid questions with a blank answer are preserved rather than rejected; `id`/`type`/`answerSheetColumn` are the required columns. In `parseCsvWithSchema`, presence (header must exist) and required (must exist and be non-empty) are distinct, and numeric coercion applies to the known numeric columns `id|number|questionNumber|answerSheetColumn|marks` plus any optional column whose value is numeric, but leaves required string columns (notably `answer`) untouched so a numeric answer like `42` stays a string.
- **Consequences:** Key CSVs round-trip byte-for-byte and include invalid/blank-answer questions; negative marking is preserved; the coercion model is general enough for the later question-bank CSV (P1.1 continuation) without over-coercing answer strings. Unit suite at 118 tests (10 suites), all green. The predecessor answer-key CSV sample is still not in the package, so D-032's "compare to the real predecessor format" remains open (verified against `05` §5.2.3, the spec's reference).
- **Source:** Session 10 (P1.1).

### D-046 - P1.2 result-record status gate lives in one service; attachment lifecycle; enumerated review-item reasons (2026-11-30)

- **Status:** Accepted. Closes the P1.2 results-data-model acceptance criteria in `05-phase-1-core-grading.md` §5.2: the result-record status/completeness rule is a single reusable gate, every export and report imports that one helper instead of re-deriving completeness, and `attachment` follows the D-023 pending/done lifecycle.
- **Context:** P1.2 must store graded results with identity, `reads[]` (compacted per D-025), `reviewItems[]` (with enumerated reasons), a `status` (`complete` / `pending-review`) and an `attachment` (`pending` / `done`). The spec requires that every export and report gates on completeness through ONE reusable helper, so the rule cannot be duplicated across services or lost inside the store.
- **Decision:** `src/services/results.js` is the single source of truth: `resultStatus(result)` returns `pending-review` while any review item's `state` is not `resolved` and `complete` otherwise; `resultIsComplete` wraps it as a boolean. `addReviewItem` normalizes an item `{reviewItemId, questionId, note, state, reason?}` against `REVIEW_ITEM_REASONS` and recomputes status in one step; `resolveReviewItem(id)` is idempotent on an unknown id. `createResult` defaults `attachment='pending'` and `reviewItems=[]`. `validateResult` enforces the identity fields, the `RESULT_STATUSES`/`ATTACHMENT_STATUSES` enums and the review-item reason enum. `attachment` moves `pending -> done` on the D-023 lifecycle. `reviewItems[]` reasons are the enumerated set (`ambiguous`, `marginal`, `disputed`, `manualOverride`, `incomplete`), which is PROVISIONAL per D-032 until checked against the predecessor's `scoring.js`.
- **Consequences:** Completeness semantics are centralized and importable by every export/report; the result record is complete for the data-model and backup checks of P1.2. The P1.2 spec's score / rank / percentile / grade fields are carried on the record and computed by P1.3 (scores) and P1.4 (rank, percentile, grade); they are out of P1.2 scope, so they are not computed here. Unit suite at 132 tests (11 suites), all green.
- **Source:** Session 11 (P1.2).

### D-047 - P1.3 scoring engine: partial-credit inference, invalid-unattempted max, and the invalid credit's scope (2026-11-30)

- **Status:** Accepted. Realises the P1.3 scoring-engine acceptance criteria in `05-phase-1-core-grading.md` §5.3 (outcomes table) and closes its self-test.
- **Context:** The P1.3 engine (`src/services/scoring.js`, `scoreResult`) had two latent bugs and one structural issue in the suite. (1) `scoreQuestion` only treated a question as multi-select when the key recorded `selection: 'multi'`; a key whose only signal that the answer is multi-option is a multi-character `answer` (e.g. `A;C`) never triggered PARTIAL_CORRECT because `keyOptions.size > 1`. (2) `aggregate` spread question copies into `rows` but stored original references in `countedSections`/`countedSubjects`, so the `rows.filter(... includes(row))` reference test was always false and section/subject/total counts were broken even without optional counting. (3) `total` was returned as the aggregate keyed by `''`, so `total.score` was `undefined`.
- **Decision:** In `scoreQuestion` (`scoring.js`), the multi test is `question.selection === SELECTION_MODES.MULTI || keyOptions.size > 1`; partial credit for a proper subset with no wrong option is `marks * k / n`, capped at `question.partial` when set, and the wrong-option rule (`!some(selected, o => !keyOptions.has(o))`) still rejects any option outside the key. In `scoreResult`, `countedSections`/`countedSubjects` store `question.id` strings and the two `includes` checks compare `row.questionId`, so the counting filter is correct with or without optional counting. `total` is extracted from the `''` bucket: `totals[''] ?? { score: 0, max: 0, attempted: 0 }`. A row carries `attempted = selection.length > 0`; in `aggregate`, an invalid-but-unattempted row is credited to score (`bucket.score += marks`) but excluded from `bucket.max` (`if (!(row.invalid && !row.attempted)) bucket.max += max`). Non-invalid questions always count toward `max`; invalid questions count toward `max` only when read.
- **Consequences:** The invalid credit is credited to every student's score (outcome 6, `05` §5.3) regardless of read status and is applied once per invalid question - this is what makes `tests/unit/scoring.test.js` assertion at line 330 (`total.score === 8`) and line 314 (`S1.score === 3`) both hold. The suite test "SUBJECTIVE ... contributes 0 to the total" was reworked: the original read only q6 and asserted `total.score === 0`, but q7 is invalid and is credited to all students, so the total was 1, not 0; the test now compares a q1-only read against q1+q6 and asserts they are equal, which isolates "the subjective answer adds zero" without depending on the invalid credit. All 26 scoring tests, 158 total vitest tests, 6 self-test assertions, and `npm run check` are green.
- **Source:** Session 12 (P1.3).

### D-048 - Display-layer rebrand to Zedu; retention of internal identifiers (2026-12-02)

- **Status:** Accepted. Implements the branding work package `WP-BRAND-001` from the audit programme (`AUD-BRAND-001`, Appendix H). Note on numbering: the audit programme and `D-036_BRANDING_REBRAND.md` refer to this rebrand as "D-036", but **D-036 is already used in this log** for "License audit scope" (see above). Per the append-only rule (never edit or renumber history) and programme §3.3 (report a contradiction rather than silently override), the rebrand is recorded here as **D-048**. All "D-036" references in the audit programme should be read as "D-048" where they concern branding.
- **Context:** The application was built under the working name "EvalBee Clone". The owner established the final product brand as **Zedu** (Z for Zubair, edu for education). The name appears in two categories: user-facing display strings (safe to change) and internal identifiers baked into persisted data or printed artifacts (dangerous to change). D-026 makes template IDs (`EVB-S25`…`EVB-S200`, `EVB-M300/400/500`) and the QR payload token `EVB1` immutable; D-023 makes the `EvalBeeClone` / `EvalBeeRecords` database names load-bearing (migration runner, reconcile). Printed sheets cannot be recalled.
- **Decision:** Rebrand to **Zedu at the display layer only**; retain every internal identifier. Introduced `src/utils/branding.js` exporting `BRAND` (`NAME`, `FULL_NAME`, `TAGLINE`, `OWNER`, `FOOTER`, `SHORT_NAME`), `PRESET_DISPLAY_NAMES`, and `presetDisplayName(id)`. Updated `t()` catalog values (`app.name` → "Zedu", `app.tagline`), `public/manifest.json` (`name`/`short_name`/`description`), `index.html` (`<title>`, description, favicon + apple-touch-icon links), the app icon (`public/icon.svg`, added a Z monogram), the top-nav brand link (reads `BRAND.NAME`), the sheet preset labels (`presetDisplayName(id)`), and PDF report/result-card footers (read `BRAND.FOOTER`). **Not changed:** IndexedDB database names `EvalBeeClone`/`EvalBeeRecords`; QR token `EVB1`; template IDs `EVB-S*`/`EVB-M*`; template register keys; backup format; file names; CSS class prefixes; Workbox cache names; npm package name; persisted string values. Report data/layout/CSV/Excel/JSON/backup formats are unchanged — only a footer text line was added to the PDFs.
- **Consequences:** The user-facing brand is Zedu across the app, install prompt, reports and result cards; future rebrands are a one-file change. Existing data, printed sheets, immutable template contracts and the reconcile pattern are untouched. A pre-rebrand backup restores unchanged. `npm test` 6 suites / 1572 assertions, `npm run lint` clean, `npm run check` 51 modules, `npm run build` green, `npm run check-licenses` 658 components (js-aruco2 is MIT). Rebrand assertions added to `tests/views-selftest.js` assert the Zedu value appears and fail if reverted (mutation-sensitive).
- **Source:** Session 13 (audit remediation + `WP-BRAND-001`).
### D-049 - Phase 3 robustness: shipped initial parameters pending corpus calibration (2026-12-02)

- **Status:** Accepted. Implements P3.1-P3.5 (adaptive/Sauvola thresholding, CCIMBGI cross-check, hybrid fill metric, capture gates, robustness harness).
- **Context:** Phase 3 adds local thresholding, the dual binary-grayscale cross-check, the four-signal hybrid mark metric, six capture gates, and the robustness harness. Several parameters in the spec are explicitly corpus-calibrated (Sauvola window, blur Laplacian threshold, CCIMBGI grey ratio, hybrid signal thresholds). No physical real-sheet corpus exists yet (P2.10 deferred), so these ship at documented initial values.
- **Decision:** Ship with the following initial values, all recorded in Appendix A and flagged for corpus calibration: Sauvola k=0.34, R=128, window=21 px; adaptive mean C=8; CCIMBGI grey ratio=0.75; hybrid ring-contrast min=20, stroke fraction min=0.25, smudge contrast max=15; blur Laplacian variance floor=100 (provisional, no synthetic value per Appendix A). Thresholding dispatch: uniform->Otsu, spread 40-60->adaptive-mean, >60->Sauvola; degenerate Otsu retries Sauvola once (no silent loop). Distortion/curl in the harness are measured as flagged-or-correct (non-planar routing), never silent errors (D-028).
- **Consequences:** Synthetic harness targets met and recorded: clean 100 percent, degraded mean 98.33 percent (>=98), degraded mean review 1.67 percent, degraded mean silent error 0.000 percent (<=0.5) on a 60-mark synthetic sheet (seed 20261202). These are synthetic-only; the real-sheet corpus gate (P2.10, D-028) still blocks the v1.0 release sign-off. Each corpus-driven change to any of these values will be a new DECISIONS record + Appendix A update.
- **Source:** Session 23 (P3.1-P3.5).

### D-050 - ArUco marker rendering corrected to match js-aruco2 dictionary (P2.10 round-trip blocker) (2026-12-02)

- **Status:** Accepted. Fixes a critical defect found while preparing the P2.10 real-sheet corpus.
- **Context:** The sheet renderer (P2.2) generated ArUco corner markers with a hand-rolled 5x5 encoding (custom parity + bit=1 drawn as black). The detector (P2.4) uses js-aruco2's ARUCO dictionary, where the corner codes are specific 25-bit values and a bit of '1' is a WHITE inner cell on a BLACK border with a white quiet zone (per AR.Dictionary.generateSVG). The two did not match: a synthetic render->detect probe recovered a spurious id (989) instead of 0-3. Consequence: a printed sheet would never register, so the entire scan pipeline was dead on real output despite green unit tests (which had encoded the wrong assumption).
- **Decision:** Render markers 0-3 from the authoritative js-aruco2 ARUCO dictionary codes (0x1084210, 0x1084217, 0x1084209, 0x108420e), with correct polarity: black 1-cell border, white inner cells for bit '1', white quiet zone. Keep generateArucoInnerGrid's 5x5 '0'/'1'-string API; ids >=4 fall back to the legacy generator (documented limitation; the four corner markers only use 0-3). computeArucoParity retained (deprecated) for API compatibility.
- **Consequences:** End-to-end verified: a real A4 sheet rendered by the app at 2480x3508 (EVB-S25 preset) now detects all 4 corner markers (IDs 0,1,2,3) via js-aruco2 in a headless Chromium run. A dedicated round-trip self-test guards this. This was the single critical blocker for P2.10 (physical-sheet accuracy now measurable); the rest of P2.10 remains the owner's field collection.
- **Source:** Session 24 (P2.10 preparation).

### D-051 - OMR answer grid rebuilt as real A/B/C/D layout; shared grid origin (P2.10 blocker #2) (2026-12-02)

- **Status:** Accepted. Fixes a second critical defect found while preparing printable sheets for P2.10.
- **Context:** The renderer drew ONE bubble per question in a 10-wide grid (columns labeled A-J) — not a multiple-choice sheet with A/B/C/D option bubbles per question. Worse, the renderer drew the question grid at y=2256 (below three numeric digit blocks) while the reader sampled at y=591 (QUESTIONS_ZONE_TOP_PX): a 1665 px mismatch. So a printed sheet was neither fillable as MCQ nor readable at the right location.
- **Decision:** Introduce a canonical OMR layout in sheet-geometry.js: getOmrBubbleLayout({zoneLeft,zoneTop,questionCount,optionsPerQuestion,questionsPerBand}) returns one bubble per (question,option) with absolute centres (default 4 options A-D, 6 answer-boards per band). Add getQuestionsZoneTopPx(preset) as the single source of truth for the grid origin (accounts for numeric blocks). The renderer draws this layout; the reader samples the SAME layout via the SAME origin. Numeric blocks stay for NUMERICAL/DECIMAL exams; pure-MCQ corpus sheets use blockCount 0.
- **Consequences:** Verified end-to-end in headless Chromium: filling Q1=B, Q7=C, Q25=A on the real EVB-S25 preset (grid at y=2256) reads back exactly, status complete, 0 review; same for a clean MCQ preset. All 100 option bubbles render with full rings and unique centres; the 4 corner ArUco markers detect. Unit suite 17/17 green (geometry 115 assertions incl. new OMR-layout guards). This unblocks generating fillable, readable sheets for the P2.10 corpus.
- **Source:** Session 25 (P2.10 preparation #2).

### D-052 - Sheet layout revision v2: QR in-page, labelled candidate ID, labelled set/digit columns, adaptive row pitch (2026-12-02)

- **Status:** Accepted. Responds to the external sheet audit (production-readiness review).
- **Context:** The audit found (Critical) the QR clipped off the right page edge, candidate identification unclear/unlabelled, set-code circles unlabelled, and roll digit columns incompletely labelled; (High) marker orientation rules need validation; (Medium) excessive whitespace and footer near the edge.
- **Decision:** Revise renderSheet to a safe printable frame inside the ArUco corner reserves. (1) QR is sized from its actual module count to fit (~28 mm incl. quiet zone) and anchored to the safe right edge — verified inside the 2480 px page (was ~525 px off-page). (2) Candidate ID: explicit "NAME" write-in line, "SET" with A/B/C/D labelled+instructed bubbles, and a "ROLL NO. (fill one bubble per column)" block where EVERY column 0–9 is labelled. (3) Answer grid uses CONTENT_LEFT_PX (inside reserve), 5 questions per band, and an ADAPTIVE row pitch that spreads rows to use the page for sparse sheets and compacts for dense ones (25 Q -> ~196 px pitch; 200 Q -> ~59 px). Renderer and reader share getOmrBubbleLayout + getQuestionsZoneTopPx (HEADER_BOTTOM_PX based), so print==read. (4) Bubble size kept at 4 mm (standard, adequate); enlarging was deferred because it risks grid overflow on 200-question presets.
- **Consequences:** Verified: QR fully inside page; NAME/SET/ROLL present; all 0–9 and A/B/C/D labels present; 4 ArUco markers detect on the regenerated sheet; fill->read round-trip (Q1=B,Q7=D,Q13=C,Q25=A) exact with status complete; corpus-gate on an all-A synthetic sheet = 100 marks / 100% / 0% silent / PASS. Stale sheet-preset-audit ArUco checks (numeric-grid assumption) rewritten for the D-050 string/dictionary grid — check-sheet-print 120/120 green. Full suite 17/17 green.
- **Open (owner/corpus):** true marker orientation/registration and real-scan accuracy are validated only by the P2.10 physical print-and-scan gate; the audit's visual review does not substitute for that.
- **Source:** Session 26 (sheet audit fix).

### D-053 - Metadata M01 data model, additive migration v3, occurrence allocation (2026-12-02)

- **Status:** Accepted. Stage 3a of the universal-sheet metadata directive.
- **Context:** The sheet must be reusable across exams; exam-specific values (type, number, subject, class/semester, section, date, paper set) are captured on the physical sheet and decoded, not stored in the QR. The existing DB (schema v2) had xams (name/maxMarks/classId only) and 
esults; no exam-type categories, no metadata snapshot, no occurrence allocation.
- **Decision:** Additive migration to schema v3. New xamTypes store {code:1-9, label, createdAt} seeded (idempotently, after open) with 1=CATS, 2=Class Test, 3=Midterm, 4=Final, 5=MOC, 6-9 teacher-defined. xams gains schemaless metadata fields (xamType, examNumber, subjectCode, classSemester, section, examDate, paperSet, examCode, recordId, cancelled, createdAt) with no store change needed (IDB stores objects). 
esults gains metadata snapshot and metadataCorrections[] audit array. Occurrence allocator 
extExamNumber(type) returns the smallest unused 0-99 **including cancelled exams** (numbers never recycled). cancelExam sets cancelled:true without deleting. New src/utils/exam-metadata.js holds M01 constants + pure validators (dates incl. leap years, codes, ranges, exam-code builder). Old v2 rows remain readable untouched.
- **Consequences:** v2->v3 migration tested with fake-indexeddb: legacy exam + result preserved (reads expanded), examTypes created+seeded idempotently, labels editable without duplication, occurrence numbers never recycled after cancel, metadata snapshot + correction audit stored, date/code validation correct. Real browser verified: DB v3, 9 types, 0 page errors. Full suite 18/18 green, lint clean, 67 modules.
- **Source:** Session 27 (Stage 3a).

### D-054 - Metadata M01 sheet geometry, renderer blocks, ZEDU QR + jsQR decoder (2026-12-02)

- **Status:** Accepted. Stage 3b of the universal-sheet metadata directive.
- **Context:** The sheet needed the 162 metadata bubbles laid out, a template-only ZEDU QR, and a decoder to read that QR. The old QR carried examId (EVB1;t=..;x=..) and there was no QR decoder at all (scanning used only ArUco markers).
- **Decision:** Added src/services/metadata-geometry.js as the single source of truth for M01 block/bubble pixel positions (Option B: PaperSet 26, ExamType 9, ExamNo 20, ClassSem 12, Section 26, Date 39 restricted-tens, Subject 30 = 162; 3.5mm bubbles at 4.5mm pitch; all 7 blocks pack into one row). Added getAnswerGridTopPx(preset) so the renderer and reader share ONE answer-grid origin below the metadata zone. Renderer draws all metadata blocks with titled labels and bubbles, pre-fills optional preview values, and prints the template-only payload ZEDU|<templateId>|V01|Q<count>|ABCD|M01. Installed jsqr (Apache-2.0, D-016 compliant) and added src/services/qr-decode.js (parseZeduPayload, decodeSheetQr) with strict validation (app id, field count, template/version/question/options/schema patterns, supported schema set). Removed the obsolete A-D SET block from the sheet (Paper Set A-Z is a metadata block now); retained Aruco markers, roll grid, NAME.
- **Consequences:** Verified end-to-end in headless Chromium: rendered sheet's QR decodes via jsQR to ZEDU|tpl-EVB-S25-v1|V01|Q25|ABCD|M01 and parses ok; answers fill+decode exactly (Q1=B,Q7=D,Q13=C,Q25=A, complete, 0 review) using the shared origin; all 162 metadata bubbles inside the safe frame; content within 18mm margins. Full suite 19/19 green (incl. new metadata-geometry 37 assertions); lint clean; 69 modules; check-sheet-print 120/120; build green. 3.5mm metadata size remains prototype pending Stage 5 print-and-scan.
- **Source:** Session 28 (Stage 3b).

### D-055 - Addmen-style universal sheet family (tpl-ADM-S50/S100/S150/S200) (2026-12-02)

- **Status:** Accepted. Implements Zedu_OMR_Bubble_Sheet_Templates_Master_Specification_v4 as an ADDITIVE template family, isolated from the existing EVB-* / M01 sheets.
- **Context:** Four new professional sheet templates (50/100/150/200 questions, all A-D) are required, following one engine + four declarative configs, with a coordinate map generated from the same geometry used to draw. Owner overrides: (a) roll number is 5 digits on all templates (spec said 10/8) -> 50 roll bubbles; (b) institution name and logo are captured in the exam profile (to be wired in Stage 3d).
- **Decision:** Added src/services/adm-sheet.js (ADM_TEMPLATES configs + buildAdmGeometry single-source-of-truth: content frame 401..2079 / 118..3390, answer bubble 47px pitch 49, identity bubble 41px pitch 53, digit order 1-9,0, column-major ordering, group-aware row pitch with 18px group gap, QR payload ZEDU|tpl-ADM-S*-v1|V01|Q<n>|ABCD|M00) and src/services/adm-renderer.js (draws only from the geometry manifest; ArUco markers 0-3; header/compact-three-section; roll grid 5 digits; test ID 3 digits on S50/100/150, none on S200; candidate fields; instructions; answer grid; QR). No changes to existing EVB templates, renderer, scanner, or DB.
- **Consequences:** All four templates generate valid geometry: S50 200/S100 400/S150 600/S200 800 answer bubbles, roll 5x10=50 each, S200 testId 0, all bubbles inside frame. Verified in headless Chromium: all four render at 2480x3508, 4 ArUco markers detected (0,1,2,3), QR decodes to the correct template-only M00 payload. tests/adm-sheet-selftest.js 67 assertions. Full suite 20/20 green; lint clean; 71 modules; build green. Previews in tmp-adm/.
- **Pending (next stages):** institution name/logo fields in exam profile UI (Stage 3d); register ADM templates in the sheet selector; export coordinate maps (per spec §16); scanner integration to load the selected template map (Stage 3c); physical print-and-scan.
- **Source:** Session 29 (v4 sheet family, part 1).

### D-056 - ADM templates registered, coordinate maps exported, institution profile fields (2026-12-02)

- **Status:** Accepted. Continues the v4 Addmen family (D-055).
- **Context:** The four ADM templates needed to be selectable in the UI, their coordinate maps exported/validated, and the institution name/logo captured in the exam profile and printed on the sheet. The QR parser accepted only M01; ADM uses M00.
- **Decision:** Added src/services/sheet-templates.js (unified facade: listTemplates() = 8 EVB + 4 ADM; renderTemplate() dispatches EVB via sheet-renderer and ADM via adm-renderer; getTemplateMap() for ADM). sheets-view now lists all 12 templates and renders through the facade (EVB 2-up preserved; institution name/logo read from the active exam). Added scripts/export-adm-maps.mjs -> docs/omr-maps/*.map.json with map validation (question continuity, ABCD, roll 10 rows, S200 no testId/no ABCDE). exam-form-view gained Institution Name + Logo fields (logo <=512KB, stored as data URL on the exam); adm-renderer draws the logo in the header/compact identity area. qr-decode now accepts M00 and M01.
- **Consequences:** Verified in headless Chromium: all 12 templates render at 2480x3508, each QR decodes to the correct template+schema (EVB=M01, ADM=M00), 4 ArUco markers detected, 0 page errors. Maps exported and validated for all four ADM templates. Full suite 20/20 green (adm-sheet 67, metadata-geometry 41); lint clean; 72 modules; check-sheet-print 120/120; build green.
- **Pending:** scanner to load the selected template map and decode ADM answers/roll/testId (Stage 3c); full metadata profile fields UI (type/number/subject/class/section/date/set); physical print-and-scan validation.
- **Source:** Session 30 (v4 family, part 2).

### D-057 - ADM family reconciled with spec v4; map-driven scanner + geometry-driven renderer; 5-digit roll override retained (2026-12-02)

- **Status:** Accepted. Continues the Addmen-style family (D-055/D-056) and implements spec v4 §14-§19 (shared geometry, map-driven scanner, collision/identity validation) while keeping the owner's roll-number decision.
- **Context:** A fresh audit against `Zedu_OMR_Bubble_Sheet_Templates_Master_Specification_v4.md` found most of the family already built (geometry, renderer, facade, maps, M00 QR, ArUco markers). The remaining gaps were: (a) the renderer re-derived headings/question-number positions instead of reading them from geometry; (b) no map-driven scanner existed (Stage 3c); (c) geometry validation did not enforce the answer-bubble total, row-pitch floor, cross-column D/question-number collision, identity-grid invariants, or the S200 800-bubble contract; (d) no automated preview export. **The owner directed that the roll number remains 5 digits on every template**, overriding the spec's 10/10/10/8.
- **Decision:** Keep ROLL_NUMBER_DIGITS = 5 (owner override, now explicitly documented and locked by tests). Extend `adm-sheet.js` so the single geometry object carries: per-column heading bands, right-aligned question-number anchors 12 px left of A, column collision bounds, and digit write-in boxes aligned to the columns; add a derived answer-bubble count, a >=49 px row-pitch floor, a horizontal collision check (D bubble vs next column's question-number reserve), identity-grid validation, and an explicit S200 invariant (800 bubbles, no Test ID). `adm-renderer.js` now draws headings, question numbers and write-in boxes from that geometry and adds the spec §10.3 Correct/Wrong marking-example strip (decorative only, never in a bubble map). New `adm-reader.js` is the scanner contract: resolve template from the M00 QR, fit the scan->template homography from the four corner ArUco markers, sample each map bubble centre, route answers through `mark-confidence`, and decode Roll Number/Test ID from explicit map digit values. Missing markers, unreadable/no QR, or wrong schema route to review (never a silent blank). `export-adm-maps.mjs` re-validates the map against the same invariants.
- **Consequences:** Print and scan share one geometry source (no duplicated coordinate formulas). Tests: `adm-sheet-selftest` 109 assertions, new `adm-reader-selftest` 31 assertions (full S50 read of answers + roll `12345` + test id `789`; S200 reads 200 questions and no test id; blank sheet stays safe). Full gate green: 21 suites / 1193 assertions, lint 0 errors, 73 modules, build green (32 precached), maps re-exported. Preview tool `npm run preview-adm` writes tmp-adm/*.png. **Physical print-and-scan remains `SCANNING_NOT_YET_VALIDATED`** — the geometry/map/QR/marker checks are automated, not physical evidence.
- **Source:** Session 31 (ADM spec-v4 reconciliation).

### D-058 - One-page A4 sheet PDF export + automated ADM validation report (2026-12-02)

- **Status:** Accepted. Completes the spec §20 PDF deliverable and the spec §25 automated validation deliverables for the ADM family.
- **Context:** Sheets were exportable only as PNG and printed via a popup; spec §20 requires a one-page A4 portrait PDF to print at 100%/Actual Size. Spec §25 requires per-template automated geometry/PDF/QR/marker/map validation with explicit status labels.
- **Decision:** Add `src/services/sheet-pdf.js` (jsPDF; A4 portrait; raster placed edge-to-edge because the app's pipeline renders a 300-DPI canvas — the documented raster-intermediate path of spec §19.6) and an "Export PDF" button in `sheets-view.js`. Add `scripts/validate-adm-templates.mjs` (`npm run validate-adm`) which drives the real renderer, QR generator and js-aruco2 through headless Chromium and asserts, per template: geometry, 2480x3508 page, QR decode (schema M00, options ABCD, correct template id), marker detection (ids 0-3), and map bubble counts; it prints the spec §25.1 labels and never emits SCANNING_VALIDATED without physical evidence.
- **Consequences:** Sheets now export as true A4 PDFs from the UI. Validation is reproducible (`npm run validate-adm`): currently PASS on S50/S100/S150/S200; statuses show SCANNING_NOT_YET_VALIDATED. Tests 22 suites / 1204 assertions; lint 0; 74 modules; build green.
- **Source:** Session 32.

### D-059 - Scan decoding wired: QR dispatcher, RGBA fix, render->scan round-trip proof (2026-12-02)

- **Status:** Accepted. Completes ADM Stage 3c end-to-end (a captured sheet now decodes to answers + identity), on top of D-057/D-058.
- **Context:** The ADM reader existed and was unit-tested, but (a) the scan view only captured a still and deferred decoding, and (b) adm-reader sampled imageData.data as grayscale — real browser ImageData is RGBA, so a live capture would sample wrong bytes. There was no schema dispatcher and no end-to-end render->scan proof.
- **Decision:** `adm-reader.js` normalises input with `sheet-intake.toGrayscale()` before sampling. New `src/services/scan-decoder.js` decodes the sheet QR and dispatches: schema M00 -> map-driven `readAdmSheet`; unidentified QR or non-M00 schema returns `ok:false` with an enumerated review item (never a silent blank). `scan-view.js` now runs `decodeSheet()` on each captured still and records READ / REVIEW / FAILED plus the decoded roll on the session sheet. The validation script adds a SCANNER_RENDER_ROUNDTRIP check that renders, paints a known answer/roll/test-id pattern, decodes through the real path, and compares every answer.
- **Consequences:** Scanning is functionally wired end-to-end for ADM sheets and provable without paper. Tests: `scan-decoder-selftest` (18), adm-reader (31), adm-sheet (109). Full gate: 23 suites / 1222 assertions, lint 0, 75 modules; `npm run validate-adm` PASS on all four templates including the round-trip. This is a software round-trip, **not** physical scan validation — that remains `SCANNING_NOT_YET_VALIDATED`.
- **Source:** Session 33.

### D-060 - Scan->grade->result bridge; end-to-end scoring round-trip (2026-12-02)

- **Status:** Accepted. Closes the spec §34 requirement that the PDF, map, scanner interpretation and the answer-key/scoring workflow be consistent (the finished feature is not "a good-looking PDF").
- **Context:** `scoreResult` returned `{outcomes, sectionTotals, subjectTotals, total}`, while the results views read `totalScore / maxMarks / percentage / grade / sectionScores / subjectScores / questionScores / reviewItems / status`. There was no adapter, and the scan view did not persist a graded result. Also, a persisted keySet is a single set object, but `scoreResult` expects an array of sets or `{sets:[]}` — feeding the DB record directly scored zero.
- **Decision:** Add `src/services/grade-scan.js` (`buildResultFromScan`): normalises the keySet, calls `scoreResult`, computes total percent + grade via `ranking.js`, maps section/subject/question totals and review items into the result-record shape, and sets status via `results.resultStatus` (so unresolved review keeps `pending-review`). `scan-view.js` now grades and persists via `app.saveScanResult()` after a successful decode when scanning from an exam context. The validation script adds SCORING_ROUNDTRIP: a painted pattern matching the key must yield full marks / 100% / complete.
- **Consequences:** A scanned sheet now flows print -> scan -> decode -> grade -> result view. Tests: `grade-scan-selftest` (26). Full gate: 24 suites / 1248 assertions, lint 0, 76 modules, build green; `npm run validate-adm` PASS on all four templates incl. scan and scoring round-trips. Software-proven only; physical print-and-scan remains `SCANNING_NOT_YET_VALIDATED`.
- **Source:** Session 34.

### D-061 - Teacher/academic context integration, Phases 1-4 (2026-12-02)

- **Status:** Accepted. Implements EVALBEE_V2_TEACHER_ACADEMIC_INTEGRATION_PLAN.md Phases 1-4 (data layer, teacher profile UI, academic search/select, exam context snapshot). Phase 5 (external dataset import) is explicitly NOT approved and remains deferred per plan §11/§17.
- **Context:** The plan adds a local teacher profile, multiple institutions, reusable teaching assignments, a reusable accessible search/select, and an additive exam context snapshot — without touching OMR, scoring, ranking, or the student register. The session also found a pre-existing bug: `main.js` built nav links but never appended them, so only the brand link rendered.
- **Decision:** (1) EvalBeeRecords v2->v3 additive migration adds `institutions` and `teachingAssignments` stores (indexes `byInstitution`, `byTeacher`); existing stores/rows untouched. Teacher record gains displayName/role/designation/optional email+phone/preferences with createdAt preserved and schemaVersion 3. Institutions carry normalizedName + verificationStatus/provenance defaults; assignments require an institutionId, default teacherId `teacher-primary`, and hold a flexible `academicContext`. All mutations are controller methods (`app.js`); views never touch IndexedDB. (2) `/teacher/profile` (distinct from `/register/profile`) provides profile edit + institution add + assignment add. (3) `academic-search.js` is a pure, deterministic tiered ranker (exact>prefix>token-prefix>substring>conservative edit-distance<=1) with a bounded Levenshtein; `academic-autocomplete.js` is an ARIA combobox that never commits a highlight — only explicit Enter/click (or an explicit custom value). (4) Exam form gains an optional assignment selector that prefills (never locks) and stores an immutable creation-time `contextSnapshot` (stable ids + display labels); ordinary edits preserve the existing snapshot unless a new assignment is explicitly selected; profile-assisted creation via `?assignmentId`. `classId` and all legacy exam fields remain.
- **Consequences:** Teacher/institution/assignment data persists and survives backup/restore; legacy v2 databases upgrade with rows intact; exams can be created directly (no profile required) or via an assignment. Tests added: teacher-academic-db (37), academic-search (33), exam-context (24); route invariant in views-selftest. Full gate: 27 suites / 1349 assertions, lint 0, 79 modules, build green; headless smoke of profile-create and exam-create-with-context passes with 0 page errors. The nav-link bug fix restores every top-nav destination.
- **Source:** Session 35.

### D-062 - Backup import validation + router view-stacking fix (2026-12-02)

- **Status:** Accepted. Completes integration Phase 6 hardening (plan §10.3) and fixes a critical pre-existing routing defect found during the regression sweep.
- **Context:** `importBackup` restored tables with no validation, so a malformed backup (duplicate ids, dangling institution/teacher references) could corrupt the records DB mid-restore. Separately, the regression sweep showed every route displaying the first-loaded view's `h1` ("Dashboard") because `Router._destroyCurrent()` destroyed the view object but never removed the DOM node it had appended — views that don't assign `this.root` leaked and stacked.
- **Decision:** (1) Add pure `validateBackupTables(tables, {keyPaths, allowDangling})` to `backup.js`: checks each store is an array, each row has its key, no duplicate keys (honouring per-store keyPaths e.g. `examTypes.code`), and every declared foreign reference resolves (assignment→institution/teacher, enrolment→student, student→class). `importBackup` runs it for every database BEFORE any `restore()`, aborts on any problem, and throws `Error('Invalid backup: N problem(s)')` carrying `.problems`. (2) `Router.navigate`/`_renderNotFound` record the appended `node` on `_current`; `_destroyCurrent` removes it (in addition to `view.destroy()`), so exactly one view is mounted at a time.
- **Consequences:** Invalid backups are rejected untouched (verified with fake-indexeddb: seeded institution survives, bad rows absent). Backups that predate the new stores still import (absent target stores skip reference checks). Tests: backup-validation (23), backup-import-reject (11). Browser sweep: Home/Register/Exams/Teacher/Settings each show one correct view, 0 page errors. Full gate: 29 suites / 1383 assertions, lint 0, 79 modules, build green.
- **Source:** Session 36.

### D-063 - Phase 5 external dataset assessment: DO_NOT_IMPORT (2026-12-02)

- **Status:** Accepted. Completes integration Phase 5 (dataset assessment) as an assessment only — no import.
- **Context:** The plan (§11/§17) makes import conditional on explicit approval after verifying target scope, structure, integrity, and licence/redistribution rights. The candidate `zedu_education_master_dataset_v3.json` (release 3.0.0) was supplied for evaluation.
- **Decision:** Assessed with a reproducible read-only tool (`npm run assess-dataset` → `scripts/assess-education-dataset.mjs`) and documented in `docs/phase5-dataset-assessment.md`. Findings: 76 boards (PK 35/IN 41), 33 sources, 62 subjects, 768 taxonomy nodes, 768 search records, 46 grade/288 board aliases; zero duplicate ids and zero unresolved board sourceIds, but **32 unresolved `subjectRef` values across 65 search records**; **0 of 64** subject-name overlap with the app's Pharm.D. catalogue; and **no licence/redistribution wording** anywhere in the file. Recommendation and decision: **DO_NOT_IMPORT** — relevance, integrity, and licence each independently block it. The dataset remains a design reference for search UX only; no records are copied.
- **Consequences:** No risk to existing data; the school/board dataset is explicitly out of scope for the pharmacy catalogue. Revisit only if (1) a licence + redistribution permission is established, (2) the 32 dangling subjectRefs are repaired/mapped, and (3) a concrete school/board requirement is approved as its own import change with a rollback test. Tests: `dataset-assessment-selftest` (16) exercises both recommendation branches on synthetic data. Full gate: 30 suites / 1399 assertions, lint 0, 79 modules, build green.
- **Source:** Session 37.

### D-064 - Router navigation-token guard for redirect-during-render (2026-12-02)

- **Status:** Accepted. Fixes a navigation defect found in the final production smoke sweep.
- **Context:** The final smoke of the built bundle showed views stacking on the redirect routes: /sheets and /results with no `examId` call `app.routeTo('/exams')` inside `render()`, and /teacher/profile and /settings accumulated behind them. The nested `navigate('/exams')` began before the outer `navigate('/sheets')` had recorded `_current`, so both appended; the earlier `_destroyCurrent` then also raced the newer view.
- **Decision:** Add a monotonic `_navToken` to `Router`. Each `navigate()` increments and captures a token at start; after the component renders it re-checks `navToken === this._navToken` and, if superseded, abandons without appending. `_destroyCurrent()` is likewise only run when this navigation is still current. This makes redirect-during-render deterministic: the newest navigation owns the DOM.
- **Consequences:** In the built bundle every route now mounts exactly one view (verified: 8/8 routes, 0 page errors), and redirect routes correctly land on /exams. Existing navigation still destroys the previous view and removes its node (D-062). Regression: `tests/router-nav-selftest.js` (jsdom). Full gate: 31 suites / 1403 assertions, lint 0, 79 modules, build green, sheet-print 120/120, validate-adm PASS.
- **Source:** Session 38.

### D-065 - FLAG (deferred): teacher guide + automatic TEST ID from exam profile (2026-12-03)

- **Status:** Deferred / Planned. Recorded now so it is not lost; NOT yet implemented.
- **Context:** Batch scanning works best when every sheet for the exam shares one TEST ID, and the numeric SET# (01-99) selects the scrambled answer key. The reader already: (a) reads Set and Test ID from each ADM sheet; (b) in quick-scan, learns the batch TEST ID by majority, scopes keys to that exam, grades by Set, and flags mis-written Test IDs (D-06x key-selection + batch context). Teachers still have to align tests by hand.
- **Decision (planned, later):** (1) Provide an in-app teacher guide for filling/scanning (which boxes to fill, one bubble per item, the SET/Test ID semantics, batch behaviour). (2) Automatically assign/print the TEST ID from the exam profile the teacher sets (e.g. derived from exam type + exam number + date), so sheets for an exam share a predictable Test ID without manual entry; the exam-bound `/scan` path should also pre-seed the expected TEST ID from the exam profile rather than only inferring it.
- **Consequences:** None yet (deferred). When implemented, prefer reusing `key-selection.js` batch context and the exam-metadata builders (`buildExamCode`, `normaliseTestId`). Existing behaviour is unchanged and remains correct without this feature.
- **Source:** Session (S150 verification), owner request to flag for later.

### D-066 - FIX: INCORRECT answers earn 0 (minus `negative` when on), not full marks (2026-12-03)

- **Status:** Accepted. Corrects a scoring defect found while building the real-test package.
- **Context:** `markForIncorrect` returned `marks - negative`. With negative marking OFF this credited a wrong answer with the question's FULL marks, contradicting the spec (05 §64: "INCORRECT: ... minus `negative` when the set's negative-marking flag is on, otherwise 0"). The existing `grade-scan-selftest` had encoded the buggy behaviour (wrong → `4-1=3`). This made "wrong answers" nearly free and would invalidate any expected-score verification.
- **Decision:** `markForIncorrect(question, keyNegative)` returns `roundMarks(-(keyNegative ? negative : 0))` — i.e. 0 normally, `-negative` when the set enables negative marking. Removed the unused `marks` parameter at both call sites (numeric + choice). Updated `grade-scan-selftest` negative-marking case to the spec: correct `+4`, two wrongs `-1` each => total **2**, wrong marks **-1**.
- **Consequences:** Wrong answers now correctly score 0 (or a penalty). `totalScore`/`percentage`/grade derive from the aggregate and follow automatically; item-analytics uses outcome booleans (unaffected). Full suite stays green (32 suites). Real-test ground truth (`scripts/make-real-test.mjs`) now verifies PASS against the engine: 15 sheets score 200,198,...,172 on a 200×1-mark exam.
- **Source:** Session (real-test setup), owner approved option 1 (spec-compliant).

### D-067 - Negative marking: default -0.25 per wrong, teacher-overridable (2026-12-03)

- **Status:** Accepted. Refines D-066 (which made wrong answers score 0/-negative).
- **Context:** In practice a wrong answer under negative marking deducts 0.25 marks by default (or a teacher-defined amount). D-066 deducted `question.negative` when the set flag was on, but that defaulted to 0 — so "negative marking on" deducted nothing unless every question carried an amount.
- **Decision:** `scoring.markForIncorrect(question, key)` now, when the set's `negative` flag is on, deducts in priority order: the question's own `negative` amount, else the set's `negativeValue`, else `DEFAULT_NEGATIVE_MARK = 0.25`. When the flag is off it deducts 0. The set-level `negativeValue` is carried end-to-end: answer-key CSV gains a `negativeValue` column (a positive value implies marking on), `saveKey`/`importKeysFromCsv`/`exportKeyToCsv`/`app.updateAnswerKeysForExam` propagate it, and the exam-key editor gets a "Negative marking" checkbox + "Marks off per wrong" field (default 0.25).
- **Consequences:** Scores now match classroom practice (e.g. 200-q exam, wrong = -0.25). Real-test package regenerated: expected 200, 197.5, 195, ... 165 (verified against the engine). Tests: grade-scan +2 (default 0.25, set override), answer-key-library +3 (negativeValue round-trip, positive value turns flag on). Full gate green (32 suites), lint 0, 80 modules.
- **Source:** Session (real-test setup), owner: default -0.25, teacher-defined allowed.

### D-069 - Audit remediation verified complete; audit body stale and Phase 2 findings dropped as unverifiable (2026-12-07)

- **Status:** Accepted. Records the 2026-12-07 continuity-gate outcome and the audit's remediation status.
- **Context:** An existing `.audit-output/` directory holds a dated **2026-12-02** audit (against an earlier ~51-module / 6-suite state). Its highest-signal findings were carried forward as the programme's audit-driven work items. A 2026-12-07 continuity gate re-verified each claim against the current code and confirmed the programme's own highest-signal findings are genuinely remediated; the audit body is now stale (pre-dates the 86-module / 41-suite state and the D-048 rebrand). The audit also references a `Zedu_UX_Audit_Report.md` that does not exist in the repo and lists Phase 2 items (C-04/C-05/C-06/C-14/C-15/C-16) that are unverifiable.
- **Decision:** (1) **Remediation complete for the verifiable (Phase 1) findings** — no further work required from them. AUD-OMR-001 (ArUco real-detection): `src/services/aruco-fiducials.js` uses the vendored js-aruco2 `AR.Detector` with a runtime `isVendorReady()` probe and real `detectMarkers()`; the earlier "stubbed" state is gone. AUD-SEC-001 (CSV formula injection): `_escapeCsvCell` in `src/views/results/results-list-view.js:141` neutralises leading `= + - @ ! $ % ^ & (`. AUD-SEC-002 (CSV completeness gate): `_exportCsv` filters incomplete rows before writing. Both hold on current code. (2) **Mark the audit as STALE (2026-12-07) with no remediation left** — re-run the audit itself when a new corpus/feature warrants a fresh run, rather than chasing these items again. (3) **Drop the unverifiable Phase 2 items (C-04/C-05/C-06/C-14/C-15/C-16) from scope** — the referenced `Zedu_UX_Audit_Report.md` does not exist and there is no reproducible way to verify or implement them, so they are formally closed as unverifiable rather than left as open tickets.
- **Consequences:** The audit no longer blocks the programme and its Phase 1 claims are closed. The audit file and its remediation log in `.audit-output/` may be left as an archived record or pruned by the human; not pruned here to preserve the audit trail. New audit work should generate a dated report with a source artifact so future verifications are reproducible. Gate at this session: 41 suites / 1794 assertions, lint 0, 86 modules.
- **Source:** Session 42 (continuity gate / audit verification).

---

## Adoption decisions (2026-12-09) - Revision 4 exam-production module

### D-068 - RETRO: per-student result enrichment (annotated bubble sheet)

- **Status:** Accepted. Retroactive record for the numbering gap (PROGRESS.md Session 40 cites D-068 but no record existed; D-067 -> D-069). Append-only: added under the reserved number, nothing renumbered.
- **Context:** Each per-student result must carry (a) an annotated bubble sheet of that student's own paper set with a red boxed "obtained / total marks" stamp, (b) a comparison graph vs top scorer and class average, (c) the answer key for their set, (d) grading/percentage/analytics. Items (b)/(c)/(d) already existed in `buildPerStudentPDFs` (reports.js); (a) was new.
- **Decision:** `drawAnswerSheetAnnotation(canvas, data)` in `report_charts.js` (helpers `roundRect`, `deriveLabels`); `annotationQuestions(r)` and `dominantPick(reads, questionId)` exported from `reports.js`; `buildPerStudentPDFs` renders a second page (the annotation sheet) when `annotationQuestions(r).length > 0`. Student pick solid blue, correct key ringed green, wrong pick crossed red, unanswered key hollow; red-bordered stamp shows obtained/total.
- **Consequences:** Per-student PDF is 2 pages. `tests/reports-selftest.js` (21 assertions) verifies `dominantPick`, `annotationQuestions`, and a `%PDF-` 2-page ZIP. Source: PROGRESS.md Sessions 40-41.
- **Source:** PROGRESS.md Session 40/41 (2026-12-05), recorded retroactively 2026-12-09.

### D-070 - Adopt Revision 4 exam-production plan; local-only restricted architecture

- **Status:** Accepted (owner-approved 2026-12-09).
- **Context:** Revision 4 of the Zedu Exam Platform master integration plan expands the module into a school-aware examination production system. Its G0 governance step precedes all code. The current repository is a local-first, no-server, no-account browser app: institution/membership records in IndexedDB are NOT secure multi-user isolation (Rev4 Part II §1.1, §2.1).
- **Decision:** (1) Adopt Rev4 as repository plan file `14-exam-platform-v3-integration-plan.md` (supersedes conflicting Rev3 requirements; Rev3 retained inside it). (2) **Architecture: local-only restricted release (D-R4-01 option B)** - implement one local teacher workspace; prepare `users`/`institutionMemberships`/role schemas and role fields, but do NOT build or claim secure multi-user isolation, shared-device accounts, server-enforced access, or secure AI provider credentials. All Rev4 access rules are enforced in the application-service layer + UI only; no backend authorization boundary exists or is claimed. (3) **Course identity: keep existing `subjects`/`subjectId` canonical** (D-R4-02). (4) **Roles: `teacher` | `hod` | `principal`** as permission identifiers, permission matrix per Rev4 §3.2 (D-R4-03); first implementation may activate teacher only while records support all three. (5) **Syllabus-linked tags are the required tag model**; Bloom/difficulty optional controlled fields (D-R4-04). (6) **TEST ID / correction policy:** commits lock exam identity+TEST ID+SET; a correction issues a new exam identity/TEST ID (D-R4-07). (7) **QR:** allowlisted metadata, off by default, explicit reuse-warning confirmation (D-R4-08). (8) **Billing: disabled by default** behind flags; shadow usage only, no charge path (D-R4-09/D-R4-10).
- **Consequences:** No secure multi-user/tenant isolation is promised in this release (acceptance R4-042 is satisfied by *not claiming* it). AI generation (Q1.3) and school-level accounts (I0.2 server side) are out of scope until a backend is separately approved. The Rev4 implementation sequence (G0 -> I0.1 -> I0.2 -> ... -> G1.7) governs; the existing P0-P5 board remains the historical programme and is reconciled, not deleted.
- **Source:** Rev4 Parts I-II, VIII; owner decisions this session.

### D-071 - E1 canonical question schema, generation record, and store/migration plan

- **Status:** Accepted as the implementation contract (Rev4 §3, to be frozen before E1.1 code).
- **Context:** The new module is a new *producer* of the existing canonical `keySets` model, not a new grading model. Stores must be additive through the existing migration runner; the atomic generated-exam commit must be one IndexedDB transaction in `EvalBeeClone` only (never cross-database).
- **Decision (contract):**
  - **Question record** (Rev4 §3.1): `itemId` (stable, not position/hash), `examId`, `status` (`pending|approved|rejected`), `type` (validated against `BUILTIN_QUESTION_TYPES`), `stem`, `options[]` (`{optionId, defaultLabel, text}`), `answerOptionIds[]` (option identities, never letters), `shuffle.options` enum `free|pinned|none` (+`pinReason`,`groupId`), `marks`, `section`, `subject`, `selection`, `digits`, `decimalPlaces`, `invalid`, `difficultyTag`, `source` (`{sourceType,sourceFileName,sourceFileHash,sourceRowOrLocation,rawSource,aiProvider,aiModel,aiRequestId,promptVersion,generatedAt}`), `rev`, ownership (`institutionId`,`ownerUserId`,`createdByUserId`), timestamps, `schemaVersion`. `rev` increments on approved-content/tag change.
  - **Generation record** (Rev4 §3.2): `generationId`, `examId`, `seed`, `algorithmVersion` (single exported constant `zedu-exam-generation-v1`), `sourceVersion` (SHA-256 of canonical serialization of approved questions sorted by `itemId`, deterministic key order, excluding only owner-declared non-semantic volatile fields), `setSeeds`, `setMaps` (printed position -> itemId, printed option position -> optionId), `contentSnapshot[]`, `templateChoice`, `copyPlan`, `attemptCount`, `guardsReport`, ownership snapshots, `manifest`, timestamps, `schemaVersion`.
  - **Stores:** `EvalBeeClone` v3->v4 adds `questions` (keyPath `itemId`, index `byExam`), `generations` (keyPath `generationId`, index `byExam`), `generatedArtifacts` (Rev4 §14.3: `id`, `generationId`, `examId`, `institutionId`, `ownerUserId`, `set`, `artifactType`, `fileName`, `mimeType`, `blob`, `byteLength`, `sha256`, indexes `byGeneration`,`byExam`,`bySet`,`byArtifactType`). Existing `exams`/`keySets` reused unchanged. `dump()`/`restore()` include new stores automatically through `STORES`.
  - **Atomic save:** `EvalBeeClone.saveGeneratedExam({ exam, keySets, generation, artifacts })` uses `withTransaction(db, ['exams','keySets','generations','generatedArtifacts'],'readwrite',(first, tx)=>...)`, all records prepared before the transaction, all puts queued synchronously, abort on conflict. Never `createKeySet()` repeatedly + separate write, never `updateAnswerKeysForExam()`. Within one `examId`, `(testId,set)` maps to exactly one committed key; a conflict raises a named error identifying examId/testId/set/existing generationId/requested generationId.
  - **Red-lines unchanged:** `scoring.js`, `key-selection.js`, `scan-decoder.js`, `adm-reader.js`, `answer-key-csv.js` columns, `keySets` shape, sheet geometry/QR/template IDs, result persistence.
- **Consequences:** Freezes the shapes E1.1-E1.4 implement; owner may amend before E1.1 (update this record, not rewrite history). Backup format stays v1 (new stores are additive arrays); legacy backups without the new stores still restore.
- **Source:** Rev4 §3, §14.2-14.6, §2.4-2.5; owner approval this session (recommendations D-R4-02..08 accepted).

### D-072 - Rev4 exam-production implementation tranche (I0.1-I0.3, S1, Q1.1, Q1.2, Q1.4, G1.1-G1.6, B1, G1.7); Q1.3 deferred

- **Status:** Accepted (this implementation tranche).
- **Context:** Implementing plan file `14` under D-070 (local-only restricted release). All data changes are additive through the migration runner; scoring/key-selection/scan-decoder/answer-key-csv and the `keySets` shape are untouched.
- **Decision / delivered:**
  - **I0.1** EvalBeeRecords v4: `users`, `institutionMemberships` (indexes byInstitution/byUser/byInstitutionUser/byRole); `teachingAssignments` gains byUser/bySubject/byClass + canonical `userId/subjectId/classId/assignedByUserId/effectiveFrom/To`; legacy `teacher-primary` mapped to a user.
  - **I0.2** `src/services/authorization.js` (pure RBAC: getActiveMembership/canViewInstitution/canManageInstitution/hasInstitutionWideRole/canViewRecord/canEditRecord/canAccessCourse/canManageSyllabus/canGenerateForCourse/buildUserContext) + App context/guard. Enforced in service/UI only; **not** a security boundary (D-070).
  - **I0.3** `src/services/historical-snapshot.js`; exam `historicalSnapshot` (built once, preserved on edit) and result `identitySnapshot`.
  - **S1** EvalBeeRecords v5: `syllabi` + `syllabusVersions`; draft/published/superseded lifecycle; published versions immutable; publish supersedes prior without mutation.
  - **Q1.1** EvalBeeClone v4: `questions` store (byExam/byStatus); `src/utils/question-schema.js` validators; `createQuestion` validates + bumps `rev` only on approved content change.
  - **Q1.2** `src/services/question-import.js` (CSV/XLSX/DOCX unified; PDF/DOC/image rejected with `unsupported-format`), `question-docx-import.js` (fflate OOXML, no new dependency), `question-template.js`; `/exams/import` view.
  - **Q1.4** `/exams/review` view (accept/reject/undo/bulk-accept); invalid questions cannot be approved.
  - **G1.1** `src/services/exam-generation.js` (deterministic sets 01-99, one TEST ID, per-set seed, section-order invariant, shuffle within section, pinned/none fixed, groups together, `columnForPosition`, cross-set invariants, quality guards with deterministic retries, canonical `sourceVersion`).
  - **G1.2** `src/services/question-paper-docx.js` (valid OOXML via fflate; institution snapshot, TEST ID, exact seed, B before C, no answers).
  - **G1.3** `src/services/bubble-sheet-generation.js` (per-set plan; QR off by default + reuse warning + allowlisted payload excluding roll/student; roll entry preserved) + ADM renderer `qrEnabled`/`setNumber` toggle.
  - **G1.4** EvalBeeClone v5: `generations` + `generatedArtifacts`; `saveGeneratedExam()` atomic multi-store transaction with conflict rule (`GeneratedKeyConflictError`) and failure-injection safety.
  - **G1.5** handoff proven: generated native keys consumed by `selectKeyForSheet` + `scoreResult` unchanged; manual exam/key still works.
  - **G1.6** `src/services/generation-search.js` (immutability `GenerationLockedError`, unknown-algorithm refusal, artifact integrity, scoped search, re-download plan).
  - **B1** `src/services/billing.js` (flags default false; browser cannot enable charging; per-set placements; shadow usage only).
  - **G1.7** `docs/limitations.md` + browser smoke (import→review→accept) + service end-to-end self-test.
- **Deferred:** **Q1.3 (AI generation/tagging)** — requires a provider-neutral server boundary; credentials must never be in browser code (Rev4 §8.5, D-070). Not built. No AI billing/metering.
- **Consequences:** 10 new self-test suites (user-membership, authorization, institution-snapshot, syllabus-version, question-bank, question-import, question-review, exam-generation, question-paper-docx, bubble-sheet-generation, generated-exam-transaction, generated-exam-handoff, generation-search, billing-disabled, generation-end-to-end). `EvalBeeRecords` v5, `EvalBeeClone` v5. No dependency added (mammoth rejected for PSF-2.0; DOCX on fflate). Licences 659.
- **Source:** Rev4 plan file `14` §18; this session.

### D-073 - Deterministic generation defaults and guard values

- **Status:** Accepted (initial; calibratable).
- **Decision:** `EXAM_GENERATION_ALGORITHM_VERSION = 'zedu-exam-generation-v1'`; `DEFAULT_GUARDS = { maxSameLetterRun: 4, maxLetterSkew: 0.5, minInterSetDifference: 0.1, maxAttempts: 40 }`. The inter-set difference guard is skipped when the bank has fewer than 3 questions (a 1-question-per-section exam cannot permute). Fisher-Yates only; separate question/option PRNG streams via `mulberry32` seeded by `deriveSetSeed(masterSeed, setIndex, attempt)`.
- **Consequences:** Reproducible from (seed, algorithmVersion, sourceVersion). Any algorithm change that alters order/output requires a new `algorithmVersion` and updated golden fixtures (Rev4 §3.2).
- **Source:** Rev4 §11; this session.

### D-074 - Retire the EVB sheet family (Set number A-D)

- **Status:** Accepted.
- **Decision:** The legacy EVB (`Zedu Standard`) sheet family is retired. Its `Set number: A-D` paper-set block is no longer used. EVB templates are no longer offered in the blank-sheet catalogue or the exam-generation template selector; only the ADM family (`tpl-ADM-S50/S100/S150/S200-v1`) is selectable.
- **Implementation:** `src/services/sheet-templates.js` gains `ENABLED_FAMILIES = { EVB: false, ADM: true }`; `listTemplates()` filters retired families while `getTemplate()`/`renderTemplate()` still resolve EVB keys so previously-generated sheets stay printable and decodable. `src/services/sheet-catalogue.js` lists ADM only.
- **Consequences:** No EVB sheet is produced by any UI path. The EVB renderer/geometry, metadata (M01) blocks, QR (EVB1/ZEDU) decoding, and self-tests are retained for backward compatibility with stored/generated artifacts. If the family is ever reinstated, flip `ENABLED_FAMILIES.EVB` back to `true`.
- **Source:** Owner request; this session.

### D-075 - Minimal answer-key schema; negative marking moves to exam metadata; defer question-paper generation

- **Status:** Accepted.
- **Decision:**
  - The answer-key file/editor is reduced to four columns: `set, QNo, answer, testId` (plus optional metadata). Removed columns: `type` (always `MCQ_4`), `answerSheetColumn` (always equals QNo), `negative` and `negativeValue`. Legacy files carrying the removed columns still import — those columns are recognised and ignored.
  - Negative marking is now an **exam-level setting**: `exam.negativeMarking` (boolean) + `exam.negativeMarks` (deduction per wrong answer). The scoring engine honours the exam setting; legacy per-key `negative`/`negativeValue` remain supported for stored keys, but new keys never carry them.
  - Question-paper generation (MCQs + True/False, multi-set) is **deferred** and shown as "Soon available". The pre-designed blank sheets (ADM S50/S100/S150/S200) remain available on the Sheets page.
- **Implementation:** `answer-key-csv.js` (canonical columns, tolerant parser, `defaultAnswerSheetColumn`), `answer-key-template.js` (14-column CSV/XLSX), `answer-key-import.js` (QNo/answer required; legacy columns ignored), `answer-key-editor.js` (QNo/Answer grid; type/column normalised), `answer-key-library.js`/`app.js` (no negative persistence), `scoring.js` (exam-level negative), `exam-form-view.js` (negative-marking fields), `exam-detail-view.js` (Generate Exam gated), `exam-generate-view.js` (Soon-available message).
- **Consequences:** The answer key is MCQ_4-only in this release. Question types beyond MCQ_4 in stored keys are normalised to MCQ_4 on edit. `ANSWER_KEY_COLUMNS` is now `['set','QNo','answer','testId']`.
- **Source:** Owner request; this session.

### D-076 - UI/UX redesign (presentation-only) + accessibility exception

- **Status:** Accepted.
- **Decision:** Adopt the Zedu comprehensive UI/UX improvement plan as a UI-only work item. All changes are visual/presentational: design tokens, shared components, global shell, route-family active navigation, an exam workflow bar, per-screen styling, light/dark refinement, responsive layout, and keyboard focus. No OMR, grading, scoring, recognition, persistence, routes, exports or business logic changed.
- **Navigation:** `src/ui/nav-active.js` implements explicit route-family active matching (detail/subroutes highlight their parent; `/exams/review` -> Exams; `/scan/*` -> Scan; `/results/detail` -> Results).
- **Workflow bar:** `src/ui/workflow-bar.js` renders Exam -> Prepare Sheets -> Scan Sheets -> Review Scans -> Results from existing routes only. It never infers completion and disables Review Scans when no live review context (`ctx.state.result`) exists.
- **Accessibility exception (permitted by the plan §5.9):** clickable Results rows gained `tabindex="0"`, `role="link"` and Enter/Space handling that invoke the exact same existing row-navigation action. No destination or query changed.
- **Tokens:** added spacing scale (`--space-1..6`), semantic `--color-success`/`--color-info` (+ soft variants) for both themes, focus token, radius/shadow scales. Replaced hardcoded status colours (`#2f9e44`, `#d64545`, `#d99a1a`, `#3b82f6`) with tokens.
- **Scope guard:** question-paper generation stays disabled ("Soon available"); Quick Scan stays separate; `/exams/review` (Review Questions) stays distinct from `/scan/review` (Review Scans). Known issues (review `_export()` toast stub) are documented, not changed.
- **Verification:** 65 suites / 2764 assertions, lint 0, 109 modules, build green. Baseline/final screenshots at 360/1440 px in both themes remain an owner-run task (Playwright lives in devDependencies).
- **Post-task clarification (11/12/26):** the known review `_export()` toast stub was subsequently replaced by the authorized Review Queue audit JSON export (Session 71). D-076 remains a historical presentation-only UI decision; the export implementation is recorded separately in `PROGRESS.md` and `Work_Log.md`.
- **Source:** Owner request (UI/UX plan); this session.

### D-077 - Quick Scan multi-file / multi-page intake + compact answer-key editor

- **Status:** Accepted.
- **Decision:**
  - Quick Scan file intake accepts **multiple images and multiple PDFs** in one selection (plus a mixture). PDFs are treated as collections of pages: every page is rendered independently and graded in the same session. Processing is **sequential** (files in selection order, PDF pages ascending, images in selection order) with per-unit progress and per-page failure reporting; one failed page never stops the batch.
  - PDF page rendering uses **pdfjs-dist (Apache-2.0)**, loaded dynamically in `src/services/pdf-intake.js` and rendered to an OffscreenCanvas at ~200 DPI. Rendering is fully local (no server/CDN) and separate from OMR recognition. Pages are released after each render and documents destroyed at the end of the batch.
  - The answer-key editor is now a **compact, responsive multi-column grid** (QNo + A–D selector + remove per cell) inside a **collapsible** section. Collapsing only hides presentation and never resets the working copy, active set or dirty state.
  - Existing TEST ID majority detection, SET-based key selection and scoring are unchanged; the summary gains a Source column (filename / PDF page) and Identity.
- **Dependency:** `pdfjs-dist@^4.10.38` (Apache-2.0, allowed by the licence policy). Licence audit: 662 components within the allowed set (verified by `npm run check-licenses`).
- **Consequences:** Quick Scan accepts `.pdf` plus images; unsupported files and unreadable PDFs are reported per file without aborting. Memory stays bounded by sequential processing and prompt canvas/page cleanup.
- **Source:** Owner request (Quick Scan improvements); this session.

### D-078 - Quick Scan decoder: resolution-independent bubble sampling + honest failure reporting

- **Status:** Accepted.
- **Actual root cause (confirmed by reproduction):** ADM geometry and bubble radii are defined in 300-DPI template pixels, but PDF pages were rendered at 200 DPI. `adm-reader.js` mapped each bubble *centre* through the template→scan homography yet sampled with the **unscaled 300-DPI radius**. At 200 DPI the physical inner bubble is ~11 px while the reader sampled a ~16 px radius, so the sample circle crossed the printed bubble outline. Every option then read ~0.23 fill (> MARKED_MIN 0.14) and every question became `ambiguous-margin`; identity grids read `digit-ambiguous`. Reproduction: a blank S50 rendered at 200 DPI produced 50/50 ambiguous answers, while the same sheet at 300 DPI decoded cleanly.
- **Secondary defect (generic failure reporting):** `scan-decoder.js` returned `ok = (result.status === 'complete')`, so any correctly-decoded sheet that merely needed review (blank identity digits, faint/ambiguous marks) was reported as a failure. Quick Scan then showed the first review reason instead of the real outcome.
- **Fixes:**
  - `adm-reader.js`: added `homographyScale(H)` and scale the answer/id sampling radii by the measured template→scan linear scale (≈0.667 for 200 DPI). The reader is now resolution-independent (works for photos/PDF at any DPI). Scale is recorded in `diagnostics.registration.scale`.
  - `scan-decoder.js`: `ok` is now true once the template is registered (homography present) and the question grid is sampled; `status`, `reviewItems` and a meaningful `outcome` are propagated. Unknown QR / unsupported schema / registration failure remain `ok:false` with distinct outcomes; added `REGISTRATION_FAILED`.
  - `quick-scan-view.js`: accepts reviewable sheets (accumulates and grades them), reports a review count, and uses the decode outcome/QR reason for failures instead of a generic `decode-error`.
- **Verification:** filled S50 rendered at 200 DPI now decodes roll 92361 / TEST ID 001 / SET 01, all 50 answers match, 0 review items; a real filled S200 PDF page decodes roll 00001 / complete / 200 attempted / 0 ambiguous. New `tests/adm-reader-scale-selftest.js` (71 assertions) covers scaling, all four ADM templates, identity, all answers, blanks, multi-mark review, and failure propagation. New `scripts/verify-quickscan-decoder.mjs` + `Verify-QuickScan-Decoder.ps1` run real-file verification.
- **No changes:** no threshold values, ADM geometry, answer-key schema, scoring, ranking or persistence were modified. Existing EVB/M01 handling is unchanged (M01 is still reported honestly as unsupported by the ADM/M00 path).
- **Source:** Owner bug report (S50 sheets all `decode-error`); this session.

### D-079 - Zedu demonstration dataset + original worked-exam fixture integration

- **Status:** Accepted.
- **Decision:** Add a dedicated, idempotent, namespaced demonstration dataset (institution `DEMO-ZEDU-001`, records prefixed `DEMO-`/`ZSC-*`, every record marked `demo:true` + `demoManifestId`) through a reusable service rather than ad-hoc UI data entry. It is activated deliberately from **Settings -> Demonstration data** and never on startup.
- **Scope:** 10 staff/users/memberships, 20 class/subject assignments + 2 HOD coordination assignments, 2 classes, 30 students, 30 active enrolments, 10 subjects, 20 class-specific syllabi with published immutable v1, 8 examinations, 8 exam keys + 1 Quick Scan library copy, 35 question-bank samples, and results. Grade 9 keeps the original five-digit source roll in `roll`/`sourceRoll`; the record key is the canonical six-digit `id`.
- **Original fixture:** The original 50-MCQ worked examination is imported from `Worked exam files/50 MCQs test pack` by `scripts/build-worked-exam-fixture.mjs`, which runs every source PNG through the real `decodeSheet -> ADM reader` pipeline and stores verified reads in `src/data/demo-school/worked-exam-verified-reads.js`. Evidence (`docs/generated/worked-exam-reconciliation.json`): 15/15 students, 750/750 responses, 0 mismatches; marks/percentages/grades/ranks match ground truth. The source microbiology fixture is mapped to Grade 9 Biology without altering its key, rolls, answers or truth; the sheets are digital renderings, not physical photos.
- **Removal:** `removeDemoSchool` deletes only records listed in the stored manifest, restores captured pre-demo legacy `teacher-primary` rows, and never performs a global IndexedDB reset. If the manifest is absent, removal does nothing.
- **Provenance:** Institution `provenance: demonstration_data`, `verificationStatus: unverified`; syllabi are labelled "KPK Board-style demonstration syllabus - not officially verified"; the seven non-original exams/results are labelled `demo-synthetic` and no fake scanned images are claimed. The original results are labelled `original-worked-exam-scan`.
- **No changes:** no database schema/migration, OMR geometry/threshold, scoring/ranking, answer-key schema, Pharm.D. catalogue or production seed behaviour changed.
- **Verification:** 67 suites / 3305 assertions, lint 0, 115 modules, build green, 662 licences; demo UI Playwright 22/22; original fixture 15/15 + 750/750.
- **Source:** Owner request (complete demonstration data implementation); this session.


### D-080 - Live annotated original sheets + report-model/topic/PDF architecture

- **Status:** Accepted.
- **Decision:**
  - Preserve every linked scan as an ORIGINAL image record in the existing `sheetImages` store (blob + filename/MIME + dimensions + template + homography + result link). The annotated image is a separate rendering; it never overwrites the original.
  - Annotate using the SAME `adm-sheet` geometry and template->scan homography used by `adm-reader`; do not independently guess bubble positions. Correct/incorrect/omitted/review/invalid outcomes remain distinct, and the stamp uses the configured result grade/status (pending/provisional wording when not final).
  - Report generators consume one stable adapter (`report-model.js`) for persisted result shapes. Topic aggregation uses per-student percentages from the same question rows (not a separate scoring formula); pending/provisional results are excluded from confirmed class averages; missing topics become `Unclassified`, never guessed.
  - Class and individual PDFs are built with the existing jsPDF + `report_charts` stack. The class export is one document (cover/summary, ranked table, topics, item flags, ascending-roll annotated sheets, pending appendix); the individual card reuses the same model/topic service and appends the annotated original sheet.
- **Implementation:** `src/services/report-model.js`, `src/services/topic-analytics.js`, `src/services/sheet-annotation.js`; `src/db/evalbee-clone.js` sheet-image CRUD + `updateResult`; `src/app.js` wrappers; `src/views/scan/scan-view.js` live provisional grading/preview; `src/views/results/{analysis-view,results-list-view,result-detail-view}.js`; `src/services/reports.js` `buildResultCardPDF`/`buildClassResultsPDF`.
- **Consequences:** Original evidence is retained and traceable; report exports disclose missing images rather than substituting synthetic sheets. Historical comparison and live re-annotation after an already-open review session are not implemented in this phase. No OMR/scoring/ranking/answer-key rules changed.
- **Verification:** 74 suites / 3477 assertions, lint 0, 119 modules, build green, 662 licences; Playwright verified the real provisional annotation (48/50), a 16-page class PDF, a 2-page result card and rendered PDF pages.
- **Source:** Owner brief (live annotated OMR + class/individual PDF reports); this session.

### D-081 - Staged demonstration manifest, verification, edit-aware removal and review-to-preview refresh

- **Status:** Accepted.
- **Decision:**
  - The demonstration seeder persists a resumable manifest after every stage (`status: in-progress`, `completedStages`, ids, source-pack status), then a final `status: complete` manifest with per-record fingerprints. A re-run reconciles the same logical dataset.
  - Settings exposes **Verify demonstration data**, which reads actual database counts and compares them with the expected demonstration contract. Counts are never hardcoded in the UI.
  - Removal uses the manifest and per-record fingerprints. If a demo record was edited after seeding, removal refuses silent deletion and the UI requires a second explicit confirmation before deleting only the demo-owned records. Unrelated records are never touched.
  - The original source pack is inventoried with SHA-256 hashes and stored as `docs/generated/worked-exam-source-inventory.json`; the 15-student comparison is published as `docs/generated/worked-exam-reconciliation.md` (750 positions, 702 answered, 48 blank, 0 differences).
  - Review resolution updates the persisted result and emits `result:updated`; an open Scan view updates the matching sheet, clears provisional/pending state, and re-renders the final annotation from the original image. The original image is never overwritten.
- **Consequences:** Demonstration data can be loaded, verified and removed through the UI without touching code or the database. Edited demonstration records are protected from silent destruction. Source images stay outside the repository; the committed fixture and inventory retain provenance.
- **Verification:** 74 suites / 3490 assertions, lint 0, 120 modules, build green, 662 licences; demo UI 27/27; OMR/report UI 16/16; class PDF 16 pages, result card 2 pages.
- **Source:** Owner completion brief; this session.

### D-082 - Bulk multi-page PDF/image intake (P4.1)

- **Status:** Accepted.
- **Decision:** Add `/scan/bulk` as a first-class intake path that reuses `pdf-intake` (pdfjs-dist at 200 dpi), `scan-batch` (sequential units), `decodeSheet`, `batch-scan` identity grouping/order, key selection, `grade-scan` and the existing result/image stores. The envelope is 100 MB per upload; PDFs and images are accepted, unsupported/oversized files are reported not silently dropped. Linked mode applies TEST ID consensus before grading and persists results plus original page images.
- **Consequences:** Bulk pages are grouped by QR identity with page order preserved by upload/page number. The explicit QR page-index payload and >200-question layouts remain P5.2 work. No second recognition/scoring path was introduced.
- **Verification:** 30 bulk-intake assertions, scan-chooser 23 assertions, real 2-page PDF and two original source PDFs decoded with identities 92361/68579 and 0 failures; 75 suites / 3528 assertions, 122 modules, lint 0, build/verify green.
- **Source:** Owner request to continue Phase 4; this session.

### D-083 - P4.2 revised: reusable annual OMR sheet stock (supersedes pre-filled packs)

- **Status:** Accepted.
- **Decision:** The owner-approved P4.2 is a reusable annual stock, not class-specific pre-filled packs. A school selects an enabled ADM template and a quantity (1-500, default 100), previews one generic sheet and downloads one bulk PDF. No examination, class, roster, subject, student, answer key, TEST ID or SET is selected or embedded. The existing six-field template-only ZEDU/M00 QR is used; `r=` is never appended. The optional legacy seven-field parser remains supported.
- **Implementation:** `src/services/annual-stock.js` (strict allowlisted validation; forbidden identity fields rejected), `src/services/sheet-pdf.js` multi-page exporter (one rendered sheet, jsPDF image alias repeated per A4 page), `src/views/sheets/sheets-view.js` annual-stock catalogue panel, i18n/CSS. No database writes; no recognition/scoring changes.
- **Consequences:** The physical sheet is a reusable form; roll, name, TEST ID and SET are completed at each sitting. Exam/key selection remains the existing scan workflow. The old pre-filled-pack design is superseded but retained in history. 500 pages was measured at ~1.5 s / ~370 KB for the S50 template.
- **Verification:** 69 annual-stock assertions + 28 UI assertions; real preview QR decoded for all four ADM templates with six fields/no `r=`; 2-page PDFs for each template; 500-page S50 PDF. `validate-adm` PASS; 77 suites / 3625 assertions; 123 modules; lint 0; build/verify green; 662 licences.
- **Source:** Owner prompt/spec revision; this session.

### D-084 - P4.4 SIS gradebook CSV contract

- **Status:** Accepted.
- **Decision:** The SIS export is a dedicated, read-only six-column CSV (`roster_id, student_name, assessment_id, score, percent, submitted_at`) in the results workflow. It reuses `buildCsv()`; no extra columns, SIS API, LTI or network path. Roster matching uses canonical six-digit IDs and exact external-ID matches only; long unmatched IDs are never truncated. Historical snapshot names are fallbacks; result records are not rewritten. Assessment IDs are `<examId>-set<suffix>` with 01-26 -> A-Z and 27-99 numeric. All included results must have exact `status === 'complete'`; pending/missing/unknown status blocks export. The optional class filter uses historical `identitySnapshot.classId`, with the exam class only as the documented legacy fallback. Scores use `roundMarks`, percentages one decimal, dates UTC `YYYY-MM-DD`; text fields receive spreadsheet formula protection.
- **Consequences:** Schools can export a fixed-format SIS CSV without a backend. Incomplete or ambiguous results cannot silently enter the file. No schema, scoring, recognition or existing export output changed.
- **Verification:** 67 service assertions + 25 UI assertions; real demo UI exported 15 rows with six columns, `092361`, `ZSC-9-ORIG-50-setA`; 79 suites / 3717 assertions, 124 modules, lint 0, build/verify green, 662 licences.
- **Source:** Owner P4.4 brief; this session.

### D-085 - P4.4 correction: class-scoped roster matching and whitespace-safe formula guard

- **Status:** Accepted.
- **Decision:** SIS roster matching is restricted to the result's historical `classId` (exam class only as the documented legacy fallback). The roster index is built per class; same-roll students in different classes and duplicate external IDs cannot cross-match. Ambiguous matches return no roster match, never an arbitrary student. Formula protection now skips leading whitespace/control characters before checking `= + - @ ! $ % ^ & (` and prefixes the whole field with an apostrophe; numeric score/percent are untouched. The class filter displays readable class names but keeps class IDs as option values.
- **Consequences:** A Class A result cannot take a same-roll Class B student's name. Formula-like values hidden behind tabs/spaces/CR/LF/NUL cannot bypass the guard. No schema, scoring, recognition, export-column or UI-layout change.
- **Verification:** service tests 79 assertions (class-disambiguation and whitespace/control cases added), UI tests 27 assertions (class-name labels); full suite 79 suites / 3731 assertions; lint/build/verify green; 662 licences.
- **Source:** Owner review of P4.4; this session.

### D-086 - Effective M4 scope: D-083 annual stock and owner-accepted connected-stage P4.5

- **Status:** Accepted (B3.14 reconciliation; append-only supersession record).
- **Context:** The milestone table in `10-roadmap-milestones.md` §10.2 still names "pre-filled packs" and a general institutional delivery stage. That conflicts with D-083 (reusable annual OMR sheet stock) and with the owner's dated acceptance of P4.5 for the connected-stage scope only (11/12/26), under which exam-bound per-student packs, exam-bound batch PDF and a distinct delivery/processing action are outside accepted scope.
- **Decision:** Effective M4 requirements are P4.1 (multi-page PDF batch ingestion), P4.2 as reusable annual OMR sheet stock (D-083), P4.3 (student result delivery, currently incomplete at the user-facing layer), P4.4 (SIS gradebook CSV), and P4.5 for the accepted connected-stage scope only (answer key -> Quick Scan -> promote -> native results -> SIS CSV). Exam-bound per-student packs, exam-bound batch PDF and a distinct delivery/processing action are OUTSIDE the approved M4 scope and must not be reported as a full institutional pass. The historical table wording is superseded for acceptance purposes; decision history is not rewritten.
- **Consequences:** M4 cannot pass while P4.3 remains partial. The missing P4.3 user-facing wiring (manifest download, Web Share, offline HTML card export, opt-in HTTPS relay with confirmation) is tracked as P4.3-C in `ZEDU_MATURITY_CLOSURE_ROADMAP.md`. D-003 and D-033 remain unchanged: the relay stays disabled by default and no real student data is sent during testing.
- **Verification:** `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md` §3.1 and §4; `PROGRESS.md` P4.3 audit note; roadmap D5.
- **Source:** Owner acceptance 11/12/26; D-083; Stage B3.14 directive §6.

### D-087 - Zedu maturity precedes Zedeco escalation; retain Zedu product identity

- **Status:** Accepted (owner direction recorded during B3.14).
- **Context:** The Stage 0 audit found that "Zedeco" was not present in project records, and later work introduced Zedeco review material. The repository, package identity, IndexedDB names, QR token and template IDs are Zedu/EvalBee Clone artifacts. A premature rename or feature merge would break identity, data contracts and the release gates.
- **Decision:** Finish Zedu's approved programme first. Do not rename the repository, rewrite its history, or merge Zedeco features into Zedu without a separately approved architecture decision. Zedu retains its existing product identity and internal identifiers. A Zedu-to-Zedeco handoff package (B3.14 §9) is prepared only after the Zedu maturity gate is established, and it defines what Zedeco may reuse, what it must not change, and what requires a new decision.
- **Consequences:** Zedeco implementation is not a substitute for Zedu's remaining maturity gates. P0.8, P2.10, P3.5/M3, P4.3/M4 and P5/M5 remain Zedu work.
- **Verification:** `ZEDU_MATURITY_CLOSURE_ROADMAP.md` D7; `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md` §4 and §5.
- **Source:** Owner direction; Stage B3.14 directive §9.

### D-088 - P0.8 preparation: ARUCO dictionary recorded, D-020 licence scan unresolved

- **Status:** Recorded (P0.8 experiment preparation, 14/12/26). D-019/D-020 implementation outcomes; no production recognition change.
- **Context:** P0.8 required the candidate dictionary and the js-aruco2 package licence to be settled before the dictionary is frozen. The throwaway experiment is at `D:\REA cloned apps\spikes\p0-8` (outside the repository); printable sheets, capture manifests, analysis scripts and the browser harness were prepared. No real iOS Safari or Android Chrome capture exists yet.
- **D-019 outcome:** The `ARUCO` dictionary is available in js-aruco2 (`markSize=7`, 25 information bits, 1023 codes). The marker sheet was generated with js-aruco2 `Dictionary.generateSVG(0..3)`; the rendered marker is 12 mm in a 20 mm reserve with a 4 mm quiet zone at the frozen corner centres (24 mm from each page edge; centre spacing 162 mm horizontal / 249 mm vertical). `ARUCO_MIP_36h12` is also available (8x8, 36 bits, 250 codes) but was not substituted. The dictionary is **recorded, not frozen**: the device-dependent freeze remains pending the P0.8 exit criteria.
- **D-020 outcome:** The tarball (`js-aruco2-2.0.0.tgz`, SHA-256 `CA2FE6599C160D3EEC93F54E109BDDE2548520F3692DD7DAFBF422E3DF4823AB`) and all 28 extracted files were scanned. `LICENSE.txt` contains MIT terms for the package code, plus bundled notices for ArUco (BSD), OpenCV (BSD), **AForge.NET (LGPL-3.0)** and StackBoxBlur (MIT). The D-020 clean-scan condition is **not met**. `npm run check-licenses` still reports the package as MIT because it reads package metadata, not the bundled notice. Disposition: **UNRESOLVED**; js-aruco2 remains vendored provisionally and must not be treated as fully accepted. Fallbacks evaluated, not adopted: upstream `jcmellado/js-aruco` carries the same bundled AForge LGPL notice; `@techstark/opencv-js` is Apache-2.0 but is an 8-10 MB WASM runtime requiring the OpenCV.js trigger and a separate budget decision. No dependency, licence policy or check-licenses rule was changed.
- **Verification:** Synthetic pipeline self-check (not device evidence) passed on the rendered marker/bubble sheets: markers 0-3 detected, residual ~0.58 px at 300 dpi, effective dpi ~299.8, 10/10 bubbles. Real-device criteria are NOT RUN. See `STAGE_D1_P0_8_REAL_DEVICE_SPIKE_REPORT.md` and the external `results.md`.
- **Consequences:** P0.8 is CONDITIONAL. Criterion 4 (licence) is unresolved; criteria 1-3 await real captures. P2.2's dictionary freeze, P2.10, P3.5 and M3 remain blocked. The three-working-day time box has not started; it begins on the first real capture, and any overrun must be recorded here.
- **Source:** P0.8 directive D1; `04-phase-0-foundation.md` §4.8; external `licence-audit.md`.

### D-089 - P0.8 owner workflow, capture reconciliation and refined D-020 disposition

- **Status:** Recorded (14/12/26). Owner-facing workflow and licence refinement; no production recognition, dependency, threshold, dictionary or security change.
- **Owner workflow:** `D:\REA cloned apps\spikes\p0-8\START-P0-8.cmd` launches a local-only browser workflow (`owner-server.mjs` + `owner/`). It handles print/ruler checklists, device/printer details, photo import, SHA-256/dimension checks, missing/duplicate/invalid detection, unmatched-file assignment, analysis and a readable results page. The owner does not use PowerShell, Node commands, JSON or CSV editing. A test-only `P0_8_TEST_MODE=1` marks fixtures `synthetic_test`, shows a TEST MODE banner, and excludes them from physical evidence.
- **Capture reconciliation:** §4.8's 12 captures per phone is documented as **2 printer/paper setups × 2 lighting × 3 captures**. One setup yields 6/phone and is explicitly INCOMPLETE; the 11-of-12 criterion cannot pass. The second printer wording is treated as the second setup, not permission to reduce the denominator. Duplicate content is rejected; no file may be reused to reach 12.
- **D-020 refinement:** the tarball's `LICENSE.txt` bundles MIT, ArUco BSD, OpenCV BSD, **AForge.NET LGPL-3.0** and StackBoxBlur MIT. Only `aruco.js` (requires `./cv`) is imported by the app; `posit1.js`/`posit2.js` (AForge-referenced, require `./svd`) are not imported, and the production `aruco-*.js` chunk contains no AForge/POSIT/svd strings. Disposition: **RETAIN_CONDITIONAL** — the runtime build is clear of AForge code and may retain js-aruco2 with its complete notice; the source package starts the POSIT files and LGPL text, so source-distribution obligations and legal interpretation remain. No notice was suppressed, no dependency replaced, no policy/checker weakened. Before v1.0: specialist legal review, or a trimmed source distribution excluding the POSIT/SVD files, or `@techstark/opencv-js` (Apache-2.0) under the OpenCV.js trigger/budget.
- **Verification:** `node owner/validate-workflow.mjs` 25/25 PASS with synthetic fixtures in TEST MODE; physical evidence count 0, synthetic rows excluded, missing real captures produce CONDITIONAL, originals byte-unchanged, test files restored. `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green; `check-licenses` 662 metadata-only.
- **Consequences:** P0.8 remains CONDITIONAL (C1–C3 NOT RUN; C4 CONDITIONAL; C5 recorded). P2.2 dictionary freeze, P2.10, P3.5 and M3 remain blocked. The three-working-day box starts on the first real capture.
- **Source:** D1 completion directive; `04-phase-0-foundation.md` §4.8; external `licence-audit.md`, `results.md`, `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md`.

### D-090 - Permanent AI-led image testing and evidence separation

- **Status:** Accepted (owner directive, 16/12/26; permanent project-wide policy).
- **Context:** P0.8 repeatedly required the nontechnical owner to prepare, rename, place or re-import image fixtures, and test evidence became difficult to separate from physical captures. The owner directed a permanent workflow where the implementation AI prepares and runs disposable synthetic/digital tests, diagnoses failures, and asks the owner only for genuine physical/device/environment work or explicit decisions.
- **Decision:** `PROJECT_RULES.md` is the canonical policy for P0.8 and all later image processing, OMR, recognition, fine-tuning and validation work. The AI owns fixture generation, test-folder management, input validation, isolated test execution, diagnosis, safe operational corrections and reporting. Evidence classes are strict: `SYNTHETIC_TEST`, `DIGITAL_REFERENCE_TEST` and `PHYSICAL_DEVICE_TEST`; they must never be combined into one accuracy figure or used to claim physical validation.
- **D-030 reconciliation:** D-030 remains the default for production, release and owner-environment commands. The AI may directly run fixture generation, validation, tests and diagnostics only in disposable, isolated, non-production test workspaces. Physical capture, production changes, algorithm/threshold changes, dependency installation, commit and push still require owner authorization.
- **Consequences:** No recognition algorithm, threshold, marker detection, homography, production setting, release gate, D-003, D-004, D-033 or D-087 is changed. The first bounded follow-up is a reproducible synthetic bubble-image generator/validator/runner with per-bubble ground truth and an evidence-class manifest. Future handoffs must carry this policy forward.
- **Verification:** `PROJECT_RULES.md`; README ground rules 9-10; PROGRESS Update Protocol rules 9 and 11; roadmap rule 7; P0.8 progressive/spike README policy notices; `docs/CHECKS.md` note.
- **Source:** Owner directive "Permanent AI-Led Testing and Image Validation Policy", 16/12/26.

### D-091 - ZEDU-NIGHT-01 application repairs and validation boundary

- **Status:** Accepted (owner-directed Night 01 programme, 18/12/26).
- **Context:** A broad application audit found two correctness gaps outside the OMR research path: the offline result card derived breakdown statistics only from legacy `state` rows, and backup restore merged backup rows into existing stores, leaving stale records. No production OMR change was requested or made.
- **Decision:** `toCardResult` normalizes persisted `outcome` rows and legacy `state` rows into one breakdown. `Database.restore` supports `{replace:true}` and backup import/rollback use it, so a restore is a replacement rather than a merge. `/register/class` gains route title metadata, and ordinary-screen copy uses `answer sheet`/`answer key` rather than internal OMR/key-set wording. P0.21 evidence remains frozen and ADM-X50-v3 remains experimental.
- **Consequences:** Final validation is 96 self-test suites, `check`, `lint`, `build` and browser `verify` green. The release classification is `APPLICATION REPAIRS COMPLETE — VALIDATION INCOMPLETE`; populated mobile review, large/corrupt restore, full offline matrix, desktop export reopen and physical OMR remain open.
- **Verification:** `tests/p0-night01-repairs-selftest.js`; full self-test suite; browser verification; responsive audit 72 cases; programme evidence at `D:\REA cloned apps\spikes\zedu-night-01-autonomous-programme\`.
- **Source:** Owner ZEDU-NIGHT-01 direction, 18/12/26.
