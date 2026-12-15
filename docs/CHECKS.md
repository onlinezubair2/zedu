# Check Log — EvalBee (evalbee-clone)

Results of the standard validation gates. Commands run from the project root
using PowerShell (`pwsh`) on Windows (Node, Vite 5).

> The project uses hand-written self-test **suites** in `tests/`
> (run through `node tests/run-tests.mjs`), NOT the Vitest `*.test.js` matcher.
> `test:unit` intentionally matches no files (see below).

## Summary (last verified 2026-12-15 with the Stage 3 P2.10 read-only corpus readiness audit; code/gate counts otherwise carried forward from 2026-12-14 after B3.2 corrections, B3.3 cross-platform verification, B3.4 governance package, B3.5 assurance, B3.6 synthetic simulation, B3.7 evidence-class isolation, B3.8 adversarial evidence-integrity audit, B3.9 human provenance control, B3.10 final read-only audit, B3.11 institutional authorization trust boundary, B3.12 final trust-anchor assurance audit, B3.13 Windows trust-anchor hardening and GitHub Actions run 49276597852, B3.14 final maturity reconciliation, P4.3-C delivery completion)

| Check | Command | Result |
| --- | --- | --- |
| Self-test suites | `npm test` | **Green — 95 suites / 5,058 assertions on Windows (P4.3-C); GitHub Actions run 49276597852 remains the last Linux run (91 suites / 4,902 assertions, pre-P4.3-C)** |
| Static checks (imports/exports) | `npm run check` | **Green — 133 modules resolve, 7 bare imports declared, 7 runtime deps used** |
| ESLint | `npm run lint` | **Green — 0 errors, 0 warnings** |
| Production build | `npm run build` | **Green** (pre-existing >500 kB chunk warning; SW caches 64 files, ~3045 KB) |
| License audit | `npm run check-licenses` | **Green — 662 components within the allowed set** (re-verified 2026-12-14) |
| Combined-report chart pixels | `node scripts/verify-report-charts.mjs` | **Green — 7/7 checks** (real Canvas2D chart, embedded JPEG, pdf.js region sampling, blank control) |
| P2.10 corpus contract | `node tests/corpus-gate-selftest.js` | **Green — 218 assertions on Windows (B3.8; symlink tests skipped by the OS); 232 assertions on Linux in GitHub Actions run 49276597852 with all five symlink tests executed (B3.7 WSL1 previously recorded 231).** Covers truth length/tokens, denominator/missing/partial reads, malformed-read rejection, realpath/symlink containment, identifier normalisation, evidence classification, CLI exits and synthetic EVB-S25 recognition-to-scoring. This is synthetic evidence, not physical-sheet validation. |
| Adversarial evidence integrity | `node tests/adversarial-evidence-selftest.js` | **Green — 58 assertions.** Relabelled, renamed, external, metadata-altered, image-altered and manipulated-governance synthetic datasets are rejected by the production gate; one documented residual limitation remains for a fully re-encoded/upscaled image with all synthetic markers stripped. |
| Human provenance boundary | `node tests/human-provenance-selftest.js` | **Green — 70 assertions.** Seven-state chain; exact-hash review record; missing/self/rejected/expired/wrong-hash reviews rejected; technical preflight never becomes physical acceptance without independent review and cryptographically verified institutional authorization. |
| Institutional authorization trust boundary | `node tests/institutional-authorization-selftest.js` | **Green — 57 assertions.** Forged objects, test keys/verifiers/anchors, test-mode flags, unknown issuers, bad signatures, expiry, revocation, dataset/manifest/scope mismatch and simulation output cannot produce production acceptance; no production trust anchor is provisioned, so physical acceptance remains blocked. |
| Trust-anchor assurance audit (B3.12) | read-only audit (report only) | **CONDITIONAL — Ed25519/binding controls verified; F-01 Windows trust-anchor ACL/junction/path-substitution gap identified; no Linux/CI evidence** |
| Windows trust-anchor hardening (B3.13) | `node tests/trust-anchor-hardening-selftest.js` | **Conditional green — 59 assertions on Windows / 56 on Linux.** User-owned/weak-ACL trust directories, junctions/reparse points, path redirection, key-file replacement/modification, unexpected files and production test-key use are rejected. GitHub Actions run 49276597852 passed on Ubuntu Linux (three `TRUST-ANCHOR REPARSE PASS` lines); a real elevated provisioning run is not yet evidenced. |
| Maturity reconciliation (B3.14) | read-only audit + local re-run | **CONDITIONAL — reconciliation complete; owner/institutional evidence blocking.** At the B3.14 baseline: `npm test` 91 suites / 4,890 assertions; corpus 218 (symlink skipped on Windows); trust-anchor 59; check 131 modules; lint 0. B3.13 = CONDITIONAL (code+CI verified); P4.3 was partial at that point (now completed by P4.3-C); P0.8 = not started; M0/M1 evidence-complete but unsigned; M2/M3 blocked; M4 partial (D-086); M5 not started. |
| P4.3-C delivery completion | `npm run delivery:verify`; `node tests/delivery-relay-selftest.js`; `node tests/share-result-selftest.js`; `node tests/p4-3-delivery-ui-selftest.js`; `node tests/p4-3-settings-selftest.js` | **PASS — 21/21 real-Chromium checks (manifest UI download, Web Share invocation + fallback, offline `file://` HTML render, relay confirmation + fake-endpoint POST); 50 + 21 + 41 + 24 new assertions. Full suite 95 suites / 5,058 assertions; lint 0; 133 modules; build green (66 SW files, 3,066 KB).** |
| P0.8 real-device spike (preparation + owner workflow) | `node analysis/analyze-captures.mjs`; `node owner/validate-workflow.mjs` (external `D:\REA cloned apps\spikes\p0-8`) | **CONDITIONAL — synthetic software self-check PASS (markers 0-3, residual ~0.58 px @300 dpi, ~299.8 dpi, 10/10 bubbles); real iOS Safari / Android Chrome captures NOT RUN.** Owner launcher/UI validated 27/27 with synthetic TEST MODE fixtures (import, duplicate/invalid detection, assignment, SHA-256 preservation, analysis, no PASS from synthetic rows; files restored). **D-020 licence RETAIN_CONDITIONAL:** runtime build uses only the MIT/BSD detector path and contains no AForge/POSIT code; the source package still bundles the AForge.NET LGPL-3.0 text, so source/legal review remains. `check-licenses` reports 662 from metadata and is not evidence of a clean scan. |
| Firebase Hosting deployment (temporary bridge) | `firebase deploy --only hosting --project zedeco`; deployed HTTP/Playwright checks | **DEPLOYED — https://zedeco.web.app** (also `https://zedeco.firebaseapp.com`), account `onlinezubair2@gmail.com`, project `zedu` / `zedeco` / `318916441985`, site `zedeco`. Site was empty before deploy; `mcqs-exam` untouched. 130 files uploaded; release complete. `npm test` 95/5,058; lint 0; check 133; build green; installability 13/13; deployed routes/SW/offline verified in headless Chromium; no external requests; IndexedDB local. **Real iOS/Android owner testing pending.** No cloud data services. |
| Evidence-class isolation | `node tests/evidence-class-selftest.js` | **Green — 48 assertions.** Production gate rejects synthetic evidence regardless of location; synthetic runner accepts only `synthetic_test`; physical-validation unit fixtures pass only when all other contract checks pass. |
| Synthetic governance simulation | `node tests/synthetic-governance-selftest.js` | **Green — 147 assertions on Windows (148 on Linux, where the synthetic symlink case executes).** Simulated approvals, blocked negative scenarios, manifest/gate separation, scoring edge cases and real-governance preservation. |
| Quick Scan real-sheet acceptance | `pwsh -File .\Verify-QuickScan-Decoder.ps1 -InputFolder <pdf folder>` | **Green — 15/15 original S50 PDFs decoded, 750/750 answers, UI 2/2 (48/50, 47/50)** |
| Quick Scan UI redesign (Playwright) | `/quick-scan`, `/scan?examId=` | **Green — Prepare/Upload split, auto-import + validation, save/edit/duplicate, empty/ready/error summary, 360/768 no overflow, dark theme** |
| Class-aware exam creation (Playwright) | `/exams/create`, `/exams/edit` | **Green — 34/34 checks** (optional class selection, readable labels, edit prefill, clear, legacy/custom ID, assignment prefill/clear/precedence) |
| Review Queue audit export (Playwright) | `/scan/review` | **Green — 22/22 checks** (real `review-exam-1-92361.json` download, valid JSON, review summary, complete-only block, no page errors) |
| Sheet-preset audit | `npm run check-sheet-print` | **Green — 200/200 checks** |
| ADM template validation | `npm run validate-adm` | PASS on all 4 templates (geometry, PDF, QR, markers, map, render→scan→score round-trips) |
| PWA installability | `npm run test:installability` | Green (13 passed; offline-reload sub-test skipped — Playwright limitation) |
| Vitest unit matcher | `npm run test:unit` | **Green — 1 file / 3 tests PASS** (pure core smoke; main suites are under `tests/`) |
| P2.10 corpus readiness audit (Stage 3) | read-only audit + `npm run corpus-gate` | **UNVERIFIED — 0/60 physical images** (core 0/40, photocopy 0/10, tilted 0/10); `ZEDU_CORPUS_DIR` unset; `tests/corpus/manifest.csv` absent; `tests/corpus/images/` empty; 13/13 ODs `OPEN`; release `BLOCKED`. The 60 synthetic images and 37 digital worked-exam files are ineligible. `npm run corpus-gate` -> `CORPUS_DIR_REQUIRED`; in-repo synthetic corpus -> `CORPUS_DIR_INSIDE_REPO`; no recognition measurement ran. | 2026-12-15 |
| Physical corpus (P2.10) | `npm run corpus-gate` | **Not run with a real corpus** — Stage 3 audit confirmed 0/60 physical images and no physical manifest/labels/provenance. B3.2/B3.3 corrected and verified the source controls; B3.4 prepared the governance package; B3.13 hardened the Windows trust-anchor path. All OD-01 to OD-13 remain `OPEN` and collection remains `BLOCKED` |
| P2.10 governance package | Document review | **Prepared, not approved** — `tests/corpus/P2.10_GOVERNANCE_APPROVAL_PACKAGE.md`; institutional approvals pending; `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` remains `COLLECTION RELEASE: BLOCKED` |

