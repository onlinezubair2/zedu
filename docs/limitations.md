# Limitations & Supported Scope (Rev4 exam-production module)

This document states exactly what the integrated exam-production module
supports in this release, and what it does not. It accompanies plan file
`14-exam-platform-v3-integration-plan.md` (Rev4). It does not overstate
verification.

## Architecture / deployment

- **Local-only restricted release (D-070).** One local teacher workspace. There
  is no server, account, or cloud dependency.
- Institution, user, membership, course-assignment, and syllabus records live in
  IndexedDB. Role rules are **enforced in the application service and UI only**.
  They are **not** a security boundary: a user with access to the browser
  profile can inspect or modify local data. Secure multi-user / cross-institution
  isolation and server-enforced authorization are **not claimed** and require a
  separately approved backend (Rev4 §2).

## Question sources

| Input | Status |
| --- | --- |
| `.csv` | Supported (header mapping + preview + confirm) |
| `.xlsx` | Supported (`exceljs`) |
| `.docx` | Supported (narrow OOXML extractor on `fflate`; paragraphs + tables) |
| `.pdf` | **Unsupported** — named `unsupported-format` error |
| `.doc` | **Unsupported** — convert to `.docx` outside the app |
| Images / photos | **Unsupported** in this release |

- Imported questions enter the bank as **pending**; the teacher must approve
  them before generation.
- DOCX embedded images are **flagged** (warning `docx-image`) and require
  teacher review; the source is text-only.
- Diagram/figure references are warnings, not rendered content.

## AI question generation / tagging (Q1.3)

- **Not implemented in this release.** It requires a provider-neutral server
  boundary because AI provider credentials must never be embedded in browser
  code (Rev4 §8.5, D-070). Deferred until a backend is approved.
- Consequently there is **no** AI-generated question path, no AI tagging, and no
  AI usage/billing metering in this release.

## Examination generation

- **Currently deferred in the UI ("Soon available").** The generation services
  exist, but the Generate Exam action is disabled and `/exams/generate` shows a
  coming-soon notice. Use the pre-designed blank sheets (ADM S50/S100/S150/S200)
  on the Sheets page and import an answer key under Quick Scan.
- When enabled, sets run **01–99**, all sharing one TEST ID; Section-B printed
  before Section-C; questions shuffle **within** a section only; Fisher–Yates
  with stable input; pinned/`none` options and TRUE_FALSE keep fixed order;
  passage groups move together.
- One stored seed per set; the exact seed is printed on the paper.
- Reproducibility requires the same seed, algorithm version, and approved
  content snapshot (`sourceVersion`).
- Algorithm version `zedu-exam-generation-v1`. Unknown versions are refused on
  re-download; a historical generation is never silently re-run through a newer
  algorithm.

## Answer key and negative marking (D-075)

- The answer-key file/editor is `set, QNo, answer, testId` (+ optional metadata).
  Every question is **MCQ_4**; the answer-sheet column equals QNo. Legacy files
  with `type` / `answerSheetColumn` / `negative` / `negativeValue` still import
  (those columns are ignored).
- **Negative marking is an exam-level setting** (`negativeMarking` +
  `negativeMarks` per wrong answer), configured on the exam form — not on the
  answer key.

## Quick Scan scanning (D-077)

- Accepts multiple image files and multiple PDFs (including mixed selection) in
  one session. Each PDF page is rendered locally via **pdfjs-dist** (Apache-2.0)
  at ~200 DPI and processed as an independent scan unit; the original filename and
  page number are retained.
- Units are processed sequentially (files in selection order, PDF pages
  ascending) with visible progress and a per-file/page failure list; a failed
  page never aborts the batch.
- The answer-key editor is a compact, collapsible multi-column grid.
- PDF rendering is local-only; there is no server or network conversion. Very
  large PDFs are processed page-by-page to bound memory; a page that cannot be
  rendered is reported and skipped.
- Bubble sampling is resolution-independent: radii are scaled through the
  template→scan homography, so pages rendered at 200 DPI (the default) decode the
  same as 300-DPI sheets (D-078). A correctly-decoded sheet that still needs
  review (blank identity digits, ambiguous marks) is graded and reported as
  needing review rather than treated as a failure.
- `Verify-QuickScan-Decoder.ps1` runs the full gate plus optional real-sheet PDF
  decoding and writes `QuickScan_Decoder_Verification_Report.txt`.
