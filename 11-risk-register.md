# 11. Risk Analysis and Mitigation

[← Back to index](../README.md)

## 11.1 Licensing Constraints

Binding from Sprint 1: only MIT / Apache-2.0 / BSD components may be vendored or depended on. AGPL-3.0, GPL-3.0 (including non-commercial sheet designs), unlicensed repositories, and proprietary SDKs are excluded - reference only, never vendored. The licence audit (`npm run check-licenses`) checks the full transitive tree, not only direct dependencies. One component carries a verification caveat (Table 42), with its disposition in D-020.

**Table 42: License register - safe, verify, and excluded**

| Component | License | Status / action |
| --- | --- | --- |
| workbox-build (GoogleChrome) | MIT | Safe - build-time only |
| damianofalcioni/js-aruco2 | MIT (npm metadata for 2.0.0). An LGPL-3.0 notice for AForge.NET appears in a different repository (ghuysmans/aruco-jsoo, a Java binding), not confirmed in this package | Provisional under D-020: read LICENSE and scan the vendored tree in the P0.8 spike; keep any notice found. Fallbacks in order: upstream `jcmellado/js-aruco` (verify licence before use), then `@techstark/opencv-js` (Apache-2.0; reopens the OpenCV.js trigger and its 8-10 MB budget) |
| bhollis/aruco-marker | MIT | Optional. Used only if the P0.8 spike shows its output matches the js-aruco2 dictionary (D-019); otherwise removed |
| qrcode-generator | MIT | Safe |
| exceljs | MIT | Safe |
| jszip | MIT | Safe |
| jsPDF / pdf-lib | MIT | Safe |
| mozilla/pdf.js (pdfjs-dist) | Apache-2.0 | Safe |
| node canvas (`canvas`) | MIT (verify at install) | Dev-only: headless Canvas2D for fixture rendering (P2.3) |
| playwright | Apache-2.0 | Dev-only: installability and offline checks (P0.6, P3.5; D-031) |
| license-checker | BSD-3-Clause (verify at install) | Dev-only: transitive licence audit (P0.7) |
| ericblade/quagga2 | MIT | Safe (Phase 5) |
| onnxruntime-web (microsoft) | MIT | Safe - chosen ML runtime |
| tensorflow/tfjs | Apache-2.0 | Safe alternative ML runtime |
| @techstark/opencv-js | Apache-2.0 | Conditional trigger only (Section 11.5) |
| hermitkk / omr-checkbox-classifier | AGPL-3.0 | EXCLUDED - architecture reference only, never vendored |
| iansan5653/open-mcr | GPL-3.0 + CC BY-NC-SA sheets | EXCLUDED - non-commercial sheet designs |
| navarrew/markshark | AGPL-3.0 | EXCLUDED |
| Dynamomatic / Dynamsoft scanner SDKs | Proprietary, subscription | EXCLUDED |

## 11.2 Bundle Size and Performance

The bundle budget is structural, not aspirational: route-level dynamic `import()` from Sprint 1 (the architecture ships this way); the application shell precache stays in the low single-digit megabytes; the onnxruntime-web runtime plus a model at or below 3 MB loads lazily behind a non-empty review queue and is never precached; js-aruco2 and quagga2 are tens of kilobytes. The OpenCV.js migration (8-10 MB WASM) is the reason it stays behind a trigger. The precache manifest is audited at every milestone gate against the stated budget; the performance budgets are measured, not assumed: the bubble-field thresholding pass under 150 ms on a mid-range phone for a 200-question sheet (D-027); live gate evaluation at most 60 ms per evaluation (D-027); and under 50 ms per ML crop on desktop.

## 11.3 Browser and Offline Constraints

Four environmental constraints are load-bearing: service workers require HTTPS or localhost (installability is verified on a production-style host, not just the dev server); the pdfjs-dist worker must be served at a matching version (verified in P4.1, not assumed); PaddleOCR.js requires COOP and COEP cross-origin isolation headers - non-trivial for a static offline PWA - which is why the light per-cell CNN ships instead (P5.5); and IndexedDB persistence relies on `navigator.storage.persist()` being requested at init, while the service-worker precache must not crowd out the databases - the manifest budget in Section 11.2 controls that.