## Detail

### `npm test`
`node tests/run-tests.mjs` — runs every `*-selftest.js` child process.
**Green — 91 suites / 4,890 assertions on Windows, 0 failed. GitHub Actions run `49276597852` (commit `bf66db4`) passed on Ubuntu Linux with 91 suites / 4,902 assertions, 0 failed.**

Rev4 exam-production suites (added this tranche):
- `user-membership-selftest.js` (61), `authorization-selftest.js` (54),
  `institution-snapshot-selftest.js` (31), `syllabus-version-selftest.js` (31),
  `question-bank-selftest.js` (39), `question-import-selftest.js` (61),
  `question-review-selftest.js` (14), `exam-generation-selftest.js` (45),
  `question-paper-docx-selftest.js` (26), `bubble-sheet-generation-selftest.js` (33),
  `generated-exam-transaction-selftest.js` (28), `generated-exam-handoff-selftest.js` (10),
  `generation-search-selftest.js` (32), `billing-disabled-selftest.js` (24),
  `generation-end-to-end-selftest.js` (15).
Plus the pre-existing OMR/foundation suites (sheet geometry/renderer, ADM,
robustness, backup, reports, register, scoring, ranking, etc.).

Recent additions: `sheet-catalogue-selftest.js` (61), `adm-reader-scale-selftest.js` (71: 200-DPI radius scaling, all ADM templates, identity, answers, blanks, multi-mark review, failure propagation),
`ui-redesign-selftest.js` (38: route-family active nav, workflow-bar states,
Results-row keyboard access), `exam-form-class-picker-selftest.js` (76: optional
registered-class selection, labels, edit prefill, legacy/custom IDs, assignment
prefill/clear/precedence), `review-export-selftest.js` (70: review audit
payload, summary, audit availability, filename, complete-only export, view
success/failure/blocked paths), `report-export-selftest.js` (53: direct
`buildCSV` RFC 4180/BOM/pending coverage plus `buildCombinedPDF` chart
embedding, pagination, invalid-chart, empty-class and immutability coverage), and
`corpus-gate-selftest.js` (218 Windows / 231 Linux: synthetic P2.10 manifest,
truth, scoring, filesystem, normalisation, CLI and recognition-to-scoring tests).
Stage B3.2 corrected the B3.1 F-01 (truth length/token) and F-02
(unread-question denominator) defects and added executable `scoreImage` coverage;
Stage B3.3 added the required-symlink mode, all five Linux symlink tests, partial
and malformed read cases, read-time path re-resolution, and a synthetic EVB-S25
recognition-to-scoring test. Windows skips the symlink tests because file
symlinks return `EPERM`; Linux and GitHub Actions execute them. See
`STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`,
`STAGE_B3_2_IMPLEMENTATION_REPORT.md` and
`STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md`.

