# ZEDU-OMR-CRP-01 — Phase 3 Production-Representative Evaluation Design

**Status:** design only; not implemented.  
**No duration metric is included.**

## 1. Purpose
Future evaluation must exercise the actual production recognition path. The historical campaign path (`sampleQuestionsFromImage` with canonical geometry) is diagnostic only and must not be used as the sole commercial-readiness evaluation.

## 2. Production pipeline stages

| Stage | Production implementation | Input | Output | Required evidence | Failure mode |
|---|---|---|---|---|---|
| Import | browser/file intake + validation | image file/pixels | validated image data | source hash, MIME/dimensions, rejection reason | corrupt/wrong file |
| Decode | `scan-decoder.decodeSheet` | pixel buffer | QR identity/schema | QR payload, schema, templateId | unidentified/unsupported |
| Registration | ADM/marker path | image + template | homography/registration | transform, residuals, inliers | failed/warped registration |
| Geometry | `adm-reader` map + coordinates | registered image | bubble coordinates | coordinates, radii, map version | offset/scale/layout error |
| Sampling | production `innerFillRatio` | coordinates + pixels | fill ratios | threshold, interior/annulus/background stats | fill inflation/miss |
| Classification | `mark-confidence` bands/routing | fills | marked/empty/review | band/confidence/reason | false-filled/false-empty/review |
| Answer selection | production route/single-multi | states | selected answer set | selected/review | multiple-mark error |
| Review | `reviewItems`/UI path | review states | human correction | review reason, decision | unreviewed silent error |
| Scoring/result | grade-scan/result model | reads | score/result | answer-key mapping, integrity | downstream error |
| Export | PDF/Excel/report paths | result | publication | output hash | export omission |

## 3. Test architecture
- **Layer 1 — unit:** `innerFillRatio`, `bandBubble`, `routeQuestion`, `readSheet` with synthetic pixel buffers.
- **Layer 2 — integration:** `decodeSheet` → `readAdmSheet` with controlled images, QR/template registration.
- **Layer 3 — end-to-end:** file import → scan → review → scoring → export in a disposable app harness.
- **Layer 4 — physical:** genuine captured sheets with provenance, independent labels and institutional authorization; separate evidence class.

The historical synthetic sampler may be used as an **isolated diagnostic layer**, never as a substitute for Layers 2–4.

## 4. Independent geometry validation
The renderer and production sampler must not share `getOmrBubbleLayout` as the only correctness source. Use an independent oracle:

- independently defined expected bubble centers/radii from the sheet template specification or manual fiducial annotation;
- marker/homography ground truth from printed/captured fiducials or a known warp transform;
- independent coordinate checking after registration: offset, scale, residual, per-bubble distance;
- a separate implementation or manually verified coordinate table for the synthetic oracle;
- error detection for coordinate offsets, scaling, registration, perspective and layout mismatch.

Do not validate geometry solely by comparing renderer output with the sampler’s own layout.

## 5. Observability
For each stage preserve:
- input/output hashes; template/QR/schema; transform and residuals;
- bubble coordinates/radius and sampling statistics;
- pixel threshold and classification bands separately;
- decision, confidence, review reason;
- selected answer, score, review correction and export result;
- source/candidate/config hashes and partition/base identity.

## 6. Regression layers
1. Existing unit and integration suites unchanged.
2. Production-path synthetic integration (QR/ADM/registration).
3. End-to-end browser import/review/scoring/export.
4. Physical validation under the independent protocol.
5. Historical evidence remains immutable and separate.

## 7. Constraints
No production code change is authorized by this design. No campaign is started. No physical evidence is fabricated. No synthetic result is reclassified as physical. No frozen holdout is created or evaluated.
