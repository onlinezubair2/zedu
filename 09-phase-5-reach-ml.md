# 9. Phase 5 - Reach and ML Assistance (Sprints 14-16)

[← Back to index](../README.md)

Phase 5 widens who can use the app and what it can read. The ordering rule governs the whole phase: machine learning earns its place only for the ambiguous class that thresholding cannot separate, and it runs as a small classifier on the crops the confidence layer has already routed to review - never as a full-sheet detector. The remaining items (i18n full pass, extended multi-page sheets, 1D barcode IDs, and the view test sweep) widen markets and lock quality in. Sprint 17 is the programme buffer.

## 9.1 P5.1 - i18n Full Pass (English + Hindi)

Objective: complete the internationalisation that P0.3 scaffolded - Hindi first (largest share of the target market), catalog format ready for contributions.

**Table 34: P5.1 specification**

| Concern | Specification |
| --- | --- |
| Catalogs | Complete `en` and `hi` catalogs; language setting live in settings (persisted) |
| Pass order | Fixed order: navigation and shell, then scan and review flows, then exam creation and reports - the views the earlier phases touch most |
| Non-goal | Generated documents (result cards, reports) keep English templates this phase - explicit non-goal to keep scope bounded |
| Audit | Key-coverage script: every `t()` key used by any shipped view resolves in every shipped language; the run is part of the sprint gate |
| Verification | Key-coverage audit green; render tests updated for both locales; language switch persists across reload |

## 9.2 P5.2 - Extended Multi-Page Sheets Beyond 200 Questions

Objective: support competitive-exam formats (JEE, NEET, SAT class) with up to 300+ questions across physical pages.

**Table 35: P5.2 specification**

| Concern | Specification |
| --- | --- |
| Presets | `EVB-M300` (two pages), `EVB-M400`, `EVB-M500` - each validated by the sheet-preset audit (fits A4, no overlap, scannable) |
| Page identity | Every printed page carries its own ArUco fiducials and a QR payload with its page index (`p=` key of EVB1, D-026); a multi-page answer document is one logical sheet across physical pages |
| Decode | Batch decode groups pages by QR sheet identity, orders by page index; a missing page is an identity-review item (never partially scored), reported as such |
| Print | One multi-page PDF per student - ingestible by the P4.1 bulk path |
| Verification | Rendered multi-page fixture decodes end-to-end; missing-page fixture produces the identity-review item; preset audit green on the new presets |

## 9.3 P5.3 - 1D Barcode Sheet IDs

Objective: serve institutions that encode roll numbers as Code128 or EAN barcodes rather than QR - a compatibility layer, not a replacement (QR stays the primary identifier).

**Table 36: P5.3 specification**

| Concern | Specification |
| --- | --- |
| Library | `ericblade/quagga2` (MIT): Code128, EAN-13/8, UPC-A/E, Code 39/93, I2of5, CODABAR from camera or static images |
| Decode order | QR first, barcode second. The v1 layout gains an optional barcode strip in the header zone, which creates a layout variant with its own immutable template ID (D-026); barcode payloads map through `externalId` (D-034) |
| Diagnosis | Identity review items gain a `decoded-by` field so mismatches are diagnosable |
| Verification | Barcode decode self-test over rendered barcode strips; identity round-trip with the register |

## 9.4 P5.4 - Three-Class CNN for Ambiguous Review Crops

Objective: shrink the review queue without guessing - a small classifier for the crops pure thresholding cannot separate.

**Table 37: P5.4 specification**

| Concern | Specification |
| --- | --- |
| Classes | marked / empty / crossed-out (three states - the crossed-out class is the reason the model exists) |
| Model | MobileNetV2-class backbone, quantised, model file at or below 3 MB (OMRNet reference); trained offline in Python, exported to ONNX |
| Runtime | `onnxruntime-web` (MIT) WASM backend, lazily imported only when a review queue is non-empty; never loaded on the main path; never precached. The model is delivered by the explicit download setting or by the first online review, and cached with CacheFirst. Offline without the model, the queue works in manual mode with reason `model-unavailable-offline` (D-024) |
| Scope | Review-queue crops only - a few hundred per exam at most, never a full-sheet pass |
| Auto-resolve | Top-1 probability at or above 0.92 auto-resolves (same tier as the classical confidence); anything lower stays in the human queue with the model's probabilities shown beside the crop |
| Latency | Under 50 ms per crop on desktop, about 200 ms on a mid-range phone |
| Training data | Bootstrapped from the fixture factory's crops plus synthetic degradations, then labelled deliberately (a few thousand crops); not shipped until held-out accuracy is verified |
| Kill switch | Day-one settings switch disables the model and returns to pure human review |
| Verification | `ml-classifier-selftest.js` on the labelled held-out set: top-1 at or above 95 percent before auto-resolve is enabled; kill switch test; lazy-load test (no runtime fetch when queue is empty) |

## 9.5 P5.5 - Handwritten Numeric ICR, Verify-First

Objective: read handwritten numeric answers for CBSE Term 1-style exams - recognition-with-verify, never auto-grade.

**Table 38: P5.5 specification**

| Concern | Specification |
| --- | --- |
| Question type | `WRITE_IN_NUMERIC` in `types.js`: fixed one-digit-per-cell write-in boxes (cell boundaries do the segmenting - no free segmentation); decimal point cell is a printable symbol, not a handwriting class |
| Recognition | Small MNIST-class per-cell CNN on the same onnxruntime-web runtime |
| Verify-first | Every ICR read is a review item by definition: crop, recognised digits, correction field; the teacher confirms every value before it scores; confidence is display-only - no path exists that scores an unconfirmed read |
| Input floor | Capture gate raised to 150 dpi effective minimum for write-in sheets (documented competitor floor), 200 recommended |
| Deferred | PaddleOCR PP-OCRv5 stays deferred behind its COOP/COEP cross-origin isolation requirement and large downloads; revisited only if the light CNN underperforms |
| Verification | `icr-selftest.js` with labelled handwritten fixtures: recognition reported with confidence, manual confirm path exercised, and a static check that no code path scores an unconfirmed read |

## 9.6 P5.6 - View Test Sweep and Coverage Report

Objective: lock in render-path coverage across the view layer. (Test-with-build already landed render tests alongside their views; this item sweeps the remainder and proves the coverage.)

**Table 39: P5.6 specification**

| Concern | Specification |
| --- | --- |
| Priority views | exam-create, quick-scan, scan-review, analysis, settings - each: render against fixture state, assert primary content and one interaction, in the existing Vitest jsdom configuration |
| Sweep | Remaining views in tranches; every view gets at least a render smoke test |
| Report | Coverage report (views with render tests / total) generated into Work_Log; untested views listed with a reason |
| Verification | Coverage report shows 100 percent of views with at least a render smoke test; all suites green |

## 9.7 Sprint 17 - Programme Buffer (Deliberately Unassigned)

Sprint 17 carries no scheduled feature work. It absorbs slippage; if unused, it is spent on: full-programme regression (all suites, harness, Lighthouse, offline), user-guide completion (`public/guide/`), the deferred-trigger evaluation (OpenCV.js migration and shadow-normalisation triggers reviewed against the recorded harness numbers), and the v1.2 release checklist. A buffer sprint that ends with nothing to do means the harness numbers get re-run, re-recorded, and re-checked - never that scope is pulled forward early.

Revision 1 note: the slippage buffer for the v1.0 gate is S11B (`plan/07` §7.6), which sits before M3. S17 remains the buffer after v1.2 and is not used to protect M3.