`evidence-class-selftest.js` (48) adds the B3.7 production/simulation separation:
the production gate rejects an external or renamed synthetic corpus with
`CORPUS_EVIDENCE_CLASS_SYNTHETIC`, rejects missing/blank/malformed
classification, accepts isolated `physical_validation` unit fixtures only when
the rest of the contract passes, and the synthetic runner accepts only
`synthetic_test` (rejecting `physical_validation`). The real OD register and
release checklist remain unchanged.

`adversarial-evidence-selftest.js` (58) adds the B3.8 tampering audit. Relabelled,
renamed, copied, metadata-altered, image-altered and manipulated-governance
synthetic datasets are rejected using the independent synthetic fingerprint
registry, the synthetic image marker, the 256 x 256 physical dimension floor,
synthetic governance-record detection and mixed-class rejection. A documented
limitation remains: a fully re-encoded/upscaled synthetic image with all markers
stripped and a new SHA-256 is not distinguishable automatically; human
provenance verification is required. The gate does not prove physical origin.

`human-provenance-selftest.js` (70) adds the B3.9 seven-state acceptance chain.
A technical preflight pass is separate from provenance review and institutional
approval. The review record is bound to the exact manifest SHA-256 and image
inventory; missing, self, rejected, expired, wrong-hash, synthetic and
test-record reviews cannot produce physical acceptance. The production CLI
(`verify-provenance.mjs`) exits non-zero while the real OD register is OPEN and
the release checklist is BLOCKED. The software validates structure and hashes
but cannot authenticate a reviewer, signature, institution or physical origin.

