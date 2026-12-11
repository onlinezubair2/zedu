# 8. Phase 4 - Institutional Readiness (Sprints 12-13)

[← Back to index](../README.md)

Phase 4 makes the app viable for a school's real grading logistics rather than a single teacher's desk: multi-page PDF batch ingestion as a first-class workflow, pre-filled student-info sheet packs, result delivery, the SIS gradebook export, and the quick-scan records integration with promote-to-exam. All of it rides on the Phase 2/3 pipeline and changes no recognition behaviour; every item's verification runs through the same fixture set and the same gates.

## 8.1 P4.1 - Multi-Page PDF Batch Ingestion as a First-Class Workflow

Objective: the institutional intake path - one PDF upload, many sheets, per-page results.

**Table 29: P4.1 specification**

| Concern | Specification |
| --- | --- |
| Intake | `scan-bulk-view.js`: multi-page PDF upload with per-page progress and a completion summary (pages read, sheets identified, review counts, failures with reasons) |
| Envelope | Up to 100 MB per upload, 75-300 PPI accepted (the documented competitor envelope); out-of-envelope pages rejected early with an actionable message |
| Render scale | Pages render through pdfjs-dist at a scale yielding at least 200 effective dpi, measured with the marker-spacing formula of P3.4 Gate 2 (D-021), then decode through the standard gated pipeline |
| Grouping | QR identity groups pages into sheets; ordering by the layout's page-index payload (extended in P5.2); the page-group seam left by P2.8 is completed here |
| Worker | pdfjs worker served at the matching version (verified, not assumed) |
| Verification | Bulk self-test with generated multi-page PDFs (via the fixture factory's PDF path): grouping, ordering, summary counts, envelope rejections |

## 8.2 P4.2 - Reusable Annual OMR Sheet Stock (owner-approved revision)

> **Revision note:** the original P4.2 design (class-specific packs with printed
> student names and pre-bubbled rolls) is **superseded** by this owner-approved
> workflow. The historical design remains recorded in `DECISIONS.md` and the
> Work Log; it is not deleted.

Objective: let a school print one generic stock of identical blank OMR sheets and
reuse the physical forms for different examinations throughout the year.

**Table 30: P4.2 specification (revised)**

| Concern | Specification |
| --- | --- |
| Stock generation | Existing Sheets catalogue gains an Annual OMR Sheet Stock panel: template selection, quantity 1-500 (default 100), generic preview, one bulk PDF download. No examination, class, roster, subject, student, answer key, TEST ID or SET input. |
| Sheet identity | The printed sheet is a reusable physical form. Student name, roll number, TEST ID and SET remain **blank** for completion at each sitting. No student- or exam-specific QR data. |
| QR | The existing six-field template-only ZEDU/M00 QR identifies the physical template only. The optional legacy seven-field `r=` parser remains supported for compatibility but annual stock never appends `r=`. |
| Rendering/PDF | Reuses `listTemplates`/`renderTemplate`, the ADM geometry and `sheet-pdf.js`. One sheet is rendered once and repeated as one A4 page per copy in a single PDF; no database writes. |
| Verification | Quantity/template validation, six-field QR/no-roll checks, blank identity fields, multi-page PDF page counts, 500-sheet performance, legacy QR compatibility, and the existing ADM recognition/render regressions. |
| Physical validation | Digital PDF/layout checks only. Actual print-and-photograph validation remains P2.10 and must not be claimed from digital rendering. |

## 8.3 P4.3 - Student Result Delivery

Objective: deliver the result cards the app already generates - through browser-native and explicitly opt-in institutional channels only. The local-first posture is a differentiator to preserve, not a gap to remove.

**Table 31: P4.3 specification**

| Concern | Specification |
| --- | --- |
| Manifest | `delivery.js`: manifest CSV (roll number, name, roster email, card filename, exam, date) paired with the per-student PDF ZIP - ready for any mail-merge |
| Web Share | Per-student card share via `navigator.share()` where file share is supported, one student at a time from the student report view (the WhatsApp / SMS share target competitors use, without a server) |
| HTML cards | Single-file read-only HTML result card export: result data and charts inlined, no network, renders offline from `file://` - publishable on any static host the school runs. Escaping spec (revision 1): every interpolated value passes through `escapeHtml()`, which escapes ampersand, less-than, greater-than, double quote and single quote. Embedded JSON is serialised with `<` written as `\u003c`, so that a student name cannot close a script element. Hostile-name test suite: script tags, quotes, ampersands, the text `</script>`, and mixed-script names |
| Institutional email relay (D-033; formerly "SMTP hook") | Opt-in and disabled by default. The app sends an HTTPS POST to an endpoint the institution configures in settings; plain HTTP is refused. Payload schema `evalbee-delivery-v1`: a batch identifier and, per item, roll, name, roster email, exam, date, card filename, card bytes (base64) and SHA-256. A bearer token for the institution's endpoint is stored in settings; the risk is stated plainly, because IndexedDB is not a secret store, and the token can be rotated. Each batch shows a confirmation with the recipient count and the endpoint's host name before sending. The app keeps no send log beyond the batch summary. This is the only off-device feature (D-003), and the privacy note says so |
| Verification | Manifest round-trips against the roster; share flow testable in Chromium; HTML card renders offline from `file://`; escaping suite green; relay payload matches the schema; the relay refuses http:// endpoints; no request is sent without confirmation (fake-endpoint test) |

## 8.4 P4.4 - SIS Gradebook CSV Export

Objective: the one-way institutional export schools treat as table stakes (CSV level; LTI passback stays deferred behind its trigger).

**Table 32: P4.4 specification**

| Concern | Specification |
| --- | --- |
| Columns | Exactly six, in order: `roster_id` (6-digit canonical), `student_name` (roster-matched, else historical snapshot, else scanned identity), `assessment_id` (`<examId>-set<suffix>`), `score` (stored final score via `roundMarks`), `percent` (stored percentage, one decimal), `submitted_at` (`createdAt` converted to UTC `YYYY-MM-DD`). No extra columns. |
| Module | `src/services/sis-export.js` is pure/read-only and reuses `buildCsv()` (BOM, RFC 4180 quoting, CRLF). It never accesses DOM/IndexedDB/App/network/download APIs. |
| Set suffix | `01`-`26` -> `A`-`Z`; `27`-`99` -> two-digit numeric; legacy letters normalise through `normaliseSetNumber()`. Invalid/missing set blocks the export. |
| Roster matching | Stable IDs only, scoped to the result historical `classId` (exam class only for legacy results): roster `id`/`roll`, canonical six-digit forms, and exact `externalId` matches. Same-roll students in different classes and duplicate external IDs cannot cross-match; ambiguous matches are not chosen arbitrarily. Long unmatched IDs are never truncated; `roster_id` is left blank and the scanned name is retained. |
| Historical identity | Roster matching is used only to build the export; results, snapshots, class/set/roll/name fields are never rewritten. |
| Gate | Results UI action **Export SIS Gradebook CSV**, disabled until every included result has exact `status === 'complete'`. Pending results block the export; they are not silently dropped. Optional class filter uses historical `identitySnapshot.classId`, with the exam class only as the documented legacy fallback. |
| Safety | Text fields with spreadsheet formula characters after leading whitespace/control characters (space, tab, CR, LF, NUL) are prefixed before `buildCsv()`; numeric score/percent remain numeric. Filename is sanitised and class-aware. |
| Verification | `tests/sis-export-selftest.js` (79 assertions) covers structure, class-scoped roster IDs (same-roll and duplicate-external cases), names, sets, scores, dates, gate, class filter, whitespace/control formula injection and CSV round-trip. `tests/sis-export-ui-selftest.js` (27 assertions) covers the Results action/state and class-name labels. Real UI verified 15-row demo export with six columns, `092361` and `ZSC-9-ORIG-50-setA`. |

## 8.5 P4.5 - Quick-Scan Records Integration and Promote-to-Exam

Objective: connect the quick-scan workflow to the student register - the predecessor's two highest-ranked next steps.

**Table 33: P4.5 specification**

| Concern | Specification |
| --- | --- |
| Roll matching | Decode path resolves rolls against `EvalBeeRecords` using the 6-digit canonical key; institutions whose IDs are longer map them through `externalId` (D-034); unmatched rolls surface as identity-review items (`roll-format-mismatch` when a payload cannot be mapped), rather than being dropped |
| Promote to exam | Converts a quick-scan session + key set into exam and results records via `app.js` mutations only (never direct IndexedDB writes); the created exam is immediately rankable and reportable |
| Attachment | Matched results attach to the right student profile (enrolment-aware). The attachment is two-step and reconciled (D-023): an authoritative write in EvalBeeClone with `attachment: pending`, an idempotent link upsert in EvalBeeRecords, `done` on success, and a reconcile pass on every open |
| Completion state | `pending` -> `pending-review` -> `pending-attachments` -> `complete`. `complete` requires every expected matched/resolved result, every required attachment `done`, and every scanned sheet either matched/resolved or explicitly excluded. Unresolved identity-review items keep the promotion `pending-review`; failed or pending links keep it `pending-attachments` |
| Verification | End-to-end self-test: save key, scan fixture, match rolls, promote, rank, export the promoted exam (connected stages: save key -> Quick Scan/review -> promote -> native results -> P4.4 SIS CSV); reconcile test with a simulated crash between the two writes. The original programme aspiration also named an exam-bound print pack, batch PDF and delivery stage; those are outside the owner-accepted P4.5 scope (see the owner acceptance clarification below). |

> **Owner acceptance clarification (11/12/26):** P4.5 is accepted for the connected stages validated and recorded in the project log: answer-key save, Quick Scan scan/review, promotion, student attachment, native results, and P4.4 SIS CSV export. The original broader institutional sequence mentioning an exam-bound print pack, batch PDF, and delivery is retained in this specification as historical programme aspiration but is **not** part of this accepted P4.5 scope. Exam-bound per-student packs and exam-bound batch PDFs are not implemented under the owner-approved P4.2 reusable annual-stock direction; a distinct user-facing delivery/processing action or delivered state is not verified. These are not P4.5 acceptance blockers. Do not claim the complete institutional workflow is fully verified.