- **Final S50 acceptance (2026-12-10):** the original 15-student S50 PDF pack was
  decoded 15/15 (correct template/rolls/TEST ID 001/SET 01, 0 ambiguous) with
  **750/750 answers matching the supplied ground truth**, and the actual Quick
  Scan UI graded the two required sheets (92361 -> 48/50, 68579 -> 47/50, 0
  failures). A blank sheet was retained for review (not failed); a non-sheet image
  reported `template-unidentified`. These are **digital PDFs**, not physical
  print→photo captures.
- **Quick Scan workflow (UI):** preparation (Excel/CSV template, AI prompt) and
  upload are separate cards. Selecting a CSV/XLSX starts validation immediately;
  `Save to Library` and the duplicate decision remain, and saved keys are edited
  by clicking the key (no separate View/Edit or Export Key control). The Session
  Summary shows `No active session`, the graded results, or an error with Retry —
  never a permanent `Loading…`. Scan Sheets likewise clears loading on success or
  shows an error with Retry.
- **Promotion states (10/12/26):** a Quick Scan promotion is `pending`,
  `pending-review`, `pending-attachments`, or `complete`. It is complete only when
  every expected matched/resolved result exists, every required student link is
  `done`, and every scanned sheet is matched/resolved or explicitly excluded.
  Unresolved identities keep it `pending-review`; missing/failed links keep it
  `pending-attachments`.
- **Reload recovery (10/12/26):** the promoted exam, results and student links
  persist, so D-023 reconciliation can repair pending attachments after a reload
  and recalculate the exam status. The original in-memory Quick Scan session
  (scanned sheets, key selection and manual identity decisions) is **not**
  persisted and cannot be resumed after a browser reload; re-scanning starts a
  new session. No second exam is created to recover an existing promotion.
- **Institutional workflow scope (10/12/26; owner acceptance 11/12/26):**
  connected stages are validated (answer key -> Quick Scan -> promote -> native
  results -> P4.4 SIS CSV) and P4.5 is accepted for that connected-stage scope.
  An exam-bound per-student sheet pack, exam-bound multi-student batch PDF, and a
  distinct delivery/processing action are not present and remain outside the
  accepted scope. The approved P4.2 direction is reusable generic annual stock.
  The overall institutional workflow remains partially verified; these absent
  stages must not be reported as a full institutional pass.

## Analysis dashboard (P1.5)

- `/results/analysis?examId=...` is available from Results and Exam Detail. It
  shows score distribution, ranking, and per-item difficulty, point-biserial
  discrimination and flags (low discrimination, extreme difficulty,
  wrong-key-suspect), with per-set filtering, sorting, CSV export and a
  wrong-key jump banner.
- Invalid and SUBJECTIVE items are excluded from difficulty/discrimination; the
  excluded count is shown. The view adapts persisted result records
  (`totalScore`/`questionScores`) to the existing analytics service without
  changing scoring formulas.
- This is a tabular dashboard; no additional charting library is added.

## Outputs

- **Question paper:** `.docx` (OOXML via `fflate`). Contains institution
  snapshot, exam metadata, TEST ID, SET, exact seed, Sections B then C, options
  in stored order. **No answers are printed.**
- **Bubble sheet:** one per set via the existing OMR template pipeline. TEST ID
  and SET printed; **roll-number entry stays blank** for the student; QR is
  **off by default** and, when enabled, shows a reuse warning and carries an
  allowlisted payload that **excludes** roll/student/personal data.
- **Answer keys:** native Zedu `keySets`, consumable by the existing
  key-selection, Scan, Quick Scan, and scoring paths unchanged.

## Persistence & immutability

- The generated exam, keys, generation record, and artifacts save **atomically**
  in one `EvalBeeClone` transaction (all or nothing). A `(examId, testId, set)`
  pair maps to exactly one committed key; a conflicting key is rejected.
- After commit the generation is **locked**: content, seed, order, TEST ID, and
  key mapping cannot change. Corrections require a **new exam identity/TEST ID**
  (Rev4 §15.5).
- Re-download uses the frozen snapshot and stored seeds; it never reshuffles.

## Billing

- **Disabled by default.** No payment screen, checkout, provider call, invoice,
  or charge path exists. Usage may be recorded in **shadow** mode only
  (`billingState: 'shadow-metered'`). A browser-provided flag cannot enable paid
  operations.