`institutional-authorization-selftest.js` (57) adds the B3.11 trust boundary.
`evaluatePhysicalValidation()` no longer accepts a caller-supplied institutional
object or verifier. Production acceptance requires an Ed25519-signed
authorization verified against a separately provisioned trust anchor at a fixed
protected path and bound to the exact dataset, manifest SHA-256, fingerprint,
P2.10 scope and governance hashes. Test-only keys, verifiers, anchors and
environment flags cannot produce production acceptance. No genuine production
trust anchor is provisioned, so physical acceptance remains impossible. B3.11
was verified on Windows only; WSL is unavailable and no CI run occurred.

`trust-anchor-hardening-selftest.js` (59) adds the B3.13 Windows trust-anchor
defence. The B3.12 audit found F-01: default `C:\ProgramData` ACLs let an
unprivileged user create or junction the fixed `ZEDU` directory, and the B3.11
reader performed no ACL/owner/reparse/integrity check. The new secure store
rejects user-owned or weak-ACL trust directories, symlinks/junctions/reparse
points and resolved-path substitution, verifies a protected administrator DACL
and a SHA-256 sidecar, checks provisioning metadata/key fingerprints, rejects
unexpected entries, and detects replacement during validation and use. The
explicit elevated provisioning tool (`scripts/provision-trust-anchor.mjs`) never
generates a key and re-verifies its result with the reader. On Windows the real
ProgramData ACL is rejected as a trust boundary and real junctions are rejected;
the POSIX file-symlink case runs on Linux. CI/Linux is now green (GitHub Actions
run `49276597852`: corpus 232 with five symlinks, B3.11 57, B3.13 56, full suite
91 suites / 4,902 assertions, lint/check/build green); the remaining evidence gap
is a real elevated provisioning run, so B3.13 is CONDITIONAL.
See `STAGE_B3_12_FINAL_TRUST_ANCHOR_ASSURANCE_REPORT.md`,
`STAGE_B3_13_WINDOWS_TRUST_ANCHOR_HARDENING_REPORT.md` and
`tests/corpus/TRUST_ANCHOR_PROVISIONING.md`.