Revision 1 adds two camera constraints. ImageCapture is supported in Chromium-based browsers and in Safari on iOS 18.4 and later, and is disabled by default in Firefox, so the input-capture fallback is required (D-021). Browser support is confirmed on real devices in the P0.8 spike, not assumed from compatibility tables.

## 11.4 Data and Regression Risk

Schema version 1 is designed complete (confidence fields included), and the migration runner exists from Sprint 1, so the predecessor's backfill fragility never arises; all future schema changes stay additive with export/re-import round-trip tests. The regression discipline is the one non-negotiable of the whole programme: no recognition-path change ships without the fixture set regression green, no schema change ships without a backup round-trip test, and every release gate re-runs the robustness harness with numbers recorded in Work_Log. The fixture factory's determinism (same inputs, byte-identical fixtures) is what makes these gates CI-able rather than ritual.

## 11.5 Scope, Schedule, and Trigger Discipline

Three programme-level risks and their mitigations. **Big-bang risk:** building a pipeline and its hardening in sequence is deliberately layered (base green on clean fixtures first, degrade inputs second) so every sprint has a demonstrable, testable state. **Solo-developer slippage:** the S11B buffer before the v1.0 gate and the Sprint 17 buffer after v1.2 absorb it without compressing quality; milestones block rather than degrade. **Feature creep:** every deferred capability has a written trigger - OpenCV.js migration (per-mark accuracy below 99.5 percent or review-route rate above 12 percent after Phase 3 calibration, or a required operation proves impractical in Canvas2D), shadow normalisation (residual shadow-band failures with shadow-classified illumination flags after Phase 3), and the optional extensions (standards tagging, attendance, white-label, AI generation, collaborative grading, encrypted sync, LTI passback - each only on a named institutional requirement). A trigger fires by adding a decision record to `DECISIONS.md` and a work item to the board - never by quiet scope creep. The OpenCV.js trigger also fires at once if the P0.8 spike fails its exit criteria (D-019), so the escape hatch is not evaluated only after Phase 3.

## 11.6 Fixture Realism and Model Risk

The fixture set is synthetic, and a classifier trained on synthetic and fixture data will meet real-world marks it has never seen. Three structural mitigations: the review-first architecture (the model only ever upgrades crops a human was already going to review, never introduces new silent decisions); the 0.92 auto-resolve threshold with probabilities shown; and the day-one kill switch. The same honesty applies to the classical pipeline: clean-fixture perfection proves little about a classroom photograph, which is why the degraded fixture set, the capture gates, and the calibration loop on real usage are the actual standard - harness numbers are directional gates, not marketing claims. The real-sheet corpus (P2.10, D-028) is the first measurement on physical sheets and phone photographs, and its gate is required before v1.0.
## 11.7 Data Durability (Revision 1)

Local-only storage makes data loss the top product risk: the browser may evict storage, `navigator.storage.persist()` may be refused, and the only protection is a backup the teacher makes. The controls are: a last-backup indicator and a banner after 7 days or 25 new results since the last backup (calibrate); reminders in settings; optional autosave to a user-chosen file through the File System Access API where the browser supports it (checked in the spike); and a quota display in settings with a warning at 80 percent (D-023, D-025). Cross-database operations follow the reconcile pattern (D-023), so an interrupted promote or enrolment attachment cannot leave a silent half-state.

## 11.8 Privacy of the Corpus and the Relay (Revision 1)

Two artefacts hold real student data: the real-sheet corpus (P2.10) and the institutional relay (D-033). The corpus is anonymised by construction (codes, not names or roll numbers), stays outside the public repository, and can be purged per student through its manifest. The relay is opt-in, HTTPS-only and confirmed per batch, and it is the only off-device feature. Neither changes the local-first posture of D-003, and both are named in the privacy note the app ships.