## Demonstration dataset (D-079)

- The Zedu School and College dataset is **fictional and unverified**. Institution,
  staff, Grade 10 students, the seven demonstration examinations, their keys and
  their synthetic results are demonstration records, not real institutional data.
- The dataset is loaded deliberately from **Settings -> Demonstration data**; it is
  never seeded at startup. Records carry `demo:true` + `demoManifestId` and can be
  removed only through the stored manifest (no global IndexedDB reset).
- The **original 50-MCQ worked examination** is the only source-backed exam. It is
  a microbiology fixture mapped to Grade 9 Biology without changing its key, rolls,
  answers or ground truth. Its 15 sheets are digital 300-dpi renderings, not
  physical print/photograph proof.
- KPK chapter outlines are "KPK Board-style demonstration syllabus - not officially
  verified"; they do not reproduce the current official syllabus.
- The seven non-original exams use synthetic read patterns labelled
  `demo-synthetic`; no scanned images are claimed for them.
- Grade 9 keeps the original five-digit roll in `roll`/`sourceRoll`; the stored key
  is the canonical six-digit id. The 30 enrolments are one active class-scoped
  enrolment per student, not ten subject rows per student.

See `docs/DEMO_SCHOOL_DATA.md` and `docs/demo-zedu-manifest.json`.

## Live annotated sheets and PDF reports (D-080)

- The linked Scan flow stores the original scan in the existing `sheetImages`
  store and annotates a separate canvas using the same ADM geometry/homography
  as recognition. The original is never overwritten.
- A single decoded sheet is graded provisionally and shown immediately. The
  batch **Grade all** boundary still performs TEST ID consensus and persists the
  final result; the final annotation is refreshed from that result.
- Correct, incorrect, omitted and review-required marks are visually distinct.
  Pending/provisional results show `GRADE PENDING` / `PROVISIONAL RESULT`, never
  a confirmed grade.
- The class PDF is one document with summary, ranked results, topic analytics,
  flagged-item summary, ascending-roll annotated sheets and a pending appendix.
  The individual card includes identity/marks/rank, class/top and topic
  comparisons, and the annotated sheet. Missing original images are disclosed in
  the PDF rather than replaced with a synthetic sheet.
- Review-item resolution persists the review trail through `updateResult` and
  emits `result:updated`; an already-open Scan session re-renders the matching
  sheet's annotation and status from that event (the original image is not
  modified).
- **Class-aware exam creation (11/12/26):** exam create/edit can select an
  existing register class; selection is optional. Labels include class name,
  institution, programme when present, semester, section and the internal ID.
  Legacy/custom class IDs remain editable. Assignment selection may update or
  clear an automatically populated class, but never overwrites an explicit class
  selection; clearing the class restores assignment-prefill eligibility.
- **Review audit export (11/12/26):** the Review Queue can export a complete
  result as `review-<examId>-<roll>.json` (`exportType: review-queue-export`,
  `artifactKind: review-audit`). It is **not** a finalized-results export. The
  artifact includes persisted review-item state and, only for the current
  session, the in-memory audit log. Accept/reject/mark-empty decisions are not
  persisted across reloads. Incomplete or unresolved results cannot be exported.
- Demonstrations are loaded/verified/removed through Settings. The seed
  manifest records stages and per-record fingerprints; edited demo records
  require a second explicit confirmation before removal. Unrelated records are
  preserved.
- The original source pack is not committed; the committed inventory records
  SHA-256 provenance and the verified reads are stored as a fixture.
- Historical (previous-examination) comparison is **not implemented**.
- Topic averages use eligible complete results only; pending/provisional results
  are excluded. Questions without topic metadata are grouped as `Unclassified`
  and counted; topics are never guessed from question numbers or wording.

## Bulk multi-page intake (P4.1)

- `/scan/bulk` accepts multiple PDFs/images (up to 100 MB per upload). PDF
  pages render through pdfjs-dist at 200 dpi and are processed sequentially;
  images use the normal intake gate.
- Pages are grouped by QR identity with upload/page order preserved. The
  explicit QR page-index payload and layouts above 200 questions remain P5.2
  work, so ordering is based on page order for now.
- Linked mode applies TEST ID consensus before grading and persists results and
  original page images. Unsupported or oversized files are reported, never
  silently dropped.
- No new recognition or scoring path is used.