### `npm run check`
Imports / exports / dependency resolution: **Green (131 modules)** — 0 unresolved,
0 bare undeclared imports, 0 unused runtime deps.

### `npm run lint`
`eslint src` — **0 errors, 0 warnings.**

### `npm run build`
`vite build && node scripts/build-sw.mjs` — Green. Service worker precaches 64
files (~3045 KB). Pre-existing chunk-size warning (>500 kB) — not new.

### `node scripts/verify-report-charts.mjs`
Vite + Chromium + Canvas2D + pdf.js. **7/7 PASS.** Draws a real comparison
chart, confirms the source bar is visible and the expected blue, embeds it
through `buildCombinedPDF()`, renders page 1 with pdf.js, and samples the chart
region. Checks: visible source pixels, expected RGB, `%PDF-`, embedded image
object, surviving chart pixels, surviving blue/green bars, and a blank no-chart
control. This is the browser fallback for the broken Node `canvas` native
binding; the chart unit assertions live in `report-export-selftest.js` (53).

### `npm run check-licenses`
`license-checker` on the transitive tree — **662 components** within MIT /
Apache-2.0 / BSD / ISC. (`mammoth` was trialled for DOCX then removed because it
pulls `argparse -> PSF-2.0`; DOCX is built on the existing `fflate` dependency.)

### Quick Scan real-file acceptance (2026-12-10)
The D-078 decoder fix was re-verified end-to-end on the original S50 test pack
(15 digital PDFs, `answer_key.xlsx` for TEST ID 001 / SET 01, and
`expected_marks_ground_truth.csv`).

- **Standalone verifier:** `pwsh -File .\Verify-QuickScan-Decoder.ps1 -InputFolder "D:\...\zedu_omr_test_pack\pdf" -MaxPages 100` -> **PASS**; all 15 pages decoded as `tpl-ADM-S50-v1`, TEST ID 001, SET 01 with correct rolls (0 ambiguous/review). Report: `QuickScan_Decoder_Verification_Report.txt`.
- **Answer accuracy:** all decoded answers compared with the ground truth: **750/750 match** (50/50 per student).
- **Actual Quick Scan UI (Playwright/Chromium):** imported the answer key through the UI, selected the two original PDFs; `Scan complete: 2 succeeded, 0 failed.` Rows: roll 92361 -> 48/50; roll 68579 -> 47/50 (SET 01 / TEST ID 001, no TEST-ID mismatch).
- **Review/failure paths (UI):** a blank S50 image -> `1 succeeded, 0 failed. 1 sheet(s) need review.` (0/50 row, no failure entry); a non-sheet image -> `0 succeeded, 1 failed.` with `Could not decode sheet: template-unidentified`.
- **Harness note:** external input folders are now allowed through Vite `server.fs.allow` in `scripts/verify-quickscan-decoder.mjs`; before that the dev server returned HTTP 403 for `/@fs` paths outside the workspace. This was a verifier limitation, not a decoder defect.
- **Boundary:** these are digital PDFs. Physical print→photo validation (P2.10) is still an owner task.