## Annual OMR sheet stock (P4.2, revised)

- `/sheets` catalogue mode offers bulk reusable stock: enabled ADM template,
  quantity 1-500 (default 100), one generic preview and one multi-page PDF.
  No exam, class, roster, student, key, TEST ID or SET input is present.
- The sheet is generic: roll number, name, TEST ID and SET remain blank. The QR
  is the existing six-field template-only ZEDU/M00 payload; annual stock never
  appends `r=`. The legacy seven-field parser remains supported.
- Generation is browser-only, writes no database records and reuses the
  existing ADM renderer and jsPDF stack. Digital PDF checks only; physical
  print/photograph validation remains P2.10.

## SIS gradebook CSV (P4.4)

- Results screen offers **Export SIS Gradebook CSV** with exactly six columns:
  `roster_id, student_name, assessment_id, score, percent, submitted_at`.
  This is a one-way, local CSV export; no SIS API, LTI passback, cloud upload or
  automatic grade submission is implemented.
- Every included result must have exact `status === 'complete'`. Pending or
  malformed results block the export rather than being silently dropped.
- Roster matching is stable-ID based and scoped to the result historical class
  (exam class only as the legacy fallback). Same-roll students in different
  classes and duplicate external IDs cannot cross-match; ambiguous matches are
  not chosen arbitrarily. Unmatched long IDs are not truncated. Historical
  snapshot names are fallbacks; result records are never rewritten.
- Assessment IDs use `<examId>-set<suffix>` (01-26 -> A-Z, 27-99 numeric).
  Scores use `roundMarks`, percentages one decimal, dates UTC `YYYY-MM-DD`.
  Text fields are protected against spreadsheet formula injection, including
  formula characters preceded by spaces, tabs, CR, LF or control characters.
- An institution-supplied SIS template is not included; verification uses the
  documented six-column reference contract.

## Student result delivery (P4.3-C)

- Results offers a **delivery manifest CSV** (roll, name, roster email, card
  filename, exam, date) built by `delivery.js`. It is paired with the
  per-student PDF ZIP by the shared `studentCardFilename` contract; pending-review
  rows are excluded from both by default (the manifest toast reports the pending
  count). Two results that would produce the same card filename abort the
  manifest, ZIP and relay instead of collapsing one student onto another.
- The student view offers **Share card** (`navigator.share` only when
  `navigator.canShare({files})` confirms the actual PDF) with a single-card
  download fallback, and **Export HTML card**, a self-contained read-only file
  that renders offline from `file://` with no external resources. Charts are
  embedded as inline data URLs when the browser canvas is available.
- The **institutional relay** (D-033) is opt-in and disabled by default. It
  requires an explicitly configured HTTPS endpoint and bearer token, refuses
  plain HTTP, and sends only after an explicit confirmation that shows the
  recipient count and endpoint host. It posts the exact
  `evalbee-delivery-v1` payload (base64 card bytes and SHA-256 per item), does
  not retry automatically, and keeps no send log beyond the batch summary. The
  endpoint must be CORS-enabled for the app origin.
- **Token risk:** the bearer token is stored in IndexedDB because there is no
  server. Anyone with access to this browser profile may be able to read it.
  The settings UI never prefills or echoes it, and a rotate/clear action erases
  it so a new token can be entered. This is the deliberately stated D-033 risk.
- **Coverage limits:** Web Share was verified in headless Chromium with a
  stubbed `navigator.share`; a real iOS/Android OS share sheet and a real
  institution endpoint were not exercised. A fake endpoint was used for the
  relay tests. These are device/institution items, not repository claims.

## Real-device spike (P0.8, prepared 14/12/26)

- The throwaway experiment is prepared outside the repository at
  `D:\REA cloned apps\spikes\p0-8`. It contains printable ARUCO marker and
  ten-bubble sheets, a capture log/manifest, an ingest script, a Chromium harness
  built from the production `aruco-fiducials.js`, and device instructions.
- A **synthetic** pipeline self-check passed (markers 0-3, ~0.58 px residual at
  300 dpi, ~299.8 dpi, 10/10 bubbles). This is software validation only; it is
  **not** real-device evidence. No iOS Safari or Android Chrome capture exists.