### `npm run check-sheet-print`
`node scripts/sheet-preset-audit.js` — **200/200 checks** (EVB + ADM presets).

### `npm test:installability`
`node tests/check-installability.mjs` — 13 passed; offline-reload sub-test skipped
(Playwright network-cut-off limitation).

### `npm run test:unit`
`vitest run` — **1 file / 3 tests PASS** (`tests/unit/core-smoke.test.js`:
canonical roll, exact mark rounding, grade lookup). The main coverage remains in
the self-test suites, not the Vitest matcher.

### Stage 3 P2.10 corpus readiness audit (2026-12-15)
Read-only audit of the physical-sheet corpus, its manifest, labels, provenance and governance. Reports: `STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md` and `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.

- **Verdict:** `UNVERIFIED` — 0/60 physical photographs (core 0/40, degraded photocopy 0/10, degraded tilted 0/10); no physical manifest, image hashes, independent labels, adjudication or provenance review.
- **Fail-closed checks:** `npm run corpus-gate` -> exit 1, `CORPUS_DIR_REQUIRED`; `npm run corpus-gate -- --corpus tests/corpus/synthetic-governance/corpus --validate-only` -> exit 1, `CORPUS_DIR_INSIDE_REPO`. No recognition measurement ran.
- **Ineligible evidence:** 60 synthetic corpus images (`synthetic_test`; manifest SHA-256 `7bfcda756eefcac9fafd0e22414bc3075ce4732260b4b4b460c69b1cf551ac2d`; 60/60 hash match), 13 simulated governance records, 37 digital-generated worked-exam files (15 PDF + 15 PNG + 7 support; 50-question pack), and 4 legacy/example assets including an orphan six-row `truth.csv`.
- **Governance:** all 13 ODs `OPEN`; institutional sign-off pending; `COLLECTION RELEASE: BLOCKED`. `readRealInstitutionalGate()` returned `openCount=13`, `approvedCount=0`, `releaseApproved=false`.
- **No code change:** no application code, threshold, dependency, Firebase, corpus or approval was modified; no commit or push.

## Notes
- Permanent image-testing policy: `PROJECT_RULES.md`. Synthetic, digital-reference and physical-device evidence are separate classes and must never be combined into one accuracy claim. Routine fixture generation, input validation and isolated test execution are AI-led.
- Historical audit Stage 0 baseline (11/12/26) is recorded in
  `PROJECT_AUDIT_STAGE0.md`; it is read-only and did not add a new gate.
- Rev4 architecture is **local-only restricted** (D-070): no backend, no auth
  security boundary, no AI, billing disabled. See `docs/limitations.md`.
- Rev4 implementation decisions: D-070 (adoption/local-only), D-071 (question +
  generation contracts), D-072 (implementation tranche), D-073 (generation
  defaults/guards).
- Recent decisions: D-074 (Sheets blank-sheet catalogue; EVB retired), D-075
  (answer key `set,QNo,answer,testId`; exam-level negative marking; generation
  deferred), D-076 (presentation-only UI/UX redesign; Results-row keyboard
  accessibility exception), D-077 (Quick Scan compact editor + multi-file /
  multi-page PDF intake via pdfjs-dist, Apache-2.0), D-078 (resolution-independent
  ADM bubble sampling for 200-DPI PDFs + honest decode/review reporting; final
  original-S50 PDF and UI acceptance passed 2026-12-10).
- Physical print→photo validation (P2.10), the real-device spike (P0.8), and the
  baseline/final UI screenshots (360/1440 px, both themes) remain owner tasks.
  The Stage 3 P2.10 audit (15/12/26) confirmed 0/60 physical images and no
  physical manifest/labels/provenance; synthetic and digital files are not
  substitutes.

## Run summary
- `npm install` — dependency tree present and resolvable (lock file committed).
- `npm run dev` — `vite` → http://localhost:5173/ (development).
- `npm run build` — produces `dist/` + service worker.
- `npm run preview` — serve the production build.