- **D-020 licence finding:** the js-aruco2 package `LICENSE.txt` bundles an
  AForge.NET **LGPL-3.0** notice in addition to MIT/BSD/StackBoxBlur notices. The
  AForge-derived `posit1.js`/`posit2.js` files are not imported by `aruco.js` and
  are absent from the production bundle, so the runtime build is clear; the
  source package still carries the notice. Disposition: **RETAIN_CONDITIONAL**
  — retain with the complete notice; specialist legal review or a trimmed source
  distribution is required before v1.0. `npm run check-licenses` reports the
  package as MIT from metadata and does not detect the bundled notice. The
  licence policy and checker were not weakened. See D-089,
  `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md` and the external `licence-audit.md`.
- The owner workflow (`START-P0-8.cmd`) is validated with synthetic TEST MODE
  fixtures; it never counts synthetic rows as physical evidence. P0.8 remains
  **CONDITIONAL** until real captures exist. The dictionary is recorded (`ARUCO`,
  generated with `Dictionary.generateSVG`) but is not frozen until the
  real-device criteria pass.

## Verification boundaries (honest)

- All behavior above is verified by the repository self-test suites
  (`npm test`) and the browser smoke path in the session log.
- **DOCX/paper rendering and OMR correctness are verified synthetically and, for
  Quick Scan, against the original digital S50 PDFs** (2026-12-10: 15/15 PDFs,
  750/750 answers, UI 2/2). Digital PDF rendering is **not** physical print→photo
  proof.
- Physical print→photo validation is governed separately by the existing P2.10
  `npm run corpus-gate` (owner task; requires printed, filled, photographed
  sheets). The Stage B3.1 independent audit found blocking gate defects
  (F-01 truth completeness, F-02 unread-question accuracy denominator); B3.2
  corrected them and B3.3 verified the controls cross-platform. Collection is
  still not authorised: all OD-01 to OD-13 remain `OPEN`, the release checklist
  remains `BLOCKED`, no physical corpus exists, and no genuine production
  institutional trust anchor is provisioned. B3.11 requires an Ed25519
  authorization verified against that separately provisioned anchor before
  physical acceptance is possible; a caller-supplied approval object cannot
  satisfy it. B3.12 confirmed the cryptographic controls but found F-01:
  default Windows ACLs did not protect the fixed `C:\ProgramData\ZEDU`
  directory and the B3.11 reader did not verify ownership, ACLs, reparse points
  or key-file integrity. B3.13 added a secure trust-anchor store (fixed-path,
  administrator-owner, protected DACL, reparse/path rejection, SHA-256 sidecar,
  TOCTOU-safe reads, provisioning metadata) and an explicit elevated
  provisioning/rotation/revocation procedure. The unprivileged substitution path
  is rejected in executable tests; CI/Linux passed in GitHub Actions run
  `49276597852`. A real elevated provisioning run (including
  `setowner Administrators`) remains the outstanding evidence gap, so B3.13 is
  CONDITIONAL. The software still cannot authenticate a person, institution or
  physical origin. See
  `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`,
  `STAGE_B3_2_IMPLEMENTATION_REPORT.md`,
  `STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md`,
  `STAGE_B3_11_INSTITUTIONAL_AUTHORIZATION_TRUST_REPORT.md`,
  `STAGE_B3_12_FINAL_TRUST_ANCHOR_ASSURANCE_REPORT.md`,
  `STAGE_B3_13_WINDOWS_TRUST_ANCHOR_HARDENING_REPORT.md` and
  `tests/corpus/TRUST_ANCHOR_PROVISIONING.md`.

## Not in this tranche

- Server-side authentication/authorization and secure multi-teacher sharing.
- AI question generation and AI syllabus tagging (Q1.3).
- Payment/billing activation.
- PDF/DOC/image question extraction.
- Variable-set designs (every set contains the same question multiset by default).

## Night 01 application validation gaps (18/12/26)

- Backup restore now replaces store contents rather than merging; large, corrupted and interrupted restores remain untested.
- Offline result-card breakdown statistics now read persisted outcome rows; desktop/app reopen of exported PDF/Excel remains unverified.
- Responsive audit covers 72 empty-state route/viewport cases; populated mobile review with a flagged result remains unverified.
- Full cold-offline/service-worker update matrix is not complete.
- Experimental ADM-X50-v3 and P0.21 evidence remain synthetic-only; no physical validation or production integration.
- Release classification: APPLICATION REPAIRS COMPLETE - VALIDATION INCOMPLETE.
